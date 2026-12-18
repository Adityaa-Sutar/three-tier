# Todo App — React + Node.js + MySQL + Docker

A clean, production-style full-stack Todo application built specifically to help you understand **how to containerize and deploy a multi-container app with Docker and Docker Compose**.

---

## 1. Architecture Overview

When you run this app with Docker Compose, three containers run on a shared private Docker network:

```text
Browser (http://localhost:3000)
   │
   ▼
┌─────────────────────────────────────────┐
│  frontend (Nginx, port 3000 -> 80)      │
│  • Serves React static build (/dist)    │
│  • Proxies /api/* ──────────────────────┼──► ┌──────────────────────────────┐
└─────────────────────────────────────────┘    │  backend (Node/Express :5000)│
                                               │  • REST API (/api/todos)     │
                                               │  • Connects via DB_HOST=db ──┼──► ┌───────────────────────┐
                                               └──────────────────────────────┘    │  db (MySQL 8.0 :3306) │
                                                                                   │  • Volume: mysql_data │
                                                                                   └───────────────────────┘
```

### Why this architecture matters in real-world Docker deployments
1. **Service Discovery via DNS**: Inside Docker Compose, containers talk to each other by **service name**, not `localhost`.
   - `backend` connects to MySQL at `DB_HOST=db` (not `localhost`).
   - `frontend` (Nginx) proxies `/api/` to `http://backend:5000` (not `localhost:5000`).
2. **Reverse Proxy Pattern**: Because the React app runs inside the user's browser, it calls relative `/api/todos` URLs on the same origin (`http://localhost:3000/api/todos`). Nginx forwards those requests internally to `backend:5000`. That avoids CORS headaches and hides internal container ports.
3. **Persistent Data**: Containers are ephemeral (destroyed when removed), so MySQL stores its files in a **named Docker volume** (`mysql_data`). Your todos survive container restarts and rebuilds.

---

## 2. Project Structure

```text
todo-node-app/
├── backend/
│   ├── src/
│   │   ├── app.js           # Express app, CORS, /api/health, error handler
│   │   ├── db.js            # mysql2 pool + startup retry & table creation
│   │   ├── routes/todos.js  # CRUD routes (GET, POST, PATCH, DELETE)
│   │   └── server.js        # Entrypoint + graceful SIGINT/SIGTERM shutdown
│   ├── tests/todos.test.js  # Unit tests using Node's built-in test runner
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile           # Node 22 Alpine image, non-root user
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/todos.js     # Fetch wrapper for /api/todos
│   │   ├── components/TodoItem.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── .dockerignore
│   ├── Dockerfile           # Multi-stage build (Node builder -> Nginx runtime)
│   ├── index.html
│   ├── nginx.conf           # SPA routing + /api proxy to backend
│   ├── package.json
│   └── vite.config.js
├── db/
│   └── init.sql             # Initial schema run on first MySQL boot
├── .env.example             # Optional environment overrides for Compose
├── docker-compose.yml       # Orchestrates db, backend, and frontend
└── README.md
```

---

## 3. Quick Start with Docker

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or Docker Engine + Docker Compose v2 on Linux)

### Run the entire stack

From inside `todo-node-app/`:

```bash
docker compose up --build
```

Once the logs show MySQL is healthy and the backend is listening:
- **Frontend UI**: http://localhost:3000
- **Backend Health Check**: http://localhost:5000/api/health
- **Backend Todos API**: http://localhost:5000/api/todos

To run in the background (detached mode):

```bash
docker compose up --build -d
```

---

## 4. Understanding Every Docker File

### A. `backend/Dockerfile`
```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY src ./src
USER node
EXPOSE 5000
CMD ["node", "src/server.js"]
```
Key Docker lessons here:
- **`node:22-alpine`**: Alpine Linux base images are ~5x smaller than standard Debian images.
- **Layer Caching (`COPY package*.json ./` before `COPY src ./src`)**: Docker caches each step as a layer. Copying `package.json` and running `npm install` *before* copying source code means changing a `.js` file won't force Docker to reinstall npm packages on rebuild.
- **`--omit=dev`**: Skips devDependencies in production images.
- **`USER node`**: Avoids running the Node process as `root` inside the container (security best practice).
- **`.dockerignore`**: Prevents copying local `node_modules`, `.env`, or test files into the Docker build context.

### B. `frontend/Dockerfile` (Multi-Stage Build)
```dockerfile
# Stage 1: Build React static assets
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY index.html vite.config.js ./
COPY src ./src
RUN npm run build

# Stage 2: Serve static files with Nginx
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```
Key Docker lessons here:
- **Why Multi-Stage?**: Building React requires Node.js and Vite (`node_modules` can be hundreds of MB). Serving the built `dist/` folder only requires Nginx (~45 MB total). Stage 2 copies **only** `/app/dist` from Stage 1 (`--from=builder`), discarding Node and all build tools from the final image.
- **`daemon off;`**: Docker containers stay alive only as long as their main process runs in the foreground. `daemon off;` keeps Nginx in the foreground.

### C. `docker-compose.yml`
Key Docker Compose lessons here:
- **`healthcheck` + `depends_on: condition: service_healthy`**: MySQL takes several seconds to initialize on first boot. Without a healthcheck, `backend` would start too early and fail to connect. `condition: service_healthy` pauses `backend` until `mysqladmin ping` succeeds (and `backend/src/db.js` also includes retry logic as a second safety net).
- **`volumes`**:
  - `mysql_data:/var/lib/mysql` persists database data across restarts.
  - `./db/init.sql:/docker-entrypoint-initdb.d/init.sql:ro` runs `init.sql` automatically **only when the volume is empty** (first boot).

---

## 5. Essential Docker Commands Cheatsheet

| Task | Command |
| :--- | :--- |
| Build and start all services | `docker compose up --build` |
| Start in background | `docker compose up -d` |
| View live logs for all containers | `docker compose logs -f` |
| View logs for just the backend | `docker compose logs -f backend` |
| Check running containers & health | `docker compose ps` |
| Rebuild only one service after code edits | `docker compose up --build -d backend` |
| Open a shell inside the backend container | `docker compose exec backend sh` |
| Open MySQL CLI inside the `db` container | `docker compose exec db mysql -u todo_user -ptodo_password todo_app` |
| Stop containers (keeps MySQL data) | `docker compose down` |
| Stop containers AND wipe MySQL volume | `docker compose down -v` |

---

## 6. REST API Endpoints

| Method | Endpoint | Body | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | — | Checks API + MySQL connectivity |
| `GET` | `/api/todos` | — | List all todos (newest first) |
| `POST` | `/api/todos` | `{ "title": "Buy milk" }` | Create a new todo |
| `PATCH` | `/api/todos/:id` | `{ "completed": true }` or `{ "title": "..." }` | Update completion or title |
| `DELETE` | `/api/todos/:id` | — | Delete a todo |

---

## 7. Running Locally Without Docker (Optional)

If you want to run the app directly on your machine:

1. Start a local MySQL server and run `db/init.sql`.
2. Backend:
   ```bash
   cd backend
   cp .env.example .env   # Update DB credentials if needed
   npm install
   npm run dev
   ```
3. Frontend (in a second terminal):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Vite proxies `/api` requests to `http://localhost:5000` automatically via `vite.config.js`.

# three-tier

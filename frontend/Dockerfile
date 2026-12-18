# ---------- Stage 1: Build React static assets ----------
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY index.html vite.config.js ./
COPY src ./src

# Produces optimized static HTML/JS/CSS in /app/dist
RUN npm run build

# ---------- Stage 2: Serve static files with Nginx ----------
FROM nginx:1.27-alpine

# Replace default Nginx config with SPA routing + /api reverse proxy
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy only the compiled static assets from Stage 1
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]


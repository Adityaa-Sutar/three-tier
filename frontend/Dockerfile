# Simple single-stage Node.js Dockerfile (no Nginx needed)
FROM node:22-alpine

WORKDIR /app

# Install dependencies first to leverage Docker layer caching
COPY package*.json ./
RUN npm install

# Copy the React source code
COPY . .

# Point the React build to the backend API exposed on localhost:5000
ARG VITE_API_URL=http://localhost:5000/api
ENV VITE_API_URL=$VITE_API_URL

# Build the production React bundle into /app/dist
RUN npm run build

# Document the port Vite preview listens on
EXPOSE 3000

# Serve the built React app on all network interfaces inside the container
CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "3000"]

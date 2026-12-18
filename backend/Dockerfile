# Stage 1: Use an official lightweight Node.js runtime
FROM node:22-alpine

# Set working directory inside the container
WORKDIR /app

# Copy dependency manifests first so Docker can cache npm install
# whenever only application source files change.
COPY package*.json ./

# Install production dependencies only (smaller, safer image)
RUN npm install --omit=dev

# Copy application source code
COPY src ./src

# Switch to the built-in non-root 'node' user for security
USER node

# Document the port the Express server listens on
EXPOSE 5000

# Start the API server
CMD ["node", "src/server.js"]


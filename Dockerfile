FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install ALL dependencies (including devDependencies needed for build)
RUN npm install

# Copy source code (filtered by .dockerignore)
COPY . .

# Build TypeScript
RUN npm run build

# Prune dev dependencies to reduce image size
RUN npm prune --production

# Create workspace directory for runtime
RUN mkdir -p /projects

# Expose port
EXPOSE 3001

# Start server
CMD ["node", "dist/conductor/server.js"]

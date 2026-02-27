FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm install --production

# Copy source code
COPY . .

# Build TypeScript
RUN npm run build

# Create workspace directory
RUN mkdir -p /projects

# Expose port
EXPOSE 3001

# Start server
CMD ["node", "dist/conductor/server.js"]

# Use an official Node.js runtime as a parent image
FROM node:25-bullseye-slim

# Set the working directory in the container
WORKDIR /app

# Copy package.json and package-lock.json to leverage Docker cache
COPY package*.json ./

# Install app dependencies
# Use --no-optional to skip optional dependencies, and --legacy-peer-deps for compatibility
RUN npm install --no-optional --legacy-peer-deps

# Copy the rest of the application's source code
COPY . .

# Make port 8081 available to the world outside this container
EXPOSE 8081

# Run the app when the container launches
# TODO: zrobić poprawne polecenie CLI do uruchomienia wszystkiego
# po zmapowaniu na odpowiedni port (EXPOSE XXXX) oraz w docker-compose.yml "ports: XXXX:XXXX"
# efekt powinien być ten sam co przy uruchomieniu lokalnym
CMD ["npm", "run", "web"]

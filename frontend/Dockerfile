 # Use the official node image as a base image
 FROM node:25-bullseye

 # Set the working directory
 WORKDIR /usr/src/app

 # Copy package.json and package-lock.json to the working directory
 COPY package*.json ./

 # Install app dependencies
 RUN npm install
 RUN npm install -g @expo/ngrok@^4.1.0

 # Copy the rest of the application code
 COPY . .

 # Expose the port the app runs on
 EXPOSE 8081

 # Start the application
 CMD ["npx", "expo", "start", "--tunnel"]

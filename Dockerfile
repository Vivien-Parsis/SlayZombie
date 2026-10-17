# Étape 1 : Build de l'application web avec Vite
FROM node:20-alpine AS builder

WORKDIR /app

# Installation des dépendances
COPY package*.json ./
RUN npm install

# Copie du code source et compilation
COPY . .
RUN npm run build

# Étape 2 : Serveur Nginx léger pour servir les fichiers statiques
FROM nginx:alpine

# Copie des fichiers générés par Vite
COPY --from=builder /app/dist /usr/share/nginx/html

# Exposition du port HTTP standard
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

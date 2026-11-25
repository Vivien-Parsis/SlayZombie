# Étape 1 : Build de l'application web avec Vite
FROM node:20-alpine AS builder

WORKDIR /app

# Évite le téléchargement inutile du binaire lourd Electron lors du build purement Web
ENV ELECTRON_SKIP_BINARY_DOWNLOAD=1

# Installation déterministe des dépendances
COPY package*.json ./
RUN npm ci

# Copie du code source (incluant SOURCE.md importé dans l'UI) et compilation
COPY . .
RUN npm run build

# Étape 2 : Serveur Nginx léger pour servir les fichiers statiques
FROM nginx:alpine

# Copie des fichiers générés par Vite
COPY --from=builder /app/dist /usr/share/nginx/html

# Exposition du port HTTP standard
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

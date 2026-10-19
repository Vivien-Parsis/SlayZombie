# SlayZombie

FPS rétro post-apocalyptique en 3D / sprites 2D inspiré des classiques Doom (1 & 2).
Le jeu est jouable directement dans le navigateur ou via une application de bureau Windows (Electron).

---

## Prérequis

- [Node.js](https://nodejs.org/) (version 18+ recommandée)
- npm (fourni avec Node.js)

---

## Installation

Clonez ou ouvrez le dossier du projet dans votre terminal, puis installez les dépendances :

```bash
npm install
```

---

## Version Web (Navigateur)

### Lancer le serveur de développement

Démarre le serveur local Vite avec rechargement à chaud (Hot Reload) :

```bash
npm run dev
```

Ouvrez l'adresse indiquée (ex. `http://localhost:5173`) dans votre navigateur.

### Construire la version Web (Production)

Compile et optimise tous les assets dans le dossier `dist/` :

```bash
npm run build
```

Pour tester le rendu de production en local :

```bash
npm run preview
```

---

## Version Bureau (Electron)

### Lancer l'application Electron en local

Pour exécuter le jeu dans la fenêtre native Electron :

```bash
npm run electron
```

### Créer l'exécutable d'installation (.exe)

Pour packager et compiler l'application de bureau pour Windows :

```bash
npm run electron:build
```

L'exécutable d'installation prêt à l'emploi sera généré dans le dossier `dist-electron/` ou `release/`.

---

## Déploiement avec Docker (Hébergement Web)

Le projet dispose d'une image Docker multi-stage (compilation automatique avec Node/Vite puis service statique ultra-léger avec Nginx Alpine).

### 1. Construire l'image Docker

```bash
docker build -t slayzombie .
```

### 2. Démarrer le conteneur

```bash
docker run -d -p 8080:80 --name slayzombie slayzombie
```

Le jeu sera accessible immédiatement sur : `http://localhost:8080`

---

## Mode Débogage & Commandes Console

Le jeu intègre un overlay de débogage affichant les FPS, le temps de rendu par image (ms), les coordonnées du joueur, le nombre d'ennemis actifs, les vagues, les hitboxes 3D et des outils de triche/test.

> [!NOTE]
> L'utilisation d'un outil de débogage marque la partie comme modifiée (`tainted`), désactivant l'enregistrement du meilleur score pour cette session.

### 1. Raccourcis Clavier

- **F3** : Afficher / masquer le menu de débogage et les hitboxes 3D.
- **F4** : Basculer l'invincibilité (Godmode).
- **F5** : Passer à la vague suivante.
- **F6** : Remplir toutes les munitions et chargeurs.
- **F7** : Mort instantanée (tester l'écran de Game Over).

### 2. Depuis la Console du Navigateur (F12)

Si votre clavier ne dispose pas de touches de fonction directes (ex. ordinateurs portables avec touches multimédias `Fn`), vous pouvez ouvrir les outils de développement (**F12** ou `Ctrl + Maj + I`) et taper simplement dans l'onglet **Console** :

```javascript
// Afficher / masquer le menu de débogage F3
debug();
// ou :
toggleDebug();

// Outils directs :
debug.invincible(); // Active / désactive l'invincibilité
debug.nextWave();   // Lance la vague suivante
debug.giveAmmo();   // Donne toutes les munitions
debug.kill();       // Termine la partie (Game Over)
```

---

## Technologies

- **Moteur 3D & Sprites** : Three.js
- **Bundler** : Vite
- **Desktop Wrapper** : Electron
- **Audio** : Web Audio API procédurale
- **Conteneurisation** : Docker (Nginx Alpine)

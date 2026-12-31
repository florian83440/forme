# Forme

App personnelle, en français, pour noter ses repas, ses séances et son poids. Elle s'installe sur téléphone, marche hors ligne et se synchronise entre appareils. Un seul compte.

- `apps/web` : Vue 3, Vite, app installable
- `apps/api` : Node 24, Fastify, PostgreSQL ; sert aussi l'app web
- `packages/shared` : formats de données communs, validés des deux côtés
- `docs`, `donnees`, `dessins`, `maquette` : cahier des charges et ressources

## Développer

Il faut Node 24 et Docker.

```sh
npm ci
cp .env.example .env        # puis remplis SETUP_CODE
docker compose up -d db
npm run dev:api             # terminal 1, port 3000
npm run dev:web             # terminal 2, http://localhost:5173
```

Pour essayer l'image de production en local : `docker compose --profile app up --build`, puis http://localhost:3000. Le code d'installation local est `forme-local`.

## Vérifier

```sh
npm run lint
npm run typecheck
npm test           # calculs
npm run test:api   # API, avec la base de docker-compose démarrée
npm run build
```

## Données

Tout est enregistré d'abord sur l'appareil (IndexedDB), puis envoyé au serveur. Si deux appareils modifient la même entrée, la plus récente gagne. L'export complet est dans Profil.

## Mise en production

Voir [DEPLOY.md](DEPLOY.md).

## Crédits

- Aliments : Anses. 2025. Table de composition nutritionnelle des aliments Ciqual 2025, doi:10.57745/RDMHWY, Licence Ouverte Etalab 2.0
- Produits scannés : Open Food Facts, ODbL
- Dessins d'exercices : Everkinetic, Workout Guide (Bryl Lim), CC BY-SA 4.0
- Silhouette : react-native-body-highlighter, Hicham El Abbassi, MIT
- Police : Lexend, SIL OFL

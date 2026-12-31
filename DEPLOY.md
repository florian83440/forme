# Mettre Forme en production avec Quai

Quai construit le `Dockerfile` et fournit PostgreSQL. `docker-compose.yml` sert seulement en local.

## Première mise en ligne

1. **Projet** : crée-en un, puis ajoute une base PostgreSQL dans l'onglet « Bases de données ». Quai donne `DATABASE_URL` à l'app et sauvegarde la base.
2. **App** :

   | Réglage | Valeur |
   | --- | --- |
   | Dépôt | `florian83440/forme` |
   | Branche | `main` |
   | Dockerfile | `Dockerfile` |
   | Port du conteneur | `3000` |
   | Chemin de santé | `/api/health` |
   | Domaine | le tien, en HTTPS |

3. **Variables** : ajoute `SETUP_CODE`, par exemple le résultat de `openssl rand -base64 32`. `NODE_ENV` vaut déjà `production` dans l'image.
4. **Déploie**, puis ouvre le domaine : l'app demande ce code, ton prénom et un mot de passe de 12 caractères au moins.
5. Une fois le compte créé, supprime `SETUP_CODE` et redéploie : personne ne pourra créer de compte, même si la base est vidée.

HTTPS est obligatoire : sans lui, le cookie de connexion, le mode hors ligne et la caméra ne marchent pas.

Les tables se créent et évoluent toutes seules au démarrage (`apps/api/migrations`).

## Installer sur le téléphone

- iPhone : Safari, Partager, « Sur l'écran d'accueil »
- Android : Chrome, menu, « Installer l'application »

## Mot de passe oublié

Dans un terminal du serveur :

```sh
docker exec -it <conteneur> node apps/api/src/resetPassword.ts
```

Les autres appareils sont déconnectés, les données restent.

## Vérifier après un déploiement

- `https://ton-domaine/api/health` répond.
- Une saisie faite sur le téléphone apparaît sur l'ordinateur.
- La sauvegarde de la base figure dans Quai.

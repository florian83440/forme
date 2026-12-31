# Suivi nutrition et sport

App personnelle pour téléphone et ordinateur, en français, pour une seule personne : noter ses repas très vite, comprendre l'effet d'un écart, suivre ses séances, sa fatigue et son poids. Une maquette cliquable existe ; la vraie app reste à construire.

## À lire avant de coder

1. `docs/01-produit.md` : pour qui, pourquoi, priorités
2. `docs/02-ecrans.md` : chaque écran, avec son image dans `images/`
3. `docs/03-donnees-et-calculs.md` : données à enregistrer et formules exactes
4. `docs/charte/charte.md` et `docs/charte/tokens.json` : charte Granit, version 2 (elle passe avant la maquette et les images pour le rendu)
5. `docs/04-technique.md` : stack proposée et ordre de construction
6. `docs/05-a-decider.md` : ce qui n'est pas tranché, à demander

`maquette/index.html` s'ouvre dans un navigateur et sert de référence pour le rendu et le comportement. En cas de désaccord entre un document et la maquette, demande.

## Règles

- Tout le texte de l'app est en français, tutoiement, phrases courtes. Jamais de reproche ni de rouge pour un écart alimentaire.
- La composition de l'accueil (assiette à droite, qui se remplit) est validée : ne la change pas sans demander.
- Police Lexend, couleurs de `tokens.json`, jamais de couleur en dur dans les composants.
- Couleurs de fatigue : gris, vert, jaune, rouge, toujours avec un mot à côté.
- Cible tactile de 44 px au minimum, texte de 13 px au minimum.
- Nombres au format français : 1 400 kcal, 62,5 kg, 1 h 15.
- Noter un repas habituel prend un geste. Toute étape ajoutée à la saisie doit être justifiée.
- Les séances sont remplies à la main. Un exercice non prévu s'ajoute en pleine séance.
- Les chiffres de la maquette (repas, poids, chronos, profil, historique) sont inventés. Ne les livre pas comme données de l'utilisateur : l'app démarre vide.
- Les calculs (texte vers calories, besoins, charge, fatigue) vont dans des fonctions pures, testées avec `donnees/exemples-de-calcul.json`.
- Crédits visibles dans l'app : « Dessin : Everkinetic, Workout Guide, CC BY-SA » sous chaque dessin d'exercice, et la silhouette (MIT). Garde les fichiers de licence.
- Commits : pas de co-auteur, aucune ligne « Co-Authored-By ».

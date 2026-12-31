# Technique

**Aucune stack n'est choisie.** Voici une proposition à valider avec Florian.

## Proposition : une app web installée sur l'écran d'accueil

- React, TypeScript et Vite, en PWA. Données dans une base en ligne privée, avec un compte par personne, et une copie dans IndexedDB sur chaque appareil pour marcher sans réseau
- Pourquoi : la maquette est déjà en HTML, il n'y a pas de compte développeur Apple à payer, et Florian peut l'essayer vite sur son iPhone
- Limites : pas d'accès à Apple Santé, et il faut gérer la synchronisation. **Décidé par Florian : les données sont communes au téléphone et à l'ordinateur, avec un compte privé.** Décidé ensuite : l'inscription est ouverte à tous, par e-mail et mot de passe, et chacun ne voit que ses données. Une séance notée à la salle, même sans réseau, doit apparaître ensuite sur l'ordinateur. Ce sont des données de santé : accès réservé à son compte, contrôlé côté serveur, connexion chiffrée, suppression complète possible. Le service reste à choisir (voir `05-a-decider.md`). Prévois tôt un export et un import en fichier, et demande la persistance avec `navigator.storage.persist()`
- Les notifications demandent iOS 16.4 ou plus et l'app installée sur l'écran d'accueil ([guide](https://www.magicbell.com/blog/pwa-ios-limitations-safari-support-complete-guide)). Elles exigent aussi un petit serveur d'envoi

L'autre voie est une app native (Expo ou Swift), à préférer si Apple Santé ou la montre deviennent importants dès la V1.

## Ordre de construction

1. **Socle et nutrition** : charte, navigation, accueil, saisie en texte et habituels, compte et synchronisation, export
2. **Écarts, planification, profil** : objectifs réels, impact sur la semaine
3. **Séances** : semaine, ajout en texte, séance de salle, exercices et dessins
4. **Charge et corps** : condition et fatigue, progressions, silhouette
5. **Bilan** : calendrier, pesées, poids et performances ensemble
6. **Version ordinateur** : une seule app, avec une mise en page large dès l'étape 3 pour le sport, puis pour le suivi et le bilan
7. **Ensuite** : rappels, alertes de sèche

Chaque étape doit être utilisable seule sur l'iPhone. L'étape 1 vise le vrai frein de Florian : la saisie.

Le scan de codes-barres, demandé par Florian, vient juste après l'étape 1.

## Critères d'acceptation de l'étape 1

- Un repas habituel se note en un geste depuis l'accueil, et s'annule
- « 80g pates, 150 poulet » donne 456 kcal et 45 g de protéines
- Les données restent après fermeture et sans réseau, puis se synchronisent
- Un repas noté sur l'iPhone apparaît sur l'ordinateur
- Personne ne peut lire les données d'un compte sans s'y connecter
- L'app démarre vide, avec un état vide clair
- Les tests de calcul passent, et l'accueil correspond à `images/01-accueil.png`

## Code-barres

- **Lecture** : `BarcodeDetector` est désactivé par défaut dans Safari sur iPhone ([Can I use](https://caniuse.com/mdn-api_barcodedetector_barcodedetector)). Utilise le paquet npm `barcode-detector` (MIT), qui apporte la même API avec ZXing en WebAssembly. Héberge le fichier `.wasm` avec l'app
- **Caméra** : `getUserMedia`, donc HTTPS et autorisation de Florian. Des bugs de caméra ont été signalés dans les apps web installées sous iOS 17 ([WebKit 273938](https://bugs.webkit.org/show_bug.cgi?id=273938)). **Teste ce point en premier sur son iPhone (iOS 18.7)**, app installée. Secours : photo du code avec `<input type="file" capture>`, puis saisie du numéro
- **Produit** : [Open Food Facts](https://openfoodfacts.github.io/openfoodfacts-server/api), API v3, 15 lectures par minute, licence ODbL avec mention de la source. L'API demande un User-Agent avec un contact : demande à Florian lequel utiliser. Vérifie aussi que l'API accepte les appels depuis un navigateur, sinon passe par un petit relais
- **Fiabilité** : la base est remplie par des volontaires, sans garantie. Affiche toujours les valeurs avant l'ajout et laisse-les modifier. Une valeur absente n'est pas zéro
- **Mémoire** : enregistre chaque produit scanné par son code, avec les corrections de Florian, pour le retrouver sans réseau

## Reprise de la maquette

`maquette/index.html` contient le gabarit, les données d'exemple et la logique. Reprends les règles de calcul et le rendu, pas l'architecture : c'est un prototype avec un petit moteur d'affichage maison et des styles en ligne. Une version de développement devra aussi héberger Lexend localement pour marcher sans réseau.

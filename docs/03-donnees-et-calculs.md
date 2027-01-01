# Données et calculs

Les règles ci-dessous sont celles de la maquette. Les seuils et répartitions marqués « à ajuster » sont des hypothèses simples, pas des valeurs scientifiques.

## À enregistrer

- **Profil** : poids de départ, poids actuel, poids visé, taille, âge, sexe facultatif, rythme (0,25, 0,5 ou 0,75 kg par semaine), objectifs de calories, protéines, jours notés, séances
- **Pesée** : date, poids. Absent de la maquette, nécessaire pour la tendance
- **Repas noté** : date, moment, habituels choisis, texte, choix cru ou cuit, ou estimation, avec les calories et protéines figées à la saisie
- **Repas prévu** : même forme, non compté tant qu'il n'est pas confirmé
- **Habituel** : moment, nom, calories, protéines
- **Écart** : date, type, quantité, calories
- **Sport** : nom, distance ou non, couleur, zones travaillées, retiré ou non. Chacun choisit les siens dans un catalogue ou les crée. Un sport retiré garde ses séances
- **Séance** : date, sport, durée, ressenti, distance, faite ou prévue, exercices
- **Séance type** : nom, exercices et leurs séries. Salle uniquement
- **Exercice de séance** : nom, zone, séries. Chaque série a ses répétitions, son poids et son état. La progression suit la série faite la plus lourde

## Texte vers calories

Référence : fonction `parse` dans `maquette/index.html`, données dans `donnees/aliments.json`.

- Séparateurs : virgule, point-virgule, plus, retour à la ligne, « et », « avec ». Une virgule entre deux chiffres est une décimale
- Majuscules, accents, œ et pluriels ignorés. Le mot reconnu le plus long gagne (« pain complet » avant « pain »)
- Unités : g, kg, ml, cl, l. Sans unité : grammes, sauf un nombre de 12 au plus pour un aliment qui se compte à la pièce
- Sans quantité : portion moyenne, signalée à l'écran
- « cuit » dans le texte, ou le bouton, change les valeurs par 100 g. Par défaut : cru

### Source des valeurs

- `aliments.json` reprend la table Ciqual 2025 de l'Anses. Chaque aliment garde son code et son nom Ciqual
- Skyr et whey n'y figurent pas : valeurs moyennes, à remplacer par l'étiquette du produit de Florian
- « Fruits rouges » est la moyenne de fraise, framboise et myrtille, car Ciqual ne donne pas de calories pour le mélange
- Protéines : colonne « N x facteur de Jones ». Énergie : règlement UE 1169/2011
- Les portions, les compositions des habituels et des écarts sont des hypothèses. Seules les valeurs pour 100 g sont officielles
- Les estimations Léger, Normal et Copieux ne viennent pas de Ciqual

`ciqual-2025.json` contient les 3 484 aliments, pour élargir la reconnaissance et la recherche. Une valeur `null` veut dire « non connue », jamais zéro (143 aliments n'ont pas de calories). Les valeurs notées « < x » dans la table sont enregistrées à x.

Le fichier vient de trois conversions publiques de la table, identiques entre elles sur les calories, protéines, glucides et lipides. Le fichier d'origine n'a pas pu être comparé directement : il est sur [Zenodo](https://zenodo.org/records/17550133).

## Besoins et objectifs

- Dépense au repos (Mifflin-St Jeor) : 10 × poids + 6,25 × taille − 5 × âge, puis +5 (homme), −161 (femme), −78 (non précisé, milieu des deux)
- Dépense totale : × 1,375 jusqu'à 2 séances par semaine, × 1,55 au-delà. Plafonné à 1,55 : le nombre de séances ne dit ni leur durée, ni l'activité du reste de la journée. La maquette garde l'ancien palier (× 1,725 dès 6 séances)
- Calories conseillées : dépense totale ± rythme × 1 100, jamais sous la dépense au repos, arrondi à 50
- Protéines conseillées : 2 g par kg, arrondi à 10 g
- Déficit de la semaine : (dépense totale − objectif de calories) × 7. Un kilo vaut environ 7 700 kcal
- Impact d'un écart : déficit moins calories de l'écart, converti en kilos

## Charge

- Charge d'une séance : durée en minutes × ressenti (Facile 4, Moyen 6, Dur 8, À fond 10)
- Durée d'une séance de salle dans la maquette : 4 min par série cochée. À remplacer par la durée réelle
- Condition : moyenne exponentielle de la charge quotidienne sur 42 jours. Fatigue : sur 7 jours. Fraîcheur : condition − fatigue
- Niveau : fatigue ÷ condition. Repos jusqu'à 0,85, Basse jusqu'à 1,08, Moyenne jusqu'à 1,25, Haute au-delà
- La condition demande environ 6 semaines de données avant d'être fiable. L'app doit le dire au début

## Fatigue par zone (à ajuster)

- Une séance de salle détaillée répartit sa charge selon les séries et les zones de chaque exercice (`exercices.json`, poids de 1 à 3). Les autres suivent `zones-et-sports.json` pour la salle, le combat, la course et le vélo, et `sportPresets.ts` pour les autres sports du catalogue (hypothèses à ajuster). Un sport créé partage sa charge à parts égales entre les zones choisies, ou tout le corps sans choix
- Fatigue d'une zone : somme des charges reçues × exp(−jours écoulés ÷ 2)
- Niveaux : Repos sous 5, Basse sous 45, Moyenne sous 100, Haute à partir de 100
- Récupération estimée : 2 × ln(fatigue ÷ 45) jours, arrondi au-dessus
- La maquette ne compte que la semaine affichée. La vraie app doit prendre les 14 derniers jours, sinon tout repart à zéro le lundi

## Fichiers de `donnees/`

| Fichier | Contenu |
| --- | --- |
| `aliments.json` | Aliments, mots reconnus, valeurs crues et cuites, portions |
| `ciqual-2025.json` | Table Ciqual complète : calories, protéines, glucides, lipides, fibres |
| `repas-habituels.json` | Habituels d'exemple, leur composition, et estimations par taille |
| `ecarts.json` | Types d'écart, leur composition, et facteurs de quantité |
| `exercices.json` | 29 exercices, dessins, zones, conseils |
| `zones-et-sports.json` | Zones, ressentis, répartition par sport, niveaux de fatigue |
| `silhouette.json` | Tracés du corps par zone, déjà regroupés |
| `exemples-de-calcul.json` | Entrées et résultats de la maquette, à reprendre en tests. `k` : 0 salle, 1 karaté et boxe, 2 course, 3 vélo |

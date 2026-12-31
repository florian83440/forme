# Granit

Granit est la charte de ton app de suivi nutrition et sport. Elle vient de tes réponses : te dépasser et maîtriser ton geste, être dehors, rester sobre, et ressentir de la fierté en ouvrant l'app. Elle est claire, calme et ronde, avec un seul éclat, l'ocre.

## Principes

- **Sobre d'abord.** Le blanc et la `pierre` occupent l'écran, le `charbon` porte le texte et les actions.
- **Deux mondes, deux aplats.** La `pierre` annonce la nutrition, le `sapin` annonce le sport.
- **L'ocre se mérite.** `ocre` marque le défi, la série en cours et le record. Une seule zone par écran, sinon il ne veut plus rien dire.
- **L'assiette est la signature.** Elle reste à droite de l'accueil, coupée par le bord, et se remplit repas après repas.

## Couleurs

- Texte sur `pierre` et `ocre` : `charbon`. Texte sur `sapin` et `charbon` : `blanc`.
- Texte secondaire : `texte-doux`, sur `blanc` seulement.
- Les jauges et courbes distinguent des mesures, pas des mondes : `sapin` pour l'énergie, `ocre-fonce` pour les protéines, `charbon` pour la condition. Toujours un libellé à côté, jamais la couleur seule.
- Calendrier du bilan : journée notée en `pierre` avec une coche `charbon`, séance faite en `sapin`.
- Fatigue, sur la courbe et la silhouette, à la demande de Florian : `fatigue-repos`, `fatigue-basse`, `fatigue-moyenne`, `fatigue-haute`, toujours avec le mot à côté. C'est la seule exception à la rareté des couleurs vives.
- Silhouette en vue Charge et semaines passées, du moins au plus travaillé : `piste`, `sapin-pale`, `sapin-moyen`, `sapin`.
- Sélecteurs et jauges posés sur l'aplat `sapin` : fond `sapin-profond`.
- **Pas de rouge pour un écart.** Un écart est une information, il s'affiche en `charbon` et `ocre-fonce`.
- Les aliments de l'assiette gardent leurs couleurs naturelles. Avec la fatigue, ce sont les seules couleurs vives hors de l'ocre.

## Version vive, sur ordinateur

Florian trouve la version ordinateur trop grise en teintes de base, et trop verte dans un premier essai : l'orange domine, le vert reste une petite touche. À partir de 1 180 px de large, les mêmes rôles prennent ces couleurs. Le téléphone garde les teintes de base.

| Rôle | Téléphone | Ordinateur |
| --- | --- | --- |
| Aplat nutrition | `pierre` | `vif-soleil` |
| Aplat sport, page active, choix sélectionné, série faite | `sapin`, texte `blanc` | `vif-orange`, texte `charbon` |
| Fond des dessins, courbes, jauges de sport | `sapin` | `vif-orange-fonce` |
| Fond des jauges sur l'orange | `sapin-profond` | `vif-orange-profond` |
| Champs, pistes, sélecteurs | `piste` | `vif-creme` |
| Contours | `pierre` | `vif-contour` |

- Une couleur par sport : salle `vif-orange`, karaté et boxe `vif-prune`, course `vif-bleu`, vélo `vif-vert`. Pleine si la séance est faite. Pâle (`-pale`) si elle est prévue, avec un texte `charbon`. Le nom du sport est toujours écrit.
- Texte `charbon` sur `vif-orange`, jamais `blanc` : le contraste serait trop faible. Le `blanc` va sur `vif-orange-fonce`, `vif-prune`, `vif-bleu` et `vif-vert`.
- Tuiles de l'accueil : énergie sur `vif-soleil-pale`, protéines sur `vif-orange-pale`, poids sur `vif-bleu-pale`, déficit sur `vif-vert-pale`.
- Les couleurs de fatigue ne changent pas.

## Typographie

Une seule police, Lexend, gratuite sur Google Fonts. Graisse 600 pour les titres et les chiffres, 700 pour les boutons, 400 pour le texte. Jamais de titre tout en capitales, jamais moins de 13px.

## Formes

- Tout est arrondi : boutons `rayon-bouton`, cartes `rayon-carte`, bas de l'aplat `rayon-aplat`, sur l'écran de séance seulement.
- Aucune ombre floue ni dégradé. Seule l'assiette a une ombre plate, en `pierre-ombre`.
- Cible tactile de 44px au minimum, bouton courant 48px, bouton principal en bas d'écran 54px.
- Un seul bouton `charbon` plein par zone. Les autres ont un contour de 2px.

## Icônes et dessins

- Icônes au trait de 2px, bouts ronds, sur une grille de 24px. Trait de 2,8px pour l'onglet actif.
- Personnages d'exercices de Workout Guide : trait `blanc` sur `sapin`, sans autre effet.
- En séance, la liste d'exercices passe d'abord. Le grand dessin s'ouvre en touchant un exercice.
- Crédit obligatoire sous chaque dessin : « Dessin : Everkinetic, Workout Guide, CC BY-SA ».
- Pas d'emoji. Pas de logo pour l'instant : le nom de l'app s'écrit en Lexend 600.

## Ton

L'app te tutoie, parle court et te lance des défis atteignables. Elle ne te juge pas.

| Moment | On écrit | On évite |
| --- | --- | --- |
| Semaine en cours | Plus que 2 jours pour ton 5 sur 7 | Tu as raté 2 jours |
| Écart noté | C'est noté. Voici l'effet sur ta semaine | Attention, tu as dépassé |
| Record | 65 kg, ta meilleure série | Incroyable !!! |
| Retour après une pause | On reprend : un repas à noter ce soir | Ça fait 4 jours que tu n'as rien noté |

Les nombres s'écrivent à la française : 1 400 kcal, 1 h 15, 62,5 kg.

# Un seau de balles

Un practice de golf en 3D, dans le navigateur. Une caméra te filme, tu fais ton swing les mains vides, et la balle part selon la vitesse de tes mains et ta posture.

Trois séances. Le seau libre donne trente balles, avec le club que tu veux, et garde ton record à chaque club. Les drapeaux en donnent dix : un green s'allume, et plus la balle finit près du trou, plus tu marques. Au concours de drive, tu en as six, et seules comptent celles qui s'arrêtent entre les piquets.

Un tracteur ramasse les balles sur le terrain. On peut le viser.

## Jouer

1. Ouvre https://nightf69.github.io/golf/ dans Chrome ou Edge, sur un PC, branché à la télé si tu peux. (La page existe une fois GitHub Pages activé sur ce dépôt.)
2. Choisis la caméra du PC, ou le téléphone : dans ce cas, scanne le code affiché à l'écran.
3. Place-toi à deux ou trois mètres de la caméra, face à elle, visible de la tête aux pieds, avec de la place au-dessus de la tête et sur les côtés.
4. Suis l'échauffement. Le dernier swing, fait à fond, donne ta force : il vaudra 100 %.

Joue les mains vides. Un vrai club chez toi finirait dans la télé.

## Les gestes

Joins les mains devant toi et reste immobile : une note te dit que la balle est prête. Monte, frappe, finis ton geste. Un demi-swing donne une balle plus courte.

Lève une seule main au-dessus de la tête pour changer de club : la gauche pour un club plus court, la droite pour un plus long. Les deux mains passent à la balle suivante, et relancent une séance depuis l'écran de fin.

Les gauchers le choisissent sur l'accueil. Tout est inversé pour eux.

## Au clavier

Maintiens Espace pour monter, relâche pour frapper, puis appuie une fois encore quand le rond passe sur le trait blanc. Trop tôt, un droitier envoie la balle à gauche ; trop tard, à droite. Les flèches haut et bas changent de club, gauche et droite visent. Échap met en pause, M coupe le son.

## Ce que voit la caméra

Elle voit ton corps. Elle ne voit pas de club, et le jeu ne connaît donc pas l'angle de la face. Voici ce qu'il fait des points du corps.

La distance vient de la vitesse des mains pendant la descente, comparée à ton meilleur swing. La direction est déduite de ta posture : une tête qui glisse vers la cible ou une montée trop rapide font dévier la balle, un corps qui se redresse abîme le contact. C'est une règle de jeu. Elle ne remplace pas un vrai radar, et un bon score ici ne dit pas que ta balle irait droit dehors.

L'image reste dans l'appareil qui filme. Avec le téléphone, seules les positions de dix-sept points du corps partent vers le PC, en liaison directe. Le service public de PeerJS met les deux appareils en relation au départ. S'il ne répond pas, il reste la caméra du PC.

## Le vol de la balle

La balle subit la traînée de l'air et la portance due à sa rotation. Les coefficients ont été réglés sur les moyennes du PGA Tour publiées par TrackMan : avec ces vitesses de départ, le jeu retrouve les distances de vol à 4 % près, du driver (266 yards calculés, 275 mesurés) au pitch (133 pour 136). Les vitesses du joueur sont plus basses que celles du circuit : un swing plein porte à 219 mètres au driver, 141 au fer 7, 80 au sandwedge.

Seule la ligne du driver a été revérifiée en ligne. Les autres viennent de la même table, recopiée de mémoire.

## Ce qui a été essayé, et ce qui ne l'a pas été

Aucune vraie personne n'a encore joué avec la caméra. Les essais ont été faits avec le golfeur du jeu, filmé de face par une caméra virtuelle et lu par MediaPipe : six swings, quatre de droitier et deux de gaucher. Les six sont reconnus, et l'instant de la frappe tombe à moins de sept centièmes de seconde du vrai. Les mêmes films ont été rejoués 1 440 swings durant en ajoutant du tremblement aux points, à 12, 20 et 30 lectures par seconde : le jeu les voit tous et n'en invente aucun. La vitesse lue varie alors de 5 à 15 % d'un essai à l'autre pour un même geste.

La main levée qui change de club n'a été essayée qu'avec des points fabriqués.

Un salon sombre, des habits amples ou un geste moins propre donneront de moins bons chiffres.

Une séance complète a été jouée avec ce film à la place de la webcam, échauffement compris. La liaison avec le téléphone a été testée entre deux fenêtres du même ordinateur, sans vrai téléphone. Le jeu n'a pas été mesuré sur une vraie carte graphique.

## Si le jeu rame

Au chargement, le jeu chronomètre la carte graphique et choisit une qualité d'image. La page peut se recharger une ou deux fois au premier lancement, le temps de trouver la bonne. En partie, il baisse la définition dès que des images arrivent en retard. Le menu pause permet de choisir l'image à la main.

Si l'accueil prévient que la 3D est calculée sans la carte graphique, active l'accélération graphique dans les paramètres du navigateur, rubrique Système. Un PC portable sur batterie peut aussi brider le navigateur : branche-le.

## Réglages dans l'adresse

`?qualite=haute`, `moyenne`, `basse` ou `legere` fixe la qualité d'image.

`?lecture=CPU-lite` force la lecture du corps sur le processeur, utile si la carte graphique pose problème. Autres valeurs : `GPU-full`, `GPU-lite`, `CPU-full`.

## Lancer en local

Il n'y a rien à compiler.

```bash
python3 -m http.server 8000
```

Puis ouvre http://localhost:8000. La caméra du téléphone exige une adresse en https : elle ne marche donc qu'une fois le jeu en ligne.

## Le code

`js/main.js` tient les écrans, les entrées et la boucle. `balle.js` contient les clubs, la frappe et la physique du vol, `partie.js` les règles des trois séances. `terrain.js` fait l'herbe et le relief, `arbres.js` le bois, `practice.js` tout ce qui est posé dessus : tapis, panneaux, drapeaux, ramasseur. `golfeur.js` dessine et anime le personnage à partir de dix positions du swing. `vue.js` place la caméra, `rendu.js` fait l'image, `son.js` les bruits et la musique, `reglage.js` choisit la qualité d'image.

`pose.js` ouvre la webcam, `swing.js` transforme les points du corps en coup de golf, `echauffement.js` enchaîne les gestes du début, `lien.js` relie le téléphone.

`outils/sons/` contient le montage des sons et ne sert pas au jeu.

## Sources

Terrain, arbres, golfeur et textures sont faits par du code. Musiques et bruitages viennent d'enregistrements CC0 dont la liste est dans `sons/SOURCES.md`.

Bibliothèques incluses dans `vendor/` : Three.js (MIT), MediaPipe Tasks Vision et ses modèles de pose (Apache 2.0), PeerJS (MIT), qrcode-generator de Kazuhiko Arase (MIT). Polices : Shrikhand et Rethink Sans (SIL Open Font License 1.1).

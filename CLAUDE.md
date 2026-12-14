# Galaxy Drill — mémoire du projet

Idle shooter néon pour Android. Un vaisseau (triangle) flotte au-dessus d'une planète-cube géante (pas de murs) et la creuse automatiquement avec plusieurs armes ; les cellules détruites rapportent des CR, qu'on réinvestit en niveaux d'armes.

## Décisions figées
- **Direction visuelle** : celle des captures fournies par l'utilisateur (HUD sobre sur fond gris sombre + grille discrète, terrain pixel-cube creusé par le haut avec contour blanc en escalier, cartes d'armes avec DPS/pastilles/barre, boutons à coins cyan, police monospace, textes en français). Néon = cyan/magenta/jaune/vert, lueurs via sprites pré-rendus (jamais `shadowBlur`). Ne pas changer cette trame sans demande.
- **Règles de jeu validées** : aucun tap pour détruire (tout est automatique ; seul le bonus « ? » se ramasse au doigt). Les cubes intacts sont sombres et uniformes ; le dégradé de couleur n'apparaît QUE sur un cube touché (plus il est abîmé, plus il est néon vif). Une planète n'est détruite qu'une fois TOUS ses cubes cassés. Planètes géantes (rayon 11→45 cubes, +4 boss ; 400 à 7 600 cubes de 16 px (cf. capture de référence)) bien plus grandes que l'écran : la caméra suit le vaisseau (gardé à ~40 % de la hauteur, donc jamais sous le HUD), qui creuse de n'importe quel côté : il vise le bloc exposé le plus proche et vole dans les cavernes déjà vidées. Le contour blanc lumineux suit TOUS les bords exposés (dessus, dessous, côtés). La mini-carte (HUD haut droite) dessine la planète réelle (1 pixel = 1 cube, effacé à chaque destruction), le cadre de la caméra et le vaisseau. Jamais de long tunnel (la planète tomberait en poussière de cubes isolés) : `burnAt` (propagation aux voisins) existe mais les tirs directs l'appellent avec 1 cube max. Comportement calqué sur la vidéo de référence : le vaisseau reste posté (~4,5 cubes de la paroi, léger flottement, ressort amorti) et ne se déplace que quand plus aucun cube exposé n'est à portée (RANGE 9 cubes) ; chaque tir d'Impulsion part vers un cube exposé au hasard dans la portée (paroi grignotée à plusieurs endroits), les missiles aussi. Cube touché = carré blanc ; « +X CR » par cube détruit. Il pivote vers sa cible et tire en biais.
- **Techno** : HTML5 Canvas 2D + JS vanilla, zéro dépendance, emballé en APK avec Capacitor (`docs/PLAN.md`). Léger : ~32 Ko, aucun asset binaire.
- **Perf** : objets poolés, aucune allocation dans la boucle, dessin du terrain batché par teinte et culling, DPR ≤ 2, mode éco 30 fps.
- **Économie** : `www/econ.js` est la seule source des chiffres (jeu + `tools/sim.js`). Un bouton d'amélioration par arme (dégâts +15 %/niv, cadence +1 palier / 2 niv). Rythme volontairement très lent (demande utilisateur, 2 fois) : planète 1 ≈ 6 min, 5 ≈ 13 min, 25 ≈ 55 min, puis prestige. Un cube encaisse plusieurs tirs (PV de base 3). Tirs directs (Impulsion, Laser) : SEUL le cube touché, pas de zone d'impact, surplus perdu. Seul le missile a une petite zone (rayon 1,8 cube). Cadences basses (Impulsion 0,9/s, plafond 6/s), vaisseau lent.
- Pas de marque/asset d'un autre jeu : noms d'armes et visuels propres (Impulsion, Laser, Missile, Foreuse).

## Sauvegarde
Clé `localStorage` `galaxydrill.v3` (v1/v2 effacées au chargement). Changer la clé = remettre la progression à zéro.

## Commandes
- `node tools/sim.js 60` : simule 60 min de progression (vérifier après toute modif d'économie).
- `node tools/bundle.js` : produit `dist/galaxy-drill-preview.html` (aperçu autonome).
- Ouvrir `www/index.html` dans un navigateur pour jouer ; `window.__GD` expose l'état pour déboguer.

## Fichiers
`www/econ.js` économie · `www/game.js` moteur+UI · `www/index.html` structure+CSS · `docs/PLAN.md` plan/roadmap/Android.

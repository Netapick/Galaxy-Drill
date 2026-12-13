# Galaxy Drill — mémoire du projet

Idle shooter néon pour Android. Un vaisseau (triangle) flotte au-dessus d'une planète-cube géante (pas de murs) et la creuse automatiquement avec plusieurs armes ; les cellules détruites rapportent des CR, qu'on réinvestit en niveaux d'armes.

## Décisions figées
- **Direction visuelle** : celle des captures fournies par l'utilisateur (HUD sobre sur fond gris sombre + grille discrète, terrain pixel-cube creusé par le haut avec contour blanc en escalier, cartes d'armes avec DPS/pastilles/barre, boutons à coins cyan, police monospace, textes en français). Néon = cyan/magenta/jaune/vert, lueurs via sprites pré-rendus (jamais `shadowBlur`). Ne pas changer cette trame sans demande.
- **Règles de jeu validées** : aucun tap pour détruire (tout est automatique ; seul le bonus « ? » se ramasse au doigt). Les cubes intacts sont sombres et uniformes ; le dégradé de couleur n'apparaît QUE sur un cube touché (plus il est abîmé, plus il est néon vif). Une planète n'est détruite qu'une fois TOUS ses cubes cassés. Planètes géantes (rayon 16→45 cubes, +4 boss ; 800 à 7 600 cubes de 12 px) bien plus grandes que l'écran : la caméra suit le vaisseau (gardé à ~40 % de la hauteur, donc jamais sous le HUD), qui vole juste au-dessus de la surface. La mini-carte (HUD haut droite) dessine la planète réelle (1 pixel = 1 cube, effacé à chaque destruction), le cadre de la caméra et le vaisseau. Les tirs perforent : le surplus de dégâts traverse vers le cube suivant (`hit()` renvoie le reste). Le vaisseau est dynamique : il vole librement (ressort amorti vers des points de vol), pivote vers sa cible et tire en biais (rayons, laser, missiles, foreuse orientés).
- **Techno** : HTML5 Canvas 2D + JS vanilla, zéro dépendance, emballé en APK avec Capacitor (`docs/PLAN.md`). Léger : ~32 Ko, aucun asset binaire.
- **Perf** : objets poolés, aucune allocation dans la boucle, dessin du terrain batché par teinte et culling, DPR ≤ 2, mode éco 30 fps.
- **Économie** : `www/econ.js` est la seule source des chiffres (jeu + `tools/sim.js`). Un bouton d'amélioration par arme (dégâts +15 %/niv, cadence +1 palier / 2 niv). Cible : planète 45 ≈ 15 min, planète 65 ≈ 40 min, puis prestige.
- Pas de marque/asset d'un autre jeu : noms d'armes et visuels propres (Impulsion, Laser, Missile, Foreuse).

## Commandes
- `node tools/sim.js 60` : simule 60 min de progression (vérifier après toute modif d'économie).
- `node tools/bundle.js` : produit `dist/galaxy-drill-preview.html` (aperçu autonome).
- Ouvrir `www/index.html` dans un navigateur pour jouer ; `window.__GD` expose l'état pour déboguer.

## Fichiers
`www/econ.js` économie · `www/game.js` moteur+UI · `www/index.html` structure+CSS · `docs/PLAN.md` plan/roadmap/Android.

# Galaxy Drill — design, plan, Android

## Design (GDD court)
- **Boucle** : armes auto-tirent → cellules détruites = CR → acheter des niveaux d'arme → planètes plus dures → prestige.
- **Terrain** : planète-cube géante uniquement (surface blanche en escalier, caméra qui suit le vaisseau). Objectif = détruire TOUS ses cubes (rayon 16→45 cubes, `Econ.radiusAt`). Le surplus de dégâts creuse un cratère autour de l'impact. PV/valeur par cube ×1,15/planète. Tous les 10 : boss (PV ×3). AUTO = planète suivante, FARM = reste.
- **Armes** (déblocage 0 / 4K / 200K / 8M CR) : Impulsion (traits instantanés, canons multiples), Laser (faisceau continu, perce N cellules), Missile (zone), Foreuse (traverse N cellules).
- **Revenus** : multiplicateur = (1 + 0,25 × points de prestige) × boost ×2 ; hors-ligne = 50 % du revenu/s, max 2 h. Bonus « ? » volant (tap = ~1 min de revenus). Pas de tir manuel : le joueur ne tape jamais pour détruire.
- **Gemmes** ◆ : +1 par planète, +3 par boss (dépense à venir : compétences).

## Fait (aperçu v0.8)
v0.8 : comportement de la vidéo de référence (vaisseau posté, tirs répartis sur les cubes à portée, carré blanc à l'impact, « +X CR » par cube).
v0.7 : tirs directs sans zone d'impact, cadences ÷2 à ÷3, cubes plus résistants, vaisseau plus lent, planète 1 plus petite (planète 1 ≈ 6 min, 25 ≈ 55 min).

v0.6 : dégâts ÷2, cadences ×0,7, zones touchées réduites, vaisseau/projectiles plus lents (planète 45 ≈ 40 min).

v0.5 : cubes 16 px, contour sur tous les bords, creusage par cratères, vaisseau qui entre dans les cavernes, mini-carte de la planète réelle, progression remise à zéro.

v0.4 : murs supprimés, planètes géantes avec caméra, dégâts perforants, rééquilibrage (planète 45 ≈ 13 min, 65 ≈ 37 min).

v0.3 : cubes sombres qui s'illuminent en dégradé selon les dégâts, vaisseau libre et orienté, tirs en biais, traînée de réacteur, nébuleuses, scintillement, secousse sur planète/boss, tap de destruction supprimé.

Jeu jouable complet : terrain, 4 armes, achats ×1/×10/×100, déblocages, boost (gratuit, emplacement d'une pub récompensée), prestige, bonus « ? », sauvegarde locale, hors-ligne, paramètres (particules, mode éco).

## Reste à faire
1. **Contenu** : navigation entre planètes/galaxies (multiplicateurs par galaxie), planètes thématiques (océan/lave…), 2 armes de plus.
2. **Méta** : compétences (gemmes, équipables, niveaux), coffres, succès, quêtes.
3. **Feel** : sons/musique WebAudio synthétisés (0 Ko d'asset), vibration, tremblement d'écran sur boss, nombres de dégâts.
4. **Monétisation (optionnelle)** : pub récompensée pour le boost, achats intégrés (suppression pubs, packs). Rien d'intégré pour l'instant.
5. **Équilibrage** : `tools/sim.js` après chaque changement ; tests joueurs sur la courbe post-prestige.
6. **Qualité** : test sur appareils d'entrée de gamme (cible 60 fps, 30 en éco), mesure batterie, pause en arrière-plan (déjà couverte par `requestAnimationFrame`).

## Android (Capacitor)
Prérequis (pas disponibles dans cet environnement) : Node, JDK 17, Android SDK.
```
npm i
npx cap add android      # génère android/
npx cap sync android     # copie www/ dans l'app
npx cap open android     # Android Studio → Build > Generate Signed Bundle/APK
```
`capacitor.config.json` pointe sur `www/` (`appId com.galaxydrill.game`). À prévoir : icône + écran de démarrage, orientation portrait verrouillée (`AndroidManifest`), plein écran immersif, AdMob/Play Billing via plugins si monétisation.

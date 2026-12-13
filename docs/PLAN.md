# Galaxy Drill — design, plan, Android

## Design (GDD court)
- **Boucle** : armes auto-tirent → cellules détruites = CR → acheter des niveaux d'arme → planètes plus dures → prestige.
- **Terrain** : planète-cube géante (anneaux de teintes, surface blanche en escalier) ou mur plein. Objectif d'un secteur = détruire TOUS ses cubes (la planète tient entièrement à l'écran ; rayon 7→14 cubes, `Econ.radiusAt`), les PV/valeurs par cellule croissent de ×1,17/secteur. Tous les 10 : boss (PV ×3). AUTO = planète suivante, FARM = reste.
- **Armes** (déblocage 0 / 4K / 200K / 8M CR) : Impulsion (traits instantanés, canons multiples), Laser (faisceau continu, perce N cellules), Missile (zone), Foreuse (traverse N cellules).
- **Revenus** : multiplicateur = (1 + 0,25 × points de prestige) × boost ×2 ; hors-ligne = 50 % du revenu/s, max 2 h. Bonus « ? » volant (tap = ~1 min de revenus). Pas de tir manuel : le joueur ne tape jamais pour détruire.
- **Gemmes** ◆ : +1 par planète, +3 par boss (dépense à venir : compétences).

## Fait (aperçu v0.3)
v0.3 : cubes sombres qui s'illuminent en dégradé selon les dégâts, vaisseau libre et orienté, tirs en biais, traînée de réacteur, nébuleuses, scintillement, secousse sur planète/boss, tap de destruction supprimé.

Jeu jouable complet : terrain, 4 armes, achats ×1/×10/×100, déblocages, boost (gratuit, emplacement d'une pub récompensée), prestige, bonus « ? », sauvegarde locale, hors-ligne, paramètres (particules, mode éco).

## Reste à faire
1. **Contenu** : navigation entre planètes/galaxies (multiplicateurs par galaxie), planètes thématiques (océan/lave…), 2 armes de plus, mur à trous variés.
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

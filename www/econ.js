// Galaxy Drill — économie pure (aucune dépendance DOM) : utilisable par le jeu ET par tools/sim.js
(function (root) {
  'use strict';
  const WEAPONS = [
    // dmg/rate = valeurs de base ; dG/rG = croissance du coût ; rStep = +% cadence / niveau ; hits = cellules touchées (estimation sim)
    { id: 'pulse',   name: 'IMPULSION',   color: '#00f6ff', unlock: 0,   dmg: 1.5, rate: 0.9, cap: 6,  dBase: 10,   dG: 1.28, rBase: 25,   rG: 1.30, rStep: 0.05, hits: 1 },
    { id: 'laser',   name: 'LASER',   color: '#ff2bd6', unlock: 4e3, dmg: 7,   rate: 1.2, cap: 4,  dBase: 900,  dG: 1.28, rBase: 2500, rG: 1.30, rStep: 0.05, hits: 2 },
    { id: 'missile', name: 'MISSILE', color: '#ffe600', unlock: 2e5, dmg: 45,  rate: 0.3, cap: 1.2, dBase: 6e4,  dG: 1.28, rBase: 2e5,  rG: 1.32, rStep: 0.06, hits: 3 },
    { id: 'drill',   name: 'FOREUSE',   color: '#39ff14', unlock: 8e6, dmg: 450, rate: 0.2, cap: 0.8, dBase: 3e6,  dG: 1.28, rBase: 1e7,  rG: 1.32, rStep: 0.06, hits: 3 },
  ];
  const DMG_EFF = 1.15;          // multiplicateur de dégâts par niveau
  const HP_GROW = 1.15, HP_BASE = 3;   // PV d'un cube (les dégâts en trop traversent vers le cube suivant)
  const INC = { base: 150, g: 1.55, step: 0.10 }; // upgrade de revenu global

  const E = {
    WEAPONS, INC,
    dmg: (w, l) => w.dmg * Math.pow(DMG_EFF, l),
    rate: (w, l) => Math.min(w.cap, w.rate * (1 + w.rStep * l)),
    rateMaxed: (w, l) => w.rate * (1 + w.rStep * l) >= w.cap,
    dCost: (w, l) => Math.ceil(w.dBase * Math.pow(w.dG, l)),
    rCost: (w, l) => Math.ceil(w.rBase * Math.pow(w.rG, l)),
    iCost: (l) => Math.ceil(INC.base * Math.pow(INC.g, l)),
    incMult: (l) => 1 + INC.step * l,
    shots: (dl) => Math.min(5, 1 + Math.floor(dl / 12)),      // nb de canons Pulse
    pierce: (w, dl) => w.hits + Math.floor(dl / 15),            // pénétration laser/foreuse
    hpAt: (L) => HP_BASE * Math.pow(HP_GROW, L - 1),
    valueAt: (L) => 0.6 * HP_BASE * Math.pow(HP_GROW, L - 1),
    // forme du secteur L : boss tous les 10, planète sinon
    kind: (L) => (L % 10 === 0 ? 'boss' : 'planet'),
    // planète entière à l'écran : rayon en cubes (la taille d'un cube s'adapte à l'écran)
    radiusAt: (L) => Math.min(45, 11 + Math.floor(L * 0.75)) + (E.kind(L) === 'boss' ? 4 : 0), // planètes géantes, plus grandes que l'écran
    // objectif d'un secteur = nb de cellules à détruire (le terrain, lui, est bien plus grand)
    // nb de cubes à détruire = TOUS les cubes du secteur (approx. utilisée par la sim ; le jeu compte les vrais)
    goal: (L) => Math.round(Math.PI * Math.pow(E.radiusAt(L) + 0.3, 2)),
    rlvl: (l) => Math.floor(l / 2),   // un seul bouton d'amélioration : dégâts +1/niv, cadence +1 tous les 2 niv
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = E; else root.Econ = E;
})(typeof window !== 'undefined' ? window : globalThis);

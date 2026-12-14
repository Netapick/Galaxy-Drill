// Équilibrage : acheteur glouton, un seul bouton d'amélioration par arme. Usage : node tools/sim.js [minutes=60]
const E = require('../www/econ.js'), minutes = +process.argv[2] || 60;
const st = E.WEAPONS.map((w, i) => ({ u: i === 0, l: 0 })), EFF = 0.7;
const dps = () => E.WEAPONS.reduce((s, w, i) => (st[i].u ? s + E.dmg(w, st[i].l) * E.rate(w, E.rlvl(st[i].l)) * (E.pierce(w, st[i].l)) * EFF : s), 0);
let money = 0, t = 0, L = 1; const log = [];
function buy() {
  const base = dps(); let best = null;
  E.WEAPONS.forEach((w, i) => {
    const x = st[i];
    if (!x.u) { if (money >= w.unlock) best = { c: w.unlock, f: () => (x.u = true), s: Infinity }; return; }
    const c = E.dCost(w, x.l); if (c > money) return;
    x.l++; const g = dps() - base; x.l--;
    if (!best || g / c > best.s) best = { c, f: () => x.l++, s: g / c };
  });
  return best;
}
while (t < minutes * 60 && L < 300) {
  const goal = E.goal(L), hp = E.hpAt(L) * goal, val = E.valueAt(L) * goal; let rem = hp;
  const t0 = t;
  while (rem > 1e-6 * hp && t < minutes * 60) {
    const d = dps(), dt = Math.min(rem / d, 1);
    rem -= d * dt; t += dt; money += val * (d * dt / hp);
    for (let k = 0; k < 50; k++) { const b = buy(); if (!b) break; money -= b.c; b.f(); }
  }
  log.push([L, E.kind(L), +(t - t0).toFixed(1), +(t / 60).toFixed(1)]); L++;
}
log.filter((r, i) => i < 3 || i % 5 === 4 || r[1] === 'boss').slice(0, 40).forEach((r) => console.log(`L${r[0]} ${r[1]} ${r[2]}s @${r[3]}min`));
console.log('final level', L, 'dps', Math.round(dps()), st.map((x) => (x.u ? x.l : '-')).join('/'));

// Galaxy Drill — idle mining shooter néon. Canvas 2D, zéro dépendance, objets poolés (pas d'allocation dans la boucle).
(function () {
  'use strict';
  const E = Econ, W = 360, SAVE_KEY = 'galaxydrill.v3', $ = (id) => document.getElementById(id);
  const cv = $('c'), ctx = cv.getContext('2d', { alpha: false });
  let H = 520, scale = 1, dpr = 1, time = 0;

  const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  function fmt(n) {
    if (!isFinite(n)) return '∞';
    if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : String(Math.floor(n));
    const e = Math.floor(Math.log10(n) / 3);
    if (e >= SUF.length) return n.toExponential(2);
    const v = n / Math.pow(1000, e); return v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0) + SUF[e];
  }
  const rnd = Math.random;

  // ---------- état ----------
  const S = { money: 0, level: 1, maxLevel: 1, auto: true, eco: false, fx: true, gems: 0, pp: 0, boost: 0, rate: 0, last: Date.now(), buy: 1,
    w: E.WEAPONS.map((w, i) => ({ u: i === 0, l: 0 })) };
  const mult = () => (1 + 0.25 * S.pp) * (S.boost > 0 ? 2 : 1);
  function load() {
    try {
      ['galaxydrill.v1', 'galaxydrill.v2'].forEach((k) => localStorage.removeItem(k)); // progression remise à zéro (v3)
      const o = JSON.parse(localStorage.getItem(SAVE_KEY)); if (!o) return;
      Object.assign(S, o, { buy: 1 });
      E.WEAPONS.forEach((_, i) => { S.w[i] = Object.assign({ u: i === 0, l: 0 }, o.w && o.w[i]); });
      const secs = Math.min((Date.now() - (o.last || Date.now())) / 1000, 7200);
      if (secs > 60 && S.rate > 0) { const g = S.rate * secs * 0.5; S.money += g; toast('Bon retour !<br>+' + fmt(g) + ' CR pendant votre absence'); }
    } catch (e) { /* stockage indisponible */ }
  }
  function save() { S.last = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }

  // ---------- sprites de lueur ----------
  const gc = {};
  function glow(color, size) {
    const k = color + size; if (gc[k]) return gc[k];
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'), r = size / 2, gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, size, size);
    return (gc[k] = c);
  }

  // ---------- fond : gris sombre + grille discrète ----------
  let bg = null;
  function buildBg() {
    bg = document.createElement('canvas'); bg.width = Math.ceil(W * scale * dpr); bg.height = Math.ceil(H * scale * dpr);
    const g = bg.getContext('2d'); g.scale(scale * dpr, scale * dpr);
    g.fillStyle = '#0e0e12'; g.fillRect(0, 0, W, H);
    [[W * 0.2, H * 0.18, 180, 'rgba(255,43,214,0.07)'], [W * 0.85, H * 0.35, 220, 'rgba(0,246,255,0.06)'], [W * 0.5, H * 0.05, 160, 'rgba(120,80,255,0.06)']].forEach(([x, y, r, c]) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    });
    g.strokeStyle = 'rgba(79,232,238,0.06)'; g.lineWidth = 1; g.beginPath();
    for (let x = 0; x <= W; x += 40) { g.moveTo(x + .5, 0); g.lineTo(x + .5, H); }
    for (let y = 0; y <= H; y += 40) { g.moveTo(0, y + .5); g.lineTo(W, y + .5); }
    g.stroke();
    const v = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  }
  const NS = 40, sx = new Float32Array(NS), sy = new Float32Array(NS);
  for (let i = 0; i < NS; i++) { sx[i] = rnd() * W; sy[i] = rnd() * 600; }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    scale = w / W; H = h / scale; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); buildBg();
  }

  // ---------- terrain : planète-cube géante ; on la creuse par le haut ----------
  const HUES = [180, 300, 55, 120, 270, 20, 210];
  const NB = 7, MAXC = 4000, BK = Array.from({ length: NB }, () => new Int16Array(MAXC)), BN = new Int16Array(NB);
  let T = null, respawn = 0.3;
  function build(L) {
    const kind = E.kind(L), hue = HUES[Math.floor((L - 1) / 2) % HUES.length], boss = kind === 'boss';
    const R = E.radiusAt(L), cols = 2 * R + 1, rows = cols, cs = 16; // plus grande que l'écran : la caméra suit le vaisseau
    const n = cols * rows, hp = new Float32Array(n), sh = new Uint8Array(n), top = new Int16Array(cols), hpc = E.hpAt(L) * (boss ? 3 : 1);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const dx = c - R, dy = r - R; if (dx * dx + dy * dy > (R + 0.3) * (R + 0.3)) continue;
      hp[r * cols + c] = hpc; sh[r * cols + c] = (rnd() * 2.6) | 0; // texture : 3 teintes sombres
    }
    let total = 0; for (let i = 0; i < n; i++) if (hp[i] > 0) total++;
    for (let c = 0; c < cols; c++) { let r = 0; while (r < rows && hp[r * cols + c] <= 0) r++; top[c] = r; }
    const w = cols * cs, map = document.createElement('canvas'); map.width = cols; map.height = rows;
    const mx = map.getContext('2d'); mx.fillStyle = `hsl(${hue},90%,42%)`;
    for (let i = 0; i < n; i++) if (hp[i] > 0) mx.fillRect(i % cols, (i / cols) | 0, 1, 1);
    return { map, mx, vis: new Uint32Array(n), kind, L, hue, cols, rows, cs, hp, sh, top, hpc, goal: total, done: 0, val: E.valueAt(L) * (boss ? 3 : 1), w, h: rows * cs,
      x: 0, y: 0, enter: 0,
      // 0-1 intact (sombre), 2-5 = dégâts croissants → néon vif
      pal: [`hsl(${hue},55%,7%)`, `hsl(${hue},60%,9.5%)`, `hsl(${hue},65%,12.5%)`, `hsl(${hue},85%,20%)`, `hsl(${hue},100%,32%)`, `hsl(${hue},100%,47%)`, `hsl(${hue},100%,68%)`],
      edge: `hsla(${hue},100%,60%,.35)` };
  }
  function cellIdx(x, y) {
    if (!T) return -1;
    const c = Math.floor((x - T.x) / T.cs), r = Math.floor((y - T.y) / T.cs);
    if (c < 0 || r < 0 || c >= T.cols || r >= T.rows) return -1;
    const i = r * T.cols + c; return T.hp[i] > 0 ? i : -1;
  }

  // ---------- argent ----------
  let incAcc = 0, incT = 0;
  function earn(v) { const a = v * mult(); S.money += a; incAcc += a; }

  // ---------- particules / anneaux / traits / textes (pools) ----------
  const NP = 200, px = new Float32Array(NP), py = new Float32Array(NP), pvx = new Float32Array(NP), pvy = new Float32Array(NP), pl = new Float32Array(NP), pml = new Float32Array(NP), psz = new Float32Array(NP), pc = new Array(NP).fill('#fff'); let pn = 0;
  function spark(x, y, color, n, sp, size, grav) {
    if (!S.fx) return;
    for (let k = 0; k < n; k++) { const i = pn, a = rnd() * 6.283, v = (0.3 + rnd()) * (sp || 90); pn = (pn + 1) % NP; px[i] = x; py[i] = y; pvx[i] = Math.cos(a) * v; pvy[i] = Math.sin(a) * v - (grav === 0 ? 0 : 30); pml[i] = pl[i] = 0.25 + rnd() * 0.3; psz[i] = size || 3; pc[i] = color; }
  }
  const rings = Array.from({ length: 8 }, () => ({ l: 0, x: 0, y: 0, r: 0, c: '#fff' })); let rn = 0;
  function ring(x, y, r, c) { const o = rings[rn]; rn = (rn + 1) % 8; o.l = 0.35; o.x = x; o.y = y; o.r = r; o.c = c; }
  const trc = Array.from({ length: 24 }, () => ({ l: 0, x1: 0, y1: 0, x2: 0, y2: 0 })); let tcn = 0;
  function tracer(x1, y1, x2, y2) { const o = trc[tcn]; tcn = (tcn + 1) % 24; o.l = 0.09; o.x1 = x1; o.y1 = y1; o.x2 = x2; o.y2 = y2; }
  const FN = 32, flx = new Float32Array(FN), fly = new Float32Array(FN), fll = new Float32Array(FN); let fln = 0;
  function flash(x, y) { flx[fln] = x; fly[fln] = y; fll[fln] = 0.18; fln = (fln + 1) % FN; }
  const texts = Array.from({ length: 12 }, () => ({ l: 0, x: 0, y: 0, t: '', c: '#fff' })); let tn = 0;
  function ftext(x, y, t, c) { const o = texts[tn]; tn = (tn + 1) % 12; o.l = 1.2; o.x = x; o.y = y; o.t = t; o.c = c || '#fff'; }

  // ---------- dégâts ----------
  // applique d au cube i ; renvoie les dégâts restants (surplus) une fois le cube détruit
  function hit(i, d) {
    const hp = T.hp, b = hp[i]; if (b <= 0) return d;
    const C = T.cols; flash(T.x + (i % C) * T.cs, T.y + ((i / C) | 0) * T.cs);
    hp[i] = b - d; if (hp[i] > 0) return 0;
    hp[i] = 0; const c = i % T.cols, r = (i / T.cols) | 0, x = T.x + (c + 0.5) * T.cs, y = T.y + (r + 0.5) * T.cs;
    T.mx.clearRect(c, r, 1, 1); // mini-carte
    spark(x, y, T.pal[5], 2, 60, 4.5);
    if (r <= T.top[c]) { let k = r + 1; while (k < T.rows && hp[k * T.cols + c] <= 0) k++; T.top[c] = k; }
    earn(T.val, x, y); spark(x, y, T.pal[6], 2, 80); ftext(x, y - 10, '+' + fmt(T.val * mult()) + ' CR');
    const left = d - b;
    if (++T.done >= T.goal) clear();
    return left;
  }
  function clear() {
    const t = T, boss = t.kind === 'boss', bonus = t.val * t.goal * 0.1 * mult();
    S.money += bonus; S.gems += boss ? 3 : 1;
    ring(ship.x, ship.y, 200, t.pal[6]); shake = boss ? 10 : 5; ftext(ship.x, ship.y - 30, (boss ? 'BOSS VAINCU +' : 'PLANÈTE +') + fmt(bonus) + ' CR', '#ffe600');
    T = null; respawn = 0.8; if (S.auto) S.level++; S.maxLevel = Math.max(S.maxLevel, S.level); save();
  }

  // ---------- projectiles (missile, foreuse) ----------
  const PN = 64, P = Array.from({ length: PN }, () => ({ a: false, t: 0, x: 0, y: 0, dx: 0, dy: 1, sp: 0, d: 0, n: 0, tm: 0, ang: 0 })); let pp = 0;
  function newProj(t, x, y, dx, dy, sp, d, n) {
    for (let k = 0; k < PN; k++) { const o = P[(pp + k) % PN]; if (!o.a) { pp = (pp + k + 1) % PN; o.a = true; o.t = t; o.x = x; o.y = y; o.dx = dx; o.dy = dy; o.sp = sp; o.d = d; o.n = n; o.tm = 0; o.ang = 0; return; } }
  }
  function explode(x, y, d, R) {
    ring(x, y, R, '#ffe600'); spark(x, y, '#ffe600', 8, 140);
    const c0 = Math.max(0, Math.floor((x - R - T.x) / T.cs)), c1 = Math.min(T.cols - 1, Math.floor((x + R - T.x) / T.cs));
    const r0 = Math.max(0, Math.floor((y - R - T.y) / T.cs)), r1 = Math.min(T.rows - 1, Math.floor((y + R - T.y) / T.cs));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      if (!T) return;
      const dx = T.x + (c + 0.5) * T.cs - x, dy = T.y + (r + 0.5) * T.cs - y, dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= R) hit(r * T.cols + c, d * (1 - 0.6 * dist / R));
    }
  }
  function updateProj(dt) {
    for (let k = 0; k < PN; k++) {
      const o = P[k]; if (!o.a) continue;
      if (o.t === 2) { // missile
        o.sp = Math.min(240, o.sp + 400 * dt); const steps = Math.max(1, Math.ceil(o.sp * dt / 5)), sdt = o.sp * dt / steps;
        for (let s = 0; s < steps && o.a; s++) { o.x += o.dx * sdt; o.y += o.dy * sdt; if (cellIdx(o.x, o.y) >= 0) { explode(o.x, o.y, o.d, T.cs * 1.8); o.a = false; } }
        if (rnd() < 0.6) spark(o.x - o.dx * 7, o.y - o.dy * 7, '#ff9d00', 1, 25, 2.5, 0);
      } else { // foreuse : traverse n cellules, 1 toutes les 90 ms
        o.ang += dt * 18; o.tm -= dt; if (o.tm > 0) continue;
        const i = cellIdx(o.x + o.dx * 4, o.y + o.dy * 4);
        if (i >= 0) { o.d = hit(i, o.d); spark(o.x, o.y, '#39ff14', 3, 90); o.tm = 0.12; if (o.d <= 0) o.a = false; }
        else { o.x += o.dx * 90 * dt; o.y += o.dy * 90 * dt; }
      }
      if (!T || o.y > T.y + T.h + 60 || o.x < T.x - 60 || o.x > T.x + T.w + 60 || o.y < T.y - 400) o.a = false;
    }
  }

  // ---------- vaisseau dynamique + tir auto ----------
  // Le vaisseau vole librement au-dessus du terrain (ressort amorti vers un point de vol qui change), pivote vers sa cible et tire en biais.
  const ship = { x: W / 2, y: 100, vx: 0, vy: 0, ang: Math.PI / 2, hx: W / 2, hy: 100, hT: 0, ti: -1, aimT: 0, tx: W / 2, ty: 300 };
  const cd = [0, 0, 0, 0]; let beam = null, shake = 0;
  const colOf = (x) => Math.floor((x - T.x) / T.cs);
  // cube vivant touchant le vide (ou le bord) : c'est là que le vaisseau peut tirer
  function exposed(i) {
    const C = T.cols, c = i % C, r = (i / C) | 0, hp = T.hp;
    return r === 0 || c === 0 || c === C - 1 || r === T.rows - 1 || hp[i - C] <= 0 || hp[i + C] <= 0 || hp[i - 1] <= 0 || hp[i + 1] <= 0;
  }
  // premier cube vivant sur le rayon (pas de 3 px) ; renvoie l'index, la position d'impact dans hx/hy
  let rhx = 0, rhy = 0;
  function rayFirst(x, y, dx, dy) {
    for (let d = 0; d < 700; d += 3) { const qx = x + dx * d, qy = y + dy * d; if (qy > T.y + T.h || qx < T.x - 10 || qx > T.x + T.w + 10) break; const i = cellIdx(qx, qy); if (i >= 0) { rhx = qx; rhy = qy; return i; } }
    rhx = x + dx * 700; rhy = y + dy * 700; return -1;
  }
  // cratère : le surplus de dégâts se propage aux cubes voisins de l'impact (parcours en largeur), pas en tunnel
  const Q = new Int32Array(512); let stamp = 1;
  function burnAt(i, budget, maxCells) {
    if (++stamp > 4e9) { T.vis.fill(0); stamp = 1; }
    const C = T.cols, R = T.rows, vis = T.vis; let qh = 0, qt = 0, n = 0;
    Q[qt++] = i; vis[i] = stamp;
    while (qh < qt && budget > 0 && n < maxCells && T) {
      const j = Q[qh++]; n++; budget = hit(j, budget); if (budget <= 0 || !T) break;
      const c = j % C, r = (j / C) | 0;
      for (let k = 0; k < 4; k++) {
        const nc = c + (k === 0 ? 1 : k === 1 ? -1 : 0), nr = r + (k === 2 ? 1 : k === 3 ? -1 : 0);
        if (nc < 0 || nr < 0 || nc >= C || nr >= R) continue;
        const m = nr * C + nc; if (vis[m] === stamp || T.hp[m] <= 0 || qt >= Q.length) continue;
        vis[m] = stamp; Q[qt++] = m;
      }
    }
  }
  function rayBurn(x, y, dx, dy, budget, maxCells) {
    const j = rayFirst(x, y, dx, dy); if (j < 0) return false;
    burnAt(j, budget, maxCells); return true;
  }
  const wl = (i) => S.w[i].l;
  const wdps = (i) => { const w = E.WEAPONS[i], l = wl(i); return E.dmg(w, l) * E.rate(w, E.rlvl(l)) * (w.id === 'pulse' ? 1 : w.id === 'missile' ? 5 : E.pierce(w, l)); };
  function fire(dt) {
    beam = null; if (!T || T.enter < 1) return;
    const ca = Math.cos(ship.ang), sa = Math.sin(ship.ang), nx = ship.x + ca * 12, ny = ship.y + sa * 12;
    for (let i = 0; i < 4 && T; i++) {
      const w = E.WEAPONS[i]; if (!S.w[i].u) continue;
      const l = wl(i), d = E.dmg(w, l), r = E.rate(w, E.rlvl(l));
      if (w.id === 'laser') {
        if (rayBurn(nx, ny, ca, sa, d * r * E.pierce(w, l) * dt, 1)) // tir direct : seul le cube touché beam = { x: nx, y: ny, ex: rhx, ey: rhy, l };
        continue;
      }
      cd[i] -= dt;
      for (let g = 0; cd[i] <= 0 && g < 3 && T; g++) {
        cd[i] += 1 / r;
        if (w.id === 'pulse') { // traits instantanés, en éventail selon le nombre de canons
          const n = E.shots(l);
          for (let s = 0; s < n && T && nearN; s++) { // tir direct sur un cube exposé à portée : pas de zone d'impact
            const j = near[(rnd() * nearN) | 0]; if (T.hp[j] <= 0) continue;
            const x = T.x + (j % T.cols + 0.5) * T.cs, y = T.y + (((j / T.cols) | 0) + 0.5) * T.cs;
            tracer(nx, ny, x, y); spark(x, y, '#4fe8ee', 1, 60, 2); hit(j, d / n * 1.15);
          }
        } else if (w.id === 'missile') { const j = nearN ? near[(rnd() * nearN) | 0] : ship.ti, x = T.x + (j % T.cols + 0.5) * T.cs - nx, y = T.y + (((j / T.cols) | 0) + 0.5) * T.cs - ny, m = Math.hypot(x, y) || 1; newProj(2, nx, ny, x / m, y / m, 80, d, 0); }
        else newProj(3, nx, ny, ca, sa, 0, d * E.pierce(w, l), 0);
      }
    }
  }
  // caméra : suit le vaisseau (il reste vers 40 % de la hauteur, donc jamais sous le HUD)
  const cam = { x: 0, y: 0 };
  function updateCam(dt, snap) {
    let tx = ship.x - W / 2, ty = ship.y - H * 0.4;
    if (T) { tx = T.w > W ? Math.max(T.x - 30, Math.min(T.x + T.w - W + 30, tx)) : T.x + (T.w - W) / 2; ty = Math.min(ty, T.y + T.h - H + 30); }
    const k = snap ? 1 : Math.min(1, dt * 4); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  }
  // cubes exposés à portée du vaisseau (rafraîchi 4×/s) : chaque tir en choisit un → la paroi est grignotée à plusieurs endroits
  const RANGE = 9, near = new Int32Array(400); let nearN = 0, scanT = 0;
  function scanNear() {
    nearN = 0; const C = T.cols, cs = T.cs, c0 = colOf(ship.x), r0 = Math.floor((ship.y - T.y) / cs);
    for (let r = Math.max(0, r0 - RANGE); r <= Math.min(T.rows - 1, r0 + RANGE); r++)
      for (let c = Math.max(0, c0 - RANGE); c <= Math.min(C - 1, c0 + RANGE); c++) {
        const i = r * C + c; if (T.hp[i] <= 0 || (c - c0) * (c - c0) + (r - r0) * (r - r0) > RANGE * RANGE || !exposed(i)) continue;
        near[nearN++] = i; if (nearN >= near.length) return;
      }
  }
  // poste de tir : à ~4 cubes du bloc exposé le plus proche (toute la planète), du côté vide
  function relocate() {
    const C = T.cols, cs = T.cs; let best = -1, bd = 1e18;
    for (let i = 0; i < T.hp.length; i++) {
      if (T.hp[i] <= 0 || !exposed(i)) continue;
      const dx = T.x + (i % C + 0.5) * cs - ship.x, dy = T.y + (((i / C) | 0) + 0.5) * cs - ship.y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    if (best < 0) return;
    ship.ti = best;
    const c = best % C, r = (best / C) | 0, tx = T.x + (c + 0.5) * cs, ty = T.y + (r + 0.5) * cs, D = [[0, -1], [-1, 0], [1, 0], [0, 1]];
    ship.hx = tx; ship.hy = ty - 4 * cs;
    for (const [dx, dy] of D) {
      const nc = c + dx, nr = r + dy; if (nc >= 0 && nr >= 0 && nc < C && nr < T.rows && T.hp[nr * C + nc] > 0) continue;
      for (let dist = 4.5 * cs; dist > cs; dist -= cs * 0.5) { const hx = tx + dx * dist, hy = ty + dy * dist; if (cellIdx(hx, hy) < 0) { ship.hx = hx; ship.hy = hy; break; } }
      break;
    }
  }
  function updateShip(dt) {
    const live = T && T.enter >= 1;
    if (live) {
      scanT -= dt;
      if (scanT <= 0 || ship.ti < 0 || T.hp[ship.ti] <= 0) {
        scanT = 0.25; scanNear();
        if (!nearN) relocate(); // plus rien à portée : on change de poste
        else if (ship.ti < 0 || T.hp[ship.ti] <= 0) { // cible principale = cube exposé le plus proche
          let bd = 1e9; for (let k = 0; k < nearN; k++) { const i = near[k], dx = T.x + (i % T.cols + 0.5) * T.cs - ship.x, dy = T.y + (((i / T.cols) | 0) + 0.5) * T.cs - ship.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; ship.ti = i; } }
        }
      }
      if (ship.ti >= 0) { ship.tx = T.x + (ship.ti % T.cols + 0.5) * T.cs; ship.ty = T.y + (((ship.ti / T.cols) | 0) + 0.5) * T.cs; }
    } else { ship.tx = ship.x; ship.ty = ship.y + 100; ship.hx = ship.x; ship.hy = ship.y; }
    const bx = ship.hx + Math.sin(time * 0.7) * 5, by = ship.hy + Math.cos(time * 0.9) * 4; // léger flottement sur place
    const ax = (bx - ship.x) * 1.1 - ship.vx * 1.6, ay = (by - ship.y) * 1.1 - ship.vy * 1.6;
    ship.vx += ax * dt; ship.vy += ay * dt; ship.x += ship.vx * dt; ship.y += ship.vy * dt;
    let want = Math.atan2(ship.ty - ship.y, ship.tx - ship.x), da = want - ship.ang;
    da = Math.atan2(Math.sin(da), Math.cos(da)); ship.ang += da * Math.min(1, dt * 2.5);
    // traînée de réacteur
    const sp = Math.hypot(ship.vx, ship.vy);
    if (rnd() < 0.35 + sp / 200) spark(ship.x - Math.cos(ship.ang) * 10, ship.y - Math.sin(ship.ang) * 10, rnd() < 0.5 ? '#ff2bd6' : '#4fe8ee', 1, 20, 2, 0);
  }

  // ---------- bonus « ? » ----------
  const B = { on: false, x: 0, y: 0, t: 40 };
  function updateBonus(dt) {
    if (!B.on) { B.t -= dt; if (B.t <= 0) { B.on = true; B.x = -20; B.y = H * 0.12 + rnd() * H * 0.2; } return; }
    B.x += 22 * dt; B.y += Math.sin(time * 1.5) * 8 * dt; if (B.x > W + 20) { B.on = false; B.t = 30 + rnd() * 30; }
  }

  // ---------- update ----------
  function update(dt) {
    time += dt; if (S.boost > 0) S.boost -= dt; if (shake > 0) shake = Math.max(0, shake - dt * 30);
    for (let i = 0; i < NS; i++) { sy[i] += 6 * dt; if (sy[i] > H) { sy[i] = 0; sx[i] = rnd() * W; } }
    if (!T) { respawn -= dt; if (respawn <= 0) { T = build(S.level); ship.ti = -1; ship.hT = 0; ship.x = T.x + T.w / 2; ship.y = T.y - 70; ship.vx = ship.vy = 0; updateCam(0, true); } }
    else if (T.enter < 1) T.enter = Math.min(1, T.enter + dt / 0.6);
    updateShip(dt); updateCam(dt); fire(dt); updateProj(dt); updateBonus(dt);
    for (let i = 0; i < NP; i++) if (pl[i] > 0) { pl[i] -= dt; px[i] += pvx[i] * dt; py[i] += pvy[i] * dt; pvy[i] += 160 * dt; pvx[i] *= 0.98; }
    for (const o of rings) if (o.l > 0) o.l -= dt;
    for (const o of trc) if (o.l > 0) o.l -= dt;
    for (const o of texts) if (o.l > 0) { o.l -= dt; o.y -= 20 * dt; }
    for (let k = 0; k < FN; k++) if (fll[k] > 0) fll[k] -= dt;
    incT += dt; if (incT >= 1) { S.rate = S.rate * 0.7 + (incAcc / incT) * 0.3; incAcc = incT = 0; }
  }

  // ---------- rendu ----------
  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.drawImage(bg, 0, 0, cv.width, cv.height);
    const k0 = scale * dpr, shx = shake ? (rnd() - 0.5) * shake : 0, shy = shake ? (rnd() - 0.5) * shake : 0;
    ctx.setTransform(k0, 0, 0, k0, shx * k0, shy * k0);
    ctx.fillStyle = 'rgba(160,230,255,1)';
    ctx.globalAlpha = 0.35 + 0.25 * Math.sin(time * 2); for (let i = 0; i < NS; i += 2) ctx.fillRect(sx[i], sy[i], 1.4, 1.4);
    ctx.globalAlpha = 0.35 + 0.25 * Math.cos(time * 1.7); for (let i = 1; i < NS; i += 2) ctx.fillRect(sx[i], sy[i], 1.1, 1.1);
    ctx.globalAlpha = 1;
    ctx.setTransform(k0, 0, 0, k0, (shx - cam.x) * k0, (shy - cam.y) * k0);
    if (T) {
      const t = T, cs = t.cs;
      const r0 = Math.max(0, Math.floor((cam.y - t.y) / cs)), r1 = Math.min(t.rows - 1, Math.floor((cam.y + H - t.y) / cs));
      const c0 = Math.max(0, Math.floor((cam.x - t.x) / cs)), c1 = Math.min(t.cols - 1, Math.floor((cam.x + W - t.x) / cs));
      ctx.globalAlpha = t.enter;
      BN.fill(0);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const i = r * t.cols + c, h = t.hp[i]; if (h <= 0) continue;
        const b = h >= t.hpc ? t.sh[i] : 3 + Math.min(3, ((1 - h / t.hpc) * 4) | 0); BK[b][BN[b]++] = i;
      }
      for (let b = 0; b < NB; b++) {
        if (!BN[b]) continue; ctx.fillStyle = t.pal[b]; ctx.globalAlpha = t.enter; ctx.beginPath();
        for (let k = 0; k < BN[b]; k++) { const i = BK[b][k]; ctx.rect(t.x + (i % t.cols) * cs, t.y + ((i / t.cols) | 0) * cs, cs + 0.6, cs + 0.6); }
        ctx.fill();
      }
      // contour de surface (escalier blanc + halo néon)
      ctx.beginPath();
      const hp = t.hp, C = t.cols;
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const i = r * C + c; if (hp[i] <= 0) continue;
        const x = t.x + c * cs, y = t.y + r * cs;
        if (r === 0 || hp[i - C] <= 0) { ctx.moveTo(x, y); ctx.lineTo(x + cs, y); }
        if (r === t.rows - 1 || hp[i + C] <= 0) { ctx.moveTo(x, y + cs); ctx.lineTo(x + cs, y + cs); }
        if (c === 0 || hp[i - 1] <= 0) { ctx.moveTo(x, y); ctx.lineTo(x, y + cs); }
        if (c === C - 1 || hp[i + 1] <= 0) { ctx.moveTo(x + cs, y); ctx.lineTo(x + cs, y + cs); }
      }
      ctx.lineCap = 'square'; ctx.lineJoin = 'miter'; ctx.strokeStyle = t.edge; ctx.lineWidth = 8; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2; ctx.stroke(); ctx.lineCap = 'butt';
      // lueur sur les cubes les plus abîmés
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; const gl = glow(t.pal[6], 32);
      for (let k = 0; k < BN[6] && k < 60; k++) { const i = BK[6][k]; ctx.drawImage(gl, t.x + (i % t.cols) * cs - cs * 0.5, t.y + ((i / t.cols) | 0) * cs - cs * 0.5, cs * 2, cs * 2); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      // carré blanc sur les cubes qui viennent d'être touchés
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      for (let k = 0; k < FN; k++) if (fll[k] > 0) { ctx.globalAlpha = fll[k] / 0.18; ctx.strokeRect(flx[k] + 1, fly[k] + 1, cs - 2, cs - 2); }
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const o of trc) if (o.l > 0) { ctx.globalAlpha = o.l / 0.09; ctx.strokeStyle = '#4fe8ee'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(o.x1, o.y1); ctx.lineTo(o.x2, o.y2); ctx.stroke(); ctx.drawImage(glow('#4fe8ee', 32), o.x2 - 8, o.y2 - 8, 16, 16); }
    ctx.globalAlpha = 1;
    if (beam) {
      const j = 0.75 + 0.25 * Math.sin(time * 90), w = 2 + Math.min(3, beam.l / 20);
      ctx.strokeStyle = 'rgba(255,43,214,.35)'; ctx.lineWidth = w * 3 * j; ctx.beginPath(); ctx.moveTo(beam.x, beam.y); ctx.lineTo(beam.ex, beam.ey); ctx.stroke();
      ctx.strokeStyle = '#ffd6f8'; ctx.lineWidth = w * 0.7; ctx.stroke(); ctx.drawImage(glow('#ff2bd6', 64), beam.ex - 20, beam.ey - 20, 40, 40);
    }
    for (let k = 0; k < PN; k++) {
      const o = P[k]; if (!o.a) continue;
      if (o.t === 2) { ctx.strokeStyle = '#fff6a0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(o.x - o.dx * 6, o.y - o.dy * 6); ctx.lineTo(o.x + o.dx * 6, o.y + o.dy * 6); ctx.stroke(); ctx.drawImage(glow('#ffe600', 48), o.x - 14, o.y - 14, 28, 28); }
      else { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.ang); ctx.fillStyle = '#c8ffb8'; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(5, 0); ctx.lineTo(0, 8); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill(); ctx.restore(); ctx.drawImage(glow('#39ff14', 48), o.x - 14, o.y - 14, 28, 28); }
    }
    let last = '';
    for (let i = 0; i < NP; i++) if (pl[i] > 0) { if (pc[i] !== last) ctx.fillStyle = last = pc[i]; ctx.globalAlpha = pl[i] / pml[i]; const z = psz[i]; ctx.fillRect(px[i] - z / 2, py[i] - z / 2, z, z); }
    ctx.lineWidth = 2;
    for (const o of rings) if (o.l > 0) { const p = 1 - o.l / 0.35; ctx.globalAlpha = 1 - p; ctx.strokeStyle = o.c; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * (0.2 + 0.8 * p), 0, 6.283); ctx.stroke(); }
    ctx.globalAlpha = 1;
    // vaisseau : triangle néon orienté vers sa cible, flamme selon la vitesse
    const X = ship.x, Y = ship.y, sp = Math.hypot(ship.vx, ship.vy);
    ctx.drawImage(glow('#4fe8ee', 96), X - 28, Y - 28, 56, 56);
    ctx.globalCompositeOperation = 'source-over'; ctx.save(); ctx.translate(X, Y); ctx.rotate(ship.ang);
    const fl = 5 + sp / 18 + rnd() * 4;
    ctx.fillStyle = '#ff2bd6'; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-6 - fl, 0); ctx.lineTo(-6, 4); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(-6 - fl * 0.5, 0); ctx.lineTo(-6, 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-9, -10); ctx.lineTo(-4, 0); ctx.lineTo(-9, 10); ctx.closePath();
    ctx.fillStyle = '#0d1418'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.strokeStyle = '#4fe8ee'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-2, 0); ctx.stroke();
    for (let i = 1; i < 4; i++) if (S.w[i].u) { ctx.fillStyle = E.WEAPONS[i].color; ctx.fillRect(-5 + (i - 1) * 3.5 - 4, i % 2 ? -7 : 4, 3, 3); }
    ctx.restore();
    ctx.font = '700 12px ui-monospace,monospace'; ctx.textAlign = 'center';
    for (const o of texts) if (o.l > 0) { ctx.globalAlpha = Math.min(1, o.l); ctx.fillStyle = o.c; ctx.fillText(o.t, o.x, o.y); }
    ctx.globalAlpha = 1;
    ctx.setTransform(k0, 0, 0, k0, 0, 0);
    // bonus
    if (B.on) {
      ctx.strokeStyle = '#ffe600'; ctx.lineWidth = 2; ctx.strokeRect(B.x - 11, B.y - 11, 22, 22); ctx.fillStyle = '#ffe600'; ctx.font = '700 16px monospace'; ctx.textAlign = 'center'; ctx.fillText('?', B.x, B.y + 6);
      for (let k = 0; k < 5; k++) { const a = time * 2 + k * 1.26, sxp = B.x + Math.cos(a) * 24, syp = B.y + Math.sin(a * 1.3) * 22; ctx.fillRect(sxp - 1, syp - 3, 2, 6); ctx.fillRect(sxp - 3, syp - 1, 6, 2); }
    }
  }

  // ---------- UI ----------
  let toastT = 0;
  function toast(h) { const t = $('toast'); t.innerHTML = h; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3500); }
  const panel = $('panel'), card = [], BUYS = [1, 10, 100];
  function mk(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
  E.WEAPONS.forEach((w, i) => {
    const c = mk('div', 'card'); c.style.setProperty('--c', w.color);
    c.innerHTML = `<div class="l"><b>${w.name}</b><span class="lv"></span></div><div class="m"><span class="dps"></span><div class="pips"><i></i><i></i><i></i><i></i><i></i></div><div class="bar"><i></i></div></div>`;
    const b = mk('button', 'btn cost'); b.onclick = () => buy(i); c.appendChild(b); panel.appendChild(c);
    card[i] = { c, lv: c.querySelector('.lv'), dps: c.querySelector('.dps'), pips: c.querySelectorAll('.pips i'), bar: c.querySelector('.bar i'), b };
  });
  const unl = mk('div', 'card unl'); unl.onclick = () => { const i = S.w.findIndex((x) => !x.u); if (i >= 0 && S.money >= E.WEAPONS[i].unlock) { S.money -= E.WEAPONS[i].unlock; S.w[i].u = true; refresh(true); save(); } };
  panel.appendChild(unl);
  function plan(i) { // niveaux achetables (≤ S.buy) et coût
    const w = E.WEAPONS[i]; let l = wl(i), cost = 0, n = 0;
    for (; n < S.buy; n++) { const c = E.dCost(w, l + n); if (n > 0 && cost + c > S.money) break; cost += c; }
    return { n, cost };
  }
  function buy(i) { const p = plan(i); if (S.money >= p.cost) { S.money -= p.cost; S.w[i].l += p.n; refresh(true); } }
  function tx(el, v) { if (el.textContent !== v) el.textContent = v; }
  let lastUi = 0;
  function refresh(force) {
    const now = performance.now(); if (!force && now - lastUi < 120) return; lastUi = now;
    tx($('money'), fmt(S.money) + ' CR'); tx($('mult'), 'x' + mult().toFixed(2)); tx($('gems'), '◆ ' + S.gems);
    const L = T ? T.L : S.level, nx = S.w.findIndex((x) => !x.u);
    tx($('pl'), (T ? KIND[T.kind] : 'Planète') + ' ' + L); tx($('prog'), T ? fmt(T.done) + '/' + fmt(T.goal) : '…');
    drawMap();
    E.WEAPONS.forEach((w, i) => {
      const x = S.w[i], k = card[i]; k.c.style.display = x.u ? '' : 'none'; if (!x.u) return;
      tx(k.lv, 'Niv. ' + x.l); tx(k.dps, 'DPS ' + fmt(wdps(i)) + '/s');
      const t = Math.min(5, Math.floor(x.l / 10)); k.pips.forEach((p, j) => p.classList.toggle('on', j < t)); k.bar.style.width = (x.l % 10) * 10 + '%';
      const p = plan(i); tx(k.b, fmt(p.cost) + ' CR' + (p.n > 1 ? ' (×' + p.n + ')' : '')); k.b.classList.toggle('can', S.money >= p.cost);
    });
    unl.style.display = nx < 0 ? 'none' : ''; if (nx >= 0) { tx(unl, 'DÉBLOQUER UNE ARME ' + fmt(E.WEAPONS[nx].unlock) + ' CR'); unl.classList.toggle('can', S.money >= E.WEAPONS[nx].unlock); }
    const bt = $('boost'); bt.innerHTML = S.boost > 0 ? 'Boost ×2<br>' + Math.ceil(S.boost / 60) + ' min' : 'Boost ×2<br>+5 min'; bt.classList.toggle('on', S.boost > 0);
    $('auto').classList.toggle('on', S.auto); tx($('auto'), S.auto ? 'AUTO' : 'FARM'); tx($('buy'), '×' + S.buy);
  }
  // mini-carte : la planète réelle (cubes restants), la zone vue par la caméra et le vaisseau
  const mcv = $('map'), mc = mcv.getContext('2d');
  function drawMap() {
    const M = mcv.width; mc.clearRect(0, 0, M, M); if (!T) return;
    const s = (M - 8) / Math.max(T.cols, T.rows), ox = (M - T.cols * s) / 2, oy = (M - T.rows * s) / 2, k = s / T.cs;
    mc.imageSmoothingEnabled = false; mc.drawImage(T.map, ox, oy, T.cols * s, T.rows * s);
    mc.strokeStyle = 'rgba(79,232,238,.35)'; mc.lineWidth = 1.5; mc.strokeRect(ox + (cam.x - T.x) * k, oy + (cam.y - T.y) * k, W * k, H * k);
    const sx = ox + (ship.x - T.x) * k, sy = oy + (ship.y - T.y) * k;
    mc.fillStyle = 'rgba(255,255,255,.35)'; mc.beginPath(); mc.arc(sx, sy, 7, 0, 6.283); mc.fill();
    mc.fillStyle = '#fff'; mc.beginPath(); mc.arc(sx, sy, 3.5, 0, 6.283); mc.fill();
  }
  const KIND = { planet: 'Planète', boss: 'Boss' };

  // modales
  const modal = $('modal'), mb = $('mb');
  function open(html) { mb.innerHTML = html + '<button class="btn" data-a="x">FERMER</button>'; modal.classList.add('show'); }
  modal.onclick = (e) => {
    const a = e.target.dataset && e.target.dataset.a;
    if (e.target === modal || a === 'x') modal.classList.remove('show');
    else if (a === 'fx') { S.fx = !S.fx; settings(); } else if (a === 'eco') { S.eco = !S.eco; settings(); }
    else if (a === 'prestige') { doPrestige(); }
  };
  const gain = () => (S.maxLevel >= 3 ? Math.floor(S.maxLevel / 2) : 0);
  function settings() { open(`<h2>Paramètres</h2><div class="row">Particules<button class="btn ${S.fx ? 'on' : ''}" data-a="fx">${S.fx ? 'OUI' : 'NON'}</button></div><div class="row">Mode éco (30 fps)<button class="btn ${S.eco ? 'on' : ''}" data-a="eco">${S.eco ? 'OUI' : 'NON'}</button></div><div class="sm">Sauvegarde locale automatique.</div>`); }
  function prestige() {
    const g = gain();
    open(`<h2>Prestige</h2><div class="sm">Perdez crédits, armes et progression ; gardez vos points de prestige (+25 % de revenus chacun) et gemmes.</div><div class="row"><span>Points actuels</span><b>${S.pp}</b></div><div class="row"><span>Gain</span><b>+${g}</b></div>` + (g ? '<button class="btn on" data-a="prestige">PRESTIGE</button>' : '<div class="sm" style="color:#ff4455">Planète 3 ou plus requise</div>'));
  }
  function doPrestige() {
    S.pp += gain(); S.money = 0; S.level = S.maxLevel = 1; S.w.forEach((x, i) => { x.u = i === 0; x.l = 0; }); S.boost = 0; T = null; respawn = 0.3; modal.classList.remove('show'); refresh(true); save(); toast('Prestige ! Revenus ×' + mult().toFixed(2));
  }
  $('gear').onclick = settings; $('pres').onclick = prestige;
  $('auto').onclick = () => { S.auto = !S.auto; toast(S.auto ? 'AUTO : planète suivante' : 'FARM : reste sur cette planète'); refresh(true); };
  $('buy').onclick = () => { S.buy = BUYS[(BUYS.indexOf(S.buy) + 1) % 3]; refresh(true); };
  $('boost').onclick = () => { if (S.boost <= 0) { S.boost = 300; refresh(true); } }; // emplacement d'une pub récompensée en prod
  cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    if (B.on && Math.abs(x - B.x) < 30 && Math.abs(y - B.y) < 30) { B.on = false; B.t = 40; const g = Math.max(S.rate * 60, E.valueAt(S.level) * 30); S.money += g; ftext(B.x, B.y, '+' + fmt(g) + ' CR', '#ffe600'); return; }
  });

  // ---------- boucle ----------
  let prev = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    let dt = (ts - prev) / 1000; if (S.eco && dt < 0.03) return;
    prev = ts; dt = Math.min(dt, 0.05); update(dt); draw(); refresh(false);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.addEventListener('pagehide', save); window.addEventListener('resize', resize); setInterval(save, 5000);
  load(); resize(); refresh(true); requestAnimationFrame((t) => { prev = t; frame(t); });
  window.__GD = { S, ship, cam, get T() { return T; }, fmt };
})();

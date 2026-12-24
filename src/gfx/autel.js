/* autel.js : le cercle du renfort. La pièce flotte au milieu d'un anneau de quinze runes, une par niveau ; celles qu'elle a gagnées brillent.
   Autel.sur(el) → l'autel posé dans el (sa taille est prise à el) ; toujours le même pour le même el. Il s'arrête tout seul quand el quitte la page.
     .montrer(o)       la pièce, telle qu'elle est : { slot, famille, t, q, plus, emb }
     .monter(s)        la lumière monte pendant s secondes, les matériaux filent vers la pièce
     .dire(r)          le résultat : { reussi, avant, plus, protege, brise }
   Les couleurs viennent de RIG.LUEURS (effets.js), par palier : +7, +10, +12, +15. */
(function (root) {
  'use strict';
  const RIG = root.RIG, { Scene, Stage, toCanvas, glow, c32, clamp, rnd, plot, pxline, LUEURS } = RIG, TAU = Math.PI * 2;
  const FUMEE = ['#5a5068', '#2e2840'], ROUILLE = ['#ffd0a0', '#e0603a', '#8a2a24', '#3a1420'], CIRE = ['#fff6d8', '#ffd88a', '#e0a040', '#8a541c'], RUNES = [
    '..#.. .###. #.#.# ..#.. ..#.. ..#.. ..#..', '#...# .#..# ..#.# ...## ..#.# .#..# #...#', '..#.. .#.#. #...# .#.#. ..#.. .#.#. #...#', '#.#.# #.#.# .###. ..#.. .###. #.#.# #.#.#', '..#.. ..##. ..#.# ..##. .##.. #.#.. .##..',
    '..#.. .###. #.#.# ..#.. #.#.# .###. ..#..', '#...# ##.## #.#.# .###. ..#.. ..#.. ..#..', '...## ..#.. .#... #.... .#... ..#.. ...##', '#.... ##... #.##. #...# #.##. ##... #....', '##### ..#.. .#.#. #...# .#.#. ..#.. #####',
    '..#.. ..#.. ##### ..#.. ..#.. .#.#. #...#', '#...# .#.#. ..#.. .#.#. #...# .#.#. ..#..', '#.#.. #.#.. ##### ..#.# ..#.# ##### ..#..', '.#.#. ##### .#.#. .#.#. ##### .#.#. ..#..', '#...# ##### #.#.# ##### #.#.# .###. ..#..'].map((r) => r.split(' ').flatMap((l, y) => [...l].map((c, x) => (c === '#' ? [x - 2, y - 3] : null)).filter(Boolean)));
  const N = 15, angle = (i) => -TAU / 4 + (i + .5) * TAU / N, rang = (n) => (root.Jeu && root.Jeu.renfort ? root.Jeu.renfort.lueur({ plus: n }) : 0);

  class Autel extends Scene {
    constructor(el) {
      const st = new Stage(el); st.mesure = () => { const dpr = root.devicePixelRatio || 1, k = Math.max(1, Math.round(2 * dpr)); return { dpr, k, W: Math.max(80, Math.ceil((el.clientWidth || 360) * dpr / k)), H: Math.max(80, Math.ceil((el.clientHeight || 200) * dpr / k)) }; }; st.fit();
      super({ st, s: null, partage: {} }); this.el = el; this.veil = 0; this.vu = [el.clientWidth, el.clientHeight]; this.monte = 0; this.duree = 0; this.tour = 0; this.pouls = 0; this.colere = 0; this.terne = 0; this.garde = 0; this.vite = 0; this.allume = new Float32Array(N); this.fond = null; this.lieu();
    }
    lieu() { const { W, H } = this; RIG.ask('fondPremium', ['forge', W, H, 11], (s) => { if (this.W === W && this.H === H) this.fond = toCanvas(s); }, { front: true, tag: 'autel' }); }
    mesurer() { const { el, vu } = this; if (el.clientWidth === vu[0] && el.clientHeight === vu[1] || !el.clientWidth) return; vu[0] = el.clientWidth; vu[1] = el.clientHeight; if (this.st.fit()) { this.fond = null; this.lieu(); this.piece = null; if (this.o) this.montrer(this.o); } }
    get cx() { return this.W >> 1; }
    get cy() { return Math.round(this.H * .5) + 6; } // sous le nom de la pièce
    get R() { return Math.round(Math.min((this.H - 17) / 2, this.W * .3)); }

    montrer(o) {
      const cle = [o.id, o.t, o.q, o.emb || ''].join(), neuve = cle !== this.cle || !this.piece; this.o = { id: o.id, slot: o.slot, famille: o.famille, t: o.t, q: o.q, emb: o.emb, plus: o.plus }; this.plus = o.plus; if (!neuve) return;
      if (cle !== this.cle) { this.fx.p.length = 0; this.monte = this.colere = this.terne = this.garde = 0; this.arrive = 0; for (let i = 0; i < N; i++) this.allume[i] = i < o.plus ? 1 : 0; } this.cle = cle; const n = this.R > 74 ? 84 : this.R > 56 ? 72 : this.R > 44 ? 60 : 48; this.piece = RIG.item(RIG.genreDe(o), o.t, n);
    }
    get lum() { return LUEURS[rang(this.plus)]; }
    monter(s) {
      this.monte = this.calme ? 0 : 1e-3; this.duree = s; if (this.calme) return; const { cx, cy, H, W } = this, c = this.lum;
      for (let i = 0; i < 5; i++) this.fx.jet(cx + (i - 2) * Math.min(44, W * .16), H + 4, [cx, cy], c, { life: s * .7, haut: 26 - Math.abs(i - 2) * 8, wait: s * .06 * i });
    }
    dire(r) {
      const { cx, cy, R, fx } = this; this.monte = 0; this.plus = r.plus; if (this.o) this.o.plus = r.plus; const c = this.lum;
      if (r.reussi) {
        const p = rang(r.plus) > rang(r.avant) || r.plus === root.DATA.regles.renfort.sur; this.pouls = 1; this.vite = 3; fx.star(cx, cy, p ? 46 : 30, c, { life: .22 }); fx.ring(cx, cy, R + 8, c, { life: .5 }); fx.sparks(cx, cy, p ? 60 : 30, c, { v0: 60, v1: p ? 260 : 190, g: 160, life: .8 }); this.lueur(cx, cy, c[2], 1, 60, .7); this.secouer(p ? 4 : 1.6); this.eclair(p ? .5 : .22, c[1]);
        for (let i = 0; i < 12; i++) fx.ember(cx + rnd(-26, 26), cy + rnd(-6, 30), { cols: c, big: i % 3 === 0, vy: rnd(-70, -24), life: rnd(.7, 1.6) }); if (p) { fx.colonne(cx, cy + R, 24, c, { life: .7 }); fx.ring(cx, cy, R + 40, c, { life: .8, wait: .08 }); }
        const [x, y] = this.place(r.plus - 1); fx.star(x, y, 9, c, { life: .3 });
      } else if (r.brise) {
        this.colere = 1; this.terne = 1; this.secouer(7); this.eclair(.35, '#ff5a3c'); for (let i = r.plus; i < r.avant; i++) { const [x, y] = this.place(i), k = LUEURS[rang(i + 1)]; fx.verre(x, y, 9, k, { v0: 30, v1: 130, gros: 4 }); fx.star(x, y, 9, k, { life: .22 }); } fx.verre(cx, cy, 16, ROUILLE, { v0: 60, v1: 190, r: 12 }); fx.ring(cx, cy, R + 14, ROUILLE, { life: .5 }); fx.dust(cx, cy + 18, 16, FUMEE, { w: 26, r: 1.5 });
      } else {
        this.terne = r.protege ? .35 : 1; this.colere = r.protege ? 0 : .9; this.secouer(r.protege ? 1 : 3.4); if (r.protege) { this.garde = 1; fx.ring(cx, cy, 40, CIRE, { life: .5 }); fx.gouttes(cx, cy + 4, 18, CIRE); fx.sparks(cx, cy, 10, CIRE, { v0: 20, v1: 90, life: .5 }); } else { fx.ring(cx, cy, 44, ROUILLE, { life: .4 }); fx.sparks(cx, cy, 22, ROUILLE, { v0: 40, v1: 150, life: .6 }); fx.dust(cx, cy + 14, 14, FUMEE, { w: 24, r: 1.3 }); }
        for (let i = r.plus; i < r.avant; i++) { const [x, y] = this.place(i); fx.verre(x, y, 7, LUEURS[rang(i + 1)], { v0: 20, v1: 80, gros: 3 }); }
      }
    }
    place(i) { const a = angle(i), r = this.R - 5; return [this.cx + Math.cos(a) * r, this.cy + Math.sin(a) * r]; }

    avancer(dt) {
      if (this.arrive != null && this.arrive < 1) this.arrive = Math.min(1, this.arrive + dt * 4); if (this.monte > 0) this.monte = Math.min(1, this.monte + dt / this.duree); const m = this.monte, { fx, cx, cy, R } = this;
      this.vite *= Math.exp(-dt * 2.2); this.tour += dt * (.12 + m * m * 3 + this.vite) * (this.calme ? 0 : 1); this.pouls = Math.max(0, this.pouls - dt * 1.8); this.colere = Math.max(0, this.colere - dt * 1.5); this.terne = Math.max(0, this.terne - dt * .6); this.garde = Math.max(0, this.garde - dt * 1.2);
      for (let i = 0; i < N; i++) { const v = i < this.plus ? 1 : 0; this.allume[i] += (v - this.allume[i]) * (1 - Math.exp(-dt * 9)); }
      if (this.calme) return; const c = this.lum, l = rang(this.plus); if (rnd() < dt * (3 + l * 5)) fx.ember(cx + rnd(-24, 24), cy + rnd(-4, 26), { cols: c, big: rnd() < .15 + l * .08, vy: rnd(-30, -10) });
      if (m > 0 && rnd() < dt * 90 * m) { const a = rnd(TAU), r = R + 8, v = rnd(90, 150); fx.add({ k: 'spark', x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, vx: -Math.cos(a) * v, vy: -Math.sin(a) * v, life: r / v * .8, cols: [c[2], c[1], c[1], c[0]] }); }
    }

    dessiner() {
      const { ctx, px } = this.st, { W, H, cx, cy, R, t } = this, dx = this.dx, dy = this.dy, m = this.monte, l = rang(this.plus), c = LUEURS[l], X = cx + dx, Y = cy + dy, calme = this.calme;
      if (this.fond) ctx.drawImage(this.fond, 0, 0); else { ctx.fillStyle = '#0c0914'; ctx.fillRect(0, 0, W, H); } ctx.fillStyle = '#080611'; ctx.globalAlpha = .62 + .14 * m; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
      const halo = (r, col, a) => { r = Math.round(r); if (a <= 0 || r < 2) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(glow(r, col, .5), X - r, Y - r); }; ctx.globalCompositeOperation = 'lighter'; halo(R + 22, c[3], .75 + this.pouls * .25); halo(R * .8 + 26 * m, c[2], .2 + l * .06 + m * .7 + this.pouls * .8); if (this.colere > 0) halo(R + 14, '#ff3a24', this.colere * .8); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      this.st.clear(); this.cercle(px, W, H, X, Y, R, c, m); this.runes(px, W, H, X, Y, c, m, t);
      const f = this.piece; if (f) {
        const u = this.arrive == null ? 1 : this.arrive, y = Y + (calme ? 0 : Math.round(Math.sin(t * 1.8) * 2)) - Math.round((1 - u) * 8) - Math.round(m * 3), x = X + (this.colere > 0 && !calme ? Math.round(Math.sin(t * 70) * this.colere * 3) : m > .4 && !calme ? Math.round(Math.sin(t * 60) * (m - .4) * 2) : 0);
        if (l || m || this.pouls) this.aura(px, W, H, f, x, y, l ? c : LUEURS[0], (l ? .35 + l * .13 : 0) + m * .5 + this.pouls * .6, t); RIG.draw(px, W, H, f, x, y, { rim: RIG.hex(c[1]), rimK: .35 + l * .08, flash: clamp(m * m * .85 + this.pouls * .7 - .1, 0, .9), amb: this.terne > 0 ? -.35 * this.terne : .04, dissolve: 1 - u, dissolveC: RIG.hex(c[1]) }); if (this.garde > 0) this.bulle(px, W, H, x, y, this.garde, t);
      }
      this.fx.draw(px, W, H, dx, dy); this.fx.stars(px, W, H, dx, dy); this.st.flush(); this.halos(dx, dy);
    }
    /* l'anneau gravé : deux cercles, une étoile qui tourne entre eux */
    cercle(px, W, H, X, Y, R, c, m) {
      const rond = (r, col, trous) => { const n = Math.ceil(r * 6.4), k = c32(col); for (let i = 0; i < n; i++) { if (trous && ((i / n * trous + this.tour * trous / TAU) % 1 + 1) % 1 > .62) continue; const a = i / n * TAU; plot(px, W, H, Math.round(X + Math.cos(a) * r), Math.round(Y + Math.sin(a) * r), k); } };
      rond(R + 2, '#0a0814'); rond(R + 1, c[3]); rond(R, m > .3 || this.pouls > .3 ? c[1] : c[2]); rond(R - 1, c[3]); rond(R - 11, c[3]); rond(R - 12, m > .3 ? c[1] : c[2], 30); const r = R - 14, k = c32(m > .5 || this.pouls > .4 ? c[2] : c[3]);
      for (let s = 0; s < 2; s++) for (let i = 0; i < 3; i++) { const a = this.tour * (s ? -1 : 1) + i * TAU / 3 + s * TAU / 6 - TAU / 4, b = a + TAU / 3; pxline(px, W, H, X + Math.cos(a) * r, Y + Math.sin(a) * r, X + Math.cos(b) * r, Y + Math.sin(b) * r, k); }
    }
    runes(px, W, H, X, Y, c, m, t) {
      for (let i = 0; i < N; i++) {
        const [x0, y0] = this.place(i), x = Math.round(x0 - this.cx + X), y = Math.round(y0 - this.cy + Y), v = this.allume[i], suite = i === this.plus, L = LUEURS[rang(i + 1)], bat = suite ? (m > 0 ? m : this.calme ? .5 : Math.sin(t * 4) * .5 + .5) : 0;
        for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { const d = Math.max(Math.abs(a), Math.abs(b)) + (Math.abs(a) === 5 && Math.abs(b) === 5 ? 2 : 0); if (d > 5) continue; plot(px, W, H, x + a, y + b, c32(d === 5 ? (v > .5 ? L[2] : suite ? (bat > .5 ? L[1] : L[3]) : '#2a2640') : v > .5 ? L[3] : '#0e0b1a')); }
        const col = c32(v > .7 ? L[0] : v > .3 ? L[1] : suite ? (bat > .6 ? L[1] : L[2]) : '#4e4a68'); for (const [a, b] of RUNES[i]) plot(px, W, H, x + a, y + b, col);
      }
    }
    /* ce qui brûle au bord de la pièce, plus haut et plus vif à chaque palier */
    aura(px, W, H, f, X, Y, c, k, t) {
      const C = [c32(c[0]), c32(c[1]), c32(c[2]), c32(c[3])], T = this.calme ? 0 : (t * 12) | 0, x0 = Math.round(X - f.ax), y0 = Math.round(Y - f.ay), M = f.mat, w = f.w, h = f.h, haut = 2 + k * 7;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!M[y * w + x]) continue; const bord = !x || !M[y * w + x - 1] ? -1 : x === w - 1 || !M[y * w + x + 1] ? 1 : 0, cime = !y || !M[(y - 1) * w + x]; if (cime) { const n = haut * (.3 + .9 * RIG.hash2(x >> 1, (T >> 1) + (y >> 2))); for (let j = 1; j <= n; j++) if (RIG.bayer(x0 + x, y0 + y - j + T) > j / n - .35) plot(px, W, H, x0 + x + (j > 3 ? Math.round(Math.sin(T * .5 + y) * .8) : 0), y0 + y - j, C[Math.min(3, 1 + ((j / n * 2.6) | 0))]); } if (bord && k > .3) { plot(px, W, H, x0 + x + bord, y0 + y, C[k > .7 ? 1 : 2]); if (k > .6 && RIG.hash2(y, T) > .5) plot(px, W, H, x0 + x + bord * 2, y0 + y, C[3]); } }
    }
    /* la cire de garde : une bulle d'ambre qui retient tout */
    bulle(px, W, H, X, Y, k, t) { const r = 34 + (1 - k) * 4, n = Math.ceil(r * 6.4); for (let i = 0; i < n; i++) { const a = i / n * TAU; if (RIG.hash2(i >> 1, 7) > k * 1.3) continue; for (let j = 0; j < 3; j++) plot(px, W, H, Math.round(X + Math.cos(a) * (r - j)), Math.round(Y + Math.sin(a) * (r - j)), c32(CIRE[Math.min(3, j + (Math.sin(a) > .2 ? 1 : 0))])); } }
  }

  // ------------------------------------------------------------------ une seule boucle pour tous
  const VIVANTS = new Map(); let boucle = 0, dernier = 0;
  function tour(t) {
    const dt = dernier ? Math.min(.1, (t - dernier) / 1000) : 0; dernier = t; let n = 0;
    VIVANTS.forEach((a, el) => { if (!el.isConnected) { VIVANTS.delete(el); RIG.drop((x) => x === 'autel'); return; } n++; a.mesurer(); let d = dt; while (d > 0) { const p = Math.min(d, 1 / 30); a.tic(p); d -= p; } a.peindre(); }); boucle = n ? root.requestAnimationFrame(tour) : 0;
  }
  root.Autel = { sur(el) { let a = VIVANTS.get(el); if (!a) { el.textContent = ''; a = new Autel(el); VIVANTS.set(el, a); } if (!boucle) { dernier = 0; boucle = root.requestAnimationFrame(tour); } return a; } };
})(window);

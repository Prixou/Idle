/* scene-creuset.js : le Creuset. Deux visages, choisis par l'interface (vue.partage.creuset = { mode, arme, etat, pieces, forme }) :
   « fusion » : trois pièces tournent devant la gueule du four ; quand elles fondent, elles s'y jettent et la nouvelle en sort dans un éclat de sa couleur.
   « armes » : une arme emblématique en grand, chez elle (la mer pour Persée, l'aurore pour Thor…), avec tout ce qu'elle fait au monde autour d'elle ; pas encore forgée, seulement son ombre. */
(function (root) {
  'use strict';
  const RIG = root.RIG, { Scene, SCENES, glow, clamp, lerp, rnd, toCanvas, plot, c32 } = RIG, TAU = Math.PI * 2;
  const LIEUX = { Grèce: 'grece', Crète: 'grece', Japon: 'orient', Chine: 'orient', Nord: 'nord', Irlande: 'foret', Sumer: 'desert', 'Pays maya': 'desert', 'Ta forge': 'forge' };
  const CHEZ = { foudre: 'olympe', trident: 'abysse', volcan: 'dragons-noirs', hydre: 'foret', durandal: 'ombres', excalibur: 'dragons-fees', tyrfing: 'titans', gungnir: 'cosmos', furies: 'ombres' };
  RIG.lieuEmbleme = (id) => { const e = root.DATA.emblemes[id]; return CHEZ[id] || (e && LIEUX[e.origine]) || 'cosmos'; }; // aussi pour la fiche et les cartes
  /* couleurs par qualité, du cœur au bord : [blanc, clair, plein, sombre] */
  const QUAL = [['#ffffff', '#dfe6ee', '#a1acbe', '#495067'], ['#ffffff', '#b8dcff', '#5ca0f8', '#2348a8'], ['#ffffff', '#ecc8ff', '#b060ff', '#5a1fb0'], ['#ffffff', '#ffd0b0', '#ff6a3c', '#a81e24'], ['#ffffff', '#fff0a0', '#ffc030', '#c8641c'], ['#ffffff', '#ffb8d8', '#ff3c78', '#8c1464']];
  const TEINTE = { feuVert: ['#f0ffe0', '#a8f8a0', '#3cc860', '#14603c'], feuBleu: ['#ffffff', '#b8e0ff', '#4c98ff', '#1c3ca0'], feuOr: ['#ffffff', '#fff0a0', '#ffc030', '#a85c18'], feuRose: ['#ffffff', '#ffc0e4', '#f050a8', '#7c1460'], feuGlace: ['#ffffff', '#d0faff', '#60d0e8', '#1c6484'], feuViolet: ['#ffffff', '#e0c8ff', '#9a5cf0', '#401c90'], braise: ['#fff8d8', '#ffc860', '#ff7a24', '#a02c14'], lune: ['#ffffff', '#e4e4ff', '#a8a8e8', '#48488c'] };
  const forme = (o) => (o.slot === 'arme' ? o.famille : o.slot), DUREE = .78, MONTRE = 2.5;

  SCENES.creuset = class extends Scene {
    entrer() { this.fonds = new Map(); this.armes = new Map(); this.icones = new Map(); this.fondu = 0; this.lire(); }
    sortir() { RIG.drop((t) => String(t).startsWith('creuset')); }
    get pret() { return !!this.fond; }
    taille() { this.sortir(); this.fonds.clear(); this.armes.clear(); this.fond = null; this.theme = ''; this.cle = ''; this.lire(); }
    get etat() { return this.p.creuset || { mode: 'fusion', pieces: [] }; }

    /* ce que l'interface regarde a-t-il changé ? */
    lire() {
      const e = this.etat, cle = [e.mode, e.arme, e.etat, (e.pieces || []).map((o) => o.id).join()].join('|'); if (cle === this.cle) return; const { W, H } = this; this.cle = cle; this.t0 = this.t;
      const th = e.mode === 'armes' && e.arme ? RIG.lieuEmbleme(e.arme) : 'forge'; if (th !== this.theme) { this.theme = th; const c = this.fonds.get(th); if (c) this.poser(c); else RIG.ask('fondPremium', [th, W, H, 5], (s) => { const x = toCanvas(s); this.fonds.set(th, x); if (this.theme === th) this.poser(x); }, { front: true, tag: 'creuset-fond' }); }
      if (e.mode === 'armes' && e.arme) this.demander(e.arme, e.etat === 'faite' || e.etat === 'prete'); else for (const o of e.pieces || []) this.icone(o);
    }
    poser(c) { if (this.fond && this.fond !== c) { this.avant = this.fond; this.fondu = 1; } this.fond = c; }
    /* l'arme en grand : douze images si elle existe, sa seule silhouette sinon */
    demander(id, vraie) {
      const k = id + (vraie ? '' : '?'); if (this.armes.has(k)) { const a = this.armes.get(k); this.armes.delete(k); this.armes.set(k, a); return; } const { W, H } = this, haut = W >= 300, h = Math.round(Math.min(haut ? H * .7 : H * .94, 240)) & ~1, l = Math.round(Math.min(W * .9, h * 150 / 130)) & ~1, a = { i: [], l, h };
      while (this.armes.size > 3) this.armes.delete(this.armes.keys().next().value); this.armes.set(k, a); RIG.drop((t) => t === 'creuset-arme');
      if (!vraie) { const n = Math.min(192, Math.round(h * .82)); RIG.ask('iconeEmbleme', [id, n, { vide: 1 }], (s) => { a.i[0] = toCanvas(s); a.l = s.w; a.h = s.h; }, { front: true, tag: 'creuset-arme' }); return; }
      for (let j = 0; j < 12; j++) RIG.ask('apparatEmbleme', [id, l, h, j, {}], (s) => { a.i[j] = toCanvas(s); }, { front: !j, tag: 'creuset-arme' }); // la première tout de suite, les autres à la suite
      setTimeout(() => { if (this.armes.get(k) === a && a.i.filter(Boolean).length < 12 && this.etat.arme !== id) this.armes.delete(k); }, 1500);
    }
    icone(o) { const n = this.W >= 300 ? 56 : 32, k = forme(o) + '-' + o.t + '-' + o.q; let x = this.icones.get(k); if (!x) { x = { c: null }; if (this.icones.size > 60) this.icones.clear(); this.icones.set(k, x); RIG.ask('signeObjet', [forme(o), Math.min(9, o.t), o.q, [], n], (s) => { x.c = toCanvas(s); }, { front: true, tag: 'creuset-icone' }); } return x; }

    // ------------------------------------------------------------------ la gueule du four, et où tournent les pièces
    get four() { const { W, H } = this; return { x: W >> 1, y: Math.round(H * .37), r: clamp(H * .29, 36, 104) }; }
    place(i, n, t) { const f = this.four, a = -TAU / 4 + i * TAU / n + (this.calme ? 0 : Math.sin(t * .5) * .12), k = this.W >= 300 ? 1 : 1.3; return [f.x + Math.cos(a) * f.r * k, f.y + Math.sin(a) * f.r * .92 + Math.sin(t * 1.6 + i * 2) * 2.5]; }

    evenement(e) {
      const lot = e.type === 'fusion:lot'; if (e.type === 'fusion' || lot) { const o = lot ? e.objets[0] : e.objet; this.fu = { t: 0, de: (lot ? this.dernieres || [] : e.pieces).slice(0, 3).map((x) => this.icone(x)), vers: (lot ? e.objets.slice(0, 5) : [o]).map((x) => ({ i: this.icone(x), q: x.q })), q: o ? o.q : 0, boum: false }; }
      if (e.type === 'embleme' || e.type === 'eveil') { this.nee = { t: 0, id: e.id, grand: e.type === 'embleme' }; this.demander(e.id, true); const E = root.DATA.emblemes[e.id], c = TEINTE[E.lueur] || TEINTE.feuOr, x = this.W >> 1, y = this.axe; this.eclair(e.type === 'embleme' ? 1.2 : .5, c[1]); this.secouer(e.type === 'embleme' ? 9 : 4); for (let i = 0; i < 3; i++) this.fx.ring(x, y, 60 + i * 46, c, { life: .6 + i * .2 }); this.fx.star(x, y, 60, c, { life: .4 }); this.fx.sparks(x, y, 50, c, { v0: 60, v1: 260 }); this.lueur(x, y, c[2], 1, 60, 1.2); }
    }
    get axe() { return Math.round(this.H * (this.W >= 300 ? .42 : .5)); }

    avancer(dt) {
      this.lire(); if (this.fondu > 0) this.fondu = Math.max(0, this.fondu - dt * 3); const e = this.etat, fx = this.fx, { W, H } = this; if (e.mode === 'fusion' && (e.pieces || []).length) this.dernieres = e.pieces;
      if (this.fu) { const f = this.fu; f.t += dt; if (!f.boum && f.t >= DUREE) this.boum(f); if (f.t > DUREE + MONTRE) this.fu = null; } if (this.nee && (this.nee.t += dt) > 1.6) this.nee = null;
      if (e.mode === 'fusion') { const f = this.four; if (rnd() < dt * 14) fx.ember(f.x + rnd(-f.r * .5, f.r * .5), f.y + rnd(0, f.r * .5), { big: rnd() < .3 }); }
      else if (e.arme) { const E = root.DATA.emblemes[e.arme], c = TEINTE[E.lueur] || TEINTE.feuOr, vraie = e.etat === 'faite' || e.etat === 'prete'; if (rnd() < dt * (vraie ? 12 : 4)) fx.ember(W / 2 + rnd(-W * .34, W * .34), this.axe + rnd(-H * .1, H * .34), { cols: c, big: rnd() < .25, vy: rnd(-26, -8) }); }
    }
    boum(f) { f.boum = true; const o = this.four, c = QUAL[f.q]; this.eclair(.28 + f.q * .07, c[1]); this.secouer(3 + f.q); this.arret(.05 + f.q * .012); this.fx.star(o.x, o.y, 26 + f.q * 7, c, { life: .3 }); this.fx.ring(o.x, o.y, 46 + f.q * 14, c); if (f.q > 2) this.fx.ring(o.x, o.y, 90 + f.q * 14, c, { life: .8 }); this.fx.sparks(o.x, o.y, 18 + f.q * 9, c, { v0: 50, v1: 160 + f.q * 24 }); this.lueur(o.x, o.y, c[2], 1, 60, .9); }

    dessiner() {
      const { ctx, px } = this.st, { W, H } = this, e = this.etat, dx = this.dx, dy = this.dy; ctx.drawImage(this.fond, dx, dy); if (this.fondu > 0 && this.avant) { ctx.globalAlpha = Math.ceil(this.fondu * 6) / 6; ctx.drawImage(this.avant, dx, dy); ctx.globalAlpha = 1; }
      this.st.clear(); if (e.mode === 'armes') this.vitrine(ctx, e, dx, dy); else this.fusion(ctx, e, dx, dy);
      this.fx.draw(px, W, H, dx, dy); this.fx.stars(px, W, H, dx, dy); this.st.flush(); this.halos(dx, dy);
    }
    pose(ctx, c, x, y, k = 1, a = 1) { if (!c || a <= 0) return; const w = Math.round(c.width * k), h = Math.round(c.height * k); ctx.globalAlpha = a; ctx.drawImage(c, Math.round(x - w / 2), Math.round(y - h / 2), w, h); ctx.globalAlpha = 1; }
    halo(ctx, x, y, r, col, a) { r = Math.round(r); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(glow(r, col, .5), Math.round(x) - r, Math.round(y) - r); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }

    vitrine(ctx, e, dx, dy) {
      if (!e.arme) return; const E = root.DATA.emblemes[e.arme], vraie = e.etat === 'faite' || e.etat === 'prete', a = this.armes.get(e.arme + (vraie ? '' : '?')), c = TEINTE[E.lueur] || TEINTE.feuOr, { W, H, t } = this, x = W / 2 + dx, y = this.axe + dy + (this.calme ? 0 : Math.sin(t * 1.3) * 3);
      ctx.fillStyle = '#05040c'; ctx.globalAlpha = vraie ? .26 : e.etat === 'cachee' ? .7 : .52; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; this.halo(ctx, x, y, Math.min(W, H) * .36, c[3], vraie ? .8 : .4); if (!a) return;
      const n = a.i.length ? a.i.filter(Boolean).length : 0; if (!n) return; const i = n === 12 ? (this.calme ? 0 : Math.floor(t * 10) % 12) : 0, nee = this.nee && this.nee.id === e.arme ? this.nee : null, u = clamp((t - this.t0) * 4, 0, 1);
      this.pose(ctx, a.i[i] || a.i.find(Boolean), x, y + (1 - u) * 6, 1, Math.ceil(u * 5) / 5); if (nee && nee.grand && nee.t < .5) this.halo(ctx, x, y, 110, c[1], 1 - nee.t * 2);
      if (e.etat === 'prete') { const R = Math.round(Math.min(W, H) * .4), P = this.st.px; for (let j = 0; j < 90; j++) { const b = j * TAU / 90 + t * .5, r = R + Math.sin(j * 1.3 + t * 4) * 2; if (j % 6 < 4) plot(P, W, H, x + Math.cos(b) * r, y + Math.sin(b) * r, c32(j % 6 === 1 ? c[0] : c[1])); } } // elle n'attend plus que le feu
    }
    fusion(ctx, e, dx, dy) {
      const f = this.fu, o = this.four, T = this.t, l = (e.pieces || []).slice(0, 3); ctx.fillStyle = '#0a0408'; ctx.globalAlpha = .18; ctx.fillRect(0, 0, this.W, this.H); ctx.globalAlpha = 1;
      if (f && f.t < DUREE) { const u = f.t / DUREE; f.de.forEach((x, i) => { const [X, Y] = this.place(i, f.de.length, T), v = u * u, a = Math.atan2(Y - o.y, X - o.x) + v * 7, r = Math.hypot(X - o.x, Y - o.y) * (1 - v); const px = o.x + Math.cos(a) * r, py = o.y + Math.sin(a) * r; if (r > 6) this.fx.ember(px, py, { big: true }); this.pose(ctx, x.c, px + dx, py + dy, 1 - v * .5); }); this.halo(ctx, o.x + dx, o.y + dy, 30 + 50 * u, '#ffb040', .3 + u * .6); return; }
      if (f) { const t = f.t - DUREE, c = QUAL[f.q], fin = clamp((MONTRE - t) * 4, 0, 1), k = t < .12 ? 1.5 - t * 4 : 1; this.halo(ctx, o.x + dx, o.y + dy, 74, c[2], .8 * fin); for (let j = 0; j < 14; j++) { const a = j * TAU / 14 + T * .5, P = this.st.px, b = c32(c[j & 1 ? 1 : 2]); if (f.q > 1) for (let r = 34; r < 50 + f.q * 9; r++) if ((r + j) % 3) plot(P, this.W, this.H, o.x + dx + Math.cos(a) * r, o.y + dy + Math.sin(a) * r, b); }
        const n = f.vers.length; f.vers.forEach((x, i) => { const w = n > 1 ? (i - (n - 1) / 2) * (this.W >= 300 ? 62 : 34) : 0; this.pose(ctx, x.i.c, o.x + w + dx, o.y + dy + (n > 1 ? Math.abs(w) * .1 : 0) + Math.sin(T * 2 + i) * 2, n > 1 ? 1 : k, fin); }); if (t < MONTRE - .5) return; }
      const u = clamp((T - (f ? 0 : this.t0)) * 3, 0, 1); l.forEach((x, i) => { const [X, Y] = this.place(i, l.length, T), q = QUAL[x.q]; this.halo(ctx, X + dx, Y + dy, this.W >= 300 ? 34 : 20, q[3], .7 * u); this.pose(ctx, this.icone(x).c, X + dx, Y + dy, 1, u); });
      if (l.length === 3 && !f) { const P = this.st.px, c = QUAL[Math.min(5, l[0].q + 1)]; for (let i = 0; i < 3; i++) { const [X, Y] = this.place(i, 3, T); for (let j = 0; j < 7; j++) { const v = ((T * .5 + j / 7 + i * .1) % 1), x = lerp(X, o.x, v), y = lerp(Y, o.y, v) + Math.sin(v * Math.PI) * -6; if (v > .28 && v < .8) { plot(P, this.W, this.H, x, y, c32(c[1])); plot(P, this.W, this.H, x + 1, y, c32(c[2])); } } } this.halo(ctx, o.x, o.y, 26 + Math.sin(T * 3) * 3, c[2], .5); } // elles s'appellent
    }
  };
  SCENES.creuset.fin = true;
})(window);

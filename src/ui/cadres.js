/* Interface, cadres de nuit : les fenêtres noires au liseré d'or de la page du héros et du Creuset. Dessinés ici, une fois, au pixel ; posés en variables CSS
   (--nuit-fenetre, --nuit-titre, --nuit-case, --nuit-onglet, --nuit-rond, --nuit-gemme, --nuit-aile-g, --nuit-aile-d). Un pixel de dessin = 2 px à l'écran. */
(function (root) {
  'use strict';
  const KIT = root.KIT, doc = root.document;
  const OR = ['#1c0f08', '#5a3414', '#9c6420', '#d8a03c', '#ffd878', '#fff6cc'], NOIR = '#050409', BLEU = ['#0a1440', '#1c3c9c', '#3f7cf0', '#9cd0ff', '#ffffff'], VIOLET = ['#1c0640', '#4a1a9c', '#8c48f0', '#d0a0ff', '#ffffff'];
  function toile(w, h, f) { const c = doc.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f((X, Y, col) => { if (col) { x.fillStyle = col; x.fillRect(X, Y, 1, 1); } }, w, h); return c; }
  /* un losange serti : r pixels de rayon, la gemme taillée au milieu, éclairée d'en haut à gauche */
  function losange(p, cx, cy, r, G, monture = 2, ry = r) {
    for (let y = -ry; y <= ry; y++) for (let x = -r; x <= r; x++) { const d = Math.abs(x) / (r + .5) + Math.abs(y) / (ry + .5); if (d > 1) continue; const b = 1 - monture / Math.min(r, ry); let c; if (d > 1 - 1 / Math.min(r, ry)) c = NOIR; else if (d > b) c = x + y < -1 ? OR[4] : x + y < 2 ? OR[3] : OR[1]; else { const q = d / b, f = x <= 0 && y <= 0 ? 3 : x > 0 && y <= 0 ? 2 : x <= 0 ? 1 : 0; c = G[q > .55 ? f : Math.min(3, f + 1)]; if (x === -1 && y === -Math.round(ry * .3)) c = G[4]; } p(cx + x, cy + y, c); }
  }
  /* un cadre en neuf morceaux : contour noir, filet d'or bombé, filet noir, intérieur ; les coins sont coupés */
  function cadre(n, coupe, o = {}) {
    const L = o.lignes || [NOIR, 1, 3, 2, NOIR]; return toile(n, n, (p) => {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const a = Math.min(x, n - 1 - x), b = Math.min(y, n - 1 - y); if (o.ouvert && y > n / 2) { const d2 = Math.min(a, 99); p(x, y, d2 < L.length ? teinte(L[d2], x < n / 2) : o.fond); continue; }
        const d = Math.min(a, b, Math.floor((a + b - coupe) * .75)); if (d < 0) continue; const haut = b <= a ? y < n / 2 : x < n / 2; p(x, y, d < L.length ? teinte(L[d], haut) : o.fond);
      }
      if (o.gemmes) for (const [x, y] of [[5, 5], [n - 6, 5], [5, n - 6], [n - 6, n - 6]]) losange(p, x, y, 5, BLEU);
      if (o.points) for (const [x, y] of [[2, 2], [n - 3, 2], [2, n - 3], [n - 3, n - 3]]) { p(x, y, OR[4]); }
    });
  }
  const teinte = (l, haut) => (typeof l === 'string' ? l : OR[haut ? Math.min(5, l + 1) : Math.max(0, l - (l > 1 ? 1 : 0))]);
  /* l'anneau du portrait : un jonc d'or, huit clous, quatre pointes */
  function rond(n) {
    const c = (n - 1) / 2, R = c - 3; return toile(n, n, (p) => {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x - c, Y = y - c, d = Math.hypot(X, Y), l = (-X - Y) / (d || 1) / 1.42; if (d > R + .5 || d < R - 5.5) continue; const e = R - d; p(x, y, e < .5 || e > 4.6 ? NOIR : OR[Math.max(1, Math.min(5, Math.round(2.6 + l * 1.7 * (e > 2.6 ? -1 : 1) + (e > 1.4 && e < 3 ? .7 : 0))))]); }
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, X = Math.round(c + Math.cos(a) * (R - 2.5)), Y = Math.round(c + Math.sin(a) * (R - 2.5)); for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) if (!u || !w) p(X + u, Y + w, u + w < 0 ? OR[5] : u + w ? OR[2] : OR[4]); }
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const X = c + a * (R - 1) * .72, Y = c + b * (R - 1) * .72; for (let k = 0; k < 6; k++) for (let w = -1; w <= 1; w++) if (Math.abs(w) <= (5 - k) / 3) p(Math.round(X + a * k + w * b), Math.round(Y + b * k - w * a), k === 5 ? OR[5] : w ? OR[1] : OR[4]); }
    });
  }
  /* une aile d'or : six plumes larges en éventail, un rang de duvet, une gemme à l'épaule. sens : 1 vers la gauche, −1 vers la droite */
  function aile(w, h, sens) {
    return toile(w, h, (p) => {
      const P = (x, y, c) => p(sens > 0 ? x : w - 1 - x, y, c), bx = w - 6, by = h - 9, F = [[-1.72, 22, 2.3], [-1.98, 23.5, 2.6], [-2.24, 23, 2.7], [-2.52, 21, 2.6], [-2.82, 18, 2.4], [-3.14, 14, 2.1]];
      const plume = (a, l, e, i) => { const cx = Math.cos(a), cy = Math.sin(a); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x - bx, Y = y - by, u = (X * cx + Y * cy) / l; if (u < .08 || u > 1.02) continue; const f = u * u * 2.6, v = -X * cy + Y * cx + f, k = e * Math.min(1, .45 + u * 1.2) * (u > .78 ? Math.sqrt(Math.max(0, (1.02 - u) / .24)) : 1), d = Math.abs(v) / (k + .01); if (d > 1) { if (Math.abs(v) - k < .9) P(x, y, NOIR); continue; } P(x, y, OR[Math.max(1, Math.min(5, Math.round((v > 0 ? 4.1 : 2.6) - (1 - u) * 1.3 + (Math.abs(v) < .5 ? .8 : 0) - (i & 1) * .25)))]); } };
      F.forEach((f, i) => plume(...f, i)); F.slice(1, 5).forEach(([a, l, e], i) => plume(a + .08, l * .5, e * .9, i));
      for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.hypot(x, y); if (d < 4.6) P(bx + x, by + y, d > 3.7 ? NOIR : d > 2.4 ? OR[x + y < -1 ? 5 : x + y < 2 ? 3 : 1] : BLEU[x + y < -1 ? 4 : x + y < 1 ? 2 : 1]); }
    });
  }
  const pose = (n, c) => KIT.pose(n, c);
  pose('nuit-fenetre', cadre(40, 5, { fond: '#0c0b14', gemmes: 1, lignes: [NOIR, 1, 3, 2, NOIR, '#23203a'] }));
  pose('nuit-titre', cadre(28, 4, { fond: '#100e1a', lignes: [NOIR, 2, 3, 1, NOIR] }));
  pose('nuit-panneau', cadre(20, 4, { fond: '#0a0911', lignes: [NOIR, 2, 1, NOIR] }));
  pose('nuit-onglet', cadre(20, 5, { fond: '#14111f', ouvert: 1, lignes: [NOIR, 2, 1, NOIR] }));
  pose('nuit-onglet-actif', cadre(20, 5, { fond: '#2a2148', ouvert: 1, lignes: [NOIR, 4, 3, NOIR] }));
  const bas = (c) => toile(20, 20, (p) => { const x = c.getContext('2d'), d = x.getImageData(0, 0, 20, 20).data; for (let i = 0; i < 400; i++) if (d[i * 4 + 3]) p(i % 20, 19 - (i / 20 | 0), `rgb(${d[i * 4]},${d[i * 4 + 1]},${d[i * 4 + 2]})`); }); // un onglet pendu
  pose('nuit-onglet-bas', bas(cadre(20, 5, { fond: '#14111f', ouvert: 1, lignes: [NOIR, 2, 1, NOIR] })));
  pose('nuit-bulle', cadre(20, 3, { fond: '#07060ef2', lignes: [NOIR, '#4a2c80', '#8c58e0', '#2a1850'] }));
  pose('nuit-rond', rond(56)); pose('nuit-rond-s', rond(36)); pose('nuit-aile-g', aile(32, 32, 1)); pose('nuit-aile-d', aile(32, 32, -1));
  pose('nuit-gemme', toile(27, 33, (p) => { for (const [x, y] of [[13, 1], [13, 31], [1, 16], [25, 16]]) losange(p, x, y, 1, OR.slice(1), 0); losange(p, 13, 16, 12, VIOLET, 4, 15); }));
  pose('nuit-pouvoir', cadre(20, 2, { fond: '#0a0a1c', lignes: [NOIR, '#1c3c9c', '#4a90ff', '#142460'] }));
})(typeof window !== 'undefined' ? window : globalThis);

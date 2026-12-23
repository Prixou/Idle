/* portraits.js : les visages dans l'interface (côté page). Les dessins viennent de RIG.JOBS.portrait, cuits à la demande.
   Portraits.img(id, humeur, taille)  → '<img class="ico" …>' ; taille en px d'écran : 192 (buste), 64, 48 (visages)…
   Portraits.url(id, humeur, taille)  → l'adresse de l'image, ou '' tant qu'elle n'est pas prête
   Portraits.vivant(el, id, humeur)   → un buste qui respire, cligne et parle tant que el porte data-parle ; rend de quoi l'arrêter
   Portraits.prepare(ids, humeurs, taille) → cuit d'avance les gens d'une scène
   id : un identifiant, ou un rival entier { id, allure }. La taille du buste vivant se change par --portrait (CSS). */
(function (root) {
  'use strict';
  const RIG = root.RIG, VIDE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', URLS = new Map(), BANDES = new Map(), VIVANTS = new Map(), BANDES_MAX = 14;
  const N = 64, art = (t) => (t >= 128 ? Math.max(N, Math.round(t / 3)) : t >= 48 ? Math.round(t / 2) : Math.max(24, Math.round(t))), humeur = (h) => (RIG.PORTRAITS.HUM[h] ? h : 'neutre'), cle = (id, h, n) => id + '|' + h + '|' + n;

  /* l'allure de quelqu'un : les gens de l'histoire, les rivaux, sinon un passant tiré de son nom, toujours le même */
  const PASSANTS = { corps: ['mince', 'normal', 'fort'], coiffure: ['epi', 'plaque', 'boucles', 'court', 'rase', 'chignon', 'long', 'capuche', 'queue', 'crete', 'tresse'], teinte: ['noir', 'chatain', 'roux', 'blond', 'argent', 'bleu', 'rose'], tenue: ['noble', 'garde', 'cuir', 'robe', 'cape', 'haillons'], couleur: ['rouge', 'bleu', 'noir', 'or', 'violet', 'vert'] };
  const CONNUS = new Map(), qui = (p) => { if (typeof p !== 'object') return p; CONNUS.set(p.id, p.allure); return p.id; }; // un rival de la Ligue, que DATA ne connaît pas, se passe en entier : { id, allure }
  function allure(id) {
    if (CONNUS.has(id)) return CONNUS.get(id); if (/^ligue/.test(id) && root.UI && root.UI.s) { const x = root.Jeu.duels.liste(root.UI.s).find((y) => y.id === id); if (x) return qui(x), x.allure; } const D = root.DATA || {}, r = (D.rivaux || []).find((x) => x.id === id), a = (D.allures && D.allures[id]) || (r && r.allure); if (a || RIG.PORTRAITS.FICHES[id]) return a || null;
    let g = 7; for (const c of String(id)) g = (Math.imul(g, 31) + c.charCodeAt(0)) >>> 0; const al = RIG.rng(g), o = { peau: (al() * 4) | 0 }; for (const k in PASSANTS) o[k] = PASSANTS[k][(al() * PASSANTS[k].length) | 0]; return o;
  }

  /* ---------- images fixes ---------- */
  const remplis = (k) => { const u = URLS.get(k); for (const i of document.querySelectorAll('img[data-portrait="' + CSS.escape(k) + '"]')) if (i.getAttribute('src') !== u) i.src = u; };
  function url(p, hum, taille = 192) {
    const id = qui(p), h = humeur(hum), n = art(taille), k = cle(id, h, n); if (URLS.has(k)) return URLS.get(k); const petit = n <= 32 && RIG.memoire, deja = petit && petit.lire('v|' + k); if (deja) { URLS.set(k, deja); return deja; } URLS.set(k, '');
    RIG.ask('portrait', [id, h, n, allure(id)], (s) => { URLS.set(k, RIG.toCanvas(s).toDataURL('image/png')); if (petit) petit.garder('v|' + k, URLS.get(k)); remplis(k); for (const t of [40, 400, 2000]) setTimeout(remplis, t, k); }, { front: true }); // le texte HTML est parfois posé un peu après
    return URLS.get(k);
  }
  function img(p, hum, taille = 192) { const id = qui(p), u = url(id, hum, taille); return `<img class="ico" alt="" width="${taille}" height="${taille}" data-portrait="${String(cle(id, humeur(hum), art(taille))).replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" src="${u || VIDE}">`; }

  /* ---------- bustes vivants ----------  une bande de huit images : souffle bas puis haut ; bouche 0, 1, 2, yeux clos */
  function bande(id, h, front) {
    const k = id + '|' + h; let b = BANDES.get(k); if (b) { BANDES.delete(k); BANDES.set(k, b); return b; }
    b = { c: null, fixe: null }; BANDES.set(k, b); if (BANDES.size > BANDES_MAX) for (const [q, v] of BANDES) { let pris = v === b; for (const a of VIVANTS.values()) if (a.b === v || a.voulu === v) pris = true; if (!pris) { BANDES.delete(q); break; } }
    const al = allure(id); if (front) RIG.ask('portrait', [id, h, N, al], (s) => { b.fixe = RIG.toCanvas(s); }, { front: true });
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = N * 8; c.height = N; let n = 0;
    for (let i = 0; i < 8; i++) { const v = i & 3; RIG.ask('portrait', [id, h, N, al, { souffle: i >> 2, parle: v % 3, clos: v === 3 }], (s) => { g.drawImage(RIG.toCanvas(s), i * N, 0); if (++n === 8) b.c = c; }); } return b;
  }
  const PHRASE = [1, 2, 1, 0, 2, 1, 2, 0, 1, 1, 2, 0, 0, 1, 2, 1, 0]; let boucle = 0, dernier = 0;
  function vivant(el, p, hum) {
    const id = qui(p), h = humeur(hum); let a = VIVANTS.get(el);
    if (!a || a.cv.parentNode !== el) {
      const cv = document.createElement('canvas'); cv.width = cv.height = N; cv.className = 'ico'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'width:var(--portrait,192px);height:var(--portrait,192px);image-rendering:pixelated'; el.textContent = ''; el.appendChild(cv);
      a = { cv, g: cv.getContext('2d'), t: Math.random() * 3, cligne: 1 + Math.random() * 2, saut: 0, vu: '', b: null, voulu: null, id: '', h: '' }; VIVANTS.set(el, a);
    }
    if (a.id !== id || a.h !== h) { a.neuf = a.id !== id; a.id = id; a.h = h; a.voulu = bande(id, h, true); } // l'ancien visage reste jusqu'à l'arrivée du nouveau
    peint(el, a, 0); if (!boucle) { dernier = 0; boucle = requestAnimationFrame(tour); }
    return () => { if (VIVANTS.get(el) === a) VIVANTS.delete(el); };
  }
  function peint(el, a, dt) {
    if (a.voulu && (a.voulu.c || a.voulu.fixe)) { if (a.b && !a.neuf) a.saut = .11; a.b = a.voulu; a.voulu = null; a.vu = ''; } const b = a.b; if (!b) { if (a.neuf && a.vu) { a.g.clearRect(0, 0, N, N); a.vu = ''; } return; }
    const calme = RIG.calme; a.t += dt; a.cligne -= dt; a.saut -= dt; if (a.cligne < -.13) a.cligne = Math.random() < .18 ? .12 : 2.2 + Math.random() * 3.4;
    const parle = 'parle' in el.dataset, bouche = parle ? PHRASE[Math.floor(a.t * 9) % PHRASE.length] : 0, clos = a.cligne < 0 && a.h !== 'surprise', haut = !calme && a.t % 3.6 > 1.9 ? 1 : 0, y = a.saut > 0 && !calme ? 1 : 0, i = b.c ? haut * 4 + (clos ? 3 : bouche) : -1, vu = i + ',' + y;
    if (vu === a.vu) return; a.vu = vu; a.g.clearRect(0, 0, N, N); if (i < 0) a.g.drawImage(b.fixe, 0, y); else a.g.drawImage(b.c, i * N, 0, N, N, 0, y, N, N);
  }
  function tour(t) {
    const dt = dernier ? Math.min(.1, (t - dernier) / 1000) : 0; dernier = t; let n = 0;
    VIVANTS.forEach((a, el) => { if (!el.isConnected || a.cv.parentNode !== el) { VIVANTS.delete(el); return; } n++; peint(el, a, dt); }); boucle = n ? requestAnimationFrame(tour) : 0;
  }
  function prepare(ids, humeurs = ['neutre'], taille = 192) { for (const id of ids) for (const h of humeurs) if (taille >= 192) bande(qui(id), humeur(h), false); else url(id, h, taille); }

  root.Portraits = { img, url, vivant, prepare, allure };
})(window);

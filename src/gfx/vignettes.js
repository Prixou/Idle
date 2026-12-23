/* vignettes.js : les recrues dans l'interface (côté page). Les dessins viennent de RIG.JOBS.recrue, cuits à la demande.
   Recrues.img(id, taille, o)   → '<img class="ico" …>' ; taille en px d'écran, un nombre pair (carré) ou [largeur, hauteur].
     o.s : la partie, pour montrer ce que le membre porte vraiment (sinon il vient les mains vides, dans ses habits) ;
     o.arme : false → sans son arme (petites cases) ; o.classe : classes en plus ; o.geste, o.i : une autre pose
   Recrues.vivant(el, id, o)    → la recrue en grand, animée, posée dans el (taille prise à el) ; rend { play(geste), stop() }.
     o.fond : un Légendaire, un dragon ou un Divin apparaît devant son lieu à lui (RIG.lieuRecrue) ; l'élément porte alors data-fond.
     o.s comme plus haut ; o.k : taille des pixels au plus, en doubles pixels d'écran (2 ; réduite s'il le faut pour le montrer en entier) ; o.y : hauteur du sol sous ses pieds, en pixels de dessin (6). Rappeler avec le même el suffit à la mettre à jour.
   Recrues.ombre(espèce, taille, vide) → l'ombre d'un monstre, relevée ou (vide) pas encore.
   Recrues.prepare(ids, taille, o) → cuit d'avance. Une silhouette se fait en CSS (classe gu-ombre). */
(function (root) {
  'use strict';
  const RIG = root.RIG, { RC, CLIPS, Acteur, toCanvas } = RIG, VIDE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', URLS = new Map(), MAX = 900, VIVANTS = new Map();
  const fiche = (id) => root.DATA.recrue[id], art = (t) => (Array.isArray(t) ? t : [t, t]).map((v) => Math.max(12, Math.round(v / 2)));
  /* ce qu'il porte : ses vraies pièces s'il est membre et qu'on nous donne la partie, sinon rien */
  function habits(id, o, k) {
    const s = o.s, m = s && s.guilde && s.guilde.membres && s.guilde.membres[id], g = m && RIG.tenueMembre ? RIG.tenueMembre(s, id, k) : RC.tenue(fiche(id), {}, k);
    return o.arme === false ? Object.assign({}, g, { arme: -1, arme2: -1 }) : g;
  }

  /* ---------- images fixes ---------- */
  const ECHAPPE = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const remplis = (k) => { const u = URLS.get(k); if (u) for (const i of document.querySelectorAll('img[data-recrue="' + CSS.escape(k) + '"]')) if (i.getAttribute('src') !== u) i.src = u; };
  function url(id, taille, o = {}) {
    const [L, H] = art(taille), g = habits(id, o), k = [id, L, H, o.geste || '', o.i || 0, CLIPS.gk(g)].join('|'), deja = URLS.get(k); if (deja != null) return [k, deja];
    URLS.set(k, ''); if (URLS.size > MAX) for (const [q, v] of URLS) if (v && q !== k) { URLS.delete(q); break; }
    RIG.ask('recrue', [RC.kind(fiche(id)), g, L, H, { geste: o.geste, i: o.i, portrait: 1 }], (f) => { URLS.set(k, toCanvas(f).toDataURL('image/png')); remplis(k); for (const t of [40, 400]) setTimeout(remplis, t, k); }, { front: true }); // le texte HTML est parfois posé un peu après
    return [k, URLS.get(k)];
  }
  function img(id, taille = 96, o = {}) {
    if (!fiche(id)) return ''; const [L, H] = Array.isArray(taille) ? taille : [taille, taille], [k, u] = url(id, taille, o);
    return `<img class="ico${o.classe ? ' ' + o.classe : ''}" alt="" draggable="false" width="${L}" height="${H}" data-recrue="${ECHAPPE(k)}" src="${u || VIDE}">`;
  }

  function ombreDe(esp, taille = 96, vide) {
    const [L, H] = art(taille), k = ['nuit', esp, L, H, vide ? 1 : 0].join('|'), T = Array.isArray(taille) ? taille : [taille, taille]; if (!URLS.has(k)) { URLS.set(k, ''); RIG.ask('ombreDe', [esp, L, H, { vide: vide ? 1 : 0 }], (f) => { URLS.set(k, toCanvas(f).toDataURL('image/png')); remplis(k); for (const t of [40, 400]) setTimeout(remplis, t, k); }, { front: true }); }
    return `<img class="ico" alt="" draggable="false" width="${T[0]}" height="${T[1]}" data-recrue="${ECHAPPE(k)}" src="${URLS.get(k) || VIDE}">`;
  }

  /* ---------- le lieu de chacun : un des fonds de fonds-premium.js ---------- */
  const LIEU_GROUPE = { olympe: 'olympe', titans: 'titans', grece: 'grece', ombres: 'ombres', 'dragons-noirs': 'dragons-noirs', 'dragons-fees': 'dragons-fees', objets: 'forge', comptoir: 'forge', rivaux: 'forge', pierres: 'cosmos', pattes: 'abysse' };
  const LIEU_MYTHE = { nordique: 'nord', finlandaise: 'nord', celtique: 'foret', slave: 'foret', mandingue: 'desert', égyptienne: 'desert', mésopotamienne: 'desert', perse: 'desert', aztèque: 'foret', maya: 'foret', akan: 'foret', indienne: 'orient', chinoise: 'orient', japonaise: 'orient', coréenne: 'orient', polynésienne: 'abysse' };
  const LIEU_SIEN = { ocean: 'abysse', poseidon: 'abysse', ulysse: 'abysse', jason: 'abysse', circe: 'foret', artemis: 'foret', demeter: 'foret', dionysos: 'foret', pan: 'foret', gaia: 'foret', nyx: 'cosmos', atlas: 'cosmos', hyperion: 'cosmos', hades: 'ombres', persephone: 'ombres', cerbere: 'ombres', hephaistos: 'forge', volund: 'forge', talos: 'forge', anubis: 'ombres', loki: 'ombres', toulemonde: 'olympe', 'la-mort': 'ombres', personne: 'ombres', fenetre: 'cosmos', 'sa-vacance': 'olympe', 'la-gauche': 'forge', 'la-dette': 'desert', planton: 'nord', presque: 'dragons-fees', nali: 'foret', 'un-sur-un': 'orient', phylactere: 'ombres', 'minuit-moins-cinq': 'cosmos', 'derniere-vague': 'abysse', 'lune-en-visite': 'cosmos', 'fil-de-soi': 'orient', 'grand-galop': 'foret', pardon: 'abysse', 'deux-contre-un': 'desert', 'tres-vieux-dragon': 'dragons-noirs', quenotte: 'dragons-fees', 'courant-d-air': 'nord', creux: 'ombres' };
  RIG.lieuRecrue = (id) => { const r = fiche(id); return !r || r.r < 4 ? null : LIEU_SIEN[id] || LIEU_GROUPE[r.g] || LIEU_MYTHE[r.mythe] || 'cosmos'; };
  const FONDS = new Map(); let nFond = 0;
  function fond(el, id, l, h) {
    const th = RIG.lieuRecrue(id), deja = el.querySelector(':scope > .r-fond'); if (!th) { if (deja) deja.remove(); delete el.dataset.fond; return; }
    const z = Math.max(2, Math.ceil(l / 200), Math.ceil(h / 150)), W = Math.max(70, Math.ceil(l / z)), H = Math.max(90, Math.ceil(h / z)), n = [th, W, H].join('|'); if (deja && deja.dataset.n === n) return; if (deja) deja.remove(); el.dataset.fond = th;
    const cv = document.createElement('canvas'); cv.className = 'ico r-fond'; cv.dataset.n = n; cv.setAttribute('aria-hidden', 'true'); cv.width = W; cv.height = H; el.prepend(cv);
    const pose = (c) => { cv.getContext('2d').drawImage(c, 0, 0); cv.classList.add('est-la'); }; if (FONDS.has(n)) { pose(FONDS.get(n)); return; }
    RIG.ask('fondPremium', [th, W, H, 3 + (nFond++ % 5)], (s) => { const c = toCanvas(s); FONDS.set(n, c); if (FONDS.size > 12) FONDS.delete(FONDS.keys().next().value); pose(c); }, { front: true });
  }

  /* ---------- en grand, vivante ---------- */
  let boucle = 0, dernier = 0;
  const oublie = (a) => { if (!a.act) return; const t = '|' + a.act.kind + '|' + CLIPS.gk(a.act.tenue); for (const b of VIVANTS.values()) if (b.act && b.act !== a.act && '|' + b.act.kind + '|' + CLIPS.gk(b.act.tenue) === t) return; for (const k of [...CLIPS.STORE.keys()]) if (k.endsWith(t)) CLIPS.STORE.delete(k); RIG.drop((x) => '|' + x === t); }; // les grands dessins pèsent : on ne garde que ceux que l'on voit
  /* sa taille : on la demande une fois à l'arrière-plan, puis on choisit les plus gros pixels qui le montrent en entier, avec un peu d'air au-dessus : il saute de joie.
     Le dessin, lui, n'est jamais grossi : un pixel reste un pixel, plus ou moins gros à l'écran. On ne réduit que ce qui ne tient vraiment pas */
  const TAILLES = new Map(), cadre = (a) => { const [w, h, ax, ay] = TAILLES.get(a.mesure), tient = (z) => Math.min((a.hpx / z - a.y0 * 2 / z - 3) * .94 / h, a.lpx / z / w); const e = RIG.echelleImage ? RIG.echelleImage(a.mesure.split('|')[0]) : 1; let z = a.zMax; while (z > 2 && tient(z) < (e > 1 ? e : 1)) z--; const t = tient(z), k = t >= e ? e : Math.floor(t * 20) / 20; return { z, k: Math.max(.6, k), /* une image montre alors tous ses pixels d'origine */ w, h, ax, ay }; };
  function toile(a, z) { const W = Math.max(30, Math.round(a.lpx / z)), H = Math.max(30, Math.round(a.hpx / z)); a.z = z; a.sol = Math.round(a.y0 * 2 / z); if (a.W === W && a.H === H) return; a.W = a.cv.width = W; a.H = a.cv.height = H; a.img = a.g.createImageData(W, H); a.px = new Uint32Array(a.img.data.buffer); a.vu = null; }
  function vivant(el, id, o = {}) {
    if (!fiche(id)) return null; let a = VIVANTS.get(el); const l = el.clientWidth || 200, h = el.clientHeight || 200;
    if (!a || a.cv.parentNode !== el) {
      const cv = document.createElement('canvas'); cv.className = 'ico'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:relative;display:block;width:100%;height:100%;image-rendering:pixelated'; el.textContent = ''; el.appendChild(cv); a = { cv, g: cv.getContext('2d'), cle: '', t: 0 }; VIVANTS.set(el, a);
    }
    if (o.fond) fond(el, id, l, h);
    if (a.lpx !== l || a.hpx !== h) { a.lpx = l; a.hpx = h; a.cle = ''; }
    const kind = RC.kind(fiche(id)), g = habits(id, o), cle = kind + '|' + CLIPS.gk(g); a.y0 = o.y == null ? 6 : o.y; a.zMax = Math.max(2, Math.round((o.k || 2) * 2)); if (!a.W) toile(a, a.zMax);
    if (a.cle !== cle) {
      if (a.id !== id) { a.vu = null; a.vide = true; } a.id = id; a.cle = cle; const nu = Object.assign({}, g, { arme: -1, arme2: -1 }), m = (a.mesure = kind + '|' + CLIPS.gk(nu));
      const pose = () => { if (VIVANTS.get(el) !== a || a.cle !== cle) return; const c = cadre(a), avant = a.act && { act: a.act, cle: a.pose }; toile(a, c.z); a.act = new Acteur(kind, 0, 0, Object.assign({}, g, { k: (g.k || 1) * c.k })); a.act.play(a.geste || 'repos', a.geste ? { fin: () => a.act.play('repos') } : {}); a.geste = ''; a.act.prepare(['repos']); a.pose = cle; a.x = Math.round(Math.max(a.W * .3, Math.min(a.W * .66, a.W / 2 + (c.ax - c.w / 2) * c.k))); a.w = Math.round(((a.act.fiche.shadow || [30])[0] * c.k) / 2); if (avant) oublie(avant); };
      if (TAILLES.has(m)) pose(); else RIG.ask('tailleRecrue', [kind, nu], (t) => { TAILLES.set(m, t); pose(); }, { front: true });
    }
    peint(a, 0); if (!boucle) { dernier = 0; boucle = requestAnimationFrame(tour); }
    return { play: (geste) => { if (a.act && a.pose === a.cle) a.act.play(geste, { fin: () => a.act.play('repos') }); else a.geste = geste; }, stop: () => { if (VIVANTS.get(el) === a) { VIVANTS.delete(el); oublie(a); } } };
  }
  function ombre(a, x, w) { const y = a.H - a.sol; for (let j = -2; j <= 2; j++) { const l = Math.round(w * Math.sqrt(1 - (j / 2.6) ** 2)); for (let i = -l; i <= l; i++) { const X = x + i, Y = y + j; if (X >= 0 && X < a.W && Y >= 0 && Y < a.H) a.px[Y * a.W + X] = 0x78140a08; } } }
  function peint(a, dt) {
    if (!a.act || a.pose !== a.cle) { if (a.vide) { a.vide = false; a.g.clearRect(0, 0, a.W, a.H); } return; }
    if (!RIG.calme || a.act.clip !== 'repos') a.act.update(dt); const f = a.act.frame; if (!f.w || f === a.vu) return; a.vu = f;
    a.px.fill(0); ombre(a, a.x, a.w); a.act.x = a.x; a.act.y = a.H - a.sol; a.act.dessine(a.px, a.W, a.H, { rim: [190, 215, 240], rimK: .3 }); a.g.putImageData(a.img, 0, 0);
  }
  function tour(t) {
    const dt = dernier ? Math.min(.1, (t - dernier) / 1000) : 0; dernier = t; let n = 0;
    VIVANTS.forEach((a, el) => { if (!el.isConnected || a.cv.parentNode !== el) { VIVANTS.delete(el); oublie(a); return; } n++; peint(a, dt); }); boucle = n ? requestAnimationFrame(tour) : 0;
  }
  root.Recrues = { img, vivant, ombre: ombreDe, prepare: (ids, taille, o) => { for (const id of ids) if (fiche(id)) url(id, taille, o); }, get taille() { return URLS.size; } };
})(window);

/* Banc d'essai d'une scène dans le navigateur, avec le vrai moteur. Tout se règle dans l'adresse :
   banc.html#scene=aventure&partie=classe&h=260&zone=1&etape=4&boss=1&duel=navet&auto=1&fige=1&calme=1
   partie : une de outils/parties.js ; h : hauteur en px ; zone, etape : où chasser (0 = Carrière) ; boss=1 : défie le boss de la zone ;
   duel : identifiant d'un rival ; auto : pare tout seul ; fige : n'avance que sur ordre (captures) ; calme : moins de mouvement. */
(function (root) {
  'use strict';
  const J = root.Jeu, C = J.combat, RIG = root.RIG, o = Object.fromEntries(new URLSearchParams(location.hash.slice(1))), el = document.getElementById('scene');
  const w = +(o.w || 0); if (w) el.style.width = w + 'px'; el.style.height = (o.h || 260) + 'px'; if (o.fige) RIG.SYNC = true;
  const graine = +(o.graine || 7); J.semer(graine); let g = graine * 7919; Math.random = () => { g = (g * 1664525 + 1013904223) >>> 0; return g / 4294967296; }; // captures reproductibles
  const s = o.partie === 'neuve' ? J.nouvelle(Date.now()) : J.relire(root.PARTIES[o.partie || 'classe'], Date.now()), vue = root.Vue.creer(el, { hauteur: +(o.h || 260), reduit: !!o.calme }); C.direct = true;
  s.chasse.ouverte = true; if (o.zone != null) { s.chasse.zoneMax = Math.max(s.chasse.zoneMax, +o.zone); C.aller(s, +o.zone, +(o.etape || 1), true); }
  if (o.boss) { const z = +(o.zone || 0); s.chasse.sommet[z] = 10; C.defier(s, z); if (o.pv) s._c.h.max = s._c.h.pv = s._c.h.max * +o.pv; } if (o.duel) C.defierRival(s, DATA.rivaux.find((r) => r.id === o.duel));
  let journal = []; vue.etat(s); const params = o.params ? JSON.parse(o.params) : {}; vue.scene(o.scene || 'aventure', params);
  function pas(dt) {
    J.avancer(s, dt); const c = s._c;
    if (o.auto && c && c.phase === 'combat' && c.boss) { if (c.boss.charge) for (const x of c.boss.charge.temps) if (x.note === null && !x.vu && c.horloge >= x.a - .05) { x.vu = 1; C.parer(s, 0); } if (c.boss.lames) for (const l of c.boss.lames) if (l.note === null && !l.vu && c.horloge >= l.a - .05) { l.vu = 1; C.parer(s, 0); } if (c.h.ferveur >= 100) C.technique(s); }
    const ev = J.evenements(s); journal.push(...ev.map((e) => Object.assign({ a: +(root.BANC.t).toFixed(2) }, e))); vue.evenements(ev); vue.image(dt);
  }
  const BANC = (root.BANC = { s, vue, J, t: 0, journal: () => journal,
    avance(sec) { for (let n = Math.round(sec * 60); n > 0; n--) { BANC.t += 1 / 60; pas(1 / 60); } },
    jusque(type, max = 60) { const n0 = journal.length; for (let n = max * 60; n > 0 && !journal.slice(n0).some((e) => e.type === type); n--) BANC.avance(1 / 60); return BANC.t; },
    /* une planche : l'image de la scène à chaque instant de la liste (secondes, croissant), zoom entier */
    planche(temps, z = 2, col = 4) {
      const { W, H, cv } = vue.st, n = temps.length, nc = Math.min(col, n), c = document.createElement('canvas'); c.width = nc * (W * z + 4); c.height = Math.ceil(n / nc) * (H * z + 4); const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#e8e0d0'; x.fillRect(0, 0, c.width, c.height);
      temps.forEach((t, i) => { BANC.avance(Math.max(0, t - BANC.t)); vue.courante.peindre(); x.drawImage(cv, 0, 0, W, H, (i % nc) * (W * z + 4) + 2, Math.floor(i / nc) * (H * z + 4) + 2, W * z, H * z); }); return c.toDataURL('image/png');
    } });
  if (!o.fige) { let l = performance.now(); const f = (t) => { const dt = Math.min(.1, (t - l) / 1000); l = t; BANC.t += dt; pas(dt); requestAnimationFrame(f); }; requestAnimationFrame(f); el.addEventListener('pointerdown', (e) => console.log('touché', vue.toucher(e.clientX, e.clientY))); }
})(window);

/* vue.js : la fenêtre sur le monde. Une seule toile, une scène à la fois. L'interface la crée, lui donne la partie,
   les événements, et l'avance à chaque image. */
(function (root) {
  'use strict';
  const RIG = root.RIG, { Stage, SCENES, Scene } = RIG;

  class Vide extends Scene { dessiner() { const { ctx, W, H } = this.st; ctx.fillStyle = '#12101f'; ctx.fillRect(0, 0, W, H); } }

  function creer(parent, o = {}) {
    const st = new Stage(parent); let sc = null, nom = '', cle = '', h = o.hauteur || parent.clientHeight || 260, acc = 0, cout = 0, saute = false, arret = false;
    if (o.reduit != null) RIG.calme = o.reduit; st.fit(h);
    const vue = {
      st, s: null, partage: {}, mesures: { image: 0 }, get nom() { return nom; }, get courante() { return sc; },
      /* change de scène. Même nom et mêmes paramètres : on garde celle qui joue. La hauteur vient avec : l'ancienne scène ne se repeint pas pour rien. */
      scene(n, params, px) { const k = n + JSON.stringify(params || {}); if (k === cle && sc) { vue.hauteur(px); return sc; } const fin = !!(SCENES[n] && SCENES[n].fin); if ((px && px !== h) || fin !== !!st.fin) { if (px) h = px; st.fin = fin; st.fit(h); } if (sc) sc.sortir(); RIG.focaliser(n); cle = k; nom = n; acc = 0; sc = new (SCENES[n] || Vide)(vue, params); sc.nom = n; sc.entrer(); return sc; },
      etat(s) { vue.s = s; },
      evenements(l) { if (sc) for (const e of l) sc.evenement(e); },
      /* hauteur visible en px CSS. Le canevas prend tout de suite sa taille finale, posé sur le bas du cadre. */
      hauteur(px) { if (px && px !== h) { h = px; vue.taille(); } },
      taille() { if (st.fit(h) && sc) sc.taille(); },
      pause(b) { arret = b; },
      image(dt) {
        if (arret || !sc) return; const t0 = performance.now(); acc = Math.min(acc + dt, .1); let n = 0; while (acc >= 1 / 60 && n++ < 4) { sc.tic(1 / 60); acc -= 1 / 60; }
        saute = !saute; if (n && !(cout > 14 && saute)) sc.peindre(); RIG.work(sc.pret); // appareil lent : une image sur deux
        const d = performance.now() - t0; cout += (d - cout) * .06; vue.mesures.image = cout;
      },
      toucher(cx, cy) { if (!sc) return null; const [x, y] = st.point(cx, cy); return x < 0 || y < 0 || x >= st.W || y >= st.H ? null : sc.toucher(x, y); },
      reduire(b) { RIG.calme = b; },
      /* peindre d'avance un lieu pas encore visité, à la hauteur px : une scène fantôme demande ses dessins, qui passent après tous les autres */
      prechauffer(n, params, px, large) {
        if (!SCENES[n] || !vue.s || n === nom || !RIG.arriere()) return false; const { W, H } = st.mesure(px, !!SCENES[n].fin, large), faux = { st: { W, H, ctx: st.ctx, lx: st.lx, lay: st.lay, img: null, px: new Uint32Array(W * H) }, s: vue.s, partage: Object.assign({}, vue.partage), mesures: {} };
        const ici = RIG.scene; RIG.scene = n; RIG.enFond = true; try { const x = new SCENES[n](faux, params); x.nom = n; x.entrer(); x.sortir(); } catch (e) { return false; } finally { RIG.enFond = false; RIG.scene = ici; } return true;
      },
    };
    return vue;
  }
  root.Vue = { creer };
})(window);

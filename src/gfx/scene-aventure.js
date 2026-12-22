/* scene-aventure.js : la chasse, les boss, les duels. (ébauche : sert à vérifier la base) */
(function (root) {
  'use strict';
  const RIG = root.RIG, { Scene, Acteur, SCENES } = RIG;
  SCENES.aventure = class extends Scene {
    entrer() { this.cle = ''; this.ennemis = []; this.heros = new Acteur('humain', 46, 0, RIG.tenueIlan(this.s)); this.taille(); }
    taille() { this.cle = ''; this.decor(); }
    get pret() { return !!this.monde; }
    decor() { const c = this.s._c || { zone: 0 }, z = root.Jeu.zone(c.zone), nom = z.theme || z.id, boss = c.mode === 'boss' ? 'boss' : 'calme', cle = [nom, boss, this.W, this.H].join(); if (cle === this.cle) return; this.cle = cle; RIG.monde(this.W, this.H, RIG.ZONES[nom] ? nom : 'bois', boss, (m) => { if (this.cle === cle) this.monde = m; }); }
    avancer(dt) {
      this.decor(); const c = this.s._c; if (!c) return; const m = c.phase === 'marche'; if (m) this.cam += dt * 60; this.heros.y = this.H - 20; const h = this.heros; if (m && h.clip !== 'course') h.play('course'); else if (!m && h.clip === 'course') h.play('repos'); h.update(dt);
      const l = c.e || []; if (this.ennemis.length !== l.length) this.ennemis = l.map((e, i) => new Acteur(RIG.CLIPS.ACTORS[e.k] ? e.k : 'loup', 122 + i * 26, this.H - 20)); for (const a of this.ennemis) a.update(dt);
    }
    evenement(e) { if (e.type === 'elan') { if (e.qui === 'heros') this.heros.coup('coup1', e.dans, { reach: 16 }); else if (this.ennemis[e.qui]) this.ennemis[e.qui].coup('attaque', e.dans, { reach: -14 }); } }
    dessiner() { const st = this.st; this.monde.fond(st, this.cam, this.t, this.dy); st.clear(); const o = { rim: this.monde.M.light, rimK: .45 }; for (const a of this.ennemis) a.dessine(st.px, st.W, st.H, o); this.heros.dessine(st.px, st.W, st.H, o); this.fx.draw && this.fx.draw(st.px, st.W, st.H); st.flush(this.dx, this.dy); this.monde.devant(st, this.cam, this.t, this.dy); }
  };
})(window);

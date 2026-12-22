/* provisoire */
UI.ecran('forge', { sections: () => [['enclume', 'Enclume'], ['atelier', 'Atelier']], scene: (s) => ({ nom: 'forge', params: {} }), rendre: (s) => `${UI.aide('forge')}<div class="k-plaque">${UI.caseObjet(s.objets[0])}${UI.btn('Forger', { act: 'forger', cls: 'k-btn--chaud k-btn--large' })}</div>`, quai: () => UI.btn('Forger', { act: 'forger', cls: 'k-btn--chaud k-btn--large' }), actions: { forger: () => UI.avis('Bonjour') } });
for (const l of ['mine', 'aventure', 'heros', 'cite']) UI.ecran(l, { scene: () => ({ nom: l, params: {} }), rendre: () => `<p>${l}</p>` });

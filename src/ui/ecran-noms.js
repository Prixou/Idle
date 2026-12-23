/* Interface, les noms des personnages : la feuille « nom » (un seul, depuis sa fiche) et la feuille « noms » (toute la liste, depuis les réglages).
   Tout se passe dans J.noms (src/engine/noms.js) : ici, on écrit, on cherche, on copie et on colle. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, N = J.noms, G = J.guilde, DG = D.guilde, doc = root.document, NB = '\u00a0', PAR_PAGE = 20;
  const haute = () => { const l = UI.etat.feuilles; return l.length ? l[l.length - 1].params : {}; }, rec = (id) => D.recrue[id], tete = (id, px) => (root.Recrues ? root.Recrues.img(id, px, { arme: false }) : '');
  const simple = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), champ = (sel) => { const l = UI.app.querySelectorAll('.j-feuille:not(.sort) ' + sel); return l[l.length - 1] || null; };

  // ================================================================== un seul personnage
  UI.feuille('nom', {
    titre: 'Son nom', cls: 'gu-feuille no-feuille', entrer(s, p) { p.nom = p.depart = rec(p.id).nom; },
    rendre(s, p) {
      const base = N.base(p.id); return `${UI.enTete('Son nom')}<div class="no-seul"><span class="no-tete" data-r="${UI.ton(rec(p.id).r)}">${tete(p.id, 112)}</span><label class="k-champ"><span>24 signes au plus</span><input type="text" maxlength="24" value="${UI.esc(p.depart)}" data-saisie="ecrire" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="Son nom"></label>
        <p class="no-apercu">${UI.txt(G.nomPropre(p.nom) || base)}</p><p class="no-mot">Il change partout dans le jeu, même quand les autres parlent de ${rec(p.id).f ? 'elle' : 'lui'}.</p></div>`;
    },
    pied(s, p) { const base = N.base(p.id), n = G.nomPropre(p.nom); return (rec(p.id).nom !== base ? UI.btn(UI.txt(base), { act: 'rendre-nom', sous: 'reprendre ce nom' }) : '') + UI.btn('Garder', { act: 'garder', cls: 'k-btn--chaud', off: !n || n === rec(p.id).nom }); },
    actions: {
      ecrire(d) { haute().nom = d.valeur; }, garder(d, el) { const p = haute(); if (UI.tente(N.changer(UI.s, p.id, p.nom), el, 'reussite')) { UI.sauver(); UI.fermer(); } },
      'rendre-nom'(d, el) { const p = haute(); if (UI.tente(N.changer(UI.s, p.id, ''), el, 'reussite')) { UI.sauver(); UI.fermer(); } },
    },
  });

  // ================================================================== toute la liste
  const GROUPE = {}; for (const g of D.groupes) GROUPE[g.id] = g.nom;
  const QUI = { guilde: (s) => (r) => G.est(s, r.id), changes: (s) => { const l = N.liste(s); return (r) => !!l[r.id]; }, tous: () => () => true };
  function choix(s, p) { // figée le temps d'écrire : une ligne ne file pas sous les doigts
    const cle = [p.qui, p.cherche, p.tour].join('|'); if (p.cle === cle) return p.l; p.cle = cle; const q = simple(p.cherche).trim(), va = QUI[p.qui](s);
    p.saisies = {}; p.l = D.recrues.filter((r) => va(r) && (!q || simple([r.nom, N.premier(r.id), r.titre, r.mythe, GROUPE[r.g]].join(' ')).includes(q))).sort((a, b) => b.r - a.r || a.n - b.n).map((r) => r.id); return p.l;
  }
  const refaire = (p) => { p.tour = (p.tour || 0) + 1; };
  UI.feuille('noms', {
    titre: 'Les noms', cls: 'gu-feuille no-feuille', entrer(s, p) { p.qui = p.qui || (G.nb(s) ? 'guilde' : 'tous'); p.cherche = ''; p.page = 0; p.saisies = {}; }, sortir() { UI.sauver(); },
    rendre(s, p) {
      const l = choix(s, p), pages = Math.max(1, Math.ceil(l.length / PAR_PAGE)), pg = (p.page = Math.max(0, Math.min(pages - 1, p.page))), nc = Object.keys(N.liste(s)).length, puce = (k, t) => `<button class="k-puce" data-act="qui" data-v="${k}" aria-pressed="${p.qui === k}">${t}</button>`;
      const ligne = (id) => { const r = rec(id), un = p.saisies[id], premier = N.base(id), change = r.nom !== premier; return `<li data-k="${id}"${change ? ' class="is-change"' : ''}><span class="no-tete" data-r="${UI.ton(r.r)}">${tete(id, 64)}</span><label class="k-champ"><span>${change ? `Avant : ${UI.txt(premier)}` : `${UI.txt(r.f ? DG.raretes[r.r].f : DG.raretes[r.r].nom)} · ${UI.txt(GROUPE[r.g])}`}</span><input type="text" maxlength="24" value="${UI.esc(un === undefined ? r.nom : un)}" placeholder="${UI.esc(premier)}" data-saisie="nom" data-id="${id}" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="Nom de ${UI.txt(premier)}"></label>${change ? `<button class="k-btn k-btn--nu" data-act="rendre" data-id="${id}" aria-label="Reprendre ${UI.txt(premier)}">${UI.ico('refondre', 24)}</button>` : '<i></i>'}</li>`; };
      return `${UI.enTete('Les noms')}<p class="no-mot">Écris par-dessus : c’est gardé tout de suite, et tout le jeu suit.</p>
        <div class="k-puces" role="group" aria-label="Qui montrer" data-k="qui">${puce('guilde', 'Ma guilde')}${puce('tous', 'Tout le monde')}${puce('changes', `Changés${nc ? `${NB}(${nc})` : ''}`)}</div>
        ${p.qui === 'tous' ? '<p class="no-mot" data-k="avis">Attention : on y voit aussi ceux que tu n’as pas encore rencontrés.</p>' : ''}
        <label class="k-champ" data-k="cherche"><input type="search" placeholder="Un nom, un groupe…" value="${UI.esc(p.cherche)}" data-saisie="cherche" autocomplete="off" spellcheck="false" aria-label="Chercher un personnage"></label>
        ${p.volet ? `<label class="k-champ no-liste" data-k="volet"><span>${p.volet === 'copie' ? 'Ta liste, une ligne par personnage' : 'Colle une liste ici'}</span><textarea rows="6" spellcheck="false" autocomplete="off" data-fige ${p.volet === 'copie' ? 'readonly' : 'data-saisie="liste"'} placeholder="zeus = Zeus le Grand" aria-label="Liste des noms">${UI.esc(p.volet === 'copie' ? p.texte : '')}</textarea></label>${p.volet === 'copie' ? `<p class="no-mot" data-k="copie">${p.copie === 'non' ? 'Le navigateur refuse. Le texte est sélectionné : copie-le avec Ctrl + C.' : 'Copiée. Garde-la dans une note, ou envoie-la.'}</p>` : `<div data-k="lue">${UI.btn(p.lus ? `Changer ${p.lus} nom${p.lus > 1 ? 's' : ''}` : 'Aucun nom reconnu', { act: 'prendre', cls: 'k-btn--large', off: !p.lus })}</div>`}` : ''}
        ${l.length ? `<ul class="no-lignes" data-k="l">${l.slice(pg * PAR_PAGE, (pg + 1) * PAR_PAGE).map(ligne).join('')}</ul>` : UI.vide('membre', p.qui === 'changes' && !p.cherche ? 'Aucun nom changé pour l’instant.' : 'Personne ne porte ce nom-là.')}
        ${pages > 1 ? `<div class="gu-pages" data-k="pages"><button class="k-btn k-btn--carre" data-act="page" data-pas="-1" aria-label="Page précédente"${pg ? '' : ' disabled'}>${UI.ico('gauche', 24)}</button><b>${pg + 1}${NB}/${NB}${pages}</b><button class="k-btn k-btn--carre" data-act="page" data-pas="1" aria-label="Page suivante"${pg < pages - 1 ? '' : ' disabled'}>${UI.ico('droite', 24)}</button></div>` : ''}`;
    },
    pied(s) { return UI.btn('Copier ma liste', { act: 'copier', off: !Object.keys(N.liste(s)).length }) + UI.btn('Coller une liste', { act: 'coller' }); },
    actions: {
      qui(d) { const p = haute(); p.qui = d.v; p.page = 0; refaire(p); }, cherche(d) { const p = haute(); p.cherche = d.valeur; p.page = 0; UI.rendre(); }, page(d) { const p = haute(), c = champ('.no-lignes'); p.page += +d.pas; p.saisies = {}; if (c) c.scrollIntoView({ block: 'start' }); },
      nom(d) { const p = haute(); p.saisies[d.id] = d.valeur; N.changer(UI.s, d.id, d.valeur); UI.rendre(); }, rendre(d, el) { const p = haute(); delete p.saisies[d.id]; if (UI.tente(N.changer(UI.s, d.id, ''), el, 'onglet')) UI.rendre(); },
      copier() {
        const p = haute(); p.volet = 'copie'; p.texte = N.ecrire(N.liste(UI.s)); p.copie = 'oui'; UI.rendre(); const fin = (ok) => { p.copie = ok ? 'oui' : 'non'; UI.son(ok ? 'reussite' : 'erreur'); UI.rendre(); };
        const repli = () => { const c = champ('.no-liste textarea'); let ok = false; if (c) { c.focus(); c.select(); try { ok = doc.execCommand('copy'); } catch (e) { /* refusé */ } } fin(ok); }, pp = root.navigator && root.navigator.clipboard; if (pp && pp.writeText) pp.writeText(p.texte).then(() => fin(true), repli); else setTimeout(repli, 60);
      },
      coller() { const p = haute(); p.volet = p.volet === 'colle' ? null : 'colle'; p.recu = ''; p.lus = 0; }, liste(d) { const p = haute(); p.recu = d.valeur; const l = N.lire(d.valeur); p.lus = Object.keys(l).filter((id) => l[id] !== rec(id).nom).length; UI.rendre(); },
      prendre(d, el) { const p = haute(), n = N.coller(UI.s, p.recu); if (!n) return; UI.son('reussite'); UI.sauver(); UI.avis(`<b>${n} nom${n > 1 ? 's' : ''}</b> changé${n > 1 ? 's' : ''}.`, 'renommer'); p.volet = null; p.qui = 'changes'; p.page = 0; refaire(p); },
    },
  });
})(window);

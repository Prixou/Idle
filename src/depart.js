/* Départ : le jeu commence quand tout est chargé. */
(function (root) {
  'use strict';
  const go = () => { root.UI.demarrer(root.document.getElementById('jeu')); if ('serviceWorker' in root.navigator && /^https?:$/.test(root.location.protocol) && root === root.top) root.navigator.serviceWorker.register('sw.js').catch(() => {}); };
  if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', go); else go();
})(window);

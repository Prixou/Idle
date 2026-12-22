/* Pixel art original, dessiné à partir de grilles 16x16 (aucune image externe). */
(function (root) {
  'use strict';
  const BASE = { k: '#14121f', w: '#ffffff', s: '#f0b890', h: '#3a2418', b: '#6b4226', r: '#c23b3b',
    g: '#5b5f72', y: '#ffd23c', d: '#2b2840', o: '#ff8a3c' };

  const G = {
    hero: ['................', '.....kkkkk......', '....khhhhhk.....', '...khhhhhhhk....', '...khsssssk.....',
      '...ksksskk......', '...ksssssk......', '....kkssk.......', '...krrrrrk......', '..ksrbbbrsk.....',
      '..ksrbbbrsk.....', '...kbbbbbk......', '...kdddddk......', '...kddkddk......', '...khhkhhk......', '...kkk.kkk......'],
    slime: ['................', '................', '................', '......kkkk......', '....kkccCCkk....',
      '...kcccccccCk...', '..kccwccccccCk..', '..kcwcccccccck..', '.kcccccccccccck.', '.kccckccccckcck.',
      '.kccckccccckcck.', 'kcccccckkkcccccck', 'kccccccccccccccck', 'kCccccccccccccCk', '.kCCCCCCCCCCCCk.', '..kkkkkkkkkkkk..'],
    wolf: ['................', '..k........k....', '..kk......kk....', '..kck....kck....', '..kcckkkkcck....',
      '.kcccccccccck...', '.kcyycccyycck...', '.kcckcccckcck...', '..kccwwwwcck....', '..kccwkkwcckkk..',
      '...kcwwwwckccck.', '..kccccccccccck.', '..kcckcckcccck..', '..kcck.kcckcck..', '..kwwk.kwwkwwk..', '..kkkk.kkkkkkk..'],
    bat: ['................', '....k......k....', '....kk....kk....', 'k...kckkkkck...k', 'kk..kcccccck..kk',
      'kckkcccccccckkck', 'kccccryccyrcccck', 'kccccccccccccccck', 'kCcccwkkkkwcccCk', 'kCCccccccccccCCk',
      '.kCkCccccccCkCk.', '.k.k.kccccck.k.k', '......kcCck.....', '......kk.kk.....', '................', '................'],
    golem: ['................', '.....kkkkkk.....', '....kccccccCk...', '....kcyccycCk...', '.kkkkccccccCkkk.',
      'kccckkkkkkkkcccCk', 'kcccccccyccccccCk', 'kccCkccyyyccckcCk', 'kccCkcccycccckcCk', 'kccCkccccccccKcCk',
      'kkkkkkccccCkkkkk', '....kccCkccCk...', '....kccCkccCk...', '...kcccCkcccCk..', '...kkkkkkkkkkk..', '................'],
    knight: ['......rr........', '.....rrr........', '....kkkkkk....k.', '...kccccccCk..kwk', '...kkkkkkkkk..kwk',
      '...kkrkkrkkk..kwk', '...kcckkccck..kwk', '....kccccck...kwk', '..kkkkkkkkkkk.kwk', '.kccCcccccCcckyyy',
      '.kcCkcccccckccsk.', '.kkk.kccCck..kk.', '.....kccCck.....', '....kcCk.kcCk...', '....kcCk.kcCk...', '....kkkk.kkkk...'],
    dragon: ['................', '..y..y..........', '..ky.ky....kk...', '..kkkkkk..kcCk..', '.kcccccck.kccCk.',
      'kcyyccccCkcccCCk', 'kcykcccccCcccCk.', 'kcccccccCkccCk..', '.kwkwkccCkcCk...', '..kkkkcccccck...',
      '.....kccyyycck..', '....kccyyyycck.k', '....kccyyyycckkc', '...kcckcccckcccC', '...kwwk.kkkwwkk.', '...kkkk...kkkk..'],
    arme: ['................', '.............kk.', '............kLk.', '...........kLck.', '..........kLck..',
      '.........kLck...', '........kLck....', '...k...kLck.....', '...kk.kLck......', '....kkLck.......',
      '.....kkk........', '....kbkkk.......', '...kbk..kk......', '..kbk....k......', '.kyk............', '.kk.............'],
    armure: ['................', '..kkk......kkk..', '.kLcck....kcccck', '.kLccckkkkcccck.', '.kLcccccccccccck',
      '.kkkLcccccccckkk', '...kLcccccccck..', '...kLccyycccck..', '...kLccyycccck..', '...kLcccccccck..',
      '...kLcccccccck..', '...kbbbbbbbbbk..', '...kLccckcccck..', '...kLcck.kccck..', '...kkkk...kkkk..', '................'],
    casque: ['................', '................', '.....kkkkkk.....', '....kLLcccck....', '...kLccccccck...',
      '..kLccccccccck..', '..kLccccccccck..', '..kbbbbbbbbbbk..', '..kLckkkkkkcck..', '..kLck.kk.kcck..',
      '..kLck.kk.kcck..', '..kkkk....kkkk..', '................', '................', '................', '................'],
    anneau: ['................', '................', '......kkkk......', '.....kwrrrk.....', '.....krrrrk.....',
      '....kkkrrkkk....', '...kLcckkcccck..', '..kLck....kcck..', '..kLk......kck..', '..kLk......kck..',
      '..kLck....kcck..', '...kLcckkcccck..', '....kccccccck...', '.....kkkkkkk....', '................', '................'],
    ore: ['................', '................', '................', '......kkkk......', '.....kggggk.....',
      '....kggcLggk....', '...kgggccgggk...', '..kggggggggcLk..', '..kgcLggggccgk..', '.kggccgggggggk..',
      '.kgggggcLgggggk.', '.kgggggccggcLgk.', 'kggcLgggggggccgk', 'kgggcggggggggggk', '.kkkkkkkkkkkkkk.', '................'],
  };

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const ch = [16, 8, 0].map((b) => Math.max(0, Math.min(255, Math.round(((n >> b) & 255) * f))));
    return '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('');
  }
  const cache = {};
  function sprite(name, color = '#8b93a6', light) {
    const key = name + color + (light || '');
    if (cache[key]) return cache[key];
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 16;
    const ctx = canvas.getContext('2d');
    const pal = Object.assign({}, BASE, { c: color, C: shade(color, 0.65), L: light || shade(color, 1.4), K: BASE.k });
    G[name].forEach((row, y) => {
      for (let x = 0; x < 16; x++) {
        const col = pal[row[x]];
        if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
      }
    });
    return (cache[key] = canvas.toDataURL());
  }
  root.ART = { sprite };
})(window);

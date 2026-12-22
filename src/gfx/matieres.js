/* matieres.js : toutes les matières communes. Une ligne = contour + rampe du plus sombre au plus clair.
   Les ombres glissent vers le violet/bleu, les lumières vers le jaune : c'est ce qui fait « peint ». */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { mat, METAL, SOFTMETAL } = RIG;

  /* --- Ilan --- */
  mat('skin', '#3a1722', ['#6b2f3a', '#a1534a', '#d2855d', '#f2b587', '#ffdcb0', '#fff1d6'], { amb: .34, dif: .56, wrap: .35 });
  mat('hair', '#1b0e17', ['#2b161f', '#48232a', '#6d3832', '#965638', '#c38249', '#ecb86f'], { amb: .16, dif: .66 });
  mat('scarf', '#2a0616', ['#4a0a1e', '#7d1428', '#b3202f', '#dd3a35', '#f7624a', '#ff9673'], { amb: .2, dif: .62 });
  mat('shirt', '#2a2238', ['#4d4560', '#7d7489', '#b3a7a6', '#ddd0bb', '#f7ecd2', '#fffbea'], { amb: .2, dif: .66 });
  mat('leather', '#1d0f14', ['#34191c', '#552a24', '#7c412c', '#a5623a', '#cc8b52', '#e9b878'], { amb: .2, dif: .58, spec: .12, pow: 10 });
  mat('pants', '#0f1022', ['#1b1e39', '#2a3157', '#3f4b77', '#5c6d98', '#879bbd'], { amb: .2, dif: .62 });
  mat('boots', '#0e0911', ['#1c131d', '#2f2029', '#483237', '#6b4c48', '#98735f'], { amb: .2, dif: .6, spec: .18, pow: 12 });
  mat('glove', '#1c0d12', ['#3a1a1c', '#5e2c25', '#8a472e', '#b56c3f', '#dc9a5e'], { amb: .22, dif: .6 });
  mat('eyewhite', '#1b0e17', ['#cfc4c8', '#ffffff'], {});
  mat('iris', '#120912', ['#163a4a', '#2b7590', '#6fd0d8'], {});
  mat('ink', '#120912', ['#120912', '#2a1420', '#4a2430'], {});
  mat('gold', '#3a1a10', ['#6e3a14', '#a8691c', '#e0a22e', '#ffd763', '#fff3b8'], { curve: SOFTMETAL });
  mat('cloth', '#141330', ['#1d1f45', '#2c3468', '#41549a', '#6a84c4', '#a4bce6'], { amb: .2, dif: .62 });
  mat('dark', '#07060d', ['#100e1a', '#1c1a2b', '#2c293f', '#433f59', '#66617c'], { amb: .2, dif: .6 });

  /* --- les six minerais : corps de l'objet, puis lueur éventuelle --- */
  mat('m0', '#2e0f14', ['#5a2420', '#8f3f28', '#c0602f', '#e88f4c', '#ffc78c', '#fff0d4'], { curve: METAL });
  mat('m1', '#12131f', ['#2b2f42', '#495067', '#717c92', '#a1acbe', '#d5dde7', '#ffffff'], { curve: METAL });
  mat('m2', '#1a1d3a', ['#3b4470', '#6878aa', '#9fb2d8', '#cfdef4', '#f2f9ff', '#ffffff'], { curve: METAL });
  mat('m3', '#06222e', ['#0d4350', '#17706e', '#2da58f', '#69d9b3', '#bdf9d6', '#ffffff'], { curve: METAL });
  mat('m4', '#0a0616', ['#1a1030', '#2e1c55', '#4b2f82', '#7a4fbd', '#bd8cf5', '#f3e0ff'], { curve: METAL });
  mat('m5', '#3a1a10', ['#84451a', '#c27a1f', '#f0b132', '#ffdc66', '#fff5bc', '#ffffff'], { curve: METAL });
  // les métaux du Puits : sélénite, vermeil, givre-noir, aurore
  mat('m6', '#231d40', ['#4a4274', '#7d76a8', '#b3aed6', '#ddd9f4', '#f8f3ff', '#ffffff'], { curve: METAL });
  mat('m7', '#360812', ['#681322', '#a02828', '#d44c36', '#f58452', '#ffc494', '#fff4e0'], { curve: METAL });
  mat('m8', '#02050c', ['#071120', '#0f2038', '#1b3a58', '#3a7090', '#94d6ea', '#f2feff'], { curve: METAL });
  mat('m9', '#141040', ['#2c2a7c', '#4860c4', '#4fb4d8', '#86f0c4', '#f4ffc4', '#ffffff'], { curve: METAL });
  mat('g0', '#7a2a14', ['#e8803a', '#ffb36a', '#ffe3b8', '#ffffff'], { emit: true });
  mat('g1', '#5a6478', ['#aab6c8', '#d8e2ee', '#ffffff', '#ffffff'], { emit: true });
  mat('g2', '#4a62a0', ['#8fb4f0', '#c4dcff', '#f0f8ff', '#ffffff'], { emit: true });
  mat('g3', '#0b5a58', ['#1fae98', '#58ebc4', '#bdffe9', '#ffffff'], { emit: true });
  mat('g4', '#3a1580', ['#7b34e0', '#b06bff', '#e0b4ff', '#ffffff'], { emit: true });
  mat('g5', '#a8541a', ['#f09a24', '#ffcb48', '#fff1a0', '#ffffff'], { emit: true });
  mat('g6', '#5a4aa8', ['#a894f0', '#d2c6ff', '#f4eeff', '#ffffff'], { emit: true });
  mat('g7', '#8a1410', ['#f0402c', '#ff8a52', '#ffd2a0', '#ffffff'], { emit: true });
  mat('g8', '#0c4a6a', ['#22a8d8', '#6fe4ff', '#ccf8ff', '#ffffff'], { emit: true });
  mat('g9', '#3a1a80', ['#e05ad0', '#7dffb8', '#e8ffd0', '#ffffff'], { emit: true });
  /* gemmes : facettes franches */
  mat('j0', '#4a1408', ['#7a2410', '#c4501c', '#f58a2c', '#ffc766', '#fff2c8'], { curve: SOFTMETAL });
  mat('j1', '#141626', ['#262c44', '#46527a', '#7f93b8', '#c2d2e6', '#ffffff'], { curve: SOFTMETAL });
  mat('j2', '#0a1446', ['#16287c', '#2c52c8', '#5c92f4', '#a8d4ff', '#ffffff'], { curve: SOFTMETAL });
  mat('j3', '#04302c', ['#0a5a4c', '#14937a', '#36d0a4', '#9cf8d0', '#ffffff'], { curve: SOFTMETAL });
  mat('j4', '#1c0640', ['#3c1080', '#6e24cc', '#a855f8', '#dca4ff', '#ffffff'], { curve: SOFTMETAL });
  mat('j5', '#0c3a52', ['#1c7a96', '#38bcd0', '#86ecec', '#d4fffa', '#ffffff'], { curve: SOFTMETAL });
  mat('j6', '#1e1848', ['#40388a', '#7a70d0', '#b8b0f8', '#e6e2ff', '#ffffff'], { curve: SOFTMETAL });
  mat('j7', '#4a0612', ['#8a1020', '#d02a30', '#ff6450', '#ffb498', '#ffffff'], { curve: SOFTMETAL });
  mat('j8', '#04101e', ['#0c2a44', '#16587c', '#36a4c8', '#9ceaf8', '#ffffff'], { curve: SOFTMETAL });
  mat('j9', '#1a0c4a', ['#5a2aa0', '#c04cc8', '#58c8d0', '#a4ffc4', '#ffffff'], { curve: SOFTMETAL });
  mat('hot', '#7a1420', ['#c22a1c', '#f2601f', '#ff9a30', '#ffd55c', '#fff4be', '#ffffff'], { emit: true });

  /* --- loups --- */
  mat('ash', '#0d0d1a', ['#1d1f33', '#32364e', '#4f556f', '#747c94', '#a2abbc', '#d6dde4'], { amb: .16, dif: .66 });
  mat('ashlight', '#20213a', ['#474b64', '#70768c', '#a2a8b6', '#d0d4da', '#f4f4f0'], { amb: .2, dif: .66 });
  mat('ashdark', '#0a0a15', ['#141524', '#222539', '#353a53', '#4f5670', '#7a8299'], { amb: .16, dif: .64 });
  mat('maw', '#23040e', ['#3a0816', '#6e1122', '#a82435', '#dd5a60'], { amb: .3, dif: .5 });
  mat('fang', '#3b3440', ['#8d8a8c', '#cfc8b8', '#f6f0dc', '#ffffff'], { amb: .5, dif: .5 });
  mat('claw', '#0a0910', ['#211e2a', '#45404e', '#7b7580', '#b9b3b4'], { amb: .3, dif: .6 });
  mat('nose', '#050409', ['#0b0a12', '#1f1e2c', '#484660', '#9296ac'], { amb: .2, dif: .6, spec: .4, pow: 8 });
  mat('eyeA', '#5a2a08', ['#c86a14', '#ffb52c', '#ffe884', '#ffffff'], { emit: true });
  mat('eyeR', '#4a0610', ['#a01020', '#ff3b30', '#ff9a6a', '#fff0d0'], { emit: true });
  mat('blind', '#3a3f52', ['#8f9db4', '#c6d3e0', '#f0f6fa'], { emit: true });
  mat('char', '#07050c', ['#120e1a', '#21192b', '#362b40', '#54475a', '#7b6c7b', '#ab9da3'], { amb: .15, dif: .66 });
  mat('charlight', '#1a1420', ['#3b3340', '#665a64', '#978b8d', '#c5bbb4', '#ece5d8'], { amb: .2, dif: .66 });
  mat('chardark', '#040308', ['#0c0912', '#171220', '#261e30', '#3a3044', '#594c5e'], { amb: .15, dif: .62 });
  mat('scar', '#3a101c', ['#6a2a36', '#a5525a', '#dd928a', '#f8c8b8'], { amb: .4, dif: .5 });
  mat('rust', '#1c0c10', ['#3c1d1c', '#65332a', '#935238', '#bd7c52', '#e0ae82'], { curve: SOFTMETAL });

  /* --- décors --- */
  mat('wood', '#170b12', ['#2a151b', '#442426', '#653a30', '#8a553b', '#b27b50', '#d6a873'], { amb: .16, dif: .62 });
  mat('stone', '#12101f', ['#221f35', '#36334d', '#504e69', '#726f88', '#9a97aa', '#c8c5cd'], { amb: .16, dif: .66 });
  mat('brick', '#170a14', ['#2c1522', '#4a2430', '#6d3a3c', '#945648', '#bd8160', '#e2b388'], { amb: .16, dif: .64 });
  mat('iron', '#0c0b16', ['#191828', '#2b2b40', '#444660', '#686d86', '#99a0b4', '#d3d8e0'], { curve: SOFTMETAL });
  mat('coal', '#050408', ['#0b0910', '#17141f', '#292536', '#454055'], { amb: .15, dif: .6, spec: .3, pow: 10 });
  mat('water', '#0b1730', ['#12294c', '#1d4470', '#35719c', '#6cadc8', '#c2eef0'], { amb: .3, dif: .5 });

  RIG.METALS = Array.from({ length: 10 }, (_, i) => 'm' + i); // corps d'un objet, du cuivre à l'aurore
  RIG.GLOWS = RIG.METALS.map((_, i) => 'g' + i);              // sa lueur
  RIG.GEMMES = RIG.METALS.map((_, i) => 'j' + i);             // sa pierre
});

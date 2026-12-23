/* Son : effets et musiques entièrement synthétisés, aucun fichier audio.
   Le calcul des échantillons est pur (testable avec Node) ; WebAudio ne sert qu'à les jouer. */
(function (root) {
  'use strict';
  const SR = 32000;
  const TAU = Math.PI * 2;

  // ---------------------------------------------------------------- outils de synthèse
  function rng(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const noise = (seed) => { const r = rng(seed); return () => r() * 2 - 1; };
  const lowpass = (fc) => { let y = 0; return (x, f = fc) => (y += (1 - Math.exp(-TAU * f / SR)) * (x - y)); };
  const highpass = (fc) => { const l = lowpass(fc); return (x) => x - l(x); };
  const bandpass = (lo, hi) => { const h = highpass(lo), l = lowpass(hi); return (x) => l(h(x)); };
  const decay = (t, d) => (t < 0 ? 0 : Math.exp(-t / d));
  const attack = (t, a) => (t <= 0 ? 0 : t < a ? t / a : 1);
  const sin = (f, t) => Math.sin(TAU * f * t);
  // Glissando : phase intégrée d'une fréquence qui passe de f0 à f1 avec la constante de temps k.
  const glide = (f0, f1, k) => (t) => Math.sin(TAU * (f1 * t + (f0 - f1) * k * (1 - Math.exp(-t / k))));
  // Partiels inharmoniques d'une masse métallique : [rapport, amplitude, durée].
  const metal = (f, partials) => (t) => {
    let s = 0;
    for (const [r, a, d] of partials) s += Math.sin(TAU * f * r * t) * a * Math.exp(-t / d);
    return s;
  };
  const ANVIL = [[1, 0.5, 0.16], [1.48, 0.42, 0.13], [2.09, 0.4, 0.1], [2.56, 0.28, 0.08], [3.39, 0.24, 0.06], [4.61, 0.16, 0.04], [6.2, 0.1, 0.025]];
  const BELL = [[1, 0.6, 0.55], [2, 0.32, 0.4], [2.76, 0.22, 0.28], [4.07, 0.13, 0.18], [5.4, 0.08, 0.1]];
  const note = (name) => {
    const m = /^([a-g])(#?)(\d)$/.exec(name);
    const semi = { c: -9, d: -7, e: -5, f: -4, g: -2, a: 0, b: 2 }[m[1]] + (m[2] ? 1 : 0) + (Number(m[3]) - 4) * 12;
    return 440 * Math.pow(2, semi / 12);
  };
  // Suite de notes de cloche, pour les jingles.
  const chimes = (list, step, partials = BELL) => {
    const voices = list.map((n, i) => ({ at: i * step, v: metal(note(n), partials) }));
    return (t) => voices.reduce((s, v) => (t >= v.at ? s + v.v(t - v.at) : s), 0);
  };
  const chord = (names, d, a = 0.02) => {
    const fs = names.map(note);
    return (t) => attack(t, a) * decay(t, d) * fs.reduce((s, f) => s + sin(f, t) + 0.35 * sin(f * 2.003, t) + 0.18 * sin(f * 3.01, t), 0) / fs.length;
  };

  /* Chaque effet : [durée, volume crête, fabrique]. La fabrique renvoie une fonction du temps. */
  const SFX = {
    clic: [0.05, 0.25, () => (t) => sin(1250, t) * decay(t, 0.01) + 0.4 * sin(2500, t) * decay(t, 0.005)],
    onglet: [0.09, 0.22, () => { const g = glide(520, 780, 0.02); return (t) => g(t) * decay(t, 0.025); }],
    erreur: [0.22, 0.3, () => { const l = lowpass(900); return (t) => l(Math.sign(sin(t < 0.1 ? 150 : 118, t)) * (t % 0.1 < 0.075 ? 1 : 0)); }],

    frappe: [0.5, 0.75, () => {
      const n = noise(11), h = highpass(1800), m = metal(870, ANVIL), g = glide(190, 78, 0.03);
      return (t) => h(n()) * decay(t, 0.006) * 0.9 + m(t) + g(t) * decay(t, 0.05) * 0.8;
    }],
    parfait: [1.1, 0.85, () => {
      const n = noise(12), h = highpass(2200), m = metal(985, ANVIL), g = glide(210, 82, 0.03), c = chimes(['e6', 'b6'], 0.045);
      return (t) => h(n()) * decay(t, 0.006) + m(t) * 1.1 + g(t) * decay(t, 0.06) * 0.9 + c(t) * 0.42;
    }],
    rate: [0.28, 0.55, () => {
      const n = noise(13), l = lowpass(650), g = glide(150, 62, 0.04);
      return (t) => l(n()) * decay(t, 0.03) * 1.6 + g(t) * decay(t, 0.06) + 0.15 * sin(410, t) * decay(t, 0.02);
    }],
    soufflet: [0.62, 0.5, () => {
      const n = noise(14), l = lowpass(900), h = highpass(180);
      return (t) => h(l(n(), 350 + 1500 * Math.sin(Math.min(1, t / 0.55) * Math.PI))) * Math.pow(Math.sin(Math.min(1, t / 0.6) * Math.PI), 1.4);
    }],
    trempe: [1.5, 0.6, () => {
      const n = noise(15), r = rng(16), h = highpass(2100); let crackle = 0;
      return (t) => {
        if (r() < 0.004) crackle = r();
        crackle *= 0.996;
        return h(n()) * attack(t, 0.015) * decay(t, 0.42) * (0.55 + 0.9 * crackle) + sin(90, t) * decay(t, 0.05) * 0.5;
      };
    }],

    piece: [0.35, 0.4, () => (t) => (t < 0.06 ? Math.sign(sin(988, t)) * 0.5 : Math.sign(sin(1319, t)) * 0.5 * decay(t - 0.06, 0.09)) + 0.2 * sin(2637, t) * decay(t, 0.12)],
    vente: [0.7, 0.45, () => {
      const at = [0, 0.055, 0.1, 0.16, 0.2, 0.27], f = [1319, 1568, 1319, 1760, 1568, 2093];
      return (t) => at.reduce((s, a, i) => (t < a ? s : s + (Math.sign(sin(f[i], t)) * 0.28 + sin(f[i] * 2.01, t) * 0.3) * decay(t - a, 0.06)), 0);
    }],
    equiper: [0.32, 0.45, () => {
      const n = noise(21), b = bandpass(500, 2600), m = metal(1650, ANVIL);
      return (t) => b(n()) * (decay(t, 0.03) + 0.7 * decay(t - 0.09, 0.025)) + (t > 0.09 ? m(t - 0.09) * 0.35 : 0);
    }],
    fonte: [0.9, 0.45, () => {
      const n = noise(22), l = lowpass(1200), g = glide(420, 90, 0.25);
      return (t) => l(n(), 1500 - 1200 * Math.min(1, t / 0.8)) * attack(t, 0.04) * decay(t, 0.28) + g(t) * 0.35 * decay(t, 0.25);
    }],

    coup: [0.22, 0.5, () => {
      const n = noise(31), b = bandpass(300, 3200), g = glide(230, 70, 0.025);
      return (t) => b(n()) * decay(t, 0.018) * 1.3 + g(t) * decay(t, 0.045);
    }],
    critique: [0.42, 0.7, () => {
      const n = noise(32), b = bandpass(500, 5200), g = glide(320, 60, 0.035), m = metal(1480, ANVIL);
      return (t) => b(n()) * decay(t, 0.03) * 1.5 + g(t) * decay(t, 0.08) * 1.1 + m(t) * 0.4;
    }],
    touche: [0.26, 0.5, () => {
      const l = lowpass(700), g = glide(170, 64, 0.05), n = noise(33);
      return (t) => l(n()) * decay(t, 0.03) * 1.4 + g(t) * decay(t, 0.07);
    }],
    mort: [0.55, 0.45, () => {
      const n = noise(34), l = lowpass(2000), g = glide(400, 50, 0.12);
      return (t) => l(n(), 2600 * decay(t, 0.16) + 120) * decay(t, 0.16) * 1.5 + g(t) * decay(t, 0.12) * 0.5;
    }],
    parade: [0.9, 0.8, () => {
      const n = noise(35), h = highpass(3500), m = metal(1760, [[1, 0.7, 0.32], [1.5, 0.5, 0.26], [2.02, 0.35, 0.2], [2.98, 0.25, 0.12], [4.1, 0.14, 0.06]]);
      return (t) => h(n()) * decay(t, 0.008) + m(t);
    }],
    brise: [1.0, 0.8, () => {
      const n = noise(36), h = highpass(1500), r = rng(37);
      const shards = Array.from({ length: 14 }, () => [r() * 0.35, 1400 + r() * 3800, 0.03 + r() * 0.09]);
      const g = glide(260, 40, 0.06);
      return (t) => h(n()) * decay(t, 0.05) + g(t) * decay(t, 0.12) * 1.1 + shards.reduce((s, [a, f, d]) => (t < a ? s : s + sin(f, t) * 0.2 * decay(t - a, d)), 0);
    }],
    competence: [0.6, 0.6, () => {
      const n = noise(38), l = lowpass(800), g = glide(180, 900, 0.18);
      return (t) => l(n(), 400 + 5200 * Math.min(1, t / 0.3)) * attack(t, 0.12) * decay(t - 0.15, 0.12) * (t < 0.15 ? 1 : 1) + g(t) * 0.35 * attack(t, 0.05) * decay(t, 0.2);
    }],
    soin: [0.8, 0.4, () => { const c = chimes(['g5', 'b5', 'd6', 'g6'], 0.07); return (t) => c(t) * 0.7; }],
    rugissement: [1.6, 0.85, () => {
      const n = noise(39), l = lowpass(500), l2 = lowpass(420);
      return (t) => {
        const f = 62 + 26 * Math.sin(Math.min(1, t / 1.3) * Math.PI) + 5 * sin(23, t);
        const saw = ((t * f) % 1) * 2 - 1;
        const e = attack(t, 0.12) * (t < 0.9 ? 1 : decay(t - 0.9, 0.22));
        return (l(saw, 700) * 1.1 + l2(n()) * 1.5) * e * (0.7 + 0.3 * sin(31, t));
      };
    }],

    pioche: [0.2, 0.5, () => {
      const n = noise(41), b = bandpass(900, 4200), m = metal(2100, ANVIL);
      return (t) => b(n()) * decay(t, 0.012) * 1.4 + m(t) * 0.35 * decay(t, 0.05) + sin(140, t) * decay(t, 0.02) * 0.5;
    }],
    filon: [0.7, 0.6, () => {
      const n = noise(42), l = lowpass(1500), c = chimes(['a5', 'c#6', 'e6', 'a6'], 0.05);
      return (t) => l(n()) * decay(t, 0.09) * 1.4 + c(t) * 0.4;
    }],
    etoile: [1.2, 0.45, () => {
      const g = glide(2600, 900, 0.35), r = rng(43);
      const tw = Array.from({ length: 10 }, () => [r() * 0.8, 1800 + r() * 2400]);
      return (t) => g(t) * 0.25 * attack(t, 0.05) * decay(t, 0.4) + tw.reduce((s, [a, f]) => (t < a ? s : s + sin(f, t) * 0.16 * decay(t - a, 0.07)), 0);
    }],
    clochette: [0.9, 0.35, () => { const c = chimes(['e6', 'g6'], 0.11); return (t) => c(t) * 0.7; }],

    systeme: [0.7, 0.35, () => {
      const a = glide(660, 990, 0.03), b = glide(990, 1320, 0.03);
      return (t) => a(t) * decay(t, 0.09) * 0.6 + (t > 0.1 ? b(t - 0.1) * decay(t - 0.1, 0.16) * 0.6 : 0) + (t > 0.1 ? sin(2640, t) * 0.12 * decay(t - 0.1, 0.2) : 0);
    }],
    niveau: [1.1, 0.5, () => { const c = chimes(['d5', 'f#5', 'a5', 'd6'], 0.085); return (t) => c(t) * 0.8; }],
    quete: [1.3, 0.5, () => { const c = chimes(['a4', 'd5', 'e5', 'a5', 'd6'], 0.1); const h = chord(['d4', 'a4', 'd5'], 0.5, 0.05); return (t) => c(t) * 0.7 + (t > 0.4 ? h(t - 0.4) * 0.6 : 0); }],
    reussite: [0.7, 0.5, () => { const m = metal(1050, ANVIL), c = chimes(['b5', 'e6'], 0.08); return (t) => m(t) * 0.6 + c(t) * 0.55; }],
    echec: [0.7, 0.45, () => { const a = glide(330, 210, 0.12), l = lowpass(1400), n = noise(51); return (t) => l(Math.sign(a(t))) * 0.5 * decay(t, 0.2) + l(n()) * 0.3 * decay(t, 0.05); }],
    defaite: [1.4, 0.5, () => { const c = chimes(['d5', 'c5', 'a#4', 'a4'], 0.17, [[1, 0.7, 0.35], [2, 0.3, 0.2], [3, 0.12, 0.1]]); const g = glide(120, 48, 0.3); return (t) => c(t) * 0.7 + g(t) * 0.5 * decay(t, 0.4); }],
    victoire: [2.2, 0.65, () => {
      const c = chimes(['d5', 'd5', 'd5', 'f#5', 'a5', 'd6'], 0.12), h = chord(['d4', 'f#4', 'a4', 'd5'], 0.8, 0.04), g = glide(110, 73, 0.2);
      return (t) => c(t) * 0.55 + (t > 0.6 ? h(t - 0.6) * 0.8 + g(t - 0.6) * decay(t - 0.6, 0.3) * 0.5 : 0);
    }],

    // Révélation d'un objet : la fanfare grandit avec la rareté.
    q0: [0.5, 0.35, () => { const c = chimes(['a4', 'd5'], 0.08); return (t) => c(t) * 0.6; }],
    q1: [0.8, 0.45, () => { const c = chimes(['d5', 'a5'], 0.09); return (t) => c(t) * 0.75; }],
    q2: [1.4, 0.55, () => { const c = chimes(['d5', 'f5', 'a5', 'd6'], 0.09), h = chord(['d4', 'a4', 'f5'], 0.5, 0.05); return (t) => c(t) * 0.7 + (t > 0.3 ? h(t - 0.3) * 0.5 : 0); }],
    q3: [2.0, 0.65, () => {
      const c = chimes(['a4', 'd5', 'e5', 'a5', 'd6', 'e6'], 0.08), h = chord(['d4', 'a4', 'e5', 'a5'], 0.8, 0.05), g = glide(150, 73, 0.12);
      return (t) => c(t) * 0.6 + (t > 0.42 ? h(t - 0.42) * 0.8 + g(t - 0.42) * decay(t - 0.42, 0.25) * 0.6 : 0);
    }],
    q4: [3.4, 0.8, () => {
      const n = noise(61), l = lowpass(500), up = chimes(['d5', 'e5', 'f#5', 'a5', 'b5', 'd6', 'e6', 'f#6'], 0.07);
      const h = chord(['d3', 'a3', 'd4', 'f#4', 'a4', 'd5'], 1.5, 0.03), top = chimes(['a6', 'f#6', 'd6', 'a6'], 0.22), g = glide(170, 55, 0.12);
      return (t) => l(n(), 200 + 5200 * Math.min(1, t / 0.62)) * Math.min(1, t / 0.62) * (t < 0.62 ? 0.6 : 0.6 * decay(t - 0.62, 0.3)) + up(t) * 0.35 +
        (t > 0.62 ? h(t - 0.62) * 1.1 + g(t - 0.62) * decay(t - 0.62, 0.35) * 0.9 : 0) + (t > 1.0 ? top(t - 1.0) * 0.28 : 0);
    }],
    q5: [4.6, 0.9, () => {
      const n = noise(62), l = lowpass(500), up = chimes(['d4', 'f4', 'a4', 'd5', 'f5', 'a5', 'd6', 'f6', 'a6', 'd7'], 0.075);
      const h1 = chord(['a#2', 'f3', 'a#3', 'd4', 'f4'], 1.0, 0.03), h2 = chord(['d3', 'a3', 'd4', 'f#4', 'a4', 'd5', 'f#5'], 1.8, 0.03);
      const top = chimes(['d7', 'a6', 'f#6', 'd6', 'a6', 'd7'], 0.17), g = glide(190, 46, 0.14), g2 = glide(150, 55, 0.14);
      return (t) => l(n(), 200 + 6000 * Math.min(1, t / 0.8)) * Math.min(1, t / 0.8) * (t < 0.8 ? 0.7 : 0.7 * decay(t - 0.8, 0.35)) + up(t) * 0.3 +
        (t > 0.8 ? h1(t - 0.8) * 1.1 * (t < 1.7 ? 1 : decay(t - 1.7, 0.12)) + g(t - 0.8) * decay(t - 0.8, 0.4) : 0) +
        (t > 1.7 ? h2(t - 1.7) * 1.2 + g2(t - 1.7) * decay(t - 1.7, 0.4) * 0.9 : 0) + (t > 2.0 ? top(t - 2.0) * 0.28 : 0);
    }],
    divin: [5.4, 0.92, () => { // un Divin sort du feu : un chœur qui monte, un coup de tonnerre, puis tout le ciel d'un coup
      const n = noise(64), l = lowpass(400), up = chimes(['d3', 'a3', 'd4', 'f#4', 'a4', 'd5', 'e5', 'f#5', 'a5', 'd6', 'f#6', 'a6'], 0.09), n2 = noise(65), l2 = lowpass(180);
      const h1 = chord(['g2', 'd3', 'g3', 'b3', 'd4', 'g4'], 1.0, 0.05), h2 = chord(['a2', 'e3', 'a3', 'c#4', 'e4', 'a4'], 1.0, 0.05), h3 = chord(['d2', 'd3', 'a3', 'd4', 'f#4', 'a4', 'd5', 'f#5', 'a5'], 2.2, 0.04), top = chimes(['a6', 'd7', 'f#6', 'a6', 'd7', 'a6'], 0.2), g = glide(210, 36, 0.16);
      return (t) => l(n(), 180 + 6400 * Math.min(1, t / 1.1)) * Math.min(1, t / 1.1) * (t < 1.1 ? 0.6 : 0.6 * decay(t - 1.1, 0.35)) + up(t) * 0.32 + (t > 1.1 ? h1(t - 1.1) * 0.9 * (t < 1.75 ? 1 : decay(t - 1.75, 0.12)) : 0) + (t > 1.75 ? h2(t - 1.75) * 0.95 * (t < 2.4 ? 1 : decay(t - 2.4, 0.12)) : 0)
        + (t > 2.4 ? h3(t - 2.4) * 1.25 + g(t - 2.4) * decay(t - 2.4, 0.5) + l2(n2(), 160) * decay(t - 2.4, 0.9) * 0.8 : 0) + (t > 2.8 ? top(t - 2.8) * 0.26 : 0);
    }],
    renaissance: [5.0, 0.85, () => {
      const n = noise(63), l = lowpass(300), up = chimes(['d3', 'a3', 'd4', 'e4', 'a4', 'd5', 'e5', 'a5', 'd6', 'e6', 'a6', 'd7'], 0.2);
      const h = chord(['d3', 'a3', 'e4', 'a4', 'd5', 'f#5'], 2.0, 0.4), g = glide(40, 160, 1.4);
      return (t) => l(n(), 150 + 4200 * Math.pow(Math.min(1, t / 2.4), 2)) * Math.min(1, t / 2.4) * (t < 2.4 ? 0.8 : 0.8 * decay(t - 2.4, 0.4)) + up(t) * 0.35 +
        g(t) * 0.3 * attack(t, 0.5) * (t < 2.4 ? 1 : decay(t - 2.4, 0.2)) + (t > 2.4 ? h(t - 2.4) * 1.2 : 0);
    }],
  };

  function normalise(buf, peak) {
    let m = 0;
    for (let i = 0; i < buf.length; i++) m = Math.max(m, Math.abs(buf[i]));
    const k = m > 0 ? peak / m : 0, fade = Math.min(buf.length, Math.round(0.012 * SR));
    for (let i = 0; i < buf.length; i++) buf[i] *= k * Math.min(1, (buf.length - i) / fade);
    return buf;
  }
  function samples(name) {
    const [dur, peak, make] = SFX[name], n = Math.ceil(dur * SR), out = new Float32Array(n), f = make();
    for (let i = 0; i < n; i++) out[i] = f(i / SR);
    return normalise(out, peak);
  }

  // ---------------------------------------------------------------- instruments (une note, transposée à la lecture)
  function pluck(freq, dur, bright, damp, seed) {
    const n = Math.ceil(dur * SR), out = new Float32Array(n), N = Math.round(SR / freq + 0.5), ring = new Float32Array(N), r = noise(seed), l = lowpass(bright);
    for (let i = 0; i < N; i++) ring[i] = l(r());
    let mean = 0; for (const v of ring) mean += v / N;
    for (let i = 0; i < N; i++) ring[i] -= mean;
    for (let i = 0, p = 0; i < n; i++) {
      const q = (p + 1) % N;
      out[i] = ring[p];
      ring[p] = (ring[p] * 0.5 + ring[q] * 0.5) * damp;
      p = q;
    }
    return out;
  }
  const tone = (dur, f) => { const n = Math.ceil(dur * SR), out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = f(i / SR); return out; };
  const INSTR = {
    luth: { base: 'a3', make: () => pluck(note('a3'), 2.2, 4200, 0.9955, 101), peak: 0.8 },
    harpe: { base: 'a4', make: () => pluck(note('a4'), 2.0, 7500, 0.9972, 102), peak: 0.7 },
    basse: { base: 'a2', make: () => { const p = pluck(note('a2'), 2.2, 1100, 0.997, 103), f = note('a2'); for (let i = 0; i < p.length; i++) p[i] = p[i] * 1.6 + 0.5 * sin(f, i / SR) * decay(i / SR, 0.5); return p; }, peak: 0.9 },
    flute: { base: 'a4', make: () => {
      const f = note('a4'), n = noise(104), b = bandpass(f * 0.8, f * 3);
      let ph = 0;
      return tone(3.0, (t) => {
        ph += TAU * f * (1 + 0.0045 * Math.sin(TAU * 5.1 * t) * Math.min(1, t / 0.5)) / SR;
        return attack(t, 0.055) * (Math.sin(ph) + 0.28 * Math.sin(2 * ph) + 0.1 * Math.sin(3 * ph) + b(n()) * 0.16 * (1 + 2 * decay(t, 0.04)));
      });
    }, peak: 0.6 },
    cor: { base: 'a3', make: () => {
      const f = note('a3'), l = lowpass(900), l2 = lowpass(1400);
      return tone(3.2, (t) => {
        const v = 1 + 0.003 * Math.sin(TAU * 4.6 * t) * Math.min(1, t / 0.6);
        const saw = ((t * f * v) % 1) * 2 - 1, saw2 = ((t * f * 1.004) % 1) * 2 - 1;
        return attack(t, 0.08) * l2(l(saw + saw2 * 0.7, 500 + 1300 * Math.min(1, t / 0.25)));
      });
    }, peak: 0.6 },
    nappe: { base: 'a3', make: () => {
      const f = note('a3'), l = lowpass(850);
      return tone(5.5, (t) => {
        let s = 0;
        for (const d of [0.995, 1, 1.0055]) s += ((t * f * d) % 1) * 2 - 1;
        return attack(t, 0.7) * l(s) * (0.85 + 0.15 * sin(0.7, t));
      });
    }, peak: 0.5 },
    cloche: { base: 'a5', make: () => { const m = metal(note('a5'), BELL); return tone(1.8, (t) => m(t)); }, peak: 0.6 },
    tambour: { make: () => { const g = glide(150, 52, 0.045), n = noise(105), l = lowpass(900); return tone(0.4, (t) => g(t) * decay(t, 0.11) + l(n()) * decay(t, 0.012) * 0.7); }, peak: 0.9 },
    caisse: { make: () => { const n = noise(106), b = bandpass(700, 5200); return tone(0.25, (t) => b(n()) * decay(t, 0.055) + 0.5 * sin(190, t) * decay(t, 0.04)); }, peak: 0.6 },
    grelot: { make: () => { const n = noise(107), h = highpass(5200); return tone(0.12, (t) => h(n()) * decay(t, 0.022)); }, peak: 0.4 },
    enclume: { make: () => { const m = metal(1320, ANVIL); return tone(0.4, (t) => m(t)); }, peak: 0.4 },
    timbale: { make: () => { const g = glide(112, 73, 0.05), n = noise(108), l = lowpass(500); return tone(0.9, (t) => g(t) * decay(t, 0.28) + l(n()) * decay(t, 0.03)); }, peak: 0.95 },
  };

  /* Partitions. Un jeton = un pas ; « - » prolonge la note, « . » est un silence, « | » sépare les mesures.
     Accords : Dm, C, G… Percussions : X fort, x doux. */
  const CHORDS = { Dm: ['d', 'f', 'a'], Dm9: ['d', 'a', 'e'], C: ['c', 'e', 'g'], G: ['g', 'b', 'd'], Am: ['a', 'c', 'e'], F: ['f', 'a', 'c'], Em: ['e', 'g', 'b'], D: ['d', 'f#', 'a'],
    Bb: ['a#', 'd', 'f'], A: ['a', 'c#', 'e'], Gm: ['g', 'a#', 'd'], Eb: ['d#', 'g', 'a#'], Csd: ['c#', 'e', 'g'] };
  const rep = (s, n) => Array(n).fill(s).join(' | ');
  const TRACKS = {
    forge: { bpm: 88, steps: 8, parts: [
      ['nappe', 0.16, 3, 'Dm - - - - - - - | Dm - - - - - - - | C - - - - - - - | C - - - - - - - | G - - - - - - - | G - - - - - - - | Am - - - - - - - | Am - - - - - - - | F - - - - - - - | C - - - - - - - | Dm - - - - - - - | Dm - - - - - - - | G - - - - - - - | F - - - - - - - | Am - - - - - - - | Dm - - - - - - -'],
      ['luth', 0.34, 0, 'd3 a3 d4 f4 a4 f4 d4 a3 | d3 a3 d4 e4 f4 e4 d4 a3 | c3 g3 c4 e4 g4 e4 c4 g3 | c3 g3 c4 d4 e4 d4 c4 g3 | g3 d4 g4 b4 d5 b4 g4 d4 | g3 d4 g4 a4 b4 a4 g4 d4 | a3 e4 a4 c5 e5 c5 a4 e4 | a3 e4 a4 b4 c5 b4 a4 e4 | f3 c4 f4 a4 c5 a4 f4 c4 | c3 g3 c4 e4 g4 e4 c4 g3 | d3 a3 d4 f4 a4 f4 d4 a3 | d3 a3 d4 e4 f4 e4 d4 a3 | g3 d4 g4 b4 d5 b4 g4 d4 | f3 c4 f4 a4 c5 a4 f4 c4 | a3 e4 a4 c5 e5 c5 a4 e4 | d3 a3 d4 f4 a4 - - -'],
      ['basse', 0.42, 0, 'd2 - - - a2 - - - | d2 - - - a2 - d2 - | c2 - - - g2 - - - | c2 - - - g2 - c2 - | g2 - - - d2 - - - | g2 - - - b2 - g2 - | a2 - - - e2 - - - | a2 - - - e2 - a2 - | f2 - - - c2 - - - | c2 - - - g2 - - - | d2 - - - a2 - - - | d2 - - - a2 - d2 - | g2 - - - d2 - - - | f2 - - - c2 - - - | a2 - - - e2 - - - | d2 - - - - - - -'],
      ['flute', 0.2, 0, '. . . . . . . . | . . . . a4 - c5 d5 | e5 - - d5 c5 - d5 - | g4 - - - . . . . | b4 - - c5 d5 - b4 - | g4 - a4 - b4 - - - | c5 - - b4 a4 - g4 - | a4 - - - - - . . | a4 - c5 - f5 - e5 d5 | e5 - - - c5 - - - | d5 - e5 f5 e5 - d5 - | a4 - - - - - . . | b4 - d5 - g5 - f5 e5 | f5 - - - e5 - c5 - | e5 - - d5 c5 - b4 - | d5 - - - - - - -'],
      ['tambour', 0.3, 0, rep('X . . . x . . .', 16)],
      ['enclume', 0.1, 0, rep('. . x . . . x . | . . x . . x . .', 8)],
      ['grelot', 0.1, 0, rep('x . x . x . x x', 16)],
    ] },
    route: { bpm: 122, steps: 8, parts: [
      ['basse', 0.46, 0, 'd2 d2 d3 d2 d2 d3 c3 a2 | d2 d2 d3 d2 d2 d3 e3 f3 | a#2 a#2 a#3 a#2 a#2 a#3 f3 d3 | c2 c2 c3 c2 c2 c3 g2 c2 | d2 d2 d3 d2 d2 d3 c3 a2 | d2 d2 d3 d2 d2 d3 e3 f3 | f2 f2 f3 f2 f2 f3 c3 a2 | c2 c2 c3 c2 c2 e2 g2 c3 | a#2 a#2 a#3 a#2 a#2 a#3 f3 d3 | c2 c2 c3 c2 c2 c3 g2 c2 | d2 d2 d3 d2 d2 d3 c3 a2 | d2 d2 d3 d2 a2 a2 c3 d3 | a#2 a#2 a#3 a#2 a#2 a#3 f3 d3 | c2 c2 c3 c2 c2 c3 g2 c2 | a2 a2 a3 a2 a2 a3 e3 a2 | a2 a2 a3 a2 c#3 c#3 e3 a3'],
      ['luth', 0.3, 3, 'Dm . . Dm . . Dm . | Dm . . Dm . . Dm . | Bb . . Bb . . Bb . | C . . C . . C . | Dm . . Dm . . Dm . | Dm . . Dm . . Dm . | F . . F . . F . | C . . C . . C . | Bb . . Bb . . Bb . | C . . C . . C . | Dm . . Dm . . Dm . | Dm . . Dm . . Dm . | Bb . . Bb . . Bb . | C . . C . . C . | A . . A . . A . | A . . A . A . A'],
      ['flute', 0.2, 0, 'd5 - - f5 e5 - d5 - | a4 - - - . . a4 c5 | d5 - - f5 g5 - f5 - | e5 - - - . . c5 e5 | f5 - - a5 g5 - f5 - | d5 - - - . . d5 e5 | f5 - e5 - c5 - a4 - | g4 - - - - - . . | a#4 - d5 - f5 - a#5 - | g5 - - - e5 - c5 - | a5 - - g5 f5 - e5 - | d5 - - - - - . . | a#4 - d5 - f5 - g5 - | e5 - - - g5 - - - | a5 - - - g5 - e5 - | c#5 - - - e5 - - -'],
      ['harpe', 0.16, 0, 'd4 a4 d5 a4 f4 a4 d5 a4 | d4 a4 d5 a4 f4 a4 d5 a4 | d4 f4 a#4 f4 d4 f4 a#4 f4 | e4 g4 c5 g4 e4 g4 c5 g4 | d4 a4 d5 a4 f4 a4 d5 a4 | d4 a4 d5 a4 f4 a4 d5 a4 | f4 a4 c5 a4 f4 a4 c5 a4 | e4 g4 c5 g4 e4 g4 c5 g4 | d4 f4 a#4 f4 d4 f4 a#4 f4 | e4 g4 c5 g4 e4 g4 c5 g4 | d4 a4 d5 a4 f4 a4 d5 a4 | d4 a4 d5 a4 f4 a4 d5 a4 | d4 f4 a#4 f4 d4 f4 a#4 f4 | e4 g4 c5 g4 e4 g4 c5 g4 | e4 a4 c#5 a4 e4 a4 c#5 a4 | e4 a4 c#5 a4 e5 c#5 a4 e4'],
      ['tambour', 0.42, 0, rep('X . . x X . . . | X . . x X . x .', 8)],
      ['caisse', 0.2, 0, rep('. . X . . . X . | . . X . . . X x', 8)],
      ['grelot', 0.12, 0, rep('x x x x x x x x', 16)],
    ] },
    boss: { bpm: 134, steps: 8, parts: [
      ['basse', 0.5, 0, rep('d2 d2 . d2 d#2 . d2 c2 | d2 d2 . d2 f2 . d#2 d2', 2) + ' | ' + 'd#2 d#2 . d#2 g2 . f2 d#2 | d2 d2 . d2 a2 . g#2 a2 | c#2 c#2 . c#2 e2 . g2 e2 | d2 d2 . d2 d#2 . f2 d#2' + ' | ' + rep('d2 d2 . d2 d#2 . d2 c2 | d2 d2 . d2 f2 . d#2 d2', 2) + ' | ' + 'g2 g2 . g2 a#2 . a2 g2 | d#2 d#2 . d#2 g2 . f2 d#2 | a2 a2 . a2 c#3 . a2 g2 | a2 a2 a2 a2 g2 f2 e2 c#2'],
      ['cor', 0.26, 0, 'd4 - - - d#4 - - - | f4 - - d#4 d4 - - - | g4 - - - f4 - d#4 - | d4 - - - - - . . | g4 - - - a#4 - - - | a4 - - g4 f4 - - - | e4 - - - g4 - - - | f4 - - d#4 d4 - - - | d5 - - - a#4 - - - | a4 - - a#4 a4 - g4 - | f4 - - - g4 - a4 - | d4 - - - - - . . | a#4 - - - d5 - - - | g4 - - - a#4 - - - | a4 - - - c#5 - - - | e5 - - - c#5 - a4 -'],
      ['nappe', 0.16, 3, 'Dm - - - - - - - | Dm - - - - - - - | Eb - - - - - - - | Dm - - - - - - - | Eb - - - - - - - | Dm - - - - - - - | Csd - - - - - - - | Dm - - - - - - - | Dm - - - - - - - | Dm - - - - - - - | Dm - - - - - - - | Dm - - - - - - - | Gm - - - - - - - | Eb - - - - - - - | A - - - - - - - | A - - - - - - -'],
      ['timbale', 0.5, 0, rep('X . . x . . X . | X . x . X . x x', 8)],
      ['caisse', 0.22, 0, rep('. . X . . . X . | . . X . . x X x', 8)],
      ['grelot', 0.1, 0, rep('x x x x x x x x', 16)],
    ] },
    cite: { bpm: 112, steps: 6, parts: [
      ['harpe', 0.3, 0, 'g3 d4 g4 b4 g4 d4 | f#3 d4 f#4 a4 f#4 d4 | e3 b3 e4 g4 e4 b3 | c3 g3 c4 e4 c4 g3 | g3 d4 g4 b4 g4 d4 | f3 c4 f4 a4 f4 c4 | c3 g3 c4 e4 c4 g3 | d3 a3 d4 f#4 d4 a3 | a3 e4 a4 c5 a4 e4 | e3 b3 e4 g4 e4 b3 | c3 g3 c4 e4 c4 g3 | g3 d4 g4 b4 g4 d4 | a3 e4 a4 c5 a4 e4 | f3 c4 f4 a4 f4 c4 | d3 a3 d4 f#4 d4 a3 | d3 a3 d4 f#4 a4 -'],
      ['basse', 0.36, 0, 'g2 - - - - - | f#2 - - - - - | e2 - - - - - | c2 - - - - - | g2 - - - d2 - | f2 - - - - - | c2 - - - - - | d2 - - - d2 - | a2 - - - - - | e2 - - - - - | c2 - - - - - | g2 - - - - - | a2 - - - - - | f2 - - - - - | d2 - - - - - | d2 - - - a2 -'],
      ['flute', 0.2, 0, 'd5 - b4 - g4 - | a4 - - - d5 - | e5 - d5 - b4 - | c5 - - - e5 - | d5 - g5 - f5 e5 | f5 - - - a5 - | g5 - e5 - c5 - | d5 - - - - - | c5 - e5 - a5 - | g5 - - - e5 - | c5 - d5 - e5 - | d5 - - - b4 - | c5 - e5 - g5 - | f5 - - - c5 - | a4 - d5 - f#5 - | a5 - - - f#5 -'],
      ['tambour', 0.24, 0, rep('X . . . . .', 16)],
      ['grelot', 0.12, 0, rep('. . x . x .', 16)],
    ] },
    mine: { bpm: 72, steps: 8, parts: [
      ['nappe', 0.2, 3, 'Am - - - - - - - | Am - - - - - - - | F - - - - - - - | F - - - - - - - | Dm - - - - - - - | Dm - - - - - - - | Em - - - - - - - | Am - - - - - - -'],
      ['cloche', 0.12, 0, 'a4 . . . e5 . . . | . . d5 . c5 . . . | a4 . . . . . g4 . | . . . . c5 . . . | d5 . . . a4 . . . | . . f5 . e5 . d5 . | b4 . . . . . . . | . . . . e5 . . .'],
      ['basse', 0.4, 0, 'a2 - - - - - - - | . . . . e2 - - - | f2 - - - - - - - | . . . . c2 - - - | d2 - - - - - - - | . . . . a2 - - - | e2 - - - - - - - | a2 - - - - - - -'],
      ['luth', 0.16, 0, '. . . . . . . . | . . . . a3 c4 e4 a4 | . . . . . . . . | . . . . f3 a3 c4 e4 | . . . . . . . . | . . . . d3 f3 a3 d4 | . . . . . . . . | . . . . a3 b3 c4 e4'],
      ['enclume', 0.05, 0, '. . . . . . . . | . . . x . . . . | . . . . . . . . | . x . . . . . x | . . . . . . . . | . . . . x . . . | . . . . . . . . | . . x . . . . .'],
    ] },
    titre: { bpm: 70, steps: 8, parts: [
      ['nappe', 0.24, 3, 'Dm - - - - - - - | C - - - - - - - | G - - - - - - - | Dm - - - - - - - | F - - - - - - - | C - - - - - - - | Am - - - - - - - | D - - - - - - -'],
      ['harpe', 0.26, 0, 'd4 a4 d5 f5 a5 f5 d5 a4 | c4 g4 c5 e5 g5 e5 c5 g4 | g3 d4 g4 b4 d5 b4 g4 d4 | d4 a4 d5 e5 f5 e5 d5 a4 | f4 c5 f5 a5 c6 a5 f5 c5 | c4 g4 c5 e5 g5 e5 c5 g4 | a3 e4 a4 c5 e5 c5 a4 e4 | d4 a4 d5 f#5 a5 - - -'],
      ['cor', 0.22, 0, 'd4 - - e4 f4 - a4 - | g4 - - - e4 - - - | d4 - - e4 g4 - b4 - | a4 - - - - - . . | a4 - - g4 f4 - a4 - | g4 - - - c5 - - - | b4 - - a4 e4 - g4 - | f#4 - - - - - - -'],
      ['basse', 0.36, 0, 'd2 - - - - - - - | c2 - - - - - - - | g2 - - - - - - - | d2 - - - - - - - | f2 - - - - - - - | c2 - - - - - - - | a2 - - - - - - - | d2 - - - - - - -'],
      ['cloche', 0.08, 0, rep('. . . . . . . . | . . . . d6 . a5 .', 4)],
    ] },
  };

  function parse(track) {
    if (track.events) return track;
    const events = [];
    let bars = 0;
    for (const [instr, vol, octave, score] of track.parts) {
      const measures = score.split('|').map((m) => m.trim().split(/\s+/));
      bars = Math.max(bars, measures.length);
      measures.forEach((m, bar) => { if (m.length !== track.steps) throw new Error(`mesure ${bar + 1} de ${instr} : ${m.length} pas`); });
      const steps = measures.flat();
      steps.forEach((tok, i) => {
        if (tok === '.' || tok === '-') return;
        let len = 1;
        while (steps[i + len] === '-') len++;
        if (tok === 'X' || tok === 'x') events.push({ at: i, instr, vol: vol * (tok === 'X' ? 1 : 0.55), rate: 1, len: 1 });
        else if (CHORDS[tok]) {
          let prev = 0;
          for (const n of CHORDS[tok]) {
            let f = note(n + octave);
            while (f < prev) f *= 2;
            prev = f;
            events.push({ at: i, instr, vol: vol * 0.7, rate: f / note(INSTR[instr].base), len });
          }
        } else events.push({ at: i, instr, vol, rate: note(tok) / note(INSTR[instr].base), len });
      });
    }
    track.events = events;
    track.length = bars * track.steps;
    track.stepDur = 60 / track.bpm / 2;
    return track;
  }

  // ---------------------------------------------------------------- lecture
  let ctx = null, sfxBus, musicBus, echo, timer = null;
  const buffers = {}, lastPlayed = {}, volumes = { effets: 0.8, musique: 0.45 };
  let live = 0, current = null, wanted = null, pos = 0, nextTime = 0, trackGain = null;

  function toBuffer(data) { const b = ctx.createBuffer(1, data.length, SR); b.getChannelData(0).set(data); return b; }

  /* Les sons se calculent d'avance, par tranches de quelques millisecondes : le plus long (une naissance Mythique) demanderait
     sinon deux secondes d'arrêt sur un téléphone, au pire moment. Les premiers utiles d'abord ; un instrument pas encore prêt se tait. */
  const ORDRE = ('clic frappe parfait rate pioche piece onglet coup touche trempe q0 equiper q1 erreur critique mort vente soufflet clochette systeme niveau '
    + 'reussite echec quete etoile parade brise competence soin rugissement defaite victoire fonte filon q2 q3 q4 renaissance q5 divin').split(' ');
  const file = [], attend = {}; let tache = null, minuteur = null;
  function prepare(cles, devant) {
    for (const c of devant ? cles.slice().reverse() : cles) if (!buffers[c] && !(tache && tache.cle === c)) { const i = file.indexOf(c); if (i >= 0) { if (!devant) continue; file.splice(i, 1); } if (devant) file.unshift(c); else file.push(c); }
    if (!minuteur && (file.length || tache)) minuteur = setTimeout(tranche, 0);
  }
  function tranche() {
    const fin = performance.now() + 4; minuteur = null;
    do {
      if (!tache) {
        const cle = file.shift(); if (cle === undefined) return; if (buffers[cle]) continue;
        if (cle.startsWith('i:')) { const I = INSTR[cle.slice(2)]; buffers[cle] = toBuffer(normalise(I.make(), I.peak)); continue; }
        const [dur, peak, make] = SFX[cle], n = Math.ceil(dur * SR); tache = { cle, peak, out: new Float32Array(n), f: make(), i: 0, n };
      }
      const t = tache; for (const stop = Math.min(t.n, t.i + 512); t.i < stop; t.i++) t.out[t.i] = t.f(t.i / SR);
      if (t.i >= t.n) { buffers[t.cle] = toBuffer(normalise(t.out, t.peak)); tache = null; const a = attend[t.cle]; delete attend[t.cle]; if (a && performance.now() - a.t < 500) play(t.cle, a.opts); }
    } while (performance.now() < fin);
    minuteur = setTimeout(tranche, 20);
  }
  const sfxBuffer = (name) => buffers[name] || (SFX[name][0] <= 0.6 ? (buffers[name] = toBuffer(samples(name))) : null); // un son court se calcule sur-le-champ
  const instrBuffer = (name) => buffers['i:' + name] || null;

  function unlock() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return true; } // « interrupted » aussi : un appel sur iPhone
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    try {
      if (root.navigator && root.navigator.audioSession) root.navigator.audioSession.type = 'ambient';
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 5;
      comp.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.connect(comp);
      musicBus = ctx.createGain(); musicBus.connect(comp);
      const delay = ctx.createDelay(1), fb = ctx.createGain(), tone_ = ctx.createBiquadFilter();
      delay.delayTime.value = 0.31; fb.gain.value = 0.32; tone_.type = 'lowpass'; tone_.frequency.value = 2200;
      echo = ctx.createGain(); echo.gain.value = 0.28;
      echo.connect(delay); delay.connect(tone_); tone_.connect(fb); fb.connect(delay); tone_.connect(musicBus);
      setVolumes({});
      ctx.resume().catch(() => {});
      prepare(ORDRE);
      if (wanted) startTrack(wanted);
      return true;
    } catch (e) { ctx = null; return false; }
  }

  function play(name, opts = {}) {
    if (!ctx || ctx.state !== 'running' || volumes.effets <= 0 || !SFX[name]) return;
    const now = ctx.currentTime;
    if (now - (lastPlayed[name] || -1) < 0.035 || live > 14) return;
    lastPlayed[name] = now;
    const son = sfxBuffer(name); if (!son) { attend[name] = { opts, t: performance.now() }; delete lastPlayed[name]; prepare([name], true); return; }
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = son;
    src.playbackRate.value = (opts.pitch || 1) * (opts.fixed ? 1 : 0.97 + Math.random() * 0.06);
    g.gain.value = opts.vol === undefined ? 1 : opts.vol;
    src.connect(g); g.connect(sfxBus);
    live++;
    src.onended = () => { live--; g.disconnect(); };
    src.start(now + (opts.delay || 0));
  }

  function startTrack(name) {
    stopTrack();
    current = name;
    if (!name || !TRACKS[name]) return;
    parse(TRACKS[name]);
    prepare([...new Set(TRACKS[name].events.map((e) => 'i:' + e.instr))], true);
    trackGain = ctx.createGain();
    trackGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    trackGain.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.2);
    trackGain.connect(musicBus); trackGain.connect(echo);
    pos = 0;
    nextTime = ctx.currentTime + 0.15;
    timer = setInterval(schedule, 120);
  }
  function stopTrack() {
    if (timer) clearInterval(timer);
    timer = null;
    if (trackGain) {
      const g = trackGain;
      g.gain.cancelScheduledValues(ctx.currentTime);
      g.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
      setTimeout(() => g.disconnect(), 1800);
      trackGain = null;
    }
    current = null;
  }
  function schedule() {
    if (!ctx || ctx.state !== 'running' || !current || volumes.musique <= 0) return;
    const tr = TRACKS[current];
    if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05;
    while (nextTime < ctx.currentTime + 0.35) {
      for (const e of tr.events) {
        if (e.at !== pos) continue; const son = instrBuffer(e.instr); if (!son) continue;
        const src = ctx.createBufferSource(), g = ctx.createGain(), end = nextTime + e.len * tr.stepDur;
        src.buffer = son;
        src.playbackRate.value = e.rate;
        g.gain.setValueAtTime(e.vol * (0.9 + Math.random() * 0.2), nextTime);
        if (INSTR[e.instr].base) g.gain.setTargetAtTime(0, end, e.instr === 'nappe' ? 0.35 : 0.09);
        src.connect(g); g.connect(trackGain);
        src.start(nextTime);
        src.stop(end + 1.4);
        src.onended = () => g.disconnect();
      }
      pos = (pos + 1) % tr.length;
      nextTime += tr.stepDur;
    }
  }
  function music(name) {
    wanted = name || null;
    if (!ctx || current === wanted) return;
    if (volumes.musique <= 0) { stopTrack(); return; }
    startTrack(wanted);
  }
  function setVolumes(v) {
    if (v.effets !== undefined) volumes.effets = Math.max(0, Math.min(1, v.effets));
    if (v.musique !== undefined) volumes.musique = Math.max(0, Math.min(1, v.musique));
    if (!ctx) return;
    sfxBus.gain.value = volumes.effets;
    musicBus.gain.value = volumes.musique;
    if (volumes.musique <= 0) stopTrack(); else if (wanted && current !== wanted) startTrack(wanted);
  }
  const pause = () => { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); };
  const resume = () => { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); };

  root.SON = { unlock, play, music, setVolumes, volumes, pause, resume, names: Object.keys(SFX), tracks: Object.keys(TRACKS),
    pret: () => !file.length && !tache, _test: { ORDRE, SR, samples, INSTR, TRACKS, parse, normalise } };
})(typeof window !== 'undefined' ? window : globalThis);

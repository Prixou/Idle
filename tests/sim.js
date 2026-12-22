/* Partie jouée par un robot : vérifie que le jeu se termine et mesure sa durée.
   Usage : node tests/sim.js */
'use strict';
const assert = require('assert');
require('../src/data.js');
require('../src/game.js');
const { DATA: D, Game: G } = globalThis;

function rngFrom(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function play(seed, limit = 60 * 3600) {
  const rng = rngFrom(seed), s = G.newState();
  G.refreshOrders(s, rng);
  let t = 0, fight = 0, marks = [];
  while (t < limit && !(s.chapter >= D.CHAPTERS.length)) {
    t += 1;
    G.tickMines(s, 1);
    // le joueur tape deux fois par seconde le minerai le plus utile
    const tier = s.maxZone;
    const low = s.ores[tier] < 40 ? tier : Math.max(0, tier - 1);
    G.mine(s, low); G.mine(s, low);
    // combat
    const foe = G.enemy(s.zone, s.stage, G.bossReady(s));
    if (G.canBeat(s, foe)) {
      s.auto = true;
      if (++fight >= Math.ceil(foe.hp / G.heroStats(s).atk)) { G.rewardKill(s, foe, rng, []); fight = 0; }
    } else { fight = 0; G.travel(s, s.zone, s.stage - 1); s.auto = false;
      if (s.stage === 1 && !G.canBeat(s, G.enemy(s.zone, 1, false)) && s.zone) G.travel(s, s.zone - 1, 8); }
    if (t % 20) continue;
    // décisions toutes les 20 s
    if (!G.payDebt(s) && !s.debtPaid && s.chapter >= 2) { G.sellJunk(s); G.payDebt(s); }
    for (const slot of D.SLOT_KEYS) {
      for (let k = s.maxZone; k >= 0; k--) {
        const cur = G.equipped(s, slot);
        if (cur && cur.tier > k) break;
        if (cur && cur.tier === k && cur.q >= (G.isLegend(s) ? 4 : 1)) break;
        if (G.forge(s, slot, k, 0.65, rng)) break;
      }
      const best = s.items.filter((i) => i.slot === slot).sort((a, b) => G.itemStat(b) - G.itemStat(a))[0];
      if (best) G.equip(s, best.id);
      const it = G.equipped(s, slot);
      if (it && it.plus < 8 && s.debtPaid) G.upgrade(s, it.id, rng);
    }
    for (const o of s.orders.slice()) {
      if (G.deliver(s, o.id, rng)) continue;
      if (s.chapter === 5 && G.canForge(s, o.slot, o.tier) && o.tier <= s.maxZone) G.forge(s, o.slot, o.tier, 0.65, rng);
      else if (rng() < 0.05) G.dropOrder(s, o.id, rng);
    }
    if (s.items.length > 25) G.sellJunk(s);
    if (s.items.length >= G.BAG_SIZE) s.items.filter((i) => !G.isEquipped(s, i.id)).forEach((i) => G.sell(s, i.id));
    for (let k = 0; k <= s.maxZone; k++) if (s.miners[k] < 12 && s.debtPaid) G.hireMiner(s, k);
    if (s.debtPaid) for (const b of Object.keys(D.BUILDINGS)) if (G.buildingCost(s, b) < s.gold * 0.4) G.build(s, b);
    // chasser là où manquent des composants, sinon au plus loin
    let z = s.maxZone;
    for (const slot of D.SLOT_KEYS) {
      const k = s.maxZone, cur = G.equipped(s, slot);
      if ((cur && cur.tier >= k) || !s.recipes.includes(slot + k)) continue;
      const c = G.cost(slot, k);
      if (s.parts[c.partZone] < c.part || s.cores[c.coreZone] < c.core) { z = c.partZone; break; }
    }
    const stage = s.bosses[z] ? D.STAGES : s.maxStage[z];
    if ((s.zone !== z || s.stage !== stage) && G.canBeat(s, G.enemy(z, stage, false))) { G.travel(s, z, stage); s.auto = true; }
    if (G.checkChapter(s)) marks.push(`ch${s.chapter} ${Math.round(t / 60)}min`);
  }
  return { s, t, marks };
}

// Règles unitaires
{
  const s = G.newState();
  assert.strictEqual(G.forge(s, 'arme', 0, 1), null, 'pas de forge sans minerai');
  s.ores[0] = 100;
  const it = G.forge(s, 'arme', 0, 1, () => 0.999);
  assert.ok(it.q <= 1, 'pas d’Épique avant la classe légendaire');
  assert.strictEqual(s.equip.arme, it.id);
  assert.strictEqual(G.sell(s, it.id), 0, 'un objet porté ne se vend pas');
  it.plus = 5; s.gold = 1e6;
  assert.strictEqual(G.upgrade(s, it.id, () => 0.99).plus, 4, 'un échec retire un niveau');
  assert.ok(G.itemById(s, it.id), 'jamais de casse');
  s.chapter = 4;
  assert.ok(Math.abs(G.qualityOdds(s, 1).reduce((a, b) => a + b) - 1) < 1e-9);
  assert.strictEqual(G.load('pas du json'), null);
  s.miners[0] = 5; s.lastSeen = 0;
  assert.ok(G.offline(s, 3600e3).ores[0] > 0);
}

for (const seed of [1, 2, 3, 4, 5]) {
  const { s, t, marks } = play(seed);
  console.log(`graine ${seed} : ${(t / 3600).toFixed(1)} h, chapitre ${s.chapter}/${D.CHAPTERS.length}, zone ${s.maxZone + 1}, qualité max ${D.QUALITIES[s.bestQuality].name} | ${marks.join(', ')}`);
  assert.strictEqual(s.chapter, D.CHAPTERS.length, 'le jeu doit pouvoir être terminé');
}
console.log('OK');

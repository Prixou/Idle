/* Moteur : état et règles. Aucun accès au DOM (testable avec Node). */
(function (root) {
  'use strict';
  const D = root.DATA;
  const SAVE_VERSION = 1;
  const BAG_SIZE = 40;
  const OFFLINE_CAP = 8 * 3600;

  function newState() {
    return {
      v: SAVE_VERSION, gold: 0, ores: [0, 0, 0, 0, 0, 0], parts: [0, 0, 0, 0, 0, 0],
      cores: [0, 0, 0, 0, 0, 0], miners: [0, 0, 0, 0, 0, 0], mineAcc: [0, 0, 0, 0, 0, 0],
      recipes: ['arme0', 'armure0'], items: [], nextId: 1,
      equip: { arme: null, armure: null, casque: null, anneau: null },
      zone: 0, stage: 1, kills: 0, maxZone: 0, maxStage: [1, 1, 1, 1, 1, 1],
      bosses: [0, 0, 0, 0, 0, 0], auto: true,
      smithXp: 0, forged: 0, bestQuality: 0, ordersDone: 0, orders: [], reputation: 0,
      buildings: { fourneau: 0, galerie: 0, comptoir: 0, garnison: 0 },
      debtPaid: false, chapter: 0, seenIntro: -1, ended: false, lastSeen: Date.now(),
    };
  }

  const isLegend = (s) => s.chapter >= 4; // classe obtenue après « L'enclume oubliée »
  const smithLevel = (s) => 1 + Math.floor(Math.sqrt(s.smithXp / 12));
  const talent = (s) => smithLevel(s) * 2 + s.buildings.fourneau * 4 + (isLegend(s) ? 30 : 0);

  const itemName = (it) => `${D.SLOTS[it.slot].names[it.tier]} ${D.SUFFIX[it.tier]}`;
  function itemStat(it) {
    const base = D.SLOTS[it.slot].base[it.tier];
    return Math.round(base * D.QUALITIES[it.q].mult * (1 + 0.12 * it.plus));
  }
  const itemById = (s, id) => s.items.find((i) => i.id === id) || null;
  const equipped = (s, slot) => (s.equip[slot] ? itemById(s, s.equip[slot]) : null);
  const isEquipped = (s, id) => D.SLOT_KEYS.some((k) => s.equip[k] === id);

  function heroStats(s) {
    let atk = 6, def = 0, hp = 110;
    for (const slot of D.SLOT_KEYS) {
      const it = equipped(s, slot);
      if (!it) continue;
      const v = itemStat(it), stat = D.SLOTS[slot].stat;
      if (stat === 'atk') atk += v; else if (stat === 'def') { def += v; hp += v * 3; } else hp += v;
    }
    const m = (1 + 0.08 * s.buildings.garnison) * (isLegend(s) ? 1.15 : 1);
    return { atk: Math.round(atk * m), def: Math.round(def * m), hp: Math.round(hp * m) };
  }
  const power = (s) => { const h = heroStats(s); return Math.round(h.atk * 4 + h.def * 4 + h.hp / 3); };
  const score = (s) => power(s) + s.reputation * 20;

  function enemy(zone, stage, boss) {
    const z = D.ZONES[zone];
    let hp = 24 * Math.pow(3.15, zone) * Math.pow(1.18, stage - 1);
    let atk = 5 * Math.pow(2.9, zone) * Math.pow(1.11, stage - 1);
    let gold = 4 * Math.pow(3, zone) * Math.pow(1.1, stage - 1);
    if (boss) { hp *= 4; atk *= 1.3; gold *= 10; }
    return { name: boss ? z.boss : z.monster, boss, sprite: z.sprite, color: z.color,
      hp: Math.round(hp), atk: Math.round(atk), gold: Math.round(gold) };
  }
  // Le boss apparaît après les monstres du dernier étage, tant qu'il n'est pas vaincu ou redéfié.
  const bossReady = (s) => s.stage === D.STAGES && s.kills >= D.KILLS_PER_STAGE;
  const damageTaken = (foe, h) => Math.max(foe.atk - h.def, Math.ceil(foe.atk * 0.15));
  function canBeat(s, foe) {
    const h = heroStats(s);
    return Math.ceil(foe.hp / h.atk) <= Math.ceil(h.hp / damageTaken(foe, h));
  }

  function addRecipe(s, key, log) {
    if (s.recipes.includes(key)) return false;
    s.recipes.push(key);
    const slot = key.slice(0, -1), tier = +key.slice(-1);
    log.push({ type: 'recipe', text: `Recette trouvée : ${D.SLOTS[slot].names[tier]} ${D.SUFFIX[tier]}` });
    return true;
  }

  function rewardKill(s, foe, rng, log) {
    const z = s.zone;
    s.gold += foe.gold;
    if (rng() < 0.55) s.parts[z] += 1;
    const missing = D.SLOT_KEYS.map((k) => k + z).filter((k) => !s.recipes.includes(k) && !(z > 0 && k.startsWith('arme')));
    if (missing.length && rng() < 0.09) addRecipe(s, missing[Math.floor(rng() * missing.length)], log);
    if (foe.boss) {
      const first = s.bosses[z] === 0;
      s.bosses[z] += 1;
      s.cores[z] += 1;
      s.parts[z] += 4;
      log.push({ type: 'boss', text: `${foe.name} vaincu ! +1 ${D.ZONES[z].core}` });
      if (z + 1 < D.ZONES.length) {
        addRecipe(s, 'arme' + (z + 1), log);
        if (first) {
          s.maxZone = Math.max(s.maxZone, z + 1);
          s.zone = z + 1; s.stage = 1; s.kills = 0;
          log.push({ type: 'zone', text: `Nouvelle zone : ${D.ZONES[z + 1].name}` });
          return;
        }
      }
      s.kills = 0; // boss redéfiable
      return;
    }
    s.kills += 1;
    if (s.kills >= D.KILLS_PER_STAGE && s.stage < D.STAGES && s.auto) {
      s.stage += 1; s.kills = 0;
      s.maxStage[z] = Math.max(s.maxStage[z], s.stage);
    }
  }

  function travel(s, zone, stage) {
    if (zone > s.maxZone || zone < 0) return false;
    const max = s.bosses[zone] > 0 ? D.STAGES : s.maxStage[zone];
    s.zone = zone;
    s.stage = Math.max(1, Math.min(stage, max));
    s.kills = 0;
    return true;
  }

  // ---- Mine ----
  const mineUnlocked = (s, t) => t <= s.maxZone;
  const tapYield = (s) => 1 + Math.floor(s.maxZone / 2);
  const minerCost = (s, t) => Math.round(40 * Math.pow(5, t) * Math.pow(1.3, s.miners[t]));
  const minerRate = (s, t) => s.miners[t] * 0.2 * (1 + 0.2 * s.buildings.galerie);
  function mine(s, t) { if (!mineUnlocked(s, t)) return 0; const n = tapYield(s); s.ores[t] += n; return n; }
  function hireMiner(s, t) {
    const c = minerCost(s, t);
    if (!s.debtPaid || !mineUnlocked(s, t) || s.gold < c) return false;
    s.gold -= c; s.miners[t] += 1; return true;
  }
  function tickMines(s, dt) {
    for (let t = 0; t < 6; t++) {
      s.mineAcc[t] += minerRate(s, t) * dt;
      const n = Math.floor(s.mineAcc[t]);
      s.ores[t] += n; s.mineAcc[t] -= n;
    }
  }

  // ---- Forge ----
  function cost(slot, tier) {
    const c = { ore: D.SLOTS[slot].ore * (1 + tier * 2), oreTier: tier, part: 0, partZone: 0, core: 0, coreZone: 0 };
    if (tier > 0) { c.part = 8 + tier * 8; c.partZone = tier - 1; }
    if (tier > 0 && slot === 'arme') { c.core = 1 + Math.floor(tier / 2); c.coreZone = tier - 1; }
    return c;
  }
  function canForge(s, slot, tier) {
    const c = cost(slot, tier);
    return s.recipes.includes(slot + tier) && s.items.length < BAG_SIZE && s.ores[tier] >= c.ore &&
      s.parts[c.partZone] >= c.part && s.cores[c.coreZone] >= c.core;
  }
  // Poids de chaque qualité selon le mini-jeu (perf de 0 à 1) et le talent.
  function qualityOdds(s, perf) {
    const power = talent(s) / 100 + perf;
    const w = [
      Math.max(4, 70 - power * 55),
      25 + power * 15,
      2 + power * power * 14,
      power * power * 6,
      power * power * power * 1.8,
      Math.pow(power, 4) * 0.35,
    ];
    if (!isLegend(s)) { w[2] = w[3] = w[4] = w[5] = 0; }
    const total = w.reduce((a, b) => a + b, 0);
    return w.map((x) => x / total);
  }
  function rollQuality(odds, r) {
    let acc = 0;
    for (let q = 0; q < odds.length; q++) { acc += odds[q]; if (r < acc) return q; }
    return 0;
  }
  function forge(s, slot, tier, perf, rng = Math.random) {
    if (!canForge(s, slot, tier)) return null;
    const c = cost(slot, tier);
    s.ores[tier] -= c.ore; s.parts[c.partZone] -= c.part; s.cores[c.coreZone] -= c.core;
    const q = rollQuality(qualityOdds(s, perf), rng());
    const it = { id: s.nextId++, slot, tier, q, plus: 0 };
    s.items.push(it);
    s.forged += 1;
    s.smithXp += Math.round((tier + 1) * (2 + perf * 4));
    s.bestQuality = Math.max(s.bestQuality, q);
    const cur = equipped(s, slot);
    if (!cur) s.equip[slot] = it.id;
    return it;
  }

  function equip(s, id) { const it = itemById(s, id); if (!it) return false; s.equip[it.slot] = id; return true; }
  const sellPrice = (s, it) => Math.round(12 * Math.pow(3, it.tier) * D.QUALITIES[it.q].mult *
    (1 + 0.25 * it.plus) * (1 + 0.1 * s.buildings.comptoir));
  function sell(s, id) {
    const it = itemById(s, id);
    if (!it || isEquipped(s, id)) return 0;
    const p = sellPrice(s, it);
    s.gold += p;
    s.items = s.items.filter((i) => i.id !== id);
    return p;
  }
  // Vend tout objet non équipé qui n'est pas meilleur que celui porté.
  function sellJunk(s) {
    let total = 0, n = 0;
    for (const it of s.items.slice()) {
      const cur = equipped(s, it.slot);
      if (!isEquipped(s, it.id) && cur && itemStat(it) <= itemStat(cur) && it.q < 2) { total += sell(s, it.id); n++; }
    }
    return { n, total };
  }

  // ---- Amélioration : un échec à partir de +3 fait perdre un niveau, jamais de casse ----
  const UP_CHANCE = [1, 0.95, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2];
  function upgradeInfo(it) {
    if (it.plus >= 10) return null;
    return { chance: UP_CHANCE[it.plus], gold: Math.round(15 * Math.pow(3, it.tier) * (it.plus + 1)),
      ore: 2 + it.plus, risk: it.plus >= 3 };
  }
  function upgrade(s, id, rng = Math.random) {
    const it = itemById(s, id);
    const u = it && upgradeInfo(it);
    if (!u || s.gold < u.gold || s.ores[it.tier] < u.ore) return null;
    s.gold -= u.gold; s.ores[it.tier] -= u.ore;
    const ok = rng() < u.chance;
    if (ok) it.plus += 1; else if (u.risk) it.plus -= 1;
    return { ok, plus: it.plus, lost: !ok && u.risk };
  }

  // ---- Commandes, ateliers, dette ----
  function makeOrder(s, rng) {
    const zone = Math.floor(rng() * (s.maxZone + 1));
    const pool = s.recipes.filter((k) => +k.slice(-1) <= zone);
    const key = pool[Math.floor(rng() * pool.length)];
    const slot = key.slice(0, -1), tier = +key.slice(-1);
    const minQ = isLegend(s) ? (rng() < 0.3 ? 2 : 1) : (rng() < 0.5 ? 1 : 0);
    const reward = Math.round(12 * Math.pow(3, tier) * D.QUALITIES[minQ].mult * 3);
    return { id: s.nextId++, client: Math.floor(rng() * D.CLIENTS.length), slot, tier, minQ, reward, rep: (tier + 1) * (minQ + 1) * 3 };
  }
  function refreshOrders(s, rng = Math.random) { while (s.orders.length < 3) s.orders.push(makeOrder(s, rng)); }
  function orderCandidate(s, o) {
    return s.items.filter((i) => i.slot === o.slot && i.tier === o.tier && i.q >= o.minQ && !isEquipped(s, i.id))
      .sort((a, b) => itemStat(a) - itemStat(b))[0] || null;
  }
  const orderReward = (s, o) => Math.round(o.reward * (1 + 0.1 * s.buildings.comptoir));
  function deliver(s, orderId, rng = Math.random) {
    const o = s.orders.find((x) => x.id === orderId);
    const it = o && orderCandidate(s, o);
    if (!it) return false;
    s.gold += orderReward(s, o);
    s.reputation += o.rep; s.ordersDone += 1;
    s.items = s.items.filter((i) => i.id !== it.id);
    s.orders = s.orders.filter((x) => x.id !== orderId);
    refreshOrders(s, rng);
    return true;
  }
  function dropOrder(s, orderId, rng = Math.random) { s.orders = s.orders.filter((o) => o.id !== orderId); refreshOrders(s, rng); }

  const buildingCost = (s, k) => Math.round(D.BUILDINGS[k].cost * Math.pow(1.9, s.buildings[k]));
  function build(s, k) {
    const c = buildingCost(s, k);
    if (s.buildings[k] >= D.BUILDINGS[k].max || s.gold < c) return false;
    s.gold -= c; s.buildings[k] += 1; return true;
  }
  function payDebt(s) {
    if (s.debtPaid || s.gold < D.DEBT) return false;
    s.gold -= D.DEBT; s.debtPaid = true; return true;
  }

  function checkChapter(s) {
    const ch = D.CHAPTERS[s.chapter];
    if (!ch || !ch.check(s)) return null;
    s.gold += ch.reward;
    s.chapter += 1;
    return ch;
  }
  function ranking(s) {
    const list = D.RIVALS.map(([name, sc]) => ({ name, score: sc }));
    list.push({ name: 'Ilan (toi)', score: score(s), me: true });
    return list.sort((a, b) => b.score - a.score);
  }

  // ---- Hors ligne : mineurs + chasse sur l'étage actuel, à demi-rendement ----
  function offline(s, now = Date.now(), rng = Math.random) {
    const sec = Math.min(OFFLINE_CAP, Math.max(0, (now - s.lastSeen) / 1000));
    s.lastSeen = now;
    if (sec < 60) return null;
    const before = s.ores.slice();
    tickMines(s, sec);
    const foe = enemy(s.zone, s.stage, false);
    let kills = 0;
    if (canBeat(s, foe)) kills = Math.floor(sec / (Math.ceil(foe.hp / heroStats(s).atk) + 1) / 2);
    const gold = kills * foe.gold, parts = Math.floor(kills * 0.55);
    s.gold += gold; s.parts[s.zone] += parts;
    return { sec, gold, parts, zone: s.zone, ores: s.ores.map((v, i) => v - before[i]) };
  }

  function load(text) {
    try {
      const data = JSON.parse(text);
      if (!data || data.v !== SAVE_VERSION) return null;
      const base = newState();
      return Object.assign(base, data, {
        equip: Object.assign(base.equip, data.equip), buildings: Object.assign(base.buildings, data.buildings),
      });
    } catch (e) { return null; }
  }

  root.Game = { BAG_SIZE, newState, load, isLegend, smithLevel, talent, itemName, itemStat, itemById, equipped,
    isEquipped, heroStats, power, score, enemy, bossReady, damageTaken, canBeat, rewardKill, travel,
    mineUnlocked, tapYield, minerCost, minerRate, mine, hireMiner, tickMines, cost, canForge, qualityOdds,
    forge, equip, sellPrice, sell, sellJunk, upgradeInfo, upgrade, refreshOrders, orderCandidate, orderReward,
    deliver, dropOrder, buildingCost, build, payDebt, checkChapter, ranking, offline };
})(typeof window !== 'undefined' ? window : globalThis);

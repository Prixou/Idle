/* Interface : affichage, combat en direct, mini-jeu de forge, sauvegarde. */
(function () {
  'use strict';
  const D = window.DATA, G = window.Game, A = window.ART;
  const KEY = 'enclume-save';
  const $ = (sel) => document.querySelector(sel);

  function readSave() { try { return G.load(localStorage.getItem(KEY)); } catch (e) { return null; } }
  let S = readSave() || G.newState();
  let tab = 'aventure', forgeSlot = 'arme', forgeTier = 0, bagSlot = 'arme';
  let fight = null, lastLog = 'Au travail.', resetAsked = false;
  const modals = [];
  let mini = null;

  function save() { S.lastSeen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* stockage indisponible */ } }

  const fmt = (n) => {
    if (n < 10000) return String(Math.floor(n));
    const u = ['', 'k', 'M', 'Md', 'B'];
    let i = 0;
    while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
    return n.toFixed(n < 100 ? 1 : 0).replace('.', ',') + u[i];
  };
  const img = (name, color, light, cls = '') => `<img class="px ${cls}" src="${A.sprite(name, color, light)}" alt="">`;
  const itemImg = (slot, tier, q) =>
    `<span class="slot" style="--q:${q === undefined ? '#4a4668' : D.QUALITIES[q].color}">${img(slot, D.TIERS[tier].color, D.TIERS[tier].light)}</span>`;
  const statLabel = { atk: 'ATQ', def: 'DÉF', hp: 'PV' };
  const btn = (act, label, enabled = true, extra = '', cls = '') =>
    `<button class="btn ${cls}" data-act="${act}" ${extra} ${enabled ? '' : 'disabled'}>${label}</button>`;
  const bar = (v, max, cls) => `<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, (v / max) * 100))}%"></i></div>`;

  // Met à jour le DOM sur place, pour ne pas perdre un appui pendant un rafraîchissement.
  function morph(from, to) {
    const a = Array.from(from.childNodes), b = Array.from(to.childNodes);
    b.forEach((n, i) => {
      const o = a[i];
      if (!o) from.appendChild(n);
      else if (o.nodeName !== n.nodeName) from.replaceChild(n, o);
      else if (n.nodeType === 3) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; }
      else {
        for (const at of Array.from(o.attributes)) if (!n.hasAttribute(at.name)) o.removeAttribute(at.name);
        for (const at of Array.from(n.attributes)) if (o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value);
        morph(o, n);
      }
    });
    a.slice(b.length).forEach((n) => n.remove());
  }
  function paint(el, html) { const t = document.createElement(el.tagName); t.innerHTML = html; morph(el, t); }

  // ---- En-tête ----
  function header() {
    const ch = D.CHAPTERS[S.chapter];
    return `<div class="row between"><b class="gold">${fmt(S.gold)} or</b>
      <span>Forge niv. ${G.smithLevel(S)}</span><span>Puissance ${fmt(G.power(S))}</span></div>
      <div class="quest">${ch ? `<b>Ch. ${S.chapter + 1} · ${ch.title}</b><br>${ch.goal}` : '<b>Histoire terminée</b><br>Vise le sommet du classement.'}</div>`;
  }

  // ---- Aventure ----
  function ensureFight() {
    const boss = G.bossReady(S);
    const key = `${S.zone}-${S.stage}-${boss}`;
    if (!fight || fight.key !== key) {
      const foe = G.enemy(S.zone, S.stage, boss);
      fight = { key, foe, hp: foe.hp, me: G.heroStats(S).hp };
    }
    return fight;
  }
  function vAdventure() {
    const f = ensureFight(), h = G.heroStats(S), z = D.ZONES[S.zone];
    const danger = !G.canBeat(S, f.foe);
    return `<section class="card">
      <div class="row between">${btn('zone', '◀', S.zone > 0, 'data-d="-1"')}<b>${z.name}</b>${btn('zone', '▶', S.zone < S.maxZone, 'data-d="1"')}</div>
      <div class="row between">${btn('stage', '−', S.stage > 1, 'data-d="-1"')}
        <span>Étage ${S.stage}/${D.STAGES} · ${f.foe.boss ? '<b class="red">BOSS</b>' : `${Math.min(S.kills, D.KILLS_PER_STAGE)}/${D.KILLS_PER_STAGE}`}</span>
        ${btn('stage', '+', S.stage < (S.bosses[S.zone] ? D.STAGES : S.maxStage[S.zone]), 'data-d="1"')}</div>
      <div class="arena">
        <div class="fighter">${img('hero', '#8b93a6', null, 'big')}${bar(f.me, h.hp, 'green')}<small>Ilan · ${fmt(Math.max(0, f.me))} PV</small></div>
        <div class="vs">${danger ? '<span class="red">DANGER</span>' : 'VS'}</div>
        <div class="fighter">${img(f.foe.sprite, f.foe.color, null, f.foe.boss ? 'big boss' : 'big')}${bar(f.hp, f.foe.hp, 'redbar')}<small>${f.foe.name} · ${fmt(Math.max(0, f.hp))} PV</small></div>
      </div>
      <div class="log">${lastLog}</div>
      ${btn('auto', S.auto ? 'Avance automatique : OUI' : 'Avance automatique : NON', true, '', 'wide' + (S.auto ? ' on' : ''))}
    </section>
    <section class="card"><div class="row between"><span>ATQ <b>${fmt(h.atk)}</b></span><span>DÉF <b>${fmt(h.def)}</b></span><span>PV <b>${fmt(h.hp)}</b></span></div>
      <p class="muted">${G.isLegend(S) ? "Classe : Héritier d'Orvane (légendaire)" : 'Classe : Apprenti malchanceux'}<br>
      Butin ici : ${z.part}, recettes. Boss : ${z.core}.</p></section>`;
  }

  function combatTick() {
    const f = ensureFight(), h = G.heroStats(S);
    f.hp -= h.atk;
    if (f.hp <= 0) {
      const log = [];
      G.rewardKill(S, f.foe, Math.random, log);
      lastLog = `${f.foe.name} : +${fmt(f.foe.gold)} or`;
      log.forEach((l) => toast(l.text, l.type));
      fight = null;
      ensureFight();
      return;
    }
    f.me = Math.min(f.me, h.hp) - G.damageTaken(f.foe, h);
    if (f.me <= 0) {
      lastLog = `${f.foe.name} t'a mis au tapis. Forge de meilleures pièces.`;
      G.travel(S, S.zone, S.stage - 1);
      S.auto = false;
      fight = null;
    }
  }

  // ---- Forge ----
  function vForge() {
    if (forgeTier > S.maxZone) forgeTier = S.maxZone;
    const def = D.SLOTS[forgeSlot], c = G.cost(forgeSlot, forgeTier), t = D.TIERS[forgeTier];
    const known = S.recipes.includes(forgeSlot + forgeTier);
    const need = (have, n, label, where) =>
      `<li class="${have >= n ? 'ok' : 'ko'}"><span>${label}</span><b>${fmt(have)}/${n}</b>${have >= n ? '' : `<small>${where}</small>`}</li>`;
    const odds = G.qualityOdds(S, 0.65);
    const source = forgeSlot === 'arme' && forgeTier > 0
      ? `Vaincs le boss : ${D.ZONES[forgeTier - 1].name}.` : `Recette à trouver sur les monstres : ${D.ZONES[forgeTier].name}.`;
    const cur = G.equipped(S, forgeSlot);
    return `<section class="card">
      <div class="chips">${D.SLOT_KEYS.map((k) => btn('fslot', D.SLOTS[k].label, true, `data-v="${k}"`, k === forgeSlot ? 'on' : '')).join('')}</div>
      <div class="chips">${D.TIERS.map((x, i) => i <= S.maxZone ? btn('ftier', x.ore, true, `data-v="${i}"`, i === forgeTier ? 'on' : '') : '').join('')}</div>
      <div class="row">${itemImg(forgeSlot, forgeTier)}<div><b>${def.names[forgeTier]} ${D.SUFFIX[forgeTier]}</b><br>
        <small>${statLabel[def.stat]} de base ${fmt(def.base[forgeTier])}${cur ? ` · porté : ${fmt(G.itemStat(cur))}` : ''}</small></div></div>
      ${known ? `<ul class="needs">
          ${need(S.ores[c.oreTier], c.ore, 'Minerai : ' + t.ore, 'Onglet Mine')}
          ${c.part ? need(S.parts[c.partZone], c.part, D.ZONES[c.partZone].part, 'Chasse : ' + D.ZONES[c.partZone].name) : ''}
          ${c.core ? need(S.cores[c.coreZone], c.core, D.ZONES[c.coreZone].core, 'Boss : ' + D.ZONES[c.coreZone].name) : ''}
        </ul>
        <div class="odds">${odds.map((p, q) => p > 0 ? `<span style="color:${D.QUALITIES[q].color}">${D.QUALITIES[q].name} ${p < 0.01 ? '&lt;1' : Math.round(p * 100)}%</span>` : '').join('')}</div>
        <p class="muted">Chances pour une frappe correcte. Plus tu frappes juste, meilleures elles sont.</p>
        ${btn('forge', 'FORGER', G.canForge(S, forgeSlot, forgeTier), '', 'wide primary')}
        ${btn('quick', 'Forge rapide (qualité moindre)', G.canForge(S, forgeSlot, forgeTier), '', 'wide')}
        ${S.items.length >= G.BAG_SIZE ? '<p class="red">Sac plein : vends des objets.</p>' : ''}`
      : `<p class="muted">Recette inconnue. ${source}</p>`}
    </section>`;
  }

  function startMini() {
    mini = { slot: forgeSlot, tier: forgeTier, scores: [], pos: 0, dir: 1, target: 0.5, last: performance.now(), msg: 'Frappe quand le repère est dans la zone dorée.' };
    newTarget();
    drawModal();
    requestAnimationFrame(animMini);
  }
  function newTarget() { mini.target = 0.2 + Math.random() * 0.6; }
  function animMini(now) {
    if (!mini) return;
    const speed = 0.75 + mini.tier * 0.08 + mini.scores.length * 0.07;
    mini.pos += mini.dir * speed * Math.min(0.05, (now - mini.last) / 1000);
    mini.last = now;
    if (mini.pos >= 1) { mini.pos = 1; mini.dir = -1; }
    if (mini.pos <= 0) { mini.pos = 0; mini.dir = 1; }
    const c = $('#cursor');
    if (c) c.style.left = mini.pos * 100 + '%';
    requestAnimationFrame(animMini);
  }
  function strike() {
    const d = Math.abs(mini.pos - mini.target);
    const sc = d < 0.04 ? 1 : Math.max(0, 1 - (d - 0.04) / 0.2);
    mini.scores.push(sc);
    mini.msg = sc === 1 ? 'PARFAIT !' : sc > 0.6 ? 'Bien frappé.' : sc > 0 ? 'Bof…' : 'À côté !';
    if (mini.scores.length >= 5) {
      const perf = mini.scores.reduce((a, b) => a + b, 0) / 5;
      const { slot, tier } = mini;
      mini = null;
      finishForge(slot, tier, perf);
      return;
    }
    newTarget();
    drawModal();
  }
  function finishForge(slot, tier, perf) {
    const it = G.forge(S, slot, tier, perf);
    if (it) modals.unshift({ type: 'item', id: it.id, perf });
    refresh(true);
  }

  // ---- Mine ----
  function vMine() {
    return `<p class="muted pad">Touche un filon pour miner (+${G.tapYield(S)}). Les mineurs travaillent aussi quand le jeu est fermé (8 h max).</p>` +
      D.TIERS.map((t, i) => {
        if (!G.mineUnlocked(S, i)) return '';
        const c = G.minerCost(S, i);
        return `<section class="card row">
          <button class="vein" data-act="mine" data-v="${i}" aria-label="Miner ${t.ore}">${img('ore', t.color, t.light)}</button>
          <div class="grow"><b>${t.ore}</b> : ${fmt(S.ores[i])}<br><small>${S.miners[i]} mineur(s) · ${G.minerRate(S, i).toFixed(1).replace('.', ',')}/s</small></div>
          ${btn('miner', S.debtPaid ? `Mineur<br>${fmt(c)} or` : 'Mineurs après<br>la dette', S.debtPaid && S.gold >= c, `data-v="${i}"`)}</section>`;
      }).reverse().join('');
  }

  // ---- Équipement ----
  function itemRow(it) {
    const worn = G.isEquipped(S, it.id), u = G.upgradeInfo(it), stat = D.SLOTS[it.slot].stat;
    const cur = G.equipped(S, it.slot);
    const diff = !worn && cur ? G.itemStat(it) - G.itemStat(cur) : 0;
    return `<section class="card">
      <div class="row">${itemImg(it.slot, it.tier, it.q)}<div class="grow">
        <b style="color:${D.QUALITIES[it.q].color}">${G.itemName(it)}${it.plus ? ' +' + it.plus : ''}</b><br>
        <small>${D.QUALITIES[it.q].name} · ${statLabel[stat]} ${fmt(G.itemStat(it))}
        ${diff ? `<span class="${diff > 0 ? 'green-t' : 'red'}">(${diff > 0 ? '+' : ''}${fmt(diff)})</span>` : ''}${worn ? ' · <b>PORTÉ</b>' : ''}</small></div></div>
      <div class="actions">
        ${u ? btn('up', `Améliorer ${Math.round(u.chance * 100)} %<br><small>${fmt(u.gold)} or · ${u.ore} ${D.TIERS[it.tier].ore}${u.risk ? ' · risque −1' : ''}</small>`,
          S.gold >= u.gold && S.ores[it.tier] >= u.ore, `data-v="${it.id}"`) : '<span class="gold">Niveau max</span>'}
        ${worn ? '' : btn('equip', 'Porter', true, `data-v="${it.id}"`)}
        ${worn ? '' : btn('sell', `Vendre<br><small>${fmt(G.sellPrice(S, it))} or</small>`, true, `data-v="${it.id}"`)}
      </div></section>`;
  }
  function vBag() {
    const list = S.items.filter((i) => i.slot === bagSlot)
      .sort((a, b) => G.isEquipped(S, b.id) - G.isEquipped(S, a.id) || G.itemStat(b) - G.itemStat(a));
    return `<div class="chips pad">${D.SLOT_KEYS.map((k) => btn('bslot', D.SLOTS[k].label, true, `data-v="${k}"`, k === bagSlot ? 'on' : '')).join('')}</div>
      <div class="row between pad"><small>Sac ${S.items.length}/${G.BAG_SIZE}</small>${btn('junk', 'Vendre le bric-à-brac', S.items.length > 0)}</div>
      ${list.map(itemRow).join('') || '<p class="muted pad">Rien ici. Direction la forge.</p>'}`;
  }

  // ---- Monde ----
  function vWorld() {
    G.refreshOrders(S);
    const debt = S.debtPaid ? '' : `<section class="card"><h3>La dette</h3><p>Huissier Gaspard attend ${D.DEBT} pièces d'or.
      Les mineurs et les ateliers ouvrent après.</p>${btn('debt', 'Rembourser', S.gold >= D.DEBT, '', 'wide primary')}</section>`;
    const orders = S.orders.map((o) => {
      const cl = D.CLIENTS[o.client], can = G.orderCandidate(S, o);
      return `<section class="card"><div class="row">${itemImg(o.slot, o.tier, o.minQ)}<div class="grow"><b>${cl.name}</b><br><small>« ${cl.line} »</small></div></div>
        <p>${D.SLOTS[o.slot].names[o.tier]} ${D.SUFFIX[o.tier]}, <span style="color:${D.QUALITIES[o.minQ].color}">${D.QUALITIES[o.minQ].name}</span> ou mieux.<br>
        <span class="gold">${fmt(G.orderReward(S, o))} or</span> · +${o.rep} renom</p>
        <div class="actions">${btn('deliver', can ? 'Livrer' : 'Pas d’objet libre', !!can, `data-v="${o.id}"`, can ? 'primary' : '')}${btn('drop', 'Refuser', true, `data-v="${o.id}"`)}</div></section>`;
    }).join('');
    const works = !S.debtPaid ? '' : `<h3 class="pad">Ton atelier</h3>` + Object.entries(D.BUILDINGS).map(([k, b]) => {
      const lvl = S.buildings[k], c = G.buildingCost(S, k);
      return `<section class="card row"><div class="grow"><b>${b.name}</b> ${lvl}/${b.max}<br><small>${b.desc}</small></div>
        ${lvl >= b.max ? '<span class="gold">Max</span>' : btn('build', `${fmt(c)} or`, S.gold >= c, `data-v="${k}"`)}</section>`;
    }).join('');
    const rank = G.ranking(S);
    return `${debt}<h3 class="pad">Commandes (${S.ordersDone} livrées)</h3>${orders}${works}
      <section class="card"><h3>Classement de Satelle</h3><ol class="rank">${rank.map((r) =>
        `<li class="${r.me ? 'me' : ''}"><span>${r.name}</span><b>${fmt(r.score)}</b></li>`).join('')}</ol>
        <p class="muted">Ton score : puissance + renom × 20.</p></section>
      <div class="pad">${btn('reset', resetAsked ? 'Confirmer : tout effacer' : 'Recommencer à zéro', true, '', 'wide')}</div>`;
  }

  // ---- Fenêtres ----
  function toast(text, type) {
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = text;
    $('#toasts').appendChild(el);
    while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
    setTimeout(() => el.remove(), 3200);
  }
  function drawModal() {
    const box = $('#modal');
    const m = mini ? { type: 'mini' } : modals[0];
    if (!m) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    let html = '';
    if (m.type === 'mini') {
      html = `<h3>À l'enclume · coup ${mini.scores.length + 1}/5</h3>
        ${itemImg(mini.slot, mini.tier)}
        <div class="gauge"><div class="target" style="left:${(mini.target - 0.14) * 100}%"></div><div class="perfect" style="left:${(mini.target - 0.04) * 100}%"></div><div id="cursor" style="left:${mini.pos * 100}%"></div></div>
        <p>${mini.msg}</p><button class="btn wide primary strike" data-act="strike">FRAPPER</button>
        <button class="btn wide" data-act="cancel">Ranger le marteau</button>`;
    } else if (m.type === 'item') {
      const it = G.itemById(S, m.id), q = D.QUALITIES[it.q];
      html = `<h3 style="color:${q.color}">${q.name} !</h3>${itemImg(it.slot, it.tier, it.q)}
        <p><b>${G.itemName(it)}</b><br>${statLabel[D.SLOTS[it.slot].stat]} ${fmt(G.itemStat(it))}<br><small>Frappe : ${Math.round(m.perf * 100)} %</small></p>
        ${G.isEquipped(S, it.id) ? '<p class="muted">Déjà porté.</p>' : `<button class="btn wide primary" data-act="equipclose" data-v="${it.id}">Porter</button>`}
        <button class="btn wide" data-act="close">Continuer</button>`;
    } else if (m.type === 'story') {
      html = `<h3>${m.title}</h3>${m.lines.map(([who, line]) => `<p class="line"><b>${who}</b><br>${line}</p>`).join('')}
        <button class="btn wide primary" data-act="close">Continuer</button>`;
    } else if (m.type === 'offline') {
      const r = m.r;
      html = `<h3>Pendant ton absence</h3><p>${Math.floor(r.sec / 3600)} h ${Math.floor((r.sec % 3600) / 60)} min</p>
        <p class="gold">+${fmt(r.gold)} or</p><p>+${fmt(r.parts)} ${D.ZONES[r.zone].part}<br>${r.ores.map((n, i) => n ? `+${fmt(n)} ${D.TIERS[i].ore}` : '').filter(Boolean).join('<br>')}</p>
        <button class="btn wide primary" data-act="close">Encaisser</button>`;
    }
    box.innerHTML = `<div class="panel">${html}</div>`;
  }

  function story() {
    const done = G.checkChapter(S);
    if (done) {
      toast(`Chapitre terminé : ${done.title}${done.reward ? ` (+${fmt(done.reward)} or)` : ''}`, 'zone');
      if (S.chapter >= D.CHAPTERS.length && !S.ended) { S.ended = true; modals.push({ type: 'story', title: 'Épilogue', lines: D.ENDING }); }
    }
    const ch = D.CHAPTERS[S.chapter];
    if (ch && S.seenIntro < S.chapter) {
      S.seenIntro = S.chapter;
      modals.push({ type: 'story', title: `Chapitre ${S.chapter + 1} · ${ch.title}`, lines: ch.intro });
    }
  }

  const TABS = [['aventure', 'Aventure', vAdventure], ['forge', 'Forge', vForge], ['mine', 'Mine', vMine], ['sac', 'Équipement', vBag], ['monde', 'Monde', vWorld]];
  function refresh(modalToo) {
    const before = modals.length;
    story();
    paint($('#top'), header());
    paint($('#view'), TABS.find((t) => t[0] === tab)[2]());
    paint($('#tabs'), TABS.map(([k, label]) => btn('tab', label, true, `data-v="${k}"`, k === tab ? 'on' : '')).join(''));
    if (!mini && (modalToo || before === 0 && modals.length > 0)) drawModal();
  }

  const ACTIONS = {
    tab: (v) => { tab = v; resetAsked = false; $('#view').scrollTop = 0; },
    zone: (v, d) => { G.travel(S, S.zone + d, d > 0 ? 1 : D.STAGES); fight = null; },
    stage: (v, d) => { S.auto = false; G.travel(S, S.zone, S.stage + d); fight = null; },
    auto: () => { S.auto = !S.auto; },
    fslot: (v) => { forgeSlot = v; },
    ftier: (v) => { forgeTier = +v; },
    forge: () => { if (G.canForge(S, forgeSlot, forgeTier)) startMini(); },
    quick: () => finishForge(forgeSlot, forgeTier, 0.3),
    strike: () => strike(),
    cancel: () => { mini = null; drawModal(); },
    close: () => { modals.shift(); drawModal(); },
    equip: (v) => { G.equip(S, +v); fight = null; },
    equipclose: (v) => { G.equip(S, +v); fight = null; modals.shift(); drawModal(); },
    mine: (v) => { G.mine(S, +v); },
    miner: (v) => { G.hireMiner(S, +v); },
    bslot: (v) => { bagSlot = v; },
    up: (v) => {
      const r = G.upgrade(S, +v);
      if (r) toast(r.ok ? `Amélioration réussie : +${r.plus}` : r.lost ? `Échec : retour à +${r.plus}` : 'Échec, rien de perdu', r.ok ? 'recipe' : 'bad');
    },
    sell: (v) => { G.sell(S, +v); },
    junk: () => { const r = G.sellJunk(S); toast(r.n ? `${r.n} objet(s) vendu(s) : +${fmt(r.total)} or` : 'Rien à jeter.'); },
    debt: () => { if (G.payDebt(S)) toast('Dette remboursée !', 'zone'); },
    deliver: (v) => { G.deliver(S, +v); },
    drop: (v) => { G.dropOrder(S, +v); },
    build: (v) => { G.build(S, v); },
    reset: () => {
      if (!resetAsked) { resetAsked = true; return; }
      resetAsked = false; S = G.newState(); fight = null; modals.length = 0; tab = 'aventure'; lastLog = 'Au travail.'; drawModal();
    },
  };
  function run(el) {
    ACTIONS[el.dataset.act](el.dataset.v, Number(el.dataset.d || 0));
    refresh(false);
    save();
  }
  // La frappe réagit à l'appui (timing précis) ; le reste au clic.
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-act="strike"]');
    if (el && mini) { e.preventDefault(); run(el); }
  });
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    if (el.dataset.act === 'strike') { if (e.detail === 0 && mini) run(el); return; } // clavier
    run(el);
  });

  function welcomeBack() {
    const r = G.offline(S);
    if (r) { modals.push({ type: 'offline', r }); fight = null; }
  }
  let ticks = 0;
  setInterval(() => {
    if (document.hidden) return;
    combatTick();
    G.tickMines(S, 1);
    refresh(false);
    if (++ticks % 5 === 0) save();
  }, 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
    else { welcomeBack(); refresh(true); }
  });
  window.addEventListener('pagehide', () => { if (!document.hidden) save(); });

  welcomeBack();
  refresh(true);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();

// Relicfall entry point: wires state, map, combat and rendering into one run.
// Screens: title → map → combat/reward/shop/rest/event → victory or defeat.
import { REWARD_POOL, RELICS } from './cards.js';
import { newRun, shuffle, healPlayer, gainGold, hasRelic, pushLog } from './state.js';
import { generateMap, nodeById } from './map.js';
import { startCombat, playCard, endTurn, combatRewardGold, livingEnemies } from './combat.js';
import { spawnEnemy, rollIntent } from './enemies.js';
import * as view from './render.js';
import { bindKeyboard, bindClicks } from './input.js';
import * as sfx from './audio.js';

const app = document.getElementById('app');
let G = newRun(Math.floor(Math.random() * 900000) + 100000);

function render() {
  let html = '<div class="waterline"></div>';
  if (G.screen === 'title') html += view.renderTitle(G);
  else if (G.screen === 'map') html += view.renderMap(G);
  else if (G.screen === 'combat') html += view.renderCombat(G);
  else if (G.screen === 'reward') html += view.renderReward(G);
  else if (G.screen === 'shop') html += view.renderShop(G);
  else if (G.screen === 'rest') html += view.renderRest(G);
  else if (G.screen === 'event') html += view.renderEvent(G);
  else if (G.screen === 'victory') html += view.renderEnd(G, true);
  else if (G.screen === 'defeat') html += view.renderEnd(G, false);
  if (G.showDeck) html += view.renderDeckOverlay(G);
  app.innerHTML = html;
  G.floaters = [];
}
function randomRewardCards(count) {
  const pool = shuffle(REWARD_POOL, G.rng);
  // Weight the offer: one card is often uncommon or rare, the rest plain.
  return pool.slice(0, count).map((id) => ({ id, up: G.rng() < 0.12 }));
}
function unownedRelic() {
  const left = RELICS.filter((r) => !G.relics.includes(r.id));
  return left.length ? left[Math.floor(G.rng() * left.length)].id : null;
}
function grantRelic(id) {
  if (!id || G.relics.includes(id)) return;
  G.relics.push(id);
  if (id === 'ropebelt') { G.maxHp += 12; healPlayer(G, 12); }
}
function beginRun() {
  const seed = G.seed;
  G = newRun(seed);
  G.map = generateMap(G.rng);
  G.screen = 'map';
  sfx.playBell();
  render();
}
function enterNode(id) {
  const node = nodeById(G.map, id);
  G.currentNode = id;
  G.visited.add(id);
  G.floor = node.row + 1;
  G.message = '';
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    G.log = [];
    startCombat(G, node.type);
  } else if (node.type === 'shop') {
    const prices = { common: 50, uncommon: 75, rare: 150 };
    G.shop = {
      cards: randomRewardCards(3).map((held) => ({
        held, sold: false,
        price: prices[held.id ? (Math.random() < 0.5 ? 'common' : 'uncommon') : 'common'] + Math.floor(G.rng() * 20),
      })),
      relic: unownedRelic(), relicPrice: 160, relicSold: false, removed: false,
    };
    G.screen = 'shop';
  } else if (node.type === 'rest') {
    G.screen = 'rest';
  } else if (node.type === 'treasure') {
    const relic = unownedRelic();
    grantRelic(relic);
    G.event = {
      icon: '💎', title: 'A Relic in the Silt',
      text: relic ? 'Half-buried in black silt, something old still hums with the tower\'s first tolling. You take it.'
                  : 'The niche is empty but for silt and a smell of candle wax.',
      choices: [{ label: 'Pocket it and climb', hint: relic ? 'A new relic joins your belt' : 'Onward', run: () => backToMap() }],
    };
    G.screen = 'event';
  } else {
    G.event = rollEvent();
    G.screen = 'event';
  }
  render();
}
function rollEvent() {
  const events = [
    { icon:'🪙', title:'A Drowned Offering Bowl', text:'Coins glint under green water. The bowl is heavier than it looks, and something below is holding its breath.',
      choices:[
        { label:'Scoop the coins', hint:'Gain 60 gold, lose 6 HP', run: () => { gainGold(G, 60); G.hp -= 6; G.message = 'Cold fingers brush yours. +60 gold, -6 HP.'; finishEvent(); } },
        { label:'Leave an offering', hint:'Lose 30 gold, heal 14 HP', run: () => { G.gold = Math.max(0, G.gold - 30); healPlayer(G, 14); G.message = 'The water warms, briefly. Healed 14 HP.'; finishEvent(); } },
        { label:'Walk away', hint:'Nothing happens', run: () => backToMap() } ] },
    { icon:'📜', title:'A Waterlogged Hymnal', text:'One page is still legible: a verse for striking, a verse for enduring. The ink runs as you read.',
      choices:[
        { label:'Learn the striking verse', hint:'Upgrade a random attack card', run: () => { upgradeRandom('attack'); G.message = 'The verse settles into your hands.'; finishEvent(); } },
        { label:'Learn the enduring verse', hint:'Upgrade a random skill card', run: () => { upgradeRandom('skill'); G.message = 'Your shoulders remember old stone.'; finishEvent(); } } ] },
    { icon:'🕳️', title:'A Crack in the Stair', text:'Below the crack, a cache glitters. The drop is short; the climb back is the question.',
      choices:[
        { label:'Drop down', hint:'Gain a random card, lose 8 HP', run: () => { G.deck.push(randomRewardCards(1)[0]); G.hp -= 8; G.message = 'You climb back scratched, card in teeth.'; finishEvent(); } },
        { label:'Stay on the stair', hint:'Heal 8 HP', run: () => { healPlayer(G, 8); G.message = 'A breather above the waterline.'; finishEvent(); } } ] },
  ];
  return events[Math.floor(G.rng() * events.length)];
}
function upgradeRandom(type) {
  const candidates = G.deck.filter((c) => !c.up);
  const pick = candidates[Math.floor(G.rng() * candidates.length)];
  if (pick) pick.up = true;
}
function finishEvent() {
  if (G.hp <= 0) { G.screen = 'defeat'; sfx.playDefeat(); render(); return; }
  G.event = { ...G.event, choices: [{ label: 'Climb on →', hint: 'Back to the map', run: () => backToMap() }] };
  render();
}
function backToMap() {
  G.screen = 'map';
  G.message = '';
  render();
}
function afterCombat() {
  const C = G.combat;
  if (!C.won) {
    G.screen = 'defeat';
    sfx.playDefeat();
    render();
    return;
  }
  if (C.kind === 'boss') {
    G.screen = 'victory';
    sfx.playVictory();
    render();
    return;
  }
  if (C.kind === 'elite') G.stats.elites += 1; else G.stats.battles += 1;
  if (hasRelic(G, 'coral')) healPlayer(G, 6);
  const gold = gainGold(G, combatRewardGold(G));
  const relic = C.kind === 'elite' ? unownedRelic() : null;
  grantRelic(relic);
  G.reward = { gold, cards: randomRewardCards(3), relic };
  G.screen = 'reward';
  sfx.playCoin();
  render();
}
function maybeFinishCombat() {
  if (G.screen === 'combat' && G.combat && G.combat.over) {
    render();
    setTimeout(afterCombat, 650);
    return true;
  }
  return false;
}
function handle(action) {
  const { type, id } = action;
  if (type === 'toggle-deck') { G.showDeck = !G.showDeck; render(); return; }
  if (type === 'close-overlay' || type === 'deck-close') { G.showDeck = false; render(); return; }
  if (type === 'deck') { G.showDeck = true; render(); return; }
  if (G.showDeck) return;
  if (type === 'start' || (type === 'confirm' && G.screen === 'title')) { beginRun(); return; }
  if (type === 'restart' || (type === 'confirm' && (G.screen === 'victory' || G.screen === 'defeat'))) {
    G = newRun(Math.floor(Math.random() * 900000) + 100000);
    beginRun();
    return;
  }
  if (type === 'node' && G.screen === 'map') { enterNode(id); return; }
  if (type === 'target' && G.screen === 'combat') { G.combat.selectedTarget = Number(id); render(); return; }
  if ((type === 'play' || type === 'play-index') && G.screen === 'combat') {
    const index = type === 'play' ? Number(id) : action.index;
    if (playCard(G, index, G.combat.selectedTarget)) {
      app.classList.remove('shake'); void app.offsetWidth; app.classList.add('shake');
    }
    if (!maybeFinishCombat()) render();
    return;
  }
  if ((type === 'endturn' || type === 'end-turn') && G.screen === 'combat') {
    endTurn(G);
    if (!maybeFinishCombat()) render();
    return;
  }
  if (type === 'reward-card' && G.screen === 'reward') {
    G.deck.push(G.reward.cards[Number(id)]);
    backToMap();
    return;
  }
  if (type === 'reward-skip') { backToMap(); return; }
  if (type === 'shop-card' && G.screen === 'shop') {
    const item = G.shop.cards[Number(id)];
    if (!item.sold && G.gold >= item.price) {
      G.gold -= item.price; item.sold = true; G.deck.push(item.held); sfx.playCoin();
    }
    render(); return;
  }
  if (type === 'shop-relic' && G.screen === 'shop') {
    if (!G.shop.relicSold && G.gold >= G.shop.relicPrice) {
      G.gold -= G.shop.relicPrice; G.shop.relicSold = true; grantRelic(G.shop.relic); sfx.playBell();
    }
    render(); return;
  }
  if (type === 'shop-remove' && G.screen === 'shop') {
    if (!G.shop.removed && G.gold >= 75 && G.deck.length > 5) {
      G.gold -= 75; G.shop.removed = true;
      const idx = G.deck.findIndex((c) => !c.up);
      if (idx >= 0) G.deck.splice(idx, 1);
    }
    render(); return;
  }
  if (type === 'leave') { backToMap(); return; }
  if (type === 'rest-heal' && G.screen === 'rest') {
    healPlayer(G, Math.round(G.maxHp * 0.3)); sfx.playHeal(); backToMap(); return;
  }
  if (type === 'rest-upgrade' && G.screen === 'rest') {
    G.deck[Number(id)].up = true; sfx.playBell(); backToMap(); return;
  }
  if (type === 'event' && G.screen === 'event') {
    G.event.choices[Number(id)].run();
    return;
  }
}
bindClicks(app, handle);
bindKeyboard(handle);

// Screenshot staging: #shot=combat|map|reward|title builds a real mid-run state
// through the same systems a player uses, so renders show the true game.
function stageShot(kind) {
  G = newRun(424242);
  G.map = generateMap(G.rng);
  if (kind === 'title') { G.screen = 'title'; render(); return; }
  G.hp = 56; G.gold = 137; G.floor = 4;
  G.deck.push({ id:'anchor', up:true }, { id:'choir', up:false }, { id:'peal', up:false }, { id:'wax', up:false });
  G.relics = ['brasskey', 'tideglass', 'coral'];
  G.currentNode = G.map.rows[2][1].id;
  G.visited = new Set([G.map.rows[0][1].id, G.map.rows[1][2].id, G.map.rows[2][1].id]);
  if (kind === 'map') { G.screen = 'map'; render(); return; }
  if (kind === 'reward') {
    G.reward = { gold: 64, cards: [{ id:'cathedral', up:false }, { id:'echo', up:false }, { id:'undertow', up:true }], relic: 'ember' };
    G.screen = 'reward'; render(); return;
  }
  // combat: an elite-grade pair with telegraphed intents and a full hand
  G.log = [];
  startCombat(G, 'elite');
  const C = G.combat;
  C.enemies = [spawnEnemy('crab', 4, G.rng), spawnEnemy('wraith', 4, G.rng)];
  C.enemies.forEach(rollIntent);
  C.enemies[0].hp -= 13; C.enemies[0].vuln = 2; C.enemies[0].poison = 3;
  C.enemies[1].hp -= 6;
  C.block = 9; C.energy = 3;
  C.hand = [
    { id:'anchor', up:true }, { id:'peal', up:false }, { id:'wax', up:false },
    { id:'crack', up:false }, { id:'tide', up:false },
  ];
  C.drawPile = G.deck.slice(0, 7).map((c) => ({ ...c }));
  C.discardPile = [{ id:'toll', up:false }, { id:'brace', up:false }, { id:'lantern', up:false }];
  G.log = ['Played <b>Toll the Bell</b> — the crab shell rings.', 'Turn 1: draw 6, energy 3.', 'Enemies surface: Reliquary Crab, Bell Wraith.'];
  render();
}
const shot = new URLSearchParams(location.hash.slice(1)).get('shot');
if (shot) stageShot(shot); else render();

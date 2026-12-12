// Combat engine: turns, energy, piles, intents and statuses. Pure state
// changes plus log/floater notes; the renderer decides how it all looks.
import { cardById, upgradedFx } from './cards.js';
import { ENCOUNTERS, spawnEnemy, rollIntent } from './enemies.js';
import { shuffle, hasRelic, pushLog, addFloater, healPlayer } from './state.js';
import * as sfx from './audio.js';

export function startCombat(G, kind) {
  const options = ENCOUNTERS[kind];
  const group = options[Math.floor(G.rng() * options.length)];
  const enemies = group.map((id) => spawnEnemy(id, G.floor + 1, G.rng));
  G.combat = {
    kind, enemies, turn: 0, energy: 3, maxEnergy: 3,
    drawPile: shuffle(G.deck.map((c) => ({ ...c })), G.rng),
    hand: [], discardPile: [], exhaustPile: [],
    block: hasRelic(G, 'brasskey') ? 6 : 0,
    str: hasRelic(G, 'clapper') ? 1 : 0,
    vuln: 0, weak: 0, powers: [], cardsThisTurn: 0, nextBonus: 0,
    selectedTarget: 0, over: false, won: false,
  };
  enemies.forEach(rollIntent);
  pushLog(G, kind === 'boss' ? 'The Drowned Bell wakes.' : `Enemies surface: ${enemies.map((e) => e.name).join(', ')}.`);
  beginPlayerTurn(G, true);
  G.screen = 'combat';
}
export function drawCards(G, count) {
  const C = G.combat;
  for (let i = 0; i < count; i++) {
    if (C.hand.length >= 10) return;
    if (!C.drawPile.length) {
      if (!C.discardPile.length) return;
      C.drawPile = shuffle(C.discardPile, G.rng);
      C.discardPile = [];
      pushLog(G, 'Discard pile shuffled into the deck.');
    }
    C.hand.push(C.drawPile.pop());
  }
}
function beginPlayerTurn(G, first = false) {
  const C = G.combat;
  C.turn += 1;
  C.cardsThisTurn = 0;
  if (!first) C.block = 0;
  C.energy = C.maxEnergy + (first && hasRelic(G, 'ember') ? 1 : 0);
  if (C.powers.includes('choir')) C.block += 3;
  const draw = 5 + (first && hasRelic(G, 'tideglass') ? 1 : 0) + (C.powers.includes('vigil') ? 1 : 0);
  drawCards(G, draw);
  pushLog(G, `Turn ${C.turn}: draw ${draw}, energy ${C.energy}.`);
}
function damageEnemy(G, enemy, raw) {
  const C = G.combat;
  let amount = raw + C.str + C.nextBonus;
  C.nextBonus = 0;
  if (enemy.vuln > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  G.stats.damageDealt += dealt;
  const idx = C.enemies.indexOf(enemy);
  addFloater(G, dealt > 0 ? `-${dealt}` : 'BLOCKED', 68 + idx * 13, 34);
  return dealt;
}
function damagePlayer(G, raw, source) {
  const C = G.combat;
  let amount = raw;
  if (C.vuln > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(C.block, amount);
  C.block -= blocked;
  const dealt = amount - blocked;
  G.hp -= dealt;
  addFloater(G, dealt > 0 ? `-${dealt}` : 'BLOCKED', 13, 36);
  if (dealt > 0) sfx.playHurt();
  if (source && hasRelic(G, 'barnacle') && source.hp > 0) {
    source.hp -= 2;
    pushLog(G, `Barnacle Plate bites ${source.name} for 2.`);
  }
  return dealt;
}
export function livingEnemies(G) { return G.combat.enemies.filter((e) => e.hp > 0); }
function checkCombatEnd(G) {
  const C = G.combat;
  if (G.hp <= 0) { C.over = true; C.won = false; return true; }
  if (!livingEnemies(G).length) { C.over = true; C.won = true; return true; }
  return false;
}
export function playCard(G, handIndex, targetIndex) {
  const C = G.combat;
  if (!C || C.over) return false;
  const held = C.hand[handIndex];
  if (!held) return false;
  const card = cardById(held.id);
  if (card.cost > C.energy) { pushLog(G, `Not enough energy for ${card.name}.`); return false; }
  const targets = livingEnemies(G);
  const target = targets.includes(C.enemies[targetIndex]) ? C.enemies[targetIndex] : targets[0];
  C.energy -= card.cost;
  C.hand.splice(handIndex, 1);
  C.cardsThisTurn += 1;
  G.stats.cardsPlayed += 1;
  const fx = held.up ? upgradedFx(card) : card.fx;
  sfx.playCard();
  pushLog(G, `Played <b>${card.name}${held.up ? '+' : ''}</b>.`);
  if (fx.power) {
    if (!C.powers.includes(fx.power)) C.powers.push(fx.power);
    if (fx.str) C.str += fx.str;
    sfx.playBell();
  }
  if (fx.block) { C.block += fx.block; addFloater(G, `+${fx.block} 🛡️`, 13, 30, 'blockf'); sfx.playBlock(); }
  if (fx.heal) { const healed = healPlayer(G, fx.heal); addFloater(G, `+${healed} HP`, 13, 26, 'heal'); sfx.playHeal(); }
  if (fx.cleanse) { C.weak = 0; C.vuln = 0; }
  if (fx.nextBonus) C.nextBonus += fx.nextBonus;
  if (fx.energy) C.energy += fx.energy;
  if (fx.dmg) {
    sfx.playHit();
    const victims = fx.all ? livingEnemies(G) : [target].filter(Boolean);
    for (const victim of victims) {
      const hits = fx.hits || 1;
      for (let h = 0; h < hits && victim.hp > 0; h++) damageEnemy(G, victim, fx.dmg);
      if (fx.intentBonus && victim.intent && victim.intent.kind === 'attack' && victim.hp > 0) {
        damageEnemy(G, victim, fx.intentBonus);
      }
      if (fx.killEnergy && victim.hp <= 0) { C.energy += fx.killEnergy; pushLog(G, 'Harpoon line pays out: +1 Energy.'); }
    }
  }
  const statusTargets = fx.all ? livingEnemies(G) : [target].filter((e) => e && e.hp > 0);
  for (const victim of statusTargets) {
    if (fx.vuln) victim.vuln += fx.vuln;
    if (fx.weak) victim.weak += fx.weak;
    if (fx.poison) victim.poison += fx.poison;
    if (fx.doublePoison) victim.poison *= 2;
  }
  if (fx.dredge && C.discardPile.length) {
    C.hand.push(C.discardPile.pop());
    pushLog(G, 'Dredged a card back into hand.');
  }
  if (fx.draw) drawCards(G, fx.draw);
  if (C.powers.includes('echo') && C.cardsThisTurn % 3 === 0) {
    const alive = livingEnemies(G);
    if (alive.length) {
      const victim = alive[Math.floor(G.rng() * alive.length)];
      damageEnemy(G, victim, 8);
      pushLog(G, `Echo Chamber tolls on ${victim.name} for 8.`);
    }
  }
  if (card.type === 'power' || fx.exhaust) C.exhaustPile.push(held);
  else C.discardPile.push(held);
  checkCombatEnd(G);
  return true;
}
export function endTurn(G) {
  const C = G.combat;
  if (!C || C.over) return;
  C.discardPile.push(...C.hand);
  C.hand = [];
  for (const enemy of livingEnemies(G)) {
    if (enemy.poison > 0) {
      enemy.hp -= enemy.poison;
      addFloater(G, `☠️-${enemy.poison}`, 68 + C.enemies.indexOf(enemy) * 13, 30);
      enemy.poison = Math.max(0, enemy.poison - 1);
      if (enemy.hp <= 0) { pushLog(G, `${enemy.name} succumbs to poison.`); continue; }
    }
    enemy.block = 0;
    const move = enemy.intent;
    if (!move) continue;
    if (move.kind === 'attack') {
      const hits = move.hits || 1;
      for (let h = 0; h < hits && G.hp > 0; h++) {
        let amount = move.amount + enemy.str;
        if (enemy.weak > 0) amount = Math.floor(amount * 0.75);
        const dealt = damagePlayer(G, amount, enemy);
        pushLog(G, `${enemy.name} ${move.label}: ${dealt} damage through.`);
      }
    } else if (move.kind === 'block') {
      enemy.block += move.amount;
      pushLog(G, `${enemy.name} gains ${move.amount} Block.`);
    } else if (move.kind === 'buff') {
      enemy.str += move.str;
      pushLog(G, `${enemy.name} gains ${move.str} Strength.`);
      sfx.playBell();
    } else if (move.kind === 'debuff') {
      if (move.weak) C.weak += move.weak;
      if (move.vuln) C.vuln += move.vuln;
      pushLog(G, `${enemy.name}: ${move.label} settles on you.`);
    }
    if (checkCombatEnd(G)) return;
  }
  if (checkCombatEnd(G)) return;
  // Statuses tick down at the end of the round they were suffered through.
  for (const enemy of C.enemies) {
    enemy.vuln = Math.max(0, enemy.vuln - 1);
    enemy.weak = Math.max(0, enemy.weak - 1);
  }
  C.vuln = Math.max(0, C.vuln - 1);
  C.weak = Math.max(0, C.weak - 1);
  livingEnemies(G).forEach(rollIntent);
  beginPlayerTurn(G);
}
export function combatRewardGold(G) {
  const kind = G.combat.kind;
  if (kind === 'boss') return 120;
  if (kind === 'elite') return 55 + Math.floor(G.rng() * 25);
  return 20 + Math.floor(G.rng() * 18);
}

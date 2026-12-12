// Run state for Relicfall plus the seeded random generator every system shares.
// One seed per run: the same seed always floods the tower the same way.
import { STARTER_DECK } from './cards.js';

export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export function newRun(seed) {
  return {
    seed, rng: makeRng(seed), screen: 'title',
    hp: 74, maxHp: 74, gold: 99, floor: 0,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: ['brasskey'],
    map: null, currentNode: null, visited: new Set(),
    combat: null, reward: null, shop: null, event: null,
    log: [], floaters: [], showDeck: false,
    stats: { battles: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0 },
    message: '',
  };
}
export function hasRelic(G, id) { return G.relics.includes(id); }
export function pushLog(G, line) {
  G.log.unshift(line);
  if (G.log.length > 6) G.log.length = 6;
}
export function addFloater(G, text, x, y, cls = '') {
  G.floaters.push({ text, x, y, cls, id: Math.random().toString(36).slice(2) });
  if (G.floaters.length > 14) G.floaters.shift();
}
export function healPlayer(G, amount) {
  const before = G.hp;
  G.hp = Math.min(G.maxHp, G.hp + amount);
  return G.hp - before;
}
export function gainGold(G, amount) {
  const total = hasRelic(G, 'pearl') ? Math.round(amount * 1.25) : amount;
  G.gold += total;
  G.stats.goldEarned += total;
  return total;
}

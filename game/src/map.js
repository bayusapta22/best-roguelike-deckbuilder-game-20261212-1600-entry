// The flooded tower as a branching map of rooms: eight floors of choices,
// then the boss chamber where the run ends one way or the other.
import { shuffle } from './state.js';

export const NODE_META = {
  battle: { icon:'⚔️', label:'Battle' },
  elite: { icon:'👹', label:'Elite' },
  rest: { icon:'🕯️', label:'Rest' },
  shop: { icon:'🪙', label:'Shop' },
  event: { icon:'❓', label:'Event' },
  treasure: { icon:'💎', label:'Relic' },
  boss: { icon:'🔔', label:'THE BELL' },
};
export function generateMap(rng) {
  const rows = [];
  const plan = [
    ['battle','battle','battle'],
    ['battle','event','battle','shop'],
    ['battle','elite','rest','battle'],
    ['event','battle','treasure','battle'],
    ['rest','battle','elite','shop'],
    ['battle','event','battle','rest'],
    ['elite','battle','shop','battle'],
    ['rest','rest','event'],
  ];
  plan.forEach((types, row) => {
    const shuffled = shuffle(types, rng);
    const nodes = shuffled.map((type, i) => ({
      id: `r${row}n${i}`, row, type,
      x: ((i + 0.5) / shuffled.length) * 100 + (rng() * 6 - 3),
      y: 93 - row * 11.2,
      next: [],
    }));
    rows.push(nodes);
  });
  const boss = { id:'boss', row:8, type:'boss', x:50, y:3.5, next:[] };
  rows.push([boss]);
  // Edges climb to the nearest rooms above, so paths braid but never teleport.
  for (let r = 0; r < rows.length - 1; r++) {
    for (const node of rows[r]) {
      const above = [...rows[r + 1]].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      const links = above.slice(0, 2).filter((n) => Math.abs(n.x - node.x) < 42);
      node.next = (links.length ? links : [above[0]]).map((n) => n.id);
    }
    // Guarantee every room above is reachable from somewhere below.
    for (const up of rows[r + 1]) {
      if (!rows[r].some((n) => n.next.includes(up.id))) {
        const nearest = [...rows[r]].sort((a, b) => Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        nearest.next.push(up.id);
      }
    }
  }
  return { rows, bossId: 'boss' };
}
export function allNodes(map) { return map.rows.flat(); }
export function nodeById(map, id) { return allNodes(map).find((n) => n.id === id); }
export function availableNodes(G) {
  if (!G.currentNode) return G.map.rows[0];
  const here = nodeById(G.map, G.currentNode);
  return here.next.map((id) => nodeById(G.map, id));
}

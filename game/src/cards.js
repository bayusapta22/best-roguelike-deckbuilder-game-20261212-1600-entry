// Card pool for Relicfall: 26 original cards across attack, skill and power.
// fx is a plain effect recipe the combat engine interprets, so cards stay data.
export const CARDS = [
  { id:'toll', name:'Toll the Bell', cost:1, type:'attack', rarity:'starter', icon:'🔔', text:'Deal 6 damage.', fx:{ dmg:6 } },
  { id:'brace', name:'Brace the Door', cost:1, type:'skill', rarity:'starter', icon:'🛡️', text:'Gain 5 Block.', fx:{ block:5 } },
  { id:'lantern', name:'Lantern Swing', cost:1, type:'attack', rarity:'common', icon:'🏮', text:'Deal 8 damage. Apply 1 Weak.', fx:{ dmg:8, weak:1 } },
  { id:'rope', name:'Haul the Rope', cost:0, type:'skill', rarity:'common', icon:'🪢', text:'Draw 2 cards.', fx:{ draw:2 } },
  { id:'splash', name:'Bilge Splash', cost:1, type:'attack', rarity:'common', icon:'🌊', text:'Deal 5 damage to ALL enemies.', fx:{ dmg:5, all:true } },
  { id:'oil', name:'Lamp Oil', cost:1, type:'skill', rarity:'common', icon:'🫙', text:'Apply 4 Poison. Exhaust.', fx:{ poison:4, exhaust:true } },
  { id:'anchor', name:'Drop Anchor', cost:2, type:'attack', rarity:'uncommon', icon:'⚓', text:'Deal 16 damage. Gain 6 Block.', fx:{ dmg:16, block:6 } },
  { id:'choir', name:'Drowned Choir', cost:1, type:'power', rarity:'uncommon', icon:'🎵', text:'At the start of your turn, gain 3 Block.', fx:{ power:'choir' } },
  { id:'peal', name:'Triple Peal', cost:1, type:'attack', rarity:'common', icon:'🎶', text:'Deal 3 damage 3 times.', fx:{ dmg:3, hits:3 } },
  { id:'wax', name:'Wax Seal', cost:1, type:'skill', rarity:'common', icon:'🕯️', text:'Gain 8 Block. Draw 1 card.', fx:{ block:8, draw:1 } },
  { id:'crack', name:'Crack the Hull', cost:1, type:'attack', rarity:'common', icon:'🪓', text:'Deal 7 damage. Apply 2 Vulnerable.', fx:{ dmg:7, vuln:2 } },
  { id:'tide', name:'Second Tide', cost:0, type:'skill', rarity:'uncommon', icon:'🌀', text:'Gain 1 Energy. Draw 1 card. Exhaust.', fx:{ energy:1, draw:1, exhaust:true } },
  { id:'keel', name:'Iron Keel', cost:2, type:'skill', rarity:'uncommon', icon:'🚢', text:'Gain 14 Block.', fx:{ block:14 } },
  { id:'harpoon', name:'Harpoon Line', cost:1, type:'attack', rarity:'common', icon:'🎣', text:'Deal 9 damage. If it kills, gain 1 Energy.', fx:{ dmg:9, killEnergy:1 } },
  { id:'salt', name:'Salt in the Wound', cost:1, type:'attack', rarity:'uncommon', icon:'🧂', text:'Deal 6 damage. Double the target Poison.', fx:{ dmg:6, doublePoison:true } },
  { id:'vigil', name:'Keeper Vigil', cost:2, type:'power', rarity:'rare', icon:'👁️', text:'Gain 2 Strength. Draw 1 extra card each turn.', fx:{ power:'vigil', str:2 } },
  { id:'undertow', name:'Undertow', cost:2, type:'attack', rarity:'uncommon', icon:'🦑', text:'Deal 11 damage to ALL enemies. Apply 1 Weak to all.', fx:{ dmg:11, all:true, weak:1 } },
  { id:'mending', name:'Mend the Net', cost:1, type:'skill', rarity:'common', icon:'🪡', text:'Heal 4 HP. Gain 4 Block.', fx:{ heal:4, block:4 } },
  { id:'gale', name:'Bell Gale', cost:0, type:'attack', rarity:'common', icon:'💨', text:'Deal 4 damage. Draw 1 card.', fx:{ dmg:4, draw:1 } },
  { id:'cathedral', name:'Sunken Cathedral', cost:3, type:'attack', rarity:'rare', icon:'⛪', text:'Deal 24 damage to ALL enemies.', fx:{ dmg:24, all:true } },
  { id:'relicgrip', name:'Relic Grip', cost:1, type:'skill', rarity:'uncommon', icon:'✋', text:'Gain 6 Block. Next Attack deals +6 damage.', fx:{ block:6, nextBonus:6 } },
  { id:'echo', name:'Echo Chamber', cost:1, type:'power', rarity:'rare', icon:'🔊', text:'Every 3rd card you play each turn deals 8 damage to a random enemy.', fx:{ power:'echo' } },
  { id:'dredge', name:'Dredge Up', cost:1, type:'skill', rarity:'uncommon', icon:'🪣', text:'Put a card from your discard pile into your hand. Draw 1.', fx:{ dredge:true, draw:1 } },
  { id:'stormbell', name:'Storm Bell', cost:2, type:'attack', rarity:'rare', icon:'⛈️', text:'Deal 10 damage. Apply 3 Vulnerable and 3 Weak.', fx:{ dmg:10, vuln:3, weak:3 } },
  { id:'stillwater', name:'Still Water', cost:1, type:'skill', rarity:'common', icon:'🪷', text:'Gain 5 Block. Remove all your Weak and Vulnerable.', fx:{ block:5, cleanse:true } },
  { id:'finaltoll', name:'The Final Toll', cost:2, type:'attack', rarity:'rare', icon:'💀', text:'Deal 13 damage. Deal 13 more if the enemy intends to attack.', fx:{ dmg:13, intentBonus:13 } },
];
export const cardById = (id) => CARDS.find((c) => c.id === id);
export const STARTER_DECK = ['toll','toll','toll','toll','brace','brace','brace','brace','lantern','rope'];
export const REWARD_POOL = CARDS.filter((c) => c.rarity !== 'starter').map((c) => c.id);

// An upgraded card keeps its identity; numbers in its recipe grow by half, rounded up.
export function upgradedFx(card) {
  const fx = { ...card.fx };
  for (const k of ['dmg','block','poison','vuln','weak','heal','nextBonus','intentBonus']) {
    if (fx[k]) fx[k] = Math.ceil(fx[k] * 1.5);
  }
  return fx;
}
export function cardText(card, upgraded) {
  if (!upgraded) return card.text;
  const fx = upgradedFx(card);
  const bits = [];
  if (fx.dmg) bits.push(`Deal ${fx.dmg} damage${fx.hits ? ` ${fx.hits} times` : ''}${fx.all ? ' to ALL enemies' : ''}.`);
  if (fx.intentBonus) bits.push(`Deal ${fx.intentBonus} more if the enemy intends to attack.`);
  if (fx.block) bits.push(`Gain ${fx.block} Block.`);
  if (fx.vuln) bits.push(`Apply ${fx.vuln} Vulnerable.`);
  if (fx.weak) bits.push(`Apply ${fx.weak} Weak.`);
  if (fx.poison) bits.push(`Apply ${fx.poison} Poison.`);
  if (fx.heal) bits.push(`Heal ${fx.heal} HP.`);
  if (fx.draw) bits.push(`Draw ${fx.draw} card${fx.draw > 1 ? 's' : ''}.`);
  if (fx.energy) bits.push(`Gain ${fx.energy} Energy.`);
  if (fx.exhaust) bits.push('Exhaust.');
  return bits.length ? bits.join(' ') : card.text;
}
export const RELICS = [
  { id:'brasskey', name:'Brass Key', icon:'🗝️', text:'Start each combat with 6 Block.' },
  { id:'tideglass', name:'Tide Glass', icon:'🔮', text:'Draw 1 extra card on turn 1.' },
  { id:'ember', name:'Ember Wick', icon:'🔥', text:'Gain 1 extra Energy on turn 1.' },
  { id:'coral', name:'Coral Heart', icon:'🪸', text:'Heal 6 HP after each battle.' },
  { id:'barnacle', name:'Barnacle Plate', icon:'🐚', text:'Attackers take 2 damage.' },
  { id:'pearl', name:'Ledger Pearl', icon:'🦪', text:'Gain 25% more gold.' },
  { id:'ropebelt', name:'Rope Belt', icon:'🧶', text:'+12 Max HP, heal 12.' },
  { id:'clapper', name:'Iron Clapper', icon:'⚙️', text:'Start each combat with 1 Strength.' },
];
export const relicById = (id) => RELICS.find((r) => r.id === id);
export const RARITY_ORDER = { starter: 0, common: 1, uncommon: 2, rare: 3 };

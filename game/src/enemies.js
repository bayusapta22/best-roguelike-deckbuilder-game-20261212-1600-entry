// Enemy roster of the flooded reliquary. Each foe cycles a readable move list,
// so its intent badge always tells the truth about the coming turn.
export const ENEMIES = {
  acolyte: { name:'Drowned Acolyte', icon:'🧟', hp:32, moves:[
    { kind:'attack', amount:7, label:'Strike' }, { kind:'attack', amount:9, label:'Lunge' },
    { kind:'block', amount:8, label:'Ward' }, { kind:'attack', amount:7, label:'Strike' } ] },
  eel: { name:'Lantern Eel', icon:'🐍', hp:28, moves:[
    { kind:'attack', amount:5, hits:2, label:'Twin Bite' }, { kind:'debuff', weak:2, label:'Murky Spit' },
    { kind:'attack', amount:11, label:'Coil Slam' } ] },
  crab: { name:'Reliquary Crab', icon:'🦀', hp:46, moves:[
    { kind:'block', amount:12, label:'Shell Up' }, { kind:'attack', amount:12, label:'Claw Crush' },
    { kind:'buff', str:2, label:'Sharpen' }, { kind:'attack', amount:9, hits:2, label:'Double Snap' } ] },
  wraith: { name:'Bell Wraith', icon:'👻', hp:38, moves:[
    { kind:'debuff', vuln:2, label:'Haunting Peal' }, { kind:'attack', amount:13, label:'Cold Toll' },
    { kind:'attack', amount:8, label:'Drift' }, { kind:'buff', str:2, label:'Gather Echoes' } ] },
  golem: { name:'Coral Golem', icon:'🗿', hp:72, moves:[
    { kind:'attack', amount:15, label:'Reef Fist' }, { kind:'block', amount:16, label:'Calcify' },
    { kind:'attack', amount:9, hits:3, label:'Barnacle Barrage' } ] },
  siren: { name:'Silt Siren', icon:'🧜', hp:52, moves:[
    { kind:'debuff', weak:2, vuln:1, label:'Silt Song' }, { kind:'attack', amount:14, label:'Drowning Note' },
    { kind:'buff', str:3, label:'Crescendo' }, { kind:'attack', amount:8, hits:2, label:'Twin Verse' } ] },
  boss: { name:'The Drowned Bell', icon:'🔔', hp:150, boss:true, moves:[
    { kind:'attack', amount:16, label:'Great Toll' }, { kind:'debuff', vuln:2, weak:1, label:'Flood Peal' },
    { kind:'attack', amount:9, hits:3, label:'Triple Peal' }, { kind:'block', amount:20, label:'Bronze Skin' },
    { kind:'buff', str:3, label:'The Deep Answers' }, { kind:'attack', amount:22, label:'Final Toll' } ] },
};
export const ENCOUNTERS = {
  battle: [ ['acolyte'], ['eel','acolyte'], ['crab'], ['wraith'], ['eel','eel'], ['acolyte','wraith'] ],
  elite: [ ['golem'], ['siren'], ['crab','wraith'] ],
  boss: [ ['boss'] ],
};
export function spawnEnemy(id, floor, rng) {
  const base = ENEMIES[id];
  const scale = base.boss ? 1 : 1 + Math.max(0, floor - 1) * 0.06;
  const hp = Math.round(base.hp * scale * (0.92 + rng() * 0.16));
  return {
    id, name: base.name, icon: base.icon, boss: !!base.boss,
    hp, maxHp: hp, block: 0, str: 0, vuln: 0, weak: 0, poison: 0,
    moves: base.moves, moveIdx: Math.floor(rng() * base.moves.length),
    intent: null, enraged: false,
  };
}
// The intent is rolled at the start of the player turn and never changes mid-turn.
export function rollIntent(enemy) {
  const move = enemy.moves[enemy.moveIdx % enemy.moves.length];
  enemy.moveIdx += 1;
  enemy.intent = { ...move };
  if (enemy.boss && !enemy.enraged && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    enemy.str += 3;
    enemy.intent = { kind:'buff', str:3, label:'The Bell Cracks!' };
  }
  return enemy.intent;
}
export function intentText(enemy) {
  const i = enemy.intent;
  if (!i) return '…';
  if (i.kind === 'attack') {
    const each = Math.max(0, i.amount + enemy.str - (enemy.weak > 0 ? Math.ceil((i.amount + enemy.str) * 0.25) : 0));
    return `⚔️ ${each}${i.hits ? `×${i.hits}` : ''} ${i.label}`;
  }
  if (i.kind === 'block') return `🛡️ ${i.amount} ${i.label}`;
  if (i.kind === 'buff') return `⬆️ +${i.str} STR ${i.label}`;
  return `☠️ ${i.label}`;
}
export function intentClass(enemy) {
  const k = enemy.intent ? enemy.intent.kind : 'attack';
  return k === 'attack' ? 'intent' : `intent ${k}`;
}

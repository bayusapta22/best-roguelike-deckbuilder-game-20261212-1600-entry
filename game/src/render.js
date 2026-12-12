// Renderer: every screen as DOM over the flooded-tower backdrop. Cards,
// intents and the branching map are big and legible at a glance, by design.
import { cardById, cardText, relicById } from './cards.js';
import { intentText, intentClass } from './enemies.js';
import { NODE_META, allNodes, nodeById, availableNodes } from './map.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export function cardHtml(held, opts = {}) {
  const card = cardById(held.id);
  const cls = ['card', card.type, card.rarity, opts.cls || ''].join(' ');
  return `<button class="${cls}" ${opts.attrs || ''} title="${esc(card.name)} — ${esc(cardText(card, held.up))}">
    <span class="cost">${card.cost}</span>
    <div class="cname">${esc(card.name)}${held.up ? '+' : ''}</div>
    <div class="art">${card.icon}</div>
    <div class="ctype">${card.type} · ${card.rarity}</div>
    <div class="ctext">${esc(cardText(card, held.up))}</div>
    ${opts.key ? `<span class="key">${opts.key}</span>` : ''}
  </button>`;
}
function hpBar(hp, maxHp) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar"><i style="width:${pct}%"></i><span>${Math.max(0, hp)} / ${maxHp} HP</span></div>`;
}
function topBar(G) {
  const relics = G.relics.map((id) => {
    const r = relicById(id);
    return `<span class="relicchip" title="${esc(r.name)}: ${esc(r.text)}">${r.icon} ${esc(r.name)}</span>`;
  }).join('');
  return `<div class="topbar">
    <span class="logo">🔔 RELICFALL</span>
    <span class="stat">❤️ ${hpBar(G.hp, G.maxHp)}</span>
    <span class="stat">🪙 <b>${G.gold}</b> gold</span>
    <span class="stat">🃏 Deck <b>${G.deck.length}</b></span>
    <span class="stat">🏯 Floor <b>${G.floor}/9</b></span>
    <span style="flex:1"></span>${relics}
    <button class="btn ghost" style="padding:6px 14px;font-size:15.5px;white-space:nowrap" data-act="deck">🃏 Deck (D)</button>
  </div>`;
}
function floaters(G) {
  return G.floaters.map((f) =>
    `<div class="floater ${f.cls}" style="left:${f.x}%;top:${f.y}%">${esc(f.text)}</div>`).join('');
}
function statusPips(e) {
  const pips = [];
  if (e.block > 0) pips.push(`<span class="pip good">🛡️ ${e.block} Block</span>`);
  if (e.str > 0) pips.push(`<span class="pip good">💪 +${e.str} STR</span>`);
  if (e.vuln > 0) pips.push(`<span class="pip bad">🎯 Vulnerable ${e.vuln}</span>`);
  if (e.weak > 0) pips.push(`<span class="pip bad">🫠 Weak ${e.weak}</span>`);
  if (e.poison > 0) pips.push(`<span class="pip bad">☠️ Poison ${e.poison}</span>`);
  return `<div class="statusrow">${pips.join('')}</div>`;
}
export function renderTitle(G) {
  return `<div class="screen"><div class="centercol">
    <div class="bell"></div>
    <h1 class="title">RELICFALL</h1>
    <div class="subtitle">DECK OF THE DROWNED BELL</div>
    <p style="font-size:21px;color:var(--dim);max-width:820px;text-align:center;line-height:1.5">
      You are the last bell-keeper. Descend the flooded reliquary, build a deck from
      what the water gives up, and silence the Drowned Bell before it tolls you under.</p>
    <div class="howto">
      <div><b>🃏 Play cards</b>Click a card or press 1–9. Energy refills each turn; Space ends it.</div>
      <div><b>⚔️ Read intents</b>Every enemy telegraphs its next move above its head. Plan around it.</div>
      <div><b>🗺️ Choose the road</b>Branching rooms: battles, elites, rests, shops — the boss ends the run.</div>
    </div>
    <button class="btn" data-act="start">🔔 Begin the Descent</button>
    <div class="seedline">RUN SEED ${G.seed} · KEYBOARD + MOUSE · NO TWO FLOODS ALIKE</div>
  </div></div>`;
}
export function renderMap(G) {
  const avail = new Set(availableNodes(G).map((n) => n.id));
  const edges = [];
  for (const node of allNodes(G.map)) {
    for (const nextId of node.next) {
      const up = nodeById(G.map, nextId);
      const live = avail.has(nextId) && (G.currentNode === node.id || !G.currentNode);
      edges.push(`<line x1="${node.x}%" y1="${node.y}%" x2="${up.x}%" y2="${up.y}%"
        stroke="${live ? '#f2c14e' : 'rgba(159,196,187,.4)'}" stroke-width="${live ? 4 : 2}" stroke-dasharray="7 6"/>`);
    }
  }
  const nodes = allNodes(G.map).map((node) => {
    const meta = NODE_META[node.type];
    const cls = ['node', node.type, avail.has(node.id) ? 'avail' : '', G.visited.has(node.id) ? 'done' : ''].join(' ');
    return `<button class="${cls}" style="left:${node.x}%;top:${node.y}%"
      ${avail.has(node.id) ? `data-act="node" data-id="${node.id}"` : 'disabled'}
      title="${meta.label}">${meta.icon}<small>${meta.label}</small></button>`;
  }).join('');
  return `${topBar(G)}<div class="screen"><div class="mapwrap">
    <div class="maptitle">🗺️ THE FLOODED RELIQUARY</div>
    <div class="mapsub">Choose your next room — every road ends at the Drowned Bell. Pulsing gold rooms are open to you.</div>
    <div class="mapboard"><svg>${edges.join('')}</svg>${nodes}</div>
    <div class="legend">⚔️ Battle &nbsp; 👹 Elite (relic) &nbsp; 🕯️ Rest &nbsp; 🪙 Shop &nbsp; ❓ Event &nbsp; 💎 Relic &nbsp; 🔔 Boss — the run ends there</div>
  </div></div>`;
}
export function renderCombat(G) {
  const C = G.combat;
  const enemies = C.enemies.map((enemy, i) => {
    if (enemy.hp <= 0) return `<div class="enemy" style="opacity:.25"><div class="figure">💀</div><div class="name">${esc(enemy.name)}</div></div>`;
    return `<div class="enemy ${enemy.boss ? 'boss' : ''} targetable ${C.selectedTarget === i ? 'selected' : ''}"
      data-act="target" data-id="${i}" title="Click to target ${esc(enemy.name)}">
      <div><span class="${intentClass(enemy)}">${esc(intentText(enemy))}</span></div>
      <div class="figure">${enemy.icon}</div>
      <div class="name">${esc(enemy.name)}</div>
      ${hpBar(enemy.hp, enemy.maxHp)}${statusPips(enemy)}
    </div>`;
  }).join('');
  const hand = C.hand.map((held, i) => {
    const card = cardById(held.id);
    return cardHtml(held, {
      key: i + 1,
      cls: card.cost > C.energy ? 'unplayable' : '',
      attrs: `data-act="play" data-id="${i}"`,
    });
  }).join('');
  const orbs = Array.from({ length: Math.max(C.maxEnergy, C.energy) }, (_, i) =>
    `<span class="orb ${i < C.energy ? '' : 'spent'}"></span>`).join('');
  const heroPips = statusPips({ block: C.block, str: C.str, vuln: C.vuln, weak: C.weak, poison: 0 });
  const powers = C.powers.length
    ? `<div class="statusrow">${C.powers.map((p) => `<span class="pip good">✨ ${p === 'choir' ? 'Drowned Choir' : p === 'vigil' ? 'Keeper Vigil' : 'Echo Chamber'}</span>`).join('')}</div>` : '';
  return `${topBar(G)}<div class="screen"><div class="arena">
    <div class="turnbanner">${C.kind === 'boss' ? '🔔 THE DROWNED BELL' : C.kind === 'elite' ? '👹 ELITE — TURN ' + C.turn : '⚔️ TURN ' + C.turn}</div>
    <div class="log">${G.log.map((l) => `<div>${l}</div>`).join('')}</div>
    <div class="hero">
      <div class="figure">🧙</div>
      <div class="name">The Bell-Keeper</div>
      ${hpBar(G.hp, G.maxHp)}${heroPips}${powers}
    </div>
    <div class="enemies">${enemies}</div>
    <div class="energy"><div class="orbs">${orbs}</div><div class="elabel">⚡ Energy ${C.energy}/${C.maxEnergy}</div></div>
    <div class="pile draw">🃏 Draw pile<b>${C.drawPile.length}</b>deck</div>
    <div class="pile exhaust">🔥 Exhaust<b>${C.exhaustPile.length}</b>gone</div>
    <div class="pile discard">♻️ Discard<b>${C.discardPile.length}</b>pile</div>
    <button class="btn endturn" data-act="endturn">End Turn ⏭️</button>
    <div class="hand">${hand}</div>
    <div class="hint">Click a card (or 1–9) to play · click an enemy to target · Space ends turn · D views deck</div>
    ${floaters(G)}
  </div></div>`;
}
export function renderReward(G) {
  const R = G.reward;
  const cards = R.cards.map((held, i) =>
    `<div>${cardHtml(held, { attrs: `data-act="reward-card" data-id="${i}"` })}</div>`).join('');
  const relicLine = R.relic
    ? `<p>👹 Elite spoils: <b style="color:var(--gold)">${relicById(R.relic).icon} ${esc(relicById(R.relic).name)}</b> — ${esc(relicById(R.relic).text)}</p>` : '';
  return `${topBar(G)}<div class="screen"><div class="panel">
    <h2>🏆 Victory — Floor ${G.floor} Cleared</h2>
    <p>The water gives up <b style="color:var(--gold)">🪙 ${R.gold} gold</b>. Choose one card for your deck (${G.deck.length} cards), or skip.</p>
    ${relicLine}
    <div class="choices">${cards}</div>
    <button class="btn ghost" data-act="reward-skip">Skip — keep the deck lean</button>
  </div></div>`;
}
export function renderShop(G) {
  const S = G.shop;
  const cards = S.cards.map((item, i) => item.sold
    ? `<div class="choicebtn" style="opacity:.4">SOLD<small>gone with the tide</small></div>`
    : `<div>${cardHtml(item.held, { attrs: `data-act="shop-card" data-id="${i}"` })}<div class="price">🪙 ${item.price} gold</div></div>`).join('');
  const relic = S.relic && !S.relicSold
    ? `<button class="choicebtn" data-act="shop-relic">${relicById(S.relic).icon} ${esc(relicById(S.relic).name)}<small>${esc(relicById(S.relic).text)}</small><span class="price">🪙 ${S.relicPrice} gold</span></button>`
    : '';
  return `${topBar(G)}<div class="screen"><div class="panel">
    <h2>🪙 The Sunken Stall</h2>
    <p>“Everything here was someone's, once.” You hold <b style="color:var(--gold)">🪙 ${G.gold} gold</b>.</p>
    <div class="choices">${cards}</div>
    <div class="choices">${relic}
      <button class="choicebtn" data-act="shop-remove" ${S.removed ? 'disabled style="opacity:.4"' : ''}>✂️ Remove a card<small>Thin the deck: a random starter card leaves forever</small><span class="price">🪙 75 gold</span></button>
    </div>
    <button class="btn" data-act="leave">Leave the Stall →</button>
  </div></div>`;
}
export function renderRest(G) {
  const upgradable = G.deck.map((held, i) => ({ held, i })).filter(({ held }) => !held.up).slice(0, 4);
  const upgrades = upgradable.map(({ held, i }) =>
    `<div>${cardHtml({ ...held, up: true }, { attrs: `data-act="rest-upgrade" data-id="${i}"` })}<div class="price">upgrade this</div></div>`).join('');
  return `${topBar(G)}<div class="screen"><div class="panel">
    <h2>🕯️ A Dry Alcove</h2>
    <p>Candlelight, dry stone, a moment above the waterline. HP ${G.hp}/${G.maxHp}.</p>
    <div class="choices">
      <button class="choicebtn" data-act="rest-heal">😴 Rest<small>Heal ${Math.round(G.maxHp * 0.3)} HP (30% of max)</small></button>
    </div>
    <p>…or spend the quiet sharpening one card:</p>
    <div class="choices">${upgrades || '<p>Every card already gleams.</p>'}</div>
  </div></div>`;
}
export function renderEvent(G) {
  const E = G.event;
  const choices = E.choices.map((choice, i) =>
    `<button class="choicebtn" data-act="event" data-id="${i}">${esc(choice.label)}<small>${esc(choice.hint)}</small></button>`).join('');
  return `${topBar(G)}<div class="screen"><div class="panel">
    <h2>${E.icon} ${esc(E.title)}</h2>
    <p>${esc(E.text)}</p>
    ${G.message ? `<p style="color:var(--gold)">${esc(G.message)}</p>` : ''}
    <div class="choices">${choices}</div>
  </div></div>`;
}
export function renderEnd(G, won) {
  const S = G.stats;
  return `<div class="screen"><div class="centercol">
    <div style="font-size:110px">${won ? '🔔' : '🌊'}</div>
    <h1 class="title" style="font-size:64px">${won ? 'THE BELL IS SILENT' : 'THE WATER TAKES YOU'}</h1>
    <p style="font-size:22px;color:var(--dim);max-width:760px;text-align:center;line-height:1.5">
      ${won ? 'You climb past the great bronze bell as the reliquary drains around you. The tower will flood again — but not tonight.'
            : 'Somewhere below, a bell tolls once for the keeper. The deck scatters like leaves on black water.'}</p>
    <div class="bigstats">
      <span><b>${G.floor}/9</b>floors</span>
      <span><b>${S.battles + S.elites}</b>battles won</span>
      <span><b>${G.deck.length}</b>cards in deck</span>
      <span><b>${S.damageDealt}</b>damage dealt</span>
      <span><b>🪙 ${S.goldEarned}</b>gold earned</span>
    </div>
    <button class="btn" data-act="restart">🔔 New Run (fresh seed)</button>
    <div class="seedline">RUN SEED ${G.seed}</div>
  </div></div>`;
}
export function renderDeckOverlay(G) {
  const cards = G.deck.map((held) => cardHtml(held)).join('');
  return `<div class="overlay"><div class="panel">
    <h2>🃏 Your Deck — ${G.deck.length} cards</h2>
    <p>Relics: ${G.relics.map((id) => `${relicById(id).icon} ${esc(relicById(id).name)}`).join(' · ') || 'none yet'}</p>
    <div class="deckgrid">${cards}</div>
    <button class="btn" data-act="deck-close">Close (D)</button>
  </div></div>`;
}

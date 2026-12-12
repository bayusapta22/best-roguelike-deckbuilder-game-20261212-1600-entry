// Keyboard controls: number keys play cards, Space/E ends the turn,
// D toggles the deck view, Enter confirms title and end screens, Esc closes overlays.
export function bindKeyboard(handler) {
  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key >= '1' && key <= '9') handler({ type: 'play-index', index: Number(key) - 1 });
    else if (key === ' ' || key === 'e' || key === 'E') { event.preventDefault(); handler({ type: 'end-turn' }); }
    else if (key === 'd' || key === 'D') handler({ type: 'toggle-deck' });
    else if (key === 'Enter') handler({ type: 'confirm' });
    else if (key === 'Escape') handler({ type: 'close-overlay' });
  });
}
export function bindClicks(root, handler) {
  root.addEventListener('click', (event) => {
    const el = event.target.closest('[data-act]');
    if (!el || el.disabled) return;
    handler({ type: el.dataset.act, id: el.dataset.id });
  });
}

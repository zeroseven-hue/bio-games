/* Presentation only: confetti celebration & crisp SVG icon replacement.
 * Hero poses, jump choreography, and enemy reactions are now driven directly by game.js.
 */
(() => {
  const scene = document.getElementById('stageScene');
  if (!scene) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const colors = ['#fde047', '#4ade80', '#fb923c', '#38bdf8', '#f43f5e'];

  // Swap decorative emoji inside blocks / pop-items with crisp SVG icons
  const icons = new Map([['🪙', 'coin.svg'], ['🍄', 'mushroom.svg'], ['🏰', 'goal.svg']]);
  const decorate = node => {
    if (!(node instanceof Element)) return;
    const candidates = node.matches('.q-block, .pop-item-anim')
      ? [node] : [...node.querySelectorAll('.q-block, .pop-item-anim')];
    for (const item of candidates) {
      const filename = icons.get(item.textContent.trim());
      if (!filename || item.querySelector('img')) continue;
      const img = document.createElement('img');
      img.className = 'quest-item';
      img.src = `assets/${filename}`;
      img.alt = '';
      img.setAttribute('aria-hidden', 'true');
      item.replaceChildren(img);
    }
  };

  // Celebratory confetti on Stage Clear / Certificate modals
  const celebrate = modal => {
    const box = modal.querySelector('.modal-box');
    if (!box || reducedMotion.matches || modal.classList.contains('hidden')) return;
    box.querySelector('.cute-confetti')?.remove();
    const layer = document.createElement('span');
    layer.className = 'cute-confetti';
    layer.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 20; i++) {
      const piece = document.createElement('i');
      piece.style.setProperty('--x', (3 + i * 4.8) + '%');
      piece.style.setProperty('--delay', ((i % 5) * 0.06) + 's');
      piece.style.setProperty('--spark-color', colors[i % colors.length]);
      layer.appendChild(piece);
    }
    box.appendChild(layer);
    setTimeout(() => layer.remove(), 1900);
  };

  for (const id of ['stageClearModal', 'certModal']) {
    const modal = document.getElementById(id);
    if (modal) {
      new MutationObserver(() => celebrate(modal)).observe(modal, {
        attributes: true,
        attributeFilter: ['class']
      });
    }
  }

  decorate(scene);
  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) decorate(node);
    }
  }).observe(scene, { childList: true, subtree: true });
})();

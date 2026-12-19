/* Presentation adapter: existing combat classes trigger effects; never changes game state. */
(() => {
  const scene = document.getElementById('battleScene');
  const hero = document.getElementById('heroFullbody');
  const heroBox = document.querySelector('.hero-character-box');
  const enemy = document.getElementById('enemyAvatar');
  const quiz = document.getElementById('quizModal');
  if (!scene || !hero || !heroBox || !enemy) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const refreshDistance = () => {
    if (!scene.clientWidth || !enemy.offsetParent || !hero.offsetWidth) return;
    // Offset coordinates remain stable while transforms are animating.
    const gap = enemy.offsetParent.getBoundingClientRect().left + enemy.offsetLeft + enemy.offsetWidth * .45
      - (hero.parentElement.getBoundingClientRect().left + hero.offsetLeft + hero.offsetWidth * .65);
    hero.style.setProperty('--rpg-travel', Math.max(20, Math.min(scene.clientWidth * .6, gap || 190)) + 'px');
  };
  new ResizeObserver(refreshDistance).observe(scene);
  const particles = (parent, type, count) => {
    if (reduced.matches) return;
    const group = document.createElement('span');
    group.className = type; group.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < count; i++) {
      const mote = document.createElement('i');
      const angle = i * Math.PI * 2 / count;
      mote.style.setProperty('--dx', Math.cos(angle) * 52 + 'px');
      mote.style.setProperty('--dy', Math.sin(angle) * 36 + 'px');
      group.appendChild(mote);
    }
    parent.appendChild(group);
    setTimeout(() => group.remove(), 650);
  };
  const air = document.createElement('span'); air.className = 'rpg-air'; air.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 9; i++) {
    const mote = document.createElement('i');
    mote.style.setProperty('--x', (7 + i * 10.2) + '%');
    mote.style.setProperty('--y', (17 + (i * 13) % 47) + '%');
    mote.style.setProperty('--delay', (-i * .7) + 's'); air.appendChild(mote);
  }
  scene.prepend(air);
  hero.addEventListener('animationstart', e => {
    if (e.animationName !== 'rpgHeroLeap') return;
    scene.dataset.phase = 'attack';
    particles(hero.parentElement, 'rpg-dust', 4);
  });
  hero.addEventListener('animationend', e => {
    if (e.animationName !== 'rpgHeroLeap') return;
    // This class is an existing visual trigger, not combat state.
    heroBox.classList.remove('hero-dash-attack');
    particles(hero.parentElement, 'rpg-dust', 5);
    scene.dataset.phase = quiz && !quiz.classList.contains('hidden') ? 'question' : 'ready';
  });
  new MutationObserver(() => {
    if (reduced.matches) {
      heroBox.classList.remove('hero-dash-attack');
    } else if (heroBox.classList.contains('hero-dash-attack')) {
      refreshDistance();
    }
  }).observe(heroBox, {attributes:true, attributeFilter:['class']});
  new MutationObserver(() => {
    if (!scene.classList.contains('hidden')) requestAnimationFrame(refreshDistance);
  }).observe(scene, {attributes:true, attributeFilter:['class']});
  new MutationObserver(records => {
    if (enemy.classList.contains('enemy-hit-heavy') && records.some(r => !(r.oldValue || '').includes('enemy-hit-heavy'))) {
      scene.dataset.phase = 'impact'; particles(enemy, 'rpg-impact', 8);
    }
  }).observe(enemy, {attributes:true, attributeFilter:['class'], attributeOldValue:true});
  if (quiz) new MutationObserver(() => {
    if (!quiz.classList.contains('hidden')) scene.dataset.phase = 'question';
  }).observe(quiz, {attributes:true, attributeFilter:['class']});
  const hp = document.getElementById('heroHpFill');
  if (hp) {
    let previous = parseFloat(hp.style.width);
    let recovery;
    new MutationObserver(() => {
      const current = parseFloat(hp.style.width);
      if (Number.isFinite(previous) && current < previous && !reduced.matches) {
        hero.classList.remove('rpg-hurt'); enemy.classList.remove('rpg-retaliate');
        void hero.offsetWidth;
        hero.classList.add('rpg-hurt'); enemy.classList.add('rpg-retaliate');
        clearTimeout(recovery);
        recovery = setTimeout(() => { hero.classList.remove('rpg-hurt'); enemy.classList.remove('rpg-retaliate'); }, 520);
      }
      previous = current;
    }).observe(hp, {attributes:true, attributeFilter:['style']});
  }
  scene.dataset.phase = 'ready'; refreshDistance();
})();

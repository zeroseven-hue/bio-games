/* Local rendering adapter. No question, scoring, storage or turn selection logic. */
(() => {
  'use strict';
  const frame = document.getElementById('boardFrame');
  const shell = frame?.closest('.game-wrapper');
  if (!frame || !shell) return;
  const climbs = new Map();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let artReady = false;
  const image = new Image();
  image.onload = () => {
    artReady = true;
    frame.querySelectorAll('.token').forEach(token => token.classList.add('has-explorer-art'));
  };
  image.src = 'assets/explorer-atlas-v1.webp';

  const decorateToken = (token, player) => {
    frame.dataset.explorerDensity = frame.querySelectorAll('.token').length >= 6 ? 'compact' : 'normal';
    token.style.setProperty('--explorer-team', player.color);
    token.title = player.name;
    if (!token.querySelector('.explorer-sprite')) {
      const sprite = document.createElement('span');
      sprite.className = 'explorer-sprite';
      sprite.setAttribute('aria-hidden', 'true');
      const badge = document.createElement('span');
      badge.className = 'explorer-team-badge';
      badge.textContent = String(player.id + 1);
      badge.setAttribute('aria-hidden', 'true');
      token.append(sprite, badge);
    }
    if (artReady) token.classList.add('has-explorer-art');
    requestActiveMarker();
  };

  const positionToken = (token, player, finalX, finalY) => {
    token.title = player.name;
    if (player.pos <= 0) {
      token.dataset.atCamp = 'true';
      token.style.left = `${-8 + (player.id % 2) * 4.7}%`;
      token.style.top = `${36 + Math.floor(player.id / 2) * 9}%`;
      return true;
    }
    delete token.dataset.atCamp;
    if (!token.classList.contains('climbing') || reducedMotion.matches) return false;
    const route = document.querySelector('#svgCanvas path[id^="vine-"][id$="-fg"][stroke="#76ff03"]');
    if (!route || typeof token.animate !== 'function') return false;
    const length = route.getTotalLength();
    const startX = parseFloat(token.style.left);
    const startY = parseFloat(token.style.top);
    if (!Number.isFinite(length) || length < 1 || !Number.isFinite(startX) || !Number.isFinite(startY)) return false;
    const frames = [{ left: `${startX}%`, top: `${startY}%`, offset: 0 }];
    for (let index = 0; index <= 32; index++) {
      const progress = index / 32;
      const p = route.getPointAtLength(length * progress);
      // Meet the vine at the torso; team spacing resumes at the destination.
      frames.push({ left: `${p.x - 1.75}%`, top: `${p.y - 3.5}%`, offset: .08 + .84 * progress });
    }
    frames.push({ left: `${finalX}%`, top: `${finalY}%`, offset: 1 });
    climbs.get(token)?.cancel();
    token.style.left = `${finalX}%`;
    token.style.top = `${finalY}%`;
    const animation = token.animate(frames, { duration: 1200, easing: 'linear', fill: 'none' });
    climbs.set(token, animation);
    if (!document.getElementById('teacherFreezeModal')?.classList.contains('hidden')) animation.pause();
    return true;
  };

  const afterClimb = (token, callback) => {
    const animation = climbs.get(token);
    if (!animation) return setTimeout(callback, 1200);
    animation.finished.then(() => {
      if (climbs.get(token) === animation) climbs.delete(token);
      if (token.isConnected) {
        const arrival = document.createElement('span');
        arrival.className = 'explorer-arrival';
        arrival.textContent = '攀升成功！';
        arrival.setAttribute('aria-hidden', 'true');
        token.appendChild(arrival);
        arrival.addEventListener('animationend', () => arrival.remove(), { once: true });
        setTimeout(() => arrival.remove(), 1400);
        callback();
      }
    }).catch(() => { /* Reset removed this presentation; do not affect the new game. */ });
  };

  const freeze = document.getElementById('teacherFreezeModal');
  if (freeze) new MutationObserver(() => {
    const paused = !freeze.classList.contains('hidden');
    for (const [token, animation] of climbs) {
      if (!token.isConnected) { animation.cancel(); climbs.delete(token); continue; }
      if (paused) animation.pause();
      else animation.play();
    }
  }).observe(freeze, { attributes: true, attributeFilter: ['class'] });
  reducedMotion.addEventListener?.('change', () => {
    if (reducedMotion.matches) for (const animation of climbs.values()) animation.finish();
  });

  // Size the square against the actual space beneath the wrapped header.
  const scene = frame.closest('.board-container');
  const main = shell.querySelector('.game-main');
  const camp = document.createElement('span');
  camp.className = 'explorer-camp-label';
  camp.textContent = '起點營地';
  camp.setAttribute('aria-hidden', 'true');
  scene.appendChild(camp);

  let markerQueued = false;
  function requestActiveMarker() {
    if (markerQueued) return;
    markerQueued = true;
    requestAnimationFrame(() => {
      markerQueued = false;
      const current = document.getElementById('turnStatusCard');
      if (!current) return;
      const color = getComputedStyle(current).borderLeftColor;
      frame.querySelectorAll('.token').forEach(token => {
        const badge = token.querySelector('.explorer-team-badge');
        token.classList.toggle('is-current-explorer', !!badge && getComputedStyle(badge).borderTopColor === color);
      });
    });
  }
  const status = document.getElementById('turnStatusCard');
  if (status) new MutationObserver(requestActiveMarker).observe(status, { attributes: true, attributeFilter: ['style'] });
  new MutationObserver(requestActiveMarker).observe(frame, { childList: true });

  const feedback = document.getElementById('quizFeedbackBox');
  const dialog = document.querySelector('.quiz-dialog');
  if (feedback && dialog) new MutationObserver(() => {
    if (feedback.classList.contains('hidden')) delete dialog.dataset.expeditionFeedback;
    else dialog.dataset.expeditionFeedback = feedback.classList.contains('error-theme') ? 'wrong' : 'correct';
  }).observe(feedback, { attributes: true, attributeFilter: ['class'] });
  const landscape = matchMedia('(min-width: 900px) and (min-height: 500px) and (orientation: landscape)');
  const fit = () => {
    if (!landscape.matches) { shell.style.removeProperty('--expedition-board-size'); return; }
    const style = getComputedStyle(scene);
    const available = main.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - 2;
    const size = `${Math.max(100, Math.floor(available))}px`;
    if (shell.style.getPropertyValue('--expedition-board-size') !== size) shell.style.setProperty('--expedition-board-size', size);
  };
  if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(main);
  window.addEventListener('resize', fit, { passive: true });
  fit();
  window.JurassicPresentation = { decorateToken, positionToken, afterClimb };
})();

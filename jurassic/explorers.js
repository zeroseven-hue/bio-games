/* Local rendering adapter. No question, scoring, storage or turn selection logic. */
(() => {
  'use strict';
  const frame = document.getElementById('boardFrame');
  const shell = frame?.closest('.game-wrapper');
  if (!frame || !shell) return;
  const climbs = new Map();
  const runs = new Map();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let artReady = false;
  const image = new Image();
  image.onload = () => {
    artReady = true;
    frame.querySelectorAll('.token').forEach(token => token.classList.add('has-explorer-art'));
  };
  image.src = 'assets/explorer-atlas-v1.webp';
  const runImage = new Image();
  runImage.onload = () => frame.classList.add('has-running-art');
  runImage.src = 'assets/explorer-run-v1.webp';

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
    token.querySelector('.explorer-team-badge').style.borderColor = player.color;
    requestActiveMarker();
  };

  const positionToken = (token, player, finalX, finalY, movement) => {
    token.title = player.name;
    if (player.pos <= 0) {
      token.dataset.atCamp = 'true';
      const count = document.getElementById('gameModeSelect')?.value === 'solo' ? 1 : Number(document.getElementById('teamCountSelect')?.value || 4);
      const columns = Math.min(3, Math.max(1, Math.ceil(count / 4)));
      token.style.left = `${-3.8 - (player.id % columns) * 4.7}%`;
      token.style.top = `${92 - Math.floor(player.id / columns) * 8}%`;
      return true;
    }
    delete token.dataset.atCamp;
    if (movement && token.classList.contains('running') && !reducedMotion.matches) {
      if (animateRun(token, movement, player.pos, finalX, finalY)) return true;
    }
    if (!token.classList.contains('climbing') || reducedMotion.matches) return false;
    const route = document.querySelector('#svgCanvas path[id^="vine-"][id$="-fg"][stroke="#76ff03"]');
    if (!route || typeof token.animate !== 'function') return false;
    token.style.setProperty('--explorer-facing', '1');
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

  function animateRun(token, movement, destination, finalX, finalY) {
    if (typeof token.animate !== 'function') return false;
    const start = { x: parseFloat(token.style.left), y: parseFloat(token.style.top) };
    if (!Number.isFinite(start.x) || !Number.isFinite(start.y)) return false;
    const points = [start];
    if (movement.origin === 0) points.push({ x: -2, y: 92 });
    let cell = movement.origin;
    let direction = movement.steps >= 0 ? 1 : -1;
    for (let i = 0; i < Math.min(72, Math.abs(movement.steps)); i++) {
      if (cell === 36) {
        if (destination === 36) break;
        direction = -1;
      }
      if (cell === 0 && direction < 0) break;
      cell += direction;
      if (cell < 1 || cell > 36) break;
      const row = Math.floor((cell - 1) / 6);
      const col = row % 2 === 0 ? (cell - 1) % 6 : 5 - (cell - 1) % 6;
      points.push({ x: (col + .5) * 100 / 6 - 1.75, y: (5 - row + .5) * 100 / 6 - 3.5 });
    }
    points.push({ x: finalX, y: finalY });
    let distance = 0;
    const frames = points.map((p, i) => {
      if (i) distance += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y);
      return { left: `${p.x}%`, top: `${p.y}%`, offset: distance,
        '--explorer-facing': i && p.x < points[i - 1].x ? '-1' : '1' };
    });
    if (distance < .01) return false;
    frames.forEach(frame => { frame.offset /= distance; });
    runs.get(token)?.cancel();
    token.style.left = `${finalX}%`;
    token.style.top = `${finalY}%`;
    const duration = Math.min(1500, Math.max(550, Math.abs(movement.steps) * 150 + (movement.origin === 0 ? 250 : 150)));
    const animation = token.animate(frames, { duration, easing: 'linear', fill: 'none' });
    runs.set(token, animation);
    if (!document.getElementById('teacherFreezeModal')?.classList.contains('hidden')) animation.pause();
    return true;
  }

  const afterMove = (token, callback) => {
    const animation = runs.get(token);
    if (!animation) return setTimeout(callback, 700);
    animation.finished.then(() => {
      if (runs.get(token) === animation) runs.delete(token);
      if (token.isConnected) callback();
    }).catch(() => { /* A reset cancelled this visual move. */ });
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
    for (const [token, animation] of [...climbs, ...runs]) {
      if (!token.isConnected) { animation.cancel(); climbs.delete(token); runs.delete(token); continue; }
      if (paused) animation.pause();
      else animation.play();
    }
  }).observe(freeze, { attributes: true, attributeFilter: ['class'] });
  reducedMotion.addEventListener?.('change', () => {
    if (reducedMotion.matches) for (const animation of [...climbs.values(), ...runs.values()]) animation.finish();
  });

  // Size the square against the actual space beneath the wrapped header.
  const scene = frame.closest('.board-container');
  const main = shell.querySelector('.game-main');
  const camp = document.createElement('span');
  camp.className = 'explorer-camp-label';
  camp.textContent = '入口待命';
  camp.setAttribute('aria-hidden', 'true');
  scene.appendChild(camp);
  const road = document.createElement('div');
  road.className = 'explorer-entry-road';
  road.setAttribute('aria-hidden', 'true');
  const roadSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  roadSvg.setAttribute('viewBox', '0 0 100 100');
  roadSvg.setAttribute('preserveAspectRatio', 'none');
  for (const [stroke, width] of [['#8a8864', 16], ['#d7c596', 12], ['#eee0b8', 1]]) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M60 26V88Q60 98 72 98H78Q86 98 90 90L100 80M18 38H60M18 58H60M18 78H60M18 98H72');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', stroke);
    path.setAttribute('stroke-width', String(width));
    path.setAttribute('stroke-linecap', 'round');
    roadSvg.appendChild(path);
  }
  road.appendChild(roadSvg);
  frame.prepend(road);

  let markerQueued = false;
  function requestActiveMarker() {
    if (markerQueued) return;
    markerQueued = true;
    requestAnimationFrame(() => {
      markerQueued = false;
      const current = document.getElementById('turnStatusCard');
      if (!current) return;
      const color = current.style.borderLeftColor;
      frame.querySelectorAll('.token').forEach(token => {
        const badge = token.querySelector('.explorer-team-badge');
        token.classList.toggle('is-current-explorer', !!badge && badge.style.borderTopColor === color);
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
  window.JurassicPresentation = { decorateToken, positionToken, afterClimb, afterMove };
})();

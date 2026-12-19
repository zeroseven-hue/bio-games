/* Local rendering adapter. No question, scoring, storage or turn selection logic. */
(() => {
  'use strict';
  const frame = document.getElementById('boardFrame');
  const shell = frame?.closest('.game-wrapper');
  if (!frame || !shell) return;
  const climbs = new Map();
  const runs = new Map();
  const runTrackers = new Map();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let artReady = false;
  const image = new Image();
  image.onload = () => {
    artReady = true;
    frame.querySelectorAll('.token').forEach(token => token.classList.add('has-explorer-art'));
  };
  image.src = 'assets/explorer-atlas-v1.webp';
  const preloadRun = document.createElement('img');
  preloadRun.className = 'explorer-run-preload';
  preloadRun.src = 'assets/explorer-run-v1.webp';
  preloadRun.alt = '';
  preloadRun.setAttribute('aria-hidden', 'true');
  frame.appendChild(preloadRun);
  const runImage = new Image();
  runImage.onload = () => {
    (runImage.decode ? runImage.decode().catch(() => {}) : Promise.resolve())
      .then(() => frame.classList.add('has-running-art'));
  };
  runImage.src = 'assets/explorer-run-v1.webp';

  const decorateToken = (token, player) => {
    frame.dataset.explorerDensity = frame.querySelectorAll('.token').length >= 6 ? 'compact' : 'normal';
    token.style.setProperty('--explorer-team', player.color);
    token.title = player.name;
    if (!token.querySelector('.explorer-sprite')) {
      const sprite = document.createElement('span');
      sprite.className = 'explorer-sprite';
      sprite.setAttribute('aria-hidden', 'true');
      const runWrap = document.createElement('span');
      runWrap.className = 'explorer-run-wrap';
      runWrap.setAttribute('aria-hidden', 'true');
      const runSprite = document.createElement('span');
      runSprite.className = 'explorer-run-sprite';
      runSprite.setAttribute('aria-hidden', 'true');
      runWrap.appendChild(runSprite);
      const badge = document.createElement('span');
      badge.className = 'explorer-team-badge';
      badge.textContent = String(player.id + 1);
      badge.setAttribute('aria-hidden', 'true');
      token.append(sprite, runWrap, badge);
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
      frame.dataset.campDensity = count >= 7 ? 'compact' : count >= 5 ? 'medium' : 'normal';
      let left, top, row = 0;
      if (count === 1) {
        left = -12.6;
        top = 89.2;
      } else if (count === 2) {
        const col = player.id % 2;
        left = -8.5 - col * 8.3;
        top = 89.2;
      } else if (count <= 4) {
        const col = player.id % 2;
        row = Math.floor(player.id / 2);
        left = -8.5 - col * 8.3;
        top = 84.5 + row * 7.3;
      } else if (count <= 6) {
        const col = player.id % 3;
        row = Math.floor(player.id / 3);
        left = -7.2 - col * 6.3;
        top = 84.6 + row * 7.2;
      } else {
        const cols = count <= 9 ? 3 : 4;
        const col = player.id % cols;
        row = Math.floor(player.id / cols);
        left = cols === 3 ? (-7.2 - col * 6.3) : (-6.2 - col * 5.0);
        top = 83.4 + row * 4.5;
      }
      token.style.left = `${left}%`;
      token.style.top = `${top}%`;
      token.style.zIndex = String(10 + row);
      return true;
    }
    delete token.dataset.atCamp;
    token.style.zIndex = '';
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

  function spawnDust(x, y, dustDir) {
    const dust = document.createElement('span');
    dust.className = 'explorer-dust';
    dust.setAttribute('aria-hidden', 'true');
    dust.style.left = `${x}%`;
    dust.style.top = `${y}%`;
    dust.style.setProperty('--dust-dir', String(dustDir));
    frame.appendChild(dust);
    const cleanup = () => dust.remove();
    dust.addEventListener('animationend', cleanup, { once: true });
    setTimeout(cleanup, 460);
  }

  function pulseCell(cellNum) {
    if (cellNum < 1) return;
    const cellEl = document.getElementById(`cell-${cellNum}`);
    if (!cellEl) return;
    cellEl.classList.remove('cell-step-pulse');
    void cellEl.offsetWidth;
    cellEl.classList.add('cell-step-pulse');
    setTimeout(() => cellEl.classList.remove('cell-step-pulse'), 400);
  }

  function animateRun(token, movement, destination, finalX, finalY) {
    if (typeof token.animate !== 'function') return false;
    const start = { x: parseFloat(token.style.left), y: parseFloat(token.style.top) };
    if (!Number.isFinite(start.x) || !Number.isFinite(start.y)) return false;
    const points = [{ x: start.x, y: start.y, cell: movement.origin }];
    if (movement.origin === 0) points.push({ x: -2, y: 92, cell: 0 });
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
      points.push({ x: (col + .5) * 100 / 6 - 1.75, y: (5 - row + .5) * 100 / 6 - 3.5, cell });
    }
    points.push({ x: finalX, y: finalY, cell: destination });
    let distance = 0;
    const frames = points.map((p, i) => {
      if (i) distance += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y);
      return { left: `${p.x}%`, top: `${p.y}%`, offset: distance };
    });
    if (distance < .01) return false;
    frames.forEach(frameData => { frameData.offset /= distance; });

    const prevRaf = runTrackers.get(token);
    if (prevRaf) cancelAnimationFrame(prevRaf);
    runTrackers.delete(token);
    runs.get(token)?.cancel();

    token.style.left = `${finalX}%`;
    token.style.top = `${finalY}%`;
    const firstDx = points.length > 1 ? points[1].x - points[0].x : 0;
    token.style.setProperty('--explorer-facing', firstDx < -0.2 ? '-1' : '1');

    const duration = Math.min(2200, Math.max(750, Math.abs(movement.steps) * 240 + (movement.origin === 0 ? 320 : 180)));
    const animation = token.animate(frames, { duration, easing: 'linear', fill: 'none' });
    runs.set(token, animation);

    const pulsedSegments = new Set();
    let lastDustAt = 0;
    const track = (now) => {
      if (runs.get(token) !== animation || !token.isConnected) {
        runTrackers.delete(token);
        return;
      }
      const t = Math.min(1, Math.max(0, (Number(animation.currentTime) || 0) / duration));
      let seg = 0;
      for (let i = 0; i < frames.length - 1; i++) {
        if (t >= frames[i].offset) seg = i;
      }
      const p0 = points[seg];
      const p1 = points[Math.min(seg + 1, points.length - 1)];
      const segSpan = Math.max(0.0001, frames[Math.min(seg + 1, frames.length - 1)].offset - frames[seg].offset);
      const localT = Math.min(1, Math.max(0, (t - frames[seg].offset) / segSpan));
      const curX = p0.x + (p1.x - p0.x) * localT;
      const curY = p0.y + (p1.y - p0.y) * localT;
      const dx = p1.x - p0.x;
      if (Math.abs(dx) > 0.5) {
        token.style.setProperty('--explorer-facing', dx < -0.5 ? '-1' : '1');
      }
      const dustDir = dx < -0.5 ? 1 : -1;
      if (p1.cell >= 1 && !pulsedSegments.has(seg)) {
        pulsedSegments.add(seg);
        pulseCell(p1.cell);
        spawnDust(curX + 1.75, curY + 6.2, dustDir);
        lastDustAt = now;
      } else if (animation.playState === 'running' && now - lastDustAt >= 190) {
        spawnDust(curX + 1.75, curY + 6.2, dustDir);
        lastDustAt = now;
      }
      if (t < 1 && animation.playState !== 'finished' && animation.playState !== 'idle') {
        runTrackers.set(token, requestAnimationFrame(track));
      } else {
        runTrackers.delete(token);
      }
    };
    runTrackers.set(token, requestAnimationFrame(track));

    if (!document.getElementById('teacherFreezeModal')?.classList.contains('hidden')) animation.pause();
    return true;
  }

  const afterMove = (token, callback) => {
    const animation = runs.get(token);
    if (!animation) return setTimeout(callback, 700);
    animation.finished.then(() => {
      const raf = runTrackers.get(token);
      if (raf) cancelAnimationFrame(raf);
      runTrackers.delete(token);
      if (runs.get(token) === animation) runs.delete(token);
      if (token.isConnected) {
        token.style.setProperty('--explorer-facing', '1');
        token.classList.add('just-landed');
        setTimeout(() => token.classList.remove('just-landed'), 300);
        callback();
      }
    }).catch(() => {
      const raf = runTrackers.get(token);
      if (raf) cancelAnimationFrame(raf);
      runTrackers.delete(token);
    });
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
  const road = document.createElement('div');
  road.className = 'explorer-entry-road';
  road.setAttribute('aria-hidden', 'true');
  const badge = document.createElement('span');
  badge.className = 'explorer-dock-badge';
  badge.textContent = 'START 起點';
  const arrow = document.createElement('span');
  arrow.className = 'explorer-dock-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  arrow.innerHTML = '<svg viewBox="0 0 18 24"><path d="M3 5l6 7-6 7M10 5l6 7-6 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  road.append(badge, arrow);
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

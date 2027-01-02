/* =========================================================
   UFO 綁架大逃亡：星際牧場保衛戰 — renderer.js
   整合四足關節奔跑動畫、極光星塵與螢火蟲、UFO 動態光束追擊、
   以及安全穀倉逃脫＋外星牽引光束綁架雙段電影級結局
   ========================================================= */
(function (global) {
  'use strict';

  const TAU = Math.PI * 2;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (id) => document.getElementById(id);

  // 本地關節座標 (120 × 100 畫布): [後臀, 前肩, 腹底, 毛色, 陰影, 蹄色]
  const rigs = [
    [32, 66, 80, '#f5e2db', '#996e64', '#362234'], // 0 乳牛
    [30, 67, 80, '#fff0cd', '#be886f', '#4e3039'], // 1 綿羊
    [31, 67, 80, '#ffb3ad', '#b74862', '#762e40'], // 2 小豬
    [32, 64, 81, '#ffe4ac', '#b27746', '#553121'], // 3 羊駝
    [33, 68, 80, '#fff4dc', '#ce894d', '#382537'], // 4 牧羊犬
    [31, 66, 80, '#d98a4e', '#8c4f27', '#2f1c14'], // 5 小馬
    [33, 66, 80, '#ffffff', '#dfd4de', '#f4a3b8'], // 6 小兔
    [33, 67, 80, '#ffb35c', '#c76b24', '#fff3e0']  // 7 橘貓
  ].map((parts, i) => {
    const image = new Image();
    const fallback = new Image();
    image.src = `art/body${i}.webp`;
    fallback.src = i < 5 ? `art/pilot${i}.webp` : `art/racer${i}.webp`;
    return { parts, image, fallback };
  });

  const meadow = new Image();
  meadow.src = 'art/farm.webp';

  let captureStart = 0;
  let chaseDirty = true;
  let targets = [];
  let shipX = 0;
  let shipY = 0;
  let lastFrame = 0;
  let crowdBuffer = null;
  let tauntTimer = null;
  let stateGetter = () => ({ phase: 'idle', teams: [], sdTeams: [], trailingIds: [] });

  function initParticles() {
    ['starsLayer', 'briefStars'].forEach((id) => {
      const layer = $(id);
      if (!layer || layer.children.length > 0) return;
      const count = id === 'briefStars' ? 42 : 54;
      for (let i = 0; i < count; i++) {
        const s = document.createElement('div');
        s.className = 'star';
        const size = (Math.random() * 2.4 + 1).toFixed(1);
        s.style.cssText = `width:${size}px;height:${size}px;left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 68).toFixed(1)}%;--dur:${(Math.random() * 3 + 1.5).toFixed(1)}s`;
        layer.appendChild(s);
      }
    });

    const fireflies = $('firefliesLayer');
    if (fireflies && fireflies.children.length === 0) {
      for (let i = 0; i < 16; i++) {
        const f = document.createElement('div');
        f.className = 'firefly';
        f.style.cssText = `left:${(Math.random() * 92 + 4).toFixed(1)}%;top:${(Math.random() * 48 + 46).toFixed(1)}%;--dur:${(Math.random() * 4 + 3.2).toFixed(1)}s;animation-delay:${(Math.random() * 3).toFixed(1)}s`;
        fireflies.appendChild(f);
      }
    }

    const capture = $('capture');
    if (capture && !capture.querySelector('.spark')) {
      for (let i = 0; i < 36; i++) {
        const light = document.createElement('i');
        light.className = i < 3 ? 'pulse' : 'spark';
        light.style.setProperty('--x', `${(35 + Math.random() * 30).toFixed(1)}%`);
        light.style.setProperty('--delay', `${(i < 3 ? 1 + i * 0.25 : 1.45 + Math.random() * 0.75).toFixed(2)}s`);
        capture.appendChild(light);
      }
    }
  }

  function prepareCrowdAudio(soundFX) {
    if (!soundFX || !soundFX.ctx || crowdBuffer) return;
    fetch('art/cheer.mp3')
      .then((r) => r.arrayBuffer())
      .then((b) => soundFX.ctx.decodeAudioData(b))
      .then((buf) => { crowdBuffer = buf; })
      .catch(() => {});
  }

  function drawLimb(c, x, y, knee, ankle, fur, shade, hoof, far) {
    c.save();
    if (far) c.globalAlpha = 0.96;
    const [kx, ky] = knee;
    const [ax, ay] = ankle;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(kx, ky);
    c.lineTo(ax, ay);
    const tint = c.createLinearGradient(x - 5, y, x + 7, y + 15);
    tint.addColorStop(0, fur);
    tint.addColorStop(0.5, fur);
    tint.addColorStop(1, shade);
    c.lineWidth = 8.6;
    c.strokeStyle = '#452334';
    c.stroke();
    c.lineWidth = 6.8;
    c.strokeStyle = far ? shade : tint;
    c.stroke();
    c.translate(ax, ay);
    c.rotate(Math.atan2(ay - ky, ax - kx) - Math.PI / 2);
    c.fillStyle = hoof;
    c.beginPath();
    c.ellipse(0, 0.8, 4.4, 3.9, 0, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.fillRect(-1, -1.5, 2.8, 1.2);
    c.restore();
  }

  function pose(canvas, time, struggle) {
    if (!canvas) return;
    const id = Math.max(0, Math.min(rigs.length - 1, Number(canvas.dataset.id) || 0));
    const { image, parts, fallback } = rigs[id];
    const [back, front, bottom, fur, shade, hoof] = parts;
    const c = canvas.getContext('2d');
    const scale = canvas.width / 120;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.clearRect(0, 0, 120, 100);

    if (!image.naturalWidth) {
      if (fallback.naturalWidth) c.drawImage(fallback, 10, 0, 100, 98);
      return;
    }

    const t = reduced.matches ? 0.34 : time / (struggle ? 320 : 560) + id * 0.17;
    const wave = t * TAU;
    const bob = struggle ? 1.8 * Math.sin(wave) : 2.2 * Math.cos(2 * wave);
    c.save();
    c.translate(60, 48 + bob);
    c.rotate((struggle ? 0.16 : 0.033) * Math.sin(wave));
    c.translate(-60, -48);

    function leg(fore, far) {
      const x = (fore ? front : back) + (far ? 4 : 0);
      const y = bottom - 8;
      const a = wave + (far ? Math.PI : 0) + (fore ? Math.PI * 0.84 : 0);
      const swing = Math.cos(a);
      const fold = Math.max(0, -Math.sin(a));
      const stride = struggle ? 13 : 11.5;
      const ax = x + stride * swing + (fore ? 2.5 : -2);
      const ay = struggle ? y + 11 + 6.5 * Math.sin(a * 1.5) : 92 - bob - 8.5 * fold - 3 * swing * swing;
      const bend = (fore ? 1 : -1) * (2.2 + fold * 4.2);
      drawLimb(c, x, y, [(x + ax) / 2 + bend, (ay + y) / 2 - 1.5], [ax, ay], fur, shade, hoof, far);
    }

    leg(false, true);
    leg(true, true);
    leg(false, false);
    leg(true, false);
    const h = id === 3 ? 81 : 77;
    const w = Math.min(112, (h * image.naturalWidth) / image.naturalHeight);
    const drawH = (w * image.naturalHeight) / image.naturalWidth;
    c.drawImage(image, 56 - w / 2, bottom - drawH, w, drawH);
    c.restore();
  }

  function showTaunt(text, duration = 2600) {
    const el = $('ufoTaunt');
    if (!el || !text) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(tauntTimer);
    tauntTimer = setTimeout(() => el.classList.remove('show'), duration);
  }

  function markChaseDirty() {
    chaseDirty = true;
  }

  function updateChase(now, dt) {
    const stage = $('stageArea');
    const ship = $('ufoWrapper');
    const svg = $('beamOverlay');
    if (!stage || !ship || !svg) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width) return;

    const info = stateGetter();
    if (chaseDirty) {
      targets = info.trailingIds || [];
      svg.innerHTML = targets
        .map(() => '<path fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-opacity="0.65" stroke-width="1.6"/>')
        .join('');
      chaseDirty = false;
    }

    const points = targets
      .map((id) => {
        const el = $(`racer-${id}`);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return [r.left - rect.left + r.width * 0.48, r.top - rect.top + r.height * 0.65];
      })
      .filter(Boolean);

    if (points.length === 0) return;

    const [tx, ty] = points[reduced.matches ? 0 : Math.floor(now / 2100) % points.length];
    const w = ship.offsetWidth || 150;
    const h = ship.offsetHeight || 115;
    const offset = tx > rect.width * 0.56 ? -1 : 1;
    const destX = Math.max(rect.width * 0.24, Math.min(rect.width * 0.9 - w / 2, tx + offset * (w * 0.92 + ty * 0.26)));
    const destY = Math.max(h * 1.12, ty - rect.height * 0.3);

    const k = !shipX || reduced.matches ? 1 : 1 - Math.exp(-dt / 310);
    shipX += (destX - shipX) * k;
    shipY += (destY - shipY) * k;
    const drift = reduced.matches ? 0 : Math.sin(now / 410) * 4;
    const topPos = Math.max(40, shipY - h * 0.88 + drift);
    ship.style.transform = `translate3d(${(shipX - w / 2).toFixed(1)}px, ${topPos.toFixed(1)}px, 0)`;

    points.forEach(([x, y], i) => {
      const path = svg.children[i];
      if (!path) return;
      const dx = x - shipX;
      const dy = y - shipY - drift;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const r = Math.min(30, rect.height * 0.068);
      path.setAttribute('d', `M${shipX - 6} ${shipY + drift}l12 0 L${x + nx * r} ${y + ny * r} L${x - nx * r} ${y - ny * r} Z`);
    });
  }

  function animateLoop(now) {
    requestAnimationFrame(animateLoop);
    const dt = now - lastFrame;
    if (dt < 28) return;
    lastFrame = now;

    const captureEl = $('capture');
    if (captureEl && !captureEl.classList.contains('hidden')) {
      pose(captureEl.querySelector('.victim'), now - captureStart, now - captureStart > 1200);
      return;
    }

    const info = stateGetter();
    if (info.isPlaying && !document.body.classList.contains('reading')) {
      document.querySelectorAll('.runner').forEach((c) => pose(c, now, false));
      updateChase(now, dt);
    }
  }

  function captureTeam(team, soundFX, onDone) {
    const scene = $('capture');
    const signal = $('signal');
    const playScreen = $('screen-play');
    const timers = [];

    $('finaleModal')?.classList.add('hidden');
    if (playScreen) playScreen.inert = true;
    scene.querySelector('.victim').dataset.id = String(team.id % rigs.length);
    captureStart = performance.now();
    signal.textContent = `${team.name}　鎖定！`;
    scene.classList.remove('hidden');
    $('skip')?.focus({ preventScroll: true });

    const cue = (ms, fn) => timers.push(setTimeout(fn, ms));
    function finish() {
      timers.forEach(clearTimeout);
      scene.classList.add('hidden');
      if (playScreen) playScreen.inert = false;
      onDone();
    }
    $('skip').onclick = finish;

    if (reduced.matches) {
      cue(1200, finish);
      return;
    }
    for (let i = 0; i < 3; i++) {
      cue(700 + i * 550, () => {
        signal.textContent = `${team.name}　${3 - i}`;
        soundFX.playTone(420 + 120 * i, 'triangle', 0.28, 0.19, 240);
      });
    }
    cue(2350, () => {
      signal.textContent = '牽引光束啟動！';
      soundFX.abduct();
    });
    cue(3950, () => {
      signal.textContent = '捕捉成功！';
      soundFX.playTone(850, 'sine', 0.72, 0.13, 65);
    });
    cue(4950, finish);
  }

  function playEnding(lastTeam, safeTeams, soundFX, onDone) {
    const scene = $('escapeScene');
    const screen = $('homeRun');
    const c = screen.getContext('2d');
    const barn = document.querySelector('.barn-art');
    const ship = document.querySelector('.ufo-svg');
    const playScreen = $('screen-play');

    const actors = [...safeTeams, lastTeam].map((team) => {
      const sprite = document.createElement('canvas');
      sprite.width = 360;
      sprite.height = 300;
      sprite.dataset.id = String(team.id % rigs.length);
      return { team, sprite };
    });

    const arrival = 2.05;
    const spacing = 0.82;
    const shut = arrival + Math.max(0, safeTeams.length - 1) * spacing + 0.35;
    const start = performance.now();
    let frame = null;
    let closed = false;
    let source = null;
    let previous = -1;

    const clamp = (v) => Math.max(0, Math.min(1, v));
    const ease = (v) => { const x = clamp(v); return x * x * (3 - 2 * x); };
    const mix = (a, b, v) => a + (b - a) * v;

    $('finaleModal')?.classList.add('hidden');
    if (playScreen) playScreen.inert = true;
    scene.classList.remove('hidden');
    $('skipHome')?.focus({ preventScroll: true });

    function finish(skip) {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(frame);
      if (source) { try { source.stop(); } catch (_) {} }
      scene.classList.add('hidden');
      function revealResult() {
        if (playScreen) playScreen.inert = false;
        onDone();
      }
      if (skip || !lastTeam) revealResult();
      else captureTeam(lastTeam, soundFX, revealResult);
    }
    $('skipHome').onclick = () => finish(true);

    function cues(t) {
      const fire = (at, fn) => { if (previous < at && t >= at && t - at < 0.5) fn(); };
      fire(0.32, () => soundFX.playTone(105, 'triangle', 0.6, 0.16, 340));
      fire(1.55, () => {
        if (!crowdBuffer || !soundFX.enabled || !soundFX.ctx) return;
        const ctx = soundFX.ctx;
        const g = ctx.createGain();
        source = ctx.createBufferSource();
        source.buffer = crowdBuffer;
        source.connect(g);
        g.connect(ctx.destination);
        const at = ctx.currentTime;
        g.gain.setValueAtTime(0.62, at);
        g.gain.setValueAtTime(0.62, at + Math.max(0.2, shut - 1.85));
        g.gain.linearRampToValueAtTime(0, at + Math.max(0.5, shut - 1.45));
        source.start();
      });
      safeTeams.forEach((_, i) => fire(arrival + i * spacing, () => soundFX.playTone(720, 'sine', 0.18, 0.1, 1200)));
      if (lastTeam) {
        fire(shut + 0.36, () => soundFX.playTone(158, 'triangle', 0.42, 0.3, 32));
        fire(shut + 0.86, () => soundFX.playTone(195, 'sine', 0.82, 0.18, 48));
      }
      previous = t;
    }

    function paint(now) {
      if (closed) return;
      const t = (now - start) / 1000;
      const quiet = reduced.matches;
      const endTime = lastTeam ? (quiet ? 1.6 : shut + 2.0) : (quiet ? 1.6 : shut + 0.9);
      if (t > endTime) {
        finish(false);
        return;
      }
      if (!quiet) cues(t);

      const W = Math.min(1920, Math.round(innerWidth * (window.devicePixelRatio || 1)));
      const H = Math.round((W * innerHeight) / innerWidth);
      if (screen.width !== W || screen.height !== H) {
        screen.width = W;
        screen.height = H;
      }
      const m = Math.min(W, H);
      const size = Math.min(0.43 * W, 0.68 * H);
      const scale = size / 310;
      const left = W - size - 0.017 * W;
      const base = H * 0.87 - (size * 373) / 310;
      const doorX = left + 120 * scale;
      const doorY = base + 309 * scale;
      const light = quiet ? 1 : ease((t - 0.3) / 0.64) * (1 - ease((t - shut) / 0.36));
      const dark = lastTeam ? (quiet ? 0 : ease((t - shut - 0.2) / 0.68)) : 0;
      const arrived = quiet ? safeTeams.length : Math.max(0, Math.min(safeTeams.length, 1 + Math.floor((t - arrival) / spacing)));

      c.fillStyle = '#07172a';
      c.fillRect(0, 0, W, H);
      if (meadow.naturalWidth) {
        const bg = Math.max(W / meadow.width, H / meadow.height);
        c.drawImage(meadow, (W - meadow.width * bg) / 2, (H - meadow.height * bg) / 2, meadow.width * bg, meadow.height * bg);
      }
      c.fillStyle = 'rgba(3,20,49,0.28)';
      c.fillRect(0, 0, W, H);

      const glow = (x, y, r, color) => {
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, color);
        g.addColorStop(1, 'transparent');
        c.fillStyle = g;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      };
      const text = (msg, x, y, px, color = '#fff') => {
        c.font = `900 ${px}px "Noto Sans TC", system-ui, sans-serif`;
        c.fillStyle = color;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.shadowColor = '#071125';
        c.shadowBlur = 7;
        c.fillText(msg, x, y);
        c.shadowBlur = 0;
      };

      c.save();
      c.translate(left, base);
      c.scale(scale, scale);
      if (barn && barn.naturalWidth) {
        c.drawImage(barn, 0, 0, 310, 373);
        c.save();
        c.beginPath();
        c.rect(84, 206, 73, 108);
        c.clip();
        for (const side of [-1, 1]) {
          const x = side < 0 ? 83 - 38 * light : 120 + 38 * light;
          c.drawImage(barn, side < 0 ? 80 : 310, 414, 85, 210, x, 206, 39, 108);
          c.fillStyle = '#39191c';
          c.fillRect(x + (side < 0 ? 36 : 0), 206, 2, 108);
        }
        c.restore();
      }
      c.globalAlpha = light;
      glow(118, 270, 100, '#ffcb50bc');
      c.save();
      c.translate(79, 324);
      c.scale(1, 0.22);
      glow(0, 0, 153, '#ffd96dce');
      c.restore();
      c.restore();

      c.fillStyle = `rgba(2,7,25,${dark * 0.72})`;
      c.fillRect(0, 0, W, H);

      const loneX = 0.32 * W;
      const loneY = 0.79 * H;
      if (dark && ship && ship.naturalWidth) {
        const sx = mix(0.08 * W, loneX, ease((t - shut - 0.35) / 0.89));
        const sy = H * 0.34;
        glow(loneX, loneY, 0.27 * m, '#ff477466');
        c.fillStyle = '#ff245754';
        c.beginPath();
        c.moveTo(sx, sy);
        c.lineTo(loneX - 0.17 * m, loneY);
        c.lineTo(loneX + 0.17 * m, loneY);
        c.fill();
        c.drawImage(ship, sx - 0.16 * m, sy - 0.22 * m, 0.32 * m, 0.246 * m);
      }

      for (let i = actors.length - 1; i >= 0; i--) {
        const { team, sprite } = actors[i];
        if (!team) continue;
        const loser = lastTeam && team.id === lastTeam.id;
        const end = arrival + i * spacing;
        if (!loser && i < arrived) continue;
        const run = quiet ? 0 : ease((t - end + 1.94) / 1.56);
        const inside = quiet || loser ? 0 : clamp((t - end + 0.38) / 0.38);
        const fromX = W * (loser ? 0.105 : 0.48 - 0.091 * i);
        const ground = H * (loser ? 0.83 : 0.8 - 0.067 * i);
        const X = loser ? mix(fromX, loneX, ease((t - shut + 0.55) / 1.1)) : mix(fromX, doorX, run);
        const Y = loser ? mix(ground, loneY, ease((t - shut + 0.55) / 1.1)) : mix(ground, doorY, run) - inside * 47 * scale;
        const h = loser ? m * (0.175 + dark * 0.095) : mix((0.178 - 0.009 * i) * m, 54 * scale, run) * (1 - 0.58 * inside);
        pose(sprite, quiet ? 0 : t * 1300, loser && dark > 0.35);
        c.save();
        c.globalAlpha = 1 - ease(inside);
        c.beginPath();
        c.ellipse(X, Y, h * 0.46, h * 0.07, 0, 0, TAU);
        c.fillStyle = '#02091275';
        c.fill();
        if (inside > 0) {
          c.beginPath();
          c.rect(doorX - 36 * scale, base + 206 * scale, 72 * scale, 110 * scale);
          c.clip();
        }
        c.drawImage(sprite, X - h * 0.57, Y - h, h * 1.2, h);
        if (!loser && run < 0.8) text(team.short || `${team.id + 1} 組`, X, Y - h * 0.99, 0.032 * m, team.color);
        c.restore();
      }

      for (let i = 0; i < arrived && !quiet; i++) {
        const p = (t - arrival - i * spacing) / 0.72;
        if (p < 0 || p > 1) continue;
        c.save();
        c.globalAlpha = 1 - p;
        for (let j = 0; j < 19; j++) {
          const angle = j * 2.4;
          c.fillStyle = j % 2 ? safeTeams[i].color : '#fff09b';
          c.fillRect(doorX + Math.cos(angle) * p * 0.22 * m, doorY - 0.09 * m + Math.sin(angle) * p * 0.19 * m + 0.11 * m * p * p, 7, 10);
        }
        c.restore();
      }

      const banner = c.createLinearGradient(0, 0, 0, 0.22 * H);
      banner.addColorStop(0, 'rgba(3,13,37,0.92)');
      banner.addColorStop(1, 'rgba(3,13,37,0)');
      c.fillStyle = banner;
      c.fillRect(0, 0, W, 0.22 * H);
      const headline = dark > 0.35 && lastTeam
        ? `只剩 ${lastTeam.name}！`
        : arrived === safeTeams.length
          ? '安全組全數衝進穀倉！'
          : '快跑！衝進安全紅穀倉！';
      text(headline, W * 0.5, H * 0.088, Math.min(0.058 * m, W * 0.044), dark > 0.35 ? '#ffbbc7' : '#ffedb0');

      if (safeTeams.length > 0) {
        const cell = Math.min(W * 0.215, (W * 0.94) / Math.max(1, safeTeams.length), m * 0.34);
        safeTeams.forEach((team, i) => {
          const x = W / 2 + (i - (safeTeams.length - 1) / 2) * cell;
          const ok = i < arrived;
          c.fillStyle = ok ? '#064841ed' : '#06122be8';
          c.strokeStyle = ok ? '#77ffd3' : '#7283ae';
          c.lineWidth = 2;
          c.beginPath();
          c.roundRect(x - cell * 0.46, H * 0.91, cell * 0.92, m * 0.075, 10);
          c.fill();
          c.stroke();
          text(`${team.short || team.name} ${ok ? '✓ 安全' : '奔跑中'}`, x, H * 0.91 + 0.037 * m, Math.min(cell * 0.11, m * 0.028), ok ? '#95ffda' : '#fff');
        });
      }

      frame = requestAnimationFrame(paint);
    }

    frame = requestAnimationFrame(paint);
  }

  global.UfoRenderer = {
    init(getter) {
      stateGetter = getter;
      initParticles();
      requestAnimationFrame(animateLoop);
    },
    markChaseDirty,
    showTaunt,
    prepareCrowdAudio,
    playEnding,
    captureTeam
  };
})(window);

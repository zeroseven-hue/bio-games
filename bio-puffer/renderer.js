/* 《貪吃河豚 99：深海九九心理戰》視覺與打氣球式連續充氣動態引擎 (bio-puffer/renderer.js) */
window.PufferRenderer = (() => {
  'use strict';

  const SPRITE_ORDER = ['PLUS4', 'MINUS3', 'FLEX2', 'PASS', 'REVERSE', 'TARGET', 'SET99', 'WASABI'];
  const COLORS = {
    PLUS4: '#ffb440',
    MINUS3: '#58e3df',
    FLEX2: '#9fb4ff',
    PASS: '#8be8a4',
    REVERSE: '#ffd35a',
    TARGET: '#ff9696',
    SET99: '#ff7956',
    WASABI: '#b8ef43'
  };

  const quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paceMs = (remain) => (remain <= 1 ? 560 : remain <= 2 ? 740 : 980);
  const stageFace = (stage) => {
    const label = ['', '悠哉期待', '鼓腮微脹', '紅溫警戒', '撐爆暈頭轉向'][stage] || '河豚';
    return `<span role="img" aria-label="泡泡・${label}" class="bubbles m${stage}"></span>`;
  };

  // 🎈 綜藝灌大氣球級：面積暴漲 7.5 倍曲線
  // 0% = 0.38（超迷你小河豚，離紅線超遠）→ 50% = 0.75 → 95% = 1.02（塞滿爆破紅環！）→ 100%+ = 1.26（衝破紅線！）
  let liveInflationRatio = 0;

  function computeScale(feedCount, limit) {
    const safeLimit = Math.max(1, Number(limit) || 20);
    const val = Math.max(0, Number(feedCount) || 0);
    if (val >= safeLimit) return 1.26;
    const ratio = Math.min(1, val / safeLimit);
    return Number((0.38 + Math.pow(ratio, 0.78) * 0.66).toFixed(3));
  }

  function applyScale(feedCount, limit) {
    const safeLimit = Math.max(1, Number(limit) || 20);
    liveInflationRatio = Math.min(1.08, Math.max(0, (Number(feedCount) || 0) / safeLimit));
    const actor = document.getElementById('pufferActor');
    if (actor) {
      actor.style.setProperty('--puffer-scale', String(computeScale(feedCount, limit)));
    }
  }

  function setPreviewDelta(feedCount, limit, delta) {
    const ring = document.getElementById('previewRing');
    if (!ring) return;
    if (!delta || delta <= 0) {
      ring.classList.remove('show', 'boom');
      return;
    }
    const target = feedCount + delta;
    const scale = Math.min(1.18, computeScale(target, limit));
    ring.style.setProperty('--preview-scale', String(scale));
    ring.classList.add('show');
    ring.classList.toggle('boom', target >= limit);
  }

  function cardArt(cardId, sizeClass = '') {
    const idx = SPRITE_ORDER.indexOf(cardId);
    const col = idx >= 0 ? idx % 4 : 0;
    const row = idx >= 4 ? 1 : 0;
    const meta = window.PufferShared.CARD_DEFS[cardId];
    const title = meta ? meta.name : cardId;
    return `<span class="illustration ${sizeClass}" role="img" aria-label="${title}" style="background-position:${(col * 100) / 3}% ${row * 100}%"></span>`;
  }

  function energyCells(team) {
    const e = Math.max(0, Math.min(5, Number(team.energy) || 0));
    const items = Array.from({ length: 5 }, (_, i) => `<i class="${i < e ? 'filled' : ''}"></i>`).join('');
    return `<span class="cells" aria-label="研究能量 ${e}/5">${items}</span>`;
  }

  function tween(el, frames, duration, delay = 0) {
    if (!el || quiet() || typeof el.animate !== 'function') return;
    el.animate(frames, { duration, delay, easing: 'cubic-bezier(.2,.68,.32,1)', fill: 'backwards' });
  }

  function popLabel(container, text, isDown = false) {
    if (!container || quiet()) return;
    const el = document.createElement('span');
    el.className = `pump-pop${isDown ? ' down' : ''}`;
    el.textContent = text;
    container.appendChild(el);
    tween(
      el,
      [
        { transform: 'translate(-50%, 6px) scale(0.55)', opacity: 0 },
        { transform: 'translate(-50%, -10px) scale(1.25)', opacity: 1, offset: 0.35 },
        { transform: 'translate(-50%, -46px) scale(0.95)', opacity: 0 }
      ],
      680
    );
    setTimeout(() => el.remove(), 720);
  }

  function spawnSweat(container) {
    if (!container || quiet()) return;
    const drop = document.createElement('i');
    drop.className = 'sweat-drop';
    const side = Math.random() < 0.5 ? -1 : 1;
    drop.style.left = `${50 + side * (22 + Math.random() * 14)}%`;
    drop.style.top = `${18 + Math.random() * 14}%`;
    container.appendChild(drop);
    tween(
      drop,
      [
        { transform: 'translate(0, 0) scale(0.5)', opacity: 0 },
        { transform: `translate(${side * 12}px, -4px) scale(1.1)`, opacity: 0.95, offset: 0.3 },
        { transform: `translate(${side * 20}px, 34px) scale(0.8)`, opacity: 0 }
      ],
      640
    );
    setTimeout(() => drop.remove(), 680);
  }

  function spawnVentBubbles(container, count = 18) {
    if (!container || quiet()) return;
    for (let i = 0; i < count; i++) {
      const b = document.createElement('i');
      const sz = 10 + (i % 5) * 5;
      b.className = 'vent-bubble';
      b.style.width = `${sz}px`;
      b.style.height = `${sz}px`;
      b.style.left = `${34 + Math.random() * 32}%`;
      b.style.top = `${42 + Math.random() * 18}%`;
      container.appendChild(b);
      const driftX = (Math.random() - 0.5) * 90;
      const driftY = -90 - Math.random() * 80;
      tween(
        b,
        [
          { transform: 'translate(0, 0) scale(0.35)', opacity: 0 },
          { transform: `translate(${driftX * 0.4}px, ${driftY * 0.4}px) scale(1.05)`, opacity: 0.95, offset: 0.3 },
          { transform: `translate(${driftX}px, ${driftY}px) scale(0.75)`, opacity: 0 }
        ],
        680 + (i % 6) * 80,
        i * 35
      );
      setTimeout(() => b.remove(), 1250 + i * 35);
    }
  }

  function spray(el, count, color, range, delay = 0) {
    if (!el || quiet()) return;
    for (let i = 0; i < count; i++) {
      const b = document.createElement('i');
      const angle = (2 * Math.PI * i) / count;
      const dist = range * (0.55 + Math.random() * 0.55);
      b.className = 'droplet';
      b.style.setProperty('--tint', i % 3 ? color : '#fffbd0');
      el.appendChild(b);
      const x = Math.cos(angle) * dist;
      const y = Math.sin(angle) * dist;
      tween(
        b,
        [
          { transform: 'scale(.2)', opacity: 0 },
          { opacity: 1, offset: 0.1 },
          { transform: `translate(${x}px,${y}px) rotate(165deg)`, opacity: 1, offset: 0.65 },
          { transform: `translate(${x * 1.15}px,${y + 62}px) rotate(240deg)`, opacity: 0 }
        ],
        780 + (i % 6) * 75,
        delay
      );
      setTimeout(() => b.remove(), delay + 1200);
    }
  }

  function updateMeterDOM(val, limit, isBoom) {
    const numEl = document.getElementById('meterNum');
    const fillEl = document.getElementById('meterFill');
    const gapEl = document.getElementById('gap');
    const stagePanel = document.getElementById('stagePanel');
    const S = window.PufferShared;
    if (numEl) numEl.textContent = String(Math.round(val));
    if (fillEl) {
      fillEl.style.width = `${Math.min(100, (val / Math.max(1, limit)) * 100)}%`;
      const st = S.getPufferStage(val, limit, isBoom);
      fillEl.style.background = st === 1 ? '#4ecdc4' : st === 2 ? '#f4a261' : '#e63946';
    }
    if (gapEl) {
      const rem = limit - val;
      gapEl.textContent = rem <= 0 ? '撐爆了！' : rem === 1 ? '⚠️ 最後 1 點！' : `再餵 ${rem} 就爆！`;
    }
    if (stagePanel) {
      const rem = limit - val;
      const hot = rem > 0 && rem <= (limit >= 100 ? 6 : 4);
      stagePanel.dataset.heat = hot ? (rem === 1 ? 'last' : 'high') : 'off';
    }
  }

  // 🎈 階梯式「打氣球」充氣動畫：一顆一顆飛入、一格一格變大、音高一階一階升高
  function pumpFeedSteps({ from, to, limit, stepsCount, onComplete }) {
    const fish = document.getElementById('pufferBox');
    const actor = document.getElementById('pufferActor');
    const S = window.PufferShared;
    setPreviewDelta(from, limit, 0);

    const delta = to - from;
    if (quiet() || !fish || !actor || delta <= 0) {
      applyScale(to, limit);
      updateMeterDOM(to, limit, to >= limit);
      if (onComplete) onComplete();
      return;
    }

    const totalSteps = Math.max(1, Math.min(5, stepsCount || (delta <= 4 ? delta : 4)));
    const interval = 360;
    let i = 0;

    function nextBeat() {
      i += 1;
      const val = i === totalSteps ? to : Math.round(from + (delta * i) / totalSteps);
      const stepDelta = i === totalSteps ? val - Math.round(from + (delta * (i - 1)) / totalSteps) : Math.max(1, Math.round(delta / totalSteps));
      const ratio = val / Math.max(1, limit);

      // 飼料拋物線飛入
      const pellet = document.createElement('i');
      pellet.className = 'pellet';
      fish.appendChild(pellet);
      tween(
        pellet,
        [
          { transform: 'translate(132px, -96px) scale(0.65)', opacity: 0 },
          { transform: 'translate(68px, -78px) scale(1.05)', opacity: 1, offset: 0.45 },
          { transform: 'translate(0, 8px) scale(0.35)', opacity: 0 }
        ],
        260
      );
      setTimeout(() => pellet.remove(), 280);

      // 吞下去瞬間：打氣變大 + 肚皮球面撐圓 + 強烈橫向擠壓回彈 + 音調升高 + +1! 浮字
      setTimeout(() => {
        liveInflationRatio = Math.min(1.08, ratio);
        const s = computeScale(val, limit);
        actor.style.setProperty('--puffer-scale', String(s));
        tween(
          actor,
          [
            { transform: `scale(${(s * 0.91).toFixed(3)}, ${(s * 1.12).toFixed(3)})` },
            { transform: `scale(${(s * 1.24).toFixed(3)}, ${(s * 0.85).toFixed(3)})`, offset: 0.4 },
            { transform: `scale(${(s * 0.94).toFixed(3)}, ${(s * 1.09).toFixed(3)})`, offset: 0.72 },
            { transform: `scale(${s})` }
          ],
          330
        );
        updateMeterDOM(val, limit, val >= limit);
        popLabel(fish, `+${stepDelta}!`, false);
        S.SoundFX.pumpStep(ratio);
        tween(document.getElementById('meterNum'), [{ transform: 'scale(1)' }, { transform: 'scale(1.42)' }, { transform: 'scale(1)' }], 280);
      }, 175);

      if (i < totalSteps) {
        setTimeout(nextBeat, interval);
      } else {
        setTimeout(() => { if (onComplete) onComplete(); }, 520);
      }
    }
    nextBeat();
  }

  // 💨 打嗝洩氣縮肚子動畫
  function deflateSteps({ from, to, limit, onComplete }) {
    const fish = document.getElementById('pufferBox');
    const actor = document.getElementById('pufferActor');
    const S = window.PufferShared;
    setPreviewDelta(from, limit, 0);

    const drop = from - to;
    if (quiet() || !fish || !actor || drop <= 0) {
      applyScale(to, limit);
      updateMeterDOM(to, limit, false);
      if (onComplete) onComplete();
      return;
    }

    S.SoundFX.deflate();
    spawnVentBubbles(fish, Math.min(22, 10 + drop * 2));
    popLabel(fish, `-${drop}!`, true);

    const targetScale = computeScale(to, limit);
    actor.style.setProperty('--puffer-scale', String(targetScale));
    tween(
      actor,
      [
        { transform: `scale(${computeScale(from, limit)})` },
        { transform: `scale(${(targetScale * 0.84).toFixed(3)}, ${(targetScale * 1.12).toFixed(3)})`, offset: 0.52 },
        { transform: `scale(${targetScale})` }
      ],
      680
    );

    const startT = performance.now();
    const dur = 540;
    function step(now) {
      const p = Math.min(1, (now - startT) / dur);
      const cur = Math.round(from - drop * p);
      liveInflationRatio = Math.max(0, cur / Math.max(1, limit));
      updateMeterDOM(cur, limit, false);
      if (p < 1) requestAnimationFrame(step);
      else if (onComplete) setTimeout(onComplete, 260);
    }
    requestAnimationFrame(step);
  }

  let prevKey = '';
  let sweatTimer = null;

  function updateSweatLoop(stage, isBoom) {
    clearInterval(sweatTimer);
    sweatTimer = null;
    if (quiet() || isBoom || stage < 2) return;
    const ms = stage === 3 ? 680 : 1700;
    sweatTimer = setInterval(() => {
      const box = document.getElementById('pufferBox');
      if (!box || !box.isConnected) { clearInterval(sweatTimer); sweatTimer = null; return; }
      spawnSweat(box);
    }, ms);
  }

  function decorateStage(state, isHost) {
    const remain = state.limit - state.feedCount;
    const hot = remain > 0 && remain <= (state.mode === '99' ? 6 : 4);
    const zone = document.getElementById(isHost ? 'stagePanel' : 'playScreen');
    const fish = document.getElementById('pufferBox');
    if (zone) {
      zone.dataset.heat = hot ? (remain === 1 ? 'last' : 'high') : 'off';
      zone.style.setProperty('--pace', `${paceMs(remain)}ms`);
    }

    if (isHost) {
      applyScale(state.feedCount, state.limit);
      const stage = window.PufferShared.getPufferStage(state.feedCount, state.limit, state.phase === 'BOOM');
      updateSweatLoop(stage, state.phase === 'BOOM');
    }

    const key = [state.roundNumber, state.questionNo, state.phase, state.feedCount, state.lastResult?.message || ''].join('|');
    const fresh = key !== prevKey;
    prevKey = key;

    if (state.phase !== 'ANIMATING' || !state.lastResult) return;
    const r = state.lastResult;

    const revealId = r.wasabiTriggered ? 'WASABI' : r.cardId;
    if (revealId && COLORS[revealId]) {
      const box = document.getElementById(isHost ? 'stageOverlay' : 'mainActionCard');
      const meta = window.PufferShared.CARD_DEFS[revealId];
      if (box && meta) {
        const label = meta.getLabel(state.mode, state.limit);
        const headline = revealId === 'REVERSE'
          ? (state.direction === 1 ? '改為順時針 ↻' : '改為逆時針 ↺')
          : revealId === 'FLEX2'
          ? `${r.isBurp ? '消氣' : '加料'} ${label.replace('±', '')}`
          : label;

        box.innerHTML = `
          <div class="reveal" style="--foil:${COLORS[revealId]}">
            <div class="foil">${cardArt(revealId)}<b>${meta.name}</b></div>
            <div class="reveal-copy">
              <strong>${headline}</strong>
              <p>${window.PufferShared.escapeHtml(r.message)}</p>
            </div>
          </div>`;

        const glyph = box.querySelector('.illustration');
        const spin = revealId === 'REVERSE' ? (state.direction === 1 ? 360 : -360) : revealId === 'FLEX2' ? 180 : 0;
        tween(glyph, [{ transform: 'scale(.35)' }, { transform: `rotate(${spin}deg) scale(1.15)` }, { transform: `rotate(${spin}deg) scale(1)` }], 720, 260);
      }

      if (fresh && isHost && fish) {
        spray(fish, 18, COLORS[revealId], 130, 320);
        if (revealId === 'REVERSE') {
          tween(document.getElementById('dirBadge'), [{ transform: 'rotateX(180deg)' }, { transform: 'none' }], 520);
        }
      }
    }
  }

  function playBurstFinale(loserName, reasonText, onDone) {
    const S = window.PufferShared;
    const actor = document.getElementById('pufferActor');
    const stagePanel = document.getElementById('stagePanel');
    if (quiet()) {
      S.SoundFX.boom();
      if (onDone) onDone();
      return;
    }

    // 先在主舞台演 480ms「劇烈震動 + 極限充氣尖鳴 + 脹爆衝破紅線」蓄力！
    if (actor) actor.classList.add('over-inflate');
    if (stagePanel) stagePanel.classList.add('stage-shake');
    S.SoundFX.pumpSqueal();

    setTimeout(() => {
      if (actor) actor.classList.remove('over-inflate');
      if (stagePanel) stagePanel.classList.remove('stage-shake');

      // 短暫閃白衝擊波（Impact Flash）
      const flash = document.createElement('div');
      flash.className = 'finale-flash';
      document.body.appendChild(flash);
      setTimeout(() => flash.remove(), 460);

      const existing = document.getElementById('pufferFinaleDialog');
      if (existing) existing.remove();

      const dlg = document.createElement('dialog');
      dlg.id = 'pufferFinaleDialog';
      dlg.className = 'finale';
      dlg.innerHTML = `
        <div class="blast">
          <div class="blast-ring-2" aria-hidden="true"></div>
          <div class="charge">${stageFace(3)}</div>
          <div class="impact">${stageFace(4)}</div>
        </div>
        <h2>${S.escapeHtml(loserName || '河豚泡泡')} 撐爆了！</h2>
        <p>${S.escapeHtml(reasonText || '卡通氣泡滿天飛，準備抽出爆笑收尾任務！')}</p>
        <button type="button" class="btn-skip-finale">略過動畫 ›</button>`;
      document.body.appendChild(dlg);
      dlg.showModal();

      const blastEl = dlg.querySelector('.blast');
      spray(blastEl, 52, '#58f4ec', Math.min(window.innerWidth, window.innerHeight) * 0.5, 480);

      // 噴發搞笑星星氣泡碎片
      const icons = ['⭐', '✨', '💫', '🫧', '💥'];
      for (let i = 0; i < 16; i++) {
        const star = document.createElement('span');
        star.className = 'star-shard';
        star.textContent = icons[i % icons.length];
        blastEl.appendChild(star);
        const angle = (2 * Math.PI * i) / 16 + (Math.random() - 0.5) * 0.25;
        const dist = Math.min(window.innerWidth, window.innerHeight) * (0.28 + Math.random() * 0.22);
        tween(
          star,
          [
            { transform: 'translate(-50%, -50%) scale(0.3) rotate(0deg)', opacity: 0 },
            { opacity: 1, offset: 0.12 },
            { transform: `translate(calc(-50% + ${Math.cos(angle) * dist}px), calc(-50% + ${Math.sin(angle) * dist}px)) scale(1.25) rotate(260deg)`, opacity: 1, offset: 0.7 },
            { transform: `translate(calc(-50% + ${Math.cos(angle) * dist * 1.15}px), calc(-50% + ${Math.sin(angle) * dist + 55}px)) scale(0.6) rotate(360deg)`, opacity: 0 }
          ],
          960 + (i % 4) * 90,
          490
        );
        setTimeout(() => star.remove(), 1800);
      }

      const soundT = setTimeout(() => S.SoundFX.boom(), 480);
      const endT = setTimeout(() => { if (dlg.open) dlg.close(); }, 2550);
      const finish = () => {
        clearTimeout(soundT);
        clearTimeout(endT);
        dlg.remove();
        if (onDone) onDone();
      };
      dlg.addEventListener('close', finish, { once: true });
      dlg.querySelector('.btn-skip-finale').addEventListener('click', () => dlg.close());
    }, 480);
  }

  // Canvas 眨眼 + 擺鰭 + 餵食張嘴動畫
  const POSES = [
    null,
    [[140, 111, 23, 19], [198, 105, 10, 16], [179, 144, 19, 22]],
    [[127, 105, 24, 16], [190, 100, 10, 13], [163, 124, 14, 7]],
    [[131, 81, 23, 20], [181, 78, 11, 13], [169, 108, 10, 14]]
  ];
  const FINS = [null, [93, 147, 19, 16], [85, 132, 20, 15], [89, 141, 17, 13]];
  const CHEEK_TINTS = ['', '#259995', '#d97423', '#e85544'];
  let rafId = 0;

  function animateMascot(state) {
    cancelAnimationFrame(rafId);
    const el = document.querySelector('#pufferActor .bubbles');
    if (!el || quiet()) return;
    const match = el.className.match(/m([1-4])/);
    const stage = match ? Number(match[1]) : 1;
    const pts = POSES[stage];
    if (!pts) return;

    const pic = new Image();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.height = 490;
    canvas.setAttribute('aria-hidden', 'true');
    const start = performance.now();
    const feeding = state.phase === 'ANIMATING' && state.lastResult?.type === 'FEED';

    pic.onload = () => {
      if (!el.isConnected) return;
      el.appendChild(canvas);
      ctx.scale(1.96, 1.96);
      let last = -100;
      function loop(now) {
        if (!el.isConnected) return;
        rafId = requestAnimationFrame(loop);
        if (now - last < 45) return;
        last = now;
        const t = now - start;
        const blink = Math.max(0, 1 - Math.abs((t % 3850) - 1950) / 125);
        const look = feeding && t < 950 ? 1 : Math.sin(t / 1050) * 0.65;
        ctx.clearRect(0, 0, 250, 250);
        ctx.drawImage(pic, 0, 0, 250, 250);

        // 🎈 局部腹部「灌氣球」球面鼓圓變形（圓心鎖定在眼睛下方腹部區，保證五官清晰）
        const inf = Math.min(1.05, Math.max(0, liveInflationRatio));
        if (inf > 0.06) {
          const pulse = Math.sin(t / (inf > 0.72 ? 120 : 420)) * (inf > 0.72 ? 0.032 : 0.012);
          const bx = 122;
          const by = 158;
          const brx = 58 + inf * 28;
          const bry = 48 + inf * 22;
          const bulge = 1 + inf * 0.24 + pulse;

          ctx.save();
          ctx.beginPath();
          ctx.ellipse(bx, by, brx, bry, 0, 0, Math.PI * 2);
          ctx.clip();
          ctx.translate(bx, by);
          ctx.scale(bulge, bulge * 0.98);
          ctx.translate(-bx, -by);
          ctx.drawImage(pic, 0, 0, 250, 250);
          ctx.restore();

          // 快吹破時的「薄皮紅溫透光暈」
          if (inf > 0.55) {
            const alpha = Math.min(0.42, (inf - 0.55) * 0.85 + Math.abs(pulse) * 2.2);
            const rg = ctx.createRadialGradient(bx, by, 6, bx, by, brx * 1.15);
            rg.addColorStop(0, `rgba(255, 82, 82, ${alpha.toFixed(3)})`);
            rg.addColorStop(1, 'rgba(255, 82, 82, 0)');
            ctx.fillStyle = rg;
            ctx.beginPath();
            ctx.ellipse(bx, by, brx * 1.15, bry * 1.15, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          // 隨氣壓增強的「氣球橡皮繃緊反光月牙」
          if (inf > 0.25) {
            const hiAlpha = Math.min(0.68, (inf - 0.2) * 0.78);
            ctx.save();
            ctx.translate(bx - brx * 0.42, by - bry * 0.34);
            ctx.rotate(-0.55);
            ctx.fillStyle = `rgba(255, 255, 255, ${hiAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.ellipse(0, 0, 10 + inf * 12, 4 + inf * 4.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        const [fx, fy, fw, fh] = FINS[stage];
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(fx, fy, fw, fh, -0.15, 0, Math.PI * 2);
        ctx.clip();
        ctx.translate(fx + fw, fy);
        ctx.rotate(Math.sin(t / (feeding ? 56 : 143)) * 0.12);
        ctx.translate(-fx - fw, -fy);
        ctx.drawImage(pic, 0, 0, 250, 250);
        ctx.restore();

        pts.forEach(([x, y, w, h], i) => {
          if (i === 2) {
            if (!feeding || t > 1000) return;
            const open = Math.sin(Math.PI * Math.min(1, t / 1000));
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(1 + 0.17 * open, 1 + 0.32 * open);
            ctx.translate(-x, -y);
          } else {
            ctx.save();
          }
          ctx.beginPath();
          ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
          ctx.clip();
          if (i !== 2) {
            ctx.fillStyle = CHEEK_TINTS[stage];
            ctx.fillRect(x - w, y - h, 2 * w, 2 * h);
            ctx.translate(x, y);
            ctx.scale(1, Math.max(0.045, 1 - blink));
            ctx.translate(-x + look * 1.7, -y - (feeding ? 2 : 0));
          }
          ctx.drawImage(pic, 0, 0, 250, 250);
          ctx.restore();
        });
      }
      loop(start);
    };
    pic.src = `art/bubbles-${stage}.webp`;
  }

  return {
    stageFace,
    cardArt,
    energyCells,
    computeScale,
    applyScale,
    setPreviewDelta,
    pumpFeedSteps,
    deflateSteps,
    decorateStage,
    playBurstFinale,
    animateMascot,
    paceMs
  };
})();

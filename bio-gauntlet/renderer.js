/* =====================================================================
   生物元素手套：五指覺醒 — renderer.js (V2.0)
   負責：六隊 3D 鍛造裝甲手套渲染、五指寶石切面與導管流動、
         光束/護盾粒子飛彈、Canvas 雙股 DNA 螺旋彈指必殺動畫、
         六隊裝甲圖鑑預覽器
   ===================================================================== */
(function (global) {
  'use strict';

  const SQUADS = [
    {
      id: 1,
      name: '熾焰代謝隊',
      shortName: '熾焰代謝',
      ultimate: '焰龍爆裂',
      icon: '🔥',
      tint: '#ff8157',
      deep: '#771d15',
      desc: '以熔岩鱗甲鍛造的代謝系神兵，擅長雙倍能量超頻與高溫連鎖爆發。',
      pts: [81, 205, 199, 49, 277, 31, 351, 51, 407, 104, 297, 282]
    },
    {
      id: 2,
      name: '極寒免疫隊',
      shortName: '極寒免疫',
      ultimate: '冰晶封界',
      icon: '❄️',
      tint: '#70dbff',
      deep: '#134e90',
      desc: '覆滿霜晶的防禦型裝甲，免疫護盾能完美攔截答錯衝擊與生態迷霧。',
      pts: [76, 204, 193, 49, 272, 31, 344, 50, 403, 103, 278, 281]
    },
    {
      id: 3,
      name: '森靈再生隊',
      shortName: '森靈再生',
      ultimate: '萬葉復甦',
      icon: '🌿',
      tint: '#86efac',
      deep: '#155730',
      desc: '藤蔓與翡翠共生的自然聖器，在光合脈衝與團隊協作中源源不絕充能。',
      pts: [72, 204, 189, 49, 268, 30, 341, 49, 400, 101, 284, 280]
    },
    {
      id: 4,
      name: '雷霆神經隊',
      shortName: '雷霆神經',
      ultimate: '雷霆超載',
      icon: '⚡',
      tint: '#ffce51',
      deep: '#835007',
      desc: '金鋼電弧導流的疾速裝甲，透過神經突觸直覺瞬間鎖定正確答案。',
      pts: [82, 207, 197, 49, 276, 31, 349, 50, 407, 103, 301, 277]
    },
    {
      id: 5,
      name: '虛空生態隊',
      shortName: '虛空生態',
      ultimate: '星渦吞噬',
      icon: '🌌',
      tint: '#ec9bff',
      deep: '#592488',
      desc: '蘊含星雲旋渦的控場秘寶，能施放生態迷霧干擾領先戰隊並汲取戰力。',
      pts: [87, 205, 194, 49, 272, 32, 346, 50, 403, 102, 292, 285]
    },
    {
      id: 6,
      name: '聖光循環隊',
      shortName: '聖光循環',
      ultimate: '聖翼脈衝',
      icon: '✨',
      tint: '#ffdfb0',
      deep: '#91344a',
      desc: '鑲嵌白羽聖石的榮耀臂鎧，連續答對可引發指數級循環戰力共振。',
      pts: [76, 206, 191, 49, 268, 32, 343, 51, 402, 103, 290, 273]
    }
  ];

  const GEMS = [
    { id: 'g1', short: '代謝', name: '代謝石', finger: '拇指', color: '#24f68d', uiColor: '#16a34a', desc: '本題雙倍充能 +60 戰力' },
    { id: 'g2', short: '免疫', name: '免疫石', finger: '食指', color: '#38aaff', uiColor: '#0284c7', desc: '獲得 1 層免疫護盾 (上限 3)' },
    { id: 'g3', short: '神經', name: '神經石', finger: '中指', color: '#ffde30', uiColor: '#d97706', desc: '消去本題 2 個錯誤選項' },
    { id: 'g4', short: '生態', name: '生態石', finger: '無名指', color: '#d670ff', uiColor: '#7c3aed', desc: '迷霧汲取領先組／轟擊魔王' },
    { id: 'g5', short: '循環', name: '循環石', finger: '小指', color: '#ff4d5a', uiColor: '#e11d48', desc: '開啟連擊倍率加成' }
  ];

  let cinemaRunId = 0;

  function getSquad(armorId) {
    const idx = Math.max(0, Math.min(5, (Number(armorId) || 1) - 1));
    return SQUADS[idx];
  }

  function paintVars(armorId) {
    const sq = getSquad(armorId);
    const n = sq.id - 1;
    const pos = `${(n % 3) * 50}% ${n > 2 ? 100 : 0}%`;
    return `--tint:${sq.tint};--deep:${sq.deep};--pos:${pos};`;
  }

  function buildGauntletHTML(armorId, levels) {
    const sq = getSquad(armorId);
    const pts = sq.pts;
    const total = levels.reduce((a, b) => a + b, 0);
    const allLit = levels.every((v) => v >= 1);

    const veins = levels.map((v, i) => {
      if (v < 2) return '';
      const x = pts[i * 2];
      const y = pts[i * 2 + 1];
      const tx = pts[10];
      const ty = pts[11];
      const cx = (x * 0.86 + tx * 0.14).toFixed(1);
      const cy = (y + 116).toFixed(1);
      const strokeW = v >= 3 ? 6 : 3.2;
      return `<path d="M${x} ${y} Q${cx} ${cy} ${tx} ${ty}" fill="none" stroke="${GEMS[i].color}" stroke-width="${strokeW}" stroke-dasharray="18 9"/>`;
    }).join('');

    const nodes = levels.map((v, i) => {
      const lx = (pts[i * 2] / 5.12).toFixed(2);
      const ly = (pts[i * 2 + 1] / 5.12).toFixed(2);
      return `<i class="gem-node tier${v}" style="--x:${lx}%;--y:${ly}%;--c:${GEMS[i].color}"><b></b></i>`;
    }).join('');

    return `
      <div class="armor ${allLit ? 'charged' : ''}" role="img" aria-label="${sq.name}，寶石等級 ${levels.join('、')}" style="${paintVars(armorId)}--lum:${total ? 1.02 : 0.86};--sat:${total ? 1.12 : 0.8};--cx:${(pts[10] / 5.12).toFixed(2)}%;--cy:${(pts[11] / 5.12).toFixed(2)}%;">
        <div class="plate"></div>
        <svg viewBox="0 0 512 512">${veins}</svg>
        <b class="reactor"></b>
        ${nodes}
      </div>
    `;
  }

  function flashScreen(kind) {
    const ov = document.getElementById('fx-overlay');
    if (!ov) return;
    ov.className = `fx-overlay flash-${kind}`;
    setTimeout(() => { ov.className = 'fx-overlay'; }, 360);
  }

  function fireBeam(fromEl, toEl, color, labelText, onArrive, isCrit = false) {
    const layer = document.getElementById('projectile-layer');
    if (!layer || !fromEl || !toEl) {
      if (onArrive) onArrive();
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const r1 = fromEl.getBoundingClientRect();
    const r2 = toEl.getBoundingClientRect();
    const x = r1.left + r1.width / 2;
    const y = r1.top + r1.height / 2;
    const u = r2.left + r2.width / 2;
    const v = r2.top + r2.height / 2;

    const spawn = (cls, px, py, frames, ms, text = '', delay = 0) => {
      const el = document.createElement('div');
      el.className = cls;
      el.style.cssText = `left:${px}px;top:${py}px;--spark:${color};`;
      if (text) el.textContent = text;
      layer.appendChild(el);
      const anim = el.animate(frames, { duration: ms, delay, fill: 'both', easing: 'ease-out' });
      anim.onfinish = () => el.remove();
    };

    const travel = reduced ? 0 : 420;
    if (travel > 0) {
      const dx = u - x;
      const dy = v - y;
      const angle = Math.atan2(dy, dx);
      for (let j = 0; j < 5; j++) {
        spawn('beam-bolt', x, y, [
          { transform: `rotate(${angle}rad) scale(0.4)`, opacity: 0 },
          { opacity: 1, offset: 0.14 },
          { transform: `translate(${dx}px, ${dy}px) rotate(${angle}rad) scale(${1 - j * 0.13})`, opacity: 0.95 }
        ], travel, '', j * 22);
      }
    }

    setTimeout(() => {
      if (labelText) {
        spawn(isCrit ? 'beam-float is-crit' : 'beam-float', u, v, [
          { opacity: 0, transform: 'translate(-50%, -30%) scale(0.7)' },
          { opacity: 1, transform: `translate(-50%, -55%) scale(${isCrit ? 1.24 : 1.08})`, offset: 0.2 },
          { opacity: 0, transform: 'translate(-50%, -115%) scale(0.95)' }
        ], isCrit ? 1150 : 980, labelText);
      }
      if (!reduced) {
        spawn('beam-ring', u, v, [
          { transform: 'scale(0.3)', opacity: 0 },
          { opacity: 1, offset: 0.2 },
          { transform: 'scale(1.45)', opacity: 0 }
        ], 600);
        for (let k = 0; k < 10; k++) {
          const a = (Math.PI * 2 * k) / 10;
          spawn('beam-shard', u, v, [
            { opacity: 1, transform: 'translate(0,0) rotate(45deg) scale(1)' },
            { opacity: 0, transform: `translate(${Math.cos(a) * 86}px, ${Math.sin(a) * 86}px) rotate(190deg) scale(0.3)` }
          ], 520);
        }
        toEl.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.92)' }, { transform: 'scale(1)' }], { duration: 240 });
      }
      if (onArrive) onArrive();
    }, travel);
  }

  function playCinema(isUltimate, armorId, squadTitle, rewardText, sfx, onDone) {
    const ov = document.getElementById('cinema-overlay');
    const canvas = document.getElementById('cinema-burst');
    const relic = document.getElementById('cinema-relic');
    const call = document.getElementById('cinema-call');
    const sqEl = document.getElementById('cinema-squad');
    const rwEl = document.getElementById('cinema-reward');
    const skipBtn = document.getElementById('btn-cinema-skip');
    if (!ov || !canvas || !relic) {
      if (onDone) onDone();
      return;
    }

    const sq = getSquad(armorId);
    const runId = ++cinemaRunId;
    const ctx = canvas.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    ov.style.cssText = paintVars(armorId);
    relic.innerHTML = buildGauntletHTML(armorId, [3, 3, 3, 3, 3]) + (isUltimate ? '<div class="punch"></div>' : '');
    ov.className = `cinema-overlay ${isUltimate ? 'ultimate' : 'awaken'}`;
    ov.setAttribute('aria-hidden', 'false');
    sqEl.textContent = squadTitle || sq.name;
    call.textContent = isUltimate ? sq.ultimate : '五石覺醒';
    rwEl.textContent = rewardText || (isUltimate ? '生命脈衝・全場爆裂！' : '全員就緒・解鎖彈指必殺！');

    const w = canvas.width = Math.min(window.innerWidth * (window.devicePixelRatio || 1), 1600);
    const h = canvas.height = Math.max(1, Math.round((w * window.innerHeight) / Math.max(1, window.innerWidth)));
    const R = Math.min(w, h);
    const cx = w * 0.5;
    const cy = h * 0.45;
    const hitMs = isUltimate ? 920 : 780;
    const totalMs = reduced ? 1300 : hitMs + 1450;
    const start = performance.now();
    let boomed = false;

    const finish = () => {
      if (runId !== cinemaRunId) return;
      cinemaRunId++;
      ov.className = 'cinema-overlay hidden';
      ov.setAttribute('aria-hidden', 'true');
      if (onDone) onDone();
    };
    skipBtn.onclick = finish;

    if (sfx && !reduced) sfx.powerUp();

    const rays = Array.from({ length: 120 }, (_, i) => [
      Math.random() * Math.PI * 2,
      0.24 + Math.random() * 1.1,
      0.015 + Math.random() * 0.03,
      i % 5
    ]);

    function tick(now) {
      if (runId !== cinemaRunId) return;
      const ms = now - start;
      const t = Math.min(ms / hitMs, 1);
      const u = Math.max(0, (ms - hitMs) / 1450);

      if (ms >= totalMs) {
        finish();
        return;
      }
      if (!boomed && (t >= 1 || reduced)) {
        boomed = true;
        ov.classList.add('impact');
        if (sfx) {
          if (isUltimate) sfx.snap();
          else sfx.fanfare();
        }
      }

      if (!reduced && ctx) {
        ctx.clearRect(0, 0, w, h);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.globalCompositeOperation = 'lighter';

        for (let j = 0; j < 5; j++) {
          const a = j * 1.2566 - Math.PI / 2 + t * 4.2;
          const r = R * (0.48 - 0.4 * t * t);
          const col = GEMS[j].color;
          if (t < 1) {
            for (let k = 0; k < 16; k++) {
              const q = a - k * 0.03;
              const b = r + k * R * 0.002;
              ctx.globalAlpha = 1 - k / 16;
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.arc(Math.cos(q) * b, Math.sin(q) * b, R * (k ? 0.01 : 0.026) * (1 - k / 18), 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.globalAlpha = (1 - u) * 0.72;
          ctx.strokeStyle = col;
          ctx.lineWidth = R * 0.003;
          ctx.beginPath();
          ctx.arc(0, 0, R * (0.24 + j * 0.018 + u * 1.05), a + u, a + u + 1.1);
          ctx.stroke();
        }

        if (isUltimate) {
          for (let strand = 0; strand < 2; strand++) {
            ctx.beginPath();
            ctx.strokeStyle = strand ? '#fbbf24' : '#34d399';
            ctx.lineWidth = R * 0.0045;
            ctx.globalAlpha = 0.85 * (1 - u);
            for (let z = -70; z <= 70; z++) {
              const px = (w * z) / 135;
              const py = R * (0.09 + u * 0.24) * Math.sin(z * 0.11 - 5 * t - 3 * u + strand * Math.PI) + px * 0.16;
              if (z === -70) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();
          }
        }

        if (boomed) {
          for (const [a, sp, len, j] of rays) {
            ctx.save();
            ctx.rotate(a);
            ctx.globalAlpha = (1 - u) ** 2;
            ctx.fillStyle = j ? (isUltimate ? sq.tint : GEMS[j].color) : '#fffbeb';
            ctx.fillRect(R * (0.08 + sp * (1 - (1 - u) ** 3)), 0, R * len * (isUltimate ? 3.5 : 1.6), R * 0.004);
            ctx.restore();
          }
          ctx.globalAlpha = Math.max(0, 1 - 2.6 * u);
          const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.56);
          grad.addColorStop(0, '#fffbeb');
          grad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(-w, -h, w * 2, h * 2);
        }

        ctx.restore();
      }
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  function initVault(sfx) {
    const modal = document.getElementById('vault-modal');
    const choices = document.getElementById('vault-choices');
    const gear = document.getElementById('vault-focus-gear');
    const nameEl = document.getElementById('vault-squad-name');
    const descEl = document.getElementById('vault-squad-desc');
    const tiers = document.getElementById('vault-tier-btns');
    const strikeBtn = document.getElementById('btn-vault-strike');
    const awakenBtn = document.getElementById('btn-vault-awaken');
    const closeBtn = document.getElementById('btn-vault-close');
    if (!modal || !choices || !gear) return { open: () => {} };

    let curId = 1;
    let curTier = 3;

    const render = () => {
      const sq = getSquad(curId);
      modal.style.cssText = paintVars(curId);
      choices.innerHTML = SQUADS.map((s) => (
        `<button type="button" class="vault-choice-btn" style="${paintVars(s.id)}" aria-pressed="${s.id === curId}" data-id="${s.id}">${s.icon} ${s.shortName}</button>`
      )).join('');
      tiers.innerHTML = ['Lv.0 沉睡', 'Lv.1 點亮', 'Lv.2 脈衝', 'Lv.3 共鳴'].map((label, i) => (
        `<button type="button" class="vault-tier-btn" aria-pressed="${i === curTier}" data-tier="${i}">${label}</button>`
      )).join('');
      gear.innerHTML = buildGauntletHTML(curId, [curTier, curTier, curTier, curTier, curTier]);
      nameEl.textContent = `${sq.icon} ${sq.name}`;
      descEl.textContent = `${sq.desc} 必殺技：《${sq.ultimate}》`;
      strikeBtn.textContent = `⚡ 試放必殺：${sq.ultimate}`;
    };

    choices.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-id]');
      if (!btn) return;
      curId = Number(btn.dataset.id);
      render();
    });
    tiers.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-tier]');
      if (!btn) return;
      curTier = Number(btn.dataset.tier);
      render();
    });
    awakenBtn.addEventListener('click', () => {
      const sq = getSquad(curId);
      playCinema(false, curId, `演出預覽 · ${sq.name}`, '五石覺醒完成！', sfx);
    });
    strikeBtn.addEventListener('click', () => {
      const sq = getSquad(curId);
      playCinema(true, curId, `演出預覽 · ${sq.name}`, `${sq.ultimate} · PERFECT +250！`, sfx);
    });
    closeBtn.addEventListener('click', () => modal.classList.add('hidden'));

    return {
      open: (initialId = 1) => {
        curId = Math.max(1, Math.min(6, Number(initialId) || 1));
        curTier = 3;
        render();
        modal.classList.remove('hidden');
      }
    };
  }

  function pulseGemBurst(teamCardEl, gemIndex) {
    if (!teamCardEl) return;
    const node = teamCardEl.querySelectorAll('.gem-node')[gemIndex];
    if (!node) return;
    node.classList.remove('gem-burst');
    void node.offsetWidth;
    node.classList.add('gem-burst');
    setTimeout(() => node.classList.remove('gem-burst'), 700);
  }

  function hitBossFX(isCrit = false) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    const img = document.getElementById('boss-img');
    const bar = document.querySelector('.boss-hp-bar');
    const arena = document.getElementById('arena-screen');
    if (img) {
      img.classList.remove('boss-hit');
      void img.offsetWidth;
      img.classList.add('boss-hit');
      setTimeout(() => img.classList.remove('boss-hit'), 360);
    }
    if (bar) {
      bar.classList.add('hit-flash');
      setTimeout(() => bar.classList.remove('hit-flash'), 260);
    }
    if (arena && isCrit) {
      arena.classList.remove('arena-shake');
      void arena.offsetWidth;
      arena.classList.add('arena-shake');
      setTimeout(() => arena.classList.remove('arena-shake'), 260);
    }
  }

  global.GauntletRenderer = {
    SQUADS,
    GEMS,
    getSquad,
    paintVars,
    buildGauntletHTML,
    flashScreen,
    fireBeam,
    pulseGemBurst,
    hitBossFX,
    playCinema,
    initVault
  };
})(window);

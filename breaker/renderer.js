/**
 * 生物晶核破壁戰：無限分裂球海 — 60fps HiDPI 琉璃晶陣渲染與物理引擎 (renderer.js)
 * 特色：
 *  1. 徹底打破死板排排站方磚：5 大有機動態晶陣（蜂巢、DNA 雙螺旋、環狀星軌、風洞蟲洞、變異魔王核）
 *  2. 琉璃高光切面、微幅呼吸浮動、受擊 Squash & Stretch 彈性擠壓與粉碎震波環
 *  3. 雙向生醫蟲洞傳送門 (A ⇄ B)、流體加速氣流風洞、ATP 連鎖炸彈核與催化道具膠囊掉落
 *  4. 最高 55 顆彗星流光分裂球同場狂彈、讀題 0.18x 子彈時間安全網、完全凍結支援
 */
(function (global) {
  'use strict';

  const LOGICAL_W = 960;
  const LOGICAL_H = 350;
  const PADDLE_Y = 316;
  const PADDLE_H = 15;
  const BALL_CAP = 55;
  const PARTICLE_CAP = 180;
  const BASE_BALL_SPEED = 365;
  const BASE_BALL_RADIUS = 7.4;

  const WAVE_META = [
    { id: 'hex', name: '⬡ 蜂巢琉璃晶陣', banner: '⬡ 第 1 陣：蜂巢琉璃晶陣' },
    { id: 'helix', name: '🧬 DNA 雙螺旋波浪陣', banner: '🧬 第 2 陣：DNA 雙螺旋波浪陣' },
    { id: 'orbital', name: '🌀 環狀細胞核星軌陣', banner: '🌀 第 3 陣：環狀細胞核星軌陣' },
    { id: 'aero', name: '💨 風洞 × 雙向蟲洞陣', banner: '💨 第 4 陣：流體風洞 × 雙向蟲洞陣' },
    { id: 'boss', name: '👑 變異晶核魔王陣', banner: '👑 終極陣：變異晶核魔王降臨！' }
  ];

  const PRISM_PALETTES = [
    { fill1: '#38bdf8', fill2: '#0284c7', stroke: '#0369a1', glow: '#7dd3fc' },
    { fill1: '#2dd4bf', fill2: '#0d9488', stroke: '#0f766e', glow: '#99f6e4' },
    { fill1: '#60a5fa', fill2: '#2563eb', stroke: '#1d4ed8', glow: '#bfdbfe' },
    { fill1: '#34d399', fill2: '#059669', stroke: '#047857', glow: '#a7f3d0' },
    { fill1: '#818cf8', fill2: '#4f46e5', stroke: '#3730a3', glow: '#c7d2fe' }
  ];

  const CAPSULE_TYPES = [
    { id: 'split', label: '+3', color: '#0284c7', bg: '#e0f2fe', icon: '🔵' },
    { id: 'plasma', label: '貫穿', color: '#d97706', bg: '#fef3c7', icon: '🔥' },
    { id: 'wide', label: '加寬', color: '#059669', bg: '#d1fae5', icon: '🧲' },
    { id: 'laser', label: '雷射', color: '#7c3aed', bg: '#ede9fe', icon: '⚡' },
    { id: 'net', label: '底網', color: '#0d9488', bg: '#ccfbf1', icon: '🛡️' }
  ];

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function distSq(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return dx * dx + dy * dy;
  }

  class PrismBreakerRenderer {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks || {};
      this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      this.bgImg = new Image();
      this.bgReady = false;
      this.bgImg.onload = () => { this.bgReady = true; };
      this.bgImg.src = 'art/prism-lab-bg.svg';

      this.rafId = null;
      this.lastTime = 0;
      this.elapsed = 0;
      this.paused = true;
      this.timeScale = 0.18;
      this.isFever = false;
      this.safeNetActive = true;
      this.shakeTimer = 0;
      this.shakePower = 0;

      // 玩家磁力盾
      this.paddle = {
        x: LOGICAL_W / 2,
        baseWidth: 132,
        width: 132,
        targetX: LOGICAL_W / 2,
        pulse: 0
      };
      this.keys = { left: false, right: false };

      // 超能武裝等級與暫時性道具計時
      this.arsenal = { split: 0, plasma: 0, wide: 0, laser: 0, vortex: 0, net: 0 };
      this.buffs = { plasmaTimer: 0, wideTimer: 0, laserTimer: 0, netCharges: 0 };

      // 場上物件池
      this.nextBrickId = 1;
      this.waveIndex = 0;
      this.waveCycle = 0;
      this.bricks = [];
      this.balls = [];
      this.particles = [];
      this.rings = [];
      this.capsules = [];
      this.lasers = [];
      this.floatTexts = [];
      this.portals = [];
      this.windZones = [];
      this.helixLinks = [];
      this.laserCooldown = 0;
      this.waveClearedLock = false;
      this.overflowPulseCooldown = 0;

      // 柔和漂浮散景泡泡
      this.bubbles = Array.from({ length: 18 }, (_, i) => ({
        x: Math.random() * LOGICAL_W,
        y: Math.random() * LOGICAL_H,
        r: 4 + Math.random() * 14,
        speed: 6 + Math.random() * 12,
        alpha: 0.12 + Math.random() * 0.16,
        phase: i * 0.7
      }));

      this.resizeCanvas();
      this._bindInput();
      this.loadWave(0);
      this.spawnInitialBall();
      this.renderFrame();
    }

    resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(LOGICAL_W * dpr);
      this.canvas.height = Math.round(LOGICAL_H * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    _bindInput() {
      const toLogicalX = (clientX) => {
        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width) return LOGICAL_W / 2;
        return ((clientX - rect.left) / rect.width) * LOGICAL_W;
      };

      const onPointerMove = (e) => {
        if (this.paused) return;
        this.paddle.targetX = clamp(toLogicalX(e.clientX), this.paddle.width / 2 + 6, LOGICAL_W - this.paddle.width / 2 - 6);
      };

      this.canvas.addEventListener('pointermove', onPointerMove, { passive: true });
      this.canvas.addEventListener('pointerdown', (e) => {
        if (this.paused) return;
        this.paddle.targetX = clamp(toLogicalX(e.clientX), this.paddle.width / 2 + 6, LOGICAL_W - this.paddle.width / 2 - 6);
        if (this.isFever && typeof this.callbacks.onCanvasShoot === 'function') {
          this.callbacks.onCanvasShoot();
        }
      });

      this.canvas.addEventListener('contextmenu', (e) => {
        if (this.isFever) {
          e.preventDefault();
          if (typeof this.callbacks.onCanvasShoot === 'function') this.callbacks.onCanvasShoot();
        }
      });

      this._onKeyDown = (e) => {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = true;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = true;
      };
      this._onKeyUp = (e) => {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = false;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = false;
      };
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      this._onResize = () => {
        this.resizeCanvas();
        if (this.paused) this.renderFrame();
      };
      window.addEventListener('resize', this._onResize);
    }

    startLoop() {
      if (this.rafId) return;
      this.lastTime = performance.now();
      const tick = (now) => {
        const rawDt = Math.min(0.033, Math.max(0.001, (now - this.lastTime) / 1000));
        this.lastTime = now;
        if (!this.paused) {
          this.update(rawDt);
        }
        this.renderFrame();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stopLoop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    setPaused(flag) {
      this.paused = !!flag;
      if (this.paused) {
        this.stopLoop();
        this.renderFrame();
      } else {
        this.lastTime = performance.now();
        this.startLoop();
      }
    }

    setMode({ fever, timeScale, safeNet }) {
      if (typeof fever === 'boolean') this.isFever = fever;
      if (typeof timeScale === 'number') this.timeScale = timeScale;
      if (typeof safeNet === 'boolean') this.safeNetActive = safeNet;
      this._refreshPaddleWidth();
    }

    syncArsenal(arsenal, netCharges) {
      this.arsenal = Object.assign({ split: 0, plasma: 0, wide: 0, laser: 0, vortex: 0, net: 0 }, arsenal || {});
      if (typeof netCharges === 'number') this.buffs.netCharges = netCharges;
      this._refreshPaddleWidth();
    }

    _refreshPaddleWidth() {
      const bonus = (this.arsenal.wide || 0) * 32 + (this.buffs.wideTimer > 0 ? 48 : 0);
      this.paddle.width = clamp(this.paddle.baseWidth + bonus, 120, 290);
      this.paddle.x = clamp(this.paddle.x, this.paddle.width / 2 + 6, LOGICAL_W - this.paddle.width / 2 - 6);
    }

    resetAll() {
      this.shieldTier = 1;
      this.flare = null;
      this.waveIndex = 0;
      this.waveCycle = 0;
      this.balls = [];
      this.particles = [];
      this.rings = [];
      this.capsules = [];
      this.lasers = [];
      this.floatTexts = [];
      this.buffs = { plasmaTimer: 0, wideTimer: 0, laserTimer: 0, netCharges: 0 };
      this.arsenal = { split: 0, plasma: 0, wide: 0, laser: 0, vortex: 0, net: 0 };
      this.paddle.x = LOGICAL_W / 2;
      this.paddle.targetX = LOGICAL_W / 2;
      this._refreshPaddleWidth();
      this.waveClearedLock = false;
      this.loadWave(0);
      this.spawnInitialBall();
      this.renderFrame();
    }

    getWaveMeta() {
      return WAVE_META[this.waveIndex % WAVE_META.length];
    }

    getRemainingBricksCount() {
      return this.bricks.filter((b) => !b.dead).length;
    }

    getLiveBallCount() {
      return this.balls.length;
    }

    loadWave(idx) {
      this.waveIndex = idx;
      this.waveCycle = Math.floor(idx / WAVE_META.length);
      this.bricks = [];
      this.portals = [];
      this.windZones = [];
      this.helixLinks = [];
      this.capsules = [];
      this.waveClearedLock = false;

      const meta = WAVE_META[idx % WAVE_META.length];
      const palOffset = idx % PRISM_PALETTES.length;
      const pushBrick = (opts) => {
        this.bricks.push({
          id: this.nextBrickId++,
          x: opts.x,
          y: opts.y,
          baseX: opts.x,
          baseY: opts.y,
          w: opts.w || 58,
          h: opts.h || 24,
          r: opts.r || 15,
          shape: opts.shape || 'hex',
          type: opts.type || 'normal',
          hp: opts.hp || 1,
          maxHp: opts.hp || 1,
          palette: PRISM_PALETTES[(opts.palIdx !== undefined ? opts.palIdx : palOffset) % PRISM_PALETTES.length],
          hitScale: 1,
          hitFlash: 0,
          dead: false,
          phase: opts.phase !== undefined ? opts.phase : Math.random() * Math.PI * 2,
          orbitAngle: opts.orbitAngle,
          orbitRx: opts.orbitRx,
          orbitRy: opts.orbitRy,
          orbitSpeed: opts.orbitSpeed,
          cx: opts.cx,
          cy: opts.cy
        });
      };

      if (meta.id === 'hex') {
        // 蜂巢琉璃晶陣
        const rows = 4;
        const startY = 62;
        const rowH = 36;
        for (let r = 0; r < rows; r++) {
          const cols = r % 2 === 0 ? 11 : 10;
          const spacing = 74;
          const startX = LOGICAL_W / 2 - ((cols - 1) * spacing) / 2;
          for (let c = 0; c < cols; c++) {
            const cx = startX + c * spacing;
            const cy = startY + r * rowH;
            let type = 'normal';
            let hp = 1;
            if ((r === 1 && (c === 2 || c === 7)) || (r === 2 && c === 5)) {
              type = 'atp';
            } else if ((r === 0 && (c === 3 || c === 7)) || (r === 3 && (c === 1 || c === 8))) {
              type = 'catalyst';
            } else if (r === 2 && (c % 3 === 0)) {
              type = 'armor';
              hp = 2;
            }
            pushBrick({ x: cx, y: cy, w: 62, h: 28, shape: 'hex', type, hp, palIdx: (r + c) % PRISM_PALETTES.length });
          }
        }
      } else if (meta.id === 'helix') {
        // DNA 雙螺旋波浪陣
        const count = 16;
        const leftX = 115;
        const span = LOGICAL_W - 230;
        for (let i = 0; i < count; i++) {
          const t = i / (count - 1);
          const x = leftX + t * span;
          const wave = Math.sin(t * Math.PI * 2.5);
          const y1 = 104 + wave * 48;
          const y2 = 104 - wave * 48;
          const isCross = Math.abs(wave) < 0.25;
          const typeA = isCross ? 'atp' : (i % 5 === 0 ? 'catalyst' : (i % 4 === 0 ? 'armor' : 'normal'));
          const typeB = (i % 6 === 2) ? 'catalyst' : (i % 3 === 0 ? 'armor' : 'normal');
          pushBrick({ x, y: y1, w: 46, h: 22, shape: 'capsule', type: typeA, hp: typeA === 'armor' ? 2 : 1, palIdx: i % 5 });
          pushBrick({ x, y: y2, w: 46, h: 22, shape: 'capsule', type: typeB, hp: typeB === 'armor' ? 2 : 1, palIdx: (i + 2) % 5 });
          this.helixLinks.push({ idxA: this.bricks.length - 2, idxB: this.bricks.length - 1 });
        }
      } else if (meta.id === 'orbital') {
        // 環狀細胞核星軌陣
        const cx = LOGICAL_W / 2;
        const cy = 124;
        pushBrick({ x: cx, y: cy, w: 54, h: 54, r: 27, shape: 'circle', type: 'atp', hp: 1, palIdx: 0 });
        const innerCount = 8;
        for (let i = 0; i < innerCount; i++) {
          const ang = (i / innerCount) * Math.PI * 2;
          const type = i % 2 === 0 ? 'armor' : 'catalyst';
          pushBrick({
            x: cx + Math.cos(ang) * 115,
            y: cy + Math.sin(ang) * 48,
            w: 48, h: 24, shape: 'hex', type, hp: type === 'armor' ? 2 : 1,
            cx, cy, orbitAngle: ang, orbitRx: 118, orbitRy: 46, orbitSpeed: 0.34,
            palIdx: i % 5
          });
        }
        const outerCount = 16;
        for (let i = 0; i < outerCount; i++) {
          const ang = (i / outerCount) * Math.PI * 2;
          const type = (i % 5 === 0) ? 'atp' : (i % 4 === 2 ? 'catalyst' : 'normal');
          pushBrick({
            x: cx + Math.cos(ang) * 260,
            y: cy + Math.sin(ang) * 82,
            w: 50, h: 24, shape: 'capsule', type, hp: 1,
            cx, cy, orbitAngle: ang, orbitRx: 265, orbitRy: 74, orbitSpeed: -0.22,
            palIdx: (i + 1) % 5
          });
        }
      } else if (meta.id === 'aero') {
        // 流體風洞與雙向生醫蟲洞陣（致敬並升級 Block 130）
        this.portals = [
          { id: 'A', x: 96, y: 185, r: 26, color: '#0284c7', ring: '#38bdf8', pairIdx: 1 },
          { id: 'B', x: LOGICAL_W - 96, y: 185, r: 26, color: '#059669', ring: '#34d399', pairIdx: 0 }
        ];
        this.windZones = [
          { x: 640, y: 34, w: 230, h: 98, fx: -220, fy: 95, dirAngle: Math.PI - 0.38 },
          { x: 90, y: 34, w: 230, h: 98, fx: 220, fy: 95, dirAngle: 0.38 }
        ];
        // 中央菱形晶陣 + 兩翼膠囊
        for (let r = 0; r < 5; r++) {
          const cols = 7 - Math.abs(r - 2) * 2;
          const spacing = 64;
          const startX = LOGICAL_W / 2 - ((cols - 1) * spacing) / 2;
          for (let c = 0; c < cols; c++) {
            const bx = startX + c * spacing;
            const by = 46 + r * 34;
            let type = 'normal';
            let hp = 1;
            if (r === 2 && c === Math.floor(cols / 2)) type = 'atp';
            else if (r === 1 && (c === 0 || c === cols - 1)) type = 'catalyst';
            else if (r === 3) { type = 'armor'; hp = 2; }
            pushBrick({ x: bx, y: by, w: 56, h: 24, shape: 'hex', type, hp, palIdx: (r + c) % 5 });
          }
        }
        // 左右上側晶翼
        [[180, 62], [244, 92], [150, 96], [LOGICAL_W - 180, 62], [LOGICAL_W - 244, 92], [LOGICAL_W - 150, 96]].forEach(([x, y], i) => {
          pushBrick({ x, y, w: 54, h: 22, shape: 'capsule', type: i % 3 === 0 ? 'catalyst' : 'normal', hp: 1, palIdx: i });
        });
      } else {
        // 終極變異晶核魔王陣
        const cx = LOGICAL_W / 2;
        const cy = 104;
        const bossHp = this.bossHP || 18;
        pushBrick({ x: cx, y: cy, w: 96, h: 96, r: 46, shape: 'boss', type: 'boss', hp: bossHp, maxHp: bossHp, palIdx: 4 });
        const guards = Math.min(12, 6 + Math.floor(bossHp/6));
        for (let i = 0; i < guards; i++) {
          const ang = (i / guards) * Math.PI * 2;
          const type = i % 3 === 0 ? 'atp' : 'armor';
          pushBrick({
            x: cx + Math.cos(ang) * 140,
            y: cy + Math.sin(ang) * 58,
            w: 48, h: 22, shape: 'hex', type, hp: type === 'armor' ? 2 : 1,
            cx, cy, orbitAngle: ang, orbitRx: 146, orbitRy: 58, orbitSpeed: 0.48,
            palIdx: i % 5
          });
        }
        // 兩翼催化晶柱
        for (let s = 0; s < 2; s++) {
          const sx = s === 0 ? 155 : LOGICAL_W - 155;
          for (let r = 0; r < 4; r++) {
            const type = r === 1 ? 'catalyst' : (r === 2 ? 'atp' : 'normal');
            pushBrick({ x: sx + (s === 0 ? r * 18 : -r * 18), y: 58 + r * 33, w: 56, h: 24, shape: 'capsule', type, hp: 1, palIdx: r });
          }
        }
      }

      if (typeof this.callbacks.onWaveLoaded === 'function') {
        this.callbacks.onWaveLoaded(meta);
      }
    }

    spawnInitialBall() {
      this.balls = [];
      this._createBall(this.paddle.x, PADDLE_Y - 22, 0.32, -0.94, false);
    }

    _createBall(x, y, dirX, dirY, isPlasma) {
      if (this.balls.length >= BALL_CAP) {
        if (this.overflowPulseCooldown <= 0) {
          this.overflowPulseCooldown = 0.22;
          this.triggerOverflowShockwave(x, y);
        }
        return null;
      }
      const mag = Math.hypot(dirX, dirY) || 1;
      const vx = (dirX / mag) * BASE_BALL_SPEED;
      const vy = (dirY / mag) * BASE_BALL_SPEED;
      const big = isPlasma || this.buffs.plasmaTimer > 0 || (this.arsenal.plasma > 0 && Math.random() < 0.25 + this.arsenal.plasma * 0.2);
      const r = big ? BASE_BALL_RADIUS * (1.55 + Math.min(0.55, (this.arsenal.plasma || 0) * 0.16)) : BASE_BALL_RADIUS;
      const ball = {
        x, y, vx, vy,
        r,
        isPlasma: big,
        color: big ? '#f59e0b' : (['#0284c7', '#0891b2', '#059669', '#2563eb', '#6366f1'][Math.floor(Math.random() * 5)]),
        trail: [],
        portalCd: 0,
        hitMap: new Map()
      };
      this.balls.push(ball);
      return ball;
    }

    triggerOverflowShockwave(x, y) {
      this.rings.push({ x, y, r: 8, maxR: 78, color: '#38bdf8', alpha: 0.9 });
      this.addFloatText(x, Math.max(40, y - 16), '能量超載衝擊!', '#0284c7');
      if (typeof this.callbacks.onOverflowBonus === 'function') this.callbacks.onOverflowBonus();
    }

    // 答對瞬間：全場現有能量球 ×3 扇形分裂！
    triggerSplitBurst(extraSplitPerBall, tier = 1, evolved = false) {
      this.shieldTier = tier;
      this.paddle.pulse = 1;
      if (!this.reducedMotion) {
        const origins = this.balls.slice(0, 5).map(({x,y}) => ({x,y}));
        origins.push({x:this.paddle.x, y:PADDLE_Y-8});
        this.flare = {origins, born:this.elapsed, evolved};
      }
      const current = this.balls.slice();
      if (current.length === 0) {
        this.spawnFanFromPaddle(6);
        return;
      }
      const splitMult = 2 + (extraSplitPerBall || 0);
      const isMegaPlasma = (this.arsenal.plasma || 0) > 0 || this.buffs.plasmaTimer > 0;
      const spawnFrom = current.slice(0, 18); // 保護單幀演算上限

      spawnFrom.forEach((b) => {
        const baseAng = Math.atan2(b.vy, b.vx);
        const speed = Math.hypot(b.vx, b.vy) || BASE_BALL_SPEED;
        b.vx = Math.cos(baseAng) * Math.max(speed, BASE_BALL_SPEED);
        b.vy = Math.sin(baseAng) * Math.max(speed, BASE_BALL_SPEED);
        for (let k = 1; k <= splitMult; k++) {
          const offset = (k % 2 === 1 ? 1 : -1) * (0.28 + Math.floor((k - 1) / 2) * 0.2);
          const ang = baseAng + offset;
          this._createBall(b.x, b.y, Math.cos(ang), Math.sin(ang), isMegaPlasma && k === 1);
        }
      });

      // 首題或球數尚少時，額外從磁力盾扇形齊發補滿爽感
      if (this.balls.length < 6) {
        this.spawnFanFromPaddle(6 - this.balls.length);
      }

      this.rings.push({ x: this.paddle.x, y: PADDLE_Y - 12, r: 10, maxR: 130, color: '#f59e0b', alpha: 0.95 });
      this.addShake(0.18, 5);
    }

    spawnFanFromPaddle(count) {
      const n = Math.max(1, count || 3);
      const spread = Math.min(1.5, 0.35 + n * 0.18);
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
        const ang = -Math.PI / 2 + t * (spread / 2);
        this._createBall(this.paddle.x + t * 18, PADDLE_Y - 18, Math.cos(ang), Math.sin(ang), this.buffs.plasmaTimer > 0);
      }
      this.paddle.pulse = 1;
    }

    grantTempBuff(type) {
      if (type === 'split') {
        this.spawnFanFromPaddle(3);
        this.addFloatText(this.paddle.x, PADDLE_Y - 30, '🔵 +3 分裂球!', '#0284c7');
      } else if (type === 'plasma') {
        this.buffs.plasmaTimer = Math.max(this.buffs.plasmaTimer, 7);
        this.balls.forEach((b) => { b.isPlasma = true; b.r = BASE_BALL_RADIUS * 1.85; b.color = '#f59e0b'; });
        this.addFloatText(this.paddle.x, PADDLE_Y - 30, '🔥 電漿貫穿!', '#d97706');
      } else if (type === 'wide') {
        this.buffs.wideTimer = Math.max(this.buffs.wideTimer, 9);
        this._refreshPaddleWidth();
        this.addFloatText(this.paddle.x, PADDLE_Y - 30, '🧲 磁盾超寬!', '#059669');
      } else if (type === 'laser') {
        this.buffs.laserTimer = Math.max(this.buffs.laserTimer, 7);
        this.addFloatText(this.paddle.x, PADDLE_Y - 30, '⚡ 雙管雷射!', '#7c3aed');
      } else if (type === 'net') {
        this.buffs.netCharges = Math.min(4, this.buffs.netCharges + 2);
        this.addFloatText(this.paddle.x, PADDLE_Y - 30, '🛡️ 奈米底網!', '#0d9488');
      }
    }

    addShake(dur, power) {
      if (this.reducedMotion) return;
      this.shakeTimer = Math.max(this.shakeTimer, dur);
      this.shakePower = Math.max(this.shakePower, power);
    }

    addFloatText(x, y, text, color) {
      if (this.floatTexts.length > 24) this.floatTexts.shift();
      this.floatTexts.push({ x: clamp(x, 60, LOGICAL_W - 60), y, vy: -38, text, color, life: 0.95, maxLife: 0.95 });
    }

    emitParticles(x, y, color, count) {
      const n = this.reducedMotion ? Math.min(4, count) : count;
      for (let i = 0; i < n; i++) {
        if (this.particles.length >= PARTICLE_CAP) this.particles.shift();
        const ang = Math.random() * Math.PI * 2;
        const spd = 65 + Math.random() * 190;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 2.8 + Math.random() * 4.5,
          color,
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 8
        });
      }
    }

    update(rawDt) {
      this.elapsed += rawDt;
      const dt = rawDt * this.timeScale;
      if (this.overflowPulseCooldown > 0) this.overflowPulseCooldown -= rawDt;
      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);

      // 暫時性增益倒數（僅在狂熱全速時消耗，讀題時不浪費）
      if (this.isFever) {
        if (this.buffs.plasmaTimer > 0) {
          this.buffs.plasmaTimer = Math.max(0, this.buffs.plasmaTimer - rawDt);
          if (this.buffs.plasmaTimer === 0 && (this.arsenal.plasma || 0) === 0) {
            this.balls.forEach((b) => { b.isPlasma = false; b.r = BASE_BALL_RADIUS; });
          }
        }
        if (this.buffs.wideTimer > 0) {
          this.buffs.wideTimer = Math.max(0, this.buffs.wideTimer - rawDt);
          this._refreshPaddleWidth();
        }
        if (this.buffs.laserTimer > 0) this.buffs.laserTimer = Math.max(0, this.buffs.laserTimer - rawDt);
      }

      // 磁力盾鍵盤與平滑追蹤
      const keySpd = 620 * rawDt;
      if (this.keys.left) this.paddle.targetX -= keySpd;
      if (this.keys.right) this.paddle.targetX += keySpd;
      this.paddle.targetX = clamp(this.paddle.targetX, this.paddle.width / 2 + 6, LOGICAL_W - this.paddle.width / 2 - 6);
      this.paddle.x += (this.paddle.targetX - this.paddle.x) * Math.min(1, rawDt * 22);
      if (this.paddle.pulse > 0) this.paddle.pulse = Math.max(0, this.paddle.pulse - rawDt * 4);

      // 背景泡泡
      this.bubbles.forEach((bb) => {
        bb.y -= bb.speed * rawDt;
        if (bb.y < -20) {
          bb.y = LOGICAL_H + 20;
          bb.x = Math.random() * LOGICAL_W;
        }
      });

      // 動態磚塊呼吸 / 軌道旋轉
      for (const br of this.bricks) {
        if (br.dead) continue;
        if (br.orbitSpeed) {
          br.orbitAngle += br.orbitSpeed * dt;
          br.x = br.cx + Math.cos(br.orbitAngle) * br.orbitRx;
          br.y = br.cy + Math.sin(br.orbitAngle) * br.orbitRy;
        } else {
          br.y = br.baseY + Math.sin(this.elapsed * 2.1 + br.phase) * 2.4;
        }
        if (br.hitScale > 1) br.hitScale = Math.max(1, br.hitScale - rawDt * 3.8);
        if (br.hitFlash > 0) br.hitFlash = Math.max(0, br.hitFlash - rawDt * 5);
      }

      // 雙管雷射自動射擊（狂熱期且擁有雷射武裝或臨時雷射）
      const laserLevel = (this.arsenal.laser || 0) + (this.buffs.laserTimer > 0 ? 1 : 0);
      if (this.isFever && laserLevel > 0) {
        this.laserCooldown -= rawDt;
        if (this.laserCooldown <= 0) {
          this.laserCooldown = Math.max(0.26, 0.56 - laserLevel * 0.08);
          const off = this.paddle.width * 0.34;
          this.lasers.push({ x: this.paddle.x - off, y: PADDLE_Y - 12, vy: -640 });
          this.lasers.push({ x: this.paddle.x + off, y: PADDLE_Y - 12, vy: -640 });
          if (typeof this.callbacks.onLaserFire === 'function') this.callbacks.onLaserFire();
        }
      }

      // 更新雷射光束
      for (let i = this.lasers.length - 1; i >= 0; i--) {
        const l = this.lasers[i];
        l.y += l.vy * rawDt;
        if (l.y < -20) {
          this.lasers.splice(i, 1);
          continue;
        }
        let hit = false;
        for (const br of this.bricks) {
          if (br.dead) continue;
          if (this._pointHitsBrick(l.x, l.y, 4, br)) {
            this._damageBrick(br, 1);
            hit = true;
            break;
          }
        }
        if (hit) this.lasers.splice(i, 1);
      }

      // 更新晶球物理（子步進防穿牆）
      const hasNet = this.safeNetActive || this.buffs.netCharges > 0 || (this.arsenal.net || 0) > 0;
      const vortexLevel = this.arsenal.vortex || 0;
      const vxCenter = LOGICAL_W / 2;
      const vyCenter = 122;

      for (let i = this.balls.length - 1; i >= 0; i--) {
        const b = this.balls[i];
        if (b.portalCd > 0) b.portalCd = Math.max(0, b.portalCd - rawDt);

        // 清理單磚連撞冷卻
        for (const [bid, cd] of b.hitMap.entries()) {
          if (cd - rawDt <= 0) b.hitMap.delete(bid);
          else b.hitMap.set(bid, cd - rawDt);
        }

        // 記錄流光拖尾
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 7) b.trail.shift();

        // 引力漩渦武裝
        if (vortexLevel > 0 && this.isFever) {
          const dx = vxCenter - b.x;
          const dy = vyCenter - b.y;
          const d = Math.hypot(dx, dy);
          if (d > 24 && d < 220) {
            const pull = (120 + vortexLevel * 55) * dt;
            b.vx += (dx / d) * pull;
            b.vy += (dy / d) * pull;
            const curS = Math.hypot(b.vx, b.vy);
            if (curS > BASE_BALL_SPEED * 1.45) {
              b.vx = (b.vx / curS) * BASE_BALL_SPEED * 1.45;
              b.vy = (b.vy / curS) * BASE_BALL_SPEED * 1.45;
            }
          }
        }

        // 風洞氣流推力帶（致敬 Block 130 推力箭頭）
        for (const wz of this.windZones) {
          if (b.x > wz.x && b.x < wz.x + wz.w && b.y > wz.y && b.y < wz.y + wz.h) {
            b.vx += wz.fx * dt * 1.8;
            b.vy += wz.fy * dt * 1.8;
            const curS = Math.hypot(b.vx, b.vy);
            const capS = BASE_BALL_SPEED * 1.4;
            if (curS > capS) {
              b.vx = (b.vx / curS) * capS;
              b.vy = (b.vy / curS) * capS;
            }
          }
        }

        const stepDist = Math.hypot(b.vx * dt, b.vy * dt);
        const subSteps = Math.max(1, Math.ceil(stepDist / 7));
        const subDt = dt / subSteps;

        let removed = false;
        for (let s = 0; s < subSteps; s++) {
          b.x += b.vx * subDt;
          b.y += b.vy * subDt;

          // 左右上牆反彈
          if (b.x - b.r < 6) {
            b.x = 6 + b.r;
            b.vx = Math.abs(b.vx);
            this._guardVertical(b);
          } else if (b.x + b.r > LOGICAL_W - 6) {
            b.x = LOGICAL_W - 6 - b.r;
            b.vx = -Math.abs(b.vx);
            this._guardVertical(b);
          }
          if (b.y - b.r < 6) {
            b.y = 6 + b.r;
            b.vy = Math.abs(b.vy);
            this._guardVertical(b);
          }

          // 雙向蟲洞傳送門 (A ⇄ B)
          if (b.portalCd <= 0 && this.portals.length >= 2) {
            for (const p of this.portals) {
              if (distSq(b.x, b.y, p.x, p.y) < (p.r + b.r * 0.5) * (p.r + b.r * 0.5)) {
                const dest = this.portals[p.pairIdx];
                this.emitParticles(p.x, p.y, p.ring, 8);
                b.x = dest.x;
                b.y = dest.y;
                b.portalCd = 0.28;
                b.trail = [];
                this.emitParticles(dest.x, dest.y, dest.ring, 10);
                this.rings.push({ x: dest.x, y: dest.y, r: 8, maxR: 48, color: dest.ring, alpha: 0.9 });
                if (typeof this.callbacks.onPortalWarp === 'function') this.callbacks.onPortalWarp();
                break;
              }
            }
          }

          // 磁力盾接球反彈
          if (b.vy > 0 && b.y + b.r >= PADDLE_Y - PADDLE_H / 2 && b.y - b.r <= PADDLE_Y + PADDLE_H / 2 + 6) {
            const halfW = this.paddle.width / 2 + 4;
            if (b.x >= this.paddle.x - halfW && b.x <= this.paddle.x + halfW) {
              const offset = clamp((b.x - this.paddle.x) / halfW, -0.92, 0.92);
              const spd = clamp(Math.hypot(b.vx, b.vy), BASE_BALL_SPEED, BASE_BALL_SPEED * 1.32);
              const ang = -Math.PI / 2 + offset * 1.08;
              b.vx = Math.cos(ang) * spd;
              b.vy = Math.sin(ang) * spd;
              b.y = PADDLE_Y - PADDLE_H / 2 - b.r;
              this.paddle.pulse = 0.7;
              if (this.isFever) this.callbacks.onReturn?.();
              this.emitParticles(b.x, PADDLE_Y - PADDLE_H / 2, '#38bdf8', 5);
            }
          }

          // 磚塊碰撞
          for (const br of this.bricks) {
            if (br.dead || b.hitMap.has(br.id)) continue;
            if (this._pointHitsBrick(b.x, b.y, b.r, br)) {
              b.hitMap.set(br.id, 0.08);
              const dmg = b.isPlasma ? 2 : 1;
              const destroyed = this._damageBrick(br, dmg);
              // 電漿貫穿球撞碎一般晶磚不反彈直接碾壓過去！
              const pierce = b.isPlasma && destroyed && br.type !== 'boss';
              if (!pierce) {
                const dx = b.x - br.x;
                const dy = b.y - br.y;
                if (br.shape === 'circle' || br.shape === 'boss') {
                  const n = Math.hypot(dx, dy) || 1;
                  const nx = dx / n;
                  const ny = dy / n;
                  const dot = b.vx * nx + b.vy * ny;
                  b.vx -= 2 * dot * nx;
                  b.vy -= 2 * dot * ny;
                } else if (Math.abs(dx / (br.w / 2)) > Math.abs(dy / (br.h / 2))) {
                  b.vx = -b.vx;
                } else {
                  b.vy = -b.vy;
                }
                this._guardVertical(b);
              }
              break;
            }
          }

          // 底部邊界處理（安全網反彈 vs 落底）
          if (b.y + b.r >= LOGICAL_H - 4) {
            if (hasNet) {
              b.y = LOGICAL_H - 4 - b.r;
              b.vy = -Math.abs(b.vy);
              this._guardVertical(b);
              this.emitParticles(b.x, LOGICAL_H - 6, '#2dd4bf', 5);
            } else if (b.y - b.r > LOGICAL_H + 14) {
              this.balls.splice(i, 1);
              removed = true;
              break;
            }
          }
        }
        if (removed) continue;
      }

      // 場上空球自動補一顆待機球（避免無球可打）
      if (this.balls.length === 0) {
        this._createBall(this.paddle.x, PADDLE_Y - 22, (Math.random() - 0.5) * 0.7, -0.92, false);
      }

      // 更新掉落道具膠囊
      for (let i = this.capsules.length - 1; i >= 0; i--) {
        const cap = this.capsules[i];
        cap.y += cap.vy * (this.isFever ? rawDt : rawDt * 0.35);
        cap.wobble += rawDt * 4;
        if (cap.y > PADDLE_Y - 14 && cap.y < PADDLE_Y + 20 && Math.abs(cap.x - this.paddle.x) < this.paddle.width / 2 + 18) {
          this.grantTempBuff(cap.type.id);
          this.emitParticles(cap.x, PADDLE_Y - 6, cap.type.color, 12);
          if (typeof this.callbacks.onCapsuleCatch === 'function') this.callbacks.onCapsuleCatch(cap.type);
          this.capsules.splice(i, 1);
        } else if (cap.y > LOGICAL_H + 24) {
          this.capsules.splice(i, 1);
        }
      }

      // 更新粒子、震波與飄字
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * rawDt;
        p.y += p.vy * rawDt;
        p.vy += 240 * rawDt;
        p.rot += p.vrot * rawDt;
        p.life -= rawDt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const rg = this.rings[i];
        rg.r += (rg.maxR - rg.r) * Math.min(1, rawDt * 9);
        rg.alpha -= rawDt * 2.2;
        if (rg.alpha <= 0) this.rings.splice(i, 1);
      }
      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const ft = this.floatTexts[i];
        ft.y += ft.vy * rawDt;
        ft.life -= rawDt;
        if (ft.life <= 0) this.floatTexts.splice(i, 1);
      }

      // 檢查是否波次全清
      if (!this.waveClearedLock && this.getRemainingBricksCount() === 0) {
        this.waveClearedLock = true;
        if (typeof this.callbacks.onWaveClear === 'function') {
          this.callbacks.onWaveClear(this.waveIndex);
        }
      }
    }

    _guardVertical(ball) {
      const spd = Math.hypot(ball.vx, ball.vy) || BASE_BALL_SPEED;
      const minVy = spd * 0.28;
      if (Math.abs(ball.vy) < minVy) {
        ball.vy = (ball.vy >= 0 ? 1 : -1) * minVy;
        const mag = Math.hypot(ball.vx, ball.vy) || 1;
        ball.vx = (ball.vx / mag) * spd;
        ball.vy = (ball.vy / mag) * spd;
      }
    }

    _pointHitsBrick(px, py, pr, br) {
      if (br.shape === 'circle' || br.shape === 'boss') {
        const rad = br.r + pr;
        return distSq(px, py, br.x, br.y) <= rad * rad;
      }
      const hw = br.w / 2;
      const hh = br.h / 2;
      const cx = clamp(px, br.x - hw, br.x + hw);
      const cy = clamp(py, br.y - hh, br.y + hh);
      return distSq(px, py, cx, cy) <= pr * pr;
    }

    _damageBrick(br, dmg) {
      if (br.dead) return false;
      br.hp -= dmg;
      br.hitScale = 1.24;
      br.hitFlash = 1;

      if (br.hp > 0) {
        this.emitParticles(br.x, br.y, br.palette.glow, 4);
        if (typeof this.callbacks.onBrickHit === 'function') this.callbacks.onBrickHit(br, false);
        return false;
      }

      br.dead = true;
      const color = br.type === 'atp' ? '#f59e0b' : (br.type === 'catalyst' ? '#ec4899' : br.palette.fill1);
      this.emitParticles(br.x, br.y, color, br.type === 'boss' ? 28 : 11);
      this.rings.push({ x: br.x, y: br.y, r: 8, maxR: br.type === 'atp' ? 115 : 44, color, alpha: 0.9 });

      // 金色 ATP 爆破核：連鎖引爆鄰近晶磚！
      if (br.type === 'atp') {
        this.addShake(0.16, 6);
        this.addFloatText(br.x, br.y - 10, '⚡ ATP 連鎖爆破!', '#d97706');
        const blastR = 112;
        for (const other of this.bricks) {
          if (other.dead || other.id === br.id) continue;
          if (distSq(br.x, br.y, other.x, other.y) <= blastR * blastR) {
            this._damageBrick(other, 2);
          }
        }
      }

      // 幻彩催化膠囊磚：必掉道具膠囊
      if (br.type === 'catalyst' || (br.type === 'normal' && Math.random() < 0.08)) {
        const capType = CAPSULE_TYPES[Math.floor(Math.random() * CAPSULE_TYPES.length)];
        this.capsules.push({ x: br.x, y: br.y, vy: 118, type: capType, wobble: Math.random() * Math.PI });
      }

      if (br.type === 'boss') {
        if (!this.reducedMotion) {
          this.flare={born:this.elapsed,evolved:true,origins:[{x:br.x,y:br.y}]};
          for(const [i,color] of ['#f83071','#6d28ec','#ffa300'].entries())
            this.rings.push({x:br.x,y:br.y,r:14,maxR:90+i*49,color,alpha:1});
        }
        this.addShake(0.22, 5);
        this.addFloatText(br.x, br.y, '💥 魔王晶核破壁！', '#7c3aed');
      }

      if (typeof this.callbacks.onBrickHit === 'function') this.callbacks.onBrickHit(br, true);
      return true;
    }

    renderFrame() {
      const ctx = this.ctx;
      ctx.save();

      // 震屏偏移
      if (this.shakeTimer > 0 && !this.reducedMotion) {
        const s = this.shakePower * (this.shakeTimer / 0.25);
        ctx.translate((Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 2);
      }

      // 1. 背景插畫 / 清透實驗艙底色
      if (this.bgReady) {
        ctx.drawImage(this.bgImg, 0, 0, LOGICAL_W, LOGICAL_H);
        ctx.fillStyle = 'rgba(240, 249, 255, 0.24)';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      } else {
        const bgGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
        bgGrad.addColorStop(0, '#e0f2fe');
        bgGrad.addColorStop(0.55, '#f0f9ff');
        bgGrad.addColorStop(1, '#ecfeff');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      // 2. 微觀散景泡泡
      for (const bb of this.bubbles) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(bb.x, bb.y, bb.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${bb.alpha})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(56, 189, 248, ${bb.alpha * 0.9})`;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      // 3. 流體風洞氣流推力帶
      for (const wz of this.windZones) {
        this._drawWindZone(ctx, wz);
      }

      // 4. DNA 雙螺旋骨架能量鍵結線
      if (this.helixLinks.length > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.28)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 4]);
        for (const ln of this.helixLinks) {
          const a = this.bricks[ln.idxA];
          const b = this.bricks[ln.idxB];
          if (a && b && (!a.dead || !b.dead)) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // 5. 引力蟲洞漩渦武裝
      if ((this.arsenal.vortex || 0) > 0) {
        this._drawVortex(ctx, LOGICAL_W / 2, 122, 46 + this.arsenal.vortex * 12);
      }

      // 6. 雙向蟲洞傳送門
      for (const p of this.portals) {
        this._drawPortal(ctx, p);
      }

      // 7. 奈米安全反彈底網
      const hasNet = this.safeNetActive || this.buffs.netCharges > 0 || (this.arsenal.net || 0) > 0;
      if (hasNet) {
        ctx.save();
        const grad = ctx.createLinearGradient(0, 0, LOGICAL_W, 0);
        grad.addColorStop(0, 'rgba(16, 185, 129, 0.15)');
        grad.addColorStop(0.5, 'rgba(6, 182, 212, 0.85)');
        grad.addColorStop(1, 'rgba(16, 185, 129, 0.15)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(10, LOGICAL_H - 5);
        ctx.lineTo(LOGICAL_W - 10, LOGICAL_H - 5);
        ctx.stroke();
        ctx.restore();
      }

      // 8. 繪製有機琉璃晶磚
      for (const br of this.bricks) {
        if (!br.dead) this._drawBrick(ctx, br);
      }

      // 9. 繪製掉落道具膠囊
      for (const cap of this.capsules) {
        this._drawCapsule(ctx, cap);
      }

      // 10. 繪製雷射光束
      for (const l of this.lasers) {
        ctx.save();
        const lg = ctx.createLinearGradient(l.x, l.y - 16, l.x, l.y + 12);
        lg.addColorStop(0, '#c4b5fd');
        lg.addColorStop(0.5, '#7c3aed');
        lg.addColorStop(1, 'rgba(124, 58, 237, 0)');
        ctx.strokeStyle = lg;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(l.x, l.y - 12);
        ctx.lineTo(l.x, l.y + 14);
        ctx.stroke();
        ctx.restore();
      }

      // 11. 繪製能量震波環
      for (const rg of this.rings) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
        ctx.strokeStyle = rg.color;
        ctx.globalAlpha = Math.max(0, rg.alpha);
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.restore();
      }

      // 12. 繪製彗星流光分裂球海
      for (const b of this.balls) {
        this._drawBall(ctx, b);
      }

      // 13. 繪製懸浮磁力盾接球板
      this._drawFlare(ctx);
      this._drawPaddle(ctx);

      // 14. 繪製碎晶粒子
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.85, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.85, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 15. 繪製浮動得分/觸發字
      for (const ft of this.floatTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.font = '900 15px system-ui, "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // 讀題期柔霧安全邊框（清楚暗示子彈時間保護中）
      if (this.safeNetActive && !this.isFever) {
        ctx.save();
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.35)';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, LOGICAL_W - 4, LOGICAL_H - 4);
        ctx.restore();
      }

      ctx.restore();
    }

    _drawWindZone(ctx, wz) {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      this._roundRect(ctx, wz.x, wz.y, wz.w, wz.h, 14);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      // 流動箭頭
      const shift = (this.elapsed * 48) % 36;
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.48)';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      for (let row = 0; row < 2; row++) {
        for (let i = 0; i < 4; i++) {
          const px = wz.x + 36 + i * 52 + (wz.fx > 0 ? shift * 0.4 : -shift * 0.4);
          const py = wz.y + 30 + row * 38;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(wz.dirAngle);
          ctx.beginPath();
          ctx.moveTo(-8, -7);
          ctx.lineTo(4, 0);
          ctx.lineTo(-8, 7);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    _drawVortex(ctx, x, y, r) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(this.elapsed * 1.4);
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, r);
      g.addColorStop(0, 'rgba(6, 182, 212, 0.28)');
      g.addColorStop(0.6, 'rgba(14, 165, 233, 0.1)');
      g.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.4)';
      ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.arc(0, 0, r * (0.4 + k * 0.22), k * 2, k * 2 + 1.8);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawPortal(ctx, p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      const pulse = 1 + Math.sin(this.elapsed * 5) * 0.08;
      ctx.scale(pulse, pulse);
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, p.r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, p.ring);
      g.addColorStop(1, 'rgba(2, 132, 199, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(this.elapsed * (p.id === 'A' ? 3 : -3));
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.save();
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = p.color;
      ctx.fillText('蟲洞', p.x, p.y + p.r + 12);
      ctx.restore();
    }

    _drawBrick(ctx, br) {
      ctx.save();
      ctx.translate(br.x, br.y);
      ctx.scale(br.hitScale, br.hitScale);

      if (br.shape === 'boss') {
        // 終極變異晶核魔王
        ctx.save();
        const rage = br.hp <= br.maxHp*.4;
        const spin = this.reducedMotion ? 0 : this.elapsed;
        ctx.rotate(spin * (rage ? .9 : .45));
        ctx.shadowBlur=12;
        ctx.shadowColor = rage ? '#ff4025' : '#6931ff';
        for(let i=0;i<12;i++){
          ctx.rotate(Math.PI/6);
          ctx.beginPath();ctx.moveTo(36,-11);ctx.lineTo(61+6*Math.sin(spin*4+i),0);ctx.lineTo(36,11);
          ctx.closePath();ctx.fillStyle=rage?'#f95823':i%2?'#782fe8':'#2732a6';ctx.fill();
          ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke();
        }
        const rad = br.r;
        const grad = ctx.createRadialGradient(-10, -12, 8, 0, 0, rad);
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.42, rage ? '#ff8f31' : '#38bdf8');
        grad.addColorStop(0.85, '#4f46e5');
        grad.addColorStop(1, '#312e81');
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.restore();

        // 魔王動態 HP 環
        const hpRatio = clamp(br.hp / br.maxHp, 0, 1);
        ctx.beginPath();
        ctx.arc(0, 0, br.r + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpRatio);
        ctx.strokeStyle = hpRatio > 0.4 ? '#0284c7' : '#ef4444';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.font = '900 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillStyle='#15113d';ctx.beginPath();ctx.roundRect(-32,-13,64,26,10);ctx.fill();
        ctx.fillStyle='#fff';ctx.fillText(`HP ${br.hp}`, 0, 1);
        ctx.restore();
        return;
      }

      if (br.shape === 'circle' || br.type === 'atp') {
        const rad = br.type === 'atp' ? 17 : br.r;
        const grad = ctx.createRadialGradient(-4, -5, 2, 0, 0, rad);
        if (br.type === 'atp') {
          grad.addColorStop(0, '#fef9c3');
          grad.addColorStop(0.55, '#fbbf24');
          grad.addColorStop(1, '#d97706');
        } else {
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.45, br.palette.fill1);
          grad.addColorStop(1, br.palette.fill2);
        }
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = br.type === 'atp' ? '#92400e' : br.palette.stroke;
        ctx.stroke();
        if (br.type === 'atp') {
          ctx.font = '900 10px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#78350f';
          ctx.fillText('ATP', 0, 0.5);
        }
        ctx.restore();
        return;
      }

      const hw = br.w / 2;
      const hh = br.h / 2;
      // 柔和陰影
      ctx.fillStyle = 'rgba(15, 23, 42, 0.1)';
      this._hexOrCapsulePath(ctx, br.shape, hw, hh, 2.5);
      ctx.fill();

      // 主體漸層
      const g = ctx.createLinearGradient(0, -hh, 0, hh);
      if (br.hitFlash > 0.35) {
        g.addColorStop(0, '#ffffff');
        g.addColorStop(1, '#e0f2fe');
      } else if (br.type === 'catalyst') {
        g.addColorStop(0, '#f472b6');
        g.addColorStop(0.5, '#a78bfa');
        g.addColorStop(1, '#38bdf8');
      } else if (br.type === 'armor') {
        g.addColorStop(0, '#e2e8f0');
        g.addColorStop(0.55, '#64748b');
        g.addColorStop(1, '#334155');
      } else {
        g.addColorStop(0, br.palette.fill1);
        g.addColorStop(1, br.palette.fill2);
      }

      this._hexOrCapsulePath(ctx, br.shape, hw, hh, 0);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = br.type === 'armor' ? 2.6 : 1.6;
      ctx.strokeStyle = br.type === 'armor' ? '#0f172a' : (br.type === 'catalyst' ? '#db2777' : br.palette.stroke);
      ctx.stroke();

      // 琉璃高光切面
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.roundRect(-hw + 8, -hh + 3, br.w - 16, 6, 4);
      ctx.fill();

      // 裝甲裂紋
      if (br.type === 'armor' && br.hp === 1) {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-6, -hh + 2);
        ctx.lineTo(2, 0);
        ctx.lineTo(-4, 5);
        ctx.lineTo(7, hh - 2);
        ctx.stroke();
      } else if (br.type === 'catalyst') {
        ctx.font = '900 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('★', 0, 1);
      }

      ctx.restore();
    }

    _hexOrCapsulePath(ctx, shape, hw, hh, oy) {
      ctx.beginPath();
      if (shape === 'hex') {
        const cut = 9;
        ctx.moveTo(-hw + cut, -hh + oy);
        ctx.lineTo(hw - cut, -hh + oy);
        ctx.lineTo(hw, oy);
        ctx.lineTo(hw - cut, hh + oy);
        ctx.lineTo(-hw + cut, hh + oy);
        ctx.lineTo(-hw, oy);
        ctx.closePath();
      } else {
        ctx.roundRect(-hw, -hh + oy, hw * 2, hh * 2, hh);
      }
    }

    _drawCapsule(ctx, cap) {
      ctx.save();
      ctx.translate(cap.x + Math.sin(cap.wobble) * 3, cap.y);
      ctx.fillStyle = cap.type.bg;
      ctx.strokeStyle = cap.type.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-24, -12, 48, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.font = '900 11px system-ui, "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = cap.type.color;
      ctx.fillText(`${cap.type.icon}${cap.type.label}`, 0, 0.5);
      ctx.restore();
    }

    _drawBall(ctx, b) {
      // 彗星拖尾
      if (b.trail.length > 1) {
        for (let i = 0; i < b.trail.length - 1; i++) {
          const t = (i + 1) / b.trail.length;
          ctx.save();
          ctx.globalAlpha = t * (this.isFever ? .56 : .34);
          ctx.fillStyle = b.isPlasma ? '#f59e0b' : b.color;
          ctx.beginPath();
          ctx.arc(b.trail[i].x, b.trail[i].y, b.r * t * 0.85, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 球體主體（琉璃光暈＋鏡面點）
      ctx.save();
      if (b.isPlasma) {
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 12;
      }
      const g = ctx.createRadialGradient(b.x - b.r * 0.32, b.y - b.r * 0.35, b.r * 0.1, b.x, b.y, b.r);
      if (b.isPlasma) {
        g.addColorStop(0, '#fefce8');
        g.addColorStop(0.5, '#fbbf24');
        g.addColorStop(1, '#ea580c');
      } else {
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.45, '#7dd3fc');
        g.addColorStop(1, b.color);
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = b.isPlasma ? '#b45309' : '#0f172a33';
      ctx.stroke();
      ctx.restore();
    }

    _drawFlare(ctx) {
      if (!this.flare || !this.isFever || this.reducedMotion) return;
      const {origins,born,evolved} = this.flare;
      const t = (this.elapsed-born)/(evolved ? 1.2 : .78);
      if (t >= 1) { this.flare = null; return; }
      const tint = ['','#007cc9','#8635fa','#ed7600','#f32a38','#3344f2','#00a488'][this.shieldTier];
      for (const [i,origin] of origins.entries()) {
        const crown = evolved && i === origins.length-1;
        const r = (1-(1-t)**3)*(crown ? 172 : 74);
        ctx.save();
        ctx.translate(origin.x,origin.y);
        ctx.globalAlpha = (1-t)**1.5;
        ctx.strokeStyle = tint;
        ctx.lineWidth = 4*(1-t)+1;
        ctx.beginPath();
        ctx.arc(0,0,r,0,Math.PI*2);
        ctx.stroke();
        ctx.rotate(t*.6);
        const n = crown ? 24 : 10;
        for(let j=0;j<n;j++) {
          ctx.rotate(Math.PI*2/n);
          const d = r*(j%2 ? .86 : 1.12);
          ctx.fillStyle = j%2 ? tint : '#fff';
          ctx.beginPath();
          ctx.moveTo(d+14,0); ctx.lineTo(d,3); ctx.lineTo(d-9,0); ctx.lineTo(d,-3);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
    }

    _drawPaddle(ctx) {
      const p = this.paddle;
      const hw = p.width / 2;
      const hh = PADDLE_H / 2;
      const sy = 1 + p.pulse * 0.18;
      ctx.save();
      ctx.translate(p.x, PADDLE_Y);
      ctx.scale(1, sy);

      // 底部懸浮光影
      ctx.fillStyle = 'rgba(2, 132, 199, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, hh + 7, hw * 0.85, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      const gold = this.shieldTier === 3;
      const level = this.shieldTier;
      const hue = ['','#007cc9','#8635fa','#ed7600','#ee2434','#243dff','#009885'][level];
      const cycle = this.reducedMotion ? 0 : this.elapsed;
      if (level >= 4) {
        ctx.save();
        ctx.lineJoin='round';
        ctx.shadowBlur=7; ctx.shadowColor=hue;
        for (const side of [-1,1]) {
          ctx.save(); ctx.scale(side,1);
          if (level===4) {
            for(let i=0;i<9;i++) {
              const x=hw*i/9, h=12+7*Math.sin(i+cycle*9);
              ctx.fillStyle=i%2?'#ffae00':'#fc3b21';
              ctx.beginPath();ctx.moveTo(x,0);ctx.quadraticCurveTo(x+5,-7,x+13,-h-4);
              ctx.lineTo(x+12,0);ctx.fill();
            }
          } else if(level===5) {
            ctx.strokeStyle='#2941f1';ctx.lineWidth=5;
            ctx.beginPath();ctx.moveTo(0,-5);
            for(let i=1;i<=8;i++)ctx.lineTo(hw*i/8,-9-(i%2)*8+3*Math.sin(cycle*8+i));
            ctx.stroke();ctx.strokeStyle='#aaffff';ctx.lineWidth=2;ctx.stroke();
          } else {
            for(let j=0;j<4;j++){
              ctx.fillStyle=['#994bfd','#287aff','#00cda5','#ffbd24'][j];
              ctx.beginPath();ctx.moveTo(12,0);
              ctx.lineTo(hw+12-j*5,-26+j*7+3*Math.sin(cycle*5));
              ctx.lineTo(hw-8,-14+j*5);ctx.closePath();ctx.fill();
            }
            ctx.strokeStyle='#00878b';ctx.lineWidth=2;ctx.beginPath();
            ctx.ellipse(0,0,33,12,-.25,0,Math.PI*2);ctx.stroke();
            ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(31*Math.cos(cycle*3),12*Math.sin(cycle*3),3,0,7);ctx.fill();
          }
          ctx.restore();
        }
        ctx.restore();
      }
      const upgraded = this.shieldTier > 1;
      if (upgraded) {
        ctx.shadowColor = hue;
        ctx.shadowBlur = 14 + p.pulse*7;
      }
      // 磁力盾本體
      const g = ctx.createLinearGradient(0, -hh, 0, hh);
      g.addColorStop(0, '#e0f2fe');
      g.addColorStop(.35, level>=4 ? hue : gold ? '#ffcf36' : upgraded ? '#b874ff' : '#0ea5e9');
      g.addColorStop(1, level>=4 ? '#091748' : gold ? '#b13700' : upgraded ? '#4516ac' : '#0369a1');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, p.width, PADDLE_H, 10);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      if (upgraded) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = gold ? '#843006' : '#34107a';
        for(const side of [-1,1]) {
          ctx.save(); ctx.scale(side,1);
          for(let j=0;j<(gold ? 3 : 2);j++){
            const x=hw-8-j*9;
            ctx.beginPath();ctx.moveTo(x,-hh+2);ctx.lineTo(x-5,0);
            ctx.lineTo(x,hh-2);ctx.lineTo(x-5,hh-2);ctx.lineTo(x-10,0);
            ctx.lineTo(x-5,-hh+2);ctx.closePath();ctx.fill();
          }
          ctx.restore();
        }
      }
      // 雷射砲口指示
      if ((this.arsenal.laser || 0) > 0 || this.buffs.laserTimer > 0) {
        ctx.fillStyle = '#7c3aed';
        ctx.beginPath();
        ctx.roundRect(-hw * 0.72 - 5, -hh - 5, 10, 7, 3);
        ctx.roundRect(hw * 0.72 - 5, -hh - 5, 10, 7, 3);
        ctx.fill();
      }

      if (upgraded) {
        ctx.save();
        ctx.rotate(Math.PI/4);
        ctx.fillStyle = hue;
        ctx.fillRect(-10,-10,20,20);
        ctx.strokeStyle = 'white'; ctx.strokeRect(-10,-10,20,20);
        ctx.fillStyle = gold ? '#fffadc' : '#92ffff';
        ctx.fillRect(-5,-5,10,10); ctx.restore();
      }
      // 中央發光晶條
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      if (upgraded) {
        ctx.roundRect(-25,-2,12,4,2); ctx.roundRect(13,-2,12,4,2);
      } else ctx.roundRect(-20, -2.5, 40, 5, 3);
      ctx.fill();

      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
    }
  }

  global.PrismBreakerRenderer = PrismBreakerRenderer;
})(window);

/**
 * 細胞流光斬：微觀酵素狂熱 — 60fps HiDPI 明視野透光玻璃培養皿渲染引擎 (renderer.js)
 * blade3 升級重點：
 *  1. 動態 1:1 等比例邏輯畫布（ResizeObserver 追蹤 .arena-frame），彈性一屏高度絕不拉扁變形
 *  2. 明視野透光培養皿 × 高飽和寶石胞器與彩墨刀光，與深空小蜜蜂徹底視覺區隔
 *  3. 支援外掛差異關鍵字 pillLabels，飛球標籤精簡不截斷、零重複撞字
 *  4. 5 段進化光刃、居合追光斬、55ms 頓幀、狂熱噴泉與巨型變異魔王細胞核
 */
(function (global) {
  'use strict';

  const DEFAULT_W = 960;
  const DEFAULT_H = 300;
  const LABELS = ['A', 'B', 'C', 'D'];

  // 明視野玻璃培養皿專用的高飽和寶石胞器配色
  const SPECIMEN_THEMES = [
    { name: '葉綠體', rim: '#059669', core: '#10b981', deep: '#064e3b', juice: '#6ee7b7', glow: 'rgba(5, 150, 105, 0.34)' },
    { name: '細胞核', rim: '#2563eb', core: '#3b82f6', deep: '#1e3a8a', juice: '#93c5fd', glow: 'rgba(37, 99, 235, 0.34)' },
    { name: '粒線體', rim: '#ea580c', core: '#f97316', deep: '#9a3412', juice: '#fdba74', glow: 'rgba(234, 88, 12, 0.34)' },
    { name: '高基氏體', rim: '#7c3aed', core: '#8b5cf6', deep: '#4c1d95', juice: '#c4b5fd', glow: 'rgba(124, 58, 237, 0.34)' }
  ];

  // 明視野高對比彩墨流光刃
  const BLADE_TIERS = [
    { tier: 1, name: '琥珀微米刀', icon: '🔬', core: '#fff7ed', glow: 'rgba(234, 88, 12, 0.92)', width: 10 },
    { tier: 2, name: '翡翠雙螺旋刃', icon: '🧬', core: '#ecfdf5', glow: 'rgba(5, 150, 105, 0.94)', width: 12 },
    { tier: 3, name: '烈陽電漿光劍', icon: '⚡', core: '#fef08a', glow: 'rgba(220, 38, 38, 0.94)', width: 14 },
    { tier: 4, name: '琉璃極光神刃', icon: '🌈', core: '#ffffff', glow: 'rgba(147, 51, 234, 0.95)', width: 16 },
    { tier: 5, name: '超新星酵素聖劍', icon: '🐉', core: '#fef08a', glow: 'rgba(124, 58, 237, 0.96)', width: 19 }
  ];

  const WAVE_PATTERNS = [
    { id: 'cross', name: '交叉噴泉弧' },
    { id: 'fan', name: '放射扇形陣' },
    { id: 'twin', name: '雙段交錯湧' },
    { id: 'float', name: '微流懸浮陣' }
  ];

  const SPRITES = [
    [20, 9, 470], [531, 8, 472], [1044, 9, 470],
    [17, 519, 472], [505, 494, 490], [1019, 490, 510]
  ];

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function distToSeg(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    if (dx === 0 && dy === 0) return Math.hypot(px - x1, py - y1);
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy), 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function fallbackTruncate(text, maxChars = 10) {
    const s = String(text || '').trim();
    if (s.length <= maxChars) return s;
    return s.slice(0, maxChars - 1) + '…';
  }

  class BioBladeRenderer {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks || {};
      this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      this.W = DEFAULT_W;
      this.H = DEFAULT_H;

      this.atlas = new Image();
      this.atlas.src = 'art/organelles.webp';
      this.bgImg = new Image();
      this.bgReady = false;
      this.bgImg.onload = () => { this.bgReady = true; this.paintPending = true; };
      this.bgImg.src = 'art/cytoplasm.webp';

      this.rafId = null;
      this.lastTime = 0;
      this.elapsed = 0;
      this.paused = true;
      this.mode = 'idle'; // idle | wave | fever | boss
      this.speedScale = 1.0;
      this.bladeTier = 1;
      this.wideBladeLv = 0;
      this.cryoTimer = 0;
      this.hitStopTimer = 0;
      this.shakeTimer = 0;
      this.shakePower = 0;
      this.redFlash = 0;
      this.patternIdx = 0;

      // 實體池
      this.entities = [];
      this.halves = [];
      this.particles = [];
      this.rings = [];
      this.splats = [];
      this.floatTexts = [];
      this.slashBeams = [];
      this.pendingSpawns = [];

      // 刀痕與連斬偵測
      this.trail = [];
      this.isPointerDown = false;
      this.lastPointerPos = null;
      this.swipeMultiCount = 0;
      this.lastWhooshAt = 0;

      this.feverSpawnAccum = 0;
      this.boss = null;
      this.bossHitCooldown = 0;

      this.touchDisplay = navigator.maxTouchPoints > 0;
      this._resize();
      this._initBokeh();
      if (typeof ResizeObserver === 'function' && this.canvas.parentElement) {
        this._ro = new ResizeObserver(() => this._resize());
        this._ro.observe(this.canvas.parentElement);
      }
      window.addEventListener('resize', () => this._resize());
      this._bindPointer();
      this._render(performance.now());
      this._startLoop();
    }

    _initBokeh() {
      this.bokeh = Array.from({ length: 18 }, () => ({
        x: Math.random() * this.W,
        y: Math.random() * this.H,
        r: 3 + Math.random() * 11,
        vx: (Math.random() - 0.5) * 14,
        vy: -7 - Math.random() * 13,
        alpha: 0.08 + Math.random() * 0.1,
        hue: Math.random() > 0.45 ? 36 : 154
      }));
    }

    _resize() {
      const parent = this.canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : this.canvas.getBoundingClientRect();
      const cssW = Math.max(320, Math.round(rect.width || DEFAULT_W));
      const cssH = Math.max(155, Math.round(rect.height || DEFAULT_H));
      if (cssW === this.W && cssH === this.H && this.canvas.width > 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, this.touchDisplay ? 1.5 : 2);
      this.paintPending = true;
      this.W = cssW;
      this.H = cssH;
      this.canvas.width = Math.round(this.W * dpr);
      this.canvas.height = Math.round(this.H * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (this.boss) {
        this.boss.baseX = this.W / 2;
        this.boss.baseY = this.H * 0.54;
        this.boss.r = clamp(Math.round(Math.min(this.W, this.H) * 0.24), 48, 72);
      }
    }

    _toLogical(e, rect = this.canvas.getBoundingClientRect()) {
      return {
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * this.W,
        y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * this.H
      };
    }

    _bindPointer() {
      const canvas = this.canvas;
      let travel = 0;
      const move = (e) => {
        if (!this.isPointerDown || this.paused || e.pointerId !== this.strokeId) return;
        const rect = canvas.getBoundingClientRect();
        const now = performance.now();
        const samples = e.getCoalescedEvents?.();
        const trace = (sample) => {
          const p = this._toLogical(sample, rect);
          const prev = this.lastPointerPos;
          if (!prev) return;
          const dist = Math.hypot(p.x - prev.x, p.y - prev.y);
          if (!dist || (dist < 1 && e.type !== 'pointerup')) return;
          travel += dist;
          if (travel >= 24 && now - this.lastWhooshAt > 130) {
            travel = 0;
            this.lastWhooshAt = now;
            this.callbacks.onWhoosh?.(this.bladeTier);
          }
          this.lastPointerPos = p;
          this._checkSegmentSlice(prev.x, prev.y, p.x, p.y, false);
          this.trail.push({ x:p.x, y:p.y, t:now });
        };
        if (samples?.length) samples.forEach(trace);
        trace(e);
      };
      const end = (e) => {
        if (e.type !== 'blur' && e.pointerId !== this.strokeId) return;
        if (e.type === 'pointerup') move(e);
        this.isPointerDown = false;
        this.strokeId = null;
        this.lastPointerPos = null;
        this.swipeMultiCount = 0;
      };
      canvas.addEventListener('pointerdown', (e) => {
        if (this.paused || this.isPointerDown) return;
        travel = 0;
        this.strokeId = e.pointerId;
        canvas.setPointerCapture?.(e.pointerId);
        this.callbacks.onFirstGesture?.();
        this.isPointerDown = true;
        this.swipeMultiCount = 0;
        const p = this._toLogical(e);
        this.lastPointerPos = p;
        this.trail = [{ x:p.x, y:p.y, t:performance.now() }];
        this._checkSegmentSlice(p.x - 4, p.y - 4, p.x + 4, p.y + 4, true);
      });
      canvas.addEventListener('pointermove', move);
      canvas.addEventListener('lostpointercapture', end);
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
      window.addEventListener('blur', end);
    }

    setPaused(flag) {
      this.paused = !!flag;
      if (this.paused) {
        this.isPointerDown = false;
        this.lastPointerPos = null;
      }
    }

    setSpeedScale(scale) {
      this.speedScale = clamp(scale, 0.6, 1.35);
    }

    setBladeTier(tier) {
      this.bladeTier = clamp(tier, 1, 5);
    }

    setWideBladeLevel(lv) {
      this.wideBladeLv = clamp(lv, 0, 3);
    }

    activateCryo(durationSec = 4.2) {
      this.cryoTimer = Math.max(this.cryoTimer, durationSec);
      this._addRing(this.W / 2, this.H / 2, '#0d9488', Math.min(this.W, this.H) * 0.9, 0.45);
      this._addFloatText(this.W / 2, this.H * 0.24, '❄️ 凝滯對焦啟動！', '#0d9488', 24);
    }

    isCryoActive() {
      return this.cryoTimer > 0;
    }

    clearRound() {
      this.victory = null;
      this.pendingSpawns = [];
      this.entities = [];
      this.boss = null;
      this.mode = 'idle';
    }

    resetAll() {
      this.clearRound();
      this.halves = [];
      this.particles = [];
      this.rings = [];
      this.splats = [];
      this.floatTexts = [];
      this.slashBeams = [];
      this.trail = [];
      this.cryoTimer = 0;
      this.hitStopTimer = 0;
      this.shakeTimer = 0;
      this.redFlash = 0;
      this.patternIdx = 0;
      this.bladeTier = 1;
      this.wideBladeLv = 0;
      this.isPointerDown = false;
    }

    /**
     * 拋出 4 顆胞器細胞波次（自動依當前培養皿高度計算 1:1 圓形與拋物線頂點）
     */
    spawnQuestionWave(options, correctIdx, opts = {}) {
      this.clearRound();
      this.mode = 'wave';
      // Measure after the new question and all four answers have wrapped.
      this._resize();
      const pattern = WAVE_PATTERNS[this.patternIdx % WAVE_PATTERNS.length];
      this.patternIdx += 1;

      const s = this.speedScale;
      const H = this.H;
      const W = this.W;
      const r = clamp(Math.round(Math.min(W, H) * 0.105), 23, 34);
      const baseGravity = Math.max(155, H * 0.78) * s;
      const pillLabels = Array.isArray(opts.pillLabels) ? opts.pillLabels : null;

      const order = [0, 1, 2, 3];
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }

      const lanes = [0.16, 0.39, 0.61, 0.84];
      const spawnCell = (optIdx, laneSlot) => {
        const theme = SPECIMEN_THEMES[optIdx % SPECIMEN_THEMES.length];
        let startX = W * lanes[laneSlot];
        let vx = 0;
        let peakY = H * (0.24 + (laneSlot % 2) * 0.1);

        if (pattern.id === 'cross') {
          const offset = (laneSlot < 2 ? -1 : 1) * clamp(W * 0.06, 26, 60);
          startX = clamp(W * lanes[laneSlot] + offset, r + 42, W - r - 42);
          vx = (laneSlot < 2 ? 1 : -1) * (30 + Math.random() * 18) * s;
        } else if (pattern.id === 'fan') {
          startX = W * (0.34 + laneSlot * 0.11);
          vx = (laneSlot - 1.5) * clamp(W * 0.065, 36, 66) * s;
          peakY = H * (0.22 + Math.abs(laneSlot - 1.5) * 0.075);
        } else if (pattern.id === 'twin') {
          startX = W * (lanes[laneSlot] + (Math.random() - 0.5) * 0.03);
          vx = (Math.random() - 0.5) * 28 * s;
          peakY = H * (0.25 + (laneSlot % 2) * 0.08);
        } else {
          startX = W * (lanes[laneSlot] + (Math.random() - 0.5) * 0.03);
          vx = (Math.random() - 0.5) * 22 * s;
          peakY = H * (0.21 + (laneSlot % 2) * 0.11);
        }

        const travelH = Math.max(85, (H + r + 8) - peakY);
        const vy = -Math.sqrt(2 * baseGravity * travelH);

        this.entities.push({
          kind: 'cell',
          optIdx,
          label: LABELS[optIdx],
          shortText: (pillLabels && pillLabels[optIdx]) ? pillLabels[optIdx] : fallbackTruncate(options[optIdx], 10),
          fullText: options[optIdx],
          isCorrect: optIdx === correctIdx,
          theme,
          x: startX,
          y: H + r + 12,
          vx,
          vy,
          gravity: pattern.id === 'float' ? baseGravity * 0.88 : baseGravity,
          r,
          wobblePhase: Math.random() * Math.PI * 2,
          angle: (Math.random() - 0.5) * 0.35,
          vAngle: (Math.random() - 0.5) * 0.55,
          sliced: false,
          capsuleRect: { x: startX - 58, y: H, w: 116, h: 30 }
        });
      };

      order.forEach((optIdx, laneSlot) => {
        if (pattern.id === 'twin' && laneSlot >= 2) {
          this.pendingSpawns.push({
            delay: 0.34,
            fn: () => { if (this.mode === 'wave') spawnCell(optIdx, laneSlot); }
          });
        } else {
          spawnCell(optIdx, laneSlot);
        }
      });

      // 刺突病毒炸彈：從較低處夾縫出現
      const bombCount = opts.includeExtraBomb ? 2 : 1;
      const gapPositions = [0.27, 0.50, 0.73].sort(() => Math.random() - 0.5).slice(0, bombCount);
      gapPositions.forEach((gap, i) => {
        this.pendingSpawns.push({
          delay: 0.48 + i * 0.28,
          fn: () => {
            if (this.mode !== 'wave') return;
            const br = Math.max(18, Math.round(r * 0.76));
            const peakY = H * (0.56 + Math.random() * 0.09);
            const travelH = Math.max(60, (H + br + 10) - peakY);
            const vy = -Math.sqrt(2 * baseGravity * travelH);
            this.entities.push({
              kind: 'bomb',
              x: W * gap,
              y: H + br + 14,
              vx: (Math.random() - 0.5) * 24 * s,
              vy,
              gravity: baseGravity,
              r: br,
              angle: 0,
              vAngle: (Math.random() > 0.5 ? 1 : -1) * 1.4,
              wobblePhase: Math.random() * Math.PI * 2,
              sliced: false
            });
          }
        });
      });

      // 獎勵艙：黃金 ATP 或 冷凍緩速酶
      if (opts.spawnAtp || Math.random() < 0.35) {
        const isCryoPod = !opts.spawnAtp && Math.random() < 0.48;
        this.pendingSpawns.push({
          delay: 0.72,
          fn: () => {
            if (this.mode !== 'wave') return;
            const fromLeft = Math.random() > 0.5;
            this.entities.push({
              kind: isCryoPod ? 'cryo' : 'atp',
              x: fromLeft ? -24 : W + 24,
              y: H * (0.3 + Math.random() * 0.2),
              vx: (fromLeft ? 1 : -1) * clamp(W * 0.22, 145, 220) * s,
              vy: -42 * s,
              gravity: Math.max(55, H * 0.26) * s,
              r: clamp(Math.round(r * 0.72), 17, 23),
              angle: 0,
              vAngle: 2.2,
              wobblePhase: 0,
              sliced: false
            });
          }
        });
      }

      return pattern;
    }

    startFeverStorm(combo) {
      this.clearRound();
      this.mode = 'fever';
      this.feverSpawnAccum = 0.05;
      this._addRing(this.W / 2, this.H / 2, '#ea580c', Math.min(this.W, this.H) * 0.9, 0.52);
      this._addFloatText(this.W / 2, this.H * 0.36, combo >= 3 ? '連對 ' + combo + ' 題！狂熱噴泉' : '狂熱噴泉！', '#a13c00', 28);
    }

    startBossBattle(maxHp = 8) {
      this.clearRound();
      this.mode = 'boss';
      const br = clamp(Math.round(Math.min(this.W, this.H) * 0.24), 48, 72);
      this.boss = {
        x: this.W / 2,
        y: this.H * 0.55,
        baseX: this.W / 2,
        baseY: this.H * 0.55,
        r: br,
        hp: maxHp,
        maxHp,
        pulse: 0,
        recoilX: 0,
        recoilY: 0,
        hitFlash: 0,
        scars: []
      };
      this.bossHitCooldown = 0;
      this._addRing(this.W / 2, this.H * 0.55, '#dc2626', br * 2.5, 0.5);
      this.boss.arrival = this.reducedMotion ? 0 : .65;
    }

    triggerGuidedSlash(optIdx) {
      if (this.paused || this.mode !== 'wave') return false;
      const target = this.entities.find((e) => e.kind === 'cell' && e.optIdx === optIdx && !e.sliced);
      if (!target) return false;
      this._executeSlice(target, Math.atan2(-0.55, 1), true);
      return true;
    }

    _checkSegmentSlice(x1, y1, x2, y2, isTap) {
      if (this.mode === 'boss' && this.boss && this.boss.hp > 0) {
        if (this.bossHitCooldown <= 0 && distToSeg(this.boss.x, this.boss.y, x1, y1, x2, y2) <= this.boss.r * 1.08) {
          this._hitBoss(x1, y1, x2, y2);
        }
        return;
      }

      if (this.mode !== 'wave' && this.mode !== 'fever') return;

      const reachBoost = 1 + this.wideBladeLv * 0.14;
      for (const ent of this.entities) {
        if (ent.sliced) continue;
        const cutAngle = Math.atan2(y2 - y1, x2 - x1) || -0.6;

        if (ent.kind === 'bomb') {
          if (distToSeg(ent.x, ent.y, x1, y1, x2, y2) <= ent.r * (isTap ? 0.65 : 0.72)) {
            this._executeSlice(ent, cutAngle, false);
            return;
          }
        } else if (ent.kind === 'atp' || ent.kind === 'cryo' || ent.kind === 'feverOrb') {
          if (distToSeg(ent.x, ent.y, x1, y1, x2, y2) <= ent.r * 1.28 * reachBoost) {
            this._executeSlice(ent, cutAngle, false);
          }
        } else if (ent.kind === 'cell') {
          const hitBall = distToSeg(ent.x, ent.y, x1, y1, x2, y2) <= ent.r * 1.22 * reachBoost;
          const cap = ent.capsuleRect;
          const hitCap = cap && x2 >= cap.x - 4 && x2 <= cap.x + cap.w + 4 && y2 >= cap.y - 4 && y2 <= cap.y + cap.h + 4;
          if (hitBall || hitCap) {
            this._executeSlice(ent, cutAngle, false);
            return;
          }
        }
      }
    }

    _hitBoss(x1, y1, x2, y2) {
      const b = this.boss;
      if (!b || b.hp <= 0) return;
      this.bossHitCooldown = 0.085;
      b.hp -= 1;
      b.hitFlash = 0.18;
      const ang = Math.atan2(y2 - y1, x2 - x1);
      b.recoilX = Math.cos(ang + Math.PI / 2) * 14 * (Math.random() > 0.5 ? 1 : -1);
      b.recoilY = -9;
      b.scars.push({ ang, offset: (Math.random() - 0.5) * b.r * 0.5, life: 0.35 });
      if (b.scars.length > 5) b.scars.shift();

      this.slashBeams.push({
        x1: b.x - Math.cos(ang) * b.r * 1.35,
        y1: b.y - Math.sin(ang) * b.r * 1.35,
        x2: b.x + Math.cos(ang) * b.r * 1.35,
        y2: b.y + Math.sin(ang) * b.r * 1.35,
        color: '#ea580c',
        life: 0.22,
        maxLife: 0.22
      });
      this._addParticles(b.x, b.y, '#e11d48', 14);
      this._addRing(b.x, b.y, '#f59e0b', b.r + 36, 0.26);
      this.shakeTimer = 0.12;
      this.shakePower = 5;
      this.callbacks.onBossHit?.(b.hp, b.maxHp);

      if (b.hp <= 0) {
        this.hitStopTimer = this.reducedMotion ? 0 : .045;
        this.shakeTimer = 0.36;
        this.shakePower = 10;
        this._addParticles(b.x, b.y, '#f59e0b', 36);
        this._addParticles(b.x, b.y, '#10b981', 28);
        this._addParticles(b.x, b.y, '#e11d48', 26);
        this._addRing(b.x, b.y, '#f59e0b', b.r * 2.8, 0.55);
        this._addRing(b.x, b.y, '#ea580c', b.r * 2.1, 0.42);
        this.victory = { x:b.x, y:b.y, r:b.r, angle:ang, start:performance.now(), hits:b.maxHp };
        this.boss = null;
        this.callbacks.onBossDefeated?.();
      }
    }

    _executeSlice(ent, cutAngle, isGuided) {
      ent.sliced = true;

      if (ent.kind === 'atp') {
        this._addParticles(ent.x, ent.y, '#f59e0b', 22);
        this._addRing(ent.x, ent.y, '#d97706', 64, 0.32);
        this._addFloatText(ent.x, ent.y - 16, '⚡ ATP +60 ♥', '#d97706', 23);
        this.callbacks.onAtpSlice?.();
        return;
      }

      if (ent.kind === 'cryo') {
        this.activateCryo(4.2);
        this._addParticles(ent.x, ent.y, '#0d9488', 22);
        this.callbacks.onCryoSlice?.();
        return;
      }

      if (ent.kind === 'feverOrb') {
        this.swipeMultiCount += 1;
        this._addHalves(ent, cutAngle);
        this._addParticles(ent.x, ent.y, ent.theme.core, 16);
        this._addRing(ent.x, ent.y, ent.theme.rim, 52, 0.28);
        const burstLabel = this.swipeMultiCount >= 2 ? `⚔️ ${this.swipeMultiCount}連斬!` : '+35';
        this._addFloatText(ent.x, ent.y - 12, burstLabel, this.swipeMultiCount >= 2 ? '#ea580c' : ent.theme.rim, this.swipeMultiCount >= 2 ? 23 : 18);
        this.callbacks.onFeverSlice?.(this.swipeMultiCount);
        return;
      }

      if (ent.kind === 'bomb') {
        this.shakeTimer = 0.3;
        this.shakePower = 9;
        this.redFlash = 0.34;
        this._addParticles(ent.x, ent.y, '#ea580c', 26);
        this._addParticles(ent.x, ent.y, '#be123c', 20);
        this._addRing(ent.x, ent.y, '#dc2626', 86, 0.35);
        this.callbacks.onBombSlice?.();
        return;
      }

      this.hitStopTimer = this.reducedMotion ? 0 : 0.055;
      if (ent.isCorrect && !this.reducedMotion) {
        this.shakeTimer = 0.11;
        this.shakePower = 8;
      }
      this.slashBeams.push({
        x1: ent.x - Math.cos(cutAngle) * ent.r * 2.5,
        y1: ent.y - Math.sin(cutAngle) * ent.r * 2.5,
        x2: ent.x + Math.cos(cutAngle) * ent.r * 2.5,
        y2: ent.y + Math.sin(cutAngle) * ent.r * 2.5,
        color: ent.isCorrect ? '#f59e0b' : '#dc2626',
        life: 0.26,
        maxLife: 0.26
      });
      this._addHalves(ent, cutAngle);

      if (ent.isCorrect) {
        this._addParticles(ent.x, ent.y, ent.theme.core, 28);
        this._addParticles(ent.x, ent.y, '#f59e0b', 10);
        this._addLensSplat(ent.x, ent.y, ent.theme.rim);
        this._addRing(ent.x, ent.y, ent.theme.rim, ent.r * 2.6, 0.38);
        this._addFloatText(ent.x, ent.y - 22, isGuided ? '⚡ 居合命中！' : '✨ 斬開正解！', '#059669', 24);
        for (const other of this.entities) {
          if (other !== ent && !other.sliced) {
            this._addParticles(other.x, other.y, 'rgba(180,83,9,0.28)', 6);
            other.sliced = true;
          }
        }
      } else {
        this.shakeTimer = 0.22;
        this.shakePower = 6;
        this.redFlash = 0.26;
        this._addParticles(ent.x, ent.y, '#dc2626', 22);
        this._addRing(ent.x, ent.y, '#dc2626', ent.r * 2.1, 0.32);
        this._addFloatText(ent.x, ent.y - 22, '❌ 斬錯標本', '#dc2626', 22);
      }
      this.callbacks.onCellSlice?.(ent.optIdx, ent.isCorrect);
    }

    _addHalves(ent, cutAngle) {
      const perp = cutAngle + Math.PI / 2;
      [-1, 1].forEach((dir) => {
        this.halves.push({
          x: ent.x + Math.cos(perp) * dir * 4,
          y: ent.y + Math.sin(perp) * dir * 4,
          vx: ent.vx * 0.25 + Math.cos(perp) * dir * 174,
          vy: -65 + Math.sin(perp) * dir * 174,
          sprite: ent.optIdx || 0,
          orientation: ent.angle - cutAngle,
          r: ent.r,
          theme: ent.theme,
          cutAngle,
          dir,
          spin: dir * (2.5 + Math.random() * 1.4),
          rot: 0,
          life: 0.76,
          maxLife: 0.76
        });
      });
    }

    _addParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        if (this.particles.length > 200) this.particles.shift();
        const a = Math.random() * Math.PI * 2;
        const sp = 70 + Math.random() * 230;
        this.particles.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 40,
          r: 2.5 + Math.random() * 5,
          color,
          life: 0.44 + Math.random() * 0.36,
          maxLife: 0.8
        });
      }
    }

    _addRing(x, y, color, maxR, duration) {
      this.rings.push({ x, y, color, r: 10, maxR, life: duration, maxLife: duration });
    }

    _addLensSplat(x, y, color) {
      const blobs = Array.from({ length: 6 }, () => ({
        dx: (Math.random() - 0.5) * 40,
        dy: (Math.random() - 0.5) * 40,
        r: 8 + Math.random() * 15
      }));
      this.splats.push({ x, y, color, blobs, life: 1.35, maxLife: 1.35 });
    }

    _addFloatText(x, y, text, color, size = 21) {
      this.floatTexts.push({
        x: clamp(x, 86, this.W - 86),
        y: clamp(y, 58, this.H - 30),
        text,
        color,
        size,
        life: 0.96,
        maxLife: 0.96
      });
    }

    _spawnFeverOrb() {
      const idx = Math.floor(Math.random() * 4);
      const theme = SPECIMEN_THEMES[idx];
      const r = clamp(Math.round(Math.min(this.W, this.H) * 0.088), 20, 30);
      const g = Math.max(165, this.H * 0.82) * this.speedScale;
      const peakY = this.H * (0.2 + Math.random() * 0.24);
      const vy = -Math.sqrt(2 * g * Math.max(85, this.H + r - peakY));
      this.entities.push({
        kind: 'feverOrb',
        optIdx: idx,
        theme,
        x: 70 + Math.random() * Math.max(80, this.W - 140),
        y: this.H + r + 10,
        vx: (Math.random() - 0.5) * 90 * this.speedScale,
        vy,
        gravity: g,
        r,
        wobblePhase: Math.random() * Math.PI * 2,
        angle: 0,
        vAngle: (Math.random() - 0.5) * 2.4,
        sliced: false
      });
    }

    _startLoop() {
      this.lastTime = performance.now();
      const tick = (now) => {
        const rawDt = Math.min(0.035, (now - this.lastTime) / 1000);
        this.lastTime = now;
        if (!this.paused || this.paintPending) {
          this.paintPending = false;
          this._update(rawDt, now);
          this._render(now);
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    _update(rawDt, now) {
      if (this.paused) return;

      if (this.hitStopTimer > 0) {
        this.hitStopTimer -= rawDt;
        return;
      }

      if (this.cryoTimer > 0) this.cryoTimer = Math.max(0, this.cryoTimer - rawDt);
      const timeScale = this.cryoTimer > 0 ? 0.52 : 1.0;
      const dt = rawDt * timeScale;
      this.elapsed += dt;

      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);
      if (this.redFlash > 0) this.redFlash = Math.max(0, this.redFlash - rawDt);
      if (this.bossHitCooldown > 0) this.bossHitCooldown = Math.max(0, this.bossHitCooldown - rawDt);

      for (let i = this.pendingSpawns.length - 1; i >= 0; i--) {
        const sp = this.pendingSpawns[i];
        sp.delay -= dt;
        if (sp.delay <= 0) {
          this.pendingSpawns.splice(i, 1);
          sp.fn();
        }
      }

      if (this.mode === 'fever') {
        this.feverSpawnAccum -= rawDt;
        if (this.feverSpawnAccum <= 0) {
          this.feverSpawnAccum = 0.24;
          const burst = Math.random() > 0.45 ? 2 : 1;
          for (let i = 0; i < burst; i++) this._spawnFeverOrb();
        }
      }

      for (const b of this.bokeh) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y < -b.r) { b.y = this.H + b.r; b.x = Math.random() * this.W; }
        if (b.x < -b.r) b.x = this.W + b.r;
        if (b.x > this.W + b.r) b.x = -b.r;
      }

      let aliveCells = 0;
      for (let i = this.entities.length - 1; i >= 0; i--) {
        const ent = this.entities[i];
        if (ent.sliced) {
          this.entities.splice(i, 1);
          continue;
        }
        ent.x += ent.vx * dt;
        ent.y += ent.vy * dt;
        const apexSlow = (ent.kind === 'cell' && Math.abs(ent.vy) < 115)
          ? (this.cryoTimer > 0 ? 0.22 : 0.36)
          : 1.0;
        ent.vy += ent.gravity * apexSlow * dt;
        ent.angle += ent.vAngle * dt;
        ent.wobblePhase += dt * 4.4;

        if (ent.kind === 'cell' || ent.kind === 'bomb') {
          const pad = ent.r + 28;
          if (ent.x < pad) { ent.x = pad; ent.vx = Math.abs(ent.vx) * 0.72; }
          if (ent.x > this.W - pad) { ent.x = this.W - pad; ent.vx = -Math.abs(ent.vx) * 0.72; }
        }

        if (ent.kind === 'cell' && ent.y < this.H + ent.r + 75) aliveCells += 1;
        if (ent.y > this.H + ent.r + 110 || ent.x < -110 || ent.x > this.W + 110) {
          this.entities.splice(i, 1);
        }
      }

      if (this.mode === 'wave' && this.pendingSpawns.length === 0 && aliveCells === 0) {
        this._addFloatText(this.W / 2, this.H * 0.35, '🔄 重新湧出！看準正解揮刀！', '#c2410c', 22);
        this.callbacks.onWaveMissed?.();
      }

      if (this.boss) {
        const b = this.boss;
        b.arrival = Math.max(0, b.arrival - rawDt);
        b.pulse += rawDt * 4.2;
        b.recoilX *= 0.84;
        b.recoilY *= 0.84;
        b.hitFlash = Math.max(0, b.hitFlash - rawDt);
        b.x = b.baseX + Math.sin(this.elapsed * 1.8) * Math.min(130, this.W * 0.16) + b.recoilX;
        b.y = b.baseY + Math.cos(this.elapsed * 2.7) * Math.min(24, this.H * 0.08) + b.recoilY;
        for (let i = b.scars.length - 1; i >= 0; i--) {
          b.scars[i].life -= rawDt;
          if (b.scars[i].life <= 0) b.scars.splice(i, 1);
        }
      }

      for (let i = this.halves.length - 1; i >= 0; i--) {
        const h = this.halves[i];
        h.x += h.vx * rawDt;
        h.y += h.vy * rawDt;
        h.vy += 460 * rawDt;
        h.rot += h.spin * rawDt;
        h.life -= rawDt;
        if (h.life <= 0) this.halves.splice(i, 1);
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * rawDt;
        p.y += p.vy * rawDt;
        p.vy += 320 * rawDt;
        p.life -= rawDt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const rg = this.rings[i];
        rg.life -= rawDt;
        const t = 1 - rg.life / rg.maxLife;
        rg.r = 10 + (rg.maxR - 10) * (1 - Math.pow(1 - t, 3));
        if (rg.life <= 0) this.rings.splice(i, 1);
      }

      for (let i = this.splats.length - 1; i >= 0; i--) {
        this.splats[i].life -= rawDt;
        if (this.splats[i].life <= 0) this.splats.splice(i, 1);
      }

      for (let i = this.slashBeams.length - 1; i >= 0; i--) {
        this.slashBeams[i].life -= rawDt;
        if (this.slashBeams[i].life <= 0) this.slashBeams.splice(i, 1);
      }

      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const ft = this.floatTexts[i];
        ft.y -= 38 * rawDt;
        ft.life -= rawDt;
        if (ft.life <= 0) this.floatTexts.splice(i, 1);
      }

      this.trail = this.trail.filter((pt) => now - pt.t < 190);
    }

    _render(now) {
      const ctx = this.ctx;
      const W = this.W;
      const H = this.H;
      ctx.save();

      if (this.shakeTimer > 0 && !this.reducedMotion) {
        const mag = this.shakePower * (this.shakeTimer / 0.3);
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      // 微觀細胞背景
      if (this.bgReady) {
        ctx.drawImage(this.bgImg, 0, 0, W, H);
        ctx.fillStyle = "rgba(0, 17, 44, .28)";
        ctx.fillRect(0, 0, W, H);
      } else {
        const grad = ctx.createRadialGradient(W / 2, H * 0.48, 20, W / 2, H / 2, W * 0.6);
        grad.addColorStop(0, '#fffdf8');
        grad.addColorStop(0.65, '#f4f7f1');
        grad.addColorStop(1, '#e5d4b7');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      // 暖陽孢子微塵
      for (const b of this.bokeh) {
        ctx.fillStyle = `hsla(${b.hue}, 85%, 78%, ${b.alpha})`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 凝滯對焦薄荷霜框
      if (this.cryoTimer > 0) {
        ctx.fillStyle = 'rgba(20, 184, 166, 0.1)';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(13, 148, 136, 0.6)';
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, W - 6, H - 6);
      }

      if (this.mode === 'fever') this._drawFountain();
      // 玻璃皿染色水漬
      for (const s of this.splats) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, (s.life / s.maxLife) * 0.22);
        ctx.fillStyle = s.color;
        for (const bl of s.blobs) {
          ctx.beginPath();
          ctx.arc(s.x + bl.dx, s.y + bl.dy, bl.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 震波環
      for (const rg of this.rings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, rg.life / rg.maxLife);
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 4 * (rg.life / rg.maxLife) + 1.2;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const ent of this.entities) {
        if (!ent.sliced) this._drawEntity(ent);
      }

      if (this.boss) this._drawBoss(this.boss);

      // 雙半橫切面細胞
      for (const h of this.halves) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, h.life / h.maxLife);
        ctx.translate(h.x, h.y);
        ctx.rotate(h.cutAngle + h.rot);
        ctx.fillStyle = h.theme.core;
        ctx.beginPath();
        if (h.dir < 0) ctx.arc(0, 0, h.r, Math.PI, 0, false);
        else ctx.arc(0, 0, h.r, 0, Math.PI, false);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = h.theme.juice;
        ctx.stroke();
        ctx.save();
        ctx.clip();
        ctx.rotate(h.orientation);
        this._sprite(h.sprite, h.r);
        ctx.restore();
        ctx.shadowColor = h.theme.juice;
        ctx.shadowBlur = 9;
        ctx.fillStyle = h.theme.juice;
        ctx.beginPath();
        ctx.ellipse(0, 0, h.r, h.r * .16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillRect(-h.r * .92, -1.5, h.r * 1.84, 3);
        ctx.restore();
      }

      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 居合 / 斬擊光束
      for (const sb of this.slashBeams) {
        ctx.save();
        const t = sb.life / sb.maxLife;
        const dx = sb.x2 - sb.x1, dy = sb.y2 - sb.y1;
        const reach = Math.hypot(dx, dy) * (.68 - .21 * t);
        ctx.translate(sb.x1 + dx / 2, sb.y1 + dy / 2);
        ctx.rotate(Math.atan2(dy, dx));
        ctx.globalAlpha = t;
        ctx.shadowColor = sb.color;
        ctx.shadowBlur = 12;
        for (const width of [14, 5]) {
          ctx.fillStyle = width === 5 ? '#fff' : sb.color;
          ctx.beginPath();
          ctx.moveTo(-reach, 0);
          ctx.quadraticCurveTo(0, -width * t, reach, 0);
          ctx.quadraticCurveTo(0, width * t, -reach, 0);
          ctx.fill();
        }
        if (!this.reducedMotion) {
          ctx.shadowBlur = 0;
          for (let i = 0; i < 14; i++) {
            ctx.rotate(2.4);
            const d = (1.15 - t) * (46 + i * 6);
            ctx.fillStyle = i % 2 ? '#fffad2' : sb.color;
            ctx.beginPath();
            ctx.moveTo(d, -2.8 * t);
            ctx.lineTo(d + t * (14 + i), 0);
            ctx.lineTo(d, 2.8 * t);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      this._drawBladeTrail(now);

      // 高對比浮動文字
      for (const ft of this.floatTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.font = `900 ${ft.size}px system-ui, "Microsoft JhengHei", sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(255, 253, 248, 0.96)';
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      if (this.redFlash > 0) {
        ctx.fillStyle = `rgba(220, 38, 38, ${Math.min(0.28, this.redFlash * 0.34)})`;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
      if (this.victory) this._drawVictory(now);
    }

    // Source rectangles in the original 1536 × 1024 atlas.
    _sprite(index, radius) {
      if (!this.atlas.naturalWidth) return false;
      const [x, y, size] = SPRITES[index];
      const k = this.atlas.naturalWidth / 1536;
      this.ctx.drawImage(this.atlas, x*k, y*k, size*k, size*k,
        -radius, -radius, radius*2, radius*2);
      return true;
    }

    _drawEntity(ent) {
      const ctx = this.ctx;

      if (ent.kind === 'bomb') {
        ctx.save();
        ctx.translate(ent.x, ent.y);
        if (this.atlas.naturalWidth) {
          const sway = this.reducedMotion ? 0 : Math.sin(ent.wobblePhase);
          ctx.rotate(.13 * sway);
          ctx.shadowColor = '#ff294f';
          ctx.shadowBlur = 10;
          this._sprite(4, ent.r * (1.32 + sway * .045));
          ctx.restore();
          return;
        }
        ctx.rotate(ent.angle);
        const pulse = 1 + Math.sin(ent.wobblePhase * 2) * 0.08;
        ctx.scale(pulse, pulse);
        ctx.shadowColor = 'rgba(28, 25, 23, 0.28)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 4;
        ctx.strokeStyle = '#e11d48';
        ctx.lineWidth = 3.2;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const ox = Math.cos(a) * ent.r * 1.3;
          const oy = Math.sin(a) * ent.r * 1.3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * ent.r * 0.72, Math.sin(a) * ent.r * 0.72);
          ctx.lineTo(ox, oy);
          ctx.stroke();
          ctx.fillStyle = '#e11d48';
          ctx.beginPath();
          ctx.arc(ox, oy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        const bg = ctx.createRadialGradient(-5, -5, 2, 0, 0, ent.r);
        bg.addColorStop(0, '#44403c');
        bg.addColorStop(1, '#1c1917');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(0, 0, ent.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.font = `900 ${Math.round(ent.r * 0.78)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚠', 0, 1);
        ctx.restore();
        return;
      }

      if (ent.kind === 'atp' || ent.kind === 'cryo') {
        const isAtp = ent.kind === 'atp';
        ctx.save();
        ctx.translate(ent.x, ent.y);
        ctx.shadowColor = isAtp ? '#ffc642' : '#5bffff';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 4;
        const g = ctx.createRadialGradient(-5, -5, 2, 0, 0, ent.r);
        if (isAtp) {
          g.addColorStop(0, '#fef9c3');
          g.addColorStop(0.68, '#facc15');
          g.addColorStop(1, '#b45309');
        } else {
          g.addColorStop(0, '#ccfbf1');
          g.addColorStop(0.68, '#14b8a6');
          g.addColorStop(1, '#0f766e');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, ent.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = isAtp ? '#451a03' : '#ffffff';
        ctx.font = '900 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isAtp ? 'ATP' : '❄️', 0, 1);
        ctx.restore();
        return;
      }

      // 發光細胞膜
      const wobble = this.reducedMotion ? 0 : Math.sin(ent.wobblePhase) * 0.055;
      ctx.save();
      ctx.translate(ent.x, ent.y);
      ctx.rotate(ent.angle);
      ctx.scale(1 - wobble, 1 + wobble);
      ctx.shadowColor = ent.theme.juice;
      ctx.shadowBlur = this.touchDisplay && ent.kind === 'feverOrb' ? 0 : 14;
      ctx.shadowOffsetY = 6;

      if (!this._sprite(ent.optIdx || 0, ent.r)) {
        ctx.fillStyle = ent.theme.core;
        ctx.beginPath();
        ctx.arc(0, 0, ent.r, 0, Math.PI * 2);
        ctx.fill();
        this._drawOrganelleIcon(ent.optIdx || 0, ent.r);
      }
      ctx.restore();

      // 差異關鍵字膠囊標籤（水平不旋轉，永遠清晰在培養皿內）
      if (ent.kind === 'cell') {
        ctx.save();
        ctx.font = '800 13px system-ui, "Microsoft JhengHei", sans-serif';
        const textW = ctx.measureText(ent.shortText).width;
        const capW = clamp(textW + 42, 84, 204);
        const capH = 28;
        const capX = clamp(ent.x - capW / 2, 8, this.W - capW - 8);
        const capY = clamp(ent.y + ent.r + 5, 8, this.H - capH - 6);
        ent.capsuleRect = { x: capX, y: capY, w: capW, h: capH };

        ctx.shadowColor = 'rgba(28, 25, 23, 0.22)';
        ctx.shadowBlur = 9;
        ctx.shadowOffsetY = 3;
        ctx.beginPath();
        ctx.roundRect(capX, capY, capW, capH, 999);
        ctx.fillStyle = 'rgba(255, 253, 248, 0.98)';
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.lineWidth = 2;
        ctx.strokeStyle = ent.theme.rim;
        ctx.stroke();

        ctx.fillStyle = ent.theme.rim;
        ctx.beginPath();
        ctx.arc(capX + 14.5, capY + capH / 2, 9.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '900 11.5px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ent.label, capX + 14.5, capY + capH / 2 + 0.5);

        ctx.fillStyle = '#1c1917';
        ctx.font = '800 13px system-ui, "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(ent.shortText, capX + 29, capY + capH / 2 + 0.5);
        ctx.restore();
      }
    }

    _drawOrganelleIcon(optIdx, r) {
      const ctx = this.ctx;
      ctx.save();
      ctx.globalAlpha = 0.72;
      if (optIdx === 0) {
        ctx.fillStyle = '#064e3b';
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.ellipse(i * r * 0.26, i * r * 0.12, r * 0.21, r * 0.11, -0.35, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (optIdx === 1) {
        ctx.fillStyle = '#1e3a8a';
        ctx.beginPath();
        ctx.arc(0, 2, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(-2, 0, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
      } else if (optIdx === 2) {
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = Math.max(2.2, r * 0.085);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-r * 0.38, -4);
        ctx.quadraticCurveTo(-r * 0.18, r * 0.25, 0, -4);
        ctx.quadraticCurveTo(r * 0.18, -r * 0.28, r * 0.36, 4);
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#4c1d95';
        ctx.lineWidth = Math.max(2.2, r * 0.085);
        ctx.lineCap = 'round';
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.arc(0, i * r * 0.2, r * 0.35 - Math.abs(i) * r * 0.1, 0.3, Math.PI - 0.3);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawFountain() {
      const ctx = this.ctx, w = this.W, h = this.H;
      ctx.save();
      const light = ctx.createLinearGradient(0,h,0,0);
      light.addColorStop(0,'#ff9925bd');
      light.addColorStop(.24,'#f321813d');
      light.addColorStop(1,'#3711584d');
      ctx.fillStyle = light;
      ctx.fillRect(0,0,w,h);
      ctx.globalCompositeOperation = 'lighter';
      const time = this.reducedMotion ? 0 : this.elapsed;
      for (let i=0; i<38; i++) {
        const u = (i*.618 + time*(.26 + i%4*.06)) % 1;
        const x = w*((i*.38197)%1) + 25*Math.sin(i+u*4);
        const y = h*(1-u);
        ctx.globalAlpha = .75*(1-u);
        ctx.fillStyle = i%2 ? '#ffbc42' : '#ff89c3';
        ctx.fillRect(x,y,2,4+16*(1-u));
        ctx.fillRect(x-3,y+2,8,1.5);
      }
      for (const orb of this.entities) {
        if (orb.kind !== 'feverOrb' || orb.sliced || orb.vy >= -40) continue;
        const length = Math.min(h*.33,-orb.vy*.27);
        const trail = ctx.createLinearGradient(0,orb.y,0,orb.y+length);
        trail.addColorStop(0,orb.theme.juice);
        trail.addColorStop(1,'transparent');
        ctx.fillStyle = trail;
        ctx.globalAlpha = .65;
        ctx.beginPath();
        ctx.moveTo(orb.x-orb.r*.72,orb.y);
        ctx.lineTo(orb.x-orb.vx*.18,orb.y+length);
        ctx.lineTo(orb.x+orb.r*.72,orb.y);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawVictory(now) {
      const v = this.victory, ctx = this.ctx;
      const t = this.reducedMotion ? .52 : clamp((now - v.start) / 720, 0, 1);
      ctx.save();
      ctx.translate(v.x, v.y);
      // Eight wedges carry the original armour away from the final cut.
      if (!this.reducedMotion && t < .65) {
        const r = v.r * 1.25;
        ctx.globalAlpha = Math.min(1, (.65 - t) * 2.5);
        for (let i = 0; i < 8; i++) {
          const a = v.angle + i * Math.PI / 4;
          const d = r * t * (3 + i % 3);
          ctx.save();
          ctx.translate(Math.cos(a+.39)*d, Math.sin(a+.39)*d + t*t*80);
          ctx.rotate((i%2 ? 1 : -1) * t);
          ctx.beginPath();
          ctx.moveTo(0,0);
          ctx.arc(0,0,r*1.5,a,a+.785);
          ctx.closePath();
          ctx.clip();
          this._sprite(5,r);
          ctx.restore();
        }
      }
      ctx.restore();
      if (t < .07) return;
      ctx.save();
      ctx.translate(this.W/2, this.H/2 + 22);
      const zoom = Math.min(1, (t-.07)*7);
      ctx.globalAlpha = Math.min(1,zoom*2);
      const scale = Math.min(1,this.W/400,this.H/190) * (1 + .16*Math.sin(zoom*Math.PI));
      ctx.scale(scale,scale);
      ctx.shadowColor = '#ffab2f';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#211030';
      ctx.strokeStyle = '#ffdd79';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-190,0);
      for(const [x,y] of [[-138,-48],[138,-48],[190,0],[138,48],[-138,48]]) ctx.lineTo(x,y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffda70';
      ctx.font = '900 32px system-ui';
      ctx.fillText('魔王核擊破！', 4, 0);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 18px system-ui';
      ctx.fillText(v.hits + ' 斬破殼　獎勵 +300', 0, 29);
      ctx.restore();
    }

    _drawBoss(b) {
      const ctx = this.ctx;
      const intro = b.arrival / .65;
      const danger = b.hp <= 2;
      const scale = this.reducedMotion ? 1 : 1 + Math.sin(b.pulse)*.035 + .1*Math.sin(intro*Math.PI);
      ctx.save();
      const aura = ctx.createRadialGradient(b.x,b.y,b.r*.55,b.x,b.y,b.r*3.2);
      aura.addColorStop(0, danger ? '#ff2643aa' : '#ba38ff99');
      aura.addColorStop(1, '#27063800');
      ctx.fillStyle = aura;
      ctx.fillRect(0,0,this.W,this.H);
      ctx.restore();
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(scale, scale);

      const hit = this.reducedMotion ? 0 : b.hitFlash / .18;
      const radius = b.r * 1.25;
      // Each remaining shield segment corresponds to one hit.
      ctx.save();
      const stepAngle = 2*Math.PI/b.maxHp;
      ctx.rotate(-Math.PI/2 + intro * .9);
      for(let i=0; i<b.maxHp; i++){
        const lit = i < b.hp;
        const breaking = !lit && i === b.hp && hit > 0;
        const orbit = b.r*(1.38 + intro*intro*1.5 + (breaking ? (1-hit)*.67 : 0));
        ctx.globalAlpha = breaking ? hit : lit ? .96 : .24;
        ctx.strokeStyle = breaking ? '#fff' : danger ? '#ff6744' : '#f9c866';
        ctx.lineWidth = lit ? 3 : 2;
        ctx.beginPath();
        ctx.arc(0,0,orbit,.05,stepAngle-.05);
        ctx.stroke();
        if (lit || breaking) {
          ctx.save();
          ctx.rotate(stepAngle/2);
          ctx.translate(orbit,0);
          ctx.beginPath();
          ctx.moveTo(-6,0); ctx.lineTo(0,-5); ctx.lineTo(8,0); ctx.lineTo(0,5);
          ctx.closePath();
          ctx.fillStyle = danger ? '#ffed98' : '#e32278';
          ctx.fill(); ctx.lineWidth = 1.6; ctx.stroke();
          ctx.restore();
        }
        ctx.rotate(stepAngle);
      }
      ctx.restore();
      ctx.shadowColor = hit > .4 ? '#ffbe38' : b.hp <= b.maxHp / 3 ? '#ff3154' : '#c044ff';
      ctx.shadowBlur = 18;
      ctx.save();
      ctx.scale(1 + hit * .09, 1 - hit * .10);
      if (!this._sprite(5, radius)) {
        ctx.fillStyle = '#931555';
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      for (const sc of b.scars) {
        ctx.save();
        ctx.rotate(sc.ang);
        ctx.globalAlpha = sc.life / 0.35;
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-b.r * 0.9, sc.offset);
        ctx.lineTo(b.r * 0.9, sc.offset);
        ctx.stroke();
        ctx.restore();
      }

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.max(15, Math.round(b.r * 0.3))}px system-ui, "Microsoft JhengHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const y = Math.min(radius + 16, (this.H - b.y - 21) / scale);
      ctx.fillStyle = '#180e30';
      ctx.fillRect(-76, y - 12, 152, 31);
      ctx.fillStyle = '#ffdf84';
      ctx.font = 'bold 15px system-ui';
      ctx.fillText(danger ? '最後 ' + b.hp + ' 斬！' : '魔王核   ' + b.hp + ' / ' + b.maxHp, 0, y);
      if (b.hitFlash > 0) {
        ctx.save();
        const side = b.x > this.W/2 ? -1 : 1;
        ctx.translate(side * Math.min(radius+62,this.W*.34), -12 - (this.reducedMotion ? 0 : (1-hit)*26));
        ctx.font = '900 24px system-ui';
        ctx.strokeStyle = '#310c3d';
        ctx.lineWidth = 5;
        ctx.strokeText('+25',0,0);
        ctx.fillText('+25',0,0);
        ctx.restore();
      }
      const step = 144 / b.maxHp;
      for (let i = 0; i < b.maxHp; i++) {
        ctx.fillStyle = i < b.hp ? '#ff4867' : '#543658';
        ctx.fillRect(-72 + step * i, y + 11, step - 2, 5);
      }
      ctx.restore();
    }

    _drawBladeTrail(now) {
      if (this.trail.length < 2) return;
      const ctx = this.ctx;
      const tier = BLADE_TIERS[this.bladeTier - 1] || BLADE_TIERS[0];
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 1; i < this.trail.length; i++) {
        const age = 1 - (now - this.trail[i].t) / 190;
        if (age <= 0) continue;
        const p0 = this.trail[i - 1];
        const p1 = this.trail[i];

        const outerColor = tier.tier >= 4
          ? `hsla(${(now * 0.45 + i * 24) % 360}, 92%, 48%, ${age * 0.92})`
          : tier.glow.replace(/[\d.]+\)$/, `${(age * 0.9).toFixed(2)})`);

        ctx.strokeStyle = outerColor;
        ctx.lineWidth = Math.max(2, age * (tier.width + this.wideBladeLv * 2));
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        ctx.strokeStyle = tier.core;
        ctx.globalAlpha = age * 0.92;
        ctx.lineWidth = Math.max(1, age * (tier.width * 0.34));
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
  }

  global.BioBladeRenderer = BioBladeRenderer;
  global.BIO_BLADE_TIERS = BLADE_TIERS;
  global.BIO_SPECIMEN_THEMES = SPECIMEN_THEMES;
})(window);

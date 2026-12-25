/**
 * 荷葉跳跳樂：厚唇蛙過河大冒險 — 60fps HiDPI 2.5D 動態溪流與 3D 軟膠厚唇蛙渲染引擎 (renderer.js)
 * 角色美術核心定錨使用者提供之參考圖風格：
 *  - 3D 霧面軟膠公仔質感 × 暖陽逆光金邊 × 反差萌厚唇/厭世顏藝蛙族
 *  - 5 段連擊進化：呆萌青蘋蛙 ➔ 傲嬌斜眼橘蛙 ➔ 闇影厚唇酷蛙 ➔ 霸氣厚唇蛙哥 ➔ 黃金冠厚唇蛙王
 *  - 落水救援顏藝：右眼頂著紫粉紅大腫眼包 ＋ 委屈撇嘴（下一題跳對立刻消腫！）
 */
(function (global) {
  'use strict';

  const DEFAULT_W = 960;
  const DEFAULT_H = 330;
  const LABELS = ['A', 'B', 'C', 'D'];

  const OPT_COLORS = [
    { rim: '#16a34a', badge: '#15803d', light: '#dcfce7', text: '#14532d' },
    { rim: '#0284c7', badge: '#0369a1', light: '#e0f2fe', text: '#0c4a6e' },
    { rim: '#d97706', badge: '#b45309', light: '#fef3c7', text: '#78350f' },
    { rim: '#7c3aed', badge: '#6d28d9', light: '#ede9fe', text: '#4c1d95' }
  ];

  const BIOMES = [
    {
      id: 'morning',
      name: '暖陽荷花池',
      icon: '☀️',
      skyTop: '#d9f99d',
      skyBot: '#fef3c7',
      bankDark: '#2e6f3e',
      bankLight: '#58a44b',
      waterTop: '#249c85',
      waterMid: '#157d6e',
      waterDeep: '#0d564f',
      ripple: 'rgba(255, 252, 224, 0.42)',
      caustic: 'rgba(217, 255, 224, 0.16)',
      tintAlpha: 0.08,
      tintColor: '#fef9c3',
      ambient: 'petal'
    },
    {
      id: 'rapids',
      name: '翡翠急流溪谷',
      icon: '🌿',
      skyTop: '#bae6fd',
      skyBot: '#dcfce7',
      bankDark: '#1f6452',
      bankLight: '#3fa47e',
      waterTop: '#0ea5a4',
      waterMid: '#0b7b8a',
      waterDeep: '#0b4f6c',
      ripple: 'rgba(224, 252, 255, 0.48)',
      caustic: 'rgba(165, 243, 252, 0.18)',
      tintAlpha: 0.14,
      tintColor: '#0284c7',
      ambient: 'foam'
    },
    {
      id: 'sunset',
      name: '琥珀夕照蘆葦',
      icon: '🌅',
      skyTop: '#fde68a',
      skyBot: '#fdba74',
      bankDark: '#5b5629',
      bankLight: '#9c7d36',
      waterTop: '#c4833e',
      waterMid: '#3d7b68',
      waterDeep: '#1d4d4b',
      ripple: 'rgba(255, 237, 178, 0.52)',
      caustic: 'rgba(254, 215, 170, 0.2)',
      tintAlpha: 0.24,
      tintColor: '#f59e0b',
      ambient: 'reed'
    },
    {
      id: 'firefly',
      name: '螢光仲夏蓮潭',
      icon: '🌙',
      skyTop: '#312e81',
      skyBot: '#0f766e',
      bankDark: '#134e4a',
      bankLight: '#1d6f62',
      waterTop: '#0f6a7a',
      waterMid: '#0c4a6e',
      waterDeep: '#0c2d48',
      ripple: 'rgba(167, 243, 208, 0.42)',
      caustic: 'rgba(125, 211, 252, 0.16)',
      tintAlpha: 0.34,
      tintColor: '#1e3a5f',
      ambient: 'firefly'
    }
  ];

  // 5 段進化厚唇蛙族外觀配置（對齊參考圖 S__538361859_0 / S__538361860_0）
  const FROG_TIERS = {
    1: { name: '呆萌青蘋蛙', icon: '🍏', bodyLight: '#cbf09b', bodyMid: '#7fc25e', bodyDark: '#417335', belly: '#f9f8e6', lipTop: '#e39ca0', lipBot: '#d68186', style: 'innocent' },
    2: { name: '傲嬌斜眼橘蛙', icon: '🧡', bodyLight: '#fdba74', bodyMid: '#eb8038', bodyDark: '#9a3e17', belly: '#fff5e0', lipTop: '#f3987d', lipBot: '#de785c', style: 'sassy' },
    3: { name: '闇影厚唇酷蛙', icon: '🖤', bodyLight: '#687a6b', bodyMid: '#3f5043', bodyDark: '#1f2b22', belly: '#ebe9d8', lipTop: '#f4728c', lipBot: '#db3c66', style: 'darkpout' },
    4: { name: '霸氣厚唇蛙哥', icon: '💚', bodyLight: '#a9e28a', bodyMid: '#519752', bodyDark: '#26532c', belly: '#f8f8e4', lipTop: '#fb889c', lipBot: '#e1496c', style: 'hero' },
    5: { name: '黃金冠厚唇蛙王', icon: '👑', bodyLight: '#b9ec8c', bodyMid: '#4e9b4f', bodyDark: '#214d28', belly: '#fffce4', lipTop: '#ff96a8', lipBot: '#e4446b', style: 'king' }
  };

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  class LilypadRenderer {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks || {};
      this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      this.W = DEFAULT_W;
      this.H = DEFAULT_H;

      // 嘗試載入暖陽逆光背景插畫（載入成功即疊合於遠景，未完成或失敗時有無縫程序化背景）
      this.bgImg = new Image();
      this.bgReady = false;
      this.bgImg.onload = () => { this.bgReady = true; };
      this.bgImg.onerror = () => { this.bgReady = false; };
      this.bgImg.src = 'art/pond-stage-bg.webp?v=hop1';

      this.rafId = null;
      this.lastTime = 0;
      this.elapsed = 0;
      this.paused = true;
      this.mode = 'idle'; // idle | play | fever
      this.biomeIdx = 0;
      this.scrollOffset = 0;
      this.scrollVel = 0;
      this.slowActive = false;
      this.slowTimer = 0;

      // 鏡頭震動
      this.shakeTimer = 0;
      this.shakePower = 0;

      // 青蛙狀態
      this.frog = {
        x: 0.5,
        y: 0.82,
        startX: 0.5,
        startY: 0.82,
        targetX: 0.5,
        targetY: 0.82,
        jumpProgress: 0,
        jumping: false,
        jumpOutcome: null, // 'correct' | 'wrong'
        jumpIdx: -1,
        tier: 1,
        bruised: false,
        shield: false,
        aimIdx: -1,
        expression: 'idle', // idle | happy | bruised | lick
        expressionTimer: 0,
        blinkTimer: 2.2,
        blinkDur: 0,
        scaleX: 1,
        scaleY: 1,
        tongue: null, // { tx, ty, t, dur }
        evoFlash: 0
      };

      // 四片荷葉（對應 A/B/C/D）
      this.pads = [];
      this.initPads(['選項 A', '選項 B', '選項 C', '選項 D'], -1);

      // 動態粒子 / 漣漪 / 錦鯉 / 蜻蜓 / 飄浮文字
      this.ripples = [];
      this.particles = [];
      this.floats = [];
      this.bugs = [];
      this.koi = [
        { x: 0.16, y: 0.58, vx: 0.018, phase: 0.4, color: 'rgba(255, 168, 92, 0.32)', len: 42 },
        { x: 0.78, y: 0.68, vx: -0.015, phase: 2.1, color: 'rgba(255, 224, 150, 0.28)', len: 36 },
        { x: 0.45, y: 0.44, vx: 0.012, phase: 4.3, color: 'rgba(251, 146, 60, 0.22)', len: 30 }
      ];
      this.ambients = Array.from({ length: 18 }, () => ({
        x: Math.random(),
        y: Math.random(),
        s: 2 + Math.random() * 4,
        vx: -0.025 + Math.random() * 0.05,
        vy: 0.008 + Math.random() * 0.022,
        phase: Math.random() * Math.PI * 2
      }));

      this.bugSpawnTimer = 2.6;
      this.hoveredBugId = null;

      this.setupResize();
      this.bindPointer();
      this.startLoop();
    }

    setupResize() {
      const doResize = () => {
        const parent = this.canvas.parentElement;
        if (!parent) return;
        const rect = parent.getBoundingClientRect();
        const w = Math.max(320, Math.round(rect.width));
        const h = Math.max(170, Math.round(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.W = w;
        this.H = h;
        this.canvas.width = Math.round(w * dpr);
        this.canvas.height = Math.round(h * dpr);
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      doResize();
      if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
        this.ro = new ResizeObserver(doResize);
        this.ro.observe(this.canvas.parentElement);
      }
      window.addEventListener('resize', doResize);
      this.doResize = doResize;
    }

    bindPointer() {
      const getPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        return {
          x: (e.clientX - rect.left) * (this.W / Math.max(1, rect.width)),
          y: (e.clientY - rect.top) * (this.H / Math.max(1, rect.height))
        };
      };

      this.canvas.addEventListener('pointermove', (e) => {
        if (this.paused) return;
        const p = getPos(e);
        if (this.mode === 'fever') {
          this.checkBugHit(p.x, p.y, 44);
          return;
        }
        const padIdx = this.hitTestPad(p.x, p.y);
        if (padIdx >= 0 && !this.frog.jumping) {
          this.frog.aimIdx = padIdx;
          if (typeof this.callbacks.onHoverPad === 'function') this.callbacks.onHoverPad(padIdx);
        }
      });

      this.canvas.addEventListener('pointerleave', () => {
        if (this.mode === 'play') {
          this.frog.aimIdx = -1;
          if (typeof this.callbacks.onHoverPad === 'function') this.callbacks.onHoverPad(-1);
        }
      });

      this.canvas.addEventListener('pointerdown', (e) => {
        if (typeof this.callbacks.onFirstGesture === 'function') this.callbacks.onFirstGesture();
        if (this.paused) return;
        const p = getPos(e);

        // 先判定是否點中飛舞的蜻蜓或螢火蟲
        if (this.checkBugHit(p.x, p.y, this.mode === 'fever' ? 54 : 44)) {
          return;
        }

        if (this.mode === 'play' && !this.frog.jumping) {
          const padIdx = this.hitTestPad(p.x, p.y);
          if (padIdx >= 0 && typeof this.callbacks.onPadClick === 'function') {
            this.callbacks.onPadClick(padIdx);
          }
        }
      });
    }

    initPads(labels, correctIdx) {
      // 扇形透視四片荷葉，確保桌面與窄屏都不重疊
      const nx = [0.16, 0.385, 0.615, 0.84];
      const ny = [0.47, 0.39, 0.39, 0.47];
      this.pads = labels.slice(0, 4).map((text, i) => ({
        idx: i,
        label: LABELS[i],
        text: String(text || ''),
        isCorrect: i === correctIdx,
        nx: nx[i],
        ny: ny[i],
        bobPhase: i * 1.45,
        sink: 0,
        alpha: 1,
        scale: 0.2,
        targetScale: 1,
        state: 'normal', // normal | correct | wrong | cracked
        rot: (i - 1.5) * 0.14
      }));
      this.frog.aimIdx = -1;
    }

    getPadRect(pad) {
      const compact = this.W < 640;
      const rx = clamp(this.W * (compact ? 0.115 : 0.102), 54, 108);
      const ry = clamp(this.H * (compact ? 0.145 : 0.165), 26, 48);
      const bob = Math.sin(this.elapsed * 2.1 + pad.bobPhase) * 3.5;
      const x = pad.nx * this.W;
      const y = pad.ny * this.H + bob + pad.sink * 22;
      return { x, y, rx: rx * pad.scale, ry: ry * pad.scale };
    }

    hitTestPad(px, py) {
      for (let i = 0; i < this.pads.length; i++) {
        const pad = this.pads[i];
        if (pad.alpha < 0.3) continue;
        const r = this.getPadRect(pad);
        const dx = (px - r.x) / (r.rx * 1.15);
        const dy = (py - (r.y - 4)) / (r.ry * 1.45);
        if (dx * dx + dy * dy <= 1) return i;
      }
      return -1;
    }

    setPaused(flag) {
      this.paused = !!flag;
    }

    setMode(mode) {
      this.mode = mode;
      if (mode === 'fever') {
        this.frog.aimIdx = -1;
        this.frog.jumping = false;
        this.frog.x = 0.5;
        this.frog.y = 0.80;
        // 立刻放出一波金色蜻蜓與螢火蟲
        this.bugs = [];
        for (let i = 0; i < 6; i++) {
          this.spawnBug(true, i * 0.14 + 0.1);
        }
      } else if (mode === 'play') {
        this.bugs = this.bugs.filter((b) => !b.isFever);
      }
    }

    setBiome(idx) {
      this.biomeIdx = ((idx % BIOMES.length) + BIOMES.length) % BIOMES.length;
    }

    setFrogState({ tier, bruised, shield, evoFlash }) {
      if (typeof tier === 'number') {
        if (tier > this.frog.tier) this.frog.evoFlash = 1.1;
        this.frog.tier = clamp(tier, 1, 5);
      }
      if (typeof bruised === 'boolean') {
        this.frog.bruised = bruised;
        if (bruised) this.frog.expression = 'bruised';
        else if (this.frog.expression === 'bruised') this.frog.expression = 'idle';
      }
      if (typeof shield === 'boolean') this.frog.shield = shield;
      if (evoFlash) this.frog.evoFlash = 1.1;
    }

    setAim(idx) {
      if (!this.frog.jumping) {
        this.frog.aimIdx = typeof idx === 'number' ? idx : -1;
      }
    }

    activateFocusSlow(sec) {
      this.slowActive = true;
      this.slowTimer = sec;
      this.addFloat(this.W * 0.5, this.H * 0.24, '⏳ 兩棲凝神慢動作！', '#0369a1', '#e0f2fe');
    }

    isFocusSlow() {
      return this.slowActive && this.slowTimer > 0;
    }

    resetForQuestion(labels, correctIdx, biomeIdx) {
      if (typeof biomeIdx === 'number') this.setBiome(biomeIdx);
      this.mode = 'play';
      this.frog.jumping = false;
      this.frog.x = 0.5;
      this.frog.y = 0.82;
      this.frog.scaleX = 1;
      this.frog.scaleY = 1;
      this.initPads(labels, correctIdx);
      this.scrollVel = 220;
      this.addRipple(this.W * 0.5, this.H * 0.82, 46, 'rgba(255,255,255,0.5)');
    }

    triggerJump(padIdx, isCorrect, meta) {
      if (this.frog.jumping || padIdx < 0 || padIdx >= this.pads.length) return;
      const pad = this.pads[padIdx];
      this.frog.jumping = true;
      this.frog.jumpProgress = 0;
      this.frog.jumpOutcome = isCorrect ? 'correct' : 'wrong';
      this.frog.jumpIdx = padIdx;
      this.frog.jumpMeta = meta || {};
      this.frog.startX = this.frog.x;
      this.frog.startY = this.frog.y;
      this.frog.targetX = pad.nx;
      this.frog.targetY = pad.ny - 0.02;
      this.frog.aimIdx = padIdx;
      this.addRipple(this.frog.startX * this.W, this.frog.startY * this.H, 32, 'rgba(255,255,255,0.6)');
      if (typeof this.callbacks.onJumpStart === 'function') this.callbacks.onJumpStart();
    }

    autoSnapBug() {
      if (!this.bugs.length) return false;
      const bug = this.bugs[0];
      this.checkBugHit(bug.x * this.W, bug.y * this.H, 999);
      return true;
    }

    spawnBug(isFever = false, presetX = null) {
      const fromLeft = Math.random() > 0.5;
      const x = presetX !== null ? presetX : (fromLeft ? -0.04 : 1.04);
      const y = 0.20 + Math.random() * 0.34;
      const spd = isFever ? (0.09 + Math.random() * 0.08) : (0.11 + Math.random() * 0.06);
      this.bugs.push({
        id: Math.random().toString(36).slice(2),
        x,
        y,
        vx: (fromLeft ? 1 : -1) * spd,
        baseY: y,
        phase: Math.random() * Math.PI * 2,
        isFever,
        isFirefly: isFever && Math.random() > 0.38,
        r: isFever ? 21 : 22
      });
    }

    checkBugHit(px, py, radius) {
      for (let i = this.bugs.length - 1; i >= 0; i--) {
        const b = this.bugs[i];
        const bx = b.x * this.W;
        const by = b.y * this.H;
        if (Math.hypot(px - bx, py - by) <= radius) {
          this.bugs.splice(i, 1);
          const fx = this.frog.x * this.W;
          const fy = this.frog.y * this.H - 18;
          this.frog.tongue = { tx: bx, ty: by, t: 0, dur: 0.24 };
          this.frog.expression = 'lick';
          this.frog.expressionTimer = 0.6;
          this.spawnBurst(bx, by, b.isFirefly ? '#fde047' : '#f59e0b', 14);
          this.addRipple(bx, by, 28, 'rgba(254, 240, 138, 0.72)');
          if (typeof this.callbacks.onBugCaught === 'function') {
            this.callbacks.onBugCaught({ isFever: b.isFever, isFirefly: b.isFirefly, x: bx, y: by });
          }
          this.addFloat(bx, by - 14, b.isFever ? '😋 +35 狂熱捕食' : '✨ +40 金蜻蜓', '#78350f', '#fef08a');
          return true;
        }
      }
      return false;
    }

    addRipple(x, y, maxR, color) {
      this.ripples.push({ x, y, r: 6, maxR: maxR || 64, life: 0.75, maxLife: 0.75, color: color || 'rgba(255,255,255,0.55)' });
    }

    spawnBurst(x, y, color, count = 16) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.35;
        const spd = 65 + Math.random() * 145;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 70,
          r: 2.8 + Math.random() * 4.2,
          color,
          life: 0.52 + Math.random() * 0.34,
          maxLife: 0.86,
          gravity: 340
        });
      }
    }

    addFloat(x, y, text, color, bg) {
      this.floats.push({ x, y, text, color: color || '#14532d', bg: bg || '#ffffff', life: 1.15, maxLife: 1.15 });
    }

    shake(power = 7, dur = 0.28) {
      if (this.reducedMotion) return;
      this.shakePower = power;
      this.shakeTimer = dur;
    }

    startLoop() {
      if (this.rafId) return;
      this.lastTime = performance.now();
      const tick = (now) => {
        const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
        this.lastTime = now;
        if (!this.paused) {
          this.update(rawDt);
        }
        this.draw();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    update(rawDt) {
      const slowFactor = this.slowActive ? 0.58 : 1;
      const dt = rawDt * slowFactor;
      this.elapsed += dt;

      if (this.slowActive) {
        this.slowTimer -= rawDt;
        if (this.slowTimer <= 0) {
          this.slowActive = false;
          this.slowTimer = 0;
        }
      }

      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);
      if (this.frog.evoFlash > 0) this.frog.evoFlash = Math.max(0, this.frog.evoFlash - rawDt);

      // 河道前進感
      this.scrollOffset += (32 + this.scrollVel) * dt;
      this.scrollVel = lerp(this.scrollVel, 0, Math.min(1, dt * 4.5));

      // 荷葉進場回彈
      for (const pad of this.pads) {
        pad.scale = lerp(pad.scale, pad.targetScale, Math.min(1, rawDt * 8.5));
        if (pad.state === 'cracked') {
          pad.sink = lerp(pad.sink, 1.5, Math.min(1, rawDt * 5));
          pad.alpha = Math.max(0, pad.alpha - rawDt * 1.6);
        } else if (pad.state === 'correct') {
          pad.sink = lerp(pad.sink, 0.2, Math.min(1, rawDt * 7));
        } else {
          pad.sink = lerp(pad.sink, 0, Math.min(1, rawDt * 7));
        }
      }

      // 眨眼與表情計時
      this.frog.blinkTimer -= rawDt;
      if (this.frog.blinkTimer <= 0) {
        this.frog.blinkDur = 0.14;
        this.frog.blinkTimer = 2.6 + Math.random() * 2.2;
      }
      if (this.frog.blinkDur > 0) this.frog.blinkDur = Math.max(0, this.frog.blinkDur - rawDt);
      if (this.frog.expressionTimer > 0) {
        this.frog.expressionTimer -= rawDt;
        if (this.frog.expressionTimer <= 0) {
          this.frog.expression = this.frog.bruised ? 'bruised' : 'idle';
        }
      }

      // 吐舌動畫
      if (this.frog.tongue) {
        this.frog.tongue.t += rawDt;
        if (this.frog.tongue.t >= this.frog.tongue.dur) this.frog.tongue = null;
      }

      // 跳躍拋物線動畫
      if (this.frog.jumping) {
        const dur = 0.36;
        this.frog.jumpProgress = Math.min(1, this.frog.jumpProgress + rawDt / dur);
        const t = this.frog.jumpProgress;
        this.frog.x = lerp(this.frog.startX, this.frog.targetX, t);
        this.frog.y = lerp(this.frog.startY, this.frog.targetY, easeOutCubic(t));

        // 騰空拉伸 ➔ 著陸壓扁
        if (t < 0.5) {
          this.frog.scaleX = lerp(1.14, 0.86, t * 2);
          this.frog.scaleY = lerp(0.84, 1.22, t * 2);
        } else {
          this.frog.scaleX = lerp(0.86, 1.18, (t - 0.5) * 2);
          this.frog.scaleY = lerp(1.22, 0.82, (t - 0.5) * 2);
        }

        if (t >= 1) {
          this.frog.jumping = false;
          this.frog.scaleX = 1.22;
          this.frog.scaleY = 0.78;
          const landX = this.frog.targetX * this.W;
          const landY = this.frog.targetY * this.H;
          const pad = this.pads[this.frog.jumpIdx];

          if (this.frog.jumpOutcome === 'correct') {
            if (pad) {
              pad.state = 'correct';
              pad.sink = 0.85;
            }
            this.frog.bruised = false;
            this.frog.expression = 'happy';
            this.frog.expressionTimer = 0.9;
            this.addRipple(landX, landY + 12, 82, 'rgba(254, 249, 195, 0.82)');
            this.addRipple(landX, landY + 12, 54, 'rgba(134, 239, 172, 0.85)');
            this.spawnBurst(landX, landY, '#bbf7d0', 18);
            this.spawnBurst(landX, landY - 8, '#fde047', 10);
            if (this.frog.jumpMeta && this.frog.jumpMeta.isQuick) {
              this.addFloat(landX, landY - 46, '⚡ 疾風閃跳 +50！', '#92400e', '#fef08a');
            } else {
              this.addFloat(landX, landY - 46, '✨ 精準著葉！', '#14532d', '#dcfce7');
            }
            if (typeof this.callbacks.onJumpLand === 'function') {
              this.callbacks.onJumpLand(this.frog.jumpIdx, true);
            }
          } else {
            if (pad) {
              pad.state = 'cracked';
              pad.sink = 1.1;
            }
            this.shake(9, 0.34);
            this.addRipple(landX, landY + 10, 96, 'rgba(255, 255, 255, 0.9)');
            this.addRipple(landX, landY + 10, 62, 'rgba(186, 230, 253, 0.85)');
            this.spawnBurst(landX, landY, '#e0f2fe', 26);
            this.spawnBurst(landX, landY, '#7dd3fc', 14);
            if (!this.frog.jumpMeta?.shielded) {
              this.frog.bruised = true;
              this.frog.expression = 'bruised';
              this.addFloat(landX, landY - 46, '💦 噗通！紫眼大腫包', '#6b21a8', '#f3e8ff');
            } else {
              this.addFloat(landX, landY - 46, '🛡️ 浮力泡擋下落水！', '#0369a1', '#e0f2fe');
            }
            if (typeof this.callbacks.onJumpLand === 'function') {
              this.callbacks.onJumpLand(this.frog.jumpIdx, false);
            }
          }
        }
      } else {
        this.frog.scaleX = lerp(this.frog.scaleX, 1, Math.min(1, rawDt * 9));
        this.frog.scaleY = lerp(this.frog.scaleY, 1, Math.min(1, rawDt * 9));
      }

      // 錦鯉
      for (const k of this.koi) {
        k.x += k.vx * dt;
        if (k.vx > 0 && k.x > 1.15) k.x = -0.15;
        if (k.vx < 0 && k.x < -0.15) k.x = 1.15;
      }

      // 蜻蜓與狂熱螢火蟲生成
      if (this.mode === 'fever') {
        this.bugSpawnTimer -= rawDt;
        if (this.bugSpawnTimer <= 0 && this.bugs.length < 9) {
          this.spawnBug(true);
          this.bugSpawnTimer = 0.42;
        }
      } else if (this.mode === 'play') {
        this.bugSpawnTimer -= rawDt;
        if (this.bugSpawnTimer <= 0 && this.bugs.length < 1) {
          this.spawnBug(false);
          this.bugSpawnTimer = 5.2 + Math.random() * 3.5;
        }
      }

      for (let i = this.bugs.length - 1; i >= 0; i--) {
        const b = this.bugs[i];
        b.x += b.vx * dt;
        b.y = b.baseY + Math.sin(this.elapsed * 5 + b.phase) * 0.032;
        if (b.isFever) {
          if (b.x > 1.08) b.vx = -Math.abs(b.vx);
          if (b.x < -0.08) b.vx = Math.abs(b.vx);
        } else if (b.x > 1.15 || b.x < -0.15) {
          this.bugs.splice(i, 1);
        }
      }

      // 環境粒子
      for (const a of this.ambients) {
        a.x += (a.vx + Math.sin(this.elapsed + a.phase) * 0.012) * dt;
        a.y += a.vy * dt;
        if (a.y > 1.06) { a.y = -0.05; a.x = Math.random(); }
        if (a.x > 1.08) a.x = -0.06;
        if (a.x < -0.08) a.x = 1.06;
      }

      // 漣漪
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.life -= rawDt;
        if (r.life <= 0) { this.ripples.splice(i, 1); continue; }
        const p = 1 - r.life / r.maxLife;
        r.r = lerp(8, r.maxR, easeOutCubic(p));
      }

      // 粒子
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= rawDt;
        if (p.life <= 0) { this.particles.splice(i, 1); continue; }
        p.vy += p.gravity * rawDt;
        p.x += p.vx * rawDt;
        p.y += p.vy * rawDt;
      }

      // 浮動文字
      for (let i = this.floats.length - 1; i >= 0; i--) {
        const f = this.floats[i];
        f.life -= rawDt;
        if (f.life <= 0) { this.floats.splice(i, 1); continue; }
        f.y -= 36 * rawDt;
      }
    }

    draw() {
      const ctx = this.ctx;
      const W = this.W;
      const H = this.H;
      const biome = BIOMES[this.biomeIdx] || BIOMES[0];

      ctx.save();
      if (this.shakeTimer > 0) {
        const mag = this.shakePower * (this.shakeTimer / 0.3);
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      // 1. 背景層（遠景插畫或程序化暖陽生態溪流）
      const horizonY = H * 0.25;
      if (this.bgReady && this.bgImg.naturalWidth > 0) {
        const imgAspect = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
        const viewAspect = W / H;
        let dw = W, dh = H, dx = 0, dy = 0;
        if (viewAspect > imgAspect) {
          dh = W / imgAspect;
          dy = (H - dh) * 0.42;
        } else {
          dw = H * imgAspect;
          dx = (W - dw) * 0.5;
        }
        ctx.drawImage(this.bgImg, dx, dy, dw, dh);
        ctx.fillStyle = biome.tintColor;
        ctx.globalAlpha = biome.tintAlpha;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      } else {
        // 程序化暖陽逆光生態池遠景
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        skyGrad.addColorStop(0, biome.skyTop);
        skyGrad.addColorStop(1, biome.skyBot);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, W, horizonY + 8);

        // 暖陽散射光暈
        const sunGrad = ctx.createRadialGradient(W * 0.78, horizonY * 0.35, 8, W * 0.78, horizonY * 0.35, W * 0.42);
        sunGrad.addColorStop(0, biome.id === 'firefly' ? 'rgba(224,242,254,0.45)' : 'rgba(255,250,205,0.85)');
        sunGrad.addColorStop(0.45, biome.id === 'firefly' ? 'rgba(56,189,248,0.12)' : 'rgba(253,224,71,0.28)');
        sunGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, 0, W, H * 0.65);

        // 柔焦草岸與蘆葦剪影
        ctx.fillStyle = biome.bankDark;
        ctx.beginPath();
        ctx.moveTo(0, horizonY + 8);
        for (let x = 0; x <= W; x += 60) {
          ctx.quadraticCurveTo(x + 30, horizonY - 18 - Math.sin(x * 0.015) * 14, x + 60, horizonY + 2);
        }
        ctx.lineTo(W, horizonY + 18);
        ctx.lineTo(0, horizonY + 18);
        ctx.closePath();
        ctx.fill();

        // 水面漸層
        const waterGrad = ctx.createLinearGradient(0, horizonY, 0, H);
        waterGrad.addColorStop(0, biome.waterTop);
        waterGrad.addColorStop(0.55, biome.waterMid);
        waterGrad.addColorStop(1, biome.waterDeep);
        ctx.fillStyle = waterGrad;
        ctx.fillRect(0, horizonY, W, H - horizonY);

        // 遠景粉紅睡蓮點綴
        this.drawDistantLotus(ctx, W * 0.09, horizonY + 10, 0.85);
        this.drawDistantLotus(ctx, W * 0.91, horizonY + 12, 0.9);
      }

      // 2. 動態陽光焦散與水波條紋
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, horizonY - 2, W, H - horizonY + 4);
      ctx.clip();

      for (let i = 0; i < 12; i++) {
        const yRatio = ((i / 12) + (this.scrollOffset * 0.0005)) % 1;
        const wy = horizonY + 6 + yRatio * (H - horizonY);
        const waveW = 50 + yRatio * 140;
        const wx = ((i * 173 + Math.sin(this.elapsed * 0.9 + i) * 38) % (W + 140)) - 70;
        ctx.fillStyle = biome.caustic;
        ctx.beginPath();
        ctx.ellipse(wx, wy, waveW, 2.5 + yRatio * 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 動態水底錦鯉剪影
      for (const k of this.koi) {
        const kx = k.x * W;
        const ky = k.y * H;
        const dir = k.vx >= 0 ? 1 : -1;
        const wag = Math.sin(this.elapsed * 4.2 + k.phase) * 5;
        ctx.save();
        ctx.translate(kx, ky);
        ctx.scale(dir, 1);
        ctx.fillStyle = k.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, k.len * 0.5, k.len * 0.19, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-k.len * 0.45, 0);
        ctx.lineTo(-k.len * 0.8, -8 + wag);
        ctx.lineTo(-k.len * 0.8, 8 + wag);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // 3. 水面漣漪
      for (const r of this.ripples) {
        const alpha = (r.life / r.maxLife) * 0.72;
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.r, r.r * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 4. 凝神慢動作微光濾鏡
      if (this.slowActive) {
        ctx.fillStyle = 'rgba(14, 165, 233, 0.14)';
        ctx.fillRect(0, 0, W, H);
      }

      // 5. 四片立體透視荷葉（A/B/C/D）
      if (this.mode !== 'fever') {
        for (let i = 0; i < this.pads.length; i++) {
          this.drawLilypad(ctx, this.pads[i], i === this.frog.aimIdx);
        }
      }

      // 6. 起跳前青蛙拋物線預瞄弧
      if (this.mode === 'play' && !this.frog.jumping && this.frog.aimIdx >= 0 && this.pads[this.frog.aimIdx]) {
        const target = this.getPadRect(this.pads[this.frog.aimIdx]);
        const sx = this.frog.x * W;
        const sy = this.frog.y * H - 14;
        const cx = (sx + target.x) * 0.5;
        const cy = Math.min(sy, target.y) - 68;
        ctx.save();
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = -this.elapsed * 42;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cx, cy, target.x, target.y - 6);
        ctx.stroke();
        ctx.restore();
      }

      // 7. 前景青苔起跳荷葉底座
      const baseX = W * 0.5;
      const baseY = H * 0.855;
      this.drawStartLilypad(ctx, baseX, baseY);

      // 8. 吐舌光束（在青蛙與目標之間）
      if (this.frog.tongue) {
        const tg = this.frog.tongue;
        const p = tg.t / tg.dur;
        const reach = p < 0.45 ? p / 0.45 : 1 - (p - 0.45) / 0.55;
        const sx = this.frog.x * W;
        const sy = this.frog.y * H - 22;
        const ex = lerp(sx, tg.tx, reach);
        const ey = lerp(sy, tg.ty, reach);
        ctx.save();
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.fillStyle = '#fda4af';
        ctx.beginPath();
        ctx.arc(ex, ey, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 9. 主角：3D 軟膠厚唇蛙
      let fx = this.frog.x * W;
      let fy = this.frog.y * H;
      let jumpLift = 0;
      if (this.frog.jumping) {
        const t = this.frog.jumpProgress;
        jumpLift = Math.sin(t * Math.PI) * clamp(H * 0.34, 62, 118);
      }
      // 地面陰影
      ctx.save();
      ctx.fillStyle = 'rgba(10, 40, 26, 0.36)';
      const shadowScale = clamp(1 - jumpLift / 160, 0.45, 1);
      ctx.beginPath();
      ctx.ellipse(fx, fy + 8, 30 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 進化光環
      if (this.frog.evoFlash > 0) {
        ctx.save();
        ctx.strokeStyle = `rgba(253, 224, 71, ${this.frog.evoFlash * 0.85})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(fx, fy - 24 - jumpLift, 38 + (1.1 - this.frog.evoFlash) * 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      this.drawThickLipFrog(ctx, fx, fy - jumpLift, clamp(H / 245, 0.92, 1.24));

      // 10. 黃金蜻蜓與螢火蟲
      for (const b of this.bugs) {
        this.drawBug(ctx, b);
      }

      // 11. 環境飄落花瓣 / 蘆葦 / 螢火蟲
      this.drawAmbients(ctx, biome);

      // 12. 爆裂水珠與粒子
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 13. 浮動回饋字
      for (const f of this.floats) {
        const a = clamp(f.life / f.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a > 0.25 ? 1 : a * 4;
        ctx.font = '900 14px "Noto Sans TC", sans-serif';
        const tw = ctx.measureText(f.text).width;
        const bw = tw + 20;
        const bh = 26;
        roundRect(ctx, f.x - bw / 2, f.y - bh / 2, bw, bh, 13);
        ctx.fillStyle = f.bg;
        ctx.fill();
        ctx.strokeStyle = f.color;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = f.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(f.text, f.x, f.y + 0.5);
        ctx.restore();
      }

      ctx.restore();
    }

    drawDistantLotus(ctx, x, y, s) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.fillStyle = '#2d824b';
      ctx.beginPath();
      ctx.ellipse(0, 8, 30, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = i === 0 ? '#fbcfe8' : '#f472b6';
        ctx.beginPath();
        ctx.ellipse(i * 6, -1 + Math.abs(i) * 2, 7, 11, i * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawStartLilypad(ctx, x, y) {
      const rx = clamp(this.W * 0.11, 66, 110);
      const ry = clamp(this.H * 0.085, 22, 34);
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(7, 36, 26, 0.36)';
      ctx.beginPath();
      ctx.ellipse(0, 6, rx * 1.03, ry * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();

      const g = ctx.createRadialGradient(-rx * 0.25, -ry * 0.3, 4, 0, 0, rx);
      g.addColorStop(0, '#86efac');
      g.addColorStop(0.55, '#22c55e');
      g.addColorStop(1, '#14532d');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0.25, Math.PI * 2 - 0.15);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    drawLilypad(ctx, pad, aimed) {
      const r = this.getPadRect(pad);
      if (r.rx < 4 || pad.alpha <= 0.02) return;
      const oc = OPT_COLORS[pad.idx] || OPT_COLORS[0];

      ctx.save();
      ctx.globalAlpha = pad.alpha;
      ctx.translate(r.x, r.y);

      // 瞄準光暈
      if (aimed && pad.state === 'normal') {
        ctx.save();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.ellipse(0, 0, r.rx + 6, r.ry + 4, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 水影
      ctx.fillStyle = 'rgba(6, 36, 26, 0.36)';
      ctx.beginPath();
      ctx.ellipse(0, 8, r.rx * 0.98, r.ry * 0.96, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3D 立體荷葉主體
      ctx.save();
      ctx.rotate(pad.rot);
      const grad = ctx.createRadialGradient(-r.rx * 0.25, -r.ry * 0.35, 3, 0, 0, r.rx);
      if (pad.state === 'correct') {
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.45, '#4ade80');
        grad.addColorStop(1, '#15803d');
      } else if (pad.state === 'cracked') {
        grad.addColorStop(0, '#a8a29e');
        grad.addColorStop(1, '#57534e');
      } else {
        grad.addColorStop(0, '#bbf7d0');
        grad.addColorStop(0.45, '#22c55e');
        grad.addColorStop(1, '#166534');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, r.rx, r.ry, 0, 0.22, Math.PI * 2 - 0.12);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();

      // 邊緣光澤
      ctx.strokeStyle = aimed ? '#fef08a' : oc.rim;
      ctx.lineWidth = aimed ? 3.5 : 2.6;
      ctx.stroke();

      // 葉脈
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = 1.4;
      for (let k = 0; k < 6; k++) {
        const a = 0.7 + k * 0.86;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r.rx * 0.76, Math.sin(a) * r.ry * 0.74);
        ctx.stroke();
      }

      // 碎裂紋
      if (pad.state === 'cracked') {
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-r.rx * 0.5, -r.ry * 0.2);
        ctx.lineTo(0, r.ry * 0.1);
        ctx.lineTo(r.rx * 0.45, -r.ry * 0.15);
        ctx.stroke();
      }
      ctx.restore();

      // 選項字母圓牌 + 濃縮差異關鍵字膠囊
      const badgeY = -r.ry * 0.92;
      ctx.fillStyle = oc.badge;
      ctx.beginPath();
      ctx.arc(0, badgeY, 13.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 13px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pad.label, 0, badgeY + 0.5);

      const labelTxt = pad.text.length > 10 ? pad.text.slice(0, 9) + '…' : pad.text;
      ctx.font = '800 12px "Noto Sans TC", sans-serif';
      const tw = ctx.measureText(labelTxt).width;
      const pw = Math.min(r.rx * 2.1, Math.max(58, tw + 16));
      const ph = 22;
      roundRect(ctx, -pw / 2, -6, pw, ph, 11);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.fill();
      ctx.strokeStyle = oc.rim;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = oc.text;
      ctx.fillText(labelTxt, 0, 5.5);

      ctx.restore();
    }

    /**
     * 核心角色：3D 軟膠厚唇蛙骨架渲染（精準還原使用者參考圖質感與 5 種表情）
     */
    drawThickLipFrog(ctx, x, y, s) {
      const tierCfg = FROG_TIERS[this.frog.tier] || FROG_TIERS[1];
      const breathe = Math.sin(this.elapsed * 3.1) * 0.028;
      const sx = this.frog.scaleX * (1 + breathe * 0.6) * s;
      const sy = this.frog.scaleY * (1 - breathe * 0.6) * s;
      const isBruised = this.frog.bruised;
      const lookDir = this.frog.aimIdx >= 0
        ? clamp((this.frog.aimIdx - 1.5) * 0.9, -1, 1)
        : 0;
      const blinking = this.frog.blinkDur > 0 && !this.frog.jumping;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sx, sy);

      // 浮力護盾氣泡
      if (this.frog.shield) {
        ctx.save();
        ctx.fillStyle = 'rgba(125, 211, 252, 0.22)';
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, -24, 43, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 黃金蛙王暖金聖環
      if (tierCfg.style === 'king' && !isBruised) {
        ctx.save();
        const halo = ctx.createRadialGradient(0, -28, 12, 0, -28, 52);
        halo.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
        halo.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, -28, 52, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 後腿（起跳時往後蹬伸）
      const legStretch = this.frog.jumping ? 14 : 0;
      ctx.fillStyle = tierCfg.bodyDark;
      ctx.beginPath();
      ctx.ellipse(-22, -6 + legStretch * 0.6, 13, 9 + legStretch * 0.5, -0.35, 0, Math.PI * 2);
      ctx.ellipse(22, -6 + legStretch * 0.6, 13, 9 + legStretch * 0.5, 0.35, 0, Math.PI * 2);
      ctx.fill();

      // 主體圓潤軟膠身軀
      const bodyGrad = ctx.createRadialGradient(-10, -34, 4, 0, -22, 34);
      bodyGrad.addColorStop(0, tierCfg.bodyLight);
      bodyGrad.addColorStop(0.55, tierCfg.bodyMid);
      bodyGrad.addColorStop(1, tierCfg.bodyDark);
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = 'rgba(255, 246, 200, 0.6)'; // 暖陽逆光金邊
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-26, -4);
      ctx.bezierCurveTo(-30, -24, -22, -46, 0, -47);
      ctx.bezierCurveTo(22, -46, 30, -24, 26, -4);
      ctx.quadraticCurveTo(0, 6, -26, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 粗糙疣粒肌理點綴（闇影酷蛙與霸氣厚唇蛙尤為顯著）
      if (tierCfg.style === 'darkpout' || tierCfg.style === 'hero' || tierCfg.style === 'king') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        [[-18, -22, 2.2], [-15, -14, 1.8], [18, -21, 2.1], [16, -12, 1.7], [-21, -28, 1.6], [21, -28, 1.6]].forEach(([bx, by, br]) => {
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // 奶油白圓肚（帶呼吸起伏）
      const bellyGrad = ctx.createRadialGradient(-3, -16, 2, 0, -14, 20);
      bellyGrad.addColorStop(0, '#ffffff');
      bellyGrad.addColorStop(1, tierCfg.belly);
      ctx.fillStyle = bellyGrad;
      ctx.beginPath();
      ctx.ellipse(0, -13, 18.5, 13.5 + breathe * 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // 前小手（傲嬌橘蛙一側叉腰感）
      ctx.fillStyle = tierCfg.bodyMid;
      ctx.strokeStyle = tierCfg.bodyDark;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(-18, -8, 6.2, 8.5, 0.25, 0, Math.PI * 2);
      ctx.ellipse(18, tierCfg.style === 'sassy' ? -13 : -8, 6.2, 8.5, tierCfg.style === 'sassy' ? -0.65 : -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 眼眶凸起
      ctx.fillStyle = tierCfg.bodyMid;
      ctx.beginPath();
      ctx.arc(-13, -44, 12.2, 0, Math.PI * 2);
      ctx.arc(13, -44, 12.2, 0, Math.PI * 2);
      ctx.fill();

      // 左眼（正常）與右眼（若落水則顯示招牌紫粉紅大腫眼包！）
      this.drawEye(ctx, -13, -44, lookDir, tierCfg.style, isBruised, blinking, true);
      this.drawEye(ctx, 13, -44, lookDir, tierCfg.style, false, blinking, false);

      // 小鼻孔
      ctx.fillStyle = tierCfg.bodyDark;
      ctx.beginPath();
      ctx.arc(-4.2, -37, 1.5, 0, Math.PI * 2);
      ctx.arc(4.2, -37, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // 嘴巴 / 招牌油亮厚唇
      if (isBruised) {
        // 委屈撇嘴
        ctx.strokeStyle = '#6b2e3b';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-10, -27);
        ctx.quadraticCurveTo(0, -32, 10, -27);
        ctx.stroke();
        // 小淚珠
        ctx.fillStyle = '#bae6fd';
        ctx.beginPath();
        ctx.arc(21, -36, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 招牌 3D 油亮嘟嘟粉紅厚唇（全形態自 Q1 起即具備參考圖靈魂，高階更誇張霸氣！）
        const isBigLip = tierCfg.style === 'darkpout' || tierCfg.style === 'hero' || tierCfg.style === 'king';
        const baseLipScale = isBigLip ? 1.08 : (tierCfg.style === 'sassy' ? 0.88 : 0.84);
        const lipScale = baseLipScale * (this.frog.expression === 'lick' ? 1.12 : 1);
        ctx.save();
        ctx.translate(0, isBigLip ? -28 : -29);
        ctx.scale(lipScale, lipScale);

        // 上厚唇
        const upGrad = ctx.createLinearGradient(0, -9, 0, 2);
        upGrad.addColorStop(0, '#ffe4e6');
        upGrad.addColorStop(0.5, tierCfg.lipTop);
        upGrad.addColorStop(1, tierCfg.lipBot);
        ctx.fillStyle = upGrad;
        ctx.beginPath();
        ctx.ellipse(-7, -3.5, 11.5, 6.4, -0.1, 0, Math.PI * 2);
        ctx.ellipse(7, -3.5, 11.5, 6.4, 0.1, 0, Math.PI * 2);
        ctx.fill();

        // 下厚唇
        const loGrad = ctx.createLinearGradient(0, -1, 0, 10);
        loGrad.addColorStop(0, tierCfg.lipTop);
        loGrad.addColorStop(0.6, tierCfg.lipBot);
        loGrad.addColorStop(1, '#9f1239');
        ctx.fillStyle = loGrad;
        ctx.beginPath();
        ctx.ellipse(0, 3.4, 17.8, 7.1, 0, 0, Math.PI * 2);
        ctx.fill();

        // 嘴縫深影與自信翹角
        ctx.strokeStyle = '#7f1d38';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (tierCfg.style === 'sassy') {
          ctx.moveTo(-15, -1.5);
          ctx.quadraticCurveTo(1, 2.2, 16, -4);
        } else {
          ctx.moveTo(-16, -2.5);
          ctx.quadraticCurveTo(0, 2.4, 16, -2.5);
        }
        ctx.stroke();

        // 水潤高光點
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.ellipse(-5, 3.8, 6.4, 2.1, 0, 0, Math.PI * 2);
        ctx.ellipse(6, -5.2, 4.4, 1.6, 0.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // 黃金蓮花皇冠（Tier 5 蛙王）
      if (tierCfg.style === 'king' && !isBruised) {
        ctx.save();
        ctx.translate(-3, -55);
        ctx.rotate(-0.18);
        const cg = ctx.createLinearGradient(0, -14, 0, 4);
        cg.addColorStop(0, '#fef08a');
        cg.addColorStop(0.55, '#eab308');
        cg.addColorStop(1, '#a16207');
        ctx.fillStyle = cg;
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-13, 4);
        ctx.lineTo(-15, -8);
        ctx.lineTo(-6, -2);
        ctx.lineTo(0, -13);
        ctx.lineTo(6, -2);
        ctx.lineTo(15, -8);
        ctx.lineTo(13, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    drawEye(ctx, ex, ey, lookDir, style, isBruised, blinking, isLeft) {
      ctx.save();
      ctx.translate(ex, ey);

      if (isBruised) {
        // 招牌紫粉紅腫眼大包！
        const bg = ctx.createRadialGradient(-2, -3, 2, 0, 0, 12.5);
        bg.addColorStop(0, '#e879f9');
        bg.addColorStop(0.52, '#86198f');
        bg.addColorStop(1, '#4a044e');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(0, 0, 12.2, 10.6, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3b0764';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-7, 1);
        ctx.quadraticCurveTo(0, -3, 7, 2);
        ctx.stroke();
        ctx.restore();
        return;
      }

      // 眼白
      ctx.fillStyle = '#fffdf5';
      ctx.beginPath();
      ctx.arc(0, 0, 9.6, 0, Math.PI * 2);
      ctx.fill();

      if (blinking) {
        ctx.fillStyle = '#4d7c4a';
        ctx.beginPath();
        ctx.arc(0, 0, 9.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1f3b1f';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-7, 1);
        ctx.lineTo(7, 1);
        ctx.stroke();
        ctx.restore();
        return;
      }

      // 瞳孔（隨預瞄方向轉動）
      const px = lookDir * 2.8;
      const py = style === 'sassy' ? 0.5 : (this.frog.expression === 'happy' ? -0.5 : 0.8);
      ctx.fillStyle = '#3b2214';
      ctx.beginPath();
      ctx.arc(px, py, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px - 1.8, py - 2, 1.9, 0, Math.PI * 2);
      ctx.fill();

      // 半瞇厭世 / 自信上眼瞼（酷蛙 / 霸氣哥 / 蛙王 / 傲嬌橘蛙）
      if (style === 'sassy' || style === 'darkpout' || style === 'hero' || style === 'king') {
        const lidH = style === 'darkpout' ? 0.15 : (style === 'sassy' ? -0.02 : 0.08);
        ctx.fillStyle = style === 'sassy' ? '#e37731' : (style === 'darkpout' ? '#36453a' : '#4a8e4b');
        ctx.beginPath();
        ctx.arc(0, 0, 10, Math.PI * 0.96, Math.PI * 2.04);
        ctx.quadraticCurveTo(0, lidH * 18, -10, 0);
        ctx.closePath();
        ctx.fill();

        if (style === 'sassy') {
          // 傲嬌長睫毛
          ctx.strokeStyle = '#29150b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(isLeft ? -7 : 7, -3);
          ctx.lineTo(isLeft ? -11 : 11, -7);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    drawBug(ctx, b) {
      const bx = b.x * this.W;
      const by = b.y * this.H;
      const dir = b.vx >= 0 ? 1 : -1;
      const flap = Math.sin(this.elapsed * 32 + b.phase);

      ctx.save();
      ctx.translate(bx, by);
      if (b.isFirefly) {
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
        g.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
        g.addColorStop(0.5, 'rgba(250, 204, 21, 0.45)');
        g.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 金色蜻蜓
        ctx.scale(dir, 1);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
        ctx.beginPath();
        ctx.ellipse(-2, -9 + flap * 3, 13, 4.2, -0.35, 0, Math.PI * 2);
        ctx.ellipse(-4, 7 - flap * 3, 11, 3.6, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(2, 0, 11, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(10, -1, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    drawAmbients(ctx, biome) {
      for (const a of this.ambients) {
        const ax = a.x * this.W;
        const ay = a.y * this.H;
        ctx.save();
        if (biome.ambient === 'firefly') {
          const pulse = 0.4 + 0.6 * Math.sin(this.elapsed * 3.5 + a.phase);
          ctx.fillStyle = `rgba(254, 240, 138, ${pulse * 0.85})`;
          ctx.beginPath();
          ctx.arc(ax, ay, a.s * 0.85, 0, Math.PI * 2);
          ctx.fill();
        } else if (biome.ambient === 'petal') {
          ctx.fillStyle = 'rgba(251, 207, 232, 0.72)';
          ctx.beginPath();
          ctx.ellipse(ax, ay, a.s, a.s * 0.5, this.elapsed + a.phase, 0, Math.PI * 2);
          ctx.fill();
        } else if (biome.ambient === 'reed') {
          ctx.fillStyle = 'rgba(254, 243, 199, 0.68)';
          ctx.beginPath();
          ctx.arc(ax, ay, a.s * 0.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(224, 242, 254, 0.42)';
          ctx.beginPath();
          ctx.arc(ax, ay, a.s * 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  global.LilypadRenderer = LilypadRenderer;
  global.LILYPAD_BIOMES = BIOMES;
  global.LILYPAD_FROG_TIERS = FROG_TIERS;
})(window);

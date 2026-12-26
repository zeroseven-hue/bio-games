/**
 * 荷葉跳跳樂：厚唇蛙過河大冒險 — 60fps HiDPI 3D 微距軟膠公仔渲染引擎 (renderer.js)
 * hop3 全面升級：
 *  - 主角全面改為真實 3D 霧面軟膠公仔透明精靈圖（完全還原 S__538361859_0 / S__538361860_0）
 *  - 荷葉改為 3D 微距露珠荷葉精靈圖（lilypad-3d.webp）
 *  - 蜻蜓改為 3D 琥珀金蜻蜓精靈圖（dragonfly-3d.webp）
 *  - 背景搭配 3D 微距電影淺景深暖陽草岸池塘（pond-stage-bg.webp）
 *  - 保留軟膠呼吸、預瞄前傾蓄力、騰空拉伸拋物線跳躍、著陸回彈、接觸陰影與紫眼大腫包切換
 */
(function (global) {
  'use strict';

  const DEFAULT_W = 960;
  const DEFAULT_H = 330;
  const LABELS = ['A', 'B', 'C', 'D'];
  const SPRITE_VER = 'hop3';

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
      tintAlpha: 0.04,
      tintColor: '#fef9c3',
      caustic: 'rgba(254, 249, 195, 0.16)',
      ambient: 'petal'
    },
    {
      id: 'rapids',
      name: '翡翠急流溪谷',
      icon: '🌿',
      tintAlpha: 0.13,
      tintColor: '#0284c7',
      caustic: 'rgba(186, 230, 253, 0.18)',
      ambient: 'foam'
    },
    {
      id: 'sunset',
      name: '琥珀夕照蘆葦',
      icon: '🌅',
      tintAlpha: 0.22,
      tintColor: '#f59e0b',
      caustic: 'rgba(254, 215, 170, 0.2)',
      ambient: 'reed'
    },
    {
      id: 'firefly',
      name: '螢光仲夏蓮潭',
      icon: '🌙',
      tintAlpha: 0.34,
      tintColor: '#0f172a',
      caustic: 'rgba(125, 211, 252, 0.16)',
      ambient: 'firefly'
    }
  ];

  // 醜萌 3D 軟膠厚唇蛙天團（預設第 1 題即由 C 位霸氣厚唇蛙哥親自登場！）
  const FROG_TIERS = {
    1: { id: 'boss', name: '霸氣厚唇蛙哥', icon: '💚', img: `art/frog-boss.webp?v=${SPRITE_VER}`, lipYRatio: 0.28 },
    2: { id: 'sassy', name: '傲嬌斜眼橘蛙', icon: '🧡', img: `art/frog-sassy.webp?v=${SPRITE_VER}`, lipYRatio: 0.22 },
    3: { id: 'darklip', name: '闇影紅唇酷蛙', icon: '🖤', img: `art/frog-darklip.webp?v=${SPRITE_VER}`, lipYRatio: 0.26 },
    4: { id: 'cute', name: '呆萌青蘋蛙', icon: '🍏', img: `art/frog-cute.webp?v=${SPRITE_VER}`, lipYRatio: 0.29 },
    6: { id: 'ice', name: '冰藍厭世蛙', icon: '🧊', img: 'art/frog-ice.webp', lipYRatio: .29 },
    7: { id: 'berry', name: '草莓臭美蛙', icon: '🍓', img: 'art/frog-berry.webp', lipYRatio: .29 },
    8: { id: 'spot', name: '豹紋屁孩蛙', icon: '🐆', img: 'art/frog-spot.webp', lipYRatio: .29 },
    5: { id: 'king', name: '黃金冠厚唇蛙王', icon: '👑', img: `art/frog-king.webp?v=${SPRITE_VER}`, lipYRatio: 0.31 }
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
      this.motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks || {};
      this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      this.W = DEFAULT_W;
      this.H = DEFAULT_H;

      // 預載所有 3D 寫實軟膠精靈圖與微距池塘背景
      this.sprites = {};
      this.loadImage('bg', `art/pond-stage-bg.webp?v=${SPRITE_VER}`);
      this.loadImage('lilypad', `art/lilypad-3d.webp?v=${SPRITE_VER}`);
      this.loadImage('dragonfly', `art/dragonfly-3d.webp?v=${SPRITE_VER}`);
      this.loadImage('boss', `art/frog-boss.webp?v=${SPRITE_VER}`);
      this.loadImage('sassy', `art/frog-sassy.webp?v=${SPRITE_VER}`);
      this.loadImage('darklip', `art/frog-darklip.webp?v=${SPRITE_VER}`);
      this.loadImage('cute', `art/frog-cute.webp?v=${SPRITE_VER}`);
      this.loadImage('king', `art/frog-king.webp?v=${SPRITE_VER}`);
      this.loadImage('bruised', `art/frog-bruised.webp?v=${SPRITE_VER}`);

      this.rafId = null;
      this.lastTime = 0;
      this.elapsed = 0;
      this.paused = true;
      this.mode = 'idle'; // idle | play | fever | sprint
      this.biomeIdx = 0;
      this.scrollOffset = 0;
      this.scrollVel = 0;
      this.slowActive = false;
      this.slowTimer = 0;
      this.shakeTimer = 0;
      this.shakePower = 0;

      // 豐富水域機關狀態 (hop4)
      this.dewdropPadIdx = -1;
      this.wobblePadIdx = -1;
      this.sonarRings = [];
      this.lotusBuds = [];
      this.lotusTimer = 4.2;
      this.lanterns = [
        { x: 0.08, y: 0.34, phase: 0.2 },
        { x: 0.92, y: 0.34, phase: 2.1 },
        { x: 0.50, y: 0.29, phase: 4.0 }
      ];
      this.boss = {
        active: false,
        x: -0.15,
        y: 0.64,
        dir: 1,
        hpFlash: 0,
        knockout: 0, // >0 means flying off!
        kx: 0, ky: 0, kvx: 0, kvy: 0, krot: 0
      };
      this.sprint = {
        step: 0,
        total: 8,
        chestOpened: false
      };

      // 青蛙狀態
      this.frog = {
        x: 0.5,
        y: 0.85,
        startX: 0.5,
        startY: 0.85,
        targetX: 0.5,
        targetY: 0.85,
        jumpProgress: 0,
        jumping: false,
        jumpOutcome: null,
        jumpIdx: -1,
        jumpMeta: null,
        tier: 1,
        bruised: false,
        shield: false,
        aimIdx: -1,
        scaleX: 1,
        scaleY: 1,
        tilt: 0,
        tongue: null,
        evoFlash: 0,
        dizzyTimer: 0
      };

      this.pads = [];
      this.initPads(['選項 A', '選項 B', '選項 C', '選項 D'], -1);

      this.ripples = [];
      this.particles = [];
      this.floats = [];
      this.bugs = [];
      this.koi = [
        { x: 0.16, y: 0.62, vx: 0.017, phase: 0.4, color: 'rgba(255, 178, 92, 0.28)', len: 42 },
        { x: 0.78, y: 0.72, vx: -0.014, phase: 2.1, color: 'rgba(255, 224, 150, 0.24)', len: 36 }
      ];
      this.ambients = Array.from({ length: 16 }, () => ({
        x: Math.random(),
        y: Math.random(),
        s: 2 + Math.random() * 3.8,
        vx: -0.02 + Math.random() * 0.04,
        vy: 0.006 + Math.random() * 0.018,
        phase: Math.random() * Math.PI * 2
      }));
      this.bugSpawnTimer = 2.4;

      this.setupResize();
      this.bindPointer();
      this.startLoop();
    }

    loadImage(key, src) {
      const img = new Image();
      const entry = { img, ready: false };
      img.onload = () => { entry.ready = img.naturalWidth > 0; };
      img.onerror = () => { entry.ready = false; };
      img.src = src;
      this.sprites[key] = entry;
    }

    setupResize() {
      const doResize = () => {
        const parent = this.canvas.parentElement;
        if (!parent) return;
        const rect = this.canvas.getBoundingClientRect();
        const w = Math.max(320, Math.round(rect.width));
        const h = Math.max(160, Math.round(rect.height));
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
          this.checkBugHit(p.x, p.y, 48);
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

        if (this.mode === 'sprint') {
          this.sprintStep();
          return;
        }

        if (this.checkBugHit(p.x, p.y, this.mode === 'fever' ? 56 : 46)) return;
        if (this.checkLotusHit(p.x, p.y, 38)) return;
        if (this.checkBossTap(p.x, p.y)) return;

        if (this.mode === 'play' && !this.frog.jumping) {
          const padIdx = this.hitTestPad(p.x, p.y);
          if (padIdx >= 0 && typeof this.callbacks.onPadClick === 'function') {
            this.callbacks.onPadClick(padIdx);
          }
        }
      });
    }

    initPads(labels, correctIdx) {
      const nx = labels.length === 2 ? [.26, .74] : [0.155, 0.385, 0.615, 0.845];
      const ny = labels.length === 2 ? [.45, .45] : [0.49, 0.41, 0.41, 0.49];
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
        scale: 0.25,
        targetScale: 1,
        state: 'normal',
        flip: i % 2 === 1 ? -1 : 1,
        rot: (i - 1.5) * 0.04
      }));
      this.frog.aimIdx = -1;
    }

    getPadRect(pad) {
      const compact = this.W < 640;
      const w = clamp(this.W * (compact ? 0.23 : 0.205), 112, 224) * pad.scale;
      const h = Math.min(w * 0.56, this.H * .32);
      const bob = Math.sin(this.elapsed * 2.0 + pad.bobPhase) * 3.5;
      // 第二幕起（急流溪谷以上）荷葉柔和順流微擺漂移
      const driftAmp = this.biomeIdx >= 1 && this.mode === 'play' && pad.state === 'normal'
        ? (this.biomeIdx === 1 ? 10 : 6)
        : 0;
      const driftX = driftAmp ? Math.sin(this.elapsed * 1.15 + pad.bobPhase) * driftAmp : 0;
      const wobbleX = (this.wobblePadIdx === pad.idx && pad.state === 'normal')
        ? Math.sin(this.elapsed * 20) * 3.8
        : 0;
      const x = pad.nx * this.W + driftX + wobbleX;
      const y = pad.ny * this.H + bob + pad.sink * 22;
      return { x, y, w, h, rx: w * 0.48, ry: h * 0.44 };
    }

    hitTestPad(px, py) {
      for (let i = 0; i < this.pads.length; i++) {
        const pad = this.pads[i];
        if (pad.alpha < 0.3 || pad.state === 'eliminated') continue;
        const r = this.getPadRect(pad);
        const dx = (px - r.x) / (r.rx * 1.12);
        const dy = (py - (r.y - 6)) / (r.ry * 1.38);
        const badge = Math.abs(px - r.x) <= 23 && Math.abs(py - (r.y - r.h * .34 - 12)) <= 22;
        if (badge || dx * dx + dy * dy <= 1) return i;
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
        this.frog.y = 0.85;
        this.bugs = [];
        for (let i = 0; i < 6; i++) {
          this.spawnBug(true, i * 0.14 + 0.1);
        }
      } else if (mode === 'sprint') {
        this.frog.aimIdx = -1;
        this.frog.jumping = false;
        this.frog.x = 0.1;
        this.frog.y = 0.72;
        this.sprint.step = 0;
        this.sprint.chestOpened = false;
        this.bugs = [];
        this.lotusBuds = [];
      } else if (mode === 'play') {
        this.bugs = this.bugs.filter((b) => !b.isFever);
      }
    }

    setBossActive(flag) {
      this.boss.active = !!flag;
      this.boss.knockout = 0;
      this.boss.x = 0.2;
      this.boss.dir = 1;
      this.boss.hpFlash = 0;
    }

    triggerBossKnockout() {
      if (!this.boss.active) return;
      this.boss.knockout = 1.1;
      this.boss.kx = this.boss.x * this.W;
      this.boss.ky = this.boss.y * this.H;
      this.boss.kvx = (this.boss.x < 0.5 ? -1 : 1) * 360;
      this.boss.kvy = -340;
      this.boss.krot = 0;
      this.spawnBurst(this.boss.kx, this.boss.ky, '#fde047', 26);
      this.spawnBurst(this.boss.kx, this.boss.ky, '#bae6fd', 20);
      this.addRipple(this.boss.kx, this.boss.ky, 120, 'rgba(254, 240, 138, 0.92)');
      this.addFloat(this.boss.kx, this.boss.ky - 40, '💥 巨鱷擊飛 +250！', '#78350f', '#fef08a');
      this.shake(10, 0.36);
    }

    setDewdropPad(idx) {
      this.dewdropPadIdx = typeof idx === 'number' ? idx : -1;
    }

    setWobblePad(idx) {
      this.wobblePadIdx = typeof idx === 'number' ? idx : -1;
    }

    sinkDecoyPads(indices) {
      const fx = this.frog.x * this.W;
      const fy = this.frog.y * this.H - 36;
      this.sonarRings.push({ x: fx, y: fy, r: 12, maxR: Math.max(this.W, this.H) * 0.72, life: 0.72, maxLife: 0.72 });
      (indices || []).forEach((idx) => {
        const pad = this.pads[idx];
        if (!pad) return;
        pad.state = 'eliminated';
        const r = this.getPadRect(pad);
        this.spawnBurst(r.x, r.y, '#bae6fd', 12);
        this.addRipple(r.x, r.y, 64, 'rgba(253, 224, 71, 0.85)');
      });
      this.addFloat(fx, fy - 42, '🔍 聲納識破！震沉 2 片假荷葉', '#78350f', '#fef3c7');
      this.shake(5, 0.2);
    }

    sprintStep() {
      if (this.paused || this.mode !== 'sprint' || this.sprint.chestOpened) return;
      this.sprint.step = Math.min(this.sprint.total, this.sprint.step + 1);
      const ratio = this.sprint.step / this.sprint.total;
      const tx = 0.1 + ratio * 0.8;
      const ty = 0.72 - Math.sin(ratio * Math.PI) * 0.22;
      this.frog.x = tx;
      this.frog.y = ty;
      this.frog.scaleX = 1.24;
      this.frog.scaleY = 0.78;
      this.addRipple(tx * this.W, ty * this.H + 8, 52, 'rgba(254, 240, 138, 0.88)');
      this.spawnBurst(tx * this.W, ty * this.H, '#fde047', 8);
      if (typeof this.callbacks.onSprintStep === 'function') {
        this.callbacks.onSprintStep(this.sprint.step, this.sprint.total);
      }
      if (this.sprint.step >= this.sprint.total) {
        this.sprint.chestOpened = true;
        this.spawnBurst(tx * this.W, ty * this.H - 28, '#fde047', 30);
        this.spawnBurst(tx * this.W, ty * this.H - 20, '#fb923c', 18);
        this.addFloat(tx * this.W, ty * this.H - 58, '🎁 黃金寶箱 +200！', '#78350f', '#fef08a');
        if (typeof this.callbacks.onSprintComplete === 'function') {
          this.callbacks.onSprintComplete();
        }
      }
    }

    spawnLotusBud() {
      const fromLeft = Math.random() > 0.5;
      this.lotusBuds.push({
        id: Math.random().toString(36).slice(2),
        x: fromLeft ? -0.04 : 1.04,
        y: 0.62 + Math.random() * 0.14,
        vx: (fromLeft ? 1 : -1) * (0.048 + Math.random() * 0.025),
        phase: Math.random() * Math.PI * 2
      });
    }

    checkLotusHit(px, py, radius) {
      for (let i = this.lotusBuds.length - 1; i >= 0; i--) {
        const l = this.lotusBuds[i];
        const lx = l.x * this.W;
        const ly = l.y * this.H;
        if (Math.hypot(px - lx, py - ly) <= radius) {
          this.lotusBuds.splice(i, 1);
          this.spawnBurst(lx, ly, '#f9a8d4', 18);
          this.spawnBurst(lx, ly, '#fde047', 10);
          this.addRipple(lx, ly, 46, 'rgba(251, 207, 232, 0.85)');
          this.addFloat(lx, ly - 18, '🌸 幸運蓮花！', '#831843', '#fce7f3');
          if (typeof this.callbacks.onLotusCaught === 'function') this.callbacks.onLotusCaught();
          return true;
        }
      }
      return false;
    }

    checkBossTap(px, py) {
      if (!this.boss.active || this.boss.knockout > 0) return false;
      const bx = this.boss.x * this.W;
      const by = this.boss.y * this.H;
      if (Math.hypot(px - bx, py - by) <= 52) {
        this.boss.hpFlash = 0.35;
        this.boss.dir = -this.boss.dir;
        this.spawnBurst(bx, by, '#e0f2fe', 14);
        this.addRipple(bx, by, 58, 'rgba(253, 224, 71, 0.82)');
        this.addFloat(bx, by - 22, '💢 驅趕 +25', '#78350f', '#fef3c7');
        if (typeof this.callbacks.onBossTap === 'function') this.callbacks.onBossTap();
        return true;
      }
      return false;
    }

    setBiome(idx) {
      this.biomeIdx = ((idx % BIOMES.length) + BIOMES.length) % BIOMES.length;
    }

    wearWing(id) {
      this.wing = id;
      const key = 'wing' + id;
      if (id && !this.sprites[key]) this.loadImage(key, 'art/wing-' + id + '.webp');
      this.salute();
    }

    salute() {
      this.poseStart = this.elapsed;
    }

    setFrogState({ tier, bruised, shield, evoFlash }) {
      if (typeof tier === 'number') {
        if (tier !== this.frog.tier) this.frog.evoFlash = 1.0;
        const skin = FROG_TIERS[tier] || FROG_TIERS[1];
        if (!this.sprites[skin.id]) this.loadImage(skin.id, skin.img);
        this.frog.tier = FROG_TIERS[tier] ? tier : 1;
      }
      if (typeof bruised === 'boolean') {
        this.frog.bruised = bruised;
        if (bruised) this.frog.dizzyTimer = 1.6;
      }
      if (typeof shield === 'boolean') this.frog.shield = shield;
      if (evoFlash) { this.frog.evoFlash = 1.1; this.salute(); }
    }

    setAim(idx) {
      if (!this.frog.jumping) {
        this.frog.aimIdx = typeof idx === 'number' ? idx : -1;
      }
    }

    activateFocusSlow(sec) {
      this.slowActive = true;
      this.slowTimer = sec;
      this.addFloat(this.W * 0.5, this.H * 0.22, '⏳ 兩棲凝神慢動作！', '#0369a1', '#e0f2fe');
    }

    isFocusSlow() {
      return this.slowActive && this.slowTimer > 0;
    }

    resetForQuestion(labels, correctIdx, biomeIdx) {
      if (typeof biomeIdx === 'number') this.setBiome(biomeIdx);
      this.mode = 'play';
      this.frog.jumping = false;
      this.frog.x = 0.5;
      this.frog.y = 0.85;
      this.frog.scaleX = 1;
      this.frog.scaleY = 1;
      this.frog.tilt = 0;
      this.wobblePadIdx = -1;
      this.dewdropPadIdx = -1;
      this.lotusBuds = [];
      this.initPads(labels, correctIdx);
      this.scrollVel = 180;
      this.addRipple(this.W * 0.5, this.H * 0.85, 58, 'rgba(255,255,255,0.48)');
    }

    triggerJump(padIdx, isCorrect, meta) {
      if (this.frog.jumping || padIdx < 0 || padIdx >= this.pads.length) return;
      const pad = this.pads[padIdx];
      const r = this.getPadRect(pad);
      this.frog.jumping = true;
      this.frog.jumpProgress = 0;
      this.frog.jumpOutcome = isCorrect ? 'correct' : 'wrong';
      this.frog.jumpIdx = padIdx;
      this.frog.jumpMeta = meta || {};
      this.frog.startX = this.frog.x;
      this.frog.startY = this.frog.y;
      this.frog.targetX = r.x / Math.max(1, this.W);
      this.frog.targetY = pad.ny + 0.015;
      this.frog.aimIdx = padIdx;
      this.addRipple(this.frog.startX * this.W, this.frog.startY * this.H, 42, 'rgba(255,255,255,0.6)');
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
      const x = presetX !== null ? presetX : (fromLeft ? -0.05 : 1.05);
      const y = 0.18 + Math.random() * 0.34;
      const spd = isFever ? (0.09 + Math.random() * 0.08) : (0.10 + Math.random() * 0.055);
      this.bugs.push({
        id: Math.random().toString(36).slice(2),
        x, y,
        vx: (fromLeft ? 1 : -1) * spd,
        baseY: y,
        phase: Math.random() * Math.PI * 2,
        isFever,
        isFirefly: isFever && Math.random() > 0.42
      });
    }

    checkBugHit(px, py, radius) {
      for (let i = this.bugs.length - 1; i >= 0; i--) {
        const b = this.bugs[i];
        const bx = b.x * this.W;
        const by = b.y * this.H;
        if (Math.hypot(px - bx, py - by) <= radius) {
          this.bugs.splice(i, 1);
          this.frog.tongue = { tx: bx, ty: by, t: 0, dur: 0.25 };
          this.spawnBurst(bx, by, b.isFirefly ? '#fde047' : '#f59e0b', 14);
          this.addRipple(bx, by, 30, 'rgba(254, 240, 138, 0.75)');
          if (typeof this.callbacks.onBugCaught === 'function') {
            this.callbacks.onBugCaught({ isFever: b.isFever, isFirefly: b.isFirefly });
          }
          this.addFloat(bx, by - 16, b.isFever ? '😋 +35 狂熱捕食' : '✨ +40 金蜻蜓', '#78350f', '#fef08a');
          return true;
        }
      }
      return false;
    }

    addRipple(x, y, maxR, color) {
      this.ripples.push({ x, y, r: 8, maxR: maxR || 64, life: 0.75, maxLife: 0.75, color: color || 'rgba(255,255,255,0.55)' });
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
        if (!this.paused) this.update(rawDt);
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
        if (this.slowTimer <= 0) { this.slowActive = false; this.slowTimer = 0; }
      }
      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);
      if (this.frog.evoFlash > 0) this.frog.evoFlash = Math.max(0, this.frog.evoFlash - rawDt);
      if (this.frog.dizzyTimer > 0) this.frog.dizzyTimer = Math.max(0, this.frog.dizzyTimer - rawDt);

      this.scrollOffset += (26 + this.scrollVel) * dt;
      this.scrollVel = lerp(this.scrollVel, 0, Math.min(1, dt * 4.5));

      for (const pad of this.pads) {
        pad.scale = lerp(pad.scale, pad.targetScale, Math.min(1, rawDt * 8.5));
        if (pad.state === 'cracked') {
          pad.sink = lerp(pad.sink, 1.5, Math.min(1, rawDt * 5));
          pad.alpha = Math.max(0, pad.alpha - rawDt * 1.6);
        } else if (pad.state === 'eliminated') {
          pad.sink = lerp(pad.sink, 0.85, Math.min(1, rawDt * 5.5));
          pad.alpha = lerp(pad.alpha, 0.34, Math.min(1, rawDt * 5.5));
        } else if (pad.state === 'correct') {
          pad.sink = lerp(pad.sink, 0.25, Math.min(1, rawDt * 7));
        } else {
          pad.sink = lerp(pad.sink, 0, Math.min(1, rawDt * 7));
        }
      }

      // 聲納環擴散
      for (let i = this.sonarRings.length - 1; i >= 0; i--) {
        const s = this.sonarRings[i];
        s.life -= rawDt;
        if (s.life <= 0) { this.sonarRings.splice(i, 1); continue; }
        s.r = lerp(12, s.maxR, easeOutCubic(1 - s.life / s.maxLife));
      }

      // 幸運蓮花苞（第二幕以上）
      if (this.mode === 'play' && this.biomeIdx >= 1) {
        this.lotusTimer -= rawDt;
        if (this.lotusTimer <= 0 && this.lotusBuds.length < 1) {
          this.spawnLotusBud();
          this.lotusTimer = 7.5 + Math.random() * 4;
        }
      }
      for (let i = this.lotusBuds.length - 1; i >= 0; i--) {
        const l = this.lotusBuds[i];
        l.x += l.vx * dt;
        if (l.x > 1.12 || l.x < -0.12) this.lotusBuds.splice(i, 1);
      }

      // 潛水巨鱷巡弋 / 擊飛
      if (this.boss.active) {
        if (this.boss.hpFlash > 0) this.boss.hpFlash = Math.max(0, this.boss.hpFlash - rawDt);
        if (this.boss.knockout > 0) {
          this.boss.knockout = Math.max(0, this.boss.knockout - rawDt);
          this.boss.kx += this.boss.kvx * rawDt;
          this.boss.ky += this.boss.kvy * rawDt;
          this.boss.kvy += 680 * rawDt;
          this.boss.krot += 9 * rawDt;
          if (this.boss.knockout <= 0) this.boss.active = false;
        } else {
          this.boss.x += this.boss.dir * 0.14 * dt;
          if (this.boss.x > 0.86) this.boss.dir = -1;
          if (this.boss.x < 0.14) this.boss.dir = 1;
        }
      }

      if (this.frog.tongue) {
        this.frog.tongue.t += rawDt;
        if (this.frog.tongue.t >= this.frog.tongue.dur) this.frog.tongue = null;
      }

      if (this.frog.jumping) {
        const dur = 0.36;
        this.frog.jumpProgress = Math.min(1, this.frog.jumpProgress + rawDt / dur);
        const t = this.frog.jumpProgress;
        this.frog.x = lerp(this.frog.startX, this.frog.targetX, t);
        this.frog.y = lerp(this.frog.startY, this.frog.targetY, easeOutCubic(t));

        const dirSign = Math.sign(this.frog.targetX - this.frog.startX) || 0;
        this.frog.tilt = dirSign * Math.sin(t * Math.PI) * 0.16;
        if (t < 0.5) {
          this.frog.scaleX = lerp(1.16, 0.86, t * 2);
          this.frog.scaleY = lerp(0.84, 1.20, t * 2);
        } else {
          this.frog.scaleX = lerp(0.86, 1.18, (t - 0.5) * 2);
          this.frog.scaleY = lerp(1.20, 0.82, (t - 0.5) * 2);
        }

        if (t >= 1) {
          this.frog.jumping = false;
          this.frog.tilt = 0;
          this.frog.scaleX = 1.24;
          this.frog.scaleY = 0.78;
          const landX = this.frog.targetX * this.W;
          const landY = this.frog.targetY * this.H;
          const pad = this.pads[this.frog.jumpIdx];

          if (this.frog.jumpOutcome === 'correct') {
            if (pad) { pad.state = 'correct'; pad.sink = 0.85; }
            this.frog.bruised = false;
            this.addRipple(landX, landY + 6, 86, 'rgba(254, 249, 195, 0.84)');
            this.addRipple(landX, landY + 6, 56, 'rgba(134, 239, 172, 0.86)');
            this.spawnBurst(landX, landY, '#bbf7d0', 18);
            this.spawnBurst(landX, landY - 8, '#fde047', 10);
            if (this.frog.jumpMeta && this.frog.jumpMeta.isQuick) {
              this.addFloat(landX, landY - 56, '⚡ 疾風閃跳 +50！', '#92400e', '#fef08a');
            } else {
              this.addFloat(landX, landY - 56, '✨ 精準著葉！', '#14532d', '#dcfce7');
            }
            if (typeof this.callbacks.onJumpLand === 'function') this.callbacks.onJumpLand(this.frog.jumpIdx, true);
          } else {
            if (pad) { pad.state = 'cracked'; pad.sink = 1.1; }
            this.shake(9, 0.34);
            this.addRipple(landX, landY + 6, 98, 'rgba(255, 255, 255, 0.9)');
            this.addRipple(landX, landY + 6, 62, 'rgba(186, 230, 253, 0.85)');
            this.spawnBurst(landX, landY, '#e0f2fe', 26);
            this.spawnBurst(landX, landY, '#7dd3fc', 14);
            if (!this.frog.jumpMeta?.shielded) {
              this.frog.bruised = true;
              this.frog.dizzyTimer = 1.8;
              this.addFloat(landX, landY - 56, '💦 噗通！紫眼大腫包', '#6b21a8', '#f3e8ff');
            } else {
              this.addFloat(landX, landY - 56, '🛡️ 浮力泡擋下落水！', '#0369a1', '#e0f2fe');
            }
            if (typeof this.callbacks.onJumpLand === 'function') this.callbacks.onJumpLand(this.frog.jumpIdx, false);
          }
        }
      } else {
        const aimTilt = this.frog.aimIdx >= 0 ? clamp((this.frog.aimIdx - (this.pads.length - 1) / 2) * 0.065, -0.1, 0.1) : 0;
        const aimSquash = this.frog.aimIdx >= 0 ? 0.94 : 1;
        this.frog.tilt = lerp(this.frog.tilt, aimTilt, Math.min(1, rawDt * 9));
        this.frog.scaleX = lerp(this.frog.scaleX, this.frog.aimIdx >= 0 ? 1.05 : 1, Math.min(1, rawDt * 9));
        this.frog.scaleY = lerp(this.frog.scaleY, aimSquash, Math.min(1, rawDt * 9));
      }

      for (const k of this.koi) {
        k.x += k.vx * dt;
        if (k.vx > 0 && k.x > 1.15) k.x = -0.15;
        if (k.vx < 0 && k.x < -0.15) k.x = 1.15;
      }

      if (this.mode === 'fever') {
        this.bugSpawnTimer -= rawDt;
        if (this.bugSpawnTimer <= 0 && this.bugs.length < 8) {
          this.spawnBug(true);
          this.bugSpawnTimer = 0.45;
        }
      } else if (this.mode === 'play') {
        this.bugSpawnTimer -= rawDt;
        if (this.bugSpawnTimer <= 0 && this.bugs.length < 1) {
          this.spawnBug(false);
          this.bugSpawnTimer = 5.0 + Math.random() * 3.2;
        }
      }

      for (let i = this.bugs.length - 1; i >= 0; i--) {
        const b = this.bugs[i];
        b.x += b.vx * dt;
        b.y = b.baseY + Math.sin(this.elapsed * 5 + b.phase) * 0.03;
        if (b.isFever) {
          if (b.x > 1.08) b.vx = -Math.abs(b.vx);
          if (b.x < -0.08) b.vx = Math.abs(b.vx);
        } else if (b.x > 1.15 || b.x < -0.15) {
          this.bugs.splice(i, 1);
        }
      }

      for (const a of this.ambients) {
        a.x += (a.vx + Math.sin(this.elapsed + a.phase) * 0.01) * dt;
        a.y += a.vy * dt;
        if (a.y > 1.06) { a.y = -0.05; a.x = Math.random(); }
        if (a.x > 1.08) a.x = -0.06;
        if (a.x < -0.08) a.x = 1.06;
      }

      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.life -= rawDt;
        if (r.life <= 0) { this.ripples.splice(i, 1); continue; }
        r.r = lerp(8, r.maxR, easeOutCubic(1 - r.life / r.maxLife));
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= rawDt;
        if (p.life <= 0) { this.particles.splice(i, 1); continue; }
        p.vy += p.gravity * rawDt;
        p.x += p.vx * rawDt;
        p.y += p.vy * rawDt;
      }

      for (let i = this.floats.length - 1; i >= 0; i--) {
        const f = this.floats[i];
        f.life -= rawDt;
        if (f.life <= 0) { this.floats.splice(i, 1); continue; }
        f.y -= 34 * rawDt;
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

      // 1. 3D 微距電影淺景深池塘背景
      const horizonY = H * 0.25;
      const bg = this.sprites.bg;
      if (bg && bg.ready) {
        const imgAspect = bg.img.naturalWidth / bg.img.naturalHeight;
        const viewAspect = W / H;
        let dw = W, dh = H, dx = 0, dy = 0;
        if (viewAspect > imgAspect) {
          dh = W / imgAspect;
          dy = (H - dh) * 0.22;
        } else {
          dw = H * imgAspect;
          dx = (W - dw) * 0.5;
        }
        ctx.drawImage(bg.img, dx, dy, dw, dh);
        ctx.fillStyle = biome.tintColor;
        ctx.globalAlpha = biome.tintAlpha;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      } else {
        const waterGrad = ctx.createLinearGradient(0, 0, 0, H);
        waterGrad.addColorStop(0, '#1e5f50');
        waterGrad.addColorStop(1, '#0d4a44');
        ctx.fillStyle = waterGrad;
        ctx.fillRect(0, 0, W, H);
      }

      // Deepen the banks and keep the centre sunlit.
      const light = ctx.createRadialGradient(W*.49,H*.32,0,W*.49,H*.32,W*.58);
      light.addColorStop(0,'rgba(255,239,155,.12)');
      light.addColorStop(.54,'rgba(0,76,74,.04)');
      light.addColorStop(1,'rgba(0,40,48,.52)');
      ctx.fillStyle = light;
      ctx.fillRect(0,0,W,H);

      // 2. 動態水面微光與錦鯉剪影
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, horizonY - 2, W, H - horizonY + 4);
      ctx.clip();

      for (let i = 0; i < 8; i++) {
        const yRatio = ((i / 8) + (this.scrollOffset * 0.00042)) % 1;
        const wy = horizonY + 8 + yRatio * (H - horizonY);
        const waveW = 48 + yRatio * 120;
        const wx = ((i * 197 + Math.sin(this.elapsed * 0.8 + i) * 34) % (W + 140)) - 70;
        ctx.fillStyle = biome.caustic;
        ctx.beginPath();
        ctx.ellipse(wx, wy, waveW, 2 + yRatio * 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }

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

      // 3. 漣漪
      for (const r of this.ripples) {
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = (r.life / r.maxLife) * 0.72;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.r, r.r * 0.4, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (this.slowActive) {
        ctx.fillStyle = 'rgba(14, 165, 233, 0.14)';
        ctx.fillRect(0, 0, W, H);
      }

      // 4. 水下潛水巨鱷守關黑影 & 夜蓮燈
      if (this.biomeIdx === 3) {
        for (const lt of this.lanterns) {
          const lx = lt.x * W;
          const ly = lt.y * H + Math.sin(this.elapsed * 1.6 + lt.phase) * 3;
          const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 36);
          lg.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
          lg.addColorStop(0.4, 'rgba(249, 115, 22, 0.28)');
          lg.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = lg;
          ctx.beginPath(); ctx.arc(lx, ly, 36, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fde68a';
          ctx.beginPath(); ctx.arc(lx, ly, 6, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (this.boss.active) this.drawCrocBoss(ctx);

      // 4b. 聲納波紋環
      for (const s of this.sonarRings) {
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.globalAlpha = clamp(s.life / s.maxLife, 0, 1) * 0.85;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 5. 起跳前暖金拋物線預瞄弧
      if (this.mode === 'play' && !this.frog.jumping && this.frog.aimIdx >= 0 && this.pads[this.frog.aimIdx]) {
        const target = this.getPadRect(this.pads[this.frog.aimIdx]);
        const sx = this.frog.x * W;
        const sy = this.frog.y * H - 48;
        const cx = (sx + target.x) * 0.5;
        const cy = Math.min(sy, target.y) - 72;
        ctx.save();
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.92)';
        ctx.lineWidth = 3.2;
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = this.motionPreference.matches ? 0 : -this.elapsed * 42;
        ctx.shadowColor = '#593a08';
        ctx.shadowBlur = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cx, cy, target.x, target.y + target.ry * .6);
        ctx.stroke();
        ctx.restore();
      }

      // 4c. 荷葉極速連環跳 OR 四片 3D 荷葉
      if (this.mode === 'sprint') {
        this.drawSprintTrack(ctx);
      } else if (this.mode !== 'fever') {
        for (let i = 0; i < this.pads.length; i++) {
          this.drawLilypad3D(ctx, this.pads[i], i === this.frog.aimIdx);
        }
      }

      // 幸運蓮花苞
      for (const l of this.lotusBuds) this.drawLotusBud(ctx, l);

      // 6. 前景起跳 3D 荷葉底座（連環跳模式改由踏板顯示）
      if (this.mode !== 'sprint') {
        this.drawStartLilypad3D(ctx, W * 0.5, H * 0.865);
      }

      // 7. 吐舌光束
      const frogH = clamp(H * 0.41, 78, 152);
      if (this.frog.tongue) {
        const tg = this.frog.tongue;
        const p = tg.t / tg.dur;
        const reach = p < 0.45 ? p / 0.45 : 1 - (p - 0.45) / 0.55;
        const tierCfg = FROG_TIERS[this.frog.tier] || FROG_TIERS[1];
        const sx = this.frog.x * W;
        const sy = this.frog.y * H - frogH * (1 - tierCfg.lipYRatio);
        const ex = lerp(sx, tg.tx, reach);
        const ey = lerp(sy, tg.ty, reach);
        ctx.save();
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.fillStyle = '#fda4af';
        ctx.beginPath();
        ctx.arc(ex, ey, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 8. 3D 寫實軟膠厚唇蛙主角
      const fx = this.frog.x * W;
      const fy = this.frog.y * H;
      const jumpLift = this.frog.jumping ? Math.sin(this.frog.jumpProgress * Math.PI) * clamp(H * 0.34, 62, 118) : 0;

      // 葉面柔和接觸陰影
      ctx.save();
      const shScale = clamp(1 - jumpLift / 160, 0.42, 1);
      ctx.fillStyle = 'rgba(8, 30, 18, 0.44)';
      ctx.beginPath();
      ctx.ellipse(fx, fy + 2, frogH * 0.34 * shScale, frogH * 0.1 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 進化光環
      if (this.frog.evoFlash > 0) {
        ctx.save();
        ctx.strokeStyle = `rgba(253, 224, 71, ${this.frog.evoFlash * 0.85})`;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(fx, fy - frogH * 0.48 - jumpLift, frogH * 0.44 + (1.1 - this.frog.evoFlash) * 46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      this.drawFrogSprite(ctx, fx, fy - jumpLift, frogH);

      // 9. 3D 黃金蜻蜓與螢火蟲
      for (const b of this.bugs) this.drawBug3D(ctx, b);

      // 10. 環境光點/花瓣
      this.drawAmbients(ctx, biome);

      // 11. 水珠粒子
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 12. 浮動回饋字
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

    drawStartLilypad3D(ctx, x, y) {
      const w = clamp(this.W * 0.26, 175, 270);
      const h = w * 0.44;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(6, 28, 18, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 6, w * 0.49, h * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();

      const lp = this.sprites.lilypad;
      if (lp && lp.ready) {
        ctx.drawImage(lp.img, -w / 2, -h * 0.54, w, h);
      }
      ctx.restore();
    }

    drawLilypad3D(ctx, pad, aimed) {
      const r = this.getPadRect(pad);
      if (r.w < 12 || pad.alpha <= 0.02) return;
      const oc = OPT_COLORS[pad.idx] || OPT_COLORS[0];

      ctx.save();
      ctx.globalAlpha = pad.alpha;
      ctx.translate(r.x, r.y);

      if (aimed && pad.state === 'normal') {
        ctx.save();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 4.2;
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.ellipse(0, 2, r.rx * 1.05, r.ry * 1.06, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (pad.state === 'correct') {
        ctx.save();
        ctx.strokeStyle = '#86efac';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#4ade80';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.ellipse(0, 2, r.rx * 1.05, r.ry * 1.06, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 水面接觸影
      ctx.fillStyle = 'rgba(5, 24, 16, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 8, r.rx * 0.96, r.ry * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3D 微距露珠荷葉主體
      ctx.save();
      ctx.rotate(pad.rot);
      ctx.scale(pad.flip, 1);
      if (pad.state === 'cracked') ctx.filter = 'grayscale(0.8) brightness(0.65)';
      const lp = this.sprites.lilypad;
      if (lp && lp.ready) {
        ctx.drawImage(lp.img, -r.w / 2, -r.h / 2, r.w, r.h);
      }
      ctx.restore();

      // 黃金晨露閃爍光點（第一幕起加分葉）
      if (this.dewdropPadIdx === pad.idx && pad.state === 'normal') {
        const pulse = 0.72 + Math.sin(this.elapsed * 5) * 0.28;
        ctx.save();
        ctx.translate(r.rx * 0.56, -r.ry * 0.12);
        ctx.fillStyle = `rgba(254, 240, 138, ${pulse * 0.65})`;
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
        ctx.font = '15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('💧', 0, 0);
        ctx.restore();
      }

      // 冒泡鬆動預警（第三幕或蛙王威壓）
      if (this.wobblePadIdx === pad.idx && pad.state === 'normal') {
        ctx.save();
        for (let k = 0; k < 3; k++) {
          const p = ((this.elapsed * 1.4 + k * 0.33) % 1);
          const bx = (k - 1) * r.rx * 0.4;
          const by = r.ry * 0.6 - p * 34;
          ctx.fillStyle = `rgba(224, 242, 254, ${(1 - p) * 0.85})`;
          ctx.beginPath(); ctx.arc(bx, by, 3.5 + p * 3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // 高對比 A/B/C/D 圓牌 + 差異關鍵字磨砂膠囊（懸於荷葉中央略上方，清晰零遮擋）
      const labelTxt = pad.text.length > 9 ? pad.text.slice(0, 8) + '…' : pad.text;
      ctx.font = '900 14px "Noto Sans TC", sans-serif';
      const tw = ctx.measureText(labelTxt).width;
      const pw = Math.min(Math.max(r.w * 0.98, this.W * .205), Math.max(66, tw + 22));
      const ph = 24;
      const pillY = -r.h * 0.34;

      roundRect(ctx, -pw / 2, pillY, pw, ph, 12);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.fill();
      ctx.strokeStyle = aimed ? '#eab308' : oc.rim;
      ctx.lineWidth = aimed ? 2.6 : 2.1;
      ctx.stroke();

      ctx.fillStyle = oc.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelTxt, 0, pillY + ph / 2 + 0.5, pw - 10);

      const badgeY = pillY - 12;
      ctx.fillStyle = oc.badge;
      ctx.beginPath();
      ctx.arc(0, badgeY, 13.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 13px "Noto Sans TC", sans-serif';
      ctx.fillText(pad.label, 0, badgeY + 0.5);

      ctx.restore();
    }

    drawFrogSprite(ctx, x, y, targetH) {
      const tierCfg = FROG_TIERS[this.frog.tier] || FROG_TIERS[1];
      const spriteKey = this.frog.bruised ? 'bruised' : tierCfg.id;
      const entry = this.sprites[spriteKey] || this.sprites.boss;

      const breathe = Math.sin(this.elapsed * 3.2) * 0.024;
      const dizzyWobble = this.frog.dizzyTimer > 0 ? Math.sin(this.elapsed * 22) * 0.06 * (this.frog.dizzyTimer / 1.8) : 0;
      const sx = this.frog.scaleX * (1 + breathe * 0.55);
      const sy = this.frog.scaleY * (1 - breathe * 0.55);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(this.frog.tilt + dizzyWobble);
      ctx.scale(sx, sy);

      // Each pose ends on the same planted feet. Leave aiming and tongue geometry alone.
      const f = this.frog;
      const t = clamp((this.elapsed - (this.poseStart ?? -1)) / .59, 0, 1);
      const moving = !this.motionPreference.matches && !f.bruised && !f.jumping && !f.tongue && t < 1;
      const beat = moving ? Math.sin(Math.PI*t) : 0;
      const bounce = Math.abs(Math.sin(2*Math.PI*t)) * beat;
      if (moving) {
        switch (tierCfg.id) {
          case 'boss': ctx.scale(1+.12*beat,1-.1*beat); break;
          case 'sassy': ctx.rotate(.19*beat); ctx.translate(-8*beat,-5*beat); break;
          case 'darklip': ctx.rotate(.13*beat*Math.sin(t*Math.PI*4)); break;
          case 'cute': ctx.translate(0,-17*bounce); break;
          case 'king': ctx.translate(0,-12*beat); ctx.scale(1+.07*beat,1+.07*beat); break;
          case 'ice': ctx.translate(-15*beat,0); ctx.rotate(-.09*beat); break;
          case 'berry': ctx.rotate(.16*beat*Math.sin(t*Math.PI*2)); ctx.scale(1+.09*beat,1+.04*beat); break;
          case 'spot': ctx.translate(10*beat,-17*beat); ctx.rotate(.16*beat); break;
        }
      }
      const wings = this.sprites['wing' + this.wing];
      if (wings?.ready && this.wing && !f.bruised) {
        const span = targetH * (f.jumping ? 1.38 : 1.72);
        ctx.save();
        ctx.translate(0,-targetH*.46);
        ctx.scale(1-.12*bounce, .84+.15*beat);
        ctx.drawImage(wings.img,-span/2,-span*.57,span,span);
        ctx.restore();
      }

      // 浮力護盾氣泡
      if (this.frog.shield) {
        ctx.save();
        ctx.fillStyle = 'rgba(125, 211, 252, 0.20)';
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.92)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, -targetH * 0.48, targetH * 0.54, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 黃金蛙王聖光背景
      if (tierCfg.id === 'king' && !this.frog.bruised) {
        const halo = ctx.createRadialGradient(0, -targetH * 0.48, 10, 0, -targetH * 0.48, targetH * 0.65);
        halo.addColorStop(0, 'rgba(254, 240, 138, 0.46)');
        halo.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, -targetH * 0.48, targetH * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }

      if (entry && entry.ready) {
        const aspect = entry.img.naturalWidth / entry.img.naturalHeight;
        const dh = targetH;
        const dw = dh * aspect;
        ctx.drawImage(entry.img, -dw / 2, -dh + 4, dw, dh);
      }

      // 暈眩旋轉星星（剛落水腫眼瞬間）
      if (this.frog.bruised && this.frog.dizzyTimer > 0) {
        ctx.fillStyle = '#fde047';
        for (let i = 0; i < 3; i++) {
          const ang = this.elapsed * 5 + (i * Math.PI * 2) / 3;
          const ox = Math.cos(ang) * 28;
          const oy = -targetH - 4 + Math.sin(ang) * 7;
          ctx.beginPath();
          ctx.arc(ox, oy, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    drawBug3D(ctx, b) {
      const bx = b.x * this.W;
      const by = b.y * this.H;
      const dir = b.vx >= 0 ? 1 : -1;
      const bob = Math.sin(this.elapsed * 16 + b.phase) * 2.5;

      ctx.save();
      ctx.translate(bx, by + bob);
      if (b.isFirefly) {
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
        g.addColorStop(0, 'rgba(254, 240, 138, 0.96)');
        g.addColorStop(0.5, 'rgba(250, 204, 21, 0.48)');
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
        // 3D 金色蜻蜓精靈圖
        const df = this.sprites.dragonfly;
        ctx.scale(dir, 1);
        ctx.rotate(Math.sin(this.elapsed * 18 + b.phase) * 0.08);
        if (df && df.ready) {
          const w = 54;
          const h = w * (df.img.naturalHeight / df.img.naturalWidth);
          ctx.shadowColor = 'rgba(253, 224, 71, 0.65)';
          ctx.shadowBlur = 10;
          ctx.drawImage(df.img, -w / 2, -h / 2, w, h);
        }
      }
      ctx.restore();
    }

    drawCrocBoss(ctx) {
      const b = this.boss;
      const bx = b.knockout > 0 ? b.kx : b.x * this.W;
      const by = b.knockout > 0 ? b.ky : b.y * this.H + Math.sin(this.elapsed * 3.5) * 4;
      ctx.save();
      ctx.translate(bx, by);
      if (b.knockout > 0) {
        ctx.rotate(b.krot);
        ctx.globalAlpha = clamp(b.knockout, 0, 1);
      } else {
        ctx.scale(b.dir, 1);
      }
      // 巨鱷潛水陰影身軀
      ctx.fillStyle = b.hpFlash > 0 ? 'rgba(254, 240, 138, 0.78)' : 'rgba(10, 42, 28, 0.72)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 52, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      // 鋸齒背脊
      ctx.fillStyle = b.hpFlash > 0 ? '#fde047' : '#14532d';
      for (let i = -3; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 12 - 5, -2);
        ctx.lineTo(i * 12, -13);
        ctx.lineTo(i * 12 + 5, -2);
        ctx.closePath();
        ctx.fill();
      }
      // 發光金眼
      ctx.fillStyle = '#fde047';
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(28, -5, 4.5, 0, Math.PI * 2);
      ctx.arc(37, -4, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(29, -5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawLotusBud(ctx, l) {
      const lx = l.x * this.W;
      const ly = l.y * this.H + Math.sin(this.elapsed * 3.2 + l.phase) * 4;
      ctx.save();
      ctx.translate(lx, ly);
      const g = ctx.createRadialGradient(0, 0, 3, 0, 0, 26);
      g.addColorStop(0, 'rgba(251, 207, 232, 0.92)');
      g.addColorStop(0.55, 'rgba(244, 114, 182, 0.42)');
      g.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
      ctx.font = '24px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🌸', 0, 0);
      ctx.restore();
    }

    drawSprintTrack(ctx) {
      const lp = this.sprites.lilypad;
      for (let i = 0; i <= this.sprint.total; i++) {
        const r = i / this.sprint.total;
        const px = (0.1 + r * 0.8) * this.W;
        const py = (0.72 - Math.sin(r * Math.PI) * 0.22) * this.H;
        const isCurrent = i === this.sprint.step;
        const isGoal = i === this.sprint.total;
        const w = isGoal ? 104 : 74;
        const h = w * 0.52;
        ctx.save();
        ctx.translate(px, py);
        if (isCurrent || isGoal) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3.5;
          ctx.shadowColor = '#facc15';
          ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.ellipse(0, 2, w * 0.5, h * 0.48, 0, 0, Math.PI * 2); ctx.stroke();
        }
        if (lp && lp.ready) ctx.drawImage(lp.img, -w / 2, -h * 0.48, w, h);
        if (isGoal) {
          ctx.font = this.sprint.chestOpened ? '28px sans-serif' : '26px sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(this.sprint.chestOpened ? '💎' : '🎁', 0, -18);
        }
        ctx.restore();
      }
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
          ctx.fillStyle = 'rgba(251, 207, 232, 0.68)';
          ctx.beginPath();
          ctx.ellipse(ax, ay, a.s, a.s * 0.5, this.elapsed + a.phase, 0, Math.PI * 2);
          ctx.fill();
        } else if (biome.ambient === 'reed') {
          ctx.fillStyle = 'rgba(254, 243, 199, 0.64)';
          ctx.beginPath();
          ctx.arc(ax, ay, a.s * 0.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(224, 242, 254, 0.4)';
          ctx.beginPath();
          ctx.arc(ax, ay, a.s * 0.72, 0, Math.PI * 2);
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

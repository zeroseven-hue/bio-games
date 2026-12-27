/**
 * 極速生物超跑：生態環島大獎賽 BIO-GT — V4.0 賽璐珞全螢幕高架賽道渲染引擎 (renderer.js)
 *  - 真實精繪 WebP 彩繪全景（珊瑚海濱／翡翠雨林／赤金峽谷／極光星穹）＋ 空氣霧化地平線
 *  - 五階段精繪透明車尾立繪（car-tier1..5.webp）＋ 對手跑車（car-rival.webp）＋ 碳纖方向盤（cockpit-wheel.webp）
 *  - 高架跨海景觀公路（兩側立體防撞護欄 ＋ 精繪椰子樹／海岸燈柱立繪 ＋ 外側透出壯闊彩繪山海）
 *  - 流線碳纖跨道拱門龍門架 ＋ 高對比電子路牌（瞄準發光投射光束）
 */
(function (global) {
  'use strict';

  const DEFAULT_W = 1280;
  const DEFAULT_H = 720;
  const LABELS = ['A', 'B', 'C', 'D'];

  const LANE_PALETTE = [
    { main: '#0ea5e9', dark: '#0369a1', glow: 'rgba(14, 165, 233, 0.55)' },
    { main: '#f43f5e', dark: '#be123c', glow: 'rgba(244, 63, 94, 0.55)' },
    { main: '#10b981', dark: '#047857', glow: 'rgba(16, 185, 129, 0.55)' },
    { main: '#f59e0b', dark: '#b45309', glow: 'rgba(245, 158, 11, 0.55)' }
  ];

  const CAR_TIERS = {
    1: { name: '溪谷巡航吉普', icon: '🚙', topKmh: 165, flameColor: '#22d3ee', imgKey: 'car1' },
    2: { name: '疾風敞篷跑車', icon: '🏎️', topKmh: 185, flameColor: '#fb923c', imgKey: 'car2' },
    3: { name: '獵豹碳纖超跑', icon: '⚡', topKmh: 208, flameColor: '#38bdf8', imgKey: 'car3' },
    4: { name: '電漿渦輪概念車', icon: '🔥', topKmh: 232, flameColor: '#a855f7', imgKey: 'car4' },
    5: { name: '黃金聖光磁浮車', icon: '👑', topKmh: 260, flameColor: '#fde047', imgKey: 'car5' }
  };

  const BIOMES = [
    {
      id: 'coral',
      name: '蔚藍珊瑚海濱公路',
      icon: '🏝️',
      bgKey: 'bgCoral',
      mistColor: 'rgba(186, 230, 253, 0.62)',
      seaTop: '#0369a1', seaBot: '#0e7490',
      roadFar: '#475569', roadNear: '#1e293b',
      curbA: '#f97316', curbB: '#f8fafc',
      railTop: '#f8fafc', railPost: '#cbd5e1',
      propKey: 'palm'
    },
    {
      id: 'rainforest',
      name: '翡翠雨林跨谷高架',
      icon: '🌲',
      bgKey: 'bgRainforest',
      mistColor: 'rgba(209, 250, 229, 0.55)',
      seaTop: '#064e3b', seaBot: '#065f46',
      roadFar: '#3f5162', roadNear: '#1f2937',
      curbA: '#eab308', curbB: '#f8fafc',
      railTop: '#ecfdf5', railPost: '#a7f3d0',
      propKey: 'palm'
    },
    {
      id: 'geothermal',
      name: '赤金地熱峽谷大橋',
      icon: '🌋',
      bgKey: 'bgGeothermal',
      mistColor: 'rgba(254, 215, 170, 0.52)',
      seaTop: '#451a03', seaBot: '#7c2d12',
      roadFar: '#44403c', roadNear: '#1c1917',
      curbA: '#ef4444', curbB: '#fef08a',
      railTop: '#fed7aa', railPost: '#fdba74',
      propKey: 'pillar'
    },
    {
      id: 'aurora',
      name: '極光星穹跨海大橋',
      icon: '🌌',
      bgKey: 'bgAurora',
      mistColor: 'rgba(56, 189, 248, 0.34)',
      seaTop: '#0c4a6e', seaBot: '#0f172a',
      roadFar: '#334155', roadNear: '#0f172a',
      curbA: '#22d3ee', curbB: '#f472b6',
      railTop: '#bae6fd', railPost: '#38bdf8',
      propKey: 'pillar'
    }
  ];

  const RIVALS = [
    { name: '赤焰號', emoji: '🐆' },
    { name: '遊隼號', emoji: '🦅' },
    { name: '銀箭號', emoji: '⚡' },
    { name: '暴龍號', emoji: '🦖' }
  ];

  global.BIOGT_BIOMES = BIOMES;
  global.BIOGT_CAR_TIERS = CAR_TIERS;

  const ART_MANIFEST = {
    bgCoral: 'art/bg-coral.webp?v=gt4',
    bgRainforest: 'art/bg-rainforest.webp?v=gt4',
    bgGeothermal: 'art/bg-geothermal.webp?v=gt4',
    bgAurora: 'art/bg-aurora.webp?v=gt4',
    car1: 'art/car-tier1.webp?v=gt4',
    car2: 'art/car-tier2.webp?v=gt4',
    car3: 'art/car-tier3.webp?v=gt4',
    car4: 'art/car-tier4.webp?v=gt4',
    car5: 'art/car-tier5.webp?v=gt4',
    rival: 'art/car-rival.webp?v=gt4',
    wheel: 'art/cockpit-wheel.webp?v=gt4',
    palm: 'art/prop-palm.webp?v=gt4',
    pillar: 'art/prop-pillar.webp?v=gt4'
  };

  class BioGTRenderer {
    constructor(canvas, callbacks = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cb = callbacks;

      this.width = DEFAULT_W;
      this.height = DEFAULT_H;
      this.dpr = 1;

      this.images = {};
      this.preloadAssets();

      this.paused = true;
      this.feverMode = false;
      this.focusTimer = 0;
      this.biomeIdx = 0;
      this.chassis = 'aero';
      this.tier = 1;
      this.hasShield = false;
      this.hasMagnet = false;
      this.turboLevel = 0;
      this.cameraMode = 'chase'; // 'chase' | 'cockpit'

      this.lane = 1;
      this.visualLane = 1;
      this.aimedLane = -1;
      this.wheelAngle = 0;
      this.carRoll = 0;
      this.bankAngle = 0;

      // Gate cruise / commit state
      this.gateZ = 1.0;
      this.gateActive = false;
      this.keywords = ['A', 'B', 'C', 'D'];
      this.committing = false;
      this.commitTargetLane = 1;
      this.commitIsCorrect = false;
      this.commitResolved = false;

      // World motion
      this.time = 0;
      this.speedKmh = 165;
      this.distanceM = 0;
      this.roadOffset = 0;
      this.roadCurve = 0;
      this.targetCurve = 0;
      this.roadPitch = 0;
      this.targetPitch = 0;
      this.curveTimer = 3.2;
      this.pitchTimer = 4.2;
      this.nitroEnergy = 100;
      this.slipstreamBoostTimer = 0;
      this.evoBurstTimer = 0;
      this.draftingRival = null;

      // Juice
      this.hitStop = 0;
      this.shakeTimer = 0;
      this.shakeAmp = 0;
      this.flashAlpha = 0;
      this.flashColor = '#38bdf8';
      this.fovKick = 0;

      this.props = [];
      this.pickups = [];
      this.rivals = [];
      this.particles = [];
      this.popups = [];
      this.chevrons = [0.22, 0.52, 0.82];

      this.pickupTimer = 0.8;
      this.rivalTimer = 1.5;
      this.pointerStartX = null;
      this.lastFrameTime = performance.now();

      this.initWorld();
      this.bindCanvasInput();
      this.resize();
      window.addEventListener('resize', () => this.resize());
      this.loop(performance.now());
    }

    preloadAssets() {
      // Load primary visible assets immediately; remaining biomes/tiers stream smoothly
      const priority = ['bgCoral', 'car1', 'rival', 'palm', 'wheel'];
      const loadKey = (key) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = ART_MANIFEST[key];
        this.images[key] = img;
      };
      priority.forEach(loadKey);
      setTimeout(() => {
        Object.keys(ART_MANIFEST).forEach((k) => {
          if (!this.images[k]) loadKey(k);
        });
      }, 120);
    }

    getImg(key) {
      const img = this.images[key];
      return img && img.complete && img.naturalWidth > 0 ? img : null;
    }

    initWorld() {
      this.props = [];
      for (let i = 0; i < 16; i++) {
        this.props.push({
          z: (i / 16) * 0.94 + 0.04,
          side: i % 2 === 0 ? -1 : 1,
          scale: 0.92 + (i % 3) * 0.1
        });
      }
      this.rivals = [
        this.createRival(0.46, 0),
        this.createRival(0.8, 3)
      ];
      this.pickups = [
        { z: 0.58, lane: 2, type: 'orb', collected: false }
      ];
    }

    createRival(zStart = 1.0, laneOverride = null) {
      const meta = RIVALS[Math.floor(Math.random() * RIVALS.length)];
      return {
        z: zStart,
        lane: laneOverride !== null ? laneOverride : Math.floor(Math.random() * 4),
        speedFactor: 0.36 + Math.random() * 0.18,
        overtaken: false,
        ...meta
      };
    }

    resize() {
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(320, window.innerHeight);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    // ---------- 對外 API ----------
    setPaused(val) {
      this.paused = !!val;
      if (!this.paused) this.lastFrameTime = performance.now();
    }

    setBiome(idx) {
      this.biomeIdx = Math.max(0, Math.min(BIOMES.length - 1, idx | 0));
    }

    setCarState({ tier, chassis, hasShield, hasMagnet, turboLevel } = {}) {
      if (tier !== undefined) this.tier = Math.max(1, Math.min(5, tier));
      if (chassis !== undefined) this.chassis = chassis === 'safari' ? 'safari' : 'aero';
      if (hasShield !== undefined) this.hasShield = !!hasShield;
      if (hasMagnet !== undefined) this.hasMagnet = !!hasMagnet;
      if (turboLevel !== undefined) this.turboLevel = Math.max(0, turboLevel | 0);
    }

    triggerEvolutionBurst() {
      this.evoBurstTimer = 0.9;
      this.fovKick = 0.85;
      this.flash('#fde047', 0.28);
      const cx = this.getPlayerScreenX();
      const cy = this.getPlayerScreenY() - 36;
      for (let i = 0; i < 32; i++) {
        const ang = (Math.PI * 2 * i) / 32;
        const spd = 130 + Math.random() * 210;
        this.particles.push({
          x: cx, y: cy,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 50,
          r: 3.5 + Math.random() * 4.5,
          life: 0.65 + Math.random() * 0.28, maxLife: 0.93,
          color: i % 2 === 0 ? '#fde047' : '#38bdf8'
        });
      }
    }

    setCameraMode(mode) {
      this.cameraMode = mode === 'cockpit' ? 'cockpit' : 'chase';
      return this.cameraMode;
    }

    toggleCameraMode() {
      return this.setCameraMode(this.cameraMode === 'chase' ? 'cockpit' : 'chase');
    }

    prepareQuestion(keywords = ['A', 'B', 'C', 'D']) {
      this.keywords = keywords.slice(0, 4);
      this.gateZ = 0.94;
      this.gateActive = true;
      this.committing = false;
      this.commitResolved = false;
      this.aimedLane = -1;
      this.nitroEnergy = 100;
    }

    setLane(idx, userAction = false) {
      const next = Math.max(0, Math.min(3, idx));
      if (next !== this.lane) {
        this.lane = next;
        this.carRoll = (next > this.visualLane ? 1 : -1) * 0.13;
        if (userAction && this.cb.onLaneSwitch) this.cb.onLaneSwitch(next);
        this.spawnDriftSparks(next > this.visualLane ? -1 : 1, 8);
      }
      this.aimedLane = next;
      if (this.cb.onHoverLane) this.cb.onHoverLane(next);
    }

    getLane() { return this.lane; }
    getSpeed() { return Math.round(this.speedKmh); }
    getDistance() { return Math.floor(this.distanceM); }
    getNitroEnergy() { return Math.round(this.nitroEnergy); }
    isNitroActive() { return this.committing || this.feverMode || this.slipstreamBoostTimer > 0; }

    activateFocusSlow(sec = 4.5) {
      this.focusTimer = Math.max(this.focusTimer, sec);
      this.flash('#38bdf8', 0.18);
      this.spawnPopup('⏳ 煞車凝神', this.width * 0.5, this.height * 0.34, '#38bdf8');
    }

    isFocusSlow() { return this.focusTimer > 0; }

    startFeverMode() {
      this.feverMode = true;
      this.gateActive = false;
      this.committing = false;
      this.fovKick = 1.0;
      this.nitroEnergy = 100;
      this.flash('#fbbf24', 0.32);
      this.pickups = [];
      for (let i = 0; i < 12; i++) {
        this.pickups.push({
          z: 0.22 + i * 0.08,
          lane: Math.floor(Math.random() * 4),
          type: i === 6 ? 'shield' : 'orb',
          collected: false
        });
      }
    }

    stopFeverMode() { this.feverMode = false; }

    commitLane(laneIdx, isCorrect) {
      if (this.committing) return;
      this.setLane(laneIdx, false);
      this.committing = true;
      this.commitTargetLane = laneIdx;
      this.commitIsCorrect = !!isCorrect;
      this.commitResolved = false;
      this.gateActive = true;
      this.fovKick = 1.0;
      this.nitroEnergy = 42;
      if (this.cb.onBoostStart) this.cb.onBoostStart();
    }

    flash(color, alpha = 0.24) {
      this.flashColor = color;
      this.flashAlpha = Math.max(this.flashAlpha, alpha);
    }

    shake(amp = 8, duration = 0.32) {
      this.shakeAmp = Math.max(this.shakeAmp, amp);
      this.shakeTimer = Math.max(this.shakeTimer, duration);
    }

    spawnPopup(text, x, y, color = '#38bdf8') {
      this.popups.push({ text, x, y, vy: -48, life: 0.92, maxLife: 0.92, color });
    }

    spawnDriftSparks(dir, count = 8) {
      if (this.cameraMode !== 'chase') return;
      const cx = this.getPlayerScreenX();
      const cy = this.getPlayerScreenY() + 10;
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 60,
          y: cy + Math.random() * 8,
          vx: dir * (78 + Math.random() * 140),
          vy: -20 - Math.random() * 68,
          r: 2.2 + Math.random() * 3.2,
          life: 0.34 + Math.random() * 0.18, maxLife: 0.52,
          color: i % 3 === 0 ? '#ffffff' : (Math.random() < 0.5 ? '#fde047' : '#38bdf8')
        });
      }
    }

    spawnGateShatter(laneIdx, isCorrect) {
      const horizonY = this.getHorizonY();
      const pr = this.project(0.24, this.width, this.height, horizonY);
      const laneW = (pr.roadHalfW * 2) / 4;
      const gx = pr.centerX - pr.roadHalfW + laneW * (laneIdx + 0.5);
      const gy = pr.y - 60;
      const color = isCorrect ? LANE_PALETTE[laneIdx].main : '#ef4444';
      for (let i = 0; i < (isCorrect ? 34 : 22); i++) {
        const ang = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.35;
        const spd = 120 + Math.random() * 300;
        this.particles.push({
          x: gx, y: gy,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 70,
          r: 3.5 + Math.random() * 5.2,
          life: 0.58 + Math.random() * 0.28, maxLife: 0.86,
          color: i % 3 === 0 ? '#ffffff' : (i % 3 === 1 ? '#fde047' : color)
        });
      }
    }

    bindCanvasInput() {
      const getLaneFromClientX = (clientX) => {
        const rect = this.canvas.getBoundingClientRect();
        const relX = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        return Math.min(3, Math.floor(relX * 4));
      };
      this.canvas.addEventListener('pointerdown', (e) => {
        if (this.cb.onFirstGesture) this.cb.onFirstGesture();
        this.pointerStartX = e.clientX;
      });
      this.canvas.addEventListener('pointerup', (e) => {
        if (this.pointerStartX === null) return;
        const dx = e.clientX - this.pointerStartX;
        this.pointerStartX = null;
        if (this.paused) return;
        if (Math.abs(dx) > 34) {
          this.setLane(this.lane + (dx > 0 ? 1 : -1), true);
          return;
        }
        const clickedLane = getLaneFromClientX(e.clientX);
        if (this.feverMode) this.setLane(clickedLane, true);
        else if (this.gateActive && !this.committing) {
          this.setLane(clickedLane, true);
          if (this.cb.onCommitLane) this.cb.onCommitLane(clickedLane);
        }
      });
      this.canvas.addEventListener('pointermove', (e) => {
        if (this.paused || this.feverMode || this.committing || e.pointerType !== 'mouse') return;
        const hovered = getLaneFromClientX(e.clientX);
        if (hovered !== this.aimedLane) {
          this.aimedLane = hovered;
          if (this.cb.onHoverLane) this.cb.onHoverLane(hovered);
        }
      });
    }

    loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;
      if (!this.paused) {
        if (this.hitStop > 0) this.hitStop = Math.max(0, this.hitStop - dt);
        else this.update(dt);
      } else {
        // Gentle idle horizon motion even before launch so the title backdrop feels alive!
        this.time += dt * 0.6;
        this.roadOffset = (this.roadOffset + dt * 0.14) % 1;
      }
      this.draw();
      requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
      this.time += dt;
      if (this.focusTimer > 0) this.focusTimer = Math.max(0, this.focusTimer - dt);
      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);
      if (this.slipstreamBoostTimer > 0) this.slipstreamBoostTimer = Math.max(0, this.slipstreamBoostTimer - dt);
      if (this.evoBurstTimer > 0) this.evoBurstTimer = Math.max(0, this.evoBurstTimer - dt);
      this.fovKick = Math.max(0, this.fovKick - dt * 1.85);

      const slowFactor = this.focusTimer > 0 ? 0.42 : 1.0;
      const tMeta = CAR_TIERS[this.tier] || CAR_TIERS[1];

      let targetSpeed = tMeta.topKmh + this.turboLevel * 8;
      if (this.slipstreamBoostTimer > 0) targetSpeed += 35;
      if (this.feverMode) targetSpeed = Math.max(305, targetSpeed + 65);
      else if (this.committing) targetSpeed = Math.max(335, targetSpeed + 85);
      else if (this.focusTimer > 0) targetSpeed = 88;
      this.speedKmh += (targetSpeed - this.speedKmh) * Math.min(1, dt * 7);

      const worldStep = dt * (this.speedKmh / 205) * slowFactor;
      this.roadOffset = (this.roadOffset + worldStep * 2.55) % 1;
      this.distanceM += (this.speedKmh / 3.6) * dt * slowFactor;
      if (!this.committing) this.nitroEnergy = Math.min(100, this.nitroEnergy + dt * 18);

      this.chevrons = this.chevrons.map((z) => {
        const nz = z - worldStep * 0.9;
        return nz < 0.05 ? nz + 0.9 : nz;
      });

      this.curveTimer -= dt;
      if (this.curveTimer <= 0) {
        this.targetCurve = (Math.random() - 0.5) * 1.1;
        this.curveTimer = 3.2 + Math.random() * 2.8;
      }
      this.roadCurve += (this.targetCurve - this.roadCurve) * dt * 0.9;

      this.pitchTimer -= dt;
      if (this.pitchTimer <= 0) {
        this.targetPitch = (Math.random() - 0.45) * 0.45;
        this.pitchTimer = 4.0 + Math.random() * 2.5;
      }
      this.roadPitch += (this.targetPitch - this.roadPitch) * dt * 0.65;

      const laneDiff = this.lane - this.visualLane;
      this.visualLane += laneDiff * Math.min(1, dt * 12);
      this.carRoll += (laneDiff * 0.14 + this.roadCurve * 0.035 - this.carRoll) * Math.min(1, dt * 11);
      this.wheelAngle += (laneDiff * 44 + this.roadCurve * 15 - this.wheelAngle) * Math.min(1, dt * 13);
      this.bankAngle += (-laneDiff * 0.014 - this.roadCurve * 0.012 - this.bankAngle) * Math.min(1, dt * 6);

      if (this.committing) {
        this.gateZ -= dt * 2.05;
        if (this.gateZ <= 0.08 && !this.commitResolved) {
          this.commitResolved = true;
          this.gateActive = false;
          this.committing = false;
          this.hitStop = 0.045;
          this.spawnGateShatter(this.commitTargetLane, this.commitIsCorrect);
          if (this.commitIsCorrect) {
            this.flash('#10b981', 0.24);
            this.spawnPopup('💥 極速突破!', this.getPlayerScreenX(), this.height * 0.3, '#34d399');
          } else {
            this.flash('#ef4444', 0.34);
            this.shake(11, 0.36);
            this.spawnPopup('⚠️ 撞擊閉鎖龍門', this.getPlayerScreenX(), this.height * 0.3, '#fb7185');
          }
          if (this.cb.onCommitImpact) this.cb.onCommitImpact(this.commitTargetLane, this.commitIsCorrect);
        }
      } else if (this.gateActive) {
        const cruiseZ = 0.36;
        if (this.gateZ > cruiseZ) this.gateZ = Math.max(cruiseZ, this.gateZ - worldStep * 1.25);
        else this.gateZ = cruiseZ + Math.sin(this.time * 2.1) * 0.01;
      }

      for (const p of this.props) {
        p.z -= worldStep * 1.04;
        if (p.z < 0.02) {
          p.z += 0.96;
          p.side = Math.random() < 0.5 ? -1 : 1;
          p.scale = 0.88 + Math.random() * 0.24;
        }
      }

      this.pickupTimer -= dt;
      if (this.pickupTimer <= 0) {
        this.pickupTimer = this.feverMode ? 0.3 : 1.5;
        if (this.pickups.length < (this.feverMode ? 14 : 6)) {
          this.pickups.push({
            z: 0.96,
            lane: Math.floor(Math.random() * 4),
            type: Math.random() < (this.feverMode ? 0.14 : 0.12) ? 'shield' : 'orb',
            collected: false
          });
        }
      }
      const magnetRange = this.hasMagnet || this.chassis === 'aero' ? 1.15 : 0.58;
      for (const pk of this.pickups) {
        pk.z -= worldStep * 0.98;
        if (!pk.collected && pk.z <= 0.16 && pk.z >= 0.0) {
          if (Math.abs(pk.lane - this.visualLane) < magnetRange) {
            pk.collected = true;
            this.spawnPopup(
              pk.type === 'shield' ? '🛡️ +護盾' : (this.feverMode ? '✨ +30' : '⚡ +晶球'),
              this.getPlayerScreenX(),
              this.getPlayerScreenY() - 62,
              pk.type === 'shield' ? '#38bdf8' : '#fde047'
            );
            if (this.cb.onPickup) this.cb.onPickup({ type: pk.type, isFever: this.feverMode });
          }
        }
      }
      this.pickups = this.pickups.filter((pk) => !pk.collected && pk.z > -0.05);

      this.rivalTimer -= dt;
      if (this.rivalTimer <= 0 && this.rivals.length < (this.feverMode ? 4 : 2)) {
        this.rivalTimer = this.feverMode ? 1.1 : 2.6;
        this.rivals.push(this.createRival(0.96));
      }
      this.draftingRival = null;
      for (const r of this.rivals) {
        r.z -= worldStep * (this.feverMode ? 0.88 : r.speedFactor);
        if (r.z > 0.14 && r.z < 0.44 && Math.abs(r.lane - this.visualLane) < 0.85) {
          this.draftingRival = r;
        }
        if (!r.overtaken && r.z < 0.14 && r.z > 0.0) {
          const gap = Math.abs(r.lane - this.visualLane);
          if (gap <= 1.25 && gap >= 0.3) {
            r.overtaken = true;
            this.slipstreamBoostTimer = 0.85;
            this.fovKick = Math.max(this.fovKick, 0.55);
            this.spawnDriftSparks(r.lane > this.visualLane ? 1 : -1, 10);
            this.spawnPopup(`💨 尾流超車 ${r.name}!`, this.getPlayerScreenX(), this.getPlayerScreenY() - 88, '#fb923c');
            if (this.cb.onSlipstreamOvertake) this.cb.onSlipstreamOvertake(r.name, this.feverMode);
          }
        }
      }
      this.rivals = this.rivals.filter((r) => r.z > -0.08);

      for (const pt of this.particles) {
        pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 320 * dt; pt.life -= dt;
      }
      this.particles = this.particles.filter((pt) => pt.life > 0);
      for (const pop of this.popups) { pop.y += pop.vy * dt; pop.life -= dt; }
      this.popups = this.popups.filter((pop) => pop.life > 0);
    }

    // ---------- 透視投影（高架景觀公路比例） ----------
    getHorizonY() {
      return this.height * 0.49 + this.roadPitch * this.height * 0.045;
    }

    getPlayerScreenY() {
      if (this.width < 640) return this.height * 0.655;
      return this.height * 0.725;
    }

    project(z, w, h, horizonY) {
      const p = Math.pow(1 - Math.max(0, Math.min(1, z)), 2.25);
      const hillBump = Math.sin(z * Math.PI) * this.roadPitch * h * 0.032;
      const y = horizonY + p * (h - horizonY) + hillBump;
      const roadHalfW = w * (0.048 + p * 0.46) * (1 + this.fovKick * 0.05 * p);
      const curveShift = this.roadCurve * w * 0.2 * z * z;
      const playerShift = -(this.visualLane - 1.5) * roadHalfW * 0.14 * p;
      const centerX = w * 0.5 + curveShift + playerShift;
      return { y, roadHalfW, centerX, p };
    }

    getPlayerScreenX() {
      const pr = this.project(0.11, this.width, this.height, this.getHorizonY());
      const laneW = (pr.roadHalfW * 2) / 4;
      return pr.centerX - pr.roadHalfW + laneW * (this.visualLane + 0.5);
    }

    // ---------- 主繪製流程 ----------
    draw() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const horizonY = this.getHorizonY();
      const biome = BIOMES[this.biomeIdx] || BIOMES[0];

      ctx.save();
      if (this.shakeTimer > 0) {
        const s = this.shakeAmp * (this.shakeTimer / 0.36);
        ctx.translate((Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 1.4);
      }

      // 1. Anime Cel-Shaded Panorama Sky & Ocean/Canyon Flank
      this.drawPanoramaBackdrop(ctx, w, h, horizonY, biome);

      // 2. Banking Highway Group
      ctx.save();
      ctx.translate(w * 0.5, horizonY);
      ctx.rotate(this.bankAngle);
      ctx.translate(-w * 0.5, -horizonY);

      this.drawViaductHighway(ctx, w, h, horizonY, biome);

      // Props along viaduct flanks (palm trees / coastal light pylons)
      const sortedProps = this.props.slice().sort((a, b) => b.z - a.z);
      for (const prop of sortedProps) {
        if (prop.z < 0.03 || prop.z > 0.94) continue;
        const pr = this.project(prop.z, w, h, horizonY);
        const x = pr.centerX + prop.side * pr.roadHalfW * 1.32;
        this.drawRoadsideProp(ctx, x, pr.y, pr.p, prop.scale, prop.side, biome.propKey);
      }

      if (this.draftingRival && this.cameraMode === 'chase') {
        this.drawSlipstreamArc(ctx, this.draftingRival, w, h, horizonY);
      }

      const sortedRivals = this.rivals.slice().sort((a, b) => b.z - a.z);
      for (const r of sortedRivals) {
        if (r.z > 0.06 && r.z < 0.94) this.drawRivalCar(ctx, r, w, h, horizonY);
      }

      const sortedPickups = this.pickups.slice().sort((a, b) => b.z - a.z);
      for (const pk of sortedPickups) {
        if (pk.z > 0.05 && pk.z < 0.94) this.drawPickup(ctx, pk, w, h, horizonY);
      }

      ctx.restore();

      // 3. Level Expressway Arch Gantry (always crisp horizontal text)
      if (this.gateActive && this.gateZ > 0.03 && this.gateZ < 0.95) {
        this.drawArchGantry(ctx, this.gateZ, w, h, horizonY);
      }

      // 4. Evolution Burst Ring
      if (this.evoBurstTimer > 0) {
        const prog = 1 - this.evoBurstTimer / 0.9;
        const cx = this.getPlayerScreenX();
        const cy = this.getPlayerScreenY() - 26;
        ctx.save();
        ctx.strokeStyle = hexToRgba('#fde047', (1 - prog) * 0.92);
        ctx.lineWidth = 7 * (1 - prog) + 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 48 + prog * 185, 24 + prog * 95, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Player Supercar Sprite OR Carbon Cockpit Wheel
      if (this.cameraMode === 'chase') this.drawPlayerCarSprite(ctx, w, h);
      else this.drawCockpitSprite(ctx, w, h);

      // 6. Nitro / Fever Speed Lines
      if (this.committing || this.feverMode || this.slipstreamBoostTimer > 0) {
        this.drawSpeedLines(ctx, w, h);
      }

      this.drawParticles(ctx);
      this.drawPopups(ctx);

      if (this.flashAlpha > 0.01) {
        ctx.fillStyle = hexToRgba(this.flashColor, this.flashAlpha);
        ctx.fillRect(0, 0, w, h);
      }

      ctx.restore();
    }

    drawPanoramaBackdrop(ctx, w, h, horizonY, biome) {
      const img = this.getImg(biome.bgKey);
      const skyH = horizonY + 18;
      if (img) {
        const drawW = w * 1.18;
        const scale = Math.max(drawW / img.naturalWidth, skyH / img.naturalHeight);
        const sw = img.naturalWidth * scale;
        const sh = img.naturalHeight * scale;
        const shiftX = -this.roadCurve * (w * 0.08);
        ctx.drawImage(img, (w - sw) * 0.5 + shiftX, horizonY - sh + 28, sw, sh);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, skyH);
        g.addColorStop(0, '#0284c7'); g.addColorStop(1, '#bae6fd');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, skyH);
      }

      // Lower flank ocean / canyon gradient beneath the elevated viaduct highway
      const flankGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      if (this.feverMode) {
        flankGrad.addColorStop(0, '#f59e0b');
        flankGrad.addColorStop(1, '#78350f');
      } else {
        flankGrad.addColorStop(0, biome.seaTop);
        flankGrad.addColorStop(1, biome.seaBot);
      }
      ctx.fillStyle = flankGrad;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Subtle animated water / mist shimmer lines (far softer than harsh stripes)
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 12; i++) {
        const ry = horizonY + Math.pow(i / 12, 1.8) * (h - horizonY);
        const rx = ((i * 197 + this.time * 24 * (i % 2 ? 1 : -0.6)) % (w + 180)) - 90;
        ctx.fillRect(rx, ry, 75 + (i % 3) * 42, 2 + (i / 12) * 2.5);
      }
      ctx.restore();

      // Atmospheric Horizon Haze blending sky seamlessly into the highway vanishing point
      const mist = ctx.createLinearGradient(0, horizonY - 46, 0, horizonY + 42);
      mist.addColorStop(0, 'rgba(255,255,255,0)');
      mist.addColorStop(0.5, this.feverMode ? 'rgba(254, 240, 138, 0.58)' : biome.mistColor);
      mist.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, horizonY - 46, w, 88);
    }

    drawViaductHighway(ctx, w, h, horizonY, biome) {
      const slices = 48;
      for (let i = slices - 1; i >= 0; i--) {
        const z1 = (i + 1) / slices;
        const z2 = i / slices;
        const p1 = this.project(z1, w, h, horizonY);
        const p2 = this.project(z2, w, h, horizonY);
        const band = Math.floor(z1 * 14 + this.roadOffset * 2);
        const alt = band % 2 === 0;

        // Concrete viaduct outer parapet wall
        const par1 = p1.roadHalfW * 1.16;
        const par2 = p2.roadHalfW * 1.16;
        ctx.fillStyle = alt ? '#e2e8f0' : '#cbd5e1';
        drawQuad(ctx, p1.centerX - par1, p1.centerX + par1, p1.y, p2.centerX - par2, p2.centerX + par2, p2.y);

        // Rumble curb strip
        const c1 = p1.roadHalfW * 1.07;
        const c2 = p2.roadHalfW * 1.07;
        ctx.fillStyle = this.feverMode
          ? (alt ? '#fef08a' : '#f97316')
          : (alt ? biome.curbA : biome.curbB);
        drawQuad(ctx, p1.centerX - c1, p1.centerX + c1, p1.y, p2.centerX - c2, p2.centerX + c2, p2.y);

        // Smooth perspective-shaded asphalt road (subtle texture variation, NO jarring stripes)
        const shade = Math.round(30 + (1 - p2.p) * 34 + (alt ? 5 : 0));
        ctx.fillStyle = this.feverMode
          ? (alt ? '#451a03' : '#572207')
          : `rgb(${shade}, ${shade + 10}, ${shade + 22})`;
        drawQuad(ctx, p1.centerX - p1.roadHalfW, p1.centerX + p1.roadHalfW, p1.y, p2.centerX - p2.roadHalfW, p2.centerX + p2.roadHalfW, p2.y);

        // Sleek guardrail posts on viaduct edge
        if (i % 5 === 0 && p2.p > 0.06) {
          const postH = Math.max(4, p2.p * 24);
          const postW = Math.max(2, p2.p * 5);
          ctx.fillStyle = biome.railPost;
          ctx.fillRect(p2.centerX - par2, p2.y - postH, postW, postH);
          ctx.fillRect(p2.centerX + par2 - postW, p2.y - postH, postW, postH);
          ctx.fillStyle = this.feverMode ? '#fde047' : '#fb923c';
          ctx.fillRect(p2.centerX - par2, p2.y - postH, postW, Math.max(2, postH * 0.28));
          ctx.fillRect(p2.centerX + par2 - postW, p2.y - postH, postW, Math.max(2, postH * 0.28));
        }

        // Active lane guidance glow ribbon
        const activeLane = this.aimedLane >= 0 ? this.aimedLane : this.lane;
        const lw1 = (p1.roadHalfW * 2) / 4;
        const lw2 = (p2.roadHalfW * 2) / 4;
        ctx.fillStyle = hexToRgba(LANE_PALETTE[activeLane].main, this.committing ? 0.34 : 0.16);
        drawQuad(
          ctx,
          p1.centerX - p1.roadHalfW + lw1 * activeLane,
          p1.centerX - p1.roadHalfW + lw1 * (activeLane + 1),
          p1.y,
          p2.centerX - p2.roadHalfW + lw2 * activeLane,
          p2.centerX - p2.roadHalfW + lw2 * (activeLane + 1),
          p2.y
        );

        // Crisp highway dashed lane dividers
        if (alt) {
          ctx.fillStyle = this.feverMode ? 'rgba(254,240,138,0.85)' : 'rgba(255,255,255,0.72)';
          for (let l = 1; l <= 3; l++) {
            const x1 = p1.centerX - p1.roadHalfW + lw1 * l;
            const x2 = p2.centerX - p2.roadHalfW + lw2 * l;
            const d1 = Math.max(1, p1.roadHalfW * 0.011);
            const d2 = Math.max(1.4, p2.roadHalfW * 0.012);
            drawQuad(ctx, x1 - d1, x1 + d1, p1.y, x2 - d2, x2 + d2, p2.y);
          }
        }
      }

      // Scrolling forward speed chevrons inside active lane
      const activeLane = this.aimedLane >= 0 ? this.aimedLane : this.lane;
      for (const cz of this.chevrons) {
        if (cz < 0.1 || cz > 0.88) continue;
        const pr = this.project(cz, w, h, horizonY);
        const lw = (pr.roadHalfW * 2) / 4;
        const lx = pr.centerX - pr.roadHalfW + lw * (activeLane + 0.5);
        const cw = lw * 0.25;
        const ch = Math.max(4, pr.p * 14);
        ctx.save();
        ctx.strokeStyle = this.feverMode ? 'rgba(254,240,138,0.78)' : 'rgba(255,255,255,0.48)';
        ctx.lineWidth = Math.max(2, pr.p * 4);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(lx - cw, pr.y + ch * 0.45);
        ctx.lineTo(lx, pr.y - ch * 0.45);
        ctx.lineTo(lx + cw, pr.y + ch * 0.45);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawRoadsideProp(ctx, x, y, p, scale, side, key) {
      const img = this.getImg(key);
      if (!img) return;
      const drawH = (26 + p * 185) * scale;
      const drawW = drawH * (img.naturalWidth / img.naturalHeight);
      ctx.save();
      ctx.translate(x, y + 6);
      if (side === 1 && key === 'palm') ctx.scale(-1, 1);
      ctx.globalAlpha = Math.min(1, 0.35 + p * 1.4);
      ctx.drawImage(img, -drawW * 0.5, -drawH, drawW, drawH);
      ctx.restore();
    }

    drawSlipstreamArc(ctx, rival, w, h, horizonY) {
      const pr = this.project(rival.z, w, h, horizonY);
      const laneW = (pr.roadHalfW * 2) / 4;
      const rx = pr.centerX - pr.roadHalfW + laneW * (rival.lane + 0.5);
      const px = this.getPlayerScreenX();
      const py = this.getPlayerScreenY();
      ctx.save();
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.72)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([12, 8]);
      ctx.lineDashOffset = -this.time * 95;
      ctx.beginPath();
      ctx.moveTo(rx - 18, pr.y - 10);
      ctx.quadraticCurveTo((rx + px) * 0.5 - 24, (pr.y + py) * 0.5, px - 28, py - 10);
      ctx.moveTo(rx + 18, pr.y - 10);
      ctx.quadraticCurveTo((rx + px) * 0.5 + 24, (pr.y + py) * 0.5, px + 28, py - 10);
      ctx.stroke();
      ctx.restore();
    }

    drawPickup(ctx, pk, w, h, horizonY) {
      const pr = this.project(pk.z, w, h, horizonY);
      const lw = (pr.roadHalfW * 2) / 4;
      const cx = pr.centerX - pr.roadHalfW + lw * (pk.lane + 0.5);
      const r = Math.max(8, Math.min(24, lw * 0.2));
      const cy = pr.y - r * 1.45 + Math.sin(this.time * 6 + pk.lane) * (r * 0.24);
      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 23, 0.34)';
      ctx.beginPath(); ctx.ellipse(cx, pr.y - 2, r * 0.9, r * 0.24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = pk.type === 'shield' ? 'rgba(56,189,248,0.9)' : 'rgba(250,204,21,0.95)';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(cx, cy, r * 1.32, r * 0.48, this.time * 3 + pk.lane, 0, Math.PI * 2); ctx.stroke();
      const grad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
      if (pk.type === 'shield') {
        grad.addColorStop(0, '#f0f9ff'); grad.addColorStop(0.55, '#38bdf8'); grad.addColorStop(1, '#0369a1');
      } else {
        grad.addColorStop(0, '#fef9c3'); grad.addColorStop(0.55, '#facc15'); grad.addColorStop(1, '#ea580c');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 0.78, cy);
      ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r * 0.78, cy);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 1.8; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      ctx.restore();
    }

    drawRivalCar(ctx, r, w, h, horizonY) {
      const pr = this.project(r.z, w, h, horizonY);
      const lw = (pr.roadHalfW * 2) / 4;
      const cx = pr.centerX - pr.roadHalfW + lw * (r.lane + 0.5);
      const cw = Math.max(24, lw * 0.66);
      const img = this.getImg('rival');
      const ch = img ? cw * (img.naturalHeight / img.naturalWidth) : cw * 0.58;
      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 23, 0.48)';
      ctx.beginPath(); ctx.ellipse(cx, pr.y + 2, cw * 0.48, Math.max(3, ch * 0.14), 0, 0, Math.PI * 2); ctx.fill();
      if (img) ctx.drawImage(img, cx - cw * 0.5, pr.y - ch + 4, cw, ch);
      if (cw > 46) {
        const label = `${r.emoji} ${r.name}`;
        ctx.font = `800 ${Math.max(10, Math.min(13, cw * 0.15))}px "Noto Sans TC", sans-serif`;
        const tw = Math.max(58, ctx.measureText(label).width + 14);
        ctx.fillStyle = 'rgba(15,23,42,0.82)';
        roundRect(ctx, cx - tw / 2, pr.y - ch - 20, tw, 18, 9);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(label, cx, pr.y - ch - 11);
      }
      ctx.restore();
    }

    // ---------- 弧形碳纖跨道拱門龍門架 ＋ 深色高對比電子路牌 ----------
    drawArchGantry(ctx, z, w, h, horizonY) {
      const pr = this.project(z, w, h, horizonY);
      const totalW = pr.roadHalfW * 2;
      const laneW = totalW / 4;
      const signH = Math.max(34, Math.min(58, totalW * 0.088));
      const legH = signH * 2.1;
      const topY = pr.y - legH;
      const activeLane = this.aimedLane >= 0 ? this.aimedLane : this.lane;

      ctx.save();
      // Sleek curved truss arch behind signs
      const leftX = pr.centerX - pr.roadHalfW - Math.max(8, totalW * 0.025);
      const rightX = pr.centerX + pr.roadHalfW + Math.max(8, totalW * 0.025);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(5, totalW * 0.014);
      ctx.beginPath();
      ctx.moveTo(leftX, pr.y + 4);
      ctx.quadraticCurveTo(pr.centerX, topY - signH * 0.85, rightX, pr.y + 4);
      ctx.stroke();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(leftX + 2, topY + 2);
      ctx.lineTo(rightX - 2, topY + 2);
      ctx.stroke();

      for (let i = 0; i < 4; i++) {
        const pal = LANE_PALETTE[i];
        const x = pr.centerX - pr.roadHalfW + laneW * i + 3;
        const gw = Math.max(16, laneW - 6);
        const isAimed = i === activeLane;

        // Soft spotlight column onto aimed lane
        if (isAimed) {
          const beam = ctx.createLinearGradient(0, topY + signH, 0, pr.y);
          beam.addColorStop(0, hexToRgba(pal.main, 0.34));
          beam.addColorStop(1, hexToRgba(pal.main, 0.04));
          ctx.fillStyle = beam;
          ctx.fillRect(x + 2, topY + signH, gw - 4, legH - signH);
        }

        // Sleek dark-slate electronic highway sign panel
        ctx.fillStyle = isAimed ? pal.main : 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = isAimed ? '#fef08a' : pal.main;
        ctx.lineWidth = isAimed ? 3 : 2;
        if (isAimed) { ctx.shadowColor = pal.glow; ctx.shadowBlur = 18; }
        roundRect(ctx, x, topY, gw, signH, Math.max(7, signH * 0.22));
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Letter badge
        const br = Math.max(9, Math.min(16, signH * 0.3));
        const bx = x + br + 6;
        const by = topY + signH * 0.5;
        ctx.fillStyle = isAimed ? '#ffffff' : pal.main;
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
        ctx.font = `900 ${Math.round(br * 1.15)}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = isAimed ? pal.dark : '#ffffff';
        ctx.fillText(LABELS[i], bx, by + 0.5);

        const kw = this.keywords[i] || LABELS[i];
        const availW = gw - br * 2 - 14;
        if (availW > 18) {
          const fs = Math.max(11, Math.min(16, Math.round(signH * 0.36)));
          ctx.font = `900 ${fs}px "Noto Sans TC", sans-serif`;
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(kw, bx + br + 6, by + 0.5, availW);
        }
      }
      ctx.restore();
    }

    // ---------- 精繪 5 階超跑立繪渲染 ----------
    drawPlayerCarSprite(ctx, w, h) {
      const tMeta = CAR_TIERS[this.tier] || CAR_TIERS[1];
      const img = this.getImg(tMeta.imgKey) || this.getImg('car1');
      const cx = this.getPlayerScreenX();
      const hoverFloat = this.tier === 5 ? Math.sin(this.time * 6) * 6 : 0;
      const cy = this.getPlayerScreenY() + hoverFloat + Math.sin(this.time * 18) * (this.committing ? 2 : 0.6);
      const targetW = this.width < 640
        ? Math.max(112, Math.min(168, w * 0.36))
        : Math.max(135, Math.min(235, w * 0.195));
      const targetH = img ? targetW * (img.naturalHeight / img.naturalWidth) : targetW * 0.68;
      const boostActive = this.committing || this.feverMode || this.slipstreamBoostTimer > 0;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.carRoll);

      // Ground contact shadow / Tier 5 golden levitation rings
      if (this.tier === 5) {
        const pulse = (this.time * 2.4) % 1;
        ctx.strokeStyle = hexToRgba('#fde047', 0.8 * (1 - pulse));
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(0, targetH * 0.24 - hoverFloat, targetW * (0.36 + pulse * 0.34), 16 + pulse * 14, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.58)';
        ctx.beginPath();
        ctx.ellipse(0, targetH * 0.23, targetW * 0.46, 15, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Additive exhaust turbo flames behind car
      if (boostActive || this.speedKmh > 175) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const fLen = boostActive ? (52 + Math.random() * 34) * (1 + this.turboLevel * 0.15) : (20 + Math.random() * 10);
        [-0.18, 0.18].forEach((ox) => {
          const fx = targetW * ox;
          const fy = targetH * 0.08;
          const fg = ctx.createRadialGradient(fx, fy, 4, fx, fy + fLen * 0.3, fLen);
          fg.addColorStop(0, 'rgba(255,255,255,0.95)');
          fg.addColorStop(0.4, this.feverMode ? 'rgba(249,115,22,0.85)' : hexToRgba(tMeta.flameColor, 0.85));
          fg.addColorStop(1, 'rgba(2,132,199,0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.ellipse(fx, fy + fLen * 0.22, boostActive ? 20 : 12, fLen, 0, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      // Magnet suction pulse ring
      if (this.hasMagnet) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.ellipse(0, targetH * 0.12, targetW * (0.64 + Math.sin(this.time * 5) * 0.05), 24, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Actual cel-shaded supercar sprite!
      if (img) {
        ctx.drawImage(img, -targetW * 0.5, -targetH * 0.72, targetW, targetH);
      }

      // Soft translucent shield halo
      if (this.hasShield) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
        ctx.lineWidth = 2.4;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.beginPath();
        ctx.ellipse(0, -targetH * 0.22, targetW * 0.56, targetH * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }

    // ---------- 精繪碳纖維座艙方向盤視角 ----------
    drawCockpitSprite(ctx, w, h) {
      const wheelImg = this.getImg('wheel');
      const dashY = h * 0.78;
      ctx.save();
      // Subtle curved dark-carbon dashboard cowl above bottom option bar
      const dGrad = ctx.createLinearGradient(0, dashY, 0, h);
      dGrad.addColorStop(0, 'rgba(15, 23, 42, 0.92)');
      dGrad.addColorStop(1, 'rgba(2, 6, 23, 0.98)');
      ctx.fillStyle = dGrad;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, dashY + 34);
      ctx.quadraticCurveTo(w * 0.5, dashY - 26, w, dashY + 34);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Dynamic LED RPM Shift Lights on dash top
      const bx = w * 0.5;
      const by = dashY - 2;
      const rpmRatio = Math.max(0.18, Math.min(1, (this.speedKmh - 80) / 230));
      const lit = Math.round(rpmRatio * 10);
      for (let i = 0; i < 10; i++) {
        const lx = bx - 58 + i * 13;
        ctx.fillStyle = i < lit ? (i < 4 ? '#22c55e' : (i < 7 ? '#facc15' : '#ef4444')) : '#334155';
        ctx.beginPath();
        ctx.arc(lx, by, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cel-shaded carbon steering wheel sprite
      const ws = this.width < 640
        ? Math.max(130, Math.min(175, h * 0.24))
        : Math.max(170, Math.min(250, h * 0.36));
      ctx.translate(w * 0.5, this.width < 640 ? h * 0.68 : h * 0.845);
      ctx.rotate((this.wheelAngle * Math.PI) / 180);
      if (wheelImg) {
        ctx.drawImage(wheelImg, -ws * 0.5, -ws * 0.5, ws, ws);
      }
      ctx.restore();
    }

    drawSpeedLines(ctx, w, h) {
      ctx.save();
      const count = this.feverMode ? 22 : 16;
      ctx.strokeStyle = this.feverMode ? 'rgba(254, 240, 138, 0.5)' : 'rgba(56, 189, 248, 0.42)';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + this.time * 2.6;
        const r1 = Math.min(w, h) * 0.32;
        const r2 = Math.max(w, h) * 0.72;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + Math.cos(angle) * r1, h * 0.5 + Math.sin(angle) * r1);
        ctx.lineTo(w * 0.5 + Math.cos(angle) * r2, h * 0.5 + Math.sin(angle) * r2);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawParticles(ctx) {
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * alpha + 1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    drawPopups(ctx) {
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const pop of this.popups) {
        const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
        ctx.globalAlpha = alpha;
        ctx.font = '900 20px "Noto Sans TC", sans-serif';
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(15,23,42,0.92)';
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.restore();
    }
  }

  function drawQuad(ctx, x1L, x1R, y1, x2L, x2R, y2) {
    ctx.beginPath();
    ctx.moveTo(x1L, y1); ctx.lineTo(x1R, y1); ctx.lineTo(x2R, y2); ctx.lineTo(x2L, y2);
    ctx.closePath(); ctx.fill();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function hexToRgba(hex, alpha) {
    const clean = String(hex).replace('#', '');
    return `rgba(${parseInt(clean.substring(0, 2), 16)},${parseInt(clean.substring(2, 4), 16)},${parseInt(clean.substring(4, 6), 16)},${alpha})`;
  }

  global.BioGTRenderer = BioGTRenderer;
})(window);

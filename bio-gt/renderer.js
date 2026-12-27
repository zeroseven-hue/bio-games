/**
 * 極速生物超跑：生態環島大獎賽 BIO-GT — 60fps HiDPI 偽 3D 起伏彎道與雙視角渲染引擎 (renderer.js)
 *  - Horizon Chase / Mario Kart 8 明亮陽光街機美學（教室抗日光燈眩光護眼版）
 *  - 4 大生態環島賽段：蔚藍珊瑚海濱 / 翡翠雨林高架 / 赤金地熱峽谷 / 極光星穹大橋
 *  - 雙視角即時切換：追尾超跑視角 (Chase Cam) ⇄ 透明座艙方向盤視角 (Cockpit Cam)
 *  - 真實 S 型動態彎道 ＋ 垂直坡度起伏 ＋ 尾流超車對手車 ＋ 氮氣碎裂龍門粒子特效
 */
(function (global) {
  'use strict';

  const DEFAULT_W = 960;
  const DEFAULT_H = 350;
  const LABELS = ['A', 'B', 'C', 'D'];

  const LANE_PALETTE = [
    { main: '#0284c7', light: '#e0f2fe', dark: '#0369a1', glow: 'rgba(2, 132, 199, 0.48)' },
    { main: '#e11d48', light: '#ffe4e6', dark: '#be123c', glow: 'rgba(225, 29, 72, 0.48)' },
    { main: '#059669', light: '#d1fae5', dark: '#047857', glow: 'rgba(5, 150, 105, 0.48)' },
    { main: '#d97706', light: '#fef3c7', dark: '#b45309', glow: 'rgba(217, 119, 6, 0.48)' }
  ];

  const CAR_TIERS = {
    1: { name: '溪谷巡航吉普', icon: '🚙', bodyA: '#f8fafc', bodyB: '#dcfce7', accent: '#16a34a', wing: '#1e293b', glow: 'rgba(22, 163, 74, 0.3)', wheelRim: '#16a34a' },
    2: { name: '疾風敞篷跑車', icon: '🏎️', bodyA: '#ffffff', bodyB: '#ffedd5', accent: '#f97316', wing: '#0f172a', glow: 'rgba(249, 115, 22, 0.35)', wheelRim: '#f97316' },
    3: { name: '獵豹碳纖超跑', icon: '⚡', bodyA: '#f0f9ff', bodyB: '#bae6fd', accent: '#0284c7', wing: '#0f172a', glow: 'rgba(2, 132, 199, 0.42)', wheelRim: '#0284c7' },
    4: { name: '電漿渦輪概念車', icon: '🔥', bodyA: '#f5f3ff', bodyB: '#ddd6fe', accent: '#7c3aed', wing: '#312e81', glow: 'rgba(124, 58, 237, 0.45)', wheelRim: '#06b6d4' },
    5: { name: '黃金聖光磁浮車', icon: '👑', bodyA: '#fefce8', bodyB: '#fde68a', accent: '#eab308', wing: '#78350f', glow: 'rgba(234, 179, 8, 0.58)', wheelRim: '#fde047' }
  };

  const BIOMES = [
    {
      id: 'coral',
      name: '蔚藍珊瑚海濱公路',
      icon: '🏝️',
      skyTop: '#0284c7', skyMid: '#38bdf8', skyBot: '#fef3c7',
      sunColor: '#fffbeb', sunHalo: '#fb923c',
      mountainFar: '#0f766e', mountainNear: '#0d9488',
      groundA: '#0891b2', groundB: '#06b6d4',
      shoulderA: '#fde68a', shoulderB: '#fcd34d',
      roadA: '#334155', roadB: '#3b4a62',
      curbA: '#f97316', curbB: '#ffffff',
      propType: 'palm',
      aurora: false
    },
    {
      id: 'rainforest',
      name: '翡翠雨林跨谷高架',
      icon: '🌲',
      skyTop: '#047857', skyMid: '#34d399', skyBot: '#ecfdf5',
      sunColor: '#fef9c3', sunHalo: '#86efac',
      mountainFar: '#065f46', mountainNear: '#047857',
      groundA: '#15803d', groundB: '#16a34a',
      shoulderA: '#4ade80', shoulderB: '#22c55e',
      roadA: '#2f3d4c', roadB: '#374859',
      curbA: '#facc15', curbB: '#f8fafc',
      propType: 'fern',
      aurora: false
    },
    {
      id: 'geothermal',
      name: '赤金地熱峽谷大橋',
      icon: '🌋',
      skyTop: '#7c2d12', skyMid: '#ea580c', skyBot: '#fed7aa',
      sunColor: '#fef08a', sunHalo: '#f97316',
      mountainFar: '#7c2d12', mountainNear: '#9a3412',
      groundA: '#78350f', groundB: '#92400e',
      shoulderA: '#f59e0b', shoulderB: '#d97706',
      roadA: '#292524', roadB: '#3a3432',
      curbA: '#ef4444', curbB: '#fef08a',
      propType: 'basalt',
      aurora: false
    },
    {
      id: 'aurora',
      name: '極光星穹跨海大橋',
      icon: '🌌',
      skyTop: '#0f172a', skyMid: '#0e7490', skyBot: '#bae6fd',
      sunColor: '#e0f2fe', sunHalo: '#22d3ee',
      mountainFar: '#1e293b', mountainNear: '#0f766e',
      groundA: '#0c4a6e', groundB: '#0369a1',
      shoulderA: '#38bdf8', shoulderB: '#0ea5e9',
      roadA: '#1e293b', roadB: '#273549',
      curbA: '#22d3ee', curbB: '#f472b6',
      propType: 'pylon',
      aurora: true
    }
  ];

  const RIVALS = [
    { name: '獵豹號', emoji: '🐆', color: '#f59e0b', dark: '#b45309' },
    { name: '遊隼號', emoji: '🦅', color: '#38bdf8', dark: '#0369a1' },
    { name: '海豚號', emoji: '🐬', color: '#22d3ee', dark: '#0e7490' },
    { name: '暴龍號', emoji: '🦖', color: '#10b981', dark: '#047857' }
  ];

  global.BIOGT_BIOMES = BIOMES;
  global.BIOGT_CAR_TIERS = CAR_TIERS;

  class BioGTRenderer {
    constructor(canvas, callbacks = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cb = callbacks;

      this.width = DEFAULT_W;
      this.height = DEFAULT_H;
      this.dpr = 1;

      this.paused = true;
      this.feverMode = false;
      this.focusTimer = 0;
      this.biomeIdx = 0;
      this.chassis = 'aero';
      this.tier = 1;
      this.hasShield = false;
      this.hasMagnet = false;
      this.cameraMode = 'chase'; // 'chase' | 'cockpit'

      this.lane = 1;
      this.visualLane = 1;
      this.aimedLane = -1;
      this.wheelAngle = 0;
      this.carRoll = 0;

      // Smart cruise gate state
      this.gateZ = 1.0;
      this.gateActive = false;
      this.keywords = ['A', 'B', 'C', 'D'];
      this.committing = false;
      this.commitTargetLane = 1;
      this.commitIsCorrect = false;
      this.commitResolved = false;

      // World motion
      this.time = 0;
      this.speedKmh = 162;
      this.distanceM = 0;
      this.roadOffset = 0;
      this.roadCurve = 0;
      this.targetCurve = 0;
      this.roadPitch = 0;
      this.targetPitch = 0;
      this.curveTimer = 3.0;
      this.pitchTimer = 4.0;
      this.nitroEnergy = 100;

      // Juice & feedback
      this.hitStop = 0;
      this.shakeTimer = 0;
      this.shakeAmp = 0;
      this.flashAlpha = 0;
      this.flashColor = '#38bdf8';
      this.fovKick = 0;
      this.wheelSpin = 0;

      // Entities
      this.props = [];
      this.pickups = [];
      this.rivals = [];
      this.particles = [];
      this.popups = [];
      this.stars = [];

      this.pickupTimer = 0.8;
      this.rivalTimer = 1.6;
      this.pointerStartX = null;
      this.lastFrameTime = performance.now();
      this.rafId = null;

      this.initWorld();
      this.bindCanvasInput();
      this.resize();
      window.addEventListener('resize', () => this.resize());
      this.loop(performance.now());
    }

    initWorld() {
      this.props = [];
      for (let i = 0; i < 20; i++) {
        this.props.push({
          z: (i / 20) * 0.96 + 0.04,
          side: i % 2 === 0 ? -1 : 1,
          scale: 0.88 + (i % 3) * 0.14
        });
      }
      this.stars = Array.from({ length: 40 }, (_, i) => ({
        x: ((i * 73) % 100) / 100,
        y: ((i * 37) % 36) / 100,
        r: 0.9 + (i % 3) * 0.65,
        phase: i * 0.8
      }));
      this.rivals = [
        this.createRival(0.45, 0),
        this.createRival(0.82, 3)
      ];
      this.pickups = [
        { z: 0.62, lane: 2, type: 'orb', collected: false }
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
      const rect = this.canvas.parentElement?.getBoundingClientRect();
      if (!rect || rect.width < 10 || rect.height < 10) return;
      this.width = Math.max(320, Math.round(rect.width));
      this.height = Math.max(180, Math.round(rect.height));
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

    setCarState({ tier, chassis, hasShield, hasMagnet } = {}) {
      if (tier !== undefined) this.tier = Math.max(1, Math.min(5, tier));
      if (chassis !== undefined) this.chassis = chassis === 'safari' ? 'safari' : 'aero';
      if (hasShield !== undefined) this.hasShield = !!hasShield;
      if (hasMagnet !== undefined) this.hasMagnet = !!hasMagnet;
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
        this.carRoll = (next > this.visualLane ? 1 : -1) * 0.14;
        if (userAction && this.cb.onLaneSwitch) this.cb.onLaneSwitch(next);
        this.spawnDriftSparks(next > this.visualLane ? -1 : 1, 5);
      }
      this.aimedLane = next;
      if (this.cb.onHoverLane) this.cb.onHoverLane(next);
    }

    getLane() {
      return this.lane;
    }

    getSpeed() {
      return Math.round(this.speedKmh);
    }

    getDistance() {
      return Math.floor(this.distanceM);
    }

    getNitroEnergy() {
      return Math.round(this.nitroEnergy);
    }

    activateFocusSlow(sec = 4.5) {
      this.focusTimer = Math.max(this.focusTimer, sec);
      this.flash('#38bdf8', 0.22);
      this.spawnPopup('⏳ 煞車凝神', this.width * 0.5, this.height * 0.42, '#0284c7');
    }

    isFocusSlow() {
      return this.focusTimer > 0;
    }

    startFeverMode() {
      this.feverMode = true;
      this.gateActive = false;
      this.committing = false;
      this.fovKick = 1;
      this.nitroEnergy = 100;
      this.flash('#fbbf24', 0.32);
      this.pickups = [];
      for (let i = 0; i < 10; i++) {
        this.pickups.push({
          z: 0.22 + i * 0.09,
          lane: Math.floor(Math.random() * 4),
          type: i === 5 ? 'shield' : 'orb',
          collected: false
        });
      }
    }

    stopFeverMode() {
      this.feverMode = false;
    }

    commitLane(laneIdx, isCorrect) {
      if (this.committing) return;
      this.setLane(laneIdx, false);
      this.committing = true;
      this.commitTargetLane = laneIdx;
      this.commitIsCorrect = !!isCorrect;
      this.commitResolved = false;
      this.gateActive = true;
      this.fovKick = 1.0;
      this.nitroEnergy = 45;
      if (this.cb.onBoostStart) this.cb.onBoostStart();
    }

    flash(color, alpha = 0.25) {
      this.flashColor = color;
      this.flashAlpha = Math.max(this.flashAlpha, alpha);
    }

    shake(amp = 8, duration = 0.32) {
      this.shakeAmp = Math.max(this.shakeAmp, amp);
      this.shakeTimer = Math.max(this.shakeTimer, duration);
    }

    spawnPopup(text, x, y, color = '#0284c7') {
      this.popups.push({ text, x, y, vy: -52, life: 0.95, maxLife: 0.95, color });
    }

    spawnDriftSparks(dir, count = 6) {
      if (this.cameraMode !== 'chase') return;
      const cx = this.getPlayerScreenX();
      const cy = this.height * 0.87;
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 34,
          y: cy + Math.random() * 6,
          vx: dir * (70 + Math.random() * 110),
          vy: -25 - Math.random() * 65,
          r: 2.2 + Math.random() * 2.8,
          life: 0.36 + Math.random() * 0.18,
          maxLife: 0.54,
          color: Math.random() < 0.5 ? '#fde047' : '#38bdf8'
        });
      }
    }

    spawnGateShatter(laneIdx, isCorrect) {
      const w = this.width;
      const h = this.height;
      const horizonY = this.getHorizonY();
      const pr = this.project(0.08, w, h, horizonY);
      const laneW = (pr.roadHalfW * 2) / 4;
      const gx = pr.centerX - pr.roadHalfW + laneW * (laneIdx + 0.5);
      const gy = pr.y - 44;
      const color = isCorrect ? LANE_PALETTE[laneIdx].main : '#ef4444';
      const count = isCorrect ? 28 : 18;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const spd = 90 + Math.random() * 260;
        this.particles.push({
          x: gx,
          y: gy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          r: 3.5 + Math.random() * 5,
          life: 0.55 + Math.random() * 0.3,
          maxLife: 0.85,
          color: i % 3 === 0 ? '#ffffff' : (i % 3 === 1 ? '#fde047' : color)
        });
      }
    }

    // ---------- 輸入綁定 ----------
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
        if (this.feverMode) {
          this.setLane(clickedLane, true);
        } else if (this.gateActive && !this.committing) {
          this.setLane(clickedLane, true);
          if (this.cb.onCommitLane) this.cb.onCommitLane(clickedLane);
        }
      });

      this.canvas.addEventListener('pointermove', (e) => {
        if (this.paused || this.feverMode || this.committing) return;
        if (e.pointerType !== 'mouse') return;
        const hovered = getLaneFromClientX(e.clientX);
        if (hovered !== this.aimedLane) {
          this.aimedLane = hovered;
          if (this.cb.onHoverLane) this.cb.onHoverLane(hovered);
        }
      });
    }

    // ---------- 主迴圈 ----------
    loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;

      if (!this.paused) {
        if (this.hitStop > 0) {
          this.hitStop = Math.max(0, this.hitStop - dt);
        } else {
          this.update(dt);
        }
      }
      this.draw();
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
      this.time += dt;

      if (this.focusTimer > 0) this.focusTimer = Math.max(0, this.focusTimer - dt);
      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);
      this.fovKick = Math.max(0, this.fovKick - dt * 1.9);

      const slowFactor = this.focusTimer > 0 ? 0.42 : 1.0;

      // Speed calculation
      let targetSpeed = 162 + (this.tier - 1) * 14;
      if (this.feverMode) targetSpeed = 296;
      else if (this.committing) targetSpeed = 328;
      else if (this.focusTimer > 0) targetSpeed = 88;
      this.speedKmh += (targetSpeed - this.speedKmh) * Math.min(1, dt * 7);

      const worldStep = dt * (this.speedKmh / 215) * slowFactor;
      this.roadOffset = (this.roadOffset + worldStep * 2.4) % 1;
      this.wheelSpin += worldStep * 18;
      this.distanceM += (this.speedKmh / 3.6) * dt * slowFactor;
      if (!this.committing) {
        this.nitroEnergy = Math.min(100, this.nitroEnergy + dt * 18);
      }

      // Dynamic S-curve & vertical hill pitch
      this.curveTimer -= dt;
      if (this.curveTimer <= 0) {
        this.targetCurve = (Math.random() - 0.5) * 1.15;
        this.curveTimer = 3.2 + Math.random() * 2.8;
      }
      this.roadCurve += (this.targetCurve - this.roadCurve) * dt * 0.9;

      this.pitchTimer -= dt;
      if (this.pitchTimer <= 0) {
        this.targetPitch = (Math.random() - 0.45) * 0.55;
        this.pitchTimer = 4.0 + Math.random() * 2.5;
      }
      this.roadPitch += (this.targetPitch - this.roadPitch) * dt * 0.7;

      // Smooth lane & steering wheel & car body roll
      const laneDiff = this.lane - this.visualLane;
      this.visualLane += laneDiff * Math.min(1, dt * 12);
      const desiredRoll = laneDiff * 0.16 + this.roadCurve * 0.04;
      this.carRoll += (desiredRoll - this.carRoll) * Math.min(1, dt * 11);
      const desiredWheel = laneDiff * 42 + this.roadCurve * 16;
      this.wheelAngle += (desiredWheel - this.wheelAngle) * Math.min(1, dt * 13);

      // Gate cruise / commit physics
      if (this.committing) {
        this.gateZ -= dt * 1.95;
        if (this.gateZ <= 0.04 && !this.commitResolved) {
          this.commitResolved = true;
          this.gateActive = false;
          this.committing = false;
          this.hitStop = 0.045;
          this.spawnGateShatter(this.commitTargetLane, this.commitIsCorrect);
          if (this.commitIsCorrect) {
            this.flash('#10b981', 0.25);
            this.spawnPopup('💥 極速突破!', this.getPlayerScreenX(), this.height * 0.24, '#059669');
          } else {
            this.flash('#ef4444', 0.34);
            this.shake(12, 0.38);
            this.spawnPopup('⚠️ 撞擊閉鎖閘門', this.getPlayerScreenX(), this.height * 0.24, '#e11d48');
          }
          if (this.cb.onCommitImpact) {
            this.cb.onCommitImpact(this.commitTargetLane, this.commitIsCorrect);
          }
        }
      } else if (this.gateActive) {
        // Smart cruise: approaches to comfortable reading distance (0.28) then paces ahead!
        const cruiseZ = 0.28;
        if (this.gateZ > cruiseZ) {
          this.gateZ = Math.max(cruiseZ, this.gateZ - worldStep * 1.25);
        } else {
          this.gateZ = cruiseZ + Math.sin(this.time * 2.2) * 0.012;
        }
      }

      // Roadside scenery props
      for (const p of this.props) {
        p.z -= worldStep * 1.05;
        if (p.z < 0.02) {
          p.z += 0.98;
          p.side = Math.random() < 0.5 ? -1 : 1;
          p.scale = 0.85 + Math.random() * 0.3;
        }
      }

      // Pickups
      this.pickupTimer -= dt;
      if (this.pickupTimer <= 0) {
        this.pickupTimer = this.feverMode ? 0.32 : 1.55;
        if (this.pickups.length < (this.feverMode ? 14 : 6)) {
          this.pickups.push({
            z: 0.98,
            lane: Math.floor(Math.random() * 4),
            type: Math.random() < (this.feverMode ? 0.14 : 0.12) ? 'shield' : 'orb',
            collected: false
          });
        }
      }

      const magnetRange = this.hasMagnet || this.chassis === 'aero' ? 1.12 : 0.56;
      for (const pk of this.pickups) {
        pk.z -= worldStep * 0.96;
        if (!pk.collected && pk.z <= 0.14 && pk.z >= -0.02) {
          const dist = Math.abs(pk.lane - this.visualLane);
          if (dist < magnetRange) {
            pk.collected = true;
            this.spawnPopup(
              pk.type === 'shield' ? '🛡️ +護盾' : (this.feverMode ? '✨ +30' : '⚡ ATP'),
              this.getPlayerScreenX(),
              this.height * 0.68,
              pk.type === 'shield' ? '#0284c7' : '#d97706'
            );
            if (this.cb.onPickup) this.cb.onPickup({ type: pk.type, isFever: this.feverMode });
          }
        }
      }
      this.pickups = this.pickups.filter((pk) => !pk.collected && pk.z > -0.05);

      // Rival cars & slipstream overtake
      this.rivalTimer -= dt;
      if (this.rivalTimer <= 0 && this.rivals.length < (this.feverMode ? 4 : 2)) {
        this.rivalTimer = this.feverMode ? 1.2 : 2.8;
        this.rivals.push(this.createRival(0.98));
      }
      for (const r of this.rivals) {
        r.z -= worldStep * (this.feverMode ? 0.85 : r.speedFactor);
        if (!r.overtaken && r.z < 0.12 && r.z > 0.0) {
          const laneGap = Math.abs(r.lane - this.visualLane);
          if (laneGap <= 1.2 && laneGap >= 0.35) {
            r.overtaken = true;
            this.spawnDriftSparks(r.lane > this.visualLane ? 1 : -1, 7);
            this.spawnPopup(`💨 尾流超車 ${r.name}!`, this.getPlayerScreenX(), this.height * 0.62, '#ea580c');
            if (this.cb.onSlipstreamOvertake) this.cb.onSlipstreamOvertake(r.name, this.feverMode);
          }
        }
      }
      this.rivals = this.rivals.filter((r) => r.z > -0.08);

      // Particles
      for (const pt of this.particles) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 320 * dt;
        pt.life -= dt;
      }
      this.particles = this.particles.filter((pt) => pt.life > 0);

      // Popups
      for (const pop of this.popups) {
        pop.y += pop.vy * dt;
        pop.life -= dt;
      }
      this.popups = this.popups.filter((pop) => pop.life > 0);
    }

    // ---------- 透視座標投影（含彎道與起伏坡度） ----------
    getHorizonY() {
      return this.height * 0.41 + this.roadPitch * this.height * 0.065;
    }

    project(z, w, h, horizonY) {
      const p = Math.pow(1 - Math.max(0, Math.min(1, z)), 2.2);
      const hillBump = Math.sin(z * Math.PI) * this.roadPitch * h * 0.045;
      const y = horizonY + p * (h - horizonY) + hillBump;
      const roadHalfW = w * (0.055 + p * 0.46) * (1 + this.fovKick * 0.05 * p);
      const curveShift = this.roadCurve * w * 0.22 * z * z;
      const playerShift = -(this.visualLane - 1.5) * roadHalfW * 0.16 * p;
      const centerX = w * 0.5 + curveShift + playerShift;
      return { y, roadHalfW, centerX, p };
    }

    getPlayerScreenX() {
      const pr = this.project(0.08, this.width, this.height, this.getHorizonY());
      const laneW = (pr.roadHalfW * 2) / 4;
      return pr.centerX - pr.roadHalfW + laneW * (this.visualLane + 0.5);
    }

    // ---------- 繪圖主流程 ----------
    draw() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const horizonY = this.getHorizonY();
      const biome = BIOMES[this.biomeIdx] || BIOMES[0];

      ctx.save();
      if (this.shakeTimer > 0) {
        const s = this.shakeAmp * (this.shakeTimer / 0.38);
        ctx.translate((Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 1.4);
      }

      // 1. Sky
      this.drawSkyAndHorizon(ctx, w, h, horizonY, biome);

      // 2. Pseudo-3D Road
      this.drawRoadSurface(ctx, w, h, horizonY, biome);

      // 3. Roadside Props (far to near)
      const sortedProps = this.props.slice().sort((a, b) => b.z - a.z);
      for (const prop of sortedProps) {
        if (prop.z < 0.03 || prop.z > 0.96) continue;
        const pr = this.project(prop.z, w, h, horizonY);
        const x = pr.centerX + prop.side * pr.roadHalfW * 1.38;
        const size = (16 + pr.p * 96) * prop.scale;
        this.drawBiomeProp(ctx, x, pr.y, size, biome.propType);
      }

      // 4. Rivals (far to near)
      const sortedRivals = this.rivals.slice().sort((a, b) => b.z - a.z);
      for (const r of sortedRivals) {
        if (r.z > 0.04 && r.z < 0.96) this.drawRivalCar(ctx, r, w, h, horizonY);
      }

      // 5. Pickups (far to near)
      const sortedPickups = this.pickups.slice().sort((a, b) => b.z - a.z);
      for (const pk of sortedPickups) {
        if (pk.z > 0.03 && pk.z < 0.96) this.drawPickup(ctx, pk, w, h, horizonY);
      }

      // 6. Holographic Answer Gantry
      if (this.gateActive && this.gateZ > 0.01 && this.gateZ < 0.97) {
        this.drawAnswerGantry(ctx, this.gateZ, w, h, horizonY);
      }

      // 7. Player Vehicle (Chase Cam vs Cockpit Cam)
      if (this.cameraMode === 'chase') {
        this.drawPlayerSupercar(ctx, w, h, horizonY);
      } else {
        this.drawCockpitView(ctx, w, h);
      }

      // 8. Speed Lines on Nitro or Fever
      if (this.committing || this.feverMode) {
        this.drawSpeedLines(ctx, w, h);
      }

      // 9. Particles & Popups
      this.drawParticles(ctx);
      this.drawPopups(ctx);

      // 10. Screen impact flash
      if (this.flashAlpha > 0.01) {
        ctx.fillStyle = hexToRgba(this.flashColor, this.flashAlpha);
        ctx.fillRect(0, 0, w, h);
      }

      ctx.restore();
    }

    drawSkyAndHorizon(ctx, w, h, horizonY, biome) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 12);
      skyGrad.addColorStop(0, this.feverMode ? '#d97706' : biome.skyTop);
      skyGrad.addColorStop(0.58, this.feverMode ? '#fbbf24' : biome.skyMid);
      skyGrad.addColorStop(1, this.feverMode ? '#fef9c3' : biome.skyBot);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, horizonY + 12);

      // Stars & Aurora (Biome 4)
      if (biome.aurora && !this.feverMode) {
        for (const s of this.stars) {
          const a = 0.35 + 0.65 * Math.abs(Math.sin(this.time * 2.2 + s.phase));
          ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.save();
        const aGrad = ctx.createLinearGradient(0, horizonY * 0.15, w, horizonY * 0.72);
        aGrad.addColorStop(0, 'rgba(34,211,238,0)');
        aGrad.addColorStop(0.35, 'rgba(45,212,191,0.34)');
        aGrad.addColorStop(0.68, 'rgba(167,139,250,0.3)');
        aGrad.addColorStop(1, 'rgba(34,211,238,0)');
        ctx.fillStyle = aGrad;
        ctx.beginPath();
        ctx.moveTo(0, horizonY * 0.55);
        for (let x = 0; x <= w; x += 48) {
          ctx.lineTo(x, horizonY * 0.32 + Math.sin(x * 0.008 + this.time * 1.4) * 18);
        }
        ctx.lineTo(w, horizonY * 0.85);
        ctx.lineTo(0, horizonY * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Sun / Halo with parallax shift
      const sunX = w * 0.62 - this.roadCurve * 58;
      const sunY = horizonY * 0.66;
      const sunR = Math.min(w, h) * 0.125;
      const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.25, sunX, sunY, sunR * 2.5);
      halo.addColorStop(0, this.feverMode ? 'rgba(255,251,235,0.95)' : hexToRgba(biome.sunHalo, 0.7));
      halo.addColorStop(1, hexToRgba(biome.sunHalo, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR * 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = biome.sunColor;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR * 0.68, 0, Math.PI * 2);
      ctx.fill();

      // Far soft clouds
      if (!biome.aurora) {
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        const cloudDrift = ((this.time * 8) - this.roadCurve * 35) % (w + 180);
        for (let i = 0; i < 4; i++) {
          const cx = ((i * 290 + cloudDrift) % (w + 200)) - 100;
          const cy = horizonY * (0.26 + (i % 2) * 0.18);
          ctx.beginPath();
          ctx.ellipse(cx, cy, 52, 14, 0, 0, Math.PI * 2);
          ctx.ellipse(cx + 28, cy - 8, 32, 12, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Layered parallax mountains
      const drawRidge = (color, amp, freq, shiftMul) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, horizonY + 8);
        const shift = -this.roadCurve * shiftMul;
        for (let x = 0; x <= w + 40; x += 40) {
          const hVal = Math.abs(Math.sin((x + shift) * freq)) * amp + Math.sin((x + shift) * freq * 2.1) * amp * 0.25;
          ctx.lineTo(x, horizonY + 4 - hVal);
        }
        ctx.lineTo(w, horizonY + 8);
        ctx.closePath();
        ctx.fill();
      };
      drawRidge(hexToRgba(biome.mountainFar, 0.52), h * 0.19, 0.0046, 36);
      drawRidge(hexToRgba(biome.mountainNear, 0.85), h * 0.12, 0.0072, 64);
    }

    drawRoadSurface(ctx, w, h, horizonY, biome) {
      const slices = 46;
      for (let i = slices - 1; i >= 0; i--) {
        const z1 = (i + 1) / slices;
        const z2 = i / slices;
        const p1 = this.project(z1, w, h, horizonY);
        const p2 = this.project(z2, w, h, horizonY);
        const band = Math.floor(z1 * 12 + this.roadOffset * 2);
        const alt = band % 2 === 0;

        // Ground / Ocean flank
        ctx.fillStyle = this.feverMode
          ? (alt ? '#f59e0b' : '#fbbf24')
          : (alt ? biome.groundA : biome.groundB);
        ctx.fillRect(0, p1.y, w, Math.ceil(p2.y - p1.y) + 2);

        // Shoulder strip
        const s1 = p1.roadHalfW * 1.24;
        const s2 = p2.roadHalfW * 1.24;
        ctx.fillStyle = alt ? biome.shoulderA : biome.shoulderB;
        drawQuad(ctx, p1.centerX - s1, p1.centerX + s1, p1.y, p2.centerX - s2, p2.centerX + s2, p2.y);

        // Curb rumble strips
        const r1 = p1.roadHalfW * 1.08;
        const r2 = p2.roadHalfW * 1.08;
        ctx.fillStyle = this.feverMode
          ? (alt ? '#fef08a' : '#f97316')
          : (alt ? biome.curbA : biome.curbB);
        drawQuad(ctx, p1.centerX - r1, p1.centerX + r1, p1.y, p2.centerX - r2, p2.centerX + r2, p2.y);

        // Asphalt roadbed
        ctx.fillStyle = this.feverMode
          ? (alt ? '#451a03' : '#78350f')
          : (alt ? biome.roadA : biome.roadB);
        drawQuad(ctx, p1.centerX - p1.roadHalfW, p1.centerX + p1.roadHalfW, p1.y, p2.centerX - p2.roadHalfW, p2.centerX + p2.roadHalfW, p2.y);

        // Active lane guidance glow carpet
        const activeLane = this.aimedLane >= 0 ? this.aimedLane : this.lane;
        const laneW1 = (p1.roadHalfW * 2) / 4;
        const laneW2 = (p2.roadHalfW * 2) / 4;
        const carpetAlpha = this.committing ? 0.36 : 0.2;
        ctx.fillStyle = hexToRgba(LANE_PALETTE[activeLane].main, carpetAlpha);
        drawQuad(
          ctx,
          p1.centerX - p1.roadHalfW + laneW1 * activeLane,
          p1.centerX - p1.roadHalfW + laneW1 * (activeLane + 1),
          p1.y,
          p2.centerX - p2.roadHalfW + laneW2 * activeLane,
          p2.centerX - p2.roadHalfW + laneW2 * (activeLane + 1),
          p2.y
        );

        // Dashed lane dividers & cat-eye reflectors
        if (alt) {
          ctx.fillStyle = this.feverMode ? 'rgba(254,240,138,0.88)' : 'rgba(255,255,255,0.75)';
          for (let l = 1; l <= 3; l++) {
            const x1 = p1.centerX - p1.roadHalfW + laneW1 * l;
            const x2 = p2.centerX - p2.roadHalfW + laneW2 * l;
            const lw1 = Math.max(1, p1.roadHalfW * 0.012);
            const lw2 = Math.max(1.5, p2.roadHalfW * 0.014);
            drawQuad(ctx, x1 - lw1, x1 + lw1, p1.y, x2 - lw2, x2 + lw2, p2.y);
          }
        }
      }
    }

    drawBiomeProp(ctx, x, y, size, type) {
      ctx.save();
      if (type === 'palm') {
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = Math.max(2, size * 0.11);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + size * 0.14, y - size * 0.48, x - size * 0.05, y - size * 0.92);
        ctx.stroke();
        const tx = x - size * 0.05;
        const ty = y - size * 0.92;
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = Math.max(2, size * 0.08);
        [[-0.45, 0.12], [-0.36, -0.18], [0.42, 0.1], [0.36, -0.2], [0.05, -0.28]].forEach(([dx, dy]) => {
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.quadraticCurveTo(tx + size * dx * 0.6, ty + size * (dy - 0.14), tx + size * dx, ty + size * dy);
          ctx.stroke();
        });
      } else if (type === 'fern') {
        ctx.fillStyle = '#064e3b';
        ctx.fillRect(x - size * 0.07, y - size * 0.55, size * 0.14, size * 0.55);
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.moveTo(x, y - size * 1.05);
        ctx.lineTo(x - size * 0.42, y - size * 0.4);
        ctx.lineTo(x + size * 0.42, y - size * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.moveTo(x, y - size * 1.18);
        ctx.lineTo(x - size * 0.3, y - size * 0.65);
        ctx.lineTo(x + size * 0.3, y - size * 0.65);
        ctx.closePath();
        ctx.fill();
      } else if (type === 'basalt') {
        ctx.fillStyle = '#451a03';
        ctx.fillRect(x - size * 0.22, y - size * 0.85, size * 0.44, size * 0.85);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x - size * 0.18, y - size * 0.92, size * 0.18, size * 0.92);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(x - size * 0.04, y - size * 0.78, size * 0.06, size * 0.62);
      } else {
        // Aurora glowing bridge pylon
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x - size * 0.08, y - size * 1.05, size * 0.16, size * 1.05);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = Math.max(1.5, size * 0.04);
        ctx.beginPath();
        ctx.moveTo(x, y - size * 0.98);
        ctx.lineTo(x - size * 0.45, y);
        ctx.moveTo(x, y - size * 0.98);
        ctx.lineTo(x + size * 0.45, y);
        ctx.stroke();
        ctx.fillStyle = '#67e8f9';
        ctx.beginPath();
        ctx.arc(x, y - size * 1.05, Math.max(2, size * 0.1), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawPickup(ctx, pk, w, h, horizonY) {
      const pr = this.project(pk.z, w, h, horizonY);
      const laneW = (pr.roadHalfW * 2) / 4;
      const cx = pr.centerX - pr.roadHalfW + laneW * (pk.lane + 0.5);
      const r = Math.max(6, Math.min(22, laneW * 0.22));
      const bob = Math.sin(this.time * 6 + pk.lane) * (r * 0.25);
      const cy = pr.y - r * 1.35 + bob;

      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.ellipse(cx, pr.y - 2, r * 0.9, r * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.28, r * 0.1, cx, cy, r);
      if (pk.type === 'shield') {
        grad.addColorStop(0, '#e0f2fe');
        grad.addColorStop(0.6, '#38bdf8');
        grad.addColorStop(1, '#0369a1');
      } else {
        grad.addColorStop(0, '#fef9c3');
        grad.addColorStop(0.6, '#facc15');
        grad.addColorStop(1, '#ea580c');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      ctx.font = `900 ${Math.max(10, Math.round(r * 0.95))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pk.type === 'shield' ? '🛡' : '⚡', cx, cy + 1);
      ctx.restore();
    }

    drawRivalCar(ctx, r, w, h, horizonY) {
      const pr = this.project(r.z, w, h, horizonY);
      const laneW = (pr.roadHalfW * 2) / 4;
      const cx = pr.centerX - pr.roadHalfW + laneW * (r.lane + 0.5);
      const cw = Math.max(18, laneW * 0.58);
      const ch = cw * 0.48;
      const y = pr.y;

      ctx.save();
      // Ground shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx, y + 1, cw * 0.54, Math.max(3, ch * 0.18), 0, 0, Math.PI * 2);
      ctx.fill();

      // Tires
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - cw * 0.48, y - ch * 0.48, cw * 0.17, ch * 0.46);
      ctx.fillRect(cx + cw * 0.31, y - ch * 0.48, cw * 0.17, ch * 0.46);

      // Rear body
      ctx.fillStyle = r.color;
      roundRect(ctx, cx - cw * 0.46, y - ch * 0.82, cw * 0.92, ch * 0.65, Math.max(3, cw * 0.12));
      ctx.fill();
      ctx.strokeStyle = r.dark;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Cabin glass
      ctx.fillStyle = '#0f172a';
      roundRect(ctx, cx - cw * 0.32, y - ch * 1.15, cw * 0.64, ch * 0.42, Math.max(3, cw * 0.12));
      ctx.fill();

      // Taillights
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(cx - cw * 0.38, y - ch * 0.52, cw * 0.2, ch * 0.16);
      ctx.fillRect(cx + cw * 0.18, y - ch * 0.52, cw * 0.2, ch * 0.16);

      // Nameplate when close
      if (cw > 34) {
        const label = `${r.emoji} ${r.name}`;
        ctx.font = `800 ${Math.max(10, Math.min(13, cw * 0.19))}px "Noto Sans TC", sans-serif`;
        const tw = Math.max(58, ctx.measureText(label).width + 14);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        roundRect(ctx, cx - tw / 2, y - ch * 1.25 - 20, tw, 18, 9);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, cx, y - ch * 1.25 - 11);
      }
      ctx.restore();
    }

    drawAnswerGantry(ctx, z, w, h, horizonY) {
      const pr = this.project(z, w, h, horizonY);
      const totalW = pr.roadHalfW * 2;
      const laneW = totalW / 4;
      const panelH = Math.max(32, Math.min(72, totalW * 0.115));
      const postH = panelH * 1.62;
      const topY = pr.y - postH;

      ctx.save();
      // Left & right metallic arches
      const pillarW = Math.max(5, totalW * 0.02);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(pr.centerX - pr.roadHalfW - pillarW, topY - 8, pillarW, postH + 8);
      ctx.fillRect(pr.centerX + pr.roadHalfW, topY - 8, pillarW, postH + 8);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(pr.centerX - pr.roadHalfW - pillarW, topY - 12, totalW + pillarW * 2, Math.max(6, panelH * 0.16));

      const activeLane = this.aimedLane >= 0 ? this.aimedLane : this.lane;

      for (let i = 0; i < 4; i++) {
        const pal = LANE_PALETTE[i];
        const x = pr.centerX - pr.roadHalfW + laneW * i + 2;
        const gw = Math.max(12, laneW - 4);
        const isAimed = i === activeLane;

        // Holographic gate curtain below sign
        ctx.fillStyle = hexToRgba(pal.main, isAimed ? 0.24 : 0.09);
        ctx.fillRect(x + 2, topY + panelH, gw - 4, postH - panelH);

        // Top gate sign card (high contrast white-rimmed panel)
        ctx.fillStyle = isAimed ? pal.main : 'rgba(255, 255, 255, 0.94)';
        ctx.strokeStyle = isAimed ? '#fef08a' : pal.main;
        ctx.lineWidth = isAimed ? 3.5 : 2;
        if (isAimed) {
          ctx.shadowColor = pal.glow;
          ctx.shadowBlur = 16;
        }
        roundRect(ctx, x, topY, gw, panelH, Math.max(6, panelH * 0.2));
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Letter badge
        const badgeR = Math.max(9, Math.min(18, panelH * 0.29));
        const bx = x + badgeR + 6;
        const by = topY + panelH * 0.5;
        ctx.fillStyle = isAimed ? '#ffffff' : pal.main;
        ctx.beginPath();
        ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = `900 ${Math.round(badgeR * 1.15)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isAimed ? pal.dark : '#ffffff';
        ctx.fillText(LABELS[i], bx, by + 0.5);

        // Always allow readable label above cruise distance
        const kw = this.keywords[i] || LABELS[i];
        const availW = gw - badgeR * 2 - 12;
        if (availW > 20) {
          const fs = Math.max(10, Math.min(17, Math.round(panelH * 0.36)));
          ctx.font = `900 ${fs}px "Noto Sans TC", sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = isAimed ? '#ffffff' : '#0f172a';
          const textX = bx + badgeR + 5;
          ctx.fillText(kw, textX, by + 0.5, availW);
        }
      }
      ctx.restore();
    }

    drawPlayerSupercar(ctx, w, h, horizonY) {
      const pr = this.project(0.08, w, h, horizonY);
      const laneW = (pr.roadHalfW * 2) / 4;
      const cx = pr.centerX - pr.roadHalfW + laneW * (this.visualLane + 0.5);
      const baseW = Math.max(82, Math.min(164, laneW * 0.88));
      const baseH = baseW * 0.52;
      const cy = h * 0.815 + Math.sin(this.time * 16) * (this.committing ? 2.2 : 0.9);
      const tMeta = CAR_TIERS[this.tier] || CAR_TIERS[1];

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.carRoll);

      // Tier 5 golden levitation aura
      if (this.tier >= 5 || this.feverMode) {
        const auraGrad = ctx.createRadialGradient(0, -10, 8, 0, -10, baseW * 0.72);
        auraGrad.addColorStop(0, 'rgba(250, 204, 21, 0.45)');
        auraGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.ellipse(0, -8, baseW * 0.72, baseH * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ground contact shadow
      ctx.fillStyle = 'rgba(2, 6, 23, 0.52)';
      ctx.beginPath();
      ctx.ellipse(0, baseH * 0.28, baseW * 0.52, baseH * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rear wide tires
      const tireW = baseW * 0.17;
      const tireH = baseH * 0.42;
      ctx.fillStyle = '#0f172a';
      roundRect(ctx, -baseW * 0.49, -baseH * 0.18, tireW, tireH, 6);
      ctx.fill();
      roundRect(ctx, baseW * 0.32, -baseH * 0.18, tireW, tireH, 6);
      ctx.fill();
      // Tread shine lines
      const treadOffset = (this.wheelSpin % 1) * tireH * 0.35;
      ctx.fillStyle = '#475569';
      ctx.fillRect(-baseW * 0.46, -baseH * 0.12 + treadOffset, tireW * 0.55, 3);
      ctx.fillRect(baseW * 0.35, -baseH * 0.12 + treadOffset, tireW * 0.55, 3);

      // Main GT body
      const bodyGrad = ctx.createLinearGradient(0, -baseH * 0.62, 0, baseH * 0.22);
      bodyGrad.addColorStop(0, this.chassis === 'safari' ? '#f8fafc' : tMeta.bodyA);
      bodyGrad.addColorStop(0.6, this.chassis === 'safari' ? '#e2e8f0' : tMeta.bodyB);
      bodyGrad.addColorStop(1, tMeta.accent);
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-baseW * 0.47, baseH * 0.14);
      ctx.quadraticCurveTo(-baseW * 0.5, -baseH * 0.35, -baseW * 0.32, -baseH * 0.42);
      ctx.lineTo(baseW * 0.32, -baseH * 0.42);
      ctx.quadraticCurveTo(baseW * 0.5, -baseH * 0.35, baseW * 0.47, baseH * 0.14);
      ctx.quadraticCurveTo(baseW * 0.44, baseH * 0.22, baseW * 0.34, baseH * 0.22);
      ctx.lineTo(-baseW * 0.34, baseH * 0.22);
      ctx.quadraticCurveTo(-baseW * 0.44, baseH * 0.22, -baseW * 0.47, baseH * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Center racing stripe
      ctx.fillStyle = tMeta.accent;
      ctx.beginPath();
      ctx.moveTo(-baseW * 0.08, -baseH * 0.42);
      ctx.lineTo(baseW * 0.08, -baseH * 0.42);
      ctx.lineTo(baseW * 0.11, baseH * 0.2);
      ctx.lineTo(-baseW * 0.11, baseH * 0.2);
      ctx.closePath();
      ctx.fill();

      // Cockpit canopy & rear louvers
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(-baseW * 0.3, -baseH * 0.4);
      ctx.lineTo(-baseW * 0.19, -baseH * 0.72);
      ctx.lineTo(baseW * 0.19, -baseH * 0.72);
      ctx.lineTo(baseW * 0.3, -baseH * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.beginPath();
      ctx.moveTo(-baseW * 0.17, -baseH * 0.67);
      ctx.lineTo(baseW * 0.17, -baseH * 0.67);
      ctx.lineTo(baseW * 0.22, -baseH * 0.48);
      ctx.lineTo(-baseW * 0.22, -baseH * 0.48);
      ctx.closePath();
      ctx.fill();

      // Active rear spoiler wing (lifts higher on nitro/fever)
      const wingLift = this.committing || this.feverMode ? 7 : 0;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-baseW * 0.22, -baseH * 0.6 - wingLift, baseW * 0.05, baseH * 0.22 + wingLift);
      ctx.fillRect(baseW * 0.17, -baseH * 0.6 - wingLift, baseW * 0.05, baseH * 0.22 + wingLift);
      ctx.fillStyle = tMeta.wing;
      ctx.strokeStyle = tMeta.accent;
      ctx.lineWidth = 1.6;
      roundRect(ctx, -baseW * 0.52, -baseH * 0.66 - wingLift, baseW * 1.04, baseH * 0.12, 4);
      ctx.fill();
      ctx.stroke();

      // Glowing full-width LED taillight bar
      ctx.fillStyle = this.focusTimer > 0 ? '#ff1744' : '#fb7185';
      roundRect(ctx, -baseW * 0.41, -baseH * 0.23, baseW * 0.82, baseH * 0.085, 4);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.65;
      ctx.fillRect(-baseW * 0.37, -baseH * 0.205, baseW * 0.74, baseH * 0.025);
      ctx.globalAlpha = 1;

      // Twin exhausts & plasma turbo flames
      const flameLen = this.committing || this.feverMode
        ? baseH * (0.78 + Math.random() * 0.34)
        : (this.speedKmh > 190 ? baseH * 0.26 : 0);

      [-0.22, 0.22].forEach((offsetX) => {
        const ex = baseW * offsetX;
        const ey = baseH * 0.1;
        if (flameLen > 0) {
          const fGrad = ctx.createLinearGradient(ex, ey, ex, ey + flameLen);
          fGrad.addColorStop(0, '#fef9c3');
          fGrad.addColorStop(0.45, this.feverMode ? '#f97316' : '#22d3ee');
          fGrad.addColorStop(1, 'rgba(2, 132, 199, 0)');
          ctx.fillStyle = fGrad;
          ctx.beginPath();
          ctx.moveTo(ex - baseW * 0.06, ey);
          ctx.lineTo(ex + baseW * 0.06, ey);
          ctx.lineTo(ex, ey + flameLen);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ex, ey, baseW * 0.055, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Shield bubble overlay
      if (this.hasShield) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
        ctx.lineWidth = 2.4;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.11)';
        ctx.beginPath();
        ctx.ellipse(0, -baseH * 0.18, baseW * 0.62, baseH * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }

    drawCockpitView(ctx, w, h) {
      const tMeta = CAR_TIERS[this.tier] || CAR_TIERS[1];
      ctx.save();
      // Hood rim at bottom
      const hoodY = h * 0.84;
      const hoodGrad = ctx.createLinearGradient(0, hoodY, 0, h);
      hoodGrad.addColorStop(0, tMeta.bodyA);
      hoodGrad.addColorStop(1, tMeta.accent);
      ctx.fillStyle = hoodGrad;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, hoodY + 18);
      ctx.quadraticCurveTo(w * 0.5, hoodY - 12, w, hoodY + 18);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Dynamic steering wheel
      const wx = w * 0.5;
      const wy = h * 0.89;
      const wr = Math.min(w, h) * 0.22;
      ctx.translate(wx, wy);
      ctx.rotate((this.wheelAngle * Math.PI) / 180);

      // Outer rim
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(0, 0, wr, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = tMeta.accent;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, 0, wr, -Math.PI * 0.72, -Math.PI * 0.28);
      ctx.stroke();

      // Center marker
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-5, -wr - 8, 10, 16);

      // Spokes
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(-wr + 8, 0);
      ctx.lineTo(wr - 8, 0);
      ctx.moveTo(0, 0);
      ctx.lineTo(0, wr - 8);
      ctx.stroke();

      // Center hub
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = tMeta.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, wr * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = `900 ${Math.round(wr * 0.28)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('GT', 0, 1);

      ctx.restore();
    }

    drawSpeedLines(ctx, w, h) {
      ctx.save();
      ctx.strokeStyle = this.feverMode ? 'rgba(254, 240, 138, 0.52)' : 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 14; i++) {
        const angle = (i / 14) * Math.PI * 2 + this.time * 2.2;
        const r1 = Math.min(w, h) * 0.28;
        const r2 = Math.max(w, h) * 0.68;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + Math.cos(angle) * r1, h * 0.48 + Math.sin(angle) * r1);
        ctx.lineTo(w * 0.5 + Math.cos(angle) * r2, h * 0.48 + Math.sin(angle) * r2);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawParticles(ctx) {
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * alpha + 1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    drawPopups(ctx) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const pop of this.popups) {
        const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
        ctx.globalAlpha = alpha;
        ctx.font = '900 18px "Noto Sans TC", sans-serif';
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.restore();
    }
  }

  function drawQuad(ctx, x1L, x1R, y1, x2L, x2R, y2) {
    ctx.beginPath();
    ctx.moveTo(x1L, y1);
    ctx.lineTo(x1R, y1);
    ctx.lineTo(x2R, y2);
    ctx.lineTo(x2L, y2);
    ctx.closePath();
    ctx.fill();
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
    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  global.BioGTRenderer = BioGTRenderer;
})(window);

/**
 * 血管極速衝刺：微觀奈米大作戰 — 60fps HiDPI 3D 流光血管與五段進化艦體渲染引擎 (renderer.js)
 *  - 清透冰川科技明視野美學（抗教室日光燈眩光）
 *  - 4 大活體解剖區段：鮮紅主動脈 / 肺泡微血管 / 靜脈瓣膜回流峽谷 / 神經突觸超頻迴路
 *  - 3D 全息生物閘門內嵌「差異關鍵字標籤」，免上下眼跳
 *  - 雙艦體底盤 × 5 段連擊進化外觀 ＋ 換道吸 ATP 晶核 / 血小板補給 / 黃金血漿狂熱衝刺潮
 *  - 45ms Hit-stop 頓幀、動態傾斜 (±3.8°)、FOV 躍遷與粒子碎裂衝擊波
 */
(function (global) {
  'use strict';

  const DEFAULT_W = 960;
  const DEFAULT_H = 330;
  const LABELS = ['A', 'B', 'C', 'D'];

  const LANE_PALETTE = [
    { main: '#0284c7', light: '#e0f2fe', dark: '#0369a1', glow: 'rgba(2, 132, 199, 0.45)' },
    { main: '#e11d48', light: '#ffe4e6', dark: '#be123c', glow: 'rgba(225, 29, 72, 0.45)' },
    { main: '#059669', light: '#d1fae5', dark: '#047857', glow: 'rgba(5, 150, 105, 0.45)' },
    { main: '#d97706', light: '#fef3c7', dark: '#b45309', glow: 'rgba(217, 119, 6, 0.45)' }
  ];

  const CRAFT_TIERS = {
    1: { name: '微觀見習艇', icon: '🩸', aura: 'rgba(225, 29, 72, 0.25)' },
    2: { name: '攜氧渦輪號', icon: '💠', aura: 'rgba(2, 132, 199, 0.30)' },
    3: { name: '白血球護衛艦', icon: '🛡️', aura: 'rgba(99, 102, 241, 0.34)' },
    4: { name: '突觸雷霆戰機', icon: '⚡', aura: 'rgba(13, 148, 136, 0.36)' },
    5: { name: '聖光超頻王艦', icon: '👑', aura: 'rgba(245, 158, 11, 0.45)' }
  };

  const BIOMES = [
    {
      id: 'artery',
      name: '鮮紅主動脈高速道',
      icon: '❤️',
      skyCenter: '#fff5f7',
      skyMid: '#fecdd3',
      skyEdge: '#e11d48',
      ringRgb: '225, 29, 72',
      cellColor: '#f43f5e',
      tint: 'rgba(244, 63, 94, 0.14)',
      style: 'artery'
    },
    {
      id: 'capillary',
      name: '肺泡微血管交換區',
      icon: '🫧',
      skyCenter: '#f0fdfa',
      skyMid: '#bae6fd',
      skyEdge: '#0284c7',
      ringRgb: '2, 132, 199',
      cellColor: '#06b6d4',
      tint: 'rgba(6, 182, 212, 0.18)',
      style: 'capillary'
    },
    {
      id: 'vein',
      name: '靜脈瓣膜回流峽谷',
      icon: '💜',
      skyCenter: '#f5f3ff',
      skyMid: '#ddd6fe',
      skyEdge: '#6d28d9',
      ringRgb: '109, 40, 217',
      cellColor: '#8b5cf6',
      tint: 'rgba(124, 58, 237, 0.18)',
      style: 'vein'
    },
    {
      id: 'synapse',
      name: '神經突觸超頻迴路',
      icon: '⚡',
      skyCenter: '#fefce8',
      skyMid: '#a7f3d0',
      skyEdge: '#0f766e',
      ringRgb: '13, 148, 136',
      cellColor: '#f59e0b',
      tint: 'rgba(245, 158, 11, 0.16)',
      style: 'synapse'
    }
  ];

  global.BIODASH_BIOMES = BIOMES;
  global.BIODASH_CRAFT_TIERS = CRAFT_TIERS;

  class BioDashRenderer {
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
      this.chassis = 'rbc';
      this.tier = 1;
      this.hasShield = false;
      this.hasMagnet = false;
      this.dizzyTimer = 0;

      this.lane = 1;
      this.visualLane = 1;
      this.aimedLane = -1;
      this.gateZ = 0.08;
      this.committing = false;
      this.commitTargetLane = 1;
      this.commitIsCorrect = false;
      this.commitResolved = false;

      this.keywords = ['A', 'B', 'C', 'D'];
      this.time = 0;
      this.tunnelOffset = 0;
      this.cameraRoll = 0;
      this.fovKick = 0;
      this.hitStop = 0;
      this.shakeTimer = 0;
      this.flashColor = null;
      this.flashAlpha = 0;

      this.pickups = [];
      this.pickupSpawnTimer = 0.8;
      this.feverSpawnTimer = 0;
      this.particles = [];
      this.shockwaves = [];
      this.floatTexts = [];
      this.trail = [];
      this.bgCells = [];
      this.speedLines = [];

      // 背景插畫 WebP
      this.fleet = new Image();
      this.fleet.src = 'art/fleet.webp';
      this.reduceFX = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.evolvedAt = -2;
      this.bgImage = new Image();
      this.bgLoaded = false;
      this.bgImage.onload = () => { this.bgLoaded = true; };
      this.bgImage.src = 'art/artery.webp';

      this._initAmbient();
      this.resize();
      this._bindEvents();

      this.lastTs = performance.now();
      this.rafId = requestAnimationFrame((ts) => this._loop(ts));
    }

    _initAmbient() {
      this.bgCells = Array.from({ length: 18 }, (_, i) => ({
        angle: (i % 2 === 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.15,
        z: Math.random(),
        speed: 0.2 + Math.random() * 0.28,
        size: 10 + Math.random() * 14,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 1.6
      }));

      this.speedLines = Array.from({ length: 38 }, () => ({
        angle: Math.random() * Math.PI * 2,
        dist: 0.08 + Math.random() * 0.9,
        speed: 0.38 + Math.random() * 0.72,
        lane: Math.floor(Math.random() * 4)
      }));
    }

    _bindEvents() {
      this._onResize = () => this.resize();
      window.addEventListener('resize', this._onResize);

      let startX = 0;
      let startY = 0;
      let moved = false;

      this.canvas.addEventListener('pointerdown', (e) => {
        if (this.cb.onFirstGesture) this.cb.onFirstGesture();
        if (this.paused) return;
        const rect = this.canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        startX = px;
        startY = py;
        moved = false;

        // 檢查是否直接點中漂浮 ATP / 血小板晶核
        for (const p of this.pickups) {
          if (p.collected) continue;
          const pos = this._pickupPos(p);
          if (Math.hypot(px - pos.x, py - pos.y) <= Math.max(26, pos.r + 14)) {
            this._collectPickup(p, pos.x, pos.y);
            return;
          }
        }
      });

      this.canvas.addEventListener('pointermove', (e) => {
        if (this.paused || this.committing) return;
        const rect = this.canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        if (e.buttons > 0 && Math.abs(px - startX) > 22) moved = true;
        const lane = this._laneAtScreenX(px, py);
        if (lane !== this.aimedLane) {
          this.aimedLane = lane;
          if (this.cb.onHoverLane) this.cb.onHoverLane(lane);
        }
        if (this.feverMode && e.pointerType === 'touch') {
          this.setLane(lane, true);
        }
      });

      this.canvas.addEventListener('pointerleave', () => {
        this.aimedLane = -1;
        if (this.cb.onHoverLane) this.cb.onHoverLane(-1);
      });

      this.canvas.addEventListener('pointerup', (e) => {
        if (this.paused || this.committing) return;
        const rect = this.canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const dx = px - startX;
        const dy = py - startY;

        if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
          this.setLane(this.lane + (dx > 0 ? 1 : -1), true);
          return;
        }
        if (dy < -44 && Math.abs(dy) > Math.abs(dx)) {
          if (this.cb.onCommitLane) this.cb.onCommitLane(this.lane);
          return;
        }
        if (!moved) {
          const lane = this._laneAtScreenX(px, py);
          if (this.feverMode) {
            this.setLane(lane, true);
          } else {
            this.setLane(lane, false);
            if (this.cb.onCommitLane) this.cb.onCommitLane(lane);
          }
        }
      });
    }

    resize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      this.width = Math.max(320, Math.floor(rect.width || DEFAULT_W));
      this.height = Math.max(210, Math.floor(rect.height || DEFAULT_H));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    setPaused(val) {
      this.paused = !!val;
    }

    setCraftState({ chassis, tier, hasShield, hasMagnet, dizzy }) {
      if (chassis) this.chassis = chassis;
      if (typeof tier === 'number') {
        if (tier > this.tier) this.evolvedAt = this.time;
        this.tier = tier;
      }
      if (typeof hasShield === 'boolean') this.hasShield = hasShield;
      if (typeof hasMagnet === 'boolean') this.hasMagnet = hasMagnet;
      if (dizzy) this.dizzyTimer = 1.6;
    }

    setLane(lane, notify = true) {
      const next = Math.max(0, Math.min(3, lane));
      if (next !== this.lane) {
        this.lane = next;
        const p = this._playerPos();
        this._spawnShatter(p.x, p.y - 6, LANE_PALETTE[next].main, 7);
        if (notify && this.cb.onLaneSwitch) this.cb.onLaneSwitch(next);
      }
      if (this.cb.onHoverLane) this.cb.onHoverLane(next);
    }

    setAim(lane) {
      this.aimedLane = lane;
      if (lane >= 0 && lane <= 3 && !this.committing) {
        this.lane = lane;
      }
    }

    getLane() {
      return this.lane;
    }

    isFocusSlow() {
      return this.focusTimer > 0;
    }

    activateFocusSlow(sec = 4.5) {
      this.focusTimer = sec;
      this.flashColor = '#7c3aed';
      this.flashAlpha = 0.14;
      this._spawnFloatText(this.width * 0.5, this.height * 0.48, '⏳ 神經凝神 慢動作！', '#6d28d9');
    }

    resetForQuestion(keywords, biomeIdx) {
      this.keywords = Array.isArray(keywords) && keywords.length === 4 ? keywords : LABELS;
      this.biomeIdx = Math.max(0, Math.min(BIOMES.length - 1, biomeIdx || 0));
      this.gateZ = 0.08;
      this.committing = false;
      this.commitResolved = false;
      this.feverMode = false;
      this.pickups = [];
      this.pickupSpawnTimer = 0.35;
      this.aimedLane = -1;
      this.trail = [];
    }

    setGateProgress(ratioElapsed) {
      if (this.committing || this.feverMode) return;
      const clamped = Math.max(0, Math.min(1, ratioElapsed));
      // 讀題期間閘門平緩推進到 z=0.66，讓學生永遠看清楚關鍵字與距離
      this.gateZ = 0.12 + clamped * 0.54;
    }

    triggerCommitBoost(lane, isCorrect) {
      this.lane = Math.max(0, Math.min(3, lane));
      this.commitTargetLane = this.lane;
      this.commitIsCorrect = !!isCorrect;
      this.committing = true;
      this.commitResolved = false;
      this.fovKick = 0.24;
      if (this.cb.onBoostStart) this.cb.onBoostStart(this.lane);
    }

    startFeverMode() {
      this.feverMode = true;
      this.committing = false;
      this.pickups = [];
      this.feverSpawnTimer = 0.08;
      this.fovKick = 0.22;
      this._spawnFloatText(this.width * 0.5, this.height * 0.36, '✨ 黃金血漿狂熱衝刺！', '#d97706');
    }

    stopFeverMode() {
      this.feverMode = false;
      this.pickups = [];
    }

    triggerImpactFeedback(isCorrect, shieldBlocked) {
      const p = this._playerPos();
      if (isCorrect) {
        this.hitStop = 0.045;
        this.fovKick = 0.28;
        this.flashColor = LANE_PALETTE[this.lane].main;
        this.flashAlpha = 0.2;
        this._spawnShockwave(p.x, p.y - 26, LANE_PALETTE[this.lane].main);
        this._spawnShatter(p.x, p.y - 24, LANE_PALETTE[this.lane].main, 34);
        this._spawnFloatText(p.x, p.y - 62, '⚡ 衝破成功！', LANE_PALETTE[this.lane].dark);
      } else if (shieldBlocked) {
        this.hitStop = 0.035;
        this.shakeTimer = 0.22;
        this.flashColor = '#38bdf8';
        this.flashAlpha = 0.22;
        this._spawnShockwave(p.x, p.y - 20, '#0284c7');
        this._spawnFloatText(p.x, p.y - 58, '🛡️ 護盾擋下撞擊！', '#0369a1');
      } else {
        this.hitStop = 0.04;
        this.shakeTimer = 0.42;
        this.dizzyTimer = 1.8;
        this.flashColor = '#e11d48';
        this.flashAlpha = 0.28;
        this._spawnShatter(p.x, p.y - 18, '#e11d48', 30);
        this._spawnFloatText(p.x, p.y - 58, '⚠️ 撞到閉鎖閘門！', '#be123c');
      }
    }

    _vanishingPoint() {
      return { x: this.width * 0.5, y: this.height * 0.23 };
    }

    _laneXAtZ(laneIndex, z) {
      const vp = this._vanishingPoint();
      const offset = laneIndex - 1.5;
      const nearSpread = Math.min(this.width * 0.225, 232) * (1 + this.fovKick * 0.25);
      const farSpread = nearSpread * 0.56;
      const persp = Math.pow(Math.max(0, z), 1.4);
      return vp.x + offset * (farSpread + (nearSpread - farSpread) * persp);
    }

    _yAtZ(z) {
      const vp = this._vanishingPoint();
      const bottomY = this.height - 28;
      return vp.y + (bottomY - vp.y) * Math.pow(Math.max(0, z), 1.52);
    }

    _playerPos() {
      return {
        x: this._laneXAtZ(this.visualLane, 0.87),
        y: this._yAtZ(0.87)
      };
    }

    _pickupPos(p) {
      const x = this._laneXAtZ(p.lane, p.z);
      const y = this._yAtZ(p.z) - 16 * Math.pow(p.z, 1.3);
      const r = 8 + 16 * Math.pow(p.z, 1.4);
      return { x, y, r };
    }

    _laneAtScreenX(px, py) {
      let best = 0;
      let minDist = Infinity;
      const zRef = Math.max(0.42, Math.min(0.95, (py - this._vanishingPoint().y) / Math.max(1, this.height - this._vanishingPoint().y)));
      for (let i = 0; i < 4; i++) {
        const d = Math.abs(px - this._laneXAtZ(i, zRef));
        if (d < minDist) {
          minDist = d;
          best = i;
        }
      }
      return best;
    }

    _spawnPickup(fever) {
      const lane = Math.floor(Math.random() * 4);
      const isShield = !fever && Math.random() < 0.16;
      this.pickups.push({
        lane,
        z: 0.14,
        speed: fever ? 0.62 : 0.34,
        type: isShield ? 'shield' : 'atp',
        collected: false,
        phase: Math.random() * Math.PI * 2
      });
    }

    _collectPickup(p, x, y) {
      p.collected = true;
      const color = p.type === 'shield' ? '#0284c7' : '#d97706';
      this._spawnShatter(x, y, color, p.type === 'shield' ? 14 : 12);
      this._spawnFloatText(x, y - 16, p.type === 'shield' ? '🛡️ 護盾補給！' : '⚡ +ATP', color);
      if (this.cb.onPickup) this.cb.onPickup({ type: p.type, isFever: this.feverMode });
    }

    _spawnShatter(x, y, color, count = 20) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 310;
        this.particles.push({
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 40,
          life: 0.4 + Math.random() * 0.36,
          maxLife: 0.76,
          size: 3 + Math.random() * 6,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 14,
          color
        });
      }
    }

    _spawnShockwave(x, y, color) {
      this.shockwaves.push({
        x, y,
        r: 12,
        maxR: Math.max(this.width, this.height) * 0.38,
        color,
        life: 0.4,
        maxLife: 0.4
      });
    }

    _spawnFloatText(x, y, text, color) {
      this.floatTexts.push({ x, y, text, color, life: 0.95, maxLife: 0.95 });
    }

    _loop(ts) {
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this._updateAndDraw(rawDt);
      this.rafId = requestAnimationFrame((t) => this._loop(t));
    }

    _updateAndDraw(rawDt) {
      let dt = rawDt;
      if (this.hitStop > 0) {
        this.hitStop = Math.max(0, this.hitStop - rawDt);
        dt = 0.001;
      }

      if (this.focusTimer > 0 && !this.paused) {
        this.focusTimer = Math.max(0, this.focusTimer - rawDt);
      }

      const slowFactor = this.focusTimer > 0 ? 0.38 : 1;
      const moveDt = this.paused ? 0 : dt * slowFactor;

      if (!this.paused) {
        this.time += moveDt;
        const speedMult = this.committing ? 3.8 : (this.feverMode ? 2.4 : 1);
        this.tunnelOffset = (this.tunnelOffset + moveDt * 0.78 * speedMult) % 1;
        this.visualLane += (this.lane - this.visualLane) * Math.min(1, rawDt * 18);

        const targetRoll = (1.5 - this.visualLane) * 0.036;
        this.cameraRoll += (targetRoll - this.cameraRoll) * Math.min(1, rawDt * 8);
        this.fovKick += (0 - this.fovKick) * Math.min(1, rawDt * 6);

        if (this.dizzyTimer > 0) this.dizzyTimer = Math.max(0, this.dizzyTimer - rawDt);
        if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);
        if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - rawDt * 1.45);

        // 衝破動畫：瞬間加速穿過 3D 閘門
        if (this.committing && !this.commitResolved) {
          this.gateZ += rawDt * (0.94 - this.gateZ) * 8.5 + rawDt * 0.9;
          if (this.gateZ >= 0.9) {
            this.gateZ = 0.9;
            this.commitResolved = true;
            this.committing = false;
            if (this.cb.onCommitImpact) this.cb.onCommitImpact(this.commitTargetLane, this.commitIsCorrect);
          }
        }

        // 漂浮 ATP 晶核與血小板生成
        if (this.feverMode) {
          this.feverSpawnTimer -= rawDt;
          if (this.feverSpawnTimer <= 0) {
            this.feverSpawnTimer = 0.2;
            this._spawnPickup(true);
            if (Math.random() < 0.45) this._spawnPickup(true);
          }
        } else if (!this.committing) {
          this.pickupSpawnTimer -= moveDt;
          if (this.pickupSpawnTimer <= 0 && this.pickups.length < 3) {
            this.pickupSpawnTimer = 2.0 + Math.random() * 1.4;
            this._spawnPickup(false);
          }
        }

        const pPos = this._playerPos();
        for (let i = this.pickups.length - 1; i >= 0; i--) {
          const p = this.pickups[i];
          if (p.collected) { this.pickups.splice(i, 1); continue; }
          p.z += moveDt * p.speed;
          const pos = this._pickupPos(p);

          // 磁吸技能或近身攔截
          const magnetDist = this.hasMagnet || this.chassis === 'nano' ? 1.0 : 0.56;
          if (p.z >= 0.72 && p.z <= 0.96 && Math.abs(this.visualLane - p.lane) < magnetDist) {
            this._collectPickup(p, pos.x, pos.y);
            this.pickups.splice(i, 1);
            continue;
          }
          if (p.z > 1.06) this.pickups.splice(i, 1);
        }

        // 背景紅血球與速度線更新
        for (const c of this.bgCells) {
          c.z += moveDt * c.speed * speedMult;
          c.rot += moveDt * c.vRot;
          if (c.z > 1.05) {
            c.z = 0.06;
            c.angle = (Math.random() < 0.5 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.15;
          }
        }
        for (const l of this.speedLines) {
          l.dist += moveDt * l.speed * speedMult * 0.85;
          if (l.dist > 1.05) {
            l.dist = 0.06;
            l.angle = Math.random() * Math.PI * 2;
          }
        }

        // 殘影
        this.trail.unshift({ x: pPos.x, y: pPos.y - 14 });
        if (this.trail.length > 10) this.trail.pop();
      }

      // 更新粒子 / 衝擊波 / 浮動字
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.life -= rawDt;
        if (sw.life <= 0) this.shockwaves.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= rawDt;
        if (pt.life <= 0) { this.particles.splice(i, 1); continue; }
        pt.x += pt.vx * rawDt;
        pt.y += pt.vy * rawDt;
        pt.vy += 320 * rawDt;
        pt.rot += pt.vRot * rawDt;
      }
      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const ft = this.floatTexts[i];
        ft.life -= rawDt;
        if (ft.life <= 0) { this.floatTexts.splice(i, 1); continue; }
        ft.y -= 44 * rawDt;
      }

      this._drawScene();
    }

    _drawScene() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const vp = this._vanishingPoint();
      const biome = BIOMES[this.biomeIdx] || BIOMES[0];

      ctx.save();
      ctx.clearRect(0, 0, w, h);

      // 動態傾斜與 FOV 拉扯
      ctx.translate(vp.x, vp.y);
      ctx.rotate(this.cameraRoll);
      const scaleF = 1 + this.fovKick * 0.14;
      ctx.scale(scaleF, scaleF);
      if (this.shakeTimer > 0) {
        const mag = this.shakeTimer * 18;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }
      ctx.translate(-vp.x, -vp.y);

      // 1. 明亮清透背景底色 + WebP 立體血管全景圖
      const bgGrad = ctx.createRadialGradient(vp.x, vp.y, 12, vp.x, vp.y, Math.max(w, h) * 0.92);
      bgGrad.addColorStop(0, this.feverMode ? '#fffbeb' : biome.skyCenter);
      bgGrad.addColorStop(0.55, this.feverMode ? '#fde68a' : biome.skyMid);
      bgGrad.addColorStop(1, biome.skyEdge);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(-60, -60, w + 120, h + 120);

      if (this.bgLoaded) {
        ctx.save();
        ctx.globalAlpha = this.feverMode ? 0.57 : (biome.style === 'vein' || biome.style === 'capillary' ? 0.54 : 0.98);
        const imgAspect = this.bgImage.width / Math.max(1, this.bgImage.height);
        const boxAspect = w / Math.max(1, h);
        let dw = w + 60, dh = h + 40, dx = -30, dy = -20;
        if (imgAspect > boxAspect) {
          dw = dh * imgAspect;
          dx = (w - dw) * 0.5;
        } else {
          dh = dw / imgAspect;
          dy = Math.min(-12, Math.max(h - dh + 12, vp.y - dh * 0.445));
        }
        ctx.drawImage(this.bgImage, dx, dy, dw, dh);
        ctx.restore();
      }

      // 區段輕霧調色（維持明亮抗眩光）
      ctx.fillStyle = this.feverMode ? 'rgba(251, 191, 36, 0.14)' : biome.tint;
      ctx.fillRect(-60, -60, w + 120, h + 120);

      // 2. 活體血管內皮脈動環 / 瓣膜 / 突觸弧線
      this._drawTunnelRings(biome, vp, w, h);

      // 3. 兩側掠過的有機血球與氣泡群
      this._drawBgCells(biome, vp, w, h);

      // 4. 明亮速度流光線
      this._drawSpeedLines(vp, w, h);

      // 5. 四條清透玻璃跑道與雷射鎖定指引
      this._drawLanes(vp);

      // 6. 漂浮 ATP 晶核與血小板補給
      for (const p of this.pickups) {
        if (!p.collected) this._drawPickup(p);
      }

      // 7. 3D 全息基因閘門（含差異關鍵字標籤）
      if (!this.feverMode) {
        this._drawGates(this.gateZ);
      }

      // 8. 殘影與五段進化奈米艦體
      this._drawTrail();
      this._drawCraft();

      // 9. 衝擊波 / 粒子 / 浮動加分文字
      for (const sw of this.shockwaves) {
        const p = 1 - sw.life / sw.maxLife;
        const r = sw.r + (sw.maxR - sw.r) * Math.pow(p, 0.72);
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.75;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 7 * (1 - p) + 1;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const pt of this.particles) {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(-pt.size * 0.5, -pt.size * 0.35, pt.size, pt.size * 0.7);
        ctx.restore();
      }

      for (const ft of this.floatTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.font = '900 18px system-ui, "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // 10. 輕柔閃光回饋
      if (this.flashAlpha > 0 && this.flashColor) {
        ctx.fillStyle = this.flashColor;
        ctx.globalAlpha = this.flashAlpha;
        ctx.fillRect(-60, -60, w + 120, h + 120);
        ctx.globalAlpha = 1;
      }

      // 凝神紫暈
      if (this.focusTimer > 0) {
        ctx.strokeStyle = 'rgba(124, 58, 237, 0.5)';
        ctx.lineWidth = 10;
        ctx.strokeRect(4, 4, w - 8, h - 8);
      }

      ctx.restore();
    }

    _drawTunnelRings(biome, vp, w, h) {
      const ctx = this.ctx;
      const ringCount = 8;
      const heartbeat = 1 + Math.sin(this.time * 4.8) * 0.024;
      for (let i = 0; i < ringCount; i++) {
        const z = ((i / ringCount) + this.tunnelOffset) % 1;
        const persp = Math.pow(z, 1.9);
        const rx = (56 + w * 0.62 * persp) * heartbeat;
        const ry = (26 + h * 0.62 * persp) * heartbeat;

        ctx.beginPath();
        ctx.ellipse(vp.x, vp.y + persp * 52, rx, ry, 0, 0, Math.PI * 2);
        const alpha = 0.015 + z * 0.065;
        ctx.strokeStyle = this.feverMode
          ? `hsla(${(this.time * 160 + i * 28) % 360}, 90%, 50%, ${alpha + 0.08})`
          : `rgba(${biome.ringRgb}, ${alpha})`;
        ctx.lineWidth = 1.5 + z * 3.8;
        ctx.stroke();

        // 靜脈瓣膜拱弧細節
        if (biome.style === 'vein' && i % 3 === 0 && z > 0.22) {
          ctx.beginPath();
          ctx.arc(vp.x, vp.y + persp * 52, rx * 0.88, Math.PI * 0.15, Math.PI * 0.85);
          ctx.strokeStyle = `rgba(109, 40, 217, ${alpha * 0.85})`;
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }
      }
    }

    _drawBgCells(biome, vp, w, h) {
      const ctx = this.ctx;
      for (const c of this.bgCells) {
        const persp = Math.pow(c.z, 1.75);
        const cx = vp.x + Math.cos(c.angle) * (w * 0.56 * persp + 38);
        const cy = vp.y + Math.sin(c.angle) * (h * 0.48 * persp + 16);
        const r = c.size * (0.25 + persp * 1.15);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(c.rot);
        ctx.globalAlpha = Math.min(0.62, c.z * 0.72);
        if (biome.style === 'capillary') {
          const g = ctx.createRadialGradient(-r * 0.28, -r * 0.28, 1, 0, 0, r);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(1, '#38bdf8');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const cell = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
          cell.addColorStop(0, '#6e0928');
          cell.addColorStop(0.55, biome.cellColor);
          cell.addColorStop(0.8, '#ff7678');
          cell.addColorStop(1, '#9c002c');
          ctx.scale(1,0.66);
          ctx.fillStyle = cell;
          ctx.beginPath();
          ctx.ellipse(0, 0, r, r, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.42)';
          ctx.beginPath();
          ctx.ellipse(-r * 0.18, -r * 0.15, r * 0.35, r * 0.18, -0.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _drawSpeedLines(vp, w, h) {
      const ctx = this.ctx;
      const maxR = Math.max(w, h) * 0.72;
      for (const l of this.speedLines) {
        const r1 = l.dist * maxR;
        const r2 = r1 + (16 + (this.committing ? 26 : 12)) * l.dist;
        ctx.beginPath();
        ctx.moveTo(vp.x + Math.cos(l.angle) * r1, vp.y + Math.sin(l.angle) * r1);
        ctx.lineTo(vp.x + Math.cos(l.angle) * r2, vp.y + Math.sin(l.angle) * r2);
        ctx.strokeStyle = this.feverMode ? '#f59e0b' : LANE_PALETTE[l.lane].main;
        ctx.globalAlpha = 0.08 + l.dist * (this.committing ? 0.35 : 0.16);
        ctx.lineWidth = 1.4 + l.dist * 1.8;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    _drawLanes() {
      const ctx = this.ctx;
      const yFar = this._yAtZ(0.08);
      const yNear = this.height + 16;
      const extend = (yNear - yFar) / Math.max(1, this._yAtZ(1) - yFar);
      const nearX = lane => {
        const far = this._laneXAtZ(lane, 0.08);
        return far + (this._laneXAtZ(lane, 1) - far) * extend;
      };

      // 整體清透玻璃跑道底座
      const baseGrad = ctx.createLinearGradient(0, yFar, 0, yNear);
      baseGrad.addColorStop(0, 'rgba(36,9,49,0.40)');
      baseGrad.addColorStop(1, 'rgba(6,16,51,0.82)');
      ctx.fillStyle = baseGrad;
      ctx.beginPath();
      ctx.moveTo(this._laneXAtZ(-0.5, 0.08), yFar);
      ctx.lineTo(this._laneXAtZ(3.5, 0.08), yFar);
      ctx.lineTo(nearX(3.5), yNear);
      ctx.lineTo(nearX(-0.5), yNear);
      ctx.closePath();
      ctx.fill();

      // 目前鎖定車道發光條
      const pal = LANE_PALETTE[this.lane];
      const hiGrad = ctx.createLinearGradient(0, yFar, 0, yNear);
      hiGrad.addColorStop(0, 'rgba(255,255,255,0)');
      hiGrad.addColorStop(1, pal.glow);
      ctx.fillStyle = hiGrad;
      ctx.beginPath();
      ctx.moveTo(this._laneXAtZ(this.lane - 0.48, 0.08), yFar);
      ctx.lineTo(this._laneXAtZ(this.lane + 0.48, 0.08), yFar);
      ctx.lineTo(nearX(this.lane + 0.48), yNear);
      ctx.lineTo(nearX(this.lane - 0.48), yNear);
      ctx.closePath();
      ctx.fill();

      // 鎖定航道的導航箭頭
      ctx.save();
      ctx.strokeStyle = '#dcfcff';
      ctx.shadowColor = '#00ceff';
      ctx.shadowBlur = 6;
      for (const z of [0.48, 0.55, 0.62]) {
        const x = this._laneXAtZ(this.lane, z), y = this._yAtZ(z);
        ctx.globalAlpha = 0.82 - z * 0.5;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - 24*z, y + 9*z);
        ctx.lineTo(x, y);
        ctx.lineTo(x + 24*z, y + 9*z);
        ctx.stroke();
      }
      ctx.restore();

      // 流動光軌
      ctx.save();
      ctx.shadowBlur = 8;
      ctx.shadowColor = this.feverMode ? '#ffb800' : '#00caff';
      ctx.strokeStyle = this.feverMode ? '#fff3a3' : '#70efff';
      ctx.lineWidth = 4;
      ctx.setLineDash([20, 54]);
      ctx.lineDashOffset = this.reduceFX ? 0 : -this.time * (this.committing ? 480 : 105);
      for (const edge of [-0.5, 0.5, 1.5, 2.5, 3.5]) {
        ctx.beginPath();
        ctx.moveTo(this._laneXAtZ(edge, 0.08), yFar);
        ctx.lineTo(nearX(edge), yNear);
        ctx.stroke();
      }
      ctx.restore();

      // 分隔導光線
      for (let i = 0; i <= 4; i++) {
        const edge = i - 0.5;
        ctx.beginPath();
        ctx.moveTo(this._laneXAtZ(edge, 0.08), yFar);
        ctx.lineTo(nearX(edge), yNear);
        ctx.strokeStyle = this.feverMode ? 'rgba(217, 119, 6, 0.55)' : 'rgba(170, 240, 255, 0.65)';
        ctx.lineWidth = (i === this.lane || i === this.lane + 1) ? 3 : 1.6;
        ctx.stroke();
      }
    }

    _drawPickup(p) {
      const ctx = this.ctx;
      const { x, y, r } = this._pickupPos(p);
      const bob = Math.sin(this.time * 7 + p.phase) * 4;
      const isShield = p.type === 'shield';
      const stroke = isShield ? '#0284c7' : '#d97706';
      const fill = isShield ? '#e0f2fe' : '#fef3c7';

      ctx.save();
      ctx.translate(x, y + bob);
      ctx.globalAlpha = Math.min(1, p.z * 2.6);
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.6;
      ctx.shadowColor = stroke;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      if (isShield) {
        ctx.arc(0, 0, r, 0, Math.PI * 2);
      } else {
        const gem = ctx.createLinearGradient(-r,-r,r,r);
        gem.addColorStop(0,'#fffed2');
        gem.addColorStop(0.44,'#ffdf4a');
        gem.addColorStop(0.46,'#f88b08');
        gem.addColorStop(1,'#c43b07');
        ctx.fillStyle = gem;
        ctx.strokeStyle = '#fff5b4';
        ctx.shadowColor = '#ffae00';
        ctx.moveTo(0,-1.2*r);
        for (const [u,v] of [[.87,-.48],[.87,.48],[0,1.2],[-.87,.48],[-.87,-.48]]) ctx.lineTo(u*r,v*r);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.font = `${Math.max(11, Math.floor(r * 1.15))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (isShield) ctx.fillText('🛡️', 0, 1);
      else {
        ctx.scale(r,r);
        ctx.fillStyle='#fff';
        ctx.strokeStyle='#ab4800';
        ctx.lineWidth=.07;
        ctx.beginPath();
        ctx.moveTo(.23,-.76);ctx.lineTo(-.46,.12);ctx.lineTo(-.06,.12);
        ctx.lineTo(-.23,.76);ctx.lineTo(.46,-.12);ctx.lineTo(.06,-.12);
        ctx.closePath();ctx.stroke();ctx.fill();
      }
      ctx.restore();
    }

    _drawGates(z) {
      const ctx = this.ctx;
      const persp = Math.pow(z, 1.4);
      const y = this._yAtZ(z);
      // 動態依相鄰車道間距夾限閘門寬度，保證遠景/近景四道閘門永不重疊
      const laneSpacing = Math.max(48, this._laneXAtZ(1, z) - this._laneXAtZ(0, z));
      const gateW = Math.min(laneSpacing * 0.88, Math.max(48, 192 * (0.48 + 0.52 * persp)));
      const gateH = Math.max(46, Math.min(this.height * 0.31, 96) * (0.56 + 0.44 * persp));
      const alpha = 1;

      for (let i = 0; i < 4; i++) {
        const cx = this._laneXAtZ(i, z);
        const pal = LANE_PALETTE[i];
        const selected = i === this.lane;
        const kw = String(this.keywords[i] || LABELS[i]);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(cx, y - gateH * 0.5);

        // 閘門外框與定位燈
        ctx.save();
        ctx.scale(gateW, gateH);
        ctx.strokeStyle = selected ? '#fff' : pal.main;
        ctx.lineWidth = .028;
        ctx.shadowBlur = 9;
        ctx.shadowColor = pal.main;
        for (const side of [-1,1]) {
          ctx.beginPath();
          ctx.moveTo(side*.36,-.56);
          ctx.lineTo(side*.47,-.56);
          ctx.lineTo(side*.54,-.42);
          ctx.lineTo(side*.54,.54);
          ctx.lineTo(side*.36,.54);
          ctx.stroke();
        }
        ctx.restore();
        // 底座光影
        ctx.fillStyle = selected ? pal.glow : 'rgba(15, 23, 42, 0.12)';
        ctx.beginPath();
        ctx.ellipse(0, gateH * 0.54, gateW * 0.48, Math.max(4, gateH * 0.1), 0, 0, Math.PI * 2);
        ctx.fill();

        // 半透明磨砂全息生物閘門卡片
        const rx = Math.max(8, 13 * persp);
        ctx.shadowColor = selected ? pal.main : 'rgba(15,23,42,0.16)';
        ctx.shadowBlur = selected ? 18 : 7;
        ctx.fillStyle = selected ? '#ffffff' : 'rgba(255,255,255,0.94)';
        ctx.strokeStyle = pal.main;
        ctx.lineWidth = selected ? 4 : 2.4;
        this._roundRect(ctx, -gateW * 0.49, -gateH * 0.5, gateW * 0.98, gateH, rx);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // 頂部色帶
        ctx.fillStyle = pal.main;
        this._roundRect(ctx, -gateW * 0.49, -gateH * 0.5, gateW * 0.98, Math.max(17, gateH * 0.34), rx);
        ctx.fill();

        // 字母徽章
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${Math.max(11, Math.floor(gateH * 0.25))}px system-ui, "Microsoft JhengHei", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(LABELS[i], 0, -gateH * 0.5 + Math.max(8.5, gateH * 0.17));

        // 閘門內嵌差異關鍵字
        ctx.fillStyle = pal.dark;
        const kwFont = Math.max(10.5, Math.min(15, Math.floor(gateW * 0.155)));
        ctx.font = `900 ${kwFont}px system-ui, "Microsoft JhengHei", sans-serif`;
        const maxChars = Math.max(3, Math.floor((gateW * 0.86) / kwFont));
        const disp = kw.length > maxChars ? kw.slice(0, maxChars - 1) + '…' : kw;
        ctx.fillText(disp, 0, gateH * 0.15);

        ctx.restore();
      }
    }

    _drawTrail() {
      if (this.trail.length < 2) return;
      const ctx = this.ctx;
      const color = this.feverMode ? '#f59e0b' : (this.chassis === 'rbc' ? '#e11d48' : '#0284c7');
      for (let i = 1; i < this.trail.length; i++) {
        const a = this.trail[i - 1];
        const b = this.trail[i];
        const alpha = (1 - i / this.trail.length) * 0.4;
        ctx.strokeStyle = color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = (1 - i / this.trail.length) * 18;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y + i * 2);
        ctx.lineTo(b.x, b.y + (i + 1) * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    _drawCraft() {
      const ctx = this.ctx;
      const pos = this._playerPos();
      const bob = Math.sin(this.time * 8.5) * 3.5;
      const tilt = (this.lane - this.visualLane) * 0.36;
      const tierMeta = CRAFT_TIERS[this.tier] || CRAFT_TIERS[1];

      ctx.save();
      ctx.translate(pos.x, pos.y - 16 + bob);
      ctx.rotate(tilt);

      // 投影陰影
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.beginPath();
      ctx.ellipse(0, 22 - bob * 0.4, 28, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // 進化光環
      if (this.tier >= 2 || this.feverMode) {
        ctx.fillStyle = this.feverMode ? 'rgba(245, 158, 11, 0.34)' : tierMeta.aura;
        ctx.beginPath();
        ctx.ellipse(0, 0, 42 + Math.sin(this.time * 10) * 3, 28, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const id = this.tier === 1 ? Number(this.chassis !== 'rbc') : this.tier;
      const size = Math.min(108 + id * 4, this.width * .16, this.height * .32);
      const age = this.time - this.evolvedAt;
      if (!this.reduceFX && age < .82) {
        ctx.save();
        ctx.globalAlpha = 1 - age / .82;
        ctx.strokeStyle = '#ffec8a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0,0,size*(.4+age),size*(.3+age*.48),0,0,Math.PI*2);
        ctx.stroke();
        ctx.restore();
      }
      if (this.fleet.naturalWidth) {
        ctx.save();
        ctx.scale(size/100, size/100);
        const exhaust = [11,10,17,13,11,14][id];
        const length = this.committing || this.feverMode ? 58 : 31;
        const jet = ctx.createLinearGradient(0,21,0,21+length);
        jet.addColorStop(0,'#fff');
        jet.addColorStop(.3,this.feverMode ? '#ffed79' : '#42ffff');
        jet.addColorStop(1,'transparent');
        ctx.fillStyle = jet;
        for (const x of [-exhaust,exhaust]) {
          ctx.beginPath();
          ctx.moveTo(x-6,21);ctx.lineTo(x+6,21);ctx.lineTo(x,21+length);ctx.fill();
        }
        ctx.drawImage(this.fleet, (id%2)*320, Math.floor(id/2)*300, 320,300,-50,-46,100,84);
        ctx.restore();
      } else {
        this._drawFallbackCraft(ctx);
      }

      // 護盾泡泡
      if (this.hasShield) {
        ctx.strokeStyle = 'rgba(89, 239, 255, 0.78)';
        ctx.fillStyle = 'rgba(186, 230, 253, 0.045)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, size * .49, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 暈眩火花（未擋下撞閘後短暫顯示）
      if (this.dizzyTimer > 0) {
        ctx.font = '15px sans-serif';
        ctx.textAlign = 'center';
        const sx = Math.cos(this.time * 12) * 18;
        ctx.fillText('💫', sx, -26);
      }

      ctx.restore();
    }

    _drawFallbackCraft(ctx) {
      // 離子噴射焰
      const flameLen = (this.committing || this.feverMode) ? 38 : 20;
      const fGrad = ctx.createLinearGradient(0, 12, 0, 12 + flameLen);
      fGrad.addColorStop(0, this.feverMode ? '#f59e0b' : '#06b6d4');
      fGrad.addColorStop(1, 'rgba(6, 182, 212, 0)');
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.moveTo(-13, 10);
      ctx.lineTo(13, 10);
      ctx.lineTo(0, 14 + flameLen + Math.random() * 8);
      ctx.closePath();
      ctx.fill();

      // 高階翼片 (Lv.3+)
      if (this.tier >= 3) {
        ctx.fillStyle = this.tier >= 5 ? '#f59e0b' : '#0284c7';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-22, -2); ctx.lineTo(-42, 10); ctx.lineTo(-24, 14); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(22, -2); ctx.lineTo(42, 10); ctx.lineTo(24, 14); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }

      // 雙渦輪推進器
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 24, 5);
        ctx.rotate(-side * 0.19);
        const metal = ctx.createLinearGradient(-7,0,7,0);
        metal.addColorStop(0,'#174573');
        metal.addColorStop(0.42,'#fff');
        metal.addColorStop(1,'#4788b3');
        ctx.fillStyle = metal;
        this._roundRect(ctx,-7,-12,14,24,6);
        ctx.fill();
        ctx.fillStyle = '#04284c';
        ctx.beginPath(); ctx.ellipse(0,9,7,5,0,0,Math.PI*2); ctx.fill();
        ctx.shadowColor = this.feverMode ? '#ffad00' : '#00dfff';
        ctx.shadowBlur = 9;
        ctx.fillStyle = this.feverMode ? '#fff69c' : '#8fffff';
        ctx.beginPath(); ctx.ellipse(0,10,5,3,0,0,Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-4,11); ctx.lineTo(0,11+flameLen*0.76); ctx.lineTo(4,11); ctx.fill();
        ctx.restore();
      }

      // 主艦體繪製
      if (this.chassis === 'rbc') {
        const g = ctx.createRadialGradient(-9, -9, 3, 0, 0, 32);
        g.addColorStop(0, '#fda4af');
        g.addColorStop(0.5, '#e11d48');
        g.addColorStop(1, '#881337');
        ctx.fillStyle = g;
        ctx.strokeStyle = this.tier >= 5 ? '#fde047' : '#ffffff';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, 30, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 雙凹面內圈與座艙視窗
        ctx.fillStyle = 'rgba(136, 19, 55, 0.55)';
        ctx.beginPath();
        ctx.ellipse(0, 1, 14, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.ellipse(0, -6, 10, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.ellipse(-4, -8, 4, 2, -0.3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const g = ctx.createLinearGradient(0, -26, 0, 20);
        g.addColorStop(0, '#f8fafc');
        g.addColorStop(0.55, '#bae6fd');
        g.addColorStop(1, '#0284c7');
        ctx.fillStyle = g;
        ctx.strokeStyle = this.tier >= 5 ? '#f59e0b' : '#0369a1';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(0, -26);
        ctx.lineTo(26, 6);
        ctx.lineTo(14, 18);
        ctx.lineTo(-14, 18);
        ctx.lineTo(-26, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 駕駛艙能量核
        ctx.fillStyle = this.feverMode ? '#f59e0b' : '#06b6d4';
        ctx.beginPath();
        ctx.arc(0, -2, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-2.5, -4.5, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

    }

    _roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  }

  global.BioDashRenderer = BioDashRenderer;
})(window);

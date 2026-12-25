/**
 * 蜂巢實驗室：生化防爆門密室逃脫 V2.0 — 惡靈古堡動態密室追擊與互動熱點渲染引擎 (renderer.js)
 *  - 四大彩繪 WebP 場景背景（首屏僅載入 sector1-cryo.webp，其餘開局後背景非同步預載）
 *  - 動態主角「特務 NOVA」：呼吸待機、跑向線索熱點調查、抗體脈衝砲擊退喪屍、護盾格擋、3連勝翡翠防護罩、衝刺逃出防爆門
 *  - 動態感染體群「BIO-Horde」＋ 第 4 區「TYRANT-X 暴君實驗體」：隨 ECG 警戒狀態推進（絕無倒數逼迫），被擊中向後彈飛
 *  - 房間互動線索熱點（可點擊/觸控直接切換題目調查）＋ 體積戰術手電筒光錐 ＋ 通往防爆門的動態能量導線
 */
(function (global) {
  'use strict';

  const LOGICAL_W = 1120;
  const LOGICAL_H = 310;
  const FLOOR_Y = 266;
  const DOOR_X = 995;

  const SECTOR_META = [
    {
      code: 'SECTOR 01',
      name: '檢體冷藏庫',
      tag: 'SECTOR 01 // CRYO VAULT',
      bgUrl: 'art/sector1-cryo.webp?v=hive3',
      accent: '#38bdf8',
      accentRgb: '56, 189, 248',
      fallbackTop: '#071a2b',
      fallbackBot: '#09263c',
      doorColor: '#0ea5e9'
    },
    {
      code: 'SECTOR 02',
      name: '病毒分析室',
      tag: 'SECTOR 02 // VIROLOGY LAB',
      bgUrl: 'art/sector2-virology.webp?v=hive3',
      accent: '#a78bfa',
      accentRgb: '167, 139, 250',
      fallbackTop: '#16132c',
      fallbackBot: '#1f1842',
      doorColor: '#8b5cf6'
    },
    {
      code: 'SECTOR 03',
      name: '基因定序核心',
      tag: 'SECTOR 03 // GENOME CORE',
      bgUrl: 'art/sector3-genome.webp?v=hive3',
      accent: '#2dd4bf',
      accentRgb: '45, 212, 191',
      fallbackTop: '#081d26',
      fallbackBot: '#0d313d',
      doorColor: '#14b8a6'
    },
    {
      code: 'SECTOR 04',
      name: '地下列車逃生氣閘',
      tag: 'SECTOR 04 // EVAC AIRLOCK',
      bgUrl: 'art/sector4-train.webp?v=hive3',
      accent: '#fbbf24',
      accentRgb: '251, 191, 36',
      fallbackTop: '#1a1b16',
      fallbackBot: '#1d2834',
      doorColor: '#f59e0b'
    }
  ];

  // 依據每門題數分配房間線索熱點座標（中右調查區，絕不擋住左側喪屍與右側防爆門）
  const HOTSPOT_LAYOUTS = {
    2: [[615, 162], [805, 148]],
    3: [[565, 168], [725, 128], [860, 174]],
    4: [[535, 176], [660, 124], [785, 176], [890, 128]],
    5: [[525, 178], [625, 122], [725, 176], [815, 122], [900, 174]]
  };

  global.BIOHIVE_SECTORS = SECTOR_META;

  class BioHiveRenderer {
    constructor(canvas, callbacks = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cb = callbacks;
      this.scaleX = 1;
      this.scaleY = 1;

      this.sectorIdx = 0;
      this.ecgState = 'fine'; // 'fine' | 'caution' | 'danger'
      this.paused = false;
      this.running = false;
      this.rafId = null;
      this.lastMs = 0;
      this.time = 0;

      // Painted background images (eagerly load sector 1 only)
      this.bgImages = [null, null, null, null];
      this.bgReady = [false, false, false, false];
      this.loadSectorBg(0);

      // Interactive clue hotspots
      this.clues = []; // [{ label, icon, code, status, x, y }]
      this.activeClueIdx = 0;
      this.hoverClueIdx = -1;

      // Agent NOVA state
      this.nova = {
        x: 490,
        targetX: 490,
        y: FLOOR_Y,
        facing: -1, // -1 left toward zombies, 1 right toward door
        pose: 'idle', // idle | shoot | hit | heal | weld | sprint
        poseTimer: 0,
        stride: 0
      };

      // Pursuing Zombie Horde state
      this.hordeBaseX = 128; // target X from ecgState
      this.hordeX = 128;
      this.hordeKnockback = 0;
      this.hordeStun = 0;
      this.lungeOffset = 0;

      // Cutscene & VFX state
      this.doorOpen = 0;
      this.sprintCb = null;
      this.sprintTimer = 0;
      this.beam = null; // { x1, y1, x2, y2, color, life, maxLife }
      this.shieldDome = 0;
      this.slamFlash = 0;
      this.shakeMag = 0;
      this.scanProgress = -1;
      this.particles = [];
      this.sparks = [];
      this.floats = [];

      this.reducedMotion = Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );

      this.initAmbientParticles();
      this.bindResize();
      this.bindPointer();
      this.resize();
      this.render(); // Static first frame (Pre-Login Freeze compliant)
    }

    loadSectorBg(idx) {
      if (this.bgImages[idx]) return;
      const meta = SECTOR_META[idx];
      if (!meta) return;
      const img = new Image();
      img.onload = () => {
        this.bgReady[idx] = true;
        if (!this.running) this.render();
      };
      img.src = meta.bgUrl;
      this.bgImages[idx] = img;
    }

    preloadOtherSectors() {
      [1, 2, 3].forEach((i) => this.loadSectorBg(i));
    }

    initAmbientParticles() {
      this.particles = Array.from({ length: 34 }, () => ({
        x: Math.random() * LOGICAL_W,
        y: Math.random() * LOGICAL_H,
        r: 1.4 + Math.random() * 2.8,
        vy: -12 - Math.random() * 20,
        vx: (Math.random() - 0.5) * 14,
        phase: Math.random() * Math.PI * 2
      }));
    }

    bindResize() {
      if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
        this.ro = new ResizeObserver(() => {
          if (this._resizeRaf) cancelAnimationFrame(this._resizeRaf);
          this._resizeRaf = requestAnimationFrame(() => {
            this._resizeRaf = null;
            this.resize();
            if (!this.running) this.render();
          });
        });
        this.ro.observe(this.canvas.parentElement);
      }
      window.addEventListener('resize', () => {
        this.resize();
        if (!this.running) this.render();
      });
    }

    resize() {
      const parent = this.canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : this.canvas.getBoundingClientRect();
      const cssW = Math.max(320, Math.floor(rect.width || LOGICAL_W));
      const cssH = Math.max(150, Math.floor(rect.height || LOGICAL_H));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(cssW * dpr);
      this.canvas.height = Math.round(cssH * dpr);
      this.scaleX = this.canvas.width / LOGICAL_W;
      this.scaleY = this.canvas.height / LOGICAL_H;
    }

    toLogicalCoords(e) {
      const rect = this.canvas.getBoundingClientRect();
      const lx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_W;
      const ly = ((e.clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_H;
      return { lx, ly };
    }

    findHotspotAt(lx, ly) {
      let best = -1;
      let bestDist = 52;
      this.clues.forEach((c, idx) => {
        const d = Math.hypot(lx - c.x, ly - c.y);
        if (d < bestDist) {
          bestDist = d;
          best = idx;
        }
      });
      return best;
    }

    bindPointer() {
      this.canvas.addEventListener('pointermove', (e) => {
        const { lx, ly } = this.toLogicalCoords(e);
        const idx = this.findHotspotAt(lx, ly);
        this.hoverClueIdx = idx;
        this.canvas.style.cursor = idx >= 0 && this.clues[idx]?.status === 'locked' ? 'pointer' : 'default';
      });
      this.canvas.addEventListener('pointerleave', () => {
        this.hoverClueIdx = -1;
        this.canvas.style.cursor = 'default';
      });
      this.canvas.addEventListener('pointerdown', (e) => {
        if (this.paused || this.nova.pose === 'sprint') return;
        const { lx, ly } = this.toLogicalCoords(e);
        const idx = this.findHotspotAt(lx, ly);
        if (idx >= 0 && this.clues[idx]?.status === 'locked' && typeof this.cb.onSelectHotspot === 'function') {
          this.cb.onSelectHotspot(idx);
        }
      });
    }

    startLoop() {
      if (this.running) return;
      this.running = true;
      this.lastMs = performance.now();
      const tick = (now) => {
        if (!this.running) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastMs) / 1000));
        this.lastMs = now;
        if (!this.paused) this.update(dt);
        this.render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stopLoop() {
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    setPaused(paused) {
      this.paused = Boolean(paused);
    }

    setSector(idx) {
      this.sectorIdx = Math.max(0, Math.min(SECTOR_META.length - 1, idx));
      this.loadSectorBg(this.sectorIdx);
      this.doorOpen = 0;
      this.sprintCb = null;
      this.nova.x = 475;
      this.nova.targetX = 475;
      this.nova.facing = -1;
      this.nova.pose = 'idle';
      this.nova.poseTimer = 0;
      this.hordeKnockback = 42; // Fresh distance gap after sealing previous door
      this.lungeOffset = 0;
      if (!this.running) this.render();
    }

    setECGState(state) {
      this.ecgState = state || 'fine';
      if (this.ecgState === 'fine') this.hordeBaseX = 118;
      else if (this.ecgState === 'caution') this.hordeBaseX = 215;
      else this.hordeBaseX = 305;
      if (!this.running) this.render();
    }

    setClueNodes(fragments, activeIdx) {
      const list = Array.isArray(fragments) ? fragments : [];
      const coords = HOTSPOT_LAYOUTS[list.length] || HOTSPOT_LAYOUTS[3];
      this.clues = list.map((f, i) => {
        const pt = coords[i % coords.length];
        return {
          label: f.clueName || `線索 ${i + 1}`,
          icon: f.clueIcon || '🔍',
          code: f.code || '??',
          status: f.status || 'locked',
          x: pt[0],
          y: pt[1]
        };
      });
      this.activeClueIdx = typeof activeIdx === 'number' ? activeIdx : 0;

      // Move NOVA slightly near the active clue hotspot while staying between zombies & clues
      const active = this.clues[this.activeClueIdx];
      if (active && this.nova.pose !== 'sprint') {
        this.nova.targetX = Math.max(445, Math.min(540, active.x - 100));
      }
      if (!this.running) this.render();
    }

    triggerCorrectPulse() {
      this.nova.facing = -1;
      this.nova.pose = 'shoot';
      this.nova.poseTimer = 0.56;
      this.hordeKnockback = 68;
      this.hordeStun = 0.72;
      this.shakeMag = this.reducedMotion ? 0 : 6;

      const hitX = Math.max(60, this.hordeX + 42);
      this.beam = {
        x1: this.nova.x - 24,
        y1: this.nova.y - 54,
        x2: hitX,
        y2: this.nova.y - 52,
        color: '#38bdf8',
        life: 0.36,
        maxLife: 0.36
      };
      this.spawnSparks(hitX, this.nova.y - 52, '#34d399', 22);
      this.addFloat(hitX + 20, this.nova.y - 106, '⚡ 擊退感染體！', '#a7f3d0', '#064e3b');
      this.addFloat(this.nova.x + 10, this.nova.y - 118, '✓ 密碼碎片已獲取', '#bae6fd', '#0c4a6e');
    }

    triggerHealShield() {
      this.nova.pose = 'heal';
      this.nova.poseTimer = 0.9;
      this.shieldDome = 1.0;
      this.hordeKnockback = 95;
      this.hordeStun = 0.95;
      this.spawnSparks(this.nova.x, this.nova.y - 50, '#34d399', 30);
      this.addFloat(this.nova.x, this.nova.y - 122, '💉 抗體防護罩！', '#6ee7b7', '#064e3b');
    }

    triggerZombieSlam() {
      this.nova.facing = -1;
      this.nova.pose = 'hit';
      this.nova.poseTimer = 0.65;
      this.lungeOffset = 92;
      this.slamFlash = 1.0;
      this.shakeMag = this.reducedMotion ? 0 : 12;

      const clashX = Math.max(220, this.nova.x - 36);
      this.spawnSparks(clashX, this.nova.y - 54, '#fb7185', 28);
      this.addFloat(clashX, this.nova.y - 118, '⚠️ 喪屍突襲撞擊！', '#fecaca', '#7f1d1d');
    }

    triggerWeldRepair() {
      this.nova.facing = -1;
      this.nova.pose = 'weld';
      this.nova.poseTimer = 0.55;
      this.hordeKnockback = 48;
      this.beam = {
        x1: this.nova.x - 22,
        y1: this.nova.y - 54,
        x2: Math.max(70, this.hordeX + 46),
        y2: this.nova.y - 54,
        color: '#60a5fa',
        life: 0.3,
        maxLife: 0.3
      };
      this.spawnSparks(this.nova.x - 28, this.nova.y - 54, '#38bdf8', 18);
      this.addFloat(this.nova.x, this.nova.y - 116, '⚡ 電弧加固防線', '#bae6fd', '#0c4a6e');
    }

    triggerScannerSweep() {
      this.scanProgress = 0;
      this.spawnSparks(this.nova.x + 28, this.nova.y - 60, '#38bdf8', 16);
      this.addFloat(this.nova.x + 40, this.nova.y - 122, '🔬 藍光掃描 50/50', '#bae6fd', '#0c4a6e');
    }

    playEscapeSprint(onComplete) {
      this.nova.facing = 1;
      this.nova.pose = 'sprint';
      this.nova.poseTimer = 1.1;
      this.sprintTimer = 0.92;
      this.sprintCb = onComplete || null;
      this.lungeOffset = 68;
      this.addFloat(this.nova.x + 60, this.nova.y - 126, '💨 突破防爆門逃脫！', '#fef08a', '#78350f');
    }

    triggerDoorOpen() {
      this.doorOpen = 1;
    }

    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 75 + Math.random() * 220;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 65,
          r: 2 + Math.random() * 2.5,
          life: 0.35 + Math.random() * 0.4,
          maxLife: 0.75,
          color
        });
      }
    }

    addFloat(x, y, text, color, bg) {
      this.floats.push({ x, y, text, color, bg, life: 1.15, maxLife: 1.15 });
    }

    update(dt) {
      const speed = this.reducedMotion ? 0.35 : 1;
      this.time += dt * speed;

      // Decay flashes & shake
      this.slamFlash = Math.max(0, this.slamFlash - dt * 1.8);
      this.shakeMag = Math.max(0, this.shakeMag - dt * 30);
      this.shieldDome = Math.max(0, this.shieldDome - dt * 1.2);
      this.hordeKnockback = Math.max(0, this.hordeKnockback - dt * 44);
      this.hordeStun = Math.max(0, this.hordeStun - dt);
      this.lungeOffset = Math.max(0, this.lungeOffset - dt * 110);

      if (this.beam) {
        this.beam.life -= dt;
        if (this.beam.life <= 0) this.beam = null;
      }

      if (this.scanProgress >= 0) {
        this.scanProgress += dt * 1.65;
        if (this.scanProgress > 1.12) this.scanProgress = -1;
      }

      // Smooth horde X toward target
      const targetHordeX = Math.max(55, this.hordeBaseX - this.hordeKnockback + this.lungeOffset);
      this.hordeX += (targetHordeX - this.hordeX) * Math.min(1, dt * 6.5);

      // NOVA movement & sprint escape cutscene
      if (this.nova.pose === 'sprint') {
        this.doorOpen = Math.min(1, this.doorOpen + dt * 3.4);
        this.nova.x += dt * 590;
        this.nova.stride += dt * 18;
        this.sprintTimer -= dt;
        if (Math.random() < 0.65) {
          this.sparks.push({
            x: this.nova.x - 16,
            y: FLOOR_Y - 6,
            vx: -80 - Math.random() * 70,
            vy: -20 - Math.random() * 45,
            r: 3 + Math.random() * 3,
            life: 0.35,
            maxLife: 0.35,
            color: 'rgba(226, 232, 240, 0.85)'
          });
        }
        if (this.sprintTimer <= 0 || this.nova.x > DOOR_X + 60) {
          const cb = this.sprintCb;
          this.sprintCb = null;
          this.nova.pose = 'idle';
          if (typeof cb === 'function') cb();
        }
      } else {
        const dx = this.nova.targetX - this.nova.x;
        if (Math.abs(dx) > 2) {
          this.nova.x += dx * Math.min(1, dt * 7);
          this.nova.stride += dt * 10;
        }
        if (this.nova.poseTimer > 0) {
          this.nova.poseTimer -= dt;
          if (this.nova.poseTimer <= 0) this.nova.pose = 'idle';
        }
      }

      // Ambient particles
      for (const p of this.particles) {
        p.x += (p.vx + Math.sin(this.time * 1.4 + p.phase) * 8) * dt * speed;
        p.y += p.vy * dt * speed;
        if (p.y < -10) { p.y = LOGICAL_H + 8; p.x = Math.random() * LOGICAL_W; }
        if (p.x < -10) p.x = LOGICAL_W + 8;
        if (p.x > LOGICAL_W + 10) p.x = -8;
      }

      // Sparks
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 280 * dt;
        sp.life -= dt;
        if (sp.life <= 0) this.sparks.splice(i, 1);
      }

      // Floating feedback callouts
      for (let i = this.floats.length - 1; i >= 0; i--) {
        const fl = this.floats[i];
        fl.y -= 34 * dt;
        fl.life -= dt;
        if (fl.life <= 0) this.floats.splice(i, 1);
      }
    }

    render() {
      const ctx = this.ctx;
      const meta = SECTOR_META[this.sectorIdx] || SECTOR_META[0];
      ctx.save();
      ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);

      if (this.shakeMag > 0.25) {
        ctx.translate(
          (Math.random() - 0.5) * this.shakeMag * 1.6,
          (Math.random() - 0.5) * this.shakeMag
        );
      }

      // 1. Painted escape-room backdrop (cover crop)
      this.drawBackdrop(ctx, meta);

      // 2. Emergency strobe vignette tint
      const alertBase = this.ecgState === 'danger'
        ? 0.14 + Math.abs(Math.sin(this.time * 5.6)) * 0.14
        : (this.ecgState === 'caution' ? 0.05 + Math.abs(Math.sin(this.time * 2.8)) * 0.05 : 0);
      const redAlpha = Math.min(0.55, alertBase + this.slamFlash * 0.36);
      if (redAlpha > 0.01) {
        ctx.fillStyle = `rgba(220, 38, 38, ${redAlpha})`;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      // 3. Tactical floor grounding strip & dynamic door portal glow
      this.drawDoorOverlay(ctx, meta);

      // 4. Clue power conduits wired toward the right blast door
      this.drawClueConduits(ctx, meta);

      // 5. Laser containment barrier between zombies and NOVA
      this.drawLaserBarrier(ctx, meta);

      // 6. Volumetric flashlight cone aimed at active clue hotspot
      this.drawFlashlight(ctx, meta);

      // 7. Interactive room clue hotspots
      this.drawClueHotspots(ctx, meta);

      // 8. Pursuing Bio-Zombie Horde (+ Sector 4 Tyrant-X boss)
      this.drawZombieHorde(ctx);

      // 9. Protagonist Agent NOVA
      this.drawAgentNova(ctx, meta);

      // 10. Antibody Beam & Shield Dome
      if (this.beam) this.drawBeam(ctx, this.beam);
      if (this.shieldDome > 0.01) this.drawShieldDome(ctx);

      // 11. Atmospheric particles & sparks
      ctx.fillStyle = this.ecgState === 'danger' ? 'rgba(248, 113, 113, 0.35)' : `rgba(${meta.accentRgb}, 0.28)`;
      for (const p of this.particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const sp of this.sparks) {
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 12. Speed lines during sprint escape
      if (this.nova.pose === 'sprint') {
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
        ctx.lineWidth = 2.5;
        for (let i = 0; i < 10; i++) {
          const ly = 36 + i * 26;
          const lx = ((this.time * 1200 + i * 190) % (LOGICAL_W + 200)) - 120;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx - 110, ly);
          ctx.stroke();
        }
      }

      // 13. Blue-Light Scanner UV Sweep Curtain
      if (this.scanProgress >= 0) {
        const sx = LOGICAL_W * Math.min(1, this.scanProgress);
        const lg = ctx.createLinearGradient(sx - 90, 0, sx + 16, 0);
        lg.addColorStop(0, 'rgba(56, 189, 248, 0)');
        lg.addColorStop(0.75, 'rgba(56, 189, 248, 0.36)');
        lg.addColorStop(0.95, 'rgba(224, 242, 254, 0.96)');
        lg.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = lg;
        ctx.fillRect(sx - 90, 0, 106, LOGICAL_H);
      }

      // 14. Floating tactical callouts
      for (const fl of this.floats) {
        const a = Math.min(1, (fl.life / fl.maxLife) * 1.4);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = '800 15px "Noto Sans TC", sans-serif';
        const tw = ctx.measureText(fl.text).width;
        const px = Math.max(90, Math.min(LOGICAL_W - 90, fl.x));
        ctx.fillStyle = fl.bg;
        ctx.strokeStyle = fl.color;
        ctx.lineWidth = 2;
        this.roundRect(ctx, px - tw / 2 - 12, fl.y - 14, tw + 24, 28, 14);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = fl.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(fl.text, px, fl.y);
        ctx.restore();
      }

      ctx.restore();
    }

    drawBackdrop(ctx, meta) {
      const img = this.bgImages[this.sectorIdx];
      if (img && this.bgReady[this.sectorIdx]) {
        const ir = img.width / Math.max(1, img.height);
        const cr = LOGICAL_W / LOGICAL_H;
        let sx = 0, sy = 0, sw = img.width, sh = img.height;
        if (ir > cr) {
          sw = img.height * cr;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / cr;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, LOGICAL_W, LOGICAL_H);
        // Subtle vignette so characters & hotspots pop vividly
        const vg = ctx.createLinearGradient(0, 0, LOGICAL_W, 0);
        vg.addColorStop(0, 'rgba(6, 12, 22, 0.56)');
        vg.addColorStop(0.32, 'rgba(6, 12, 22, 0.22)');
        vg.addColorStop(0.75, 'rgba(6, 12, 22, 0.14)');
        vg.addColorStop(1, 'rgba(6, 12, 22, 0.36)');
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
        g.addColorStop(0, meta.fallbackTop);
        g.addColorStop(1, meta.fallbackBot);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      // Soft bottom floor contact strip
      const fg = ctx.createLinearGradient(0, FLOOR_Y - 12, 0, LOGICAL_H);
      fg.addColorStop(0, 'rgba(8, 16, 28, 0)');
      fg.addColorStop(1, 'rgba(5, 11, 20, 0.65)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, FLOOR_Y - 12, LOGICAL_W, LOGICAL_H - FLOOR_Y + 12);
    }

    drawDoorOverlay(ctx, meta) {
      const allDone = this.clues.length > 0 && this.clues.every((c) => c.status !== 'locked');
      const dx = 948;
      const dy = 48;
      const dw = 132;
      const dh = 224;

      // Bright exit glow behind sliding door when unlocking / sprinting
      if (allDone || this.doorOpen > 0.05) {
        const intensity = Math.max(allDone ? 0.38 + Math.sin(this.time * 5) * 0.12 : 0, this.doorOpen * 0.9);
        const eg = ctx.createRadialGradient(dx + dw * 0.5, dy + dh * 0.55, 8, dx + dw * 0.5, dy + dh * 0.55, 145);
        eg.addColorStop(0, this.sectorIdx === 3 ? `rgba(254, 240, 138, ${intensity})` : `rgba(110, 231, 183, ${intensity})`);
        eg.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = eg;
        ctx.fillRect(dx - 70, dy - 30, dw + 140, dh + 60);
      }

      // Door status beacon light strip
      const beaconColor = allDone ? '#34d399' : (this.ecgState === 'danger' ? '#ef4444' : meta.accent);
      ctx.save();
      ctx.strokeStyle = beaconColor;
      ctx.lineWidth = 3;
      this.roundRect(ctx, dx, dy, dw, dh, 10);
      ctx.stroke();

      // Door top sign
      ctx.fillStyle = 'rgba(8, 18, 33, 0.85)';
      this.roundRect(ctx, dx + 10, dy - 16, dw - 20, 22, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = beaconColor;
      ctx.font = '800 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.sectorIdx === 3 ? (allDone ? 'BOARD TRAIN ▶' : 'EVAC LOCK') : (allDone ? 'UNLOCK ▶' : 'SEALED'), dx + dw / 2, dy - 5);

      // Lock bolt LEDs along left edge of blast door
      this.clues.forEach((c, i) => {
        const by = dy + 42 + i * Math.min(40, (dh - 72) / Math.max(1, this.clues.length - 1 || 1));
        const col = c.status === 'unlocked' ? '#34d399' : (c.status === 'patched' ? '#fbbf24' : '#475569');
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(dx + 2, by, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#091322';
        ctx.lineWidth = 2;
        ctx.stroke();
      });
      ctx.restore();
    }

    drawClueConduits(ctx) {
      const targetX = 950;
      this.clues.forEach((c, i) => {
        if (c.status === 'locked') return;
        const targetY = 90 + i * Math.min(40, 152 / Math.max(1, this.clues.length - 1 || 1));
        const col = c.status === 'unlocked' ? '#34d399' : '#fbbf24';
        ctx.save();
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -this.time * 42;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.quadraticCurveTo((c.x + targetX) * 0.5, c.y - 26, targetX, targetY);
        ctx.stroke();
        ctx.restore();
      });
    }

    drawLaserBarrier(ctx) {
      const bx = this.ecgState === 'fine' ? 245 : (this.ecgState === 'caution' ? 322 : 388);
      if (this.ecgState === 'danger') return; // Barrier shattered!
      const col = this.ecgState === 'fine' ? 'rgba(56, 189, 248, 0.55)' : 'rgba(251, 191, 36, 0.45)';
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = this.ecgState === 'caution' ? 1.8 : 2.6;
      const flicker = this.ecgState === 'caution' ? (Math.sin(this.time * 28) > -0.2 ? 1 : 0.2) : 1;
      ctx.globalAlpha = flicker;
      for (const y of [82, 134, 186, 232]) {
        ctx.beginPath();
        ctx.moveTo(bx, y);
        ctx.lineTo(bx + 18, y + 6);
        ctx.stroke();
      }
      // Vertical emitter beam
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx + 9, 44);
      ctx.lineTo(bx + 9, FLOOR_Y);
      ctx.stroke();
      ctx.restore();
    }

    drawFlashlight(ctx, meta) {
      if (this.nova.pose === 'sprint') return;
      const active = this.clues[this.activeClueIdx];
      if (!active || active.status !== 'locked') return;
      ctx.save();
      const ox = this.nova.x + 12;
      const oy = this.nova.y - 58;
      const ang = Math.atan2(active.y - oy, active.x - ox);
      const dist = Math.hypot(active.x - ox, active.y - oy) + 32;
      const spread = 0.22;

      const grad = ctx.createLinearGradient(ox, oy, active.x, active.y);
      grad.addColorStop(0, `rgba(${meta.accentRgb}, 0.34)`);
      grad.addColorStop(1, `rgba(${meta.accentRgb}, 0.02)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + Math.cos(ang - spread) * dist, oy + Math.sin(ang - spread) * dist);
      ctx.lineTo(ox + Math.cos(ang + spread) * dist, oy + Math.sin(ang + spread) * dist);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawClueHotspots(ctx, meta) {
      this.clues.forEach((c, idx) => {
        const isActive = idx === this.activeClueIdx && c.status === 'locked';
        const isHover = idx === this.hoverClueIdx && c.status === 'locked';
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.5 + idx);
        const rad = isActive ? 26 + pulse * 4 : (isHover ? 25 : 21);

        ctx.save();
        // Outer target reticle ring
        const strokeCol = c.status === 'unlocked'
          ? '#34d399'
          : (c.status === 'patched' ? '#fbbf24' : (isActive ? '#fde047' : meta.accent));

        if (isActive || isHover) {
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = 2.2;
          ctx.setLineDash([7, 5]);
          ctx.beginPath();
          ctx.arc(c.x, c.y, rad + 9, this.time * 1.4, this.time * 1.4 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Glow disc
        ctx.fillStyle = c.status === 'unlocked'
          ? 'rgba(5, 150, 105, 0.88)'
          : (c.status === 'patched' ? 'rgba(217, 119, 6, 0.9)' : 'rgba(9, 19, 34, 0.86)');
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = isActive ? 3.2 : 2.2;
        ctx.beginPath();
        ctx.arc(c.x, c.y, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Emoji icon
        ctx.font = isActive ? '22px sans-serif' : '18px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(c.status === 'unlocked' ? '✅' : (c.status === 'patched' ? '⚡' : c.icon), c.x, c.y + 1);

        // Label capsule below hotspot
        const tagText = c.status === 'locked'
          ? (isActive ? `🔍 ${c.label}` : c.label)
          : `${c.code} ${c.status === 'unlocked' ? '已破譯' : '已焊封'}`;
        ctx.font = '800 11.5px "Noto Sans TC", sans-serif';
        const tw = ctx.measureText(tagText).width;
        ctx.fillStyle = isActive ? 'rgba(15, 23, 42, 0.94)' : 'rgba(9, 19, 34, 0.78)';
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.4;
        this.roundRect(ctx, c.x - tw / 2 - 8, c.y + rad + 6, tw + 16, 20, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = c.status === 'locked' ? (isActive ? '#fef08a' : '#e2e8f0') : '#ffffff';
        ctx.fillText(tagText, c.x, c.y + rad + 16);

        ctx.restore();
      });
    }

    drawZombieHorde(ctx) {
      const base = this.hordeX;
      const isBoss = this.sectorIdx === 3;
      const isCautionOrDanger = this.ecgState !== 'fine';

      // Back zombie
      this.drawSingleZombie(ctx, base - 58, FLOOR_Y, 0.86, 0.7, '#334155', '#4ade80', false);
      // Mid zombie (fast crouching Bio-Hunter when caution/danger)
      this.drawSingleZombie(ctx, base - 16, FLOOR_Y + 2, isCautionOrDanger ? 0.95 : 0.9, 2.1, '#1e293b', isCautionOrDanger ? '#fb7185' : '#38bdf8', false);
      // Front lead zombie OR Sector 4 TYRANT-X Boss!
      this.drawSingleZombie(
        ctx,
        base + 30,
        FLOOR_Y + 4,
        isBoss ? 1.28 : 1.0,
        3.7,
        isBoss ? '#1f172a' : '#0f172a',
        isBoss ? '#f59e0b' : (this.ecgState === 'danger' ? '#ef4444' : '#4ade80'),
        isBoss
      );
    }

    drawSingleZombie(ctx, x, y, scale, phase, suitColor, eyeColor, isBoss) {
      const stunJitter = this.hordeStun > 0 ? Math.sin(this.time * 45) * 4 : 0;
      const shamble = Math.sin(this.time * (this.ecgState === 'danger' ? 6.2 : 3.2) + phase);
      const lean = this.hordeStun > 0 ? -0.22 : (0.14 + shamble * 0.06);

      ctx.save();
      ctx.translate(x + stunJitter, y);
      ctx.scale(scale, scale);

      // Contact shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Legs
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, -34);
      ctx.lineTo(-10 + shamble * 8, -4);
      ctx.moveTo(8, -34);
      ctx.lineTo(12 - shamble * 8, -4);
      ctx.stroke();

      // Torso (angled menacingly forward)
      ctx.save();
      ctx.translate(0, -34);
      ctx.rotate(lean);

      // Lab coat / armored mutant chest
      ctx.fillStyle = suitColor;
      ctx.strokeStyle = isBoss ? '#f59e0b' : '#475569';
      ctx.lineWidth = 2;
      this.roundRect(ctx, -16, -42, 32, 46, 8);
      ctx.fill();
      ctx.stroke();

      // Boss glowing amber chest core
      if (isBoss) {
        const corePulse = 0.65 + 0.35 * Math.sin(this.time * 7);
        ctx.fillStyle = `rgba(251, 191, 36, ${corePulse})`;
        ctx.beginPath();
        ctx.arc(4, -22, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outstretched reaching arms
      ctx.strokeStyle = isBoss ? '#334155' : '#64748b';
      ctx.lineWidth = isBoss ? 10 : 7;
      ctx.beginPath();
      ctx.moveTo(8, -30);
      ctx.lineTo(36, -26 + shamble * 7);
      ctx.stroke();

      // Head silhouette
      ctx.fillStyle = isBoss ? '#27272a' : '#475569';
      ctx.beginPath();
      ctx.arc(2, -56, 15, 0, Math.PI * 2);
      ctx.fill();

      // Glowing bio-eyes (cool stylized sci-fi threat, zero gore)
      ctx.fillStyle = eyeColor;
      ctx.shadowColor = eyeColor;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(10, -58, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.restore();

      if (isBoss) {
        ctx.font = '900 10px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fef08a';
        ctx.fillText('TYRANT-X', 2, -112);
      }

      ctx.restore();
    }

    drawAgentNova(ctx, meta) {
      const n = this.nova;
      const bob = n.pose === 'sprint'
        ? Math.abs(Math.sin(n.stride)) * -7
        : Math.sin(this.time * 3.5) * 2.5;
      const recoil = n.pose === 'shoot' ? 8 : (n.pose === 'hit' ? 12 : 0);

      ctx.save();
      ctx.translate(n.x + (n.facing === -1 ? recoil : -recoil), n.y + bob);

      // Contact shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, -bob, 28, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(n.facing, 1);

      // Legs
      const legSwing = n.pose === 'sprint' ? Math.sin(n.stride) * 16 : 0;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, -34);
      ctx.lineTo(-8 - legSwing, -4);
      ctx.moveTo(8, -34);
      ctx.lineTo(10 + legSwing, -4);
      ctx.stroke();

      // Tactical boots trim
      ctx.fillStyle = meta.accent;
      ctx.fillRect(-13 - legSwing, -8, 10, 5);
      ctx.fillRect(5 + legSwing, -8, 10, 5);

      // Torso (Titanium-white tactical armor jacket)
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2.2;
      this.roundRect(ctx, -16, -78, 32, 46, 9);
      ctx.fill();
      ctx.stroke();

      // Backpack bio-tank
      ctx.fillStyle = '#0ea5e9';
      this.roundRect(ctx, -25, -72, 11, 28, 4);
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Scarf / cape fluttering during sprint
      ctx.fillStyle = '#ef4444';
      const scarfWave = Math.sin(this.time * 12) * 5;
      ctx.beginPath();
      ctx.moveTo(-8, -76);
      ctx.lineTo(-28 - (n.pose === 'sprint' ? 18 : 4), -72 + scarfWave);
      ctx.lineTo(-24 - (n.pose === 'sprint' ? 14 : 2), -64 + scarfWave);
      ctx.lineTo(-8, -68);
      ctx.closePath();
      ctx.fill();

      // Helmet & glowing visor
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, -93, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = meta.accent;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      this.roundRect(ctx, 2, -98, 14, 9, 4);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Weapon arm (Pulse Blaster / Energy Buckler on hit)
      if (n.pose === 'hit') {
        ctx.strokeStyle = '#38bdf8';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(24, -56, 26, -1.1, 1.1);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#334155';
        ctx.fillRect(10, -60, 26, 8);
        ctx.fillStyle = n.pose === 'shoot' ? '#34d399' : '#38bdf8';
        ctx.fillRect(32, -61, 8, 10);
      }

      ctx.restore();
    }

    drawBeam(ctx, b) {
      const a = b.life / b.maxLife;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 14 * a + 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5 * a + 1;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.restore();
    }

    drawShieldDome(ctx) {
      const r = 56 + (1 - this.shieldDome) * 165;
      ctx.save();
      ctx.globalAlpha = this.shieldDome * 0.85;
      ctx.strokeStyle = '#34d399';
      ctx.fillStyle = 'rgba(52, 211, 153, 0.16)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(this.nova.x, this.nova.y - 48, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    roundRect(ctx, x, y, w, h, r) {
      const rad = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    }
  }

  global.BioHiveRenderer = BioHiveRenderer;
})(window);

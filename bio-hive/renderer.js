/**
 * 蜂巢實驗室：生化防爆門密室逃脫 — 60fps HiDPI 3D 全景實驗室與裝甲防爆門渲染引擎 (renderer.js)
 *  - 四大地下蜂巢區段：
 *    0: SECTOR 01 檢體冷藏庫（低溫液態氮冷凍艙 + 氣泡 + 冰霧）
 *    1: SECTOR 02 病毒分析室（無菌隔離玻璃 + 3D 旋轉病毒蛋白衣全息投影 + UV 光束）
 *    2: SECTOR 03 基因定序核心（雙側旋轉 3D DNA 雙股螺旋光柱 + 數據流）
 *    3: SECTOR 04 地下列車逃生氣閘（防爆窗後的地下磁浮逃生列車雙頭燈與登車警示燈）
 *  - 中央雙開裝甲防爆門：八角形轉鎖核心、液壓鎖栓隨密碼碎片逐顆充能、答錯觸發喪屍撞門火花＋爪痕凹陷
 *  - 嚴守 Pre-Login Freeze：建立實體時僅繪製靜態第一幀，直到呼叫 startLoop() 才啟動動畫循環
 */
(function (global) {
  'use strict';

  const DEFAULT_W = 1120;
  const DEFAULT_H = 260;

  const SECTOR_META = [
    {
      code: 'SECTOR 01',
      name: '檢體冷藏庫',
      tag: 'SECTOR 01 // CRYO VAULT',
      bgTop: '#071a2b',
      bgMid: '#0b263d',
      bgBot: '#061321',
      accent: '#38bdf8',
      accentDim: 'rgba(56, 189, 248, 0.24)',
      floorGlow: 'rgba(14, 165, 233, 0.18)',
      rib: 'rgba(125, 211, 252, 0.22)'
    },
    {
      code: 'SECTOR 02',
      name: '病毒分析室',
      tag: 'SECTOR 02 // VIROLOGY LAB',
      bgTop: '#16132c',
      bgMid: '#1f1b40',
      bgBot: '#0a1020',
      accent: '#a78bfa',
      accentDim: 'rgba(167, 139, 250, 0.26)',
      floorGlow: 'rgba(139, 92, 246, 0.18)',
      rib: 'rgba(196, 181, 253, 0.22)'
    },
    {
      code: 'SECTOR 03',
      name: '基因定序核心',
      tag: 'SECTOR 03 // GENOME CORE',
      bgTop: '#081d26',
      bgMid: '#0d2c37',
      bgBot: '#051118',
      accent: '#2dd4bf',
      accentDim: 'rgba(45, 212, 191, 0.25)',
      floorGlow: 'rgba(20, 184, 166, 0.2)',
      rib: 'rgba(94, 234, 212, 0.24)'
    },
    {
      code: 'SECTOR 04',
      name: '地下列車逃生氣閘',
      tag: 'SECTOR 04 // EVAC AIRLOCK',
      bgTop: '#1b1a14',
      bgMid: '#1d2734',
      bgBot: '#09101a',
      accent: '#fbbf24',
      accentDim: 'rgba(251, 191, 36, 0.26)',
      floorGlow: 'rgba(245, 158, 11, 0.18)',
      rib: 'rgba(253, 224, 71, 0.22)'
    }
  ];

  global.BIOHIVE_SECTORS = SECTOR_META;

  class BioHiveRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.w = DEFAULT_W;
      this.h = DEFAULT_H;
      this.dpr = 1;

      this.sectorIdx = 0;
      this.ecgState = 'fine'; // 'fine' | 'caution' | 'danger'
      this.fragments = [];
      this.paused = false;
      this.running = false;
      this.rafId = null;
      this.lastMs = 0;
      this.time = 0;

      // Dynamic feedback states
      this.doorOpen = 0; // 0..1
      this.targetDoorOpen = 0;
      this.hubAngle = 0;
      this.slamFlash = 0;
      this.slamShake = 0;
      this.clawMarks = 0; // per-door scratch decals (reset on entering new sector)
      this.weldFlash = 0;
      this.pulseFlash = 0;
      this.scanProgress = -1; // -1 inactive, 0..1 active

      this.particles = [];
      this.sparks = [];
      this.reducedMotion = Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );

      this.initParticles();
      this.bindResize();
      this.resize();
      this.render(); // Static first frame only (Pre-Login Freeze compliant)
    }

    initParticles() {
      this.particles = [];
      for (let i = 0; i < 36; i++) {
        this.particles.push({
          x: Math.random(),
          y: Math.random(),
          r: 1.2 + Math.random() * 2.4,
          vy: 0.03 + Math.random() * 0.08,
          drift: (Math.random() - 0.5) * 0.025,
          phase: Math.random() * Math.PI * 2
        });
      }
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
      const w = Math.max(320, Math.floor(rect.width || DEFAULT_W));
      const h = Math.max(150, Math.floor(rect.height || DEFAULT_H));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (w === this.w && h === this.h && dpr === this.dpr && this.canvas.width === Math.floor(w * dpr)) return;
      this.w = w;
      this.h = h;
      this.dpr = dpr;
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    startLoop() {
      if (this.running) return;
      this.running = true;
      this.lastMs = performance.now();
      const tick = (now) => {
        if (!this.running) return;
        const rawDt = (now - this.lastMs) / 1000;
        this.lastMs = now;
        const dt = Math.min(0.05, Math.max(0.001, rawDt));
        if (!this.paused) {
          this.update(dt);
        }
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
      this.targetDoorOpen = 0;
      this.doorOpen = 0;
      this.clawMarks = 0; // Fresh blast door decals for each newly entered sector
      if (!this.running) this.render();
    }

    setECGState(state) {
      this.ecgState = state || 'fine';
      if (this.ecgState === 'fine') this.clawMarks = 0;
      else if (this.ecgState === 'caution') this.clawMarks = Math.max(1, this.clawMarks);
      else this.clawMarks = 2;
      if (!this.running) this.render();
    }

    setFragments(arr) {
      this.fragments = Array.isArray(arr) ? arr.slice() : [];
      if (!this.running) this.render();
    }

    triggerCorrectPulse() {
      this.pulseFlash = 1.0;
      this.hubAngle += Math.PI / 4;
      this.spawnSparks(this.w * 0.5, this.h * 0.5, '#34d399', 14);
    }

    triggerZombieSlam() {
      this.slamFlash = 1.0;
      this.slamShake = this.reducedMotion ? 0 : 10;
      this.clawMarks = Math.min(2, this.clawMarks + 1);
      this.spawnSparks(this.w * 0.5 + (Math.random() - 0.5) * 80, this.h * 0.48, '#fb923c', 26);
    }

    triggerWeldRepair() {
      this.weldFlash = 1.0;
      this.spawnSparks(this.w * 0.5, this.h * 0.52, '#38bdf8', 22);
    }

    triggerScannerSweep() {
      this.scanProgress = 0;
    }

    triggerDoorOpen() {
      this.targetDoorOpen = 1;
      this.hubAngle += Math.PI * 0.75;
    }

    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 190;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          life: 0.45 + Math.random() * 0.45,
          maxLife: 0.9,
          color
        });
      }
    }

    update(dt) {
      const speedMult = this.reducedMotion ? 0.35 : 1;
      this.time += dt * speedMult;

      this.doorOpen += (this.targetDoorOpen - this.doorOpen) * Math.min(1, dt * 4.5);
      this.slamFlash = Math.max(0, this.slamFlash - dt * 1.9);
      this.slamShake = Math.max(0, this.slamShake - dt * 28);
      this.weldFlash = Math.max(0, this.weldFlash - dt * 1.6);
      this.pulseFlash = Math.max(0, this.pulseFlash - dt * 2.0);

      if (this.scanProgress >= 0) {
        this.scanProgress += dt * 1.55;
        if (this.scanProgress > 1.1) this.scanProgress = -1;
      }

      for (const p of this.particles) {
        p.y -= p.vy * dt * speedMult;
        p.x += Math.sin(this.time * 1.5 + p.phase) * p.drift * dt;
        if (p.y < -0.05) {
          p.y = 1.05;
          p.x = Math.random();
        }
        if (p.x < 0) p.x = 1;
        if (p.x > 1) p.x = 0;
      }

      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 240 * dt;
        sp.life -= dt;
        if (sp.life <= 0) this.sparks.splice(i, 1);
      }
    }

    render() {
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;
      const meta = SECTOR_META[this.sectorIdx] || SECTOR_META[0];
      const t = this.time;

      ctx.save();
      if (this.slamShake > 0.2) {
        const sx = (Math.random() - 0.5) * this.slamShake * 1.6;
        const sy = (Math.random() - 0.5) * this.slamShake;
        ctx.translate(sx, sy);
      }

      // 1. Background gradient
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, meta.bgTop);
      bg.addColorStop(0.58, meta.bgMid);
      bg.addColorStop(1, meta.bgBot);
      ctx.fillStyle = bg;
      ctx.fillRect(-20, -20, w + 40, h + 40);

      // Emergency red tint during alarm/danger
      const dangerPulse = this.ecgState === 'danger'
        ? 0.14 + Math.abs(Math.sin(t * 5.2)) * 0.16
        : (this.ecgState === 'caution' ? 0.06 + Math.abs(Math.sin(t * 2.5)) * 0.05 : 0);
      const totalAlert = Math.min(0.65, dangerPulse + this.slamFlash * 0.48);
      if (totalAlert > 0.01) {
        ctx.fillStyle = `rgba(220, 38, 38, ${totalAlert})`;
        ctx.fillRect(0, 0, w, h);
      }

      // 2. 3D Perspective Corridor Ribs & Floor Grid
      this.drawCorridor(ctx, w, h, meta, t);

      // 3. Left & Right Sector-Specific Containment Bays
      this.drawSectorProps(ctx, w, h, meta, t);

      // 4. Central Armored Blast Door + Hydraulic Bolts
      this.drawBlastDoor(ctx, w, h, meta, t);

      // 5. Atmospheric mist & particles
      this.drawParticles(ctx, w, h, meta);

      // 6. Sparks (slam / correct / weld)
      for (const sp of this.sparks) {
        const alpha = Math.max(0, sp.life / sp.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 7. UV Scanner Laser Curtain Sweep
      if (this.scanProgress >= 0) {
        const sx = w * Math.min(1, this.scanProgress);
        const lg = ctx.createLinearGradient(sx - 60, 0, sx + 12, 0);
        lg.addColorStop(0, 'rgba(56, 189, 248, 0)');
        lg.addColorStop(0.7, 'rgba(56, 189, 248, 0.38)');
        lg.addColorStop(0.95, 'rgba(224, 242, 254, 0.95)');
        lg.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = lg;
        ctx.fillRect(sx - 60, 0, 72, h);
      }

      // 8. Weld repair cyan-emerald flash
      if (this.weldFlash > 0.01) {
        ctx.fillStyle = `rgba(56, 189, 248, ${this.weldFlash * 0.25})`;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.restore();
    }

    drawCorridor(ctx, w, h, meta, t) {
      const cx = w * 0.5;
      const horizonY = h * 0.44;
      const floorY = h * 0.78;

      // Floor plane
      const fg = ctx.createLinearGradient(0, floorY - 24, 0, h);
      fg.addColorStop(0, 'rgba(9, 19, 34, 0.85)');
      fg.addColorStop(0.5, meta.floorGlow);
      fg.addColorStop(1, '#040a14');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(w * 0.22, floorY);
      ctx.lineTo(w * 0.78, floorY);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Perspective guide lines
      ctx.strokeStyle = meta.rib;
      ctx.lineWidth = 1.2;
      for (const ratio of [-0.5, -0.25, 0, 0.25, 0.5]) {
        ctx.beginPath();
        ctx.moveTo(cx + ratio * w * 0.56, floorY);
        ctx.lineTo(cx + ratio * w * 1.15, h);
        ctx.stroke();
      }

      // Ceiling light strips
      const pulse = 0.55 + 0.35 * Math.sin(t * 2.4);
      ctx.fillStyle = this.ecgState === 'danger'
        ? `rgba(248, 113, 113, ${pulse * 0.7})`
        : (this.ecgState === 'caution' ? `rgba(251, 191, 36, ${pulse * 0.65})` : meta.accentDim);
      for (let i = 0; i < 3; i++) {
        const y = h * (0.09 + i * 0.085);
        const span = w * (0.44 - i * 0.09);
        ctx.fillRect(cx - span, y, span * 2, 4);
      }

      // Corridor bulkhead ribs
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 2;
      for (const scale of [0.16, 0.29]) {
        ctx.beginPath();
        ctx.moveTo(w * scale, 0);
        ctx.lineTo(w * (scale + 0.06), horizonY);
        ctx.lineTo(w * scale, h);
        ctx.stroke();

        const rx = 1 - scale;
        ctx.beginPath();
        ctx.moveTo(w * rx, 0);
        ctx.lineTo(w * (rx - 0.06), horizonY);
        ctx.lineTo(w * rx, h);
        ctx.stroke();
      }
    }

    drawSectorProps(ctx, w, h, meta, t) {
      const leftX = w * 0.13;
      const rightX = w * 0.87;
      const midY = h * 0.48;

      if (this.sectorIdx === 0) {
        this.drawCryoPod(ctx, leftX, midY, h * 0.54, meta.accent, t);
        this.drawCryoPod(ctx, rightX, midY, h * 0.54, meta.accent, t + 1.8);
      } else if (this.sectorIdx === 1) {
        this.drawVirusHolo(ctx, leftX, midY - 4, h * 0.19, meta.accent, t);
        this.drawVirusHolo(ctx, rightX, midY - 4, h * 0.19, '#38bdf8', -t * 0.9);
      } else if (this.sectorIdx === 2) {
        this.drawDNAHelix(ctx, leftX, h * 0.14, h * 0.72, '#2dd4bf', '#38bdf8', t);
        this.drawDNAHelix(ctx, rightX, h * 0.14, h * 0.72, '#38bdf8', '#fbbf24', t + 1.2);
      } else {
        this.drawEvacBeacon(ctx, leftX, midY, h * 0.48, t);
        this.drawEvacBeacon(ctx, rightX, midY, h * 0.48, t + 0.8);
      }
    }

    drawCryoPod(ctx, cx, cy, podH, color, t) {
      const podW = podH * 0.46;
      const x = cx - podW / 2;
      const y = cy - podH / 2;

      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, podH * 0.65);
      glow.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, podH * 0.65, 0, Math.PI * 2);
      ctx.fill();

      const g = ctx.createLinearGradient(x, y, x + podW, y);
      g.addColorStop(0, 'rgba(14, 165, 233, 0.42)');
      g.addColorStop(0.5, 'rgba(186, 230, 253, 0.22)');
      g.addColorStop(1, 'rgba(2, 132, 199, 0.42)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y + 10, podW, podH - 20);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x, y + 10, podW, podH - 20);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x - 5, y, podW + 10, 14);
      ctx.fillRect(x - 5, y + podH - 14, podW + 10, 14);

      ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
      for (let i = 0; i < 4; i++) {
        const by = y + podH - 20 - (((t * 28 + i * 26) % (podH - 36)));
        const bx = cx + Math.sin(t * 2 + i * 1.7) * (podW * 0.26);
        ctx.beginPath();
        ctx.arc(bx, by, 2 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawVirusHolo(ctx, cx, cy, rad, color, t) {
      const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad * 1.9);
      halo.addColorStop(0, 'rgba(167, 139, 250, 0.34)');
      halo.addColorStop(1, 'rgba(167, 139, 250, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy + rad * 1.42, rad * 0.9, rad * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.55);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const r1 = rad * 0.78;
        const r2 = rad * 1.12;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
        ctx.fillStyle = '#e9d5ff';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r2, Math.sin(a) * r2, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * rad * 0.76;
        const py = Math.sin(a) * rad * 0.76;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(139, 92, 246, 0.22)';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    drawDNAHelix(ctx, cx, topY, height, c1, c2, t) {
      const steps = 11;
      const amp = Math.min(34, this.w * 0.032);
      ctx.lineWidth = 2;

      for (let i = 0; i < steps; i++) {
        const p = i / (steps - 1);
        const y = topY + p * height;
        const phase = t * 2.1 + p * Math.PI * 3.1;
        const x1 = cx + Math.sin(phase) * amp;
        const x2 = cx - Math.sin(phase) * amp;

        ctx.strokeStyle = 'rgba(226, 232, 240, 0.36)';
        ctx.beginPath();
        ctx.moveTo(x1, y);
        ctx.lineTo(x2, y);
        ctx.stroke();

        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(x1, y, 4.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.arc(x2, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawEvacBeacon(ctx, cx, cy, bh, t) {
      const bw = bh * 0.56;
      const pulse = 0.5 + 0.5 * Math.sin(t * 4.5);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx - bw * 0.28, cy - bh * 0.45, bw * 0.56, bh * 0.9);
      ctx.fillStyle = `rgba(251, 191, 36, ${0.45 + pulse * 0.5})`;
      ctx.fillRect(cx - bw * 0.14, cy - bh * 0.38, bw * 0.28, bh * 0.72);

      ctx.strokeStyle = `rgba(52, 211, 153, ${0.35 + pulse * 0.5})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy - bh * 0.36, 12, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawBlastDoor(ctx, w, h, meta, t) {
      const cx = w * 0.5;
      const doorW = Math.min(w * 0.42, 420);
      const doorH = h * 0.84;
      const dx = cx - doorW / 2;
      const dy = h * 0.08;
      const slide = this.doorOpen * (doorW * 0.46);

      const bg = ctx.createRadialGradient(cx, dy + doorH * 0.5, 10, cx, dy + doorH * 0.5, doorW * 0.58);
      if (this.sectorIdx === 3) {
        bg.addColorStop(0, '#fef08a');
        bg.addColorStop(0.32, '#34d399');
        bg.addColorStop(1, '#052e16');
      } else {
        bg.addColorStop(0, '#bae6fd');
        bg.addColorStop(0.4, meta.accent);
        bg.addColorStop(1, '#081221');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(dx, dy, doorW, doorH);

      ctx.save();
      ctx.beginPath();
      ctx.rect(dx, dy, doorW, doorH);
      ctx.clip();

      const lg = ctx.createLinearGradient(dx - slide, dy, dx + doorW * 0.5 - slide, dy + doorH);
      lg.addColorStop(0, '#2c3e57');
      lg.addColorStop(0.6, '#15243b');
      lg.addColorStop(1, '#0c1627');
      ctx.fillStyle = lg;
      ctx.fillRect(dx - slide, dy, doorW * 0.5, doorH);

      const rg = ctx.createLinearGradient(cx + slide, dy, dx + doorW + slide, dy + doorH);
      rg.addColorStop(0, '#1e3048');
      rg.addColorStop(0.6, '#112035');
      rg.addColorStop(1, '#0a1422');
      ctx.fillStyle = rg;
      ctx.fillRect(cx + slide, dy, doorW * 0.5, doorH);

      ctx.fillStyle = '#f59e0b';
      ctx.globalAlpha = 0.78;
      ctx.fillRect(dx - slide, dy + doorH - 12, doorW * 0.5, 6);
      ctx.fillRect(cx + slide, dy + doorH - 12, doorW * 0.5, 6);
      ctx.globalAlpha = 1;

      const allDone = this.fragments.length > 0 && this.fragments.every((f) => f.status !== 'locked');
      const seamColor = allDone ? '#34d399' : (this.pulseFlash > 0.1 ? '#6ee7b7' : meta.accent);
      ctx.fillStyle = seamColor;
      ctx.globalAlpha = 0.5 + this.pulseFlash * 0.5;
      ctx.fillRect(cx - 2 - slide, dy, 2, doorH);
      ctx.fillRect(cx + slide, dy, 2, doorH);
      ctx.globalAlpha = 1;

      if (this.clawMarks > 0 && this.doorOpen < 0.25) {
        ctx.strokeStyle = `rgba(248, 113, 113, ${0.42 + this.slamFlash * 0.55})`;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        const sets = this.clawMarks;
        for (let s = 0; s < sets; s++) {
          const ox = s === 0 ? cx - doorW * 0.24 : cx + doorW * 0.18;
          const oy = dy + doorH * (s === 0 ? 0.34 : 0.44);
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(ox + i * 10 - 12, oy - 16);
            ctx.lineTo(ox + i * 10 + 10, oy + 22);
            ctx.stroke();
          }
        }
      }

      ctx.restore();

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 6;
      ctx.strokeRect(dx, dy, doorW, doorH);
      ctx.strokeStyle = meta.accent;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(dx + 3, dy + 3, doorW - 6, doorH - 6);

      const total = Math.max(1, this.fragments.length);
      for (let i = 0; i < total; i++) {
        const frag = this.fragments[i] || { status: 'locked' };
        const side = i % 2 === 0 ? -1 : 1;
        const row = Math.floor(i / 2);
        const rowsOnSide = Math.ceil(total / 2);
        const by = dy + doorH * ((row + 1) / (rowsOnSide + 1));
        const bx = cx + side * (doorW * 0.5 - 14);
        const col = frag.status === 'unlocked'
          ? '#34d399'
          : (frag.status === 'patched' ? '#fbbf24' : '#475569');

        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#091322';
        ctx.lineWidth = 2;
        ctx.stroke();

        if (frag.status !== 'locked') {
          ctx.strokeStyle = col;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(cx, dy + doorH * 0.5);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      if (this.doorOpen < 0.7) {
        ctx.save();
        ctx.translate(cx, dy + doorH * 0.5);
        ctx.scale(1 - this.doorOpen * 0.8, 1 - this.doorOpen * 0.8);
        ctx.rotate(this.hubAngle + t * (this.ecgState === 'danger' ? 0.4 : 0.14));

        const hr = Math.min(46, doorH * 0.24);
        const hubColor = this.ecgState === 'danger' && this.slamFlash > 0.2
          ? '#ef4444'
          : (allDone ? '#34d399' : meta.accent);

        ctx.fillStyle = '#081221';
        ctx.strokeStyle = hubColor;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const px = Math.cos(a) * hr;
          const py = Math.sin(a) * hr;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = allDone ? '#10b981' : '#ef4444';
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, hr * 0.68, a - 0.32, a + 0.32);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#081221';
        ctx.beginPath();
        ctx.arc(0, 0, hr * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawParticles(ctx, w, h, meta) {
      ctx.fillStyle = this.ecgState === 'danger' ? 'rgba(248, 113, 113, 0.38)' : meta.accentDim;
      for (const p of this.particles) {
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  global.BioHiveRenderer = BioHiveRenderer;
})(window);

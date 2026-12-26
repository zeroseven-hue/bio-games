/**
 * 蜂巢實驗室：生化防爆門密室逃脫 V3.0 — 60fps 全螢幕實景氛圍與特效覆蓋引擎 (renderer.js)
 *  - 透明疊加於 16:9 實景彩繪房間上方（不繪製火柴人假角色，由透明立繪喪屍接管）
 *  - 支援：UV 戰術手電筒追蹤指標光錐、漂浮冷凍霧氣/孢子粒子、防爆門能量導線、
 *    電擊脈衝閃電弧（點擊喪屍或覆寫漏洞時施放）、抗體衝擊波、UV 掃描雷射幕、
 *    答錯喪屍撲擊後的「碎裂玻璃彈痕」貼花
 */
(function (global) {
  'use strict';

  const LOGICAL_W = 1280;
  const LOGICAL_H = 720;

  class BioHiveFX {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.scaleX = 1;
      this.scaleY = 1;

      this.sectorIdx = 0;
      this.ecgState = 'fine'; // 'fine' | 'caution' | 'danger'
      this.paused = false;
      this.running = false;
      this.rafId = null;
      this.lastMs = 0;
      this.time = 0;

      // Pointer flashlight
      this.pointer = { x: LOGICAL_W * 0.55, y: LOGICAL_H * 0.5, active: false };

      // Dynamic VFX
      this.conduits = []; // [{ x, y, status }]
      this.doorTarget = { x: 1120, y: 360 };
      this.bolts = []; // lightning arcs
      this.rings = []; // shockwave rings
      this.sparks = [];
      this.cracks = []; // persistent cracked glass decals on slam
      this.scanProgress = -1;
      this.slamFlash = 0;

      this.particles = Array.from({ length: 34 }, () => ({
        x: Math.random() * LOGICAL_W,
        y: Math.random() * LOGICAL_H,
        r: 1.8 + Math.random() * 3.4,
        vy: -14 - Math.random() * 22,
        vx: (Math.random() - 0.5) * 18,
        phase: Math.random() * Math.PI * 2
      }));

      this.reducedMotion = Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );

      this.bindResize();
      this.resize();
      this.render();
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
      const cssH = Math.max(180, Math.floor(rect.height || LOGICAL_H));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(cssW * dpr);
      this.canvas.height = Math.round(cssH * dpr);
      this.scaleX = this.canvas.width / LOGICAL_W;
      this.scaleY = this.canvas.height / LOGICAL_H;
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

    setPointer(normX, normY, active) {
      this.pointer.x = normX * LOGICAL_W;
      this.pointer.y = normY * LOGICAL_H;
      this.pointer.active = Boolean(active);
    }

    setSector(idx, doorCenterPct) {
      this.sectorIdx = idx;
      if (doorCenterPct) {
        this.doorTarget = {
          x: (doorCenterPct.x / 100) * LOGICAL_W,
          y: (doorCenterPct.y / 100) * LOGICAL_H
        };
      }
      this.cracks = [];
      if (!this.running) this.render();
    }

    setECGState(state) {
      this.ecgState = state || 'fine';
      if (this.ecgState === 'fine') this.cracks = [];
    }

    setConduits(items) {
      this.conduits = (items || []).map((it) => ({
        x: (it.x / 100) * LOGICAL_W,
        y: (it.y / 100) * LOGICAL_H,
        status: it.status
      }));
    }

    triggerLightningZap(targetPctX, targetPctY, color = '#38bdf8') {
      const tx = (targetPctX / 100) * LOGICAL_W;
      const ty = (targetPctY / 100) * LOGICAL_H;
      const sx = Math.min(LOGICAL_W - 60, tx + 320);
      const sy = Math.max(80, ty - 70);
      this.bolts.push({ sx, sy, tx, ty, color, life: 0.34, maxLife: 0.34 });
      this.spawnSparks(tx, ty, color, 26);
      this.rings.push({ x: tx, y: ty, r: 16, maxR: 150, color, life: 0.45, maxLife: 0.45 });
    }

    triggerCorrectBurst(pctX, pctY) {
      const x = (pctX / 100) * LOGICAL_W;
      const y = (pctY / 100) * LOGICAL_H;
      this.rings.push({ x, y, r: 18, maxR: 210, color: '#34d399', life: 0.58, maxLife: 0.58 });
      this.spawnSparks(x, y, '#34d399', 24);
      this.triggerLightningZap(20, 62, '#34d399');
    }

    triggerZombieCrack() {
      this.slamFlash = 1.0;
      const cx = (0.18 + Math.random() * 0.28) * LOGICAL_W;
      const cy = (0.28 + Math.random() * 0.36) * LOGICAL_H;
      const rays = Array.from({ length: 7 }, (_, i) => {
        const ang = (i / 7) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const len = 75 + Math.random() * 115;
        return { ang, len, bend: (Math.random() - 0.5) * 28 };
      });
      this.cracks.push({ x: cx, y: cy, rays });
      if (this.cracks.length > 2) this.cracks.shift();
      this.spawnSparks(cx, cy, '#fb7185', 28);
    }

    triggerScannerSweep() {
      this.scanProgress = 0;
    }

    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 290;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 80,
          r: 2.2 + Math.random() * 3,
          life: 0.35 + Math.random() * 0.42,
          maxLife: 0.77,
          color
        });
      }
    }

    update(dt) {
      const sp = this.reducedMotion ? 0.35 : 1;
      this.time += dt * sp;
      this.slamFlash = Math.max(0, this.slamFlash - dt * 1.9);

      if (this.scanProgress >= 0) {
        this.scanProgress += dt * 1.7;
        if (this.scanProgress > 1.15) this.scanProgress = -1;
      }

      for (const p of this.particles) {
        p.x += (p.vx + Math.sin(this.time * 1.2 + p.phase) * 10) * dt * sp;
        p.y += p.vy * dt * sp;
        if (p.y < -12) { p.y = LOGICAL_H + 10; p.x = Math.random() * LOGICAL_W; }
        if (p.x < -12) p.x = LOGICAL_W + 10;
        if (p.x > LOGICAL_W + 12) p.x = -10;
      }

      for (let i = this.bolts.length - 1; i >= 0; i--) {
        this.bolts[i].life -= dt;
        if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        const p = 1 - Math.max(0, r.life / r.maxLife);
        r.r = 18 + (r.maxR - 18) * p;
        if (r.life <= 0) this.rings.splice(i, 1);
      }

      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sk = this.sparks[i];
        sk.x += sk.vx * dt;
        sk.y += sk.vy * dt;
        sk.vy += 360 * dt;
        sk.life -= dt;
        if (sk.life <= 0) this.sparks.splice(i, 1);
      }
    }

    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      // 1. Subtle emergency red strobe overlay on caution/danger
      const redBase = this.ecgState === 'danger'
        ? 0.14 + Math.abs(Math.sin(this.time * 5.4)) * 0.14
        : (this.ecgState === 'caution' ? 0.04 + Math.abs(Math.sin(this.time * 2.5)) * 0.04 : 0);
      const totalRed = Math.min(0.46, redBase + this.slamFlash * 0.34);
      if (totalRed > 0.01) {
        const vg = ctx.createRadialGradient(LOGICAL_W * 0.5, LOGICAL_H * 0.5, 220, LOGICAL_W * 0.5, LOGICAL_H * 0.5, 760);
        vg.addColorStop(0, 'rgba(220, 38, 38, 0)');
        vg.addColorStop(1, `rgba(220, 38, 38, ${totalRed})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      // 2. Energy conduits linking solved clues to the exit blast door
      for (const c of this.conduits) {
        if (c.status === 'locked') continue;
        const col = c.status === 'unlocked' ? '#34d399' : '#fbbf24';
        ctx.save();
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 3.2;
        ctx.setLineDash([12, 8]);
        ctx.lineDashOffset = -this.time * 55;
        ctx.shadowColor = col;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.quadraticCurveTo((c.x + this.doorTarget.x) * 0.5, Math.min(c.y, this.doorTarget.y) - 48, this.doorTarget.x, this.doorTarget.y);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Atmospheric mist / spore motes
      const moteColor = this.ecgState === 'danger'
        ? 'rgba(248, 113, 113, 0.38)'
        : (this.sectorIdx === 1 ? 'rgba(196, 181, 253, 0.35)' : (this.sectorIdx === 3 ? 'rgba(253, 224, 71, 0.32)' : 'rgba(125, 211, 252, 0.34)'));
      ctx.fillStyle = moteColor;
      for (const p of this.particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Cracked glass decals from zombie slams
      for (const cr of this.cracks) {
        ctx.save();
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
        ctx.lineWidth = 2.2;
        for (const r of cr.rays) {
          const ex = cr.x + Math.cos(r.ang) * r.len;
          const ey = cr.y + Math.sin(r.ang) * r.len;
          const mx = (cr.x + ex) * 0.5 + Math.cos(r.ang + 1.57) * r.bend;
          const my = (cr.y + ey) * 0.5 + Math.sin(r.ang + 1.57) * r.bend;
          ctx.beginPath();
          ctx.moveTo(cr.x, cr.y);
          ctx.lineTo(mx, my);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5. Shockwave rings
      for (const rg of this.rings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, rg.life / rg.maxLife);
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 6 * (rg.life / rg.maxLife) + 1;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Taser / antibody lightning arcs
      for (const b of this.bolts) {
        ctx.save();
        const a = Math.max(0, b.life / b.maxLife);
        ctx.globalAlpha = a;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 7 * a + 2;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(b.sx, b.sy);
        const segs = 7;
        for (let i = 1; i < segs; i++) {
          const t = i / segs;
          const px = b.sx + (b.tx - b.sx) * t + (Math.random() - 0.5) * 44;
          const py = b.sy + (b.ty - b.sy) * t + (Math.random() - 0.5) * 44;
          ctx.lineTo(px, py);
        }
        ctx.lineTo(b.tx, b.ty);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5 * a + 1;
        ctx.stroke();
        ctx.restore();
      }

      // 7. Sparks
      for (const sk of this.sparks) {
        ctx.globalAlpha = Math.max(0, sk.life / sk.maxLife);
        ctx.fillStyle = sk.color;
        ctx.beginPath();
        ctx.arc(sk.x, sk.y, sk.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 8. UV Searchlight / Bio-Scanner tracking lens
      if (this.pointer.active) {
        const lg = ctx.createRadialGradient(this.pointer.x, this.pointer.y, 6, this.pointer.x, this.pointer.y, 145);
        lg.addColorStop(0, 'rgba(186, 230, 253, 0.22)');
        lg.addColorStop(0.5, 'rgba(56, 189, 248, 0.08)');
        lg.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(this.pointer.x, this.pointer.y, 145, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(this.pointer.x, this.pointer.y, 46, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 9. UV Scanner Curtain Sweep
      if (this.scanProgress >= 0) {
        const sx = LOGICAL_W * Math.min(1, this.scanProgress);
        const sg = ctx.createLinearGradient(sx - 100, 0, sx + 18, 0);
        sg.addColorStop(0, 'rgba(56, 189, 248, 0)');
        sg.addColorStop(0.75, 'rgba(56, 189, 248, 0.38)');
        sg.addColorStop(0.95, 'rgba(224, 242, 254, 0.94)');
        sg.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = sg;
        ctx.fillRect(sx - 100, 0, 118, LOGICAL_H);
      }

      ctx.restore();
    }
  }

  global.BioHiveFX = BioHiveFX;
})(window);

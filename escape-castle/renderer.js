/**
 * 皇家古堡：生物密室逃脫 — 60fps 強體感魔法動態引擎 & Web Audio 合成音效 (renderer.js · castle3)
 *  - Stage 0（起居室）：真實躍動壁爐火舌與上升火星、哥德花窗斜射月光束、沙發白貓呼嚕微光
 *  - Stage 1（秘典室）：天球儀/藍水晶雙層旋轉光環與跳動電弧、植物秘典上升符文微粒
 *  - Stage 2（皇家禁閣）：中央秘法寶珠 ↔ 雙水晶即時奧術閃電弧、暴龍骨架幽藍靈魂眼火、地板旋轉透視魔法陣
 *  - 通用回饋：彗星尾跡「皇家符文金鑰」飛射咬合、答錯紫紅結界晶體裂紋（答對翠綠修復）、
 *    放大鏡冷熱距離感應雷達、COMBO 雙色羽毛星流、奧利掉落金羽粒子
 */
(function (global) {
  'use strict';

  const LOGICAL_W = 1672;
  const LOGICAL_H = 941;

  class RoyalCastleFX {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.scaleX = 1;
      this.scaleY = 1;

      this.stageIdx = 0;
      this.running = false;
      this.rafId = null;
      this.lastMs = 0;
      this.time = 0;

      this.pointer = { x: LOGICAL_W * 0.5, y: LOGICAL_H * 0.5, active: false };
      this.nearbyTarget = null;
      this.proximity = 0; // 0..1 hot/cold radar
      this.combo = 0;
      this.solvedNodes = [];
      this.sealHub = { x: LOGICAL_W * 0.5, y: 38 };

      this.rings = [];
      this.sparks = [];
      this.stardust = [];
      this.sigils = [];
      this.bolts = [];
      this.embers = [];
      this.feathers = [];
      this.wardCracks = [];
      this.wardFlash = 0;
      this.wardHeal = 0;
      this.hintWave = -1;
      this.lastDustTime = 0;
      this.boltTimer = 0.4;
      this.catTimer = 0.8;

      this.reducedMotion = Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );

      this.motes = Array.from({ length: 44 }, () => ({
        x: Math.random() * LOGICAL_W,
        y: Math.random() * LOGICAL_H,
        r: 2 + Math.random() * 4.2,
        vy: -12 - Math.random() * 20,
        vx: (Math.random() - 0.5) * 16,
        phase: Math.random() * Math.PI * 2,
        warm: Math.random() < 0.52
      }));

      this.seedEmbers();
      this.bindResize();
      this.resize();
      this.render();
    }

    seedEmbers() {
      this.embers = Array.from({ length: 22 }, () => this.makeEmber(true));
    }

    makeEmber(randomY = false) {
      return {
        x: LOGICAL_W * (0.81 + Math.random() * 0.08),
        y: LOGICAL_H * (randomY ? (0.48 + Math.random() * 0.22) : (0.68 + Math.random() * 0.04)),
        vx: (Math.random() - 0.5) * 28,
        vy: -36 - Math.random() * 64,
        r: 1.8 + Math.random() * 3.8,
        life: 0.9 + Math.random() * 1.1,
        maxLife: 2.0,
        phase: Math.random() * Math.PI * 2
      };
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
        this.update(dt);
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

    setStage(idx) {
      this.stageIdx = idx;
      this.rings = [];
      this.sigils = [];
      this.bolts = [];
      this.wardCracks = [];
      this.hintWave = -1;
      if (!this.running) this.render();
    }

    setCombo(combo) {
      this.combo = Math.max(0, Number(combo) || 0);
    }

    setSolvedNodes(pctNodes) {
      this.solvedNodes = (pctNodes || []).map(([xPct, yPct]) => ({
        x: (xPct / 100) * LOGICAL_W,
        y: (yPct / 100) * LOGICAL_H
      }));
      if (!this.running) this.render();
    }

    setPointer(normX, normY, active) {
      this.pointer.x = normX * LOGICAL_W;
      this.pointer.y = normY * LOGICAL_H;
      this.pointer.active = Boolean(active);
      if (active && !this.reducedMotion && this.time - this.lastDustTime > 0.036) {
        this.lastDustTime = this.time;
        const count = this.combo >= 2 ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const teal = this.nearbyTarget || (this.combo >= 2 && i % 2 === 0);
          this.stardust.push({
            x: this.pointer.x + (Math.random() - 0.5) * 46,
            y: this.pointer.y + (Math.random() - 0.5) * 46,
            vx: (Math.random() - 0.5) * 32,
            vy: -14 - Math.random() * 28,
            r: (this.combo >= 2 ? 2.1 : 1.6) + Math.random() * 2.8,
            life: 0.48 + Math.random() * 0.35,
            maxLife: 0.83,
            color: teal ? '#5ef7ec' : '#ffe39a'
          });
        }
        if (this.stardust.length > 64) this.stardust.splice(0, this.stardust.length - 64);
      }
    }

    setProximity(ratio) {
      this.proximity = Math.max(0, Math.min(1, Number(ratio) || 0));
    }

    setNearby(pctObj) {
      this.nearbyTarget = pctObj
        ? { x: (pctObj[0] / 100) * LOGICAL_W, y: (pctObj[1] / 100) * LOGICAL_H }
        : null;
    }

    triggerHintWave() {
      this.hintWave = 0;
      this.spawnSparks(LOGICAL_W * 0.92, LOGICAL_H * 0.84, '#4df4e1', 22);
    }

    triggerOwlFeathers(xPct = 92, yPct = 80) {
      const x = (xPct / 100) * LOGICAL_W;
      const y = (yPct / 100) * LOGICAL_H;
      for (let i = 0; i < 9; i++) {
        this.feathers.push({
          x: x + (Math.random() - 0.5) * 36,
          y: y + (Math.random() - 0.5) * 28,
          vx: -60 + (Math.random() - 0.5) * 140,
          vy: -70 - Math.random() * 90,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 5,
          life: 1.0 + Math.random() * 0.5,
          maxLife: 1.5,
          gold: i % 2 === 0
        });
      }
      this.rings.push({ x, y, r: 14, maxR: 110, color: '#ffe39a', life: 0.48, maxLife: 0.48 });
    }

    triggerKeyFlight(xPct, yPct, combo = 1, onArrive) {
      const sx = (xPct / 100) * LOGICAL_W;
      const sy = (yPct / 100) * LOGICAL_H;
      const mult = combo >= 2 ? 1.5 : 1;
      this.rings.push({ x: sx, y: sy, r: 16, maxR: 220 * mult, color: '#4ff1e8', life: 0.68, maxLife: 0.68 });
      this.rings.push({ x: sx, y: sy, r: 8, maxR: 140 * mult, color: '#ffe18f', life: 0.52, maxLife: 0.52 });
      this.spawnSparks(sx, sy, '#ffe18f', Math.round(24 * mult));
      this.spawnSparks(sx, sy, '#5ef7ec', Math.round(18 * mult));
      this.sigils.push({
        sx, sy,
        tx: this.sealHub.x, ty: this.sealHub.y,
        t: 0, dur: 0.68,
        trail: [],
        onArrive: typeof onArrive === 'function' ? onArrive : null
      });
    }

    triggerSolveBurst(xPct, yPct) {
      this.triggerKeyFlight(xPct, yPct, this.combo);
    }

    triggerWardImpact() {
      this.wardFlash = 1.0;
      const cx = LOGICAL_W * (0.28 + Math.random() * 0.44);
      const cy = LOGICAL_H * (0.24 + Math.random() * 0.44);
      const rays = Array.from({ length: 8 }, (_, i) => ({
        ang: (i / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.35,
        len: 90 + Math.random() * 145,
        bend: (Math.random() - 0.5) * 34
      }));
      this.wardCracks.push({ x: cx, y: cy, rays, alpha: 1 });
      if (this.wardCracks.length > 2) this.wardCracks.shift();
      this.spawnSparks(cx, cy, '#fb7185', 26);
      this.rings.push({ x: cx, y: cy, r: 22, maxR: 260, color: '#f43f5e', life: 0.55, maxLife: 0.55 });
    }

    healWardCracks() {
      if (this.wardCracks.length > 0) {
        this.wardHeal = 1.0;
        for (const c of this.wardCracks) {
          this.spawnSparks(c.x, c.y, '#34d399', 16);
        }
        this.wardCracks = [];
      }
    }

    spawnArc(x1, y1, x2, y2, color, life = 0.24) {
      this.bolts.push({ x1, y1, x2, y2, color, life, maxLife: life });
    }

    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 80 + Math.random() * 270;
        this.sparks.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 70,
          r: 2.2 + Math.random() * 3.8,
          life: 0.42 + Math.random() * 0.52,
          maxLife: 0.94,
          color
        });
      }
    }

    update(dt) {
      const sp = this.reducedMotion ? 0.25 : 1;
      this.time += dt * sp;
      this.wardFlash = Math.max(0, this.wardFlash - dt * 1.9);
      this.wardHeal = Math.max(0, this.wardHeal - dt * 1.6);

      if (this.hintWave >= 0) {
        this.hintWave += dt * 1.1;
        if (this.hintWave > 1.25) this.hintWave = -1;
      }

      // Stage-specific periodic ambient FX
      if (!this.reducedMotion) {
        if (this.stageIdx === 0) {
          for (let i = 0; i < this.embers.length; i++) {
            const e = this.embers[i];
            e.x += (e.vx + Math.sin(this.time * 4.5 + e.phase) * 24) * dt;
            e.y += e.vy * dt;
            e.life -= dt;
            if (e.life <= 0 || e.y < LOGICAL_H * 0.34) {
              this.embers[i] = this.makeEmber(false);
            }
          }
          this.catTimer -= dt;
          if (this.catTimer <= 0) {
            this.catTimer = 1.8 + Math.random() * 1.4;
            this.sparks.push({
              x: LOGICAL_W * 0.425 + (Math.random() - 0.5) * 32,
              y: LOGICAL_H * 0.61,
              vx: 10 + (Math.random() - 0.5) * 18,
              vy: -38 - Math.random() * 20,
              r: 3.2,
              life: 0.95,
              maxLife: 0.95,
              color: '#ffe8a8'
            });
          }
        } else if (this.stageIdx === 1) {
          this.boltTimer -= dt;
          if (this.boltTimer <= 0) {
            this.boltTimer = 0.65 + Math.random() * 0.9;
            this.spawnArc(
              LOGICAL_W * 0.72, LOGICAL_H * 0.56,
              LOGICAL_W * (0.68 + Math.random() * 0.08), LOGICAL_H * (0.44 + Math.random() * 0.1),
              '#68e8ff', 0.22
            );
          }
        } else if (this.stageIdx === 2) {
          this.boltTimer -= dt;
          if (this.boltTimer <= 0) {
            this.boltTimer = 0.36 + Math.random() * 0.55;
            const left = Math.random() < 0.5;
            this.spawnArc(
              LOGICAL_W * 0.5, LOGICAL_H * 0.4,
              LOGICAL_W * (left ? 0.36 : 0.64), LOGICAL_H * 0.49,
              left ? '#4ff1e8' : '#7cb8ff', 0.28
            );
          }
        }
      }

      for (const m of this.motes) {
        m.x += (m.vx + Math.sin(this.time * 0.9 + m.phase) * 12) * dt * sp;
        m.y += m.vy * dt * sp;
        if (m.y < -14) { m.y = LOGICAL_H + 12; m.x = Math.random() * LOGICAL_W; }
        if (m.x < -14) m.x = LOGICAL_W + 12;
        if (m.x > LOGICAL_W + 14) m.x = -12;
      }

      for (let i = this.bolts.length - 1; i >= 0; i--) {
        this.bolts[i].life -= dt;
        if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
      }

      for (let i = this.stardust.length - 1; i >= 0; i--) {
        const d = this.stardust[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.life -= dt;
        if (d.life <= 0) this.stardust.splice(i, 1);
      }

      for (let i = this.feathers.length - 1; i >= 0; i--) {
        const f = this.feathers[i];
        f.x += (f.vx + Math.sin(this.time * 4 + f.rot) * 28) * dt;
        f.y += f.vy * dt;
        f.vy += 155 * dt;
        f.rot += f.vrot * dt;
        f.life -= dt;
        if (f.life <= 0) this.feathers.splice(i, 1);
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        const p = 1 - Math.max(0, r.life / r.maxLife);
        r.r = 16 + (r.maxR - 16) * (1 - Math.pow(1 - p, 2));
        if (r.life <= 0) this.rings.splice(i, 1);
      }

      for (let i = this.sigils.length - 1; i >= 0; i--) {
        const s = this.sigils[i];
        s.t += dt / s.dur;
        const t = Math.min(1, s.t);
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const cx = (s.sx + s.tx) * 0.5;
        const cy = Math.min(s.sy, s.ty) - 135;
        const u = 1 - ease;
        const px = u * u * s.sx + 2 * u * ease * cx + ease * ease * s.tx;
        const py = u * u * s.sy + 2 * u * ease * cy + ease * ease * s.ty;
        s.trail.push({ x: px, y: py });
        if (s.trail.length > 14) s.trail.shift();
        if (s.t >= 1) {
          this.rings.push({ x: s.tx, y: s.ty, r: 10, maxR: 96, color: '#ffe39a', life: 0.42, maxLife: 0.42 });
          this.spawnSparks(s.tx, s.ty, '#5ef7ec', 16);
          this.spawnSparks(s.tx, s.ty, '#ffe39a', 14);
          if (s.onArrive) s.onArrive();
          this.sigils.splice(i, 1);
        }
      }

      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sk = this.sparks[i];
        sk.x += sk.vx * dt;
        sk.y += sk.vy * dt;
        sk.vy += 240 * dt;
        sk.life -= dt;
        if (sk.life <= 0) this.sparks.splice(i, 1);
      }
    }

    drawGlow(ctx, x, y, r, color, alpha) {
      const g = ctx.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, color.replace('ALPHA', String(alpha)));
      g.addColorStop(0.55, color.replace('ALPHA', String(alpha * 0.35)));
      g.addColorStop(1, color.replace('ALPHA', '0'));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      const pulse = Math.sin(this.time * 2.2);
      const fastPulse = Math.sin(this.time * 5.8) * 0.5 + Math.sin(this.time * 3.4) * 0.5;

      // 1. High-visibility atmospheric lighting per room
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      if (this.stageIdx === 0) {
        // Moonbeam shafts sweeping diagonally from gothic window
        const sway = Math.sin(this.time * 0.45) * 32;
        const beamGrad = ctx.createLinearGradient(LOGICAL_W * 0.16, 0, LOGICAL_W * 0.42 + sway, LOGICAL_H * 0.88);
        beamGrad.addColorStop(0, 'rgba(135, 205, 255, 0.22)');
        beamGrad.addColorStop(0.6, 'rgba(110, 185, 255, 0.08)');
        beamGrad.addColorStop(1, 'rgba(110, 185, 255, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(LOGICAL_W * 0.10, 0);
        ctx.lineTo(LOGICAL_W * 0.27, 0);
        ctx.lineTo(LOGICAL_W * 0.52 + sway, LOGICAL_H * 0.9);
        ctx.lineTo(LOGICAL_W * 0.22 + sway, LOGICAL_H * 0.9);
        ctx.closePath();
        ctx.fill();

        // Living fireplace glow + warm flickering fire tongues
        this.drawGlow(ctx, LOGICAL_W * 0.845, LOGICAL_H * 0.62, 410 + fastPulse * 38, 'rgba(255, 148, 48, ALPHA)', 0.28 + fastPulse * 0.06);
        for (let i = 0; i < 6; i++) {
          const fx = LOGICAL_W * (0.818 + i * 0.011);
          const fh = 58 + Math.sin(this.time * (6 + i * 0.8) + i) * 20;
          const fw = 22 + Math.cos(this.time * 4 + i) * 5;
          const fg = ctx.createRadialGradient(fx, LOGICAL_H * 0.67, 4, fx, LOGICAL_H * 0.67 - fh * 0.45, fh);
          fg.addColorStop(0, 'rgba(255, 244, 175, 0.65)');
          fg.addColorStop(0.45, 'rgba(255, 136, 32, 0.34)');
          fg.addColorStop(1, 'rgba(255, 68, 0, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.ellipse(fx + Math.sin(this.time * 7 + i) * 6, LOGICAL_H * 0.66 - fh * 0.3, fw, fh, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (this.stageIdx === 1) {
        // Rotating arcane rings around armillary sphere & blue crystal
        this.drawGlow(ctx, LOGICAL_W * 0.21, LOGICAL_H * 0.48, 260 + pulse * 24, 'rgba(65, 228, 255, ALPHA)', 0.24 + pulse * 0.04);
        this.drawGlow(ctx, LOGICAL_W * 0.725, LOGICAL_H * 0.56, 220 + fastPulse * 18, 'rgba(85, 200, 255, ALPHA)', 0.26);
        ctx.save();
        ctx.translate(LOGICAL_W * 0.21, LOGICAL_H * 0.48);
        ctx.rotate(this.time * 0.7);
        ctx.strokeStyle = 'rgba(110, 242, 255, 0.48)';
        ctx.lineWidth = 3;
        ctx.setLineDash([18, 12]);
        ctx.beginPath();
        ctx.arc(0, 0, 92, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        // Sanctum: central arcane orb + dual crystals + rotating floor sigil + T-Rex eye flames
        this.drawGlow(ctx, LOGICAL_W * 0.5, LOGICAL_H * 0.4, 340 + pulse * 30, 'rgba(72, 215, 255, ALPHA)', 0.28 + pulse * 0.05);
        this.drawGlow(ctx, LOGICAL_W * 0.36, LOGICAL_H * 0.5, 185 + fastPulse * 16, 'rgba(110, 180, 255, ALPHA)', 0.24);
        this.drawGlow(ctx, LOGICAL_W * 0.64, LOGICAL_H * 0.5, 185 - fastPulse * 16, 'rgba(110, 180, 255, ALPHA)', 0.24);

        // Perspective floor magic circle
        ctx.save();
        ctx.translate(LOGICAL_W * 0.5, LOGICAL_H * 0.77);
        ctx.scale(1, 0.28);
        ctx.rotate(this.time * 0.42);
        ctx.strokeStyle = 'rgba(79, 241, 232, 0.48)';
        ctx.lineWidth = 6;
        ctx.setLineDash([28, 16]);
        ctx.beginPath();
        ctx.arc(0, 0, 270, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 224, 130, 0.42)';
        ctx.lineWidth = 4;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(0, 0, 210, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // T-Rex skeleton glowing blue soul eyes
        this.drawGlow(ctx, LOGICAL_W * 0.246, LOGICAL_H * 0.36, 28 + fastPulse * 6, 'rgba(105, 250, 255, ALPHA)', 0.72);
        this.drawGlow(ctx, LOGICAL_W * 0.768, LOGICAL_H * 0.315, 28 - fastPulse * 6, 'rgba(105, 250, 255, ALPHA)', 0.72);
      }
      ctx.restore();

      // 2. Rising fireplace embers (Stage 0)
      if (this.stageIdx === 0) {
        for (const e of this.embers) {
          const a = Math.max(0, e.life / e.maxLife);
          ctx.fillStyle = a > 0.55 ? `rgba(255, 238, 150, ${a * 0.9})` : `rgba(255, 118, 36, ${a * 0.85})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r * a + 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Arcane lightning arcs (Stages 1 & 2)
      for (const b of this.bolts) {
        const a = Math.max(0, b.life / b.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 6 * a + 2;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        const segs = 7;
        for (let i = 1; i < segs; i++) {
          const t = i / segs;
          ctx.lineTo(
            b.x1 + (b.x2 - b.x1) * t + (Math.random() - 0.5) * 42,
            b.y1 + (b.y2 - b.y1) * t + (Math.random() - 0.5) * 38
          );
        }
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2 * a + 1;
        ctx.stroke();
        ctx.restore();
      }

      // 4. Arcane energy threads from solved clues to seal hub
      for (const n of this.solvedNodes) {
        ctx.save();
        const mx = (n.x + this.sealHub.x) * 0.5;
        const my = Math.min(n.y, this.sealHub.y) - 42;
        ctx.strokeStyle = 'rgba(79, 241, 232, 0.45)';
        ctx.lineWidth = 3;
        ctx.setLineDash([14, 10]);
        ctx.lineDashOffset = -this.time * 58;
        ctx.shadowColor = '#32e7dc';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(n.x, n.y);
        ctx.quadraticCurveTo(mx, my, this.sealHub.x, this.sealHub.y);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 224, 140, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 18]);
        ctx.lineDashOffset = -this.time * 84;
        ctx.stroke();
        ctx.restore();
      }

      // 5. Floating dust & arcane motes
      for (const m of this.motes) {
        const flicker = 0.45 + 0.55 * Math.sin(this.time * 2.5 + m.phase);
        const col = this.stageIdx === 2
          ? (m.warm ? `rgba(255, 228, 152, ${0.46 * flicker})` : `rgba(110, 242, 255, ${0.56 * flicker})`)
          : (m.warm ? `rgba(255, 214, 128, ${0.46 * flicker})` : `rgba(145, 232, 255, ${0.42 * flicker})`);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Hot/cold radar ring around pointer + locked rune ring on nearby target
      if (this.pointer.active && this.proximity > 0.12) {
        ctx.save();
        ctx.translate(this.pointer.x, this.pointer.y);
        ctx.rotate(this.time * (1.5 + this.proximity * 5.2));
        const r = 68 - this.proximity * 14;
        const hueCol = this.proximity > 0.72 ? '#5ef7ec' : (this.proximity > 0.4 ? '#ffe082' : 'rgba(255, 220, 140, 0.5)');
        ctx.strokeStyle = hueCol;
        ctx.lineWidth = 2.4 + this.proximity * 2;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (this.nearbyTarget) {
        const { x, y } = this.nearbyTarget;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(this.time * 1.6);
        ctx.strokeStyle = 'rgba(94, 247, 236, 0.88)';
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 8]);
        ctx.shadowColor = '#32e7dc';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(0, 0, 58 + pulse * 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.rotate(-this.time * 2.8);
        ctx.strokeStyle = 'rgba(255, 226, 150, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 42, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 7. Hint radar sweep wave
      if (this.hintWave >= 0) {
        const r = Math.min(2100, this.hintWave * 2000);
        const alpha = Math.max(0, 1 - this.hintWave / 1.25);
        ctx.save();
        ctx.strokeStyle = `rgba(79, 241, 232, ${alpha * 0.82})`;
        ctx.lineWidth = 8 * alpha + 2;
        ctx.shadowColor = '#32e7dc';
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.arc(LOGICAL_W * 0.92, LOGICAL_H * 0.84, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 8. Flying royal key comet
      for (const s of this.sigils) {
        if (s.trail.length > 1) {
          for (let i = 1; i < s.trail.length; i++) {
            const frac = i / s.trail.length;
            ctx.strokeStyle = `rgba(255, 224, 128, ${frac * 0.85})`;
            ctx.lineWidth = frac * 14;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(s.trail[i - 1].x, s.trail[i - 1].y);
            ctx.lineTo(s.trail[i].x, s.trail[i].y);
            ctx.stroke();
          }
        }
        const head = s.trail[s.trail.length - 1];
        if (head) {
          ctx.save();
          ctx.translate(head.x, head.y);
          ctx.rotate(this.time * 9);
          ctx.shadowColor = '#5ef7ec';
          ctx.shadowBlur = 26;
          ctx.fillStyle = '#fff9d6';
          ctx.beginPath();
          ctx.arc(0, 0, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#32e7dc';
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.fillStyle = '#92400e';
          ctx.font = 'bold 16px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🗝', 0, 1);
          ctx.restore();
        }
      }

      // 9. Ward impact red flash + crystal cracks
      if (this.wardFlash > 0.01) {
        const vg = ctx.createRadialGradient(LOGICAL_W * 0.5, LOGICAL_H * 0.5, 260, LOGICAL_W * 0.5, LOGICAL_H * 0.5, 920);
        vg.addColorStop(0, 'rgba(225, 29, 72, 0)');
        vg.addColorStop(1, `rgba(225, 29, 72, ${this.wardFlash * 0.45})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }
      if (this.wardHeal > 0.01) {
        const hg = ctx.createRadialGradient(LOGICAL_W * 0.5, LOGICAL_H * 0.5, 200, LOGICAL_W * 0.5, LOGICAL_H * 0.5, 920);
        hg.addColorStop(0, 'rgba(16, 185, 129, 0)');
        hg.addColorStop(1, `rgba(16, 185, 129, ${this.wardHeal * 0.35})`);
        ctx.fillStyle = hg;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }
      for (const cr of this.wardCracks) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 212, 180, 0.72)';
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 12;
        ctx.lineWidth = 2.6;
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

      // 10. Shockwaves, stardust, feathers & sparks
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
      for (const f of this.feathers) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
        ctx.fillStyle = f.gold ? '#ffe49c' : '#8ceee6';
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (const d of this.stardust) {
        ctx.globalAlpha = Math.max(0, d.life / d.maxLife);
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const sk of this.sparks) {
        ctx.globalAlpha = Math.max(0, sk.life / sk.maxLife);
        ctx.fillStyle = sk.color;
        ctx.beginPath();
        ctx.arc(sk.x, sk.y, sk.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }

  class RoyalCastleAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastNearMs = 0;
    }
    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    }
    setMuted(flag) { this.muted = Boolean(flag); }
    tone(freq, dur, type = 'sine', gainVal = 0.08, delay = 0, endFreq = null) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }
    playNear() {
      const now = Date.now();
      if (now - this.lastNearMs < 900) return;
      this.lastNearMs = now;
      this.unlock();
      this.tone(1046.5, 0.22, 'sine', 0.03, 0, 1174.6);
    }
    playOpen() { this.unlock(); this.tone(523.25, 0.14, 'triangle', 0.07, 0); this.tone(783.99, 0.26, 'sine', 0.06, 0.06); }
    playCorrect(step = 1) {
      this.unlock();
      const boost = Math.min(1.26, 1 + Math.max(0, step - 1) * 0.045);
      this.tone(523.25 * boost, 0.16, 'triangle', 0.09, 0);
      this.tone(659.25 * boost, 0.18, 'triangle', 0.085, 0.07);
      this.tone(783.99 * boost, 0.24, 'sine', 0.09, 0.14);
      this.tone(1046.5 * boost, 0.36, 'sine', 0.08, 0.22);
    }
    playCombo(combo = 2) {
      this.unlock();
      const b = Math.min(1.4, 1 + combo * 0.06);
      [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => this.tone(f * b, 0.24, 'triangle', 0.08, i * 0.055));
    }
    playGearLock() {
      this.unlock();
      this.tone(240, 0.07, 'square', 0.07, 0, 120);
      this.tone(1174.66, 0.18, 'sine', 0.08, 0.04, 1567.98);
    }
    playWrong() { this.unlock(); this.tone(246.94, 0.22, 'triangle', 0.09, 0, 196); this.tone(174.61, 0.34, 'sine', 0.08, 0.11, 146.83); }
    playWardCrack() {
      this.unlock();
      this.tone(146.83, 0.48, 'sawtooth', 0.09, 0, 82.4);
      this.tone(920, 0.12, 'triangle', 0.06, 0.03, 340);
    }
    playHint() { this.unlock(); [587.33, 739.99, 880, 1174.66].forEach((f, i) => this.tone(f, 0.28, 'sine', 0.055, i * 0.055)); }
    playOwl() { this.unlock(); this.tone(540, 0.13, 'sine', 0.08, 0, 460); this.tone(480, 0.26, 'sine', 0.09, 0.16, 360); }
    playStamp() { this.unlock(); this.tone(160, 0.18, 'triangle', 0.16, 0, 62); this.tone(659.25, 0.24, 'sine', 0.09, 0.06); this.tone(987.77, 0.42, 'sine', 0.08, 0.13); }
    playDoorOpen() { this.unlock(); this.tone(110, 0.55, 'sawtooth', 0.045, 0, 72); this.tone(261.63, 0.35, 'triangle', 0.07, 0.08); this.tone(392.0, 0.42, 'triangle', 0.07, 0.16); this.tone(523.25, 0.65, 'sine', 0.09, 0.25); }
    playClick() { this.unlock(); this.tone(680, 0.055, 'triangle', 0.06); }
  }

  global.RoyalCastleFX = RoyalCastleFX;
  global.RoyalCastleAudio = RoyalCastleAudio;
})(window);

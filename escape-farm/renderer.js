/**
 * 🐑 羊羊農場：生物大逃脫 — 60fps 陽光牧場動態光影引擎 & Web Audio 純合成音效 (renderer.js · farm2)
 *  - Stage 0/1（陽光青草牧場）：斜射暖金陽光光束、草地波光光斑、微風吹動蒲公英絨毛種子
 *  - Stage 2（三界生態森林農場）：穿林翠綠金光束、漂浮真菌發光孢子與飛舞粉蝶粒子、蒲公英種子
 *  - Stage 3（暮色野狼追擊牧場）：琥珀夕陽霞光束、疾風蒲公英與金穗星塵、野狼限時邊緣警戒脈衝
 *  - 通用回饋：冷熱距離感應雷達準星、拖尾「🍎 金蘋果 / ⭐ 牧場金星」飛入穀倉風車羅盤、
 *    答錯非血腥牧場結界裂紋（答對翠綠修復）、領頭小綿羊愛心幸運草噴發、擬真「咩～」合成叫聲
 */
(function (global) {
  'use strict';

  const LOGICAL_W = 1600;
  const LOGICAL_H = 900;

  class FarmEscapeFX {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.scaleX = 1;
      this.scaleY = 1;

      this.stageIdx = 0; // 0: home, 1..3: stages
      this.running = false;
      this.rafId = null;
      this.lastMs = 0;
      this.time = 0;

      this.wolfUrgent = false;
      this.pointer = { x: LOGICAL_W * 0.5, y: LOGICAL_H * 0.5, active: false };
      this.nearbyTarget = null;
      this.proximity = 0; // 0..1 hot/cold radar
      this.combo = 0;
      this.hubAnchor = { x: LOGICAL_W * 0.5, y: 38 };

      this.dandelions = [];
      this.grassMotes = [];
      this.spores = [];
      this.sunDapples = [];
      this.rings = [];
      this.sparks = [];
      this.hearts = [];
      this.flights = [];
      this.wardCracks = [];
      this.wardFlash = 0;
      this.wardHeal = 0;

      this.reducedMotion = Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );

      this.seedAmbient();
      this.bindResize();
      this.resize();
      this.render();
    }

    seedAmbient() {
      // Dandelion fluff seeds drifting on warm sunlight breeze
      this.dandelions = Array.from({ length: 24 }, () => this.makeDandelion(true));

      // Floating sunlit grass/pollen motes
      this.grassMotes = Array.from({ length: 34 }, () => ({
        x: Math.random() * LOGICAL_W,
        y: Math.random() * LOGICAL_H,
        r: 1.8 + Math.random() * 3.4,
        vx: 14 + Math.random() * 24,
        vy: -8 + (Math.random() - 0.5) * 16,
        phase: Math.random() * Math.PI * 2,
        gold: Math.random() < 0.62
      }));

      // Stage 2 glowing fungi spores / Stage 3 wind-blown wheat flecks
      this.spores = Array.from({ length: 18 }, () => ({
        x: Math.random() * LOGICAL_W,
        y: Math.random() * LOGICAL_H,
        r: 3 + Math.random() * 5,
        vy: -22 - Math.random() * 30,
        vx: 12 + (Math.random() - 0.5) * 20,
        phase: Math.random() * Math.PI * 2,
        hue: Math.random() < 0.5 ? 'lime' : (Math.random() < 0.5 ? 'gold' : 'teal')
      }));

      // Dappled meadow sunlight patches
      this.sunDapples = Array.from({ length: 7 }, (_, i) => ({
        x: LOGICAL_W * (0.1 + i * 0.135),
        y: LOGICAL_H * (0.28 + (i % 3) * 0.24),
        rx: 120 + Math.random() * 90,
        ry: 55 + Math.random() * 45,
        phase: Math.random() * Math.PI * 2
      }));
    }

    makeDandelion(randomX = false) {
      return {
        x: randomX ? Math.random() * LOGICAL_W : -30 - Math.random() * 80,
        y: Math.random() * (LOGICAL_H * 0.92),
        size: 7 + Math.random() * 7.5,
        vx: 26 + Math.random() * 34,
        vy: -6 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.9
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
      this.syncHubAnchor();
    }

    syncHubAnchor() {
      const hubEl = document.getElementById('barnCompassHub');
      const canvasRect = this.canvas.getBoundingClientRect();
      if (hubEl && canvasRect.width > 0 && canvasRect.height > 0) {
        const r = hubEl.getBoundingClientRect();
        this.hubAnchor = {
          x: ((r.left + r.width * 0.5 - canvasRect.left) / canvasRect.width) * LOGICAL_W,
          y: ((r.top + r.height * 0.5 - canvasRect.top) / canvasRect.height) * LOGICAL_H
        };
      } else {
        this.hubAnchor = { x: LOGICAL_W * 0.5, y: 34 };
      }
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

    setStage(stageNum) {
      this.stageIdx = Number(stageNum) || 0;
      this.wardCracks = [];
      this.rings = [];
      this.nearbyTarget = null;
      this.proximity = 0;
      this.wolfUrgent = false;
      this.syncHubAnchor();
      if (!this.running) this.render();
    }

    setWolfUrgent(flag) {
      this.wolfUrgent = Boolean(flag);
    }

    setCombo(combo) {
      this.combo = Math.max(0, Number(combo) || 0);
    }

    setPointer(normX, normY, active) {
      this.pointer.x = normX * LOGICAL_W;
      this.pointer.y = normY * LOGICAL_H;
      this.pointer.active = Boolean(active);
    }

    setProximity(ratio) {
      this.proximity = Math.max(0, Math.min(1, Number(ratio) || 0));
    }

    setNearby(normPt) {
      this.nearbyTarget = normPt
        ? { x: normPt.x * LOGICAL_W, y: normPt.y * LOGICAL_H }
        : null;
    }

    getNormFromElement(el) {
      if (!el || !this.canvas) return { x: 0.5, y: 0.5 };
      const cr = this.canvas.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      if (!cr.width || !cr.height) return { x: 0.5, y: 0.5 };
      return {
        x: Math.max(0.04, Math.min(0.96, (er.left + er.width * 0.5 - cr.left) / cr.width)),
        y: Math.max(0.04, Math.min(0.96, (er.top + er.height * 0.5 - cr.top) / cr.height))
      };
    }

    triggerHarvestFlight(normX, normY, kind = 'apple', combo = 1, onArrive) {
      this.syncHubAnchor();
      const sx = Math.max(40, Math.min(LOGICAL_W - 40, normX * LOGICAL_W));
      const sy = Math.max(40, Math.min(LOGICAL_H - 40, normY * LOGICAL_H));
      const mult = combo >= 2 ? 1.35 : 1;

      this.rings.push({ x: sx, y: sy, r: 16, maxR: 165 * mult, color: '#fde047', life: 0.56, maxLife: 0.56 });
      this.rings.push({ x: sx, y: sy, r: 10, maxR: 118 * mult, color: '#4ade80', life: 0.44, maxLife: 0.44 });
      this.spawnSparks(sx, sy, '#fde047', Math.round(16 * mult));
      this.spawnSparks(sx, sy, '#4ade80', Math.round(14 * mult));

      const count = kind === 'quiz' ? 2 : 1;
      for (let i = 0; i < count; i++) {
        this.flights.push({
          sx: sx + (i === 1 ? 26 : 0),
          sy: sy + (i === 1 ? -14 : 0),
          tx: this.hubAnchor.x,
          ty: this.hubAnchor.y,
          glyph: i === 1 || kind === 'star' ? '⭐' : '🍎',
          t: -i * 0.12,
          dur: 0.68,
          trail: [],
          onArrive: i === 0 && typeof onArrive === 'function' ? onArrive : null
        });
      }
      if (!this.running) this.render();
    }

    triggerLambHearts(normX = 0.88, normY = 0.68) {
      const x = normX * LOGICAL_W;
      const y = normY * LOGICAL_H;
      const glyphs = ['💗', '💖', '🍀', '⭐', '🎵', '🌼'];
      for (let i = 0; i < 11; i++) {
        this.hearts.push({
          x: x + (Math.random() - 0.5) * 60,
          y: y + (Math.random() - 0.5) * 32,
          vx: (Math.random() - 0.5) * 190,
          vy: -120 - Math.random() * 140,
          rot: (Math.random() - 0.5) * 0.7,
          life: 0.9 + Math.random() * 0.55,
          maxLife: 1.45,
          glyph: glyphs[i % glyphs.length]
        });
      }
      this.rings.push({ x, y, r: 14, maxR: 130, color: '#f472b6', life: 0.48, maxLife: 0.48 });
      this.spawnSparks(x, y, '#fde047', 12);
    }

    triggerWardImpact() {
      this.wardFlash = 1.0;
      const cx = LOGICAL_W * (0.28 + Math.random() * 0.44);
      const cy = LOGICAL_H * (0.25 + Math.random() * 0.42);
      const rays = Array.from({ length: 8 }, (_, i) => ({
        ang: (i / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.35,
        len: 85 + Math.random() * 140,
        bend: (Math.random() - 0.5) * 32
      }));
      this.wardCracks.push({ x: cx, y: cy, rays, alpha: 1 });
      if (this.wardCracks.length > 2) this.wardCracks.shift();
      this.spawnSparks(cx, cy, '#fb923c', 20);
      this.rings.push({ x: cx, y: cy, r: 22, maxR: 230, color: '#ea580c', life: 0.5, maxLife: 0.5 });
    }

    healWardCracks() {
      if (this.wardCracks.length > 0) {
        this.wardHeal = 1.0;
        for (const c of this.wardCracks) {
          this.spawnSparks(c.x, c.y, '#4ade80', 16);
          this.spawnSparks(c.x, c.y, '#fde047', 10);
        }
        this.wardCracks = [];
      }
    }

    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 230;
        this.sparks.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          r: 2.2 + Math.random() * 3.8,
          life: 0.42 + Math.random() * 0.46,
          maxLife: 0.88,
          color
        });
      }
    }

    update(dt) {
      const sp = this.reducedMotion ? 0.25 : 1;
      const windBoost = this.stageIdx === 3 ? (this.wolfUrgent ? 2.1 : 1.45) : 1;
      this.time += dt * sp;
      this.wardFlash = Math.max(0, this.wardFlash - dt * 2.0);
      this.wardHeal = Math.max(0, this.wardHeal - dt * 1.5);

      // Update drifting dandelion seeds
      for (let i = 0; i < this.dandelions.length; i++) {
        const d = this.dandelions[i];
        d.x += (d.vx * windBoost + Math.sin(this.time * 1.6 + d.phase) * 14) * dt * sp;
        d.y += (d.vy + Math.cos(this.time * 2.1 + d.phase) * 18) * dt * sp;
        d.rot += d.vrot * dt * sp;
        if (d.x > LOGICAL_W + 40 || d.y < -40 || d.y > LOGICAL_H + 40) {
          this.dandelions[i] = this.makeDandelion(false);
        }
      }

      // Sunlit pollen motes
      for (const m of this.grassMotes) {
        m.x += (m.vx * windBoost + Math.sin(this.time * 0.9 + m.phase) * 12) * dt * sp;
        m.y += (m.vy + Math.sin(this.time * 1.4 + m.phase) * 10) * dt * sp;
        if (m.x > LOGICAL_W + 16) { m.x = -14; m.y = Math.random() * LOGICAL_H; }
        if (m.y < -16) m.y = LOGICAL_H + 14;
        if (m.y > LOGICAL_H + 16) m.y = -14;
      }

      // Stage 2 spores
      if (this.stageIdx === 2) {
        for (const s of this.spores) {
          s.x += (s.vx + Math.sin(this.time * 2.4 + s.phase) * 18) * dt * sp;
          s.y += s.vy * dt * sp;
          if (s.y < -18) { s.y = LOGICAL_H + 16; s.x = Math.random() * LOGICAL_W; }
          if (s.x > LOGICAL_W + 18) s.x = -14;
        }
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        const p = 1 - Math.max(0, r.life / r.maxLife);
        r.r = 14 + (r.maxR - 14) * (1 - Math.pow(1 - p, 2));
        if (r.life <= 0) this.rings.splice(i, 1);
      }

      for (let i = this.hearts.length - 1; i >= 0; i--) {
        const h = this.hearts[i];
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        h.vy += 220 * dt;
        h.rot += dt * 1.5;
        h.life -= dt;
        if (h.life <= 0) this.hearts.splice(i, 1);
      }

      for (let i = this.flights.length - 1; i >= 0; i--) {
        const f = this.flights[i];
        f.t += dt / f.dur;
        if (f.t < 0) continue;
        const t = Math.min(1, f.t);
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const cx = (f.sx + f.tx) * 0.5;
        const cy = Math.min(f.sy, f.ty) - 110;
        const u = 1 - ease;
        const px = u * u * f.sx + 2 * u * ease * cx + ease * ease * f.tx;
        const py = u * u * f.sy + 2 * u * ease * cy + ease * ease * f.ty;
        f.trail.push({ x: px, y: py });
        if (f.trail.length > 14) f.trail.shift();
        if (f.t >= 1) {
          this.rings.push({ x: f.tx, y: f.ty, r: 10, maxR: 84, color: '#fde047', life: 0.42, maxLife: 0.42 });
          this.spawnSparks(f.tx, f.ty, '#fde047', 14);
          this.spawnSparks(f.tx, f.ty, '#4ade80', 10);
          if (f.onArrive) f.onArrive();
          this.flights.splice(i, 1);
        }
      }

      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sk = this.sparks[i];
        sk.x += sk.vx * dt;
        sk.y += sk.vy * dt;
        sk.vy += 210 * dt;
        sk.life -= dt;
        if (sk.life <= 0) this.sparks.splice(i, 1);
      }
    }

    drawDandelionSeed(ctx, d) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(Math.sin(this.time * 1.4 + d.phase) * 0.35 + d.rot * 0.15);
      const s = d.size;

      // Tiny brown seed tip
      ctx.strokeStyle = 'rgba(255, 252, 235, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.1);
      ctx.lineTo(0, s * 1.15);
      ctx.stroke();

      ctx.fillStyle = 'rgba(146, 64, 14, 0.72)';
      ctx.beginPath();
      ctx.ellipse(0, s * 1.2, 1.8, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Umbrella pappus filaments
      ctx.strokeStyle = 'rgba(255, 255, 245, 0.9)';
      ctx.lineWidth = 1.2;
      for (let i = -3; i <= 3; i++) {
        const ang = -Math.PI * 0.5 + i * 0.32;
        const ex = Math.cos(ang) * s;
        const ey = Math.sin(ang) * s;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.1);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        ctx.arc(ex, ey, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      // 1. Warm sunlight god-rays & dappled meadow light
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const sway = Math.sin(this.time * 0.45) * 34;

      if (this.stageIdx === 3) {
        // Amber sunset rays for wolf chase pasture
        const sunGrad = ctx.createLinearGradient(LOGICAL_W * 0.05, 0, LOGICAL_W * 0.58 + sway, LOGICAL_H * 0.92);
        sunGrad.addColorStop(0, 'rgba(253, 186, 116, 0.32)');
        sunGrad.addColorStop(0.5, 'rgba(251, 146, 60, 0.14)');
        sunGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.moveTo(LOGICAL_W * 0.02, 0);
        ctx.lineTo(LOGICAL_W * 0.28, 0);
        ctx.lineTo(LOGICAL_W * 0.68 + sway, LOGICAL_H);
        ctx.lineTo(LOGICAL_W * 0.18 + sway, LOGICAL_H);
        ctx.closePath();
        ctx.fill();
      } else {
        // Golden morning rays sweeping diagonally across the green pasture
        const rayCol = this.stageIdx === 2
          ? ['rgba(190, 242, 100, 0.24)', 'rgba(110, 231, 183, 0.12)']
          : ['rgba(254, 249, 195, 0.28)', 'rgba(253, 224, 71, 0.12)'];
        for (let r = 0; r < 2; r++) {
          const offset = r * 260 + Math.sin(this.time * (0.38 + r * 0.12)) * 28;
          const grad = ctx.createLinearGradient(LOGICAL_W * 0.06 + offset, 0, LOGICAL_W * 0.42 + offset + sway, LOGICAL_H * 0.95);
          grad.addColorStop(0, rayCol[0]);
          grad.addColorStop(0.55, rayCol[1]);
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(LOGICAL_W * 0.02 + offset, 0);
          ctx.lineTo(LOGICAL_W * 0.18 + offset, 0);
          ctx.lineTo(LOGICAL_W * 0.46 + offset + sway, LOGICAL_H);
          ctx.lineTo(LOGICAL_W * 0.18 + offset + sway, LOGICAL_H);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Soft dappled meadow sunlight ovals drifting in the breeze
      for (const dp of this.sunDapples) {
        const dx = dp.x + Math.sin(this.time * 0.65 + dp.phase) * 32;
        const dy = dp.y + Math.cos(this.time * 0.5 + dp.phase) * 14;
        const a = 0.075 + 0.04 * Math.sin(this.time * 1.1 + dp.phase);
        const g = ctx.createRadialGradient(dx, dy, 10, dx, dy, dp.rx);
        g.addColorStop(0, this.stageIdx === 3 ? `rgba(254, 215, 170, ${a})` : `rgba(254, 249, 195, ${a})`);
        g.addColorStop(1, 'rgba(254, 249, 195, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(dx, dy, dp.rx, dp.ry, -0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 2. Wolf chase subtle edge warning pulse (Stage 3 timed tasks)
      if (this.stageIdx === 3 && this.wolfUrgent) {
        const pulse = 0.18 + 0.12 * Math.sin(this.time * 6.5);
        const wg = ctx.createRadialGradient(LOGICAL_W * 0.5, LOGICAL_H * 0.5, 420, LOGICAL_W * 0.5, LOGICAL_H * 0.5, 960);
        wg.addColorStop(0, 'rgba(234, 88, 12, 0)');
        wg.addColorStop(1, `rgba(234, 88, 12, ${pulse})`);
        ctx.fillStyle = wg;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      // 3. Sunlit pollen motes & Stage 2 fungal spores
      for (const m of this.grassMotes) {
        const f = 0.45 + 0.55 * Math.sin(this.time * 2.3 + m.phase);
        ctx.fillStyle = m.gold
          ? `rgba(254, 240, 138, ${0.65 * f})`
          : `rgba(255, 255, 255, ${0.55 * f})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (this.stageIdx === 2) {
        for (const s of this.spores) {
          const fill = s.hue === 'lime'
            ? 'rgba(134, 239, 172, 0.5)'
            : (s.hue === 'gold' ? 'rgba(253, 224, 71, 0.46)' : 'rgba(94, 234, 212, 0.48)');
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // 4. Breeze-blown dandelion fluff seeds
      for (const d of this.dandelions) {
        this.drawDandelionSeed(ctx, d);
      }

      // 5. Hot/Cold Classification Radar Ring around pointer
      if (this.stageIdx > 0 && this.pointer.active && this.proximity > 0.14) {
        ctx.save();
        ctx.translate(this.pointer.x, this.pointer.y);
        ctx.rotate(this.time * (1.8 + this.proximity * 5.2));
        const r = 58 - this.proximity * 16;
        const col = this.proximity > 0.72 ? '#22c55e' : (this.proximity > 0.42 ? '#f59e0b' : 'rgba(255, 255, 255, 0.7)');
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.8 + this.proximity * 2;
        ctx.setLineDash([11, 9]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Flying Golden Apple / Star comet trails into Barn Windmill Compass
      for (const f of this.flights) {
        if (f.t < 0) continue;
        if (f.trail.length > 1) {
          for (let i = 1; i < f.trail.length; i++) {
            const frac = i / f.trail.length;
            ctx.strokeStyle = `rgba(253, 224, 71, ${frac * 0.9})`;
            ctx.lineWidth = frac * 14;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(f.trail[i - 1].x, f.trail[i - 1].y);
            ctx.lineTo(f.trail[i].x, f.trail[i].y);
            ctx.stroke();
          }
        }
        const head = f.trail[f.trail.length - 1];
        if (head) {
          ctx.save();
          ctx.translate(head.x, head.y);
          ctx.rotate(this.time * 7);
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 22;
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.arc(0, 0, 19, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#16a34a';
          ctx.lineWidth = 3.5;
          ctx.stroke();
          ctx.font = 'bold 20px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(f.glyph, 0, 1);
          ctx.restore();
        }
      }

      // 7. Non-bloody Pasture Ward Impact Flash + Crystal Cracks + Green Heal
      if (this.wardFlash > 0.01) {
        const vg = ctx.createRadialGradient(LOGICAL_W * 0.5, LOGICAL_H * 0.5, 260, LOGICAL_W * 0.5, LOGICAL_H * 0.5, 920);
        vg.addColorStop(0, 'rgba(234, 88, 12, 0)');
        vg.addColorStop(1, `rgba(234, 88, 12, ${this.wardFlash * 0.42})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }
      if (this.wardHeal > 0.01) {
        const hg = ctx.createRadialGradient(LOGICAL_W * 0.5, LOGICAL_H * 0.5, 200, LOGICAL_W * 0.5, LOGICAL_H * 0.5, 920);
        hg.addColorStop(0, 'rgba(34, 197, 94, 0)');
        hg.addColorStop(1, `rgba(34, 197, 94, ${this.wardHeal * 0.34})`);
        ctx.fillStyle = hg;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }
      for (const cr of this.wardCracks) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 237, 213, 0.85)';
        ctx.shadowColor = '#ea580c';
        ctx.shadowBlur = 12;
        ctx.lineWidth = 3;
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

      // 8. Shockwave rings, lamb hearts & sparks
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
      for (const h of this.hearts) {
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.rot);
        ctx.globalAlpha = Math.max(0, h.life / h.maxLife);
        ctx.font = '25px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(h.glyph, 0, 0);
        ctx.restore();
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

  class FarmEscapeAudio {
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
    setMuted(flag) {
      this.muted = Boolean(flag);
    }
    suspendAll() {
      this.muted = true;
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    }
    tone(freq, dur, type = 'sine', gainVal = 0.075, delay = 0, endFreq = null) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.04);
    }
    playNear(prox = 0.6) {
      const now = Date.now();
      const gap = Math.max(360, 960 - prox * 540);
      if (now - this.lastNearMs < gap) return;
      this.lastNearMs = now;
      this.unlock();
      const base = 784 + prox * 260;
      this.tone(base, 0.16, 'sine', 0.024, 0, base * 1.12);
    }
    playPick() {
      this.unlock();
      this.tone(523.25, 0.1, 'triangle', 0.06, 0, 659.25);
    }
    playMatch(combo = 1) {
      this.unlock();
      const boost = Math.min(1.28, 1 + Math.max(0, combo - 1) * 0.055);
      this.tone(523.25 * boost, 0.14, 'triangle', 0.08, 0);
      this.tone(659.25 * boost, 0.16, 'triangle', 0.08, 0.07);
      this.tone(783.99 * boost, 0.2, 'sine', 0.085, 0.14);
      this.tone(1046.5 * boost, 0.34, 'sine', 0.09, 0.21);
    }
    playCorrect(combo = 1) {
      this.unlock();
      const boost = Math.min(1.25, 1 + Math.max(0, combo - 1) * 0.05);
      this.tone(440 * boost, 0.12, 'triangle', 0.07, 0);
      this.tone(554.37 * boost, 0.14, 'triangle', 0.075, 0.07);
      this.tone(659.25 * boost, 0.18, 'sine', 0.08, 0.14);
      this.tone(880 * boost, 0.32, 'sine', 0.085, 0.22);
    }
    playWrong() {
      this.unlock();
      this.tone(220, 0.18, 'sawtooth', 0.05, 0, 145);
      this.tone(165, 0.24, 'triangle', 0.07, 0.06, 110);
    }
    playLambBaa() {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const vib = this.ctx.createOscillator();
      const vibGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(390, now);
      osc.frequency.linearRampToValueAtTime(440, now + 0.07);
      osc.frequency.linearRampToValueAtTime(365, now + 0.36);

      // Cute sheep vibrato ("咩～")
      vib.type = 'sine';
      vib.frequency.setValueAtTime(26, now);
      vibGain.gain.setValueAtTime(24, now);
      vib.connect(vibGain);
      vibGain.connect(osc.frequency);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1050, now);
      filter.Q.setValueAtTime(3.2, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.095, now + 0.045);
      gain.gain.setValueAtTime(0.075, now + 0.24);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      vib.start(now);
      osc.stop(now + 0.45);
      vib.stop(now + 0.45);
    }
    playBarnLatch() {
      this.unlock();
      this.tone(330, 0.09, 'square', 0.04, 0, 260);
      this.tone(523.25, 0.14, 'triangle', 0.08, 0.08);
      this.tone(659.25, 0.18, 'triangle', 0.08, 0.16);
      this.tone(783.99, 0.28, 'sine', 0.085, 0.24);
    }
    playBarnDoorsOpen() {
      this.unlock();
      this.tone(130, 0.52, 'triangle', 0.07, 0, 92);
      this.tone(523.25, 0.2, 'sine', 0.06, 0.12);
      this.tone(659.25, 0.22, 'sine', 0.06, 0.22);
      this.tone(783.99, 0.34, 'sine', 0.07, 0.32);
    }
  }

  global.FarmEscapeFX = FarmEscapeFX;
  global.FarmEscapeAudio = FarmEscapeAudio;
})(window);

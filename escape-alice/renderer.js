/**
 * 奇幻仙境：愛麗絲生物密室逃脫 — 60fps 動態光影與 Web Audio 合成音效引擎 (renderer.js · alice2)
 *  - Stage 0（魔法蘑菇森林）：巨型紫/青蘑菇螢光呼吸、斜射夢幻迷霧光束、上升發光孢子、拍翅發光蝴蝶光點、樹洞暖金燈籠搖曳
 *  - Stage 1（瘋帽子下午茶）：倒掛時鐘雙層逆轉金色齒輪光環、茶壺壺嘴魔法蒸氣、午後金色星塵與方糖微光
 *  - Stage 2（紅心皇后城堡）：城門紅心拱門皇室金光、地面透視旋轉紅心黑桃審判法陣、撲克牌守衛長矛能量微弧、飛舞玫瑰花瓣
 *  - 通用回饋：冷熱距離感應懷錶掃描環、彗星尾跡「懷錶齒輪金鑰」飛入封印羅盤、
 *    答錯「撲克牌守衛震動結界」裂紋＋花色碎片（答對翠綠修復消散）、駐場柴郡貓＆白兔先生粒子噴發
 */
(function (global) {
  'use strict';

  const LOGICAL_W = 1672;
  const LOGICAL_H = 941;
  const SUITS = ['♠', '♥', '♦', '♣'];

  class WonderlandFX {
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
      this.proximity = 0;
      this.combo = 0;
      this.solvedNodes = [];
      this.watchHub = { x: LOGICAL_W * 0.5, y: 40 };

      this.rings = [];
      this.sparks = [];
      this.stardust = [];
      this.sigils = [];
      this.bolts = [];
      this.suitShards = [];
      this.butterflies = [];
      this.spores = [];
      this.steams = [];
      this.petals = [];
      this.wardCracks = [];
      this.wardFlash = 0;
      this.wardHeal = 0;
      this.hintWave = -1;
      this.lastDustTime = 0;
      this.boltTimer = 0.4;

      this.reducedMotion = Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );

      this.seedAmbient();
      this.bindResize();
      this.resize();
      this.render();
    }

    seedAmbient() {
      // 森林夢幻發光孢子
      this.spores = Array.from({ length: 42 }, () => ({
        x: Math.random() * LOGICAL_W,
        y: Math.random() * LOGICAL_H,
        r: 2.2 + Math.random() * 4.8,
        vy: -14 - Math.random() * 24,
        vx: (Math.random() - 0.5) * 18,
        phase: Math.random() * Math.PI * 2,
        hue: Math.random() < 0.45 ? 'teal' : (Math.random() < 0.78 ? 'pink' : 'gold')
      }));

      // 拍翅發光蝴蝶光點
      this.butterflies = Array.from({ length: 12 }, (_, i) => ({
        x: LOGICAL_W * (0.08 + Math.random() * 0.84),
        y: LOGICAL_H * (0.12 + Math.random() * 0.68),
        vx: (Math.random() < 0.5 ? 1 : -1) * (24 + Math.random() * 26),
        vy: (Math.random() - 0.5) * 16,
        wingPhase: Math.random() * Math.PI * 2,
        wingSpeed: 9 + Math.random() * 5,
        size: 7 + Math.random() * 5.5,
        color: i % 3 === 0 ? '#7ffcf3' : (i % 3 === 1 ? '#f9a8d4' : '#fde68a')
      }));

      // 下午茶蒸氣粒子
      this.steams = Array.from({ length: 16 }, () => this.makeSteam(true));

      // 紅心城堡飛舞玫瑰花瓣
      this.petals = Array.from({ length: 18 }, () => ({
        x: Math.random() * LOGICAL_W,
        y: Math.random() * LOGICAL_H,
        vx: 16 + Math.random() * 28,
        vy: 14 + Math.random() * 22,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 2.4,
        size: 5 + Math.random() * 4.5,
        phase: Math.random() * Math.PI * 2
      }));
    }

    makeSteam(randomY = false) {
      return {
        x: LOGICAL_W * (0.58 + (Math.random() - 0.5) * 0.04),
        y: LOGICAL_H * (randomY ? (0.34 + Math.random() * 0.24) : 0.56),
        vx: (Math.random() - 0.5) * 14,
        vy: -24 - Math.random() * 22,
        r: 10 + Math.random() * 14,
        life: 1.6 + Math.random() * 1.4,
        maxLife: 3.0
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
      this.suitShards = [];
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
          const col = this.nearbyTarget
            ? '#5ef7ec'
            : (i % 2 === 0 ? '#fde68a' : '#f9a8d4');
          this.stardust.push({
            x: this.pointer.x + (Math.random() - 0.5) * 42,
            y: this.pointer.y + (Math.random() - 0.5) * 42,
            vx: (Math.random() - 0.5) * 30,
            vy: -16 - Math.random() * 28,
            r: (this.combo >= 2 ? 2.2 : 1.7) + Math.random() * 2.6,
            life: 0.48 + Math.random() * 0.34,
            maxLife: 0.82,
            color: col
          });
        }
        if (this.stardust.length > 68) this.stardust.splice(0, this.stardust.length - 68);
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
      this.spawnSparks(LOGICAL_W * 0.08, LOGICAL_H * 0.82, '#5ef7ec', 22);
    }

    triggerMascotBurst(xPct = 8, yPct = 80) {
      const x = (xPct / 100) * LOGICAL_W;
      const y = (yPct / 100) * LOGICAL_H;
      this.rings.push({ x, y, r: 16, maxR: 135, color: '#f0abfc', life: 0.5, maxLife: 0.5 });
      this.spawnSparks(x, y, '#7ffcf3', 12);
      this.spawnSparks(x, y, '#fde68a', 10);
      for (let i = 0; i < 6; i++) {
        this.suitShards.push({
          x: x + (Math.random() - 0.5) * 30,
          y: y - 10,
          vx: 30 + Math.random() * 140,
          vy: -120 - Math.random() * 90,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 6,
          suit: i % 2 === 0 ? '♥' : '✦',
          color: i % 3 === 0 ? '#f472b6' : (i % 3 === 1 ? '#5ef7ec' : '#fde047'),
          size: 16 + Math.random() * 8,
          life: 1.0 + Math.random() * 0.45,
          maxLife: 1.45
        });
      }
    }

    triggerKeyFlight(xPct, yPct, combo = 1, onArrive) {
      const sx = (xPct / 100) * LOGICAL_W;
      const sy = (yPct / 100) * LOGICAL_H;
      const mult = combo >= 2 ? 1.45 : 1;
      this.rings.push({ x: sx, y: sy, r: 18, maxR: 220 * mult, color: '#5ef7ec', life: 0.65, maxLife: 0.65 });
      this.rings.push({ x: sx, y: sy, r: 10, maxR: 145 * mult, color: '#ffe18f', life: 0.52, maxLife: 0.52 });
      this.spawnSparks(sx, sy, '#fde68a', Math.round(22 * mult));
      this.spawnSparks(sx, sy, '#f472b6', Math.round(14 * mult));
      this.spawnSparks(sx, sy, '#5ef7ec', Math.round(14 * mult));
      this.sigils.push({
        sx, sy,
        tx: this.watchHub.x, ty: this.watchHub.y,
        t: 0, dur: 0.66,
        trail: [],
        onArrive: typeof onArrive === 'function' ? onArrive : null
      });
    }

    triggerWardImpact() {
      this.wardFlash = 1.0;
      const cx = LOGICAL_W * (0.28 + Math.random() * 0.44);
      const cy = LOGICAL_H * (0.24 + Math.random() * 0.42);
      const rays = Array.from({ length: 8 }, (_, i) => ({
        ang: (i / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.35,
        len: 95 + Math.random() * 145,
        bend: (Math.random() - 0.5) * 36
      }));
      this.wardCracks.push({ x: cx, y: cy, rays });
      if (this.wardCracks.length > 2) this.wardCracks.shift();
      this.spawnSparks(cx, cy, '#fb7185', 24);
      this.rings.push({ x: cx, y: cy, r: 24, maxR: 270, color: '#e11d48', life: 0.55, maxLife: 0.55 });
      // 迸飛撲克牌花色守衛碎片
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
        const spd = 120 + Math.random() * 200;
        const suit = SUITS[i % 4];
        this.suitShards.push({
          x: cx, y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 80,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 8,
          suit,
          color: (suit === '♥' || suit === '♦') ? '#fb7185' : '#e2e8f0',
          size: 20 + Math.random() * 10,
          life: 0.88 + Math.random() * 0.42,
          maxLife: 1.3
        });
      }
    }

    healWardCracks() {
      if (this.wardCracks.length > 0) {
        this.wardHeal = 1.0;
        for (const c of this.wardCracks) {
          this.spawnSparks(c.x, c.y, '#34d399', 18);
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
        const spd = 75 + Math.random() * 250;
        this.sparks.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 65,
          r: 2.2 + Math.random() * 3.8,
          life: 0.42 + Math.random() * 0.5,
          maxLife: 0.92,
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
        this.hintWave += dt * 1.15;
        if (this.hintWave > 1.25) this.hintWave = -1;
      }

      // Spores floating upward
      for (const s of this.spores) {
        s.x += (s.vx + Math.sin(this.time * 1.1 + s.phase) * 18) * dt * sp;
        s.y += s.vy * dt * sp;
        if (s.y < -16) { s.y = LOGICAL_H + 14; s.x = Math.random() * LOGICAL_W; }
        if (s.x < -16) s.x = LOGICAL_W + 14;
        if (s.x > LOGICAL_W + 16) s.x = -14;
      }

      // Glowing fluttering butterflies (Stage 0 strongest, Stage 1 gentler)
      if (this.stageIdx === 0 || this.stageIdx === 1) {
        for (const b of this.butterflies) {
          b.wingPhase += dt * b.wingSpeed * sp;
          b.x += b.vx * dt * sp;
          b.y += (b.vy + Math.sin(this.time * 2.2 + b.wingPhase * 0.15) * 28) * dt * sp;
          if (b.x < -30) b.x = LOGICAL_W + 28;
          if (b.x > LOGICAL_W + 30) b.x = -28;
          if (b.y < 60) b.vy = Math.abs(b.vy) + 8;
          if (b.y > LOGICAL_H - 90) b.vy = -Math.abs(b.vy) - 8;
        }
      }

      // Tea steam (Stage 1)
      if (this.stageIdx === 1 && !this.reducedMotion) {
        for (let i = 0; i < this.steams.length; i++) {
          const st = this.steams[i];
          st.x += (st.vx + Math.sin(this.time * 2 + i) * 12) * dt;
          st.y += st.vy * dt;
          st.r += dt * 10;
          st.life -= dt;
          if (st.life <= 0) this.steams[i] = this.makeSteam(false);
        }
      }

      // Queen's castle rose petals & spear arcs (Stage 2)
      if (this.stageIdx === 2 && !this.reducedMotion) {
        for (const p of this.petals) {
          p.x += (p.vx + Math.sin(this.time * 1.8 + p.phase) * 22) * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
          if (p.y > LOGICAL_H + 18) { p.y = -16; p.x = Math.random() * LOGICAL_W * 0.85; }
          if (p.x > LOGICAL_W + 18) { p.x = -16; }
        }
        this.boltTimer -= dt;
        if (this.boltTimer <= 0) {
          this.boltTimer = 0.55 + Math.random() * 0.7;
          const left = Math.random() < 0.5;
          this.spawnArc(
            LOGICAL_W * 0.5, LOGICAL_H * 0.36,
            LOGICAL_W * (left ? 0.24 : 0.76), LOGICAL_H * 0.61,
            left ? '#fb7185' : '#fde047', 0.24
          );
        }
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
      for (let i = this.suitShards.length - 1; i >= 0; i--) {
        const s = this.suitShards[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 260 * dt;
        s.rot += s.vrot * dt;
        s.life -= dt;
        if (s.life <= 0) this.suitShards.splice(i, 1);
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
          this.rings.push({ x: s.tx, y: s.ty, r: 10, maxR: 100, color: '#fde047', life: 0.44, maxLife: 0.44 });
          this.spawnSparks(s.tx, s.ty, '#5ef7ec', 16);
          this.spawnSparks(s.tx, s.ty, '#fde68a', 14);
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

    drawGearCircle(ctx, x, y, radius, angle, color, teeth = 12) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.setLineDash([Math.PI * 2 * radius / (teeth * 2), Math.PI * 2 * radius / (teeth * 2)]);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, radius - 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      const pulse = Math.sin(this.time * 2.2);
      const fastPulse = Math.sin(this.time * 5.2) * 0.5 + Math.sin(this.time * 3.1) * 0.5;

      // 1. Stage atmospheric lighting
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      if (this.stageIdx === 0) {
        // Dreamy forest shafts
        const sway = Math.sin(this.time * 0.42) * 34;
        const beam = ctx.createLinearGradient(LOGICAL_W * 0.14, 0, LOGICAL_W * 0.45 + sway, LOGICAL_H * 0.88);
        beam.addColorStop(0, 'rgba(186, 230, 253, 0.24)');
        beam.addColorStop(0.55, 'rgba(192, 132, 252, 0.12)');
        beam.addColorStop(1, 'rgba(94, 234, 212, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(LOGICAL_W * 0.08, 0);
        ctx.lineTo(LOGICAL_W * 0.30, 0);
        ctx.lineTo(LOGICAL_W * 0.56 + sway, LOGICAL_H * 0.9);
        ctx.lineTo(LOGICAL_W * 0.22 + sway, LOGICAL_H * 0.9);
        ctx.closePath();
        ctx.fill();

        // Glowing mushrooms & tree hollow lantern
        this.drawGlow(ctx, LOGICAL_W * 0.17, LOGICAL_H * 0.32, 240 + pulse * 26, 'rgba(216, 118, 255, ALPHA)', 0.26);
        this.drawGlow(ctx, LOGICAL_W * 0.38, LOGICAL_H * 0.26, 200 - pulse * 20, 'rgba(72, 245, 224, ALPHA)', 0.24);
        this.drawGlow(ctx, LOGICAL_W * 0.63, LOGICAL_H * 0.46, 260 + fastPulse * 24, 'rgba(255, 198, 92, ALPHA)', 0.24);
      } else if (this.stageIdx === 1) {
        // Golden afternoon sunbeams & counter-rotating clock gears
        this.drawGlow(ctx, LOGICAL_W * 0.18, LOGICAL_H * 0.26, 230 + pulse * 22, 'rgba(255, 226, 128, ALPHA)', 0.28);
        this.drawGearCircle(ctx, LOGICAL_W * 0.18, LOGICAL_H * 0.26, 86, this.time * 0.55, 'rgba(255, 224, 130, 0.55)', 12);
        this.drawGearCircle(ctx, LOGICAL_W * 0.18, LOGICAL_H * 0.26, 60, -this.time * 0.95, 'rgba(94, 247, 236, 0.48)', 8);
        this.drawGlow(ctx, LOGICAL_W * 0.58, LOGICAL_H * 0.58, 220 + fastPulse * 16, 'rgba(255, 180, 210, ALPHA)', 0.22);
      } else {
        // Queen of Hearts royal crimson-gold portal & perspective judgment circle
        this.drawGlow(ctx, LOGICAL_W * 0.5, LOGICAL_H * 0.37, 340 + pulse * 30, 'rgba(251, 113, 133, ALPHA)', 0.28);
        this.drawGlow(ctx, LOGICAL_W * 0.5, LOGICAL_H * 0.37, 190 + fastPulse * 20, 'rgba(253, 224, 71, ALPHA)', 0.26);
        this.drawGlow(ctx, LOGICAL_W * 0.24, LOGICAL_H * 0.62, 165 + fastPulse * 14, 'rgba(244, 63, 94, ALPHA)', 0.22);
        this.drawGlow(ctx, LOGICAL_W * 0.76, LOGICAL_H * 0.62, 165 - fastPulse * 14, 'rgba(244, 63, 94, ALPHA)', 0.22);

        ctx.save();
        ctx.translate(LOGICAL_W * 0.5, LOGICAL_H * 0.79);
        ctx.scale(1, 0.26);
        ctx.rotate(this.time * 0.42);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.52)';
        ctx.lineWidth = 6;
        ctx.setLineDash([28, 16]);
        ctx.beginPath();
        ctx.arc(0, 0, 290, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.55)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 225, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // 2. Stage 1 tea steam
      if (this.stageIdx === 1) {
        for (const st of this.steams) {
          const a = Math.max(0, st.life / st.maxLife) * 0.34;
          const sg = ctx.createRadialGradient(st.x, st.y, 2, st.x, st.y, st.r);
          sg.addColorStop(0, `rgba(255, 250, 240, ${a})`);
          sg.addColorStop(1, 'rgba(255, 250, 240, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Stage 2 rose petals & royal arcs
      if (this.stageIdx === 2) {
        for (const p of this.petals) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = 'rgba(251, 113, 133, 0.78)';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        for (const b of this.bolts) {
          const a = Math.max(0, b.life / b.maxLife);
          ctx.save();
          ctx.globalAlpha = a;
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 5.5 * a + 1.8;
          ctx.shadowColor = b.color;
          ctx.shadowBlur = 16;
          ctx.beginPath();
          ctx.moveTo(b.x1, b.y1);
          const segs = 6;
          for (let i = 1; i < segs; i++) {
            const t = i / segs;
            ctx.lineTo(
              b.x1 + (b.x2 - b.x1) * t + (Math.random() - 0.5) * 40,
              b.y1 + (b.y2 - b.y1) * t + (Math.random() - 0.5) * 34
            );
          }
          ctx.lineTo(b.x2, b.y2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 4. Energy threads from solved clues to watch hub
      for (const n of this.solvedNodes) {
        ctx.save();
        const mx = (n.x + this.watchHub.x) * 0.5;
        const my = Math.min(n.y, this.watchHub.y) - 42;
        ctx.strokeStyle = 'rgba(94, 247, 236, 0.44)';
        ctx.lineWidth = 2.8;
        ctx.setLineDash([14, 10]);
        ctx.lineDashOffset = -this.time * 54;
        ctx.shadowColor = '#2dd4bf';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(n.x, n.y);
        ctx.quadraticCurveTo(mx, my, this.watchHub.x, this.watchHub.y);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Floating luminous spores (all stages, strongest in forest)
      const sporeCount = this.stageIdx === 0 ? this.spores.length : 22;
      for (let i = 0; i < sporeCount; i++) {
        const s = this.spores[i];
        const flicker = 0.42 + 0.58 * Math.sin(this.time * 2.6 + s.phase);
        const col = s.hue === 'teal'
          ? `rgba(110, 255, 235, ${0.65 * flicker})`
          : (s.hue === 'pink'
            ? `rgba(249, 168, 212, ${0.62 * flicker})`
            : `rgba(253, 230, 138, ${0.62 * flicker})`);
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // 6. Glowing fluttering butterflies (Stages 0 & 1)
      if (this.stageIdx === 0 || this.stageIdx === 1) {
        const bfCount = this.stageIdx === 0 ? this.butterflies.length : 5;
        for (let i = 0; i < bfCount; i++) {
          const b = this.butterflies[i];
          const flap = 0.25 + 0.75 * Math.abs(Math.sin(b.wingPhase));
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.vx > 0 ? 0.12 : -0.12);
          ctx.fillStyle = b.color;
          ctx.shadowColor = b.color;
          ctx.shadowBlur = 14;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.ellipse(-b.size * 0.45 * flap, -b.size * 0.2, b.size * 0.65 * flap, b.size * 0.9, -0.4, 0, Math.PI * 2);
          ctx.ellipse(b.size * 0.45 * flap, -b.size * 0.2, b.size * 0.65 * flap, b.size * 0.9, 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, 2.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 7. Hot/cold pocket-watch radar ring around pointer + locked rune ring on nearby target
      if (this.pointer.active && this.proximity > 0.12) {
        const r = 68 - this.proximity * 14;
        const hueCol = this.proximity > 0.72 ? '#5ef7ec' : (this.proximity > 0.4 ? '#fde047' : 'rgba(255, 226, 150, 0.52)');
        this.drawGearCircle(ctx, this.pointer.x, this.pointer.y, r, this.time * (1.4 + this.proximity * 5.0), hueCol, 10);
      }

      if (this.nearbyTarget) {
        const { x, y } = this.nearbyTarget;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(this.time * 1.6);
        ctx.strokeStyle = 'rgba(94, 247, 236, 0.92)';
        ctx.lineWidth = 3.2;
        ctx.setLineDash([12, 8]);
        ctx.shadowColor = '#2dd4bf';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(0, 0, 56 + pulse * 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.rotate(-this.time * 2.8);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 42, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 8. Hint radar sweep wave
      if (this.hintWave >= 0) {
        const r = Math.min(2100, this.hintWave * 2000);
        const alpha = Math.max(0, 1 - this.hintWave / 1.25);
        ctx.save();
        ctx.strokeStyle = `rgba(94, 247, 236, ${alpha * 0.85})`;
        ctx.lineWidth = 8 * alpha + 2;
        ctx.shadowColor = '#2dd4bf';
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.arc(LOGICAL_W * 0.08, LOGICAL_H * 0.82, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 9. Flying watch-gear key comet
      for (const s of this.sigils) {
        if (s.trail.length > 1) {
          for (let i = 1; i < s.trail.length; i++) {
            const frac = i / s.trail.length;
            ctx.strokeStyle = i % 2 === 0
              ? `rgba(253, 224, 71, ${frac * 0.88})`
              : `rgba(94, 247, 236, ${frac * 0.75})`;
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
          ctx.shadowBlur = 24;
          ctx.fillStyle = '#fff9d6';
          ctx.beginPath();
          ctx.arc(0, 0, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#eab308';
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.fillStyle = '#7c2d12';
          ctx.font = 'bold 16px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🗝', 0, 1);
          ctx.restore();
        }
      }

      // 10. Card guard impact flash + cracks + heal flash
      if (this.wardFlash > 0.01) {
        const vg = ctx.createRadialGradient(LOGICAL_W * 0.5, LOGICAL_H * 0.5, 250, LOGICAL_W * 0.5, LOGICAL_H * 0.5, 920);
        vg.addColorStop(0, 'rgba(225, 29, 72, 0)');
        vg.addColorStop(1, `rgba(225, 29, 72, ${this.wardFlash * 0.46})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }
      if (this.wardHeal > 0.01) {
        const hg = ctx.createRadialGradient(LOGICAL_W * 0.5, LOGICAL_H * 0.5, 200, LOGICAL_W * 0.5, LOGICAL_H * 0.5, 920);
        hg.addColorStop(0, 'rgba(16, 185, 129, 0)');
        hg.addColorStop(1, `rgba(16, 185, 129, ${this.wardHeal * 0.36})`);
        ctx.fillStyle = hg;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }
      for (const cr of this.wardCracks) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 212, 224, 0.78)';
        ctx.shadowColor = '#e11d48';
        ctx.shadowBlur = 12;
        ctx.lineWidth = 2.8;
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

      // 11. Shockwaves, suit shards, stardust & sparks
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
      for (const s of this.suitShards) {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
        ctx.fillStyle = s.color;
        ctx.font = `900 ${Math.round(s.size)}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(s.suit, 0, 0);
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
      this.renderMascotOverlay();
    }

    // 柴郡貓＆白兔先生精品立繪 60fps 活體疊加光效（懷錶金光脈衝、十字星芒、浮動紫青孢子）
    renderMascotOverlay() {
      const mCanvas = document.getElementById('mascotFxCanvas');
      if (!mCanvas) return;
      const mctx = mCanvas.getContext('2d');
      const W = mCanvas.width;
      const H = mCanvas.height;
      mctx.clearRect(0, 0, W, H);
      if (this.reducedMotion) return;

      const t = this.time;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.0);

      mctx.save();
      mctx.globalCompositeOperation = 'screen';

      // 白兔手中黃金懷錶呼吸金光
      const wx = W * 0.72;
      const wy = H * 0.62;
      const wg = mctx.createRadialGradient(wx, wy, 2, wx, wy, 20 + pulse * 10);
      wg.addColorStop(0, `rgba(255, 249, 196, ${0.46 + pulse * 0.28})`);
      wg.addColorStop(0.5, `rgba(253, 224, 71, ${0.22 + pulse * 0.16})`);
      wg.addColorStop(1, 'rgba(234, 179, 8, 0)');
      mctx.fillStyle = wg;
      mctx.beginPath();
      mctx.arc(wx, wy, 22 + pulse * 10, 0, Math.PI * 2);
      mctx.fill();

      // 懷錶與眼鏡定期十字星芒閃耀（每 3.2 秒）
      const glintCycle = t % 3.2;
      if (glintCycle < 0.72) {
        const gp = Math.sin((glintCycle / 0.72) * Math.PI);
        const gx = wx + (glintCycle / 0.72 - 0.5) * 10;
        const gy = wy - 4;
        mctx.fillStyle = `rgba(255, 255, 255, ${gp * 0.88})`;
        mctx.beginPath();
        mctx.arc(gx, gy, 2.8 * gp + 0.8, 0, Math.PI * 2);
        mctx.fill();
        mctx.strokeStyle = `rgba(254, 240, 138, ${gp * 0.9})`;
        mctx.lineWidth = 1.6;
        mctx.beginPath();
        mctx.moveTo(gx - 9 * gp, gy);
        mctx.lineTo(gx + 9 * gp, gy);
        mctx.moveTo(gx, gy - 9 * gp);
        mctx.lineTo(gx, gy + 9 * gp);
        mctx.stroke();
      }

      // 柴郡貓雙眼奇幻微光（琥珀綠柔閃）
      const eyeGlow = 0.28 + 0.22 * Math.sin(t * 2.4 + 1.1);
      [
        [W * 0.34, H * 0.45],
        [W * 0.44, H * 0.43]
      ].forEach(([ex, ey]) => {
        const eg = mctx.createRadialGradient(ex, ey, 1, ex, ey, 9);
        eg.addColorStop(0, `rgba(190, 242, 100, ${eyeGlow})`);
        eg.addColorStop(1, 'rgba(74, 222, 128, 0)');
        mctx.fillStyle = eg;
        mctx.beginPath();
        mctx.arc(ex, ey, 9, 0, Math.PI * 2);
        mctx.fill();
      });

      // 身邊緩緩飄升 4 顆夢幻螢光孢子微粒
      for (let i = 0; i < 4; i++) {
        const px = W * (0.14 + i * 0.24) + Math.sin(t * (1.2 + i * 0.3) + i * 1.9) * 10;
        const travel = (t * 16 + i * 26) % 44;
        const py = H * (0.58 + (i % 2) * 0.16) - travel;
        const pa = Math.sin((travel / 44) * Math.PI);
        mctx.fillStyle = i % 2 === 0
          ? `rgba(249, 168, 212, ${pa * 0.85})`
          : `rgba(110, 255, 235, ${pa * 0.85})`;
        mctx.beginPath();
        mctx.arc(px, py, 2.2 + (i % 2), 0, Math.PI * 2);
        mctx.fill();
      }

      mctx.restore();
    }
  }

  class WonderlandAudio {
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
      this.tone(1174.66, 0.14, 'sine', 0.032, 0, 1396.91);
    }
    playOpen() { this.unlock(); this.tone(587.33, 0.12, 'triangle', 0.07, 0); this.tone(880, 0.22, 'sine', 0.06, 0.06); }
    playCorrect(step = 1) {
      this.unlock();
      const boost = Math.min(1.26, 1 + Math.max(0, step - 1) * 0.045);
      this.tone(523.25 * boost, 0.14, 'triangle', 0.085, 0);
      this.tone(659.25 * boost, 0.16, 'triangle', 0.085, 0.06);
      this.tone(783.99 * boost, 0.22, 'sine', 0.085, 0.12);
      this.tone(1046.5 * boost, 0.34, 'sine', 0.08, 0.19);
    }
    playCombo(combo = 2) {
      this.unlock();
      const b = Math.min(1.4, 1 + combo * 0.06);
      [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => this.tone(f * b, 0.22, 'triangle', 0.08, i * 0.055));
    }
    playGearLock() {
      this.unlock();
      this.tone(320, 0.06, 'square', 0.065, 0, 180);
      this.tone(1318.5, 0.18, 'sine', 0.08, 0.04, 1760);
    }
    playWardCrack() {
      this.unlock();
      this.tone(155.56, 0.45, 'sawtooth', 0.085, 0, 82.4);
      this.tone(880, 0.11, 'triangle', 0.06, 0.03, 320);
    }
    playHint() { this.unlock(); [659.25, 880, 1046.5, 1318.5].forEach((f, i) => this.tone(f, 0.24, 'sine', 0.055, i * 0.05)); }
    playMascot() {
      this.unlock();
      this.tone(698.46, 0.1, 'sine', 0.075, 0, 987.77);
      this.tone(880, 0.14, 'triangle', 0.07, 0.08, 1174.66);
    }
    playKeyTurn() {
      this.unlock();
      this.tone(220, 0.12, 'triangle', 0.12, 0, 440);
      this.tone(783.99, 0.2, 'sine', 0.09, 0.08);
      this.tone(1046.5, 0.36, 'sine', 0.085, 0.16);
    }
    playDoorOpen() {
      this.unlock();
      this.tone(130.81, 0.5, 'sawtooth', 0.04, 0, 82.4);
      this.tone(329.63, 0.34, 'triangle', 0.07, 0.08);
      this.tone(493.88, 0.4, 'triangle', 0.07, 0.16);
      this.tone(659.25, 0.58, 'sine', 0.09, 0.24);
    }
    playClick() { this.unlock(); this.tone(720, 0.055, 'triangle', 0.055); }
  }

  global.WonderlandFX = WonderlandFX;
  global.WonderlandAudio = WonderlandAudio;
})(window);

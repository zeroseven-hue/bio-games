/**
 * 現代校園：生物密室逃脫 — 60fps 物理光影動態引擎 & Web Audio 純合成音效 (renderer.js · school2)
 *  - Stage 1（放學後的異常教室）：走廊窗外暖金夕陽斜射光束、跟隨指標/自動巡航手電筒探照光束、黑板動態生物螢光與粉塵微粒、右側廣播雷達掃描波
 *  - Stage 2（失控的生物實驗室）：窗外暮色紫藍月光束＋手電筒光束、實驗桌培養皿/試管螢光微光與上升氣泡孢子、黑板實驗電路脈衝
 *  - Stage 3（地下神祕研究中心）：中央巨型 DNA 反應柱能量脈衝、標本槽↔控制台跳動電漿電弧、地板透視旋轉全息門禁掃描陣
 *  - 通用回饋：冷熱距離感應雷達準星、拖尾「校園能量門禁晶片」飛入頂部鎖芯、答錯非血腥防護罩結界裂紋（答對翠綠修復）、柴犬小助手互動金星肉球粒子
 */
(function (global) {
  'use strict';

  const LOGICAL_W = 1672;
  const LOGICAL_H = 941;

  class CampusEscapeFX {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.scaleX = 1;
      this.scaleY = 1;

      this.stageIdx = 0; // 1: classroom, 2: lab, 3: underground
      this.running = false;
      this.rafId = null;
      this.lastMs = 0;
      this.time = 0;

      this.pointer = { x: LOGICAL_W * 0.5, y: LOGICAL_H * 0.5, active: false };
      this.flashlight = { x: LOGICAL_W * 0.5, y: LOGICAL_H * 0.45 };
      this.nearbyTarget = null;
      this.proximity = 0; // 0..1 hot/cold radar
      this.combo = 0;
      this.solvedNodes = [];
      this.hubAnchor = { x: LOGICAL_W * 0.5, y: 36 };

      this.rings = [];
      this.sparks = [];
      this.paws = [];
      this.chips = [];
      this.bolts = [];
      this.bubbles = [];
      this.stardust = [];
      this.wardCracks = [];
      this.wardFlash = 0;
      this.wardHeal = 0;
      this.hintWave = -1;
      this.lastDustTime = 0;
      this.boltTimer = 0.5;

      this.reducedMotion = Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );

      this.motes = Array.from({ length: 42 }, () => ({
        x: Math.random() * LOGICAL_W,
        y: Math.random() * LOGICAL_H,
        r: 1.8 + Math.random() * 3.8,
        vy: -10 - Math.random() * 18,
        vx: (Math.random() - 0.5) * 16,
        phase: Math.random() * Math.PI * 2,
        warm: Math.random() < 0.55
      }));

      this.bubbles = Array.from({ length: 24 }, () => this.makeBubble(true));

      this.bindResize();
      this.resize();
      this.render();
    }

    makeBubble(randomY = false) {
      const cluster = Math.random() < 0.65
        ? [0.40, 0.62] // center-right glowing petri dishes
        : [0.85, 0.96]; // right glowing tank
      return {
        x: LOGICAL_W * (cluster[0] + Math.random() * (cluster[1] - cluster[0])),
        y: LOGICAL_H * (randomY ? (0.45 + Math.random() * 0.48) : (0.86 + Math.random() * 0.08)),
        r: 2.5 + Math.random() * 5.2,
        vy: -26 - Math.random() * 42,
        vx: (Math.random() - 0.5) * 14,
        phase: Math.random() * Math.PI * 2,
        hue: Math.random() < 0.55 ? 'emerald' : (Math.random() < 0.5 ? 'cyan' : 'violet')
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

    setStage(sceneNum) {
      this.stageIdx = sceneNum;
      this.rings = [];
      this.chips = [];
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
      if (active && !this.reducedMotion && this.time - this.lastDustTime > 0.04) {
        this.lastDustTime = this.time;
        const count = this.combo >= 2 ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const hot = this.proximity > 0.65 || (this.combo >= 2 && i % 2 === 0);
          this.stardust.push({
            x: this.pointer.x + (Math.random() - 0.5) * 34,
            y: this.pointer.y + (Math.random() - 0.5) * 34,
            vx: (Math.random() - 0.5) * 28,
            vy: -14 - Math.random() * 24,
            r: (this.combo >= 2 ? 2.2 : 1.7) + Math.random() * 2.4,
            life: 0.44 + Math.random() * 0.3,
            maxLife: 0.74,
            color: hot ? '#38bdf8' : '#fde68a'
          });
        }
        if (this.stardust.length > 60) this.stardust.splice(0, this.stardust.length - 60);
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
      this.spawnSparks(LOGICAL_W * 0.5, LOGICAL_H * 0.5, '#38bdf8', 20);
    }

    triggerShibaPaws(xPct = 82, yPct = 82) {
      const x = (xPct / 100) * LOGICAL_W;
      const y = (yPct / 100) * LOGICAL_H;
      for (let i = 0; i < 10; i++) {
        this.paws.push({
          x: x + (Math.random() - 0.5) * 44,
          y: y + (Math.random() - 0.5) * 26,
          vx: (Math.random() - 0.5) * 180,
          vy: -110 - Math.random() * 120,
          rot: (Math.random() - 0.5) * 0.8,
          life: 0.85 + Math.random() * 0.45,
          maxLife: 1.3,
          glyph: i % 3 === 0 ? '🐾' : (i % 3 === 1 ? '⭐' : '🧬')
        });
      }
      this.rings.push({ x, y, r: 12, maxR: 120, color: '#fbbf24', life: 0.48, maxLife: 0.48 });
      this.spawnSparks(x, y, '#fde68a', 14);
    }

    triggerChipFlight(xPct, yPct, combo = 1, onArrive) {
      const sx = (xPct / 100) * LOGICAL_W;
      const sy = (yPct / 100) * LOGICAL_H;
      const mult = combo >= 2 ? 1.35 : 1;
      this.rings.push({ x: sx, y: sy, r: 14, maxR: 210 * mult, color: '#22d3ee', life: 0.65, maxLife: 0.65 });
      this.rings.push({ x: sx, y: sy, r: 8, maxR: 135 * mult, color: '#fde047', life: 0.48, maxLife: 0.48 });
      this.spawnSparks(sx, sy, '#fde68a', Math.round(22 * mult));
      this.spawnSparks(sx, sy, '#38bdf8', Math.round(16 * mult));
      this.chips.push({
        sx, sy,
        tx: this.hubAnchor.x, ty: this.hubAnchor.y,
        t: 0, dur: 0.66,
        trail: [],
        onArrive: typeof onArrive === 'function' ? onArrive : null
      });
    }

    triggerWardImpact() {
      this.wardFlash = 1.0;
      const cx = LOGICAL_W * (0.28 + Math.random() * 0.44);
      const cy = LOGICAL_H * (0.25 + Math.random() * 0.42);
      const rays = Array.from({ length: 8 }, (_, i) => ({
        ang: (i / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.36,
        len: 85 + Math.random() * 145,
        bend: (Math.random() - 0.5) * 32
      }));
      this.wardCracks.push({ x: cx, y: cy, rays, alpha: 1 });
      if (this.wardCracks.length > 2) this.wardCracks.shift();
      this.spawnSparks(cx, cy, '#fb7185', 24);
      this.rings.push({ x: cx, y: cy, r: 20, maxR: 250, color: '#f43f5e', life: 0.52, maxLife: 0.52 });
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

    spawnArc(x1, y1, x2, y2, color, life = 0.25) {
      this.bolts.push({ x1, y1, x2, y2, color, life, maxLife: life });
    }

    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 75 + Math.random() * 260;
        this.sparks.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 65,
          r: 2 + Math.random() * 3.6,
          life: 0.4 + Math.random() * 0.5,
          maxLife: 0.9,
          color
        });
      }
    }

    update(dt) {
      const sp = this.reducedMotion ? 0.25 : 1;
      this.time += dt * sp;
      this.wardFlash = Math.max(0, this.wardFlash - dt * 1.9);
      this.wardHeal = Math.max(0, this.wardHeal - dt * 1.5);

      if (this.hintWave >= 0) {
        this.hintWave += dt * 1.1;
        if (this.hintWave > 1.25) this.hintWave = -1;
      }

      // Smooth flashlight target tracking (idle gentle sweep if pointer inactive)
      const targetFx = this.pointer.active
        ? this.pointer.x
        : LOGICAL_W * (0.5 + Math.sin(this.time * 0.48) * 0.32);
      const targetFy = this.pointer.active
        ? this.pointer.y
        : LOGICAL_H * (0.44 + Math.cos(this.time * 0.36) * 0.16);
      const lerp = Math.min(1, dt * 8.5);
      this.flashlight.x += (targetFx - this.flashlight.x) * lerp;
      this.flashlight.y += (targetFy - this.flashlight.y) * lerp;

      // Ambient floating dust motes
      for (const m of this.motes) {
        m.x += (m.vx + Math.sin(this.time * 0.9 + m.phase) * 14) * dt * sp;
        m.y += m.vy * dt * sp;
        if (m.y < -12) { m.y = LOGICAL_H + 10; m.x = Math.random() * LOGICAL_W; }
        if (m.x < -12) m.x = LOGICAL_W + 10;
        if (m.x > LOGICAL_W + 12) m.x = -10;
      }

      // Lab bioluminescent rising bubbles/spores
      if (this.stageIdx === 2 && !this.reducedMotion) {
        for (let i = 0; i < this.bubbles.length; i++) {
          const b = this.bubbles[i];
          b.x += (b.vx + Math.sin(this.time * 3.1 + b.phase) * 16) * dt;
          b.y += b.vy * dt;
          if (b.y < LOGICAL_H * 0.32) {
            this.bubbles[i] = this.makeBubble(false);
          }
        }
      }

      // Plasma / bio-circuit lightning arcs
      if (!this.reducedMotion) {
        if (this.stageIdx === 2) {
          this.boltTimer -= dt;
          if (this.boltTimer <= 0) {
            this.boltTimer = 0.8 + Math.random() * 1.1;
            this.spawnArc(
              LOGICAL_W * 0.48, LOGICAL_H * 0.78,
              LOGICAL_W * (0.43 + Math.random() * 0.14), LOGICAL_H * (0.58 + Math.random() * 0.14),
              '#34d399', 0.2
            );
          }
        } else if (this.stageIdx === 3) {
          this.boltTimer -= dt;
          if (this.boltTimer <= 0) {
            this.boltTimer = 0.42 + Math.random() * 0.55;
            const left = Math.random() < 0.5;
            this.spawnArc(
              LOGICAL_W * 0.5, LOGICAL_H * 0.38,
              LOGICAL_W * (left ? 0.20 : 0.82), LOGICAL_H * (left ? 0.32 : 0.36),
              left ? '#22d3ee' : '#a78bfa', 0.26
            );
          }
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

      for (let i = this.paws.length - 1; i >= 0; i--) {
        const p = this.paws[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        p.rot += dt * 1.6;
        p.life -= dt;
        if (p.life <= 0) this.paws.splice(i, 1);
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        const p = 1 - Math.max(0, r.life / r.maxLife);
        r.r = 12 + (r.maxR - 12) * (1 - Math.pow(1 - p, 2));
        if (r.life <= 0) this.rings.splice(i, 1);
      }

      for (let i = this.chips.length - 1; i >= 0; i--) {
        const c = this.chips[i];
        c.t += dt / c.dur;
        const t = Math.min(1, c.t);
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const cx = (c.sx + c.tx) * 0.5;
        const cy = Math.min(c.sy, c.ty) - 120;
        const u = 1 - ease;
        const px = u * u * c.sx + 2 * u * ease * cx + ease * ease * c.tx;
        const py = u * u * c.sy + 2 * u * ease * cy + ease * ease * c.ty;
        c.trail.push({ x: px, y: py });
        if (c.trail.length > 14) c.trail.shift();
        if (c.t >= 1) {
          this.rings.push({ x: c.tx, y: c.ty, r: 10, maxR: 96, color: '#fde047', life: 0.4, maxLife: 0.4 });
          this.spawnSparks(c.tx, c.ty, '#38bdf8', 14);
          this.spawnSparks(c.tx, c.ty, '#fde68a', 12);
          if (c.onArrive) c.onArrive();
          this.chips.splice(i, 1);
        }
      }

      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sk = this.sparks[i];
        sk.x += sk.vx * dt;
        sk.y += sk.vy * dt;
        sk.vy += 230 * dt;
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

      if (this.stageIdx < 1 || this.stageIdx > 3) {
        ctx.restore();
        return;
      }

      const pulse = Math.sin(this.time * 2.2);
      const fastPulse = Math.sin(this.time * 5.2) * 0.5 + Math.sin(this.time * 3.1) * 0.5;

      // 1. Room-specific 60fps real-time physics lighting
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      if (this.stageIdx === 1) {
        // Warm sunset god-rays streaming through left corridor windows
        const sway = Math.sin(this.time * 0.42) * 30;
        const sunGrad = ctx.createLinearGradient(LOGICAL_W * 0.08, 0, LOGICAL_W * 0.48 + sway, LOGICAL_H * 0.9);
        sunGrad.addColorStop(0, 'rgba(255, 166, 77, 0.30)');
        sunGrad.addColorStop(0.45, 'rgba(251, 146, 60, 0.14)');
        sunGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.moveTo(LOGICAL_W * 0.04, 0);
        ctx.lineTo(LOGICAL_W * 0.25, 0);
        ctx.lineTo(LOGICAL_W * 0.62 + sway, LOGICAL_H * 0.92);
        ctx.lineTo(LOGICAL_W * 0.20 + sway, LOGICAL_H * 0.92);
        ctx.closePath();
        ctx.fill();

        // Blackboard dynamic bio-luminescent chalk aura
        this.drawGlow(ctx, LOGICAL_W * 0.67, LOGICAL_H * 0.34, 240 + pulse * 26, 'rgba(134, 239, 172, ALPHA)', 0.16 + pulse * 0.04);
        // Aquarium subtle cyan glow
        this.drawGlow(ctx, LOGICAL_W * 0.91, LOGICAL_H * 0.80, 140 + fastPulse * 14, 'rgba(56, 189, 248, ALPHA)', 0.22);

        // Sweeping night/sunset flashlight searchlight cone
        this.drawGlow(ctx, this.flashlight.x, this.flashlight.y, 185, 'rgba(254, 249, 195, ALPHA)', this.pointer.active ? 0.16 : 0.09);
      } else if (this.stageIdx === 2) {
        // Moonlit twilight corridor shaft on left
        const sway = Math.sin(this.time * 0.5) * 26;
        const moonGrad = ctx.createLinearGradient(LOGICAL_W * 0.12, 0, LOGICAL_W * 0.42 + sway, LOGICAL_H * 0.88);
        moonGrad.addColorStop(0, 'rgba(167, 139, 250, 0.24)');
        moonGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.11)');
        moonGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = moonGrad;
        ctx.beginPath();
        ctx.moveTo(LOGICAL_W * 0.06, 0);
        ctx.lineTo(LOGICAL_W * 0.24, 0);
        ctx.lineTo(LOGICAL_W * 0.50 + sway, LOGICAL_H * 0.9);
        ctx.lineTo(LOGICAL_W * 0.18 + sway, LOGICAL_H * 0.9);
        ctx.closePath();
        ctx.fill();

        // Bioluminescent lab bench petri dishes & glowing jars
        this.drawGlow(ctx, LOGICAL_W * 0.50, LOGICAL_H * 0.80, 210 + pulse * 24, 'rgba(52, 211, 153, ALPHA)', 0.24 + pulse * 0.05);
        this.drawGlow(ctx, LOGICAL_W * 0.72, LOGICAL_H * 0.82, 160 - fastPulse * 14, 'rgba(192, 132, 252, ALPHA)', 0.22);
        this.drawGlow(ctx, LOGICAL_W * 0.91, LOGICAL_H * 0.78, 195 + fastPulse * 18, 'rgba(251, 113, 133, ALPHA)', 0.18);
        this.drawGlow(ctx, LOGICAL_W * 0.16, LOGICAL_H * 0.56, 165 + pulse * 18, 'rgba(56, 189, 248, ALPHA)', 0.20);

        // Flashlight searchlight beam
        this.drawGlow(ctx, this.flashlight.x, this.flashlight.y, 190, 'rgba(224, 242, 254, ALPHA)', this.pointer.active ? 0.16 : 0.09);
      } else if (this.stageIdx === 3) {
        // Central giant DNA reactor core energy column
        this.drawGlow(ctx, LOGICAL_W * 0.50, LOGICAL_H * 0.36, 360 + pulse * 36, 'rgba(56, 189, 248, ALPHA)', 0.30 + pulse * 0.05);
        this.drawGlow(ctx, LOGICAL_W * 0.18, LOGICAL_H * 0.32, 220 + fastPulse * 20, 'rgba(45, 212, 191, ALPHA)', 0.22);
        this.drawGlow(ctx, LOGICAL_W * 0.82, LOGICAL_H * 0.36, 200 - fastPulse * 16, 'rgba(167, 139, 250, ALPHA)', 0.22);

        // Perspective rotating holographic floor security ring
        ctx.save();
        ctx.translate(LOGICAL_W * 0.50, LOGICAL_H * 0.80);
        ctx.scale(1, 0.26);
        ctx.rotate(this.time * 0.45);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.52)';
        ctx.lineWidth = 6;
        ctx.setLineDash([28, 16]);
        ctx.beginPath();
        ctx.arc(0, 0, 260, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.42)';
        ctx.lineWidth = 4;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(0, 0, 205, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Tactical flashlight beam
        this.drawGlow(ctx, this.flashlight.x, this.flashlight.y, 185, 'rgba(186, 230, 253, ALPHA)', this.pointer.active ? 0.15 : 0.08);
      }

      ctx.restore();

      // 2. Stage 2 rising lab bubbles / bio-spores
      if (this.stageIdx === 2) {
        for (const b of this.bubbles) {
          const fill = b.hue === 'emerald'
            ? 'rgba(52, 211, 153, 0.42)'
            : (b.hue === 'cyan' ? 'rgba(56, 189, 248, 0.42)' : 'rgba(192, 132, 252, 0.42)');
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      // 3. Electric plasma arcs (Stages 2 & 3)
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
        const segs = 7;
        for (let i = 1; i < segs; i++) {
          const t = i / segs;
          ctx.lineTo(
            b.x1 + (b.x2 - b.x1) * t + (Math.random() - 0.5) * 40,
            b.y1 + (b.y2 - b.y1) * t + (Math.random() - 0.5) * 34
          );
        }
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2 * a + 0.8;
        ctx.stroke();
        ctx.restore();
      }

      // 4. Energy tether lines from solved clues to top-center hub
      for (const n of this.solvedNodes) {
        ctx.save();
        const mx = (n.x + this.hubAnchor.x) * 0.5;
        const my = Math.min(n.y, this.hubAnchor.y) - 38;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
        ctx.lineWidth = 2.8;
        ctx.setLineDash([12, 10]);
        ctx.lineDashOffset = -this.time * 56;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(n.x, n.y);
        ctx.quadraticCurveTo(mx, my, this.hubAnchor.x, this.hubAnchor.y);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.52)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 18]);
        ctx.lineDashOffset = -this.time * 82;
        ctx.stroke();
        ctx.restore();
      }

      // 5. Floating chalk dust / sunset motes
      for (const m of this.motes) {
        const flicker = 0.42 + 0.58 * Math.sin(this.time * 2.4 + m.phase);
        const col = this.stageIdx === 1
          ? (m.warm ? `rgba(253, 224, 71, ${0.48 * flicker})` : `rgba(255, 255, 255, ${0.4 * flicker})`)
          : (m.warm ? `rgba(110, 231, 183, ${0.44 * flicker})` : `rgba(125, 211, 252, ${0.5 * flicker})`);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Hot/cold radar reticle around pointer + lock-on ring on nearby target
      if (this.pointer.active && this.proximity > 0.1) {
        ctx.save();
        ctx.translate(this.pointer.x, this.pointer.y);
        ctx.rotate(this.time * (1.4 + this.proximity * 5.2));
        const r = 64 - this.proximity * 16;
        const col = this.proximity > 0.72 ? '#22d3ee' : (this.proximity > 0.4 ? '#fbbf24' : 'rgba(255, 255, 255, 0.45)');
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.4 + this.proximity * 2;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (this.nearbyTarget) {
        const { x, y } = this.nearbyTarget;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(this.time * 1.8);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.88)';
        ctx.lineWidth = 3;
        ctx.setLineDash([14, 8]);
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(0, 0, 56 + pulse * 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.rotate(-this.time * 3.0);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.76)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 40, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 7. Hint sonar wave
      if (this.hintWave >= 0) {
        const r = Math.min(2000, this.hintWave * 1900);
        const alpha = Math.max(0, 1 - this.hintWave / 1.25);
        ctx.save();
        ctx.strokeStyle = `rgba(56, 189, 248, ${alpha * 0.84})`;
        ctx.lineWidth = 8 * alpha + 2;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.arc(LOGICAL_W * 0.5, LOGICAL_H * 0.5, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 8. Flying Campus Access Energy Chip (💳 comet trail)
      for (const c of this.chips) {
        if (c.trail.length > 1) {
          for (let i = 1; i < c.trail.length; i++) {
            const frac = i / c.trail.length;
            ctx.strokeStyle = `rgba(56, 189, 248, ${frac * 0.88})`;
            ctx.lineWidth = frac * 14;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(c.trail[i - 1].x, c.trail[i - 1].y);
            ctx.lineTo(c.trail[i].x, c.trail[i].y);
            ctx.stroke();
          }
        }
        const head = c.trail[c.trail.length - 1];
        if (head) {
          ctx.save();
          ctx.translate(head.x, head.y);
          ctx.rotate(this.time * 8);
          ctx.shadowColor = '#fde047';
          ctx.shadowBlur = 22;
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.arc(0, 0, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.font = 'bold 17px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('💳', 0, 1);
          ctx.restore();
        }
      }

      // 9. Non-bloody barrier impact flash + crystal cracks + emerald heal
      if (this.wardFlash > 0.01) {
        const vg = ctx.createRadialGradient(LOGICAL_W * 0.5, LOGICAL_H * 0.5, 250, LOGICAL_W * 0.5, LOGICAL_H * 0.5, 920);
        vg.addColorStop(0, 'rgba(225, 29, 72, 0)');
        vg.addColorStop(1, `rgba(225, 29, 72, ${this.wardFlash * 0.42})`);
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
        ctx.strokeStyle = 'rgba(255, 224, 178, 0.78)';
        ctx.shadowColor = '#f43f5e';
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

      // 10. Shockwaves, paw prints, stardust & sparks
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
      for (const p of this.paws) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.glyph, 0, 0);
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

      this.renderShibaMiniFX();
    }

    renderShibaMiniFX() {
      const mCanvas = document.getElementById('shibaFxCanvas');
      if (!mCanvas || !mCanvas.getContext) return;
      const mctx = mCanvas.getContext('2d');
      const W = mCanvas.width;
      const H = mCanvas.height;
      mctx.clearRect(0, 0, W, H);
      if (this.stageIdx < 1 || this.stageIdx > 3) return;

      const t = this.time;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.0);

      mctx.save();
      mctx.globalCompositeOperation = 'screen';

      // 胸前 BIO-ID DNA 肉球識別證呼吸青金光
      const bx = W * 0.47;
      const by = H * 0.635;
      const bg = mctx.createRadialGradient(bx, by, 2, bx, by, 22 + pulse * 10);
      bg.addColorStop(0, `rgba(186, 230, 253, ${0.42 + pulse * 0.28})`);
      bg.addColorStop(0.5, `rgba(34, 211, 238, ${0.22 + pulse * 0.14})`);
      bg.addColorStop(1, 'rgba(2, 132, 199, 0)');
      mctx.fillStyle = bg;
      mctx.beginPath();
      mctx.arc(bx, by, 24 + pulse * 10, 0, Math.PI * 2);
      mctx.fill();

      // 護目鏡每 3.2 秒十字星芒掃掠
      const glintCycle = t % 3.2;
      if (glintCycle < 0.72) {
        const gp = Math.sin((glintCycle / 0.72) * Math.PI);
        const gx = W * (0.34 + (glintCycle / 0.72) * 0.28);
        const gy = H * 0.19;
        mctx.fillStyle = `rgba(255, 255, 255, ${gp * 0.9})`;
        mctx.beginPath();
        mctx.arc(gx, gy, 2.8 * gp + 0.8, 0, Math.PI * 2);
        mctx.fill();
        mctx.strokeStyle = `rgba(254, 240, 138, ${gp * 0.92})`;
        mctx.lineWidth = 1.6;
        mctx.beginPath();
        mctx.moveTo(gx - 10 * gp, gy);
        mctx.lineTo(gx + 10 * gp, gy);
        mctx.moveTo(gx, gy - 10 * gp);
        mctx.lineTo(gx, gy + 10 * gp);
        mctx.stroke();
      }

      // 周圍飄升 4 顆金青微光孢子
      for (let i = 0; i < 4; i++) {
        const px = W * (0.14 + i * 0.24) + Math.sin(t * (1.2 + i * 0.3) + i * 1.9) * 8;
        const travel = (t * 18 + i * 28) % 52;
        const py = H * (0.72 + (i % 2) * 0.12) - travel;
        const pa = Math.sin((travel / 52) * Math.PI);
        mctx.fillStyle = i % 2 === 0
          ? `rgba(253, 224, 71, ${pa * 0.85})`
          : `rgba(56, 189, 248, ${pa * 0.85})`;
        mctx.beginPath();
        mctx.arc(px, py, 2 + (i % 2), 0, Math.PI * 2);
        mctx.fill();
      }

      mctx.restore();
    }
  }

  class CampusEscapeAudio {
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
    suspendAll() {
      this.muted = true;
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    }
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
    playNear(prox = 0.6) {
      const now = Date.now();
      const gap = Math.max(320, 920 - prox * 560);
      if (now - this.lastNearMs < gap) return;
      this.lastNearMs = now;
      this.unlock();
      const base = 760 + prox * 520;
      this.tone(base, 0.14, 'sine', 0.025 + prox * 0.02, 0, base * 1.15);
    }
    playOpen() {
      this.unlock();
      this.tone(520, 0.1, 'triangle', 0.06, 0);
      this.tone(780, 0.2, 'sine', 0.055, 0.05);
    }
    playCorrect(combo = 1) {
      this.unlock();
      const boost = Math.min(1.3, 1 + Math.max(0, combo - 1) * 0.05);
      this.tone(523.25 * boost, 0.14, 'triangle', 0.09, 0);
      this.tone(659.25 * boost, 0.16, 'triangle', 0.085, 0.07);
      this.tone(783.99 * boost, 0.22, 'sine', 0.09, 0.14);
      this.tone(1046.5 * boost, 0.34, 'sine', 0.08, 0.21);
    }
    playChipSnap() {
      this.unlock();
      this.tone(880, 0.08, 'square', 0.03, 0);
      this.tone(1320, 0.16, 'sine', 0.06, 0.06);
    }
    playWrong() {
      this.unlock();
      this.tone(190, 0.24, 'sawtooth', 0.07, 0, 95);
      this.tone(135, 0.3, 'triangle', 0.08, 0.04, 62);
    }
    playShibaBark() {
      this.unlock();
      this.tone(420, 0.1, 'triangle', 0.08, 0, 740);
      this.tone(490, 0.12, 'triangle', 0.075, 0.13, 860);
    }
    playCardSwipe() {
      this.unlock();
      this.tone(1240, 0.09, 'sine', 0.07, 0);
      this.tone(1560, 0.12, 'triangle', 0.075, 0.1);
      this.tone(1046.5, 0.28, 'sine', 0.08, 0.22);
    }
    playShutterRoll() {
      this.unlock();
      for (let i = 0; i < 6; i++) {
        this.tone(92 + (i % 2) * 18, 0.08, 'sawtooth', 0.04, i * 0.085, 68);
      }
      this.tone(66, 0.22, 'triangle', 0.08, 0.52, 48);
    }
  }

  global.CampusEscapeFX = CampusEscapeFX;
  global.CampusEscapeAudio = CampusEscapeAudio;
})(window);

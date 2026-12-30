/**
 * 微觀特攻隊：細胞世界大暴走 — 60fps 生物物理光影引擎 & Web Audio 純合成音效 (renderer.js · micro1)
 *  - 全關共通：血管／細胞質流動微粒（雙凹紅血球微粒、葉綠素螢光、ATP 光點沿曲線流體漂移）
 *  - Stage 0（細胞城市交通大亂）：血管高架流光軌＋能源塔粒線體雙向發電閃電弧
 *  - Stage 1（細胞防衛系統失控）：防衛穹頂雙層蜂巢雷達掃描環＋紫紅病毒孢子漂浮＋免疫電弧
 *  - Stage 2（生命核心的最後危機）：中央生命核心黃金 DNA 雙螺旋粒子＋雙側大型粒線體發電閃電弧匯聚＋底部透視能量法陣
 *  - 強互動回饋：
 *    • 動態生物掃描準星冷熱距離感應環
 *    • 答對發射拖尾「ATP 生物能量晶片」飛入頂部「細胞膜通道鎖芯」
 *    • 點擊駐場夥伴「葉可」噴發晶瑩 O₂ 氧氣泡泡
 *    • 答錯觸發「病毒觸手拍擊前景」＋六角蜂巢防護罩裂痕（重答對後翠綠修復消散）
 */
(function (global) {
  'use strict';

  const LOGICAL_W = 1672;
  const LOGICAL_H = 941;

  class MicroverseFX {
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
      this.sealHub = { x: LOGICAL_W * 0.5, y: 38 };

      this.rings = [];
      this.sparks = [];
      this.stardust = [];
      this.chips = [];
      this.bolts = [];
      this.o2Bubbles = [];
      this.tentacles = [];
      this.shieldCracks = [];
      this.shieldFlash = 0;
      this.shieldHeal = 0;
      this.hintWave = -1;
      this.lastDustTime = 0;
      this.boltTimer = 0.35;

      this.reducedMotion = Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );

      // 血管 / 細胞質流動微粒 (44 顆)
      this.streamMotes = Array.from({ length: 44 }, (_, i) => ({
        x: Math.random() * LOGICAL_W,
        y: Math.random() * LOGICAL_H,
        vx: 36 + Math.random() * 58,
        vy: -8 + Math.random() * 16,
        r: 2.8 + Math.random() * 4.8,
        phase: Math.random() * Math.PI * 2,
        kind: i % 5 === 0 ? 'rbc' : (i % 3 === 0 ? 'chlorophyll' : 'atp')
      }));

      // 病毒孢子微粒（主要於 Stage 1 防衛基地顯現）
      this.spores = Array.from({ length: 14 }, () => ({
        x: Math.random() * LOGICAL_W * 0.48,
        y: Math.random() * LOGICAL_H,
        r: 5 + Math.random() * 7,
        vx: 8 + Math.random() * 16,
        vy: -10 + Math.random() * 20,
        phase: Math.random() * Math.PI * 2
      }));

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
      this.chips = [];
      this.bolts = [];
      this.tentacles = [];
      this.shieldCracks = [];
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
          const hot = this.nearbyTarget || this.proximity > 0.6;
          this.stardust.push({
            x: this.pointer.x + (Math.random() - 0.5) * 44,
            y: this.pointer.y + (Math.random() - 0.5) * 44,
            vx: (Math.random() - 0.5) * 30,
            vy: -16 - Math.random() * 26,
            r: (this.combo >= 2 ? 2.4 : 1.7) + Math.random() * 2.8,
            life: 0.48 + Math.random() * 0.3,
            maxLife: 0.78,
            color: hot ? '#34d399' : '#38bdf8'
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
      this.spawnSparks(LOGICAL_W * 0.06, LOGICAL_H * 0.84, '#2dd4bf', 20);
    }

    // 點擊駐場夥伴「葉可」噴發晶瑩氧氣泡泡
    triggerOxygenBubbles(xPct = 6.2, yPct = 82) {
      const ox = (xPct / 100) * LOGICAL_W;
      const oy = (yPct / 100) * LOGICAL_H;
      const count = 16;
      for (let i = 0; i < count; i++) {
        this.o2Bubbles.push({
          x: ox + (Math.random() - 0.5) * 58,
          y: oy - 18 + (Math.random() - 0.5) * 28,
          vx: -18 + Math.random() * 88,
          vy: -95 - Math.random() * 145,
          r: 8 + Math.random() * 15,
          phase: Math.random() * Math.PI * 2,
          life: 1.35 + Math.random() * 0.85,
          maxLife: 2.2,
          label: i % 3 === 0
        });
      }
      this.rings.push({ x: ox, y: oy - 10, r: 16, maxR: 120, color: '#34d399', life: 0.5, maxLife: 0.5 });
      this.spawnSparks(ox, oy - 12, '#a7f3d0', 14);
    }

    // 答對：發射 ATP 能量晶片飛入頂部細胞膜通道鎖芯
    triggerChipFlight(xPct, yPct, combo = 1, onArrive) {
      const sx = (xPct / 100) * LOGICAL_W;
      const sy = (yPct / 100) * LOGICAL_H;
      const mult = combo >= 2 ? 1.45 : 1;
      this.rings.push({ x: sx, y: sy, r: 16, maxR: 220 * mult, color: '#38bdf8', life: 0.65, maxLife: 0.65 });
      this.rings.push({ x: sx, y: sy, r: 8, maxR: 140 * mult, color: '#34d399', life: 0.48, maxLife: 0.48 });
      this.spawnSparks(sx, sy, '#fde047', Math.round(22 * mult));
      this.spawnSparks(sx, sy, '#38bdf8', Math.round(18 * mult));
      this.chips.push({
        sx, sy,
        tx: this.sealHub.x, ty: this.sealHub.y,
        t: 0, dur: 0.66,
        trail: [],
        onArrive: typeof onArrive === 'function' ? onArrive : null
      });
    }

    // 答錯：病毒觸手拍擊前景 ＋ 六角蜂巢防護罩裂痕
    triggerVirusTentacleSlam() {
      this.shieldFlash = 1.0;
      const impactX = LOGICAL_W * (0.28 + Math.random() * 0.44);
      const impactY = LOGICAL_H * (0.24 + Math.random() * 0.42);

      // 3 條病毒觸手從邊緣急速甩向撞擊點
      const origins = [
        { ox: -40, oy: LOGICAL_H * (0.18 + Math.random() * 0.64) },
        { ox: LOGICAL_W + 40, oy: LOGICAL_H * (0.18 + Math.random() * 0.64) },
        { ox: LOGICAL_W * (0.25 + Math.random() * 0.5), oy: -40 }
      ];
      origins.forEach((o, idx) => {
        this.tentacles.push({
          ox: o.ox,
          oy: o.oy,
          tx: impactX + (idx - 1) * 90,
          ty: impactY + (idx % 2 === 0 ? -36 : 36),
          life: 0.95,
          maxLife: 0.95,
          phase: Math.random() * Math.PI * 2
        });
      });

      // 六角蜂巢防護罩玻璃裂痕
      const rays = Array.from({ length: 7 }, (_, i) => ({
        ang: (i / 7) * Math.PI * 2 + (Math.random() - 0.5) * 0.32,
        len: 95 + Math.random() * 145,
        bend: (Math.random() - 0.5) * 32
      }));
      this.shieldCracks.push({ x: impactX, y: impactY, rays });
      if (this.shieldCracks.length > 2) this.shieldCracks.shift();

      this.spawnSparks(impactX, impactY, '#e879f9', 24);
      this.spawnSparks(impactX, impactY, '#fb7185', 16);
      this.rings.push({ x: impactX, y: impactY, r: 22, maxR: 250, color: '#c026d3', life: 0.52, maxLife: 0.52 });
    }

    // 重新答對：翠綠／冰青修復防護罩裂痕
    healShieldCracks() {
      if (this.shieldCracks.length > 0) {
        this.shieldHeal = 1.0;
        for (const c of this.shieldCracks) {
          this.spawnSparks(c.x, c.y, '#34d399', 18);
          this.rings.push({ x: c.x, y: c.y, r: 20, maxR: 210, color: '#34d399', life: 0.5, maxLife: 0.5 });
        }
        this.shieldCracks = [];
      }
    }

    spawnArc(x1, y1, x2, y2, color, life = 0.25) {
      this.bolts.push({ x1, y1, x2, y2, color, life, maxLife: life });
    }

    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 85 + Math.random() * 255;
        this.sparks.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 65,
          r: 2.2 + Math.random() * 3.8,
          life: 0.4 + Math.random() * 0.5,
          maxLife: 0.9,
          color
        });
      }
    }

    update(dt) {
      const sp = this.reducedMotion ? 0.25 : 1;
      this.time += dt * sp;
      this.shieldFlash = Math.max(0, this.shieldFlash - dt * 1.85);
      this.shieldHeal = Math.max(0, this.shieldHeal - dt * 1.55);

      if (this.hintWave >= 0) {
        this.hintWave += dt * 1.08;
        if (this.hintWave > 1.25) this.hintWave = -1;
      }

      // 血管／細胞質流動微粒
      for (const m of this.streamMotes) {
        const waveY = Math.sin(this.time * 1.7 + m.phase) * 26;
        m.x += m.vx * dt * sp;
        m.y += (m.vy + waveY * 0.45) * dt * sp;
        if (m.x > LOGICAL_W + 24) {
          m.x = -24;
          m.y = Math.random() * LOGICAL_H;
        }
        if (m.y < -20) m.y = LOGICAL_H + 18;
        if (m.y > LOGICAL_H + 20) m.y = -18;
      }

      // Stage 1 病毒孢子微漂
      if (this.stageIdx === 1) {
        for (const s of this.spores) {
          s.x += (s.vx + Math.sin(this.time * 1.3 + s.phase) * 14) * dt * sp;
          s.y += (s.vy + Math.cos(this.time * 1.1 + s.phase) * 14) * dt * sp;
          if (s.x > LOGICAL_W * 0.46) s.x = -16;
          if (s.y < -18) s.y = LOGICAL_H + 14;
          if (s.y > LOGICAL_H + 18) s.y = -14;
        }
      }

      // 各關卡粒線體發電閃電弧與免疫電弧
      if (!this.reducedMotion) {
        this.boltTimer -= dt;
        if (this.boltTimer <= 0) {
          if (this.stageIdx === 0) {
            // 能源塔粒線體雙向發電閃電弧
            this.boltTimer = 0.52 + Math.random() * 0.72;
            const left = Math.random() < 0.5;
            this.spawnArc(
              LOGICAL_W * 0.54, LOGICAL_H * 0.28,
              LOGICAL_W * (left ? 0.37 : 0.75), LOGICAL_H * (left ? 0.44 : 0.36),
              left ? '#fde047' : '#38bdf8', 0.26
            );
          } else if (this.stageIdx === 1) {
            // 防衛穹頂免疫電弧
            this.boltTimer = 0.6 + Math.random() * 0.8;
            this.spawnArc(
              LOGICAL_W * 0.58, LOGICAL_H * 0.52,
              LOGICAL_W * (0.45 + Math.random() * 0.26), LOGICAL_H * (0.3 + Math.random() * 0.34),
              '#67e8f9', 0.24
            );
          } else {
            // 生命核心：左右雙粒線體劇烈閃電弧匯聚至中央生命核心
            this.boltTimer = 0.32 + Math.random() * 0.48;
            const left = Math.random() < 0.5;
            this.spawnArc(
              LOGICAL_W * (left ? 0.14 : 0.83), LOGICAL_H * (left ? 0.2 : 0.43),
              LOGICAL_W * 0.495, LOGICAL_H * 0.49,
              left ? '#fbbf24' : '#38bdf8', 0.28
            );
          }
        }
      }

      for (let i = this.bolts.length - 1; i >= 0; i--) {
        this.bolts[i].life -= dt;
        if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
      }

      // 氧氣泡泡浮力上升
      for (let i = this.o2Bubbles.length - 1; i >= 0; i--) {
        const b = this.o2Bubbles[i];
        b.x += (b.vx + Math.sin(this.time * 4.5 + b.phase) * 32) * dt;
        b.y += b.vy * dt;
        b.vx *= 0.985;
        b.life -= dt;
        if (b.life <= 0) {
          this.o2Bubbles.splice(i, 1);
        }
      }

      // 病毒觸手收縮消退
      for (let i = this.tentacles.length - 1; i >= 0; i--) {
        this.tentacles[i].life -= dt;
        if (this.tentacles[i].life <= 0) this.tentacles.splice(i, 1);
      }

      for (let i = this.stardust.length - 1; i >= 0; i--) {
        const d = this.stardust[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.life -= dt;
        if (d.life <= 0) this.stardust.splice(i, 1);
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        const p = 1 - Math.max(0, r.life / r.maxLife);
        r.r = 16 + (r.maxR - 16) * (1 - Math.pow(1 - p, 2));
        if (r.life <= 0) this.rings.splice(i, 1);
      }

      // 飛行 ATP 能量晶片
      for (let i = this.chips.length - 1; i >= 0; i--) {
        const c = this.chips[i];
        c.t += dt / c.dur;
        const t = Math.min(1, c.t);
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const cx = (c.sx + c.tx) * 0.5;
        const cy = Math.min(c.sy, c.ty) - 130;
        const u = 1 - ease;
        const px = u * u * c.sx + 2 * u * ease * cx + ease * ease * c.tx;
        const py = u * u * c.sy + 2 * u * ease * cy + ease * ease * c.ty;
        c.trail.push({ x: px, y: py });
        if (c.trail.length > 14) c.trail.shift();
        if (c.t >= 1) {
          this.rings.push({ x: c.tx, y: c.ty, r: 10, maxR: 96, color: '#34d399', life: 0.42, maxLife: 0.42 });
          this.spawnSparks(c.tx, c.ty, '#38bdf8', 16);
          this.spawnSparks(c.tx, c.ty, '#fef08a', 14);
          if (c.onArrive) c.onArrive();
          this.chips.splice(i, 1);
        }
      }

      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sk = this.sparks[i];
        sk.x += sk.vx * dt;
        sk.y += sk.vy * dt;
        sk.vy += 220 * dt;
        sk.life -= dt;
        if (sk.life <= 0) this.sparks.splice(i, 1);
      }
    }

    drawGlow(ctx, x, y, r, rgbaTemplate, alpha) {
      const g = ctx.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, rgbaTemplate.replace('ALPHA', String(alpha)));
      g.addColorStop(0.55, rgbaTemplate.replace('ALPHA', String(alpha * 0.32)));
      g.addColorStop(1, rgbaTemplate.replace('ALPHA', '0'));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    drawHexagon(ctx, x, y, r) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i - Math.PI / 6;
        const px = x + Math.cos(ang) * r;
        const py = y + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }

    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      const pulse = Math.sin(this.time * 2.4);
      const fastPulse = Math.sin(this.time * 5.8) * 0.5 + Math.sin(this.time * 3.1) * 0.5;

      // 1. 各關專屬物理光影
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      if (this.stageIdx === 0) {
        // 血管運輸通道流動光束＋能源塔粒線體脈衝
        this.drawGlow(ctx, LOGICAL_W * 0.54, LOGICAL_H * 0.28, 290 + fastPulse * 26, 'rgba(255, 190, 60, ALPHA)', 0.24 + fastPulse * 0.05);
        this.drawGlow(ctx, LOGICAL_W * 0.21, LOGICAL_H * 0.45, 220 + pulse * 18, 'rgba(56, 189, 248, ALPHA)', 0.16);
        // 高架流光軌道
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.22)';
        ctx.lineWidth = 4;
        ctx.setLineDash([42, 68]);
        ctx.lineDashOffset = -this.time * 165;
        ctx.beginPath();
        ctx.moveTo(0, LOGICAL_H * 0.72);
        ctx.bezierCurveTo(LOGICAL_W * 0.3, LOGICAL_H * 0.5, LOGICAL_W * 0.65, LOGICAL_H * 0.45, LOGICAL_W, LOGICAL_H * 0.38);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.26)';
        ctx.lineDashOffset = -this.time * 210;
        ctx.beginPath();
        ctx.moveTo(0, LOGICAL_H * 0.84);
        ctx.bezierCurveTo(LOGICAL_W * 0.38, LOGICAL_H * 0.66, LOGICAL_W * 0.72, LOGICAL_H * 0.72, LOGICAL_W, LOGICAL_H * 0.62);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (this.stageIdx === 1) {
        // 防衛穹頂六角細胞膜掃描環
        this.drawGlow(ctx, LOGICAL_W * 0.58, LOGICAL_H * 0.52, 360 + pulse * 26, 'rgba(56, 189, 248, ALPHA)', 0.24 + pulse * 0.04);
        ctx.save();
        ctx.translate(LOGICAL_W * 0.68, LOGICAL_H * 0.52);
        ctx.rotate(this.time * 0.35);
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.36)';
        ctx.lineWidth = 3;
        ctx.setLineDash([22, 16]);
        ctx.beginPath();
        ctx.arc(0, 0, 215 + pulse * 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.rotate(-this.time * 0.7);
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.42)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([]);
        this.drawHexagon(ctx, 0, 0, 152);
        ctx.stroke();
        ctx.restore();
      } else {
        // 生命核心＋雙側大型粒線體發光＋底部透視能量陣
        this.drawGlow(ctx, LOGICAL_W * 0.495, LOGICAL_H * 0.49, 360 + pulse * 30, 'rgba(251, 191, 36, ALPHA)', 0.28 + pulse * 0.05);
        this.drawGlow(ctx, LOGICAL_W * 0.14, LOGICAL_H * 0.2, 210 + fastPulse * 20, 'rgba(251, 146, 60, ALPHA)', 0.28);
        this.drawGlow(ctx, LOGICAL_W * 0.83, LOGICAL_H * 0.43, 220 - fastPulse * 20, 'rgba(251, 146, 60, ALPHA)', 0.28);

        // 底部旋轉透視能量陣
        ctx.save();
        ctx.translate(LOGICAL_W * 0.495, LOGICAL_H * 0.8);
        ctx.scale(1, 0.28);
        ctx.rotate(this.time * 0.45);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
        ctx.lineWidth = 6;
        ctx.setLineDash([28, 16]);
        ctx.beginPath();
        ctx.arc(0, 0, 290, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.44)';
        ctx.lineWidth = 4;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(0, 0, 215, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // 2. 血管／細胞質流動微粒
      for (const m of this.streamMotes) {
        const flicker = 0.42 + 0.58 * Math.sin(this.time * 2.2 + m.phase);
        if (m.kind === 'rbc') {
          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.rotate(Math.sin(this.time * 0.9 + m.phase) * 0.5);
          ctx.fillStyle = this.stageIdx === 0
            ? `rgba(248, 113, 113, ${0.38 * flicker})`
            : `rgba(56, 189, 248, ${0.34 * flicker})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, m.r * 1.45, m.r * 0.82, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = this.stageIdx === 0
            ? `rgba(254, 202, 202, ${0.42 * flicker})`
            : `rgba(186, 230, 253, ${0.38 * flicker})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
        } else if (m.kind === 'chlorophyll') {
          ctx.fillStyle = `rgba(52, 211, 153, ${0.48 * flicker})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(254, 240, 138, ${0.46 * flicker})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Stage 1 病毒孢子微粒
      if (this.stageIdx === 1) {
        for (const s of this.spores) {
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(this.time * 0.6 + s.phase);
          ctx.fillStyle = 'rgba(192, 38, 211, 0.28)';
          ctx.strokeStyle = 'rgba(244, 114, 182, 0.45)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, s.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          for (let k = 0; k < 6; k++) {
            const ang = (k / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * s.r, Math.sin(ang) * s.r);
            ctx.lineTo(Math.cos(ang) * (s.r + 4), Math.sin(ang) * (s.r + 4));
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // 4. 粒線體發電閃電弧 / 免疫電弧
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
        const segs = 8;
        for (let i = 1; i < segs; i++) {
          const t = i / segs;
          ctx.lineTo(
            b.x1 + (b.x2 - b.x1) * t + (Math.random() - 0.5) * 44,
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

      // 5. 已修復節點連往細胞膜鎖芯的能量導流絲線
      for (const n of this.solvedNodes) {
        ctx.save();
        const mx = (n.x + this.sealHub.x) * 0.5;
        const my = Math.min(n.y, this.sealHub.y) - 42;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 3;
        ctx.setLineDash([14, 10]);
        ctx.lineDashOffset = -this.time * 62;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(n.x, n.y);
        ctx.quadraticCurveTo(mx, my, this.sealHub.x, this.sealHub.y);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.6)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 18]);
        ctx.lineDashOffset = -this.time * 88;
        ctx.stroke();
        ctx.restore();
      }

      // 6. 冷熱距離感應準星環
      if (this.pointer.active && this.proximity > 0.14) {
        ctx.save();
        ctx.translate(this.pointer.x, this.pointer.y);
        ctx.rotate(this.time * (1.6 + this.proximity * 5.2));
        const r = 68 - this.proximity * 14;
        const col = this.proximity > 0.72 ? '#34d399' : (this.proximity > 0.42 ? '#fde047' : 'rgba(125, 211, 252, 0.62)');
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.6 + this.proximity * 2;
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
        ctx.rotate(this.time * 1.7);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.92)';
        ctx.lineWidth = 3.2;
        ctx.setLineDash([12, 8]);
        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(0, 0, 56 + pulse * 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.rotate(-this.time * 2.9);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 40, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 7. 線索聲納探測波（從葉可發出）
      if (this.hintWave >= 0) {
        const r = Math.min(2100, this.hintWave * 2000);
        const alpha = Math.max(0, 1 - this.hintWave / 1.25);
        ctx.save();
        ctx.strokeStyle = `rgba(45, 212, 191, ${alpha * 0.85})`;
        ctx.lineWidth = 8 * alpha + 2;
        ctx.shadowColor = '#2dd4bf';
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.arc(LOGICAL_W * 0.06, LOGICAL_H * 0.84, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 8. 飛行 ATP 生物能量晶片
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
          ctx.rotate(this.time * 9);
          ctx.shadowColor = '#34d399';
          ctx.shadowBlur = 24;
          ctx.fillStyle = '#ecfeff';
          ctx.beginPath();
          ctx.arc(0, 0, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0ea5e9';
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.fillStyle = '#0369a1';
          ctx.font = 'bold 16px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('⚡', 0, 1);
          ctx.restore();
        }
      }

      // 9. 葉可噴發之晶瑩氧氣泡泡 (O₂)
      for (const b of this.o2Bubbles) {
        const a = Math.max(0, Math.min(1, b.life / (b.maxLife * 0.35)));
        ctx.save();
        ctx.globalAlpha = a;
        const g = ctx.createRadialGradient(b.x - b.r * 0.32, b.y - b.r * 0.32, 1, b.x, b.y, b.r);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
        g.addColorStop(0.55, 'rgba(110, 231, 183, 0.48)');
        g.addColorStop(1, 'rgba(16, 185, 129, 0.16)');
        ctx.fillStyle = g;
        ctx.strokeStyle = 'rgba(167, 243, 208, 0.85)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // 高光點
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(b.x - b.r * 0.32, b.y - b.r * 0.32, Math.max(2, b.r * 0.22), 0, Math.PI * 2);
        ctx.fill();
        if (b.label && b.r >= 13) {
          ctx.fillStyle = '#064e3b';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('O₂', b.x, b.y + 1);
        }
        ctx.restore();
      }

      // 10. 答錯：病毒觸手拍擊前景 ＋ 防護罩裂痕
      if (this.shieldFlash > 0.01) {
        const vg = ctx.createRadialGradient(LOGICAL_W * 0.5, LOGICAL_H * 0.5, 250, LOGICAL_W * 0.5, LOGICAL_H * 0.5, 920);
        vg.addColorStop(0, 'rgba(192, 38, 211, 0)');
        vg.addColorStop(1, `rgba(192, 38, 211, ${this.shieldFlash * 0.46})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }
      if (this.shieldHeal > 0.01) {
        const hg = ctx.createRadialGradient(LOGICAL_W * 0.5, LOGICAL_H * 0.5, 200, LOGICAL_W * 0.5, LOGICAL_H * 0.5, 920);
        hg.addColorStop(0, 'rgba(16, 185, 129, 0)');
        hg.addColorStop(1, `rgba(16, 185, 129, ${this.shieldHeal * 0.38})`);
        ctx.fillStyle = hg;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      for (const ten of this.tentacles) {
        const p = 1 - Math.max(0, ten.life / ten.maxLife);
        // 快速伸出 (0 -> 0.18)，短暫拍擊停留，再收回 (0.45 -> 1)
        const reach = p < 0.18 ? p / 0.18 : (p < 0.42 ? 1 : Math.max(0, 1 - (p - 0.42) / 0.58));
        const curX = ten.ox + (ten.tx - ten.ox) * reach;
        const curY = ten.oy + (ten.ty - ten.oy) * reach;
        const wave = Math.sin(this.time * 24 + ten.phase) * 44 * reach;
        const ctrlX = (ten.ox + curX) * 0.5 + wave;
        const ctrlY = (ten.oy + curY) * 0.5 - wave * 0.6;

        ctx.save();
        ctx.globalAlpha = Math.min(1, reach * 1.15);
        ctx.strokeStyle = 'rgba(134, 25, 143, 0.85)';
        ctx.shadowColor = '#e879f9';
        ctx.shadowBlur = 18;
        ctx.lineCap = 'round';
        ctx.lineWidth = 34 * (0.45 + reach * 0.55);
        ctx.beginPath();
        ctx.moveTo(ten.ox, ten.oy);
        ctx.quadraticCurveTo(ctrlX, ctrlY, curX, curY);
        ctx.stroke();

        // 內層發光刺突脈紋
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.82)';
        ctx.lineWidth = 9;
        ctx.setLineDash([12, 16]);
        ctx.beginPath();
        ctx.moveTo(ten.ox, ten.oy);
        ctx.quadraticCurveTo(ctrlX, ctrlY, curX, curY);
        ctx.stroke();
        ctx.setLineDash([]);

        // 末端病毒吸盤／刺球
        ctx.fillStyle = '#a21caf';
        ctx.strokeStyle = '#f5d0fe';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(curX, curY, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 防護罩六角裂痕
      for (const cr of this.shieldCracks) {
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 208, 254, 0.8)';
        ctx.shadowColor = '#e879f9';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 2.8;
        this.drawHexagon(ctx, cr.x, cr.y, 44);
        ctx.stroke();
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

      // 11. 衝擊波、星塵、火花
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
      this.renderYekoOverlay();
    }

    // 葉可立繪活體疊加光效（胸口葉綠素光核呼吸、護目鏡流光閃耀、葉耳微光粒子）
    renderYekoOverlay() {
      const yCanvas = document.getElementById('yekoFxCanvas');
      if (!yCanvas) return;
      const yctx = yCanvas.getContext('2d');
      const W = yCanvas.width;
      const H = yCanvas.height;
      yctx.clearRect(0, 0, W, H);
      if (this.reducedMotion) return;

      const t = this.time;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.1);

      yctx.save();
      yctx.globalCompositeOperation = 'screen';

      // 胸前葉綠素能量核心晶球呼吸脈衝
      const coreX = W * 0.54;
      const coreY = H * 0.775;
      const cg = yctx.createRadialGradient(coreX, coreY, 2, coreX, coreY, 22 + pulse * 10);
      cg.addColorStop(0, `rgba(236, 253, 245, ${0.55 + pulse * 0.3})`);
      cg.addColorStop(0.45, `rgba(52, 211, 153, ${0.28 + pulse * 0.2})`);
      cg.addColorStop(1, 'rgba(16, 185, 129, 0)');
      yctx.fillStyle = cg;
      yctx.beginPath();
      yctx.arc(coreX, coreY, 26 + pulse * 10, 0, Math.PI * 2);
      yctx.fill();

      // 背部能量核心微光
      const backX = W * 0.28;
      const backY = H * 0.74;
      const bg = yctx.createRadialGradient(backX, backY, 2, backX, backY, 20 + pulse * 8);
      bg.addColorStop(0, `rgba(167, 243, 208, ${0.42 + pulse * 0.25})`);
      bg.addColorStop(0.5, `rgba(56, 189, 248, ${0.2 + pulse * 0.16})`);
      bg.addColorStop(1, 'rgba(14, 165, 233, 0)');
      yctx.fillStyle = bg;
      yctx.beginPath();
      yctx.arc(backX, backY, 24 + pulse * 8, 0, Math.PI * 2);
      yctx.fill();

      // 定期護目鏡閃光星芒（每 3.6 秒閃一次）
      const glintCycle = (t % 3.6);
      if (glintCycle < 0.75) {
        const gp = Math.sin((glintCycle / 0.75) * Math.PI);
        const gx = W * 0.44 + (glintCycle / 0.75) * W * 0.2;
        const gy = H * 0.33 + Math.sin(glintCycle * 2) * 3;
        yctx.fillStyle = `rgba(255, 255, 255, ${gp * 0.85})`;
        yctx.beginPath();
        yctx.arc(gx, gy, 3.2 * gp + 1, 0, Math.PI * 2);
        yctx.fill();
        yctx.strokeStyle = `rgba(209, 250, 229, ${gp * 0.85})`;
        yctx.lineWidth = 1.6;
        yctx.beginPath();
        yctx.moveTo(gx - 9 * gp, gy);
        yctx.lineTo(gx + 9 * gp, gy);
        yctx.moveTo(gx, gy - 9 * gp);
        yctx.lineTo(gx, gy + 9 * gp);
        yctx.stroke();
      }

      // 葉耳周圍飄浮 3 顆極細葉綠素螢光微粒
      for (let i = 0; i < 3; i++) {
        const phase = t * (1.2 + i * 0.28) + i * 2.1;
        const px = W * (0.2 + i * 0.3) + Math.sin(phase) * 14;
        const py = H * (0.28 + (i % 2) * 0.14) - ((t * 18 + i * 28) % 34);
        const pa = Math.sin((((t * 18 + i * 28) % 34) / 34) * Math.PI);
        yctx.fillStyle = `rgba(190, 242, 100, ${pa * 0.82})`;
        yctx.beginPath();
        yctx.arc(px, py, 2.2 + (i % 2), 0, Math.PI * 2);
        yctx.fill();
      }

      yctx.restore();
    }
  }

  class MicroverseAudio {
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
    tone(freq, dur, type = 'sine', gainVal = 0.08, delay = 0, endFreq = null) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      }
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
      this.tone(987.77, 0.18, 'sine', 0.035, 0, 1174.66);
    }
    playOpen() {
      this.unlock();
      this.tone(587.33, 0.12, 'triangle', 0.07, 0);
      this.tone(880, 0.2, 'sine', 0.06, 0.05);
    }
    playCorrect(step = 1) {
      this.unlock();
      const boost = Math.min(1.28, 1 + Math.max(0, step - 1) * 0.045);
      this.tone(523.25 * boost, 0.14, 'triangle', 0.09, 0);
      this.tone(659.25 * boost, 0.16, 'triangle', 0.085, 0.06);
      this.tone(783.99 * boost, 0.2, 'sine', 0.09, 0.12);
      this.tone(1046.5 * boost, 0.3, 'sine', 0.08, 0.19);
    }
    playCombo(combo = 2) {
      this.unlock();
      const base = 587.33 * Math.min(1.35, 1 + (combo - 2) * 0.08);
      this.tone(base, 0.12, 'triangle', 0.09, 0);
      this.tone(base * 1.25, 0.14, 'triangle', 0.09, 0.06);
      this.tone(base * 1.5, 0.2, 'sine', 0.1, 0.12);
      this.tone(base * 2, 0.32, 'sine', 0.085, 0.18);
    }
    playChipLock() {
      this.unlock();
      this.tone(1046.5, 0.09, 'triangle', 0.08, 0);
      this.tone(1318.5, 0.16, 'sine', 0.075, 0.05);
    }
    playVirusSlam() {
      this.unlock();
      // 低頻觸手拍擊震波 + 玻璃防護罩裂紋
      this.tone(145, 0.26, 'sawtooth', 0.12, 0, 52);
      this.tone(310, 0.16, 'square', 0.06, 0.02, 110);
      this.tone(860, 0.09, 'triangle', 0.045, 0.04, 420);
    }
    playOxygenPop() {
      this.unlock();
      const freqs = [420, 560, 720, 910, 1120];
      freqs.forEach((f, i) => {
        this.tone(f, 0.08, 'sine', 0.055, i * 0.042, f * 1.38);
      });
    }
    playHint() {
      this.unlock();
      this.tone(660, 0.18, 'sine', 0.06, 0, 1046.5);
      this.tone(1320, 0.24, 'sine', 0.04, 0.09, 987.77);
    }
    playChannelUnlock() {
      this.unlock();
      this.tone(523.25, 0.14, 'triangle', 0.08, 0);
      this.tone(659.25, 0.14, 'triangle', 0.08, 0.08);
      this.tone(783.99, 0.16, 'triangle', 0.09, 0.16);
      this.tone(1046.5, 0.38, 'sine', 0.1, 0.24);
    }
    playGateOpen() {
      this.unlock();
      this.tone(160, 0.42, 'sawtooth', 0.045, 0, 420);
      this.tone(440, 0.35, 'sine', 0.06, 0.06, 880);
    }
    playClick() {
      this.unlock();
      this.tone(740, 0.06, 'sine', 0.05, 0);
    }
  }

  global.MicroverseFX = MicroverseFX;
  global.MicroverseAudio = MicroverseAudio;
})(window);

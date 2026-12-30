/**
 * 皇家古堡：生物密室逃脫 — 60fps 魔法光影特效引擎 & Web Audio 純合成音效 (renderer.js)
 * 1. 疊加於 1672×941 彩繪場景之上（pointer-events: none），不影響原有熱點座標與放大鏡運算
 * 2. 三關差異化動態光影：壁爐暖光、花窗月光、天球儀與水晶奧術脈動、浮動微塵金粉
 * 3. 皇家奧術絲線：已解開線索以青金能量弧線匯聚至頂部中央「封印鎖芯徽章」
 * 4. 探索鏡片星塵軌跡、靠近線索旋轉符文環、💡 探索提示青金探測波
 * 5. RoyalCastleAudio：零外部音檔阻塞，隨進度升調的皇家鐘琴/豎琴/貓頭鷹咕嗚/橡木門音效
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
      this.nearbyTarget = null; // { x, y } in logical coords
      this.solvedNodes = []; // [{ x, y }] in logical coords
      this.sealHub = { x: LOGICAL_W * 0.5, y: 24 };

      this.rings = [];
      this.sparks = [];
      this.stardust = [];
      this.sigils = []; // flying solved sigils
      this.hintWave = -1;
      this.lastDustTime = 0;

      this.reducedMotion = Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );

      this.motes = Array.from({ length: 38 }, () => ({
        x: Math.random() * LOGICAL_W,
        y: Math.random() * LOGICAL_H,
        r: 1.8 + Math.random() * 3.6,
        vy: -10 - Math.random() * 18,
        vx: (Math.random() - 0.5) * 14,
        phase: Math.random() * Math.PI * 2,
        warm: Math.random() < 0.58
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
      this.sigils = [];
      this.hintWave = -1;
      if (!this.running) this.render();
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
      if (active && !this.reducedMotion && this.time - this.lastDustTime > 0.045) {
        this.lastDustTime = this.time;
        for (let i = 0; i < 2; i++) {
          this.stardust.push({
            x: this.pointer.x + (Math.random() - 0.5) * 44,
            y: this.pointer.y + (Math.random() - 0.5) * 44,
            vx: (Math.random() - 0.5) * 26,
            vy: -12 - Math.random() * 24,
            r: 1.5 + Math.random() * 2.8,
            life: 0.45 + Math.random() * 0.35,
            maxLife: 0.8,
            color: this.nearbyTarget ? '#5ef7ec' : '#ffe39a'
          });
        }
        if (this.stardust.length > 48) this.stardust.splice(0, this.stardust.length - 48);
      }
    }

    setNearby(pctObj) {
      if (!pctObj) {
        this.nearbyTarget = null;
      } else {
        this.nearbyTarget = {
          x: (pctObj[0] / 100) * LOGICAL_W,
          y: (pctObj[1] / 100) * LOGICAL_H
        };
      }
    }

    triggerHintWave() {
      this.hintWave = 0;
      this.spawnSparks(LOGICAL_W * 0.1, LOGICAL_H * 0.92, '#4df4e1', 18);
    }

    triggerSolveBurst(xPct, yPct) {
      const sx = (xPct / 100) * LOGICAL_W;
      const sy = (yPct / 100) * LOGICAL_H;
      this.rings.push({ x: sx, y: sy, r: 16, maxR: 190, color: '#4ff1e8', life: 0.65, maxLife: 0.65 });
      this.rings.push({ x: sx, y: sy, r: 8, maxR: 120, color: '#ffe18f', life: 0.5, maxLife: 0.5 });
      this.spawnSparks(sx, sy, '#ffe18f', 20);
      this.spawnSparks(sx, sy, '#5ef7ec', 16);
      this.sigils.push({
        sx, sy,
        tx: this.sealHub.x, ty: this.sealHub.y,
        t: 0, dur: 0.72
      });
    }

    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 240;
        this.sparks.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          r: 2.2 + Math.random() * 3.4,
          life: 0.4 + Math.random() * 0.5,
          maxLife: 0.9,
          color
        });
      }
    }

    update(dt) {
      const sp = this.reducedMotion ? 0.25 : 1;
      this.time += dt * sp;

      if (this.hintWave >= 0) {
        this.hintWave += dt * 1.15;
        if (this.hintWave > 1.25) this.hintWave = -1;
      }

      for (const m of this.motes) {
        m.x += (m.vx + Math.sin(this.time * 0.9 + m.phase) * 10) * dt * sp;
        m.y += m.vy * dt * sp;
        if (m.y < -14) { m.y = LOGICAL_H + 12; m.x = Math.random() * LOGICAL_W; }
        if (m.x < -14) m.x = LOGICAL_W + 12;
        if (m.x > LOGICAL_W + 14) m.x = -12;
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

      for (let i = this.sigils.length - 1; i >= 0; i--) {
        const s = this.sigils[i];
        s.t += dt / s.dur;
        if (s.t >= 1) {
          this.rings.push({ x: s.tx, y: s.ty, r: 8, maxR: 72, color: '#ffe39a', life: 0.36, maxLife: 0.36 });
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

      const pulse = Math.sin(this.time * 2.1);
      const fastPulse = Math.sin(this.time * 5.2) * 0.5 + Math.sin(this.time * 3.1) * 0.5;

      // 1. Stage-specific atmospheric lighting (kept soft so artwork & teal clues pop)
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      if (this.stageIdx === 0) {
        // Living room: warm fireplace flicker on right + cool moonbeam from left window
        this.drawGlow(ctx, LOGICAL_W * 0.85, LOGICAL_H * 0.58, 360 + fastPulse * 26, 'rgba(255, 168, 72, ALPHA)', 0.16 + fastPulse * 0.03);
        this.drawGlow(ctx, LOGICAL_W * 0.62, LOGICAL_H * 0.25, 220 + pulse * 14, 'rgba(255, 206, 118, ALPHA)', 0.1);
        this.drawGlow(ctx, LOGICAL_W * 0.16, LOGICAL_H * 0.22, 310, 'rgba(130, 195, 255, ALPHA)', 0.11);
      } else if (this.stageIdx === 1) {
        // Grimoire study: armillary sphere & blue crystal arcane glow
        this.drawGlow(ctx, LOGICAL_W * 0.21, LOGICAL_H * 0.46, 230 + pulse * 18, 'rgba(92, 225, 255, ALPHA)', 0.14 + pulse * 0.03);
        this.drawGlow(ctx, LOGICAL_W * 0.72, LOGICAL_H * 0.56, 180 + fastPulse * 14, 'rgba(105, 200, 255, ALPHA)', 0.15);
        this.drawGlow(ctx, LOGICAL_W * 0.46, LOGICAL_H * 0.20, 320, 'rgba(160, 195, 255, ALPHA)', 0.09);
      } else {
        // Forbidden sanctum: central arcane orb + dual crystal pillars
        this.drawGlow(ctx, LOGICAL_W * 0.50, LOGICAL_H * 0.40, 310 + pulse * 24, 'rgba(84, 215, 255, ALPHA)', 0.18 + pulse * 0.03);
        this.drawGlow(ctx, LOGICAL_W * 0.36, LOGICAL_H * 0.50, 165 + fastPulse * 12, 'rgba(120, 175, 255, ALPHA)', 0.14);
        this.drawGlow(ctx, LOGICAL_W * 0.64, LOGICAL_H * 0.50, 165 - fastPulse * 12, 'rgba(120, 175, 255, ALPHA)', 0.14);
      }
      ctx.restore();

      // 2. Arcane energy threads from solved objects to the seal hub at top-center
      if (this.solvedNodes.length > 0) {
        for (const n of this.solvedNodes) {
          ctx.save();
          const mx = (n.x + this.sealHub.x) * 0.5;
          const my = Math.min(n.y, this.sealHub.y) - 36;
          ctx.strokeStyle = 'rgba(79, 241, 232, 0.36)';
          ctx.lineWidth = 2.6;
          ctx.setLineDash([12, 10]);
          ctx.lineDashOffset = -this.time * 48;
          ctx.shadowColor = '#32e7dc';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.quadraticCurveTo(mx, my, this.sealHub.x, this.sealHub.y);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(255, 224, 140, 0.45)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 18]);
          ctx.lineDashOffset = -this.time * 74;
          ctx.stroke();
          ctx.restore();
        }
      }

      // 3. Ambient floating dust & arcane motes
      for (const m of this.motes) {
        const flicker = 0.45 + 0.55 * Math.sin(this.time * 2.4 + m.phase);
        const col = this.stageIdx === 2
          ? (m.warm ? `rgba(255, 228, 152, ${0.38 * flicker})` : `rgba(110, 242, 255, ${0.46 * flicker})`)
          : (m.warm ? `rgba(255, 214, 128, ${0.38 * flicker})` : `rgba(145, 232, 255, ${0.34 * flicker})`);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Nearby rotating arcane rune ring under magnifying lens
      if (this.nearbyTarget) {
        const { x, y } = this.nearbyTarget;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(this.time * 1.15);
        ctx.strokeStyle = 'rgba(90, 248, 238, 0.72)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([10, 8]);
        ctx.shadowColor = '#32e7dc';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(0, 0, 56 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.rotate(-this.time * 2.1);
        ctx.strokeStyle = 'rgba(255, 226, 150, 0.58)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 42, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Hint radar sweep wave from Ollie (bottom-left)
      if (this.hintWave >= 0) {
        const r = Math.min(2000, this.hintWave * 1900);
        const alpha = Math.max(0, 1 - this.hintWave / 1.25);
        ctx.save();
        ctx.strokeStyle = `rgba(79, 241, 232, ${alpha * 0.75})`;
        ctx.lineWidth = 6 * alpha + 2;
        ctx.shadowColor = '#32e7dc';
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.arc(LOGICAL_W * 0.08, LOGICAL_H * 0.94, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Flying solved sigils
      for (const s of this.sigils) {
        const t = Math.min(1, s.t);
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const cx = (s.sx + s.tx) * 0.5;
        const cy = Math.min(s.sy, s.ty) - 120;
        const u = 1 - ease;
        const px = u * u * s.sx + 2 * u * ease * cx + ease * ease * s.tx;
        const py = u * u * s.sy + 2 * u * ease * cy + ease * ease * s.ty;
        ctx.save();
        ctx.shadowColor = '#32e7dc';
        ctx.shadowBlur = 22;
        ctx.fillStyle = '#e8fffc';
        ctx.beginPath();
        ctx.arc(px, py, 11 * (1 - t * 0.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd97d';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }

      // 7. Shockwave rings
      for (const rg of this.rings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, rg.life / rg.maxLife);
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 5 * (rg.life / rg.maxLife) + 1;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 8. Lens stardust & burst sparks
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
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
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
      if (now - this.lastNearMs < 950) return;
      this.lastNearMs = now;
      this.unlock();
      this.tone(1046.5, 0.22, 'sine', 0.028, 0, 1174.6);
    }
    playOpen() {
      this.unlock();
      this.tone(523.25, 0.14, 'triangle', 0.07, 0);
      this.tone(783.99, 0.26, 'sine', 0.06, 0.06);
    }
    playCorrect(step = 1) {
      this.unlock();
      const boost = Math.min(1.25, 1 + Math.max(0, step - 1) * 0.04);
      this.tone(523.25 * boost, 0.16, 'triangle', 0.09, 0);
      this.tone(659.25 * boost, 0.18, 'triangle', 0.085, 0.07);
      this.tone(783.99 * boost, 0.24, 'sine', 0.09, 0.14);
      this.tone(1046.5 * boost, 0.36, 'sine', 0.075, 0.22);
    }
    playWrong() {
      this.unlock();
      this.tone(246.94, 0.22, 'triangle', 0.09, 0, 196);
      this.tone(174.61, 0.34, 'sine', 0.08, 0.11, 146.83);
    }
    playHint() {
      this.unlock();
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
        this.tone(f, 0.28, 'sine', 0.055, i * 0.055);
      });
    }
    playOwl() {
      this.unlock();
      this.tone(540, 0.13, 'sine', 0.08, 0, 460);
      this.tone(480, 0.26, 'sine', 0.09, 0.16, 360);
    }
    playStamp() {
      this.unlock();
      this.tone(160, 0.18, 'triangle', 0.16, 0, 62);
      this.tone(659.25, 0.24, 'sine', 0.09, 0.06);
      this.tone(987.77, 0.42, 'sine', 0.08, 0.13);
    }
    playDoorOpen() {
      this.unlock();
      this.tone(110, 0.55, 'sawtooth', 0.045, 0, 72);
      this.tone(261.63, 0.35, 'triangle', 0.07, 0.08);
      this.tone(392.0, 0.42, 'triangle', 0.07, 0.16);
      this.tone(523.25, 0.65, 'sine', 0.09, 0.25);
    }
    playClick() {
      this.unlock();
      this.tone(680, 0.055, 'triangle', 0.06);
    }
  }

  global.RoyalCastleFX = RoyalCastleFX;
  global.RoyalCastleAudio = RoyalCastleAudio;
})(window);

/**
 * 基因節奏大師：雙股螺旋電音舞台 — 60fps HiDPI 3D 全息音軌與五段進化音核渲染引擎 (renderer.js)
 *  - 清透冰川琉璃全息美學（零黑鏡反光、抗教室日光燈眩光）
 *  - 4 大生物聲學舞台：晨光細胞共鳴艙 / 雙股螺旋光譜殿 / 神經突觸電音迴路 / 生命演化交響穹頂
 *  - 遠端 5 段連擊進化 3D 音核主宰 ＋ 雙側立體旋轉 DNA 頻譜柱
 *  - 循環節拍 3D 稜鏡晶鑽音符（內嵌差異關鍵字膠囊）＋ 水晶受擊座縮圈預判
 *  - 雙模打擊：PERFECT / GREAT 黃金縮圈擊破 ＋ BEAT SNAP 音速鎖定俯衝
 *  - 42ms Hit-stop 頓幀、粒子煙火、以及 4.5s Fever 黃金 ATP 連打音符流
 */
(function (global) {
  'use strict';

  const DEFAULT_W = 960;
  const DEFAULT_H = 330;
  const LABELS = ['A', 'B', 'C', 'D'];

  const LANE_PALETTE = [
    { main: '#0284c7', bright: '#38bdf8', light: '#e0f2fe', dark: '#0369a1', glow: 'rgba(2, 132, 199, 0.42)' },
    { main: '#7c3aed', bright: '#a78bfa', light: '#ede9fe', dark: '#5b21b6', glow: 'rgba(124, 58, 237, 0.42)' },
    { main: '#e11d48', bright: '#fb7185', light: '#ffe4e6', dark: '#be123c', glow: 'rgba(225, 29, 72, 0.42)' },
    { main: '#d97706', bright: '#fbbf24', light: '#fef3c7', dark: '#b45309', glow: 'rgba(217, 119, 6, 0.42)' }
  ];

  const CORE_TIERS = {
    1: { name: '脈衝原核音匣', icon: '🌱', primary: '#059669', secondary: '#38bdf8', glow: 'rgba(16, 185, 129, 0.30)' },
    2: { name: '雙股螺旋共鳴器', icon: '🧬', primary: '#0284c7', secondary: '#818cf8', glow: 'rgba(2, 132, 199, 0.34)' },
    3: { name: '琉璃突觸交響儀', icon: '🦋', primary: '#7c3aed', secondary: '#38bdf8', glow: 'rgba(124, 58, 237, 0.36)' },
    4: { name: '超頻染色體星環', icon: '⚡', primary: '#e11d48', secondary: '#f59e0b', glow: 'rgba(225, 29, 72, 0.38)' },
    5: { name: '聖光基因交響主宰', icon: '👑', primary: '#d97706', secondary: '#38bdf8', glow: 'rgba(245, 158, 11, 0.46)' }
  };

  const STAGE_BIOMES = [
    {
      id: 'cell',
      name: '晨光細胞共鳴艙',
      icon: '🧫',
      tint: 'rgba(224, 242, 254, 0.28)',
      beam: 'rgba(56, 189, 248, 0.22)',
      rail: '#0284c7'
    },
    {
      id: 'helix',
      name: '雙股螺旋光譜殿',
      icon: '🧬',
      tint: 'rgba(237, 233, 254, 0.30)',
      beam: 'rgba(124, 58, 237, 0.22)',
      rail: '#6366f1'
    },
    {
      id: 'synapse',
      name: '神經突觸電音迴路',
      icon: '⚡',
      tint: 'rgba(255, 228, 230, 0.24)',
      beam: 'rgba(225, 29, 72, 0.18)',
      rail: '#e11d48'
    },
    {
      id: 'symphony',
      name: '生命演化交響穹頂',
      icon: '👑',
      tint: 'rgba(254, 243, 199, 0.28)',
      beam: 'rgba(245, 158, 11, 0.24)',
      rail: '#d97706'
    }
  ];

  global.GENERHYTHM_BIOMES = STAGE_BIOMES;
  global.GENERHYTHM_TIERS = CORE_TIERS;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  class GeneRhythmRenderer {
    constructor(canvas, callbacks = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cb = callbacks;

      this.w = DEFAULT_W;
      this.h = DEFAULT_H;
      this.dpr = 1;

      this.bgImg = new Image();
      this.bgLoaded = false;
      this.bgImg.onload = () => { this.bgLoaded = true; };
      this.bgImg.src = 'art/concert.webp';
      this.dj = new Image();
      this.dj.src = 'art/dj.webp';
      this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;

      this.mode = 'idle'; // 'idle' | 'play' | 'fever'
      this.paused = false;
      this.biomeIdx = 0;
      this.tier = 1;
      this.combo = 0;
      this.hasShield = true;
      this.aimLane = -1;
      this.keywords = ['選項 A', '選項 B', '選項 C', '選項 D'];
      this.waveSpeed = 1 / 2.6; // full travel (~2.6s per measure wave)
      this.noteZ = 0.08;
      this.waveIndex = 0;
      this.beatPhase = 0;
      this.time = 0;
      this.hitStopMs = 0;
      this.focusSlowLeft = 0;

      // Snap dive state (when student taps an option early for BEAT SNAP)
      this.snap = null; // { lane, isCorrect, z, onImpact }
      this.lockedOptions = false;

      // Fever mode falling golden ATP notes
      this.feverNotes = [];
      this.feverSpawnTimer = 0;
      this.feverNoteSeq = 0;

      // Visual feedback
      this.laneFlash = [0, 0, 0, 0];
      this.receptorBounce = [0, 0, 0, 0];
      this.particles = [];
      this.rings = [];
      this.popups = [];
      this.shakeMag = 0;

      this.rafId = null;
      this.lastMs = 0;
      this.reducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

      this.bindResize();
      this.bindPointer();
      this.resize();
      this.startLoop();
    }

    bindResize() {
      if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
        this.ro = new ResizeObserver(() => {
          if (this._resizeRaf) cancelAnimationFrame(this._resizeRaf);
          this._resizeRaf = requestAnimationFrame(() => {
            this._resizeRaf = null;
            this.resize();
          });
        });
        this.ro.observe(this.canvas.parentElement);
      }
      window.addEventListener('resize', () => this.resize());
    }

    resize() {
      const parent = this.canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : this.canvas.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect.width || DEFAULT_W));
      const h = Math.max(200, Math.floor(rect.height || DEFAULT_H));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (w === this.w && h === this.h && dpr === this.dpr && this.canvas.width === Math.floor(w * dpr)) return;
      this.w = w;
      this.h = h;
      this.dpr = dpr;
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // 3D one-point perspective projection: lane 0..4, z 0 (horizon) .. 1.0 (receptor) .. 1.24 (exit)
    project(laneFloat, z) {
      const w = this.w;
      const h = this.h;
      const topY = h * 0.24;
      const hitY = h * 0.80;
      const p = Math.pow(clamp(z, 0, 1.3), 1.48);
      const y = topY + (hitY - topY) * p;
      const topW = Math.min(w * 0.36, 330);
      const botW = Math.min(w * 0.90, 960);
      const curW = topW + (botW - topW) * p;
      const leftX = (w - curW) / 2;
      const x = leftX + (laneFloat / 4) * curW;
      return { x, y, curW, p };
    }

    laneFromPoint(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const ratioY = clamp((y - this.h * 0.2) / (this.h * 0.72), 0.15, 1.05);
      const proj = this.project(0, ratioY);
      const rel = (x - proj.x) / proj.curW;
      if (rel < -0.05 || rel > 1.05) return -1;
      return clamp(Math.floor(rel * 4), 0, 3);
    }

    bindPointer() {
      this.canvas.addEventListener('pointermove', (e) => {
        if (this.mode !== 'play' && this.mode !== 'fever') return;
        const lane = this.laneFromPoint(e.clientX, e.clientY);
        if (lane !== this.aimLane) {
          this.aimLane = lane;
          this.cb.onHoverLane?.(lane);
        }
      });
      this.canvas.addEventListener('pointerleave', () => {
        if (this.aimLane !== -1) {
          this.aimLane = -1;
          this.cb.onHoverLane?.(-1);
        }
      });
      this.canvas.addEventListener('pointerdown', (e) => {
        this.cb.onFirstGesture?.();
        if (this.paused) return;
        const lane = this.laneFromPoint(e.clientX, e.clientY);
        if (lane < 0) return;
        if (this.mode === 'fever') {
          this.hitFeverLane(lane);
        } else if (this.mode === 'play' && !this.snap && !this.lockedOptions) {
          this.cb.onLaneTap?.(lane);
        }
      });
    }

    // ---- External state control ----
    setQuestionWave(keywords, biomeIdx = 0) {
      this.keywords = Array.isArray(keywords) && keywords.length === 4
        ? keywords
        : ['選項 A', '選項 B', '選項 C', '選項 D'];
      this.biomeIdx = clamp(biomeIdx, 0, STAGE_BIOMES.length - 1);
      this.noteZ = 0.04;
      this.snap = null;
      this.lockedOptions = false;
      this.mode = 'play';
    }

    setCoreState({ tier, combo, hasShield }) {
      if (typeof tier === 'number') this.tier = clamp(tier, 1, 5);
      if (typeof combo === 'number') this.combo = Math.max(0, combo);
      if (typeof hasShield === 'boolean') this.hasShield = hasShield;
    }

    setPaused(flag) {
      this.paused = Boolean(flag);
    }

    setMode(mode) {
      this.mode = mode;
      if (mode === 'fever') {
        this.feverNotes = [];
        this.feverSpawnTimer = 0.05;
        this.snap = null;
      }
    }

    activateFocusSlow(durationSec = 4.5) {
      this.focusSlowLeft = Math.max(this.focusSlowLeft, durationSec);
      this.spawnPopup(this.w / 2, this.h * 0.42, '⏳ 節拍凝神慢動作！', '#4338ca', 1.15);
    }

    isFocusSlow() {
      return this.focusSlowLeft > 0;
    }

    getNoteZ() {
      return this.noteZ;
    }

    setWaveSpeed(bpmFactor = 1.0) {
      this.waveSpeed = (1 / 2.65) * bpmFactor;
    }

    pulseLane(lane) {
      if (lane < 0 || lane > 3) return;
      this.laneFlash[lane] = 1.0;
      this.receptorBounce[lane] = 1.0;
    }

    // Immediate hit resolution (PERFECT / GREAT when note is near receptor)
    triggerImmediateHit(lane, rank, labelText, isCorrect) {
      this.pulseLane(lane);
      const pt = this.project(lane + 0.5, 1.0);
      const pal = LANE_PALETTE[lane];
      if (isCorrect) {
        this.hitStopMs = rank === 'PERFECT' ? 42 : 24;
        this.spawnBurst(pt.x, pt.y, rank === 'PERFECT' ? '#f59e0b' : pal.bright, rank === 'PERFECT' ? 28 : 18);
        this.spawnBurst(pt.x, pt.y, pal.bright, 14);
        this.rings.push({ x: pt.x, y: pt.y, r: 16, maxR: 118, alpha: 0.95, color: rank === 'PERFECT' ? '#f59e0b' : pal.main });
        this.spawnPopup(pt.x, pt.y - 36, labelText, rank === 'PERFECT' ? '#b45309' : pal.dark, rank === 'PERFECT' ? 1.24 : 1.08);
      } else {
        this.shakeMag = 10;
        this.spawnBurst(pt.x, pt.y, '#e11d48', 22);
        this.rings.push({ x: pt.x, y: pt.y, r: 14, maxR: 88, alpha: 0.9, color: '#e11d48' });
        this.spawnPopup(pt.x, pt.y - 34, labelText, '#be123c', 1.12);
      }
      this.lockedOptions = true;
    }

    // Early tap BEAT SNAP: lock lane and zoom note rapidly to receptor
    commitBeatSnap(lane, isCorrect, onImpact) {
      if (this.snap) return;
      this.pulseLane(lane);
      this.lockedOptions = true;
      this.snap = {
        lane,
        isCorrect,
        z: Math.max(0.18, this.noteZ),
        onImpact
      };
    }

    hitFeverLane(lane) {
      this.pulseLane(lane);
      let bestIdx = -1;
      let bestDist = 0.38;
      for (let i = 0; i < this.feverNotes.length; i++) {
        const n = this.feverNotes[i];
        if (n.lane !== lane || n.hit) continue;
        const d = Math.abs(n.z - 1.0);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      const pt = this.project(lane + 0.5, 1.0);
      if (bestIdx >= 0) {
        this.feverNotes[bestIdx].hit = true;
        this.hitStopMs = 18;
        this.spawnBurst(pt.x, pt.y, '#f59e0b', 20);
        this.spawnBurst(pt.x, pt.y, LANE_PALETTE[lane].bright, 10);
        this.rings.push({ x: pt.x, y: pt.y, r: 14, maxR: 92, alpha: 0.92, color: '#f59e0b' });
        this.spawnPopup(pt.x, pt.y - 32, '⚡ ATP +1!', '#b45309', 1.0);
        this.cb.onFeverHit?.({ lane, perfect: bestDist < 0.16 });
      }
    }

    spawnBurst(x, y, color, count) {
      const cap = this.reducedMotion ? Math.min(8, count) : count;
      for (let i = 0; i < cap; i++) {
        const ang = (Math.PI * 2 * i) / cap + (Math.random() - 0.5) * 0.45;
        const spd = 75 + Math.random() * 210;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 65,
          size: 3 + Math.random() * 5.2,
          life: 1.0,
          decay: 1.5 + Math.random() * 0.8,
          color,
          shape: i % 2 === 0 ? 'diamond' : 'circle'
        });
      }
    }

    spawnPopup(x, y, text, color, scale = 1.0) {
      this.popups.push({
        x: clamp(x, 86, this.w - 86),
        y: clamp(y, 44, this.h - 46),
        text,
        color,
        scale,
        life: 1.0
      });
    }

    startLoop() {
      this.lastMs = performance.now();
      const tick = (now) => {
        const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastMs) / 1000));
        this.lastMs = now;
        this.update(rawDt);
        this.render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    destroy() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      if (this.ro) this.ro.disconnect();
    }

    update(dt) {
      if (this.paused) return;

      if (this.hitStopMs > 0) {
        this.hitStopMs = Math.max(0, this.hitStopMs - dt * 1000);
        return;
      }

      const slowMul = this.focusSlowLeft > 0 ? 0.48 : 1.0;
      if (this.focusSlowLeft > 0) this.focusSlowLeft = Math.max(0, this.focusSlowLeft - dt);

      this.time += dt * (this.mode === 'fever' ? 1.35 : 1.0);
      this.beatPhase = (this.beatPhase + dt * (126 / 60) * slowMul) % 1;

      if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - dt * 36);

      for (let i = 0; i < 4; i++) {
        this.laneFlash[i] = Math.max(0, this.laneFlash[i] - dt * 3.8);
        this.receptorBounce[i] = Math.max(0, this.receptorBounce[i] - dt * 5.2);
      }

      // Snap dive update
      if (this.snap) {
        this.snap.z += dt * 4.2;
        if (this.snap.z >= 1.0) {
          const s = this.snap;
          this.snap = null;
          s.onImpact?.(s.lane, s.isCorrect);
        }
      } else if (this.mode === 'play' && !this.lockedOptions) {
        this.noteZ += dt * this.waveSpeed * slowMul;
        if (this.noteZ > 1.24) {
          // Graceful wave loop — zero penalty while student reads!
          this.noteZ = 0.03;
          this.waveIndex += 1;
          for (let i = 0; i < 4; i++) {
            const pt = this.project(i + 0.5, 1.0);
            this.spawnBurst(pt.x, pt.y, LANE_PALETTE[i].light, 4);
          }
        }
      } else if (this.mode === 'fever') {
        this.feverSpawnTimer -= dt;
        if (this.feverSpawnTimer <= 0) {
          this.feverSpawnTimer = 0.34;
          const lane = (this.feverNoteSeq + Math.floor(Math.random() * 2)) % 4;
          this.feverNoteSeq += 1;
          this.feverNotes.push({ lane, z: 0.04, hit: false });
        }
        for (let i = this.feverNotes.length - 1; i >= 0; i--) {
          const n = this.feverNotes[i];
          n.z += dt * 0.72;
          if (n.hit || n.z > 1.22) this.feverNotes.splice(i, 1);
        }
      }

      // Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 320 * dt;
        p.life -= p.decay * dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      // Shockwave rings
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.r += (r.maxR - r.r) * Math.min(1, dt * 11);
        r.alpha -= dt * 2.4;
        if (r.alpha <= 0) this.rings.splice(i, 1);
      }

      // Floating judge text
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.y -= 42 * dt;
        pop.life -= dt * 1.18;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }
    }

    render() {
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;
      const biome = STAGE_BIOMES[this.biomeIdx] || STAGE_BIOMES[0];
      const tierMeta = CORE_TIERS[this.tier] || CORE_TIERS[1];
      const isFever = this.mode === 'fever';

      ctx.save();
      if (this.shakeMag > 0.2) {
        ctx.translate((Math.random() - 0.5) * this.shakeMag, (Math.random() - 0.5) * this.shakeMag * 0.6);
      }

      // 1. Background illustration (soft glacier concert hall)
      if (this.bgLoaded) {
        ctx.drawImage(this.bgImg, 0, 0, w, h);
      } else {
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#dbeafe');
        bg.addColorStop(0.55, '#f4f9ff');
        bg.addColorStop(1, '#dcebff');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.fillStyle = isFever ? '#ff971322' : '#09093638';
      ctx.fillRect(0, 0, w, h);
      // Slow-motion tint vignette
      if (this.focusSlowLeft > 0) {
        ctx.fillStyle = 'rgba(99, 102, 241, 0.08)';
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Live animated rotating side DNA equalizer columns
      this.drawEqualizerColumns(ctx, w, h, biome, tierMeta, isFever);

      // 3. Horizon 3D evolving sound-core centerpiece
      if (!isFever && this.dj.naturalWidth) {
        const pulse = this.still ? 0 : (1 - this.beatPhase) ** 3;
        const size = Math.min(w * 0.23, h * (0.237 + pulse * 0.014));
        ctx.save();
        ctx.translate(w/2, h * 0.12);
        // Paired VU meters grow outward as the student builds a streak.
        const bars = Math.min(16, 5 + this.combo * 2);
        for (const sign of [-1, 1]) {
          const g = ctx.createLinearGradient(0, -size/2, 0, size/2);
          g.addColorStop(0, '#ffe787');
          g.addColorStop(.46, sign < 0 ? '#5bffff' : '#ff64eb');
          g.addColorStop(1, '#715aff');
          ctx.fillStyle = g;
          for(let j=0; j<bars; j++){
            const x = sign * (size*.56 + j * Math.min(10,w*.009));
            const amp = this.still ? .4 : .5 + .32*Math.sin(this.time*6+j*.8) + .18*pulse;
            const height = size * (.1 + amp * .65) * (1-j/(bars+1));
            ctx.fillRect(x-2, -height/2, 4, height);
          }
        }
        ctx.drawImage(this.dj, -size/2, -size/2, size, size);
        ctx.restore();
      } else if (!isFever) this.drawSoundCore(ctx, w/2, h*.12, tierMeta, false);

      // 4. Translucent glass 4-lane perspective track
      this.drawTrack(ctx, biome, isFever);

      // 5. 3D Crystal receptor pads along z = 1.0
      this.drawReceptors(ctx, isFever);

      // 6. Active notes (cycling 4-lane quiz wave OR golden ATP fever stream)
      if (this.mode === 'fever') {
        this.drawFeverNotes(ctx);
      } else if (this.mode === 'play') {
        this.drawQuizNotes(ctx);
      } else {
        this.drawIdleDemoPulse(ctx);
      }

      // 7. Shockwave rings
      for (const r of this.rings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, r.alpha);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.r, r.r * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 8. Particles
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        if (p.shape === 'diamond') {
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-p.size * 0.65, -p.size * 0.65, p.size * 1.3, p.size * 1.3);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 9. Judge popups
      for (const pop of this.popups) {
        const ease = Math.min(1, pop.life * 2.2);
        ctx.save();
        ctx.globalAlpha = clamp(pop.life * 1.3, 0, 1);
        ctx.translate(pop.x, pop.y);
        const sc = pop.scale * (0.9 + 0.16 * Math.sin((1 - pop.life) * Math.PI));
        ctx.scale(sc, sc);
        ctx.font = '900 22px "Noto Sans TC", "PingFang TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(255,255,255,0.96)';
        ctx.strokeText(pop.text, 0, 0);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, 0, 0);
        ctx.restore();
        void ease;
      }

      ctx.restore();
    }

    drawEqualizerColumns(ctx, w, h, biome, tierMeta, isFever) {
      const bars = 9;
      const pulse = 0.55 + 0.45 * Math.sin(this.beatPhase * Math.PI * 2);
      ctx.save();
      for (let side of [-1, 1]) {
        const baseX = side < 0 ? 18 : w - 18;
        for (let i = 0; i < bars; i++) {
          const wave = Math.abs(Math.sin(this.time * 3.1 + i * 0.72 + (side > 0 ? 1.1 : 0)));
          const barH = 18 + (wave * 44 + pulse * 14) * (isFever ? 1.35 : 0.9 + this.tier * 0.08);
          const x = side < 0 ? baseX + i * 11 : baseX - i * 11 - 7;
          const y = h * 0.74 - barH;
          const g = ctx.createLinearGradient(x, y, x, y + barH);
          g.addColorStop(0, isFever ? 'rgba(245, 158, 11, 0.65)' : hexToRgba(tierMeta.primary, 0.52));
          g.addColorStop(1, hexToRgba(biome.rail, 0.14));
          ctx.fillStyle = g;
          drawRoundedRect(ctx, x, y, 7, barH, 4);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    drawSoundCore(ctx, cx, cy, tierMeta, isFever) {
      const beat = Math.pow(1 - this.beatPhase, 2);
      const r = 20 + this.tier * 2.6 + beat * (isFever ? 6 : 3.5);

      ctx.save();
      // Ambient halo
      const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, r * 3.1);
      halo.addColorStop(0, isFever ? 'rgba(251, 191, 36, 0.48)' : tierMeta.glow);
      halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 3.1, 0, Math.PI * 2);
      ctx.fill();

      // Rotating gyro rings (more rings at higher tiers)
      const ringCount = Math.min(3, Math.ceil(this.tier / 2));
      for (let i = 0; i < ringCount; i++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(this.time * (0.7 + i * 0.4) * (i % 2 === 0 ? 1 : -1));
        ctx.strokeStyle = isFever ? '#f59e0b' : (i % 2 === 0 ? tierMeta.primary : tierMeta.secondary);
        ctx.globalAlpha = 0.52;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * (1.28 + i * 0.34), r * (0.48 + i * 0.12), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Frosted crystal orb
      const orb = ctx.createRadialGradient(cx - r * 0.32, cy - r * 0.32, 2, cx, cy, r);
      orb.addColorStop(0, '#ffffff');
      orb.addColorStop(0.55, hexToRgba(isFever ? '#fbbf24' : tierMeta.secondary, 0.85));
      orb.addColorStop(1, isFever ? '#d97706' : tierMeta.primary);
      ctx.fillStyle = orb;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Center icon
      ctx.font = `${Math.round(r * 0.95)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isFever ? '🎹' : tierMeta.icon, cx, cy + 1);
      ctx.restore();
    }

    drawTrack(ctx, biome, isFever) {
      // Track translucent glass base
      const tl = this.project(0, 0);
      const tr = this.project(4, 0);
      const bl = this.project(0, 1.18);
      const br = this.project(4, 1.18);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(tl.x, tl.y);
      ctx.lineTo(tr.x, tr.y);
      ctx.lineTo(br.x, br.y);
      ctx.lineTo(bl.x, bl.y);
      ctx.closePath();
      const glassGrad = ctx.createLinearGradient(0, tl.y, 0, bl.y);
      glassGrad.addColorStop(0, '#241c62fa');
      glassGrad.addColorStop(0.55, '#121943f5');
      glassGrad.addColorStop(1, '#090e30');
      ctx.fillStyle = glassGrad;
      ctx.fill();
      ctx.strokeStyle = isFever ? 'rgba(245, 158, 11, 0.65)' : '#87ecff';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Per-lane subtle tint & flash beam
      for (let lane = 0; lane < 4; lane++) {
        const ltl = this.project(lane, 0);
        const ltr = this.project(lane + 1, 0);
        const lbl = this.project(lane, 1.18);
        const lbr = this.project(lane + 1, 1.18);
        const pal = LANE_PALETTE[lane];
        const flash = this.laneFlash[lane];
        const aimed = lane === this.aimLane;

        ctx.beginPath();
        ctx.moveTo(ltl.x, ltl.y);
        ctx.lineTo(ltr.x, ltr.y);
        ctx.lineTo(lbr.x, lbr.y);
        ctx.lineTo(lbl.x, lbl.y);
        ctx.closePath();

        const lg = ctx.createLinearGradient(0, ltl.y, 0, lbl.y);
        const baseA = aimed ? 0.43 : 0.19;
        lg.addColorStop(0, 'rgba(255,255,255,0)');
        lg.addColorStop(1, hexToRgba(pal.main, baseA + flash * 0.28));
        ctx.fillStyle = lg;
        ctx.fill();
      }

      // Scrolling beat barlines
      const barCount = 6;
      for (let i = 0; i < barCount; i++) {
        const bz = (i / barCount + ((this.time * 0.34) % (1 / barCount))) % 1.12;
        const pL = this.project(0, bz);
        const pR = this.project(4, bz);
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.strokeStyle = isFever
          ? `rgba(245, 158, 11, ${0.14 + bz * 0.22})`
          : `rgba(170, 233, 255, ${0.07 + bz * 0.16})`;
        ctx.lineWidth = 1 + bz * 1.4;
        ctx.stroke();
      }

      // Lane divider rails
      for (let i = 1; i < 4; i++) {
        const top = this.project(i, 0);
        const bot = this.project(i, 1.18);
        ctx.beginPath();
        ctx.moveTo(top.x, top.y);
        ctx.lineTo(bot.x, bot.y);
        ctx.strokeStyle = 'rgba(190, 226, 255, 0.48)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      ctx.restore();
    }

    drawReceptors(ctx, isFever) {
      const hitL = this.project(0, 1.0);
      const hitR = this.project(4, 1.0);
      const beatGlow = 0.6 + 0.4 * Math.pow(1 - this.beatPhase, 2);

      // Horizontal strike line
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(hitL.x, hitL.y);
      ctx.lineTo(hitR.x, hitR.y);
      ctx.strokeStyle = isFever ? '#f59e0b' : 'rgba(67, 56, 202, 0.62)';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Golden timing window indicator when quiz note approaches
      const nearZone = this.mode === 'play' && !this.snap && Math.abs(1.0 - this.noteZ) <= 0.18;

      for (let lane = 0; lane < 4; lane++) {
        const pL = this.project(lane + 0.08, 1.0);
        const pR = this.project(lane + 0.92, 1.0);
        const cx = (pL.x + pR.x) / 2;
        const cy = pL.y;
        const padW = Math.max(46, pR.x - pL.x);
        const padH = 26 + this.receptorBounce[lane] * 5;
        const pal = LANE_PALETTE[lane];
        const flash = this.laneFlash[lane];

        // Timing shrink ring around receptor
        if (this.mode === 'play' && !this.snap && !this.lockedOptions) {
          const dist = Math.abs(1.0 - this.noteZ);
          if (dist < 0.34) {
            const ringScale = 1 + dist * 1.1;
            ctx.save();
            ctx.strokeStyle = dist <= 0.14 ? '#f59e0b' : pal.main;
            ctx.globalAlpha = clamp(1 - dist * 2.5, 0.15, 0.9);
            ctx.lineWidth = dist <= 0.14 ? 3.5 : 2;
            ctx.beginPath();
            ctx.ellipse(cx, cy, (padW * 0.46) * ringScale, (padH * 0.62) * ringScale, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }

        // A coloured reflection anchors each target to its lane.
        const reflection = ctx.createLinearGradient(0, cy, 0, cy + padH * 1.8);
        reflection.addColorStop(0, hexToRgba(nearZone ? '#ffce44' : pal.bright, 0.7 * beatGlow));
        reflection.addColorStop(1, 'transparent');
        ctx.fillStyle = reflection;
        ctx.fillRect(cx - padW/2, cy, padW, padH * 1.8);
        // Crystal pad base
        drawRoundedRect(ctx, cx - padW / 2, cy - padH / 2, padW, padH, 10);
        const pg = ctx.createLinearGradient(0, cy - padH / 2, 0, cy + padH / 2);
        if (flash > 0.05) {
          pg.addColorStop(0, '#ffffff');
          pg.addColorStop(1, pal.bright);
        } else if (nearZone) {
          pg.addColorStop(0, '#fffbeb');
          pg.addColorStop(1, '#fde68a');
        } else {
          pg.addColorStop(0, '#ffffff');
          pg.addColorStop(1, pal.light);
        }
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.lineWidth = flash > 0.05 ? 3 : 2.2;
        ctx.strokeStyle = (nearZone && !isFever) ? '#d97706' : pal.main;
        ctx.stroke();

        // Subtle label
        ctx.fillStyle = pal.dark;
        ctx.font = `900 ${Math.round(13 + beatGlow)}px "Noto Sans TC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(LABELS[lane], cx, cy + 1);
      }

      ctx.restore();
    }

    drawCrystalNote(ctx, lane, z, keyword, isFeverGold = false) {
      const pL = this.project(lane + 0.07, z);
      const pR = this.project(lane + 0.93, z);
      const noteW = Math.max(40, pR.x - pL.x);
      const noteH = Math.max(18, 17 + pL.p * 26);
      const cx = (pL.x + pR.x) / 2;
      const cy = pL.y;
      const pal = isFeverGold
        ? { main: '#d97706', bright: '#fbbf24', light: '#fef3c7', dark: '#78350f', glow: 'rgba(245, 158, 11, 0.55)' }
        : LANE_PALETTE[lane];

      ctx.save();

      // Light trail behind note
      const trail = this.project(lane + 0.5, Math.max(0.02, z - 0.14));
      const tg = ctx.createLinearGradient(trail.x, trail.y, cx, cy);
      tg.addColorStop(0, 'rgba(255,255,255,0)');
      tg.addColorStop(1, hexToRgba(pal.bright, 0.28));
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(cx - noteW * 0.42, cy);
      ctx.lineTo(cx + noteW * 0.42, cy);
      ctx.lineTo(trail.x + noteW * 0.2, trail.y);
      ctx.lineTo(trail.x - noteW * 0.2, trail.y);
      ctx.closePath();
      ctx.fill();

      // Soft drop shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      drawRoundedRect(ctx, cx - noteW / 2, cy - noteH / 2 + 4, noteW, noteH, 10);
      ctx.fill();

      // 3D beveled crystal prism body
      const ng = ctx.createLinearGradient(0, cy - noteH / 2, 0, cy + noteH / 2);
      ng.addColorStop(0, pal.bright);
      ng.addColorStop(0.55, pal.main);
      ng.addColorStop(1, pal.dark);
      drawRoundedRect(ctx, cx - noteW / 2, cy - noteH / 2, noteW, noteH, 10);
      ctx.fillStyle = ng;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.stroke();

      // Top glass specular shine
      drawRoundedRect(ctx, cx - noteW / 2 + 5, cy - noteH / 2 + 3, Math.max(8, noteW - 10), Math.max(5, noteH * 0.3), 5);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.46)';
      ctx.fill();

      // Note badge letter or ATP icon
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(clamp(noteH * 0.56, 12, 20))}px "Noto Sans TC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isFeverGold ? '⚡' : LABELS[lane], cx, cy + 1);

      // Floating high-contrast difference keyword capsule above quiz note
      if (!isFeverGold && keyword && z >= 0.18) {
        const fontSize = Math.round(clamp(10.5 + pL.p * 4.5, 11, 15));
        ctx.font = `900 ${fontSize}px "Noto Sans TC", "PingFang TC", sans-serif`;
        const maxPillW = Math.max(66, noteW * 1.06);
        let label = keyword;
        if (ctx.measureText(label).width > maxPillW - 14) {
          while (label.length > 2 && ctx.measureText(label + '…').width > maxPillW - 14) {
            label = label.slice(0, -1);
          }
          label += '…';
        }
        const pillW = clamp(ctx.measureText(label).width + 16, 48, maxPillW);
        const pillH = fontSize + 9;
        const py = cy - noteH / 2 - pillH - 4;

        drawRoundedRect(ctx, cx - pillW / 2, py, pillW, pillH, pillH / 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = pal.main;
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.fillText(label, cx, py + pillH / 2 + 0.5);
      }

      ctx.restore();
    }

    drawQuizNotes(ctx) {
      if (this.snap) {
        this.drawCrystalNote(ctx, this.snap.lane, clamp(this.snap.z, 0.05, 1.05), this.keywords[this.snap.lane], false);
        return;
      }
      if (this.lockedOptions) return;
      for (let lane = 0; lane < 4; lane++) {
        this.drawCrystalNote(ctx, lane, this.noteZ, this.keywords[lane], false);
      }
    }

    drawFeverNotes(ctx) {
      for (const n of this.feverNotes) {
        this.drawCrystalNote(ctx, n.lane, n.z, '', true);
      }
    }

    drawIdleDemoPulse(ctx) {
      const z = (this.time * 0.25) % 0.95;
      for (let lane = 0; lane < 4; lane++) {
        const lz = (z + lane * 0.22) % 0.95;
        ctx.save();
        ctx.globalAlpha = 0.35;
        this.drawCrystalNote(ctx, lane, Math.max(0.08, lz), '', false);
        ctx.restore();
      }
    }
  }

  global.GeneRhythmRenderer = GeneRhythmRenderer;
})(window);

/**
 * 細胞流光斬：微觀酵素狂熱 — 60fps HiDPI 軟組織胞器與光刃物理引擎 (renderer.js)
 * 特色：
 *  1. 4 種會呼吸與彈性擠壓的立體胞器細胞（葉綠體 / 細胞核 / 粒線體 / 高基氏體）
 *  2. 4 種動態非死板拋射編排 ＋ 頂點微懸浮（Apex Focus Hang-Time）＋ 自動重拋
 *  3. 5 段進化光刃殘影（玻片微米刀 ➔ 雙股螺旋刃 ➔ ATP 電漿光劍 ➔ 極光共振神刃 ➔ 超新星酵素聖劍）
 *  4. 居合追光斬（點擊下方標本卡即可觸發動漫級光刃飛斬對應飛行細胞）
 *  5. 55ms Hit-Stop 頓幀、依切角分離的雙半細胞橫切面、鏡頭水漬殘留與震波環
 *  6. 狂熱噴泉切切樂（Fever Storm）與巨型變異魔王細胞核（Boss Rapid-Slash）
 */
(function (global) {
  'use strict';

  const LOGICAL_W = 960;
  const LOGICAL_H = 370;
  const LABELS = ['A', 'B', 'C', 'D'];

  const SPECIMEN_THEMES = [
    { name: '葉綠體', rim: '#10b981', core: '#34d399', deep: '#047857', juice: '#a7f3d0', glow: 'rgba(52, 211, 153, 0.58)' },
    { name: '細胞核', rim: '#0ea5e9', core: '#38bdf8', deep: '#0369a1', juice: '#bae6fd', glow: 'rgba(56, 189, 248, 0.58)' },
    { name: '粒線體', rim: '#f59e0b', core: '#fbbf24', deep: '#b45309', juice: '#fde68a', glow: 'rgba(251, 191, 36, 0.58)' },
    { name: '高基氏體', rim: '#8b5cf6', core: '#a78bfa', deep: '#6d28d9', juice: '#ddd6fe', glow: 'rgba(167, 139, 250, 0.58)' }
  ];

  const BLADE_TIERS = [
    { tier: 1, name: '玻片微米刀', icon: '🔬', core: '#e0f2fe', glow: 'rgba(56, 189, 248, 0.9)', width: 10 },
    { tier: 2, name: '雙股螺旋刃', icon: '🧬', core: '#a7f3d0', glow: 'rgba(16, 185, 129, 0.92)', width: 12 },
    { tier: 3, name: 'ATP 電漿光劍', icon: '⚡', core: '#fef08a', glow: 'rgba(245, 158, 11, 0.95)', width: 14 },
    { tier: 4, name: '極光共振神刃', icon: '🌈', core: '#ffffff', glow: 'rgba(236, 72, 153, 0.95)', width: 16 },
    { tier: 5, name: '超新星酵素聖劍', icon: '🐉', core: '#ffffff', glow: 'rgba(250, 204, 21, 0.98)', width: 19 }
  ];

  const WAVE_PATTERNS = [
    { id: 'cross', name: '交叉噴泉弧' },
    { id: 'fan', name: '放射扇形陣' },
    { id: 'twin', name: '雙段交錯湧' },
    { id: 'float', name: '微流懸浮陣' }
  ];

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function distToSeg(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    if (dx === 0 && dy === 0) return Math.hypot(px - x1, py - y1);
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy), 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function truncateCapsuleLabel(text, maxChars = 11) {
    const s = String(text || '').trim();
    if (s.length <= maxChars) return s;
    return s.slice(0, maxChars - 1) + '…';
  }

  class BioBladeRenderer {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks || {};
      this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      this.bgImg = new Image();
      this.bgReady = false;
      this.bgImg.onload = () => { this.bgReady = true; };
      this.bgImg.src = 'art/petri-stage-bg.svg';

      this.rafId = null;
      this.lastTime = 0;
      this.elapsed = 0;
      this.paused = true; // 開局前完全凍結，絕不偷跑
      this.mode = 'idle'; // idle | wave | fever | boss
      this.speedScale = 1.0;
      this.bladeTier = 1;
      this.wideBladeLv = 0;
      this.cryoTimer = 0;
      this.hitStopTimer = 0;
      this.shakeTimer = 0;
      this.shakePower = 0;
      this.redFlash = 0;
      this.patternIdx = 0;

      // 實體池
      this.entities = [];
      this.halves = [];
      this.particles = [];
      this.rings = [];
      this.splats = [];
      this.floatTexts = [];
      this.slashBeams = [];
      this.pendingSpawns = [];

      // 刀痕與連斬偵測
      this.trail = [];
      this.isPointerDown = false;
      this.lastPointerPos = null;
      this.swipeMultiCount = 0;
      this.lastWhooshAt = 0;

      // 狂熱噴泉計時
      this.feverSpawnAccum = 0;

      // 魔王核物件
      this.boss = null;
      this.bossHitCooldown = 0;

      // 景深漂浮微光孢子
      this.bokeh = Array.from({ length: 22 }, () => ({
        x: Math.random() * LOGICAL_W,
        y: Math.random() * LOGICAL_H,
        r: 3 + Math.random() * 14,
        vx: (Math.random() - 0.5) * 14,
        vy: -8 - Math.random() * 16,
        alpha: 0.06 + Math.random() * 0.14,
        hue: Math.random() > 0.5 ? 192 : 162
      }));

      this._resize();
      window.addEventListener('resize', () => this._resize());
      this._bindPointer();
      this._drawStaticPreview();
      this._startLoop();
    }

    _resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(LOGICAL_W * dpr);
      this.canvas.height = Math.round(LOGICAL_H * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    _toLogical(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_W,
        y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_H
      };
    }

    _bindPointer() {
      this.canvas.addEventListener('pointerdown', (e) => {
        if (this.paused) return;
        this.callbacks.onFirstGesture?.();
        this.isPointerDown = true;
        this.swipeMultiCount = 0;
        const p = this._toLogical(e);
        this.lastPointerPos = p;
        this.trail = [{ x: p.x, y: p.y, t: performance.now() }];
        // 支援單點快速斬擊（點擊飛行細胞或魔王核也能命中）
        this._checkSegmentSlice(p.x - 4, p.y - 4, p.x + 4, p.y + 4, true);
      });

      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.isPointerDown || this.paused) return;
        const p = this._toLogical(e);
        const now = performance.now();
        if (this.lastPointerPos) {
          const dist = Math.hypot(p.x - this.lastPointerPos.x, p.y - this.lastPointerPos.y);
          if (dist > 14 && now - this.lastWhooshAt > 95) {
            this.lastWhooshAt = now;
            this.callbacks.onWhoosh?.(this.bladeTier);
          }
          if (dist >= 3) {
            this._checkSegmentSlice(this.lastPointerPos.x, this.lastPointerPos.y, p.x, p.y, false);
          }
        }
        this.lastPointerPos = p;
        this.trail.push({ x: p.x, y: p.y, t: now });
      });

      const endPointer = () => {
        this.isPointerDown = false;
        this.lastPointerPos = null;
        this.swipeMultiCount = 0;
      };
      window.addEventListener('pointerup', endPointer);
      window.addEventListener('pointercancel', endPointer);
    }

    setPaused(flag) {
      this.paused = !!flag;
      if (this.paused) {
        this.isPointerDown = false;
        this.lastPointerPos = null;
      }
    }

    setSpeedScale(scale) {
      this.speedScale = clamp(scale, 0.6, 1.35);
    }

    setBladeTier(tier) {
      this.bladeTier = clamp(tier, 1, 5);
    }

    setWideBladeLevel(lv) {
      this.wideBladeLv = clamp(lv, 0, 3);
    }

    activateCryo(durationSec = 4.2) {
      this.cryoTimer = Math.max(this.cryoTimer, durationSec);
      this._addRing(LOGICAL_W / 2, LOGICAL_H / 2, '#67e8f9', 360, 0.45);
      this._addFloatText(LOGICAL_W / 2, 74, '❄️ 凝滯對焦啟動！', '#67e8f9', 26);
    }

    isCryoActive() {
      return this.cryoTimer > 0;
    }

    clearRound() {
      this.pendingSpawns = [];
      this.entities = [];
      this.boss = null;
      this.mode = 'idle';
    }

    resetAll() {
      this.clearRound();
      this.halves = [];
      this.particles = [];
      this.rings = [];
      this.splats = [];
      this.floatTexts = [];
      this.slashBeams = [];
      this.trail = [];
      this.cryoTimer = 0;
      this.hitStopTimer = 0;
      this.shakeTimer = 0;
      this.redFlash = 0;
      this.patternIdx = 0;
      this.bladeTier = 1;
      this.wideBladeLv = 0;
      this.isPointerDown = false;
    }

    /**
     * 拋出 4 顆胞器細胞波次（4 種動態編排輪替）
     */
    spawnQuestionWave(options, correctIdx, opts = {}) {
      this.clearRound();
      this.mode = 'wave';
      const pattern = WAVE_PATTERNS[this.patternIdx % WAVE_PATTERNS.length];
      this.patternIdx += 1;

      const s = this.speedScale;
      const baseGravity = 265 * s;
      const r = 34;

      // 隨機排列 4 個航道順序，絕不固定 A 在左、D 在右
      const order = [0, 1, 2, 3];
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }

      const lanes = [0.16, 0.39, 0.61, 0.84];
      const spawnCell = (optIdx, laneSlot) => {
        const theme = SPECIMEN_THEMES[optIdx % SPECIMEN_THEMES.length];
        let startX = LOGICAL_W * lanes[laneSlot];
        let vx = 0;
        let peakY = 108 + (laneSlot % 2) * 28;

        if (pattern.id === 'cross') {
          const offset = (laneSlot < 2 ? -1 : 1) * (58 + Math.random() * 24);
          startX = clamp(LOGICAL_W * lanes[laneSlot] + offset, 84, LOGICAL_W - 84);
          vx = (laneSlot < 2 ? 1 : -1) * (36 + Math.random() * 18) * s;
          peakY = 98 + (laneSlot % 2) * 30;
        } else if (pattern.id === 'fan') {
          startX = LOGICAL_W * (0.34 + laneSlot * 0.11);
          vx = (laneSlot - 1.5) * 68 * s;
          peakY = 96 + Math.abs(laneSlot - 1.5) * 26;
        } else if (pattern.id === 'twin') {
          startX = LOGICAL_W * (lanes[laneSlot] + (Math.random() - 0.5) * 0.04);
          vx = (Math.random() - 0.5) * 32 * s;
          peakY = 104 + (laneSlot % 2) * 22;
        } else {
          // float
          startX = LOGICAL_W * (lanes[laneSlot] + (Math.random() - 0.5) * 0.03);
          vx = (Math.random() - 0.5) * 24 * s;
          peakY = 92 + (laneSlot % 2) * 34;
        }

        const travelH = Math.max(150, (LOGICAL_H + r + 10) - peakY);
        const vy = -Math.sqrt(2 * baseGravity * travelH);

        this.entities.push({
          kind: 'cell',
          optIdx,
          label: LABELS[optIdx],
          shortText: truncateCapsuleLabel(options[optIdx], 10),
          fullText: options[optIdx],
          isCorrect: optIdx === correctIdx,
          theme,
          x: startX,
          y: LOGICAL_H + r + 14,
          vx,
          vy,
          gravity: pattern.id === 'float' ? baseGravity * 0.88 : baseGravity,
          r,
          wobblePhase: Math.random() * Math.PI * 2,
          angle: (Math.random() - 0.5) * 0.4,
          vAngle: (Math.random() - 0.5) * 0.6,
          sliced: false,
          capsuleRect: { x: startX - 60, y: LOGICAL_H, w: 120, h: 36 }
        });
      };

      order.forEach((optIdx, laneSlot) => {
        if (pattern.id === 'twin' && laneSlot >= 2) {
          this.pendingSpawns.push({
            delay: 0.34,
            fn: () => { if (this.mode === 'wave') spawnCell(optIdx, laneSlot); }
          });
        } else {
          spawnCell(optIdx, laneSlot);
        }
      });

      // 刺突病毒炸彈：低高度從夾縫出現，不遮擋正解頂點
      const bombCount = opts.includeExtraBomb ? 2 : 1;
      const gapPositions = [0.27, 0.50, 0.73].sort(() => Math.random() - 0.5).slice(0, bombCount);
      gapPositions.forEach((gap, i) => {
        this.pendingSpawns.push({
          delay: 0.48 + i * 0.28,
          fn: () => {
            if (this.mode !== 'wave') return;
            const br = 26;
            const peakY = 202 + Math.random() * 34;
            const travelH = Math.max(100, (LOGICAL_H + br + 12) - peakY);
            const vy = -Math.sqrt(2 * baseGravity * travelH);
            this.entities.push({
              kind: 'bomb',
              x: LOGICAL_W * gap,
              y: LOGICAL_H + br + 18,
              vx: (Math.random() - 0.5) * 28 * s,
              vy,
              gravity: baseGravity,
              r: br,
              angle: 0,
              vAngle: (Math.random() > 0.5 ? 1 : -1) * 1.4,
              wobblePhase: Math.random() * Math.PI * 2,
              sliced: false
            });
          }
        });
      });

      // 隨機獎勵艙：黃金 ATP 補血球 或 冷凍緩速酶球
      if (opts.spawnAtp || Math.random() < 0.35) {
        const isCryoPod = !opts.spawnAtp && Math.random() < 0.48;
        this.pendingSpawns.push({
          delay: 0.75,
          fn: () => {
            if (this.mode !== 'wave') return;
            const fromLeft = Math.random() > 0.5;
            this.entities.push({
              kind: isCryoPod ? 'cryo' : 'atp',
              x: fromLeft ? -26 : LOGICAL_W + 26,
              y: 120 + Math.random() * 64,
              vx: (fromLeft ? 1 : -1) * (175 + Math.random() * 45) * s,
              vy: -55 * s,
              gravity: 95 * s,
              r: 23,
              angle: 0,
              vAngle: 2.2,
              wobblePhase: 0,
              sliced: false
            });
          }
        });
      }

      return pattern;
    }

    /**
     * 狂熱噴泉切切樂（無病毒，瘋狂湧出彩色細胞球）
     */
    startFeverStorm() {
      this.clearRound();
      this.mode = 'fever';
      this.feverSpawnAccum = 0.05;
      this._addRing(LOGICAL_W / 2, LOGICAL_H / 2, '#facc15', 380, 0.55);
      this._addFloatText(LOGICAL_W / 2, 110, '🔥 FEVER 狂熱噴泉！瘋狂連斬！', '#fde047', 28);
    }

    /**
     * 巨型變異魔王細胞核戰（連續斬擊破殼）
     */
    startBossBattle(maxHp = 8) {
      this.clearRound();
      this.mode = 'boss';
      this.boss = {
        x: LOGICAL_W / 2,
        y: 196,
        baseX: LOGICAL_W / 2,
        baseY: 196,
        r: 72,
        hp: maxHp,
        maxHp,
        pulse: 0,
        recoilX: 0,
        recoilY: 0,
        hitFlash: 0,
        scars: []
      };
      this.bossHitCooldown = 0;
      this._addRing(LOGICAL_W / 2, 196, '#fb7185', 220, 0.5);
      this._addFloatText(LOGICAL_W / 2, 92, '👑 變異魔王核降臨！快滑動連斬破殼！', '#fda4af', 24);
    }

    /**
     * 由下方標本卡觸發的「居合追光斬」（零挫敗無障礙輔助）
     */
    triggerGuidedSlash(optIdx) {
      if (this.paused || this.mode !== 'wave') return false;
      const target = this.entities.find((e) => e.kind === 'cell' && e.optIdx === optIdx && !e.sliced);
      if (!target) return false;
      const x1 = target.x - 92;
      const y1 = target.y + 52;
      const x2 = target.x + 92;
      const y2 = target.y - 52;
      this.slashBeams.push({
        x1, y1, x2, y2,
        color: target.theme.core,
        life: 0.28,
        maxLife: 0.28
      });
      this._executeSlice(target, Math.atan2(y2 - y1, x2 - x1), true);
      return true;
    }

    _checkSegmentSlice(x1, y1, x2, y2, isTap) {
      if (this.mode === 'boss' && this.boss && this.boss.hp > 0) {
        if (this.bossHitCooldown <= 0 && distToSeg(this.boss.x, this.boss.y, x1, y1, x2, y2) <= this.boss.r * 1.05) {
          this._hitBoss(x1, y1, x2, y2);
        }
        return;
      }

      if (this.mode !== 'wave' && this.mode !== 'fever') return;

      const reachBoost = 1 + this.wideBladeLv * 0.14;
      for (const ent of this.entities) {
        if (ent.sliced) continue;
        const cutAngle = Math.atan2(y2 - y1, x2 - x1) || -0.6;

        if (ent.kind === 'bomb') {
          // 病毒判定較嚴格，避免擦邊冤死
          if (distToSeg(ent.x, ent.y, x1, y1, x2, y2) <= ent.r * (isTap ? 0.65 : 0.72)) {
            this._executeSlice(ent, cutAngle, false);
            return;
          }
        } else if (ent.kind === 'atp' || ent.kind === 'cryo' || ent.kind === 'feverOrb') {
          if (distToSeg(ent.x, ent.y, x1, y1, x2, y2) <= ent.r * 1.28 * reachBoost) {
            this._executeSlice(ent, cutAngle, false);
          }
        } else if (ent.kind === 'cell') {
          const hitBall = distToSeg(ent.x, ent.y, x1, y1, x2, y2) <= ent.r * 1.22 * reachBoost;
          const cap = ent.capsuleRect;
          const hitCap = cap && x2 >= cap.x - 4 && x2 <= cap.x + cap.w + 4 && y2 >= cap.y - 4 && y2 <= cap.y + cap.h + 4;
          if (hitBall || hitCap) {
            this._executeSlice(ent, cutAngle, false);
            return;
          }
        }
      }
    }

    _hitBoss(x1, y1, x2, y2) {
      const b = this.boss;
      if (!b || b.hp <= 0) return;
      this.bossHitCooldown = 0.085;
      b.hp -= 1;
      b.hitFlash = 0.18;
      const ang = Math.atan2(y2 - y1, x2 - x1);
      b.recoilX = Math.cos(ang + Math.PI / 2) * 14 * (Math.random() > 0.5 ? 1 : -1);
      b.recoilY = -10;
      b.scars.push({ ang, offset: (Math.random() - 0.5) * 36, life: 0.35 });
      if (b.scars.length > 5) b.scars.shift();

      this.slashBeams.push({
        x1: b.x - Math.cos(ang) * 95,
        y1: b.y - Math.sin(ang) * 95,
        x2: b.x + Math.cos(ang) * 95,
        y2: b.y + Math.sin(ang) * 95,
        color: '#fde047',
        life: 0.2,
        maxLife: 0.2
      });
      this._addParticles(b.x, b.y, '#fda4af', 14);
      this._addRing(b.x, b.y, '#fde047', b.r + 38, 0.26);
      this.shakeTimer = 0.12;
      this.shakePower = 5;
      this.callbacks.onBossHit?.(b.hp, b.maxHp);

      if (b.hp <= 0) {
        this.hitStopTimer = 0.075;
        this.shakeTimer = 0.38;
        this.shakePower = 11;
        this._addParticles(b.x, b.y, '#fde047', 42);
        this._addParticles(b.x, b.y, '#38bdf8', 32);
        this._addParticles(b.x, b.y, '#fb7185', 28);
        this._addRing(b.x, b.y, '#fde047', 230, 0.55);
        this._addRing(b.x, b.y, '#38bdf8', 175, 0.42);
        this._addFloatText(b.x, b.y - 24, '💥 魔王核擊破 +300！', '#fde047', 30);
        this.boss = null;
        this.callbacks.onBossDefeated?.();
      }
    }

    _executeSlice(ent, cutAngle, isGuided) {
      ent.sliced = true;

      if (ent.kind === 'atp') {
        this._addParticles(ent.x, ent.y, '#facc15', 24);
        this._addRing(ent.x, ent.y, '#fef08a', 68, 0.32);
        this._addFloatText(ent.x, ent.y - 18, '⚡ ATP +60 ♥', '#fde047', 24);
        this.callbacks.onAtpSlice?.();
        return;
      }

      if (ent.kind === 'cryo') {
        this.activateCryo(4.2);
        this._addParticles(ent.x, ent.y, '#67e8f9', 24);
        this.callbacks.onCryoSlice?.();
        return;
      }

      if (ent.kind === 'feverOrb') {
        this.swipeMultiCount += 1;
        this._addHalves(ent, cutAngle);
        this._addParticles(ent.x, ent.y, ent.theme.juice, 18);
        this._addRing(ent.x, ent.y, ent.theme.core, 56, 0.28);
        const burstLabel = this.swipeMultiCount >= 2 ? `⚔️ ${this.swipeMultiCount}連斬!` : '+35';
        this._addFloatText(ent.x, ent.y - 14, burstLabel, this.swipeMultiCount >= 2 ? '#fde047' : ent.theme.juice, this.swipeMultiCount >= 2 ? 25 : 19);
        this.callbacks.onFeverSlice?.(this.swipeMultiCount);
        return;
      }

      if (ent.kind === 'bomb') {
        this.shakeTimer = 0.32;
        this.shakePower = 10;
        this.redFlash = 0.38;
        this._addParticles(ent.x, ent.y, '#f97316', 28);
        this._addParticles(ent.x, ent.y, '#fb7185', 22);
        this._addRing(ent.x, ent.y, '#ef4444', 95, 0.35);
        this.callbacks.onBombSlice?.();
        return;
      }

      // 普通答題細胞
      this.hitStopTimer = this.reducedMotion ? 0 : 0.055;
      this.slashBeams.push({
        x1: ent.x - Math.cos(cutAngle) * 86,
        y1: ent.y - Math.sin(cutAngle) * 86,
        x2: ent.x + Math.cos(cutAngle) * 86,
        y2: ent.y + Math.sin(cutAngle) * 86,
        color: ent.isCorrect ? '#fef08a' : '#fb7185',
        life: 0.26,
        maxLife: 0.26
      });
      this._addHalves(ent, cutAngle);

      if (ent.isCorrect) {
        this._addParticles(ent.x, ent.y, ent.theme.juice, 30);
        this._addParticles(ent.x, ent.y, '#ffffff', 10);
        this._addLensSplat(ent.x, ent.y, ent.theme.core);
        this._addRing(ent.x, ent.y, ent.theme.core, 92, 0.38);
        this._addFloatText(ent.x, ent.y - 24, isGuided ? '⚡ 居合命中！' : '✨ 斬開正解！', '#4ade80', 26);
        // 切開正確答案時，將其餘尚未切開的細胞柔和消散
        for (const other of this.entities) {
          if (other !== ent && !other.sliced) {
            this._addParticles(other.x, other.y, 'rgba(224,242,254,0.65)', 6);
            other.sliced = true;
          }
        }
      } else {
        this.shakeTimer = 0.24;
        this.shakePower = 7;
        this.redFlash = 0.28;
        this._addParticles(ent.x, ent.y, '#fb7185', 22);
        this._addRing(ent.x, ent.y, '#fb7185', 74, 0.32);
        this._addFloatText(ent.x, ent.y - 24, '❌ 斬錯標本', '#fda4af', 24);
      }
      this.callbacks.onCellSlice?.(ent.optIdx, ent.isCorrect);
    }

    _addHalves(ent, cutAngle) {
      const perp = cutAngle + Math.PI / 2;
      [-1, 1].forEach((dir) => {
        this.halves.push({
          x: ent.x + Math.cos(perp) * dir * 5,
          y: ent.y + Math.sin(perp) * dir * 5,
          vx: ent.vx * 0.25 + Math.cos(perp) * dir * (115 + Math.random() * 45),
          vy: -120 - Math.random() * 40,
          r: ent.r,
          theme: ent.theme,
          cutAngle,
          dir,
          spin: dir * (2.6 + Math.random() * 1.4),
          rot: 0,
          life: 0.78,
          maxLife: 0.78
        });
      });
    }

    _addParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        if (this.particles.length > 210) this.particles.shift();
        const a = Math.random() * Math.PI * 2;
        const sp = 75 + Math.random() * 245;
        this.particles.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 45,
          r: 2.5 + Math.random() * 5,
          color,
          life: 0.45 + Math.random() * 0.38,
          maxLife: 0.83
        });
      }
    }

    _addRing(x, y, color, maxR, duration) {
      this.rings.push({ x, y, color, r: 10, maxR, life: duration, maxLife: duration });
    }

    _addLensSplat(x, y, color) {
      const blobs = Array.from({ length: 6 }, () => ({
        dx: (Math.random() - 0.5) * 44,
        dy: (Math.random() - 0.5) * 44,
        r: 9 + Math.random() * 16
      }));
      this.splats.push({ x, y, color, blobs, life: 1.4, maxLife: 1.4 });
    }

    _addFloatText(x, y, text, color, size = 22) {
      this.floatTexts.push({ x: clamp(x, 85, LOGICAL_W - 85), y: clamp(y, 76, LOGICAL_H - 42), text, color, size, life: 0.98, maxLife: 0.98 });
    }

    _spawnFeverOrb() {
      const idx = Math.floor(Math.random() * 4);
      const theme = SPECIMEN_THEMES[idx];
      const r = 24 + Math.random() * 8;
      const g = 275 * this.speedScale;
      const peakY = 82 + Math.random() * 85;
      const vy = -Math.sqrt(2 * g * Math.max(120, LOGICAL_H + r - peakY));
      this.entities.push({
        kind: 'feverOrb',
        optIdx: idx,
        theme,
        x: 90 + Math.random() * (LOGICAL_W - 180),
        y: LOGICAL_H + r + 10,
        vx: (Math.random() - 0.5) * 95 * this.speedScale,
        vy,
        gravity: g,
        r,
        wobblePhase: Math.random() * Math.PI * 2,
        angle: 0,
        vAngle: (Math.random() - 0.5) * 2.5,
        sliced: false
      });
    }

    _startLoop() {
      this.lastTime = performance.now();
      const tick = (now) => {
        const rawDt = Math.min(0.035, (now - this.lastTime) / 1000);
        this.lastTime = now;
        this._update(rawDt, now);
        this._render(now);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    _update(rawDt, now) {
      if (this.paused) return;

      if (this.hitStopTimer > 0) {
        this.hitStopTimer -= rawDt;
        return;
      }

      if (this.cryoTimer > 0) {
        this.cryoTimer = Math.max(0, this.cryoTimer - rawDt);
      }
      const timeScale = this.cryoTimer > 0 ? 0.52 : 1.0;
      const dt = rawDt * timeScale;
      this.elapsed += dt;

      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);
      if (this.redFlash > 0) this.redFlash = Math.max(0, this.redFlash - rawDt);
      if (this.bossHitCooldown > 0) this.bossHitCooldown = Math.max(0, this.bossHitCooldown - rawDt);

      // 延遲拋射佇列
      for (let i = this.pendingSpawns.length - 1; i >= 0; i--) {
        const sp = this.pendingSpawns[i];
        sp.delay -= dt;
        if (sp.delay <= 0) {
          this.pendingSpawns.splice(i, 1);
          sp.fn();
        }
      }

      // 狂熱噴泉持續拋出彩色細胞球
      if (this.mode === 'fever') {
        this.feverSpawnAccum -= rawDt;
        if (this.feverSpawnAccum <= 0) {
          this.feverSpawnAccum = 0.24;
          const burst = Math.random() > 0.45 ? 2 : 1;
          for (let i = 0; i < burst; i++) this._spawnFeverOrb();
        }
      }

      // 更新景深孢子
      for (const b of this.bokeh) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y < -b.r) { b.y = LOGICAL_H + b.r; b.x = Math.random() * LOGICAL_W; }
        if (b.x < -b.r) b.x = LOGICAL_W + b.r;
        if (b.x > LOGICAL_W + b.r) b.x = -b.r;
      }

      // 更新飛行實體（含頂點微懸浮 Apex Focus Hang-Time）
      let aliveCells = 0;
      for (let i = this.entities.length - 1; i >= 0; i--) {
        const ent = this.entities[i];
        if (ent.sliced) {
          this.entities.splice(i, 1);
          continue;
        }
        ent.x += ent.vx * dt;
        ent.y += ent.vy * dt;
        const apexSlow = (ent.kind === 'cell' && Math.abs(ent.vy) < 130)
          ? (this.cryoTimer > 0 ? 0.22 : 0.36)
          : 1.0;
        ent.vy += ent.gravity * apexSlow * dt;
        ent.angle += ent.vAngle * dt;
        ent.wobblePhase += dt * 4.4;

        // 水平柔邊反彈防止飛出畫面
        if (ent.kind === 'cell' || ent.kind === 'bomb') {
          if (ent.x < ent.r + 36) { ent.x = ent.r + 36; ent.vx = Math.abs(ent.vx) * 0.72; }
          if (ent.x > LOGICAL_W - ent.r - 36) { ent.x = LOGICAL_W - ent.r - 36; ent.vx = -Math.abs(ent.vx) * 0.72; }
        }

        if (ent.kind === 'cell' && ent.y < LOGICAL_H + ent.r + 85) {
          aliveCells += 1;
        }
        if (ent.y > LOGICAL_H + ent.r + 120 || ent.x < -120 || ent.x > LOGICAL_W + 120) {
          this.entities.splice(i, 1);
        }
      }

      // 波次中若 4 顆細胞全部落出且沒有排程中生成，通知自動重拋
      if (this.mode === 'wave' && this.pendingSpawns.length === 0 && aliveCells === 0) {
        this._addFloatText(LOGICAL_W / 2, 128, '🔄 重新湧出！看準正解揮刀！', '#7dd3fc', 24);
        this.callbacks.onWaveMissed?.();
      }

      // 更新魔王核
      if (this.boss) {
        const b = this.boss;
        b.pulse += rawDt * 4.2;
        b.recoilX *= 0.84;
        b.recoilY *= 0.84;
        b.hitFlash = Math.max(0, b.hitFlash - rawDt);
        b.x = b.baseX + Math.sin(this.elapsed * 1.8) * 115 + b.recoilX;
        b.y = b.baseY + Math.cos(this.elapsed * 2.7) * 26 + b.recoilY;
        for (let i = b.scars.length - 1; i >= 0; i--) {
          b.scars[i].life -= rawDt;
          if (b.scars[i].life <= 0) b.scars.splice(i, 1);
        }
      }

      // 雙半細胞、粒子、震波環、水漬、刀光、漂浮文字
      for (let i = this.halves.length - 1; i >= 0; i--) {
        const h = this.halves[i];
        h.x += h.vx * rawDt;
        h.y += h.vy * rawDt;
        h.vy += 460 * rawDt;
        h.rot += h.spin * rawDt;
        h.life -= rawDt;
        if (h.life <= 0) this.halves.splice(i, 1);
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * rawDt;
        p.y += p.vy * rawDt;
        p.vy += 320 * rawDt;
        p.life -= rawDt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const rg = this.rings[i];
        rg.life -= rawDt;
        const t = 1 - rg.life / rg.maxLife;
        rg.r = 10 + (rg.maxR - 10) * (1 - Math.pow(1 - t, 3));
        if (rg.life <= 0) this.rings.splice(i, 1);
      }

      for (let i = this.splats.length - 1; i >= 0; i--) {
        this.splats[i].life -= rawDt;
        if (this.splats[i].life <= 0) this.splats.splice(i, 1);
      }

      for (let i = this.slashBeams.length - 1; i >= 0; i--) {
        this.slashBeams[i].life -= rawDt;
        if (this.slashBeams[i].life <= 0) this.slashBeams.splice(i, 1);
      }

      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const ft = this.floatTexts[i];
        ft.y -= 42 * rawDt;
        ft.life -= rawDt;
        if (ft.life <= 0) this.floatTexts.splice(i, 1);
      }

      this.trail = this.trail.filter((pt) => now - pt.t < 190);
    }

    _drawStaticPreview() {
      this._render(performance.now());
    }

    _render(now) {
      const ctx = this.ctx;
      ctx.save();

      if (this.shakeTimer > 0 && !this.reducedMotion) {
        const mag = this.shakePower * (this.shakeTimer / 0.3);
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      // 背景：光學顯微鏡藍寶石載玻片
      if (this.bgReady) {
        ctx.drawImage(this.bgImg, 0, 0, LOGICAL_W, LOGICAL_H);
      } else {
        const grad = ctx.createRadialGradient(LOGICAL_W / 2, LOGICAL_H * 0.44, 40, LOGICAL_W / 2, LOGICAL_H / 2, LOGICAL_W * 0.65);
        grad.addColorStop(0, '#0f4c75');
        grad.addColorStop(1, '#051829');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      // 景深漂浮光泡
      for (const b of this.bokeh) {
        ctx.fillStyle = `hsla(${b.hue}, 90%, 72%, ${b.alpha})`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 凝滯對焦霜藍濾鏡
      if (this.cryoTimer > 0) {
        ctx.fillStyle = 'rgba(103, 232, 249, 0.12)';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.48)';
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, LOGICAL_W - 6, LOGICAL_H - 6);
      }

      // 鏡頭噴汁水漬
      for (const s of this.splats) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, (s.life / s.maxLife) * 0.28);
        ctx.fillStyle = s.color;
        for (const bl of s.blobs) {
          ctx.beginPath();
          ctx.arc(s.x + bl.dx, s.y + bl.dy, bl.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 震波環
      for (const rg of this.rings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, rg.life / rg.maxLife);
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 4 * (rg.life / rg.maxLife) + 1;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 飛行實體
      for (const ent of this.entities) {
        if (!ent.sliced) this._drawEntity(ent);
      }

      // 魔王核
      if (this.boss) this._drawBoss(this.boss);

      // 雙半切面細胞
      for (const h of this.halves) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, h.life / h.maxLife);
        ctx.translate(h.x, h.y);
        ctx.rotate(h.cutAngle + h.rot);
        ctx.fillStyle = h.theme.core;
        ctx.beginPath();
        if (h.dir < 0) ctx.arc(0, 0, h.r, Math.PI, 0, false);
        else ctx.arc(0, 0, h.r, 0, Math.PI, false);
        ctx.closePath();
        ctx.fill();
        // 橫切面細胞質高亮環
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = h.theme.juice;
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillRect(-h.r * 0.85, -1.5, h.r * 1.7, 3);
        ctx.restore();
      }

      // 粒子
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 居合 / 斬擊閃光束
      for (const sb of this.slashBeams) {
        ctx.save();
        const t = sb.life / sb.maxLife;
        ctx.globalAlpha = t;
        ctx.lineCap = 'round';
        ctx.strokeStyle = sb.color;
        ctx.lineWidth = 14 * t;
        ctx.shadowColor = sb.color;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(sb.x1, sb.y1);
        ctx.lineTo(sb.x2, sb.y2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5 * t;
        ctx.stroke();
        ctx.restore();
      }

      // 玩家光刃殘影
      this._drawBladeTrail(now);

      // 浮動文字
      for (const ft of this.floatTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.font = `900 ${ft.size}px system-ui, "Microsoft JhengHei", sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(6, 26, 45, 0.82)';
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // 受傷微紅光
      if (this.redFlash > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${Math.min(0.4, this.redFlash * 0.45)})`;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      ctx.restore();
    }

    _drawEntity(ent) {
      const ctx = this.ctx;

      if (ent.kind === 'bomb') {
        ctx.save();
        ctx.translate(ent.x, ent.y);
        ctx.rotate(ent.angle);
        const pulse = 1 + Math.sin(ent.wobblePhase * 2) * 0.08;
        ctx.scale(pulse, pulse);
        ctx.shadowColor = 'rgba(244, 63, 94, 0.78)';
        ctx.shadowBlur = 18;
        // 刺突病毒棘突
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 3.5;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const ox = Math.cos(a) * ent.r * 1.32;
          const oy = Math.sin(a) * ent.r * 1.32;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * ent.r * 0.72, Math.sin(a) * ent.r * 0.72);
          ctx.lineTo(ox, oy);
          ctx.stroke();
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.arc(ox, oy, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
        const bg = ctx.createRadialGradient(-6, -6, 3, 0, 0, ent.r);
        bg.addColorStop(0, '#475569');
        bg.addColorStop(0.65, '#1e1b4b');
        bg.addColorStop(1, '#0f172a');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(0, 0, ent.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fde047';
        ctx.font = '900 18px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚠', 0, 1);
        ctx.restore();
        return;
      }

      if (ent.kind === 'atp' || ent.kind === 'cryo') {
        const isAtp = ent.kind === 'atp';
        ctx.save();
        ctx.translate(ent.x, ent.y);
        ctx.shadowColor = isAtp ? 'rgba(250, 204, 21, 0.92)' : 'rgba(103, 232, 249, 0.92)';
        ctx.shadowBlur = 20;
        const g = ctx.createRadialGradient(-5, -5, 2, 0, 0, ent.r);
        if (isAtp) {
          g.addColorStop(0, '#fef9c3');
          g.addColorStop(0.7, '#facc15');
          g.addColorStop(1, '#ca8a04');
        } else {
          g.addColorStop(0, '#ecfeff');
          g.addColorStop(0.7, '#22d3ee');
          g.addColorStop(1, '#0e7490');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, ent.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isAtp ? 'ATP' : '❄️', 0, 1);
        ctx.restore();
        return;
      }

      // 軟組織呼吸細胞本體（普通細胞與狂熱球共用）
      const wobble = this.reducedMotion ? 0 : Math.sin(ent.wobblePhase) * 0.055;
      const stretchY = 1 + wobble;
      const stretchX = 1 - wobble;

      ctx.save();
      ctx.translate(ent.x, ent.y);
      ctx.rotate(ent.angle);
      ctx.scale(stretchX, stretchY);
      ctx.shadowColor = ent.theme.glow;
      ctx.shadowBlur = 20;

      const grad = ctx.createRadialGradient(-ent.r * 0.3, -ent.r * 0.32, ent.r * 0.08, 0, 0, ent.r);
      grad.addColorStop(0, ent.theme.juice);
      grad.addColorStop(0.58, ent.theme.core);
      grad.addColorStop(1, ent.theme.deep);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, ent.r, 0, Math.PI * 2);
      ctx.fill();

      // 磷脂質雙層內膜
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.48)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, ent.r * 0.84, 0, Math.PI * 2);
      ctx.stroke();

      // 4 種程序化特色胞器
      this._drawOrganelleIcon(ent.optIdx || 0, ent.r);

      // 玻璃高光反光
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(-ent.r * 0.32, -ent.r * 0.36, ent.r * 0.24, ent.r * 0.11, -0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 答題細胞膠囊標籤（水平不旋轉，永遠清晰在邊界內）
      if (ent.kind === 'cell') {
        ctx.save();
        ctx.font = '800 13px system-ui, "Microsoft JhengHei", sans-serif';
        const textW = ctx.measureText(ent.shortText).width;
        const capW = clamp(textW + 42, 86, 186);
        const capH = 29;
        const capX = clamp(ent.x - capW / 2, 8, LOGICAL_W - capW - 8);
        const capY = clamp(ent.y + ent.r + 6, 8, LOGICAL_H - capH - 6);
        ent.capsuleRect = { x: capX, y: capY, w: capW, h: capH };

        ctx.shadowColor = 'rgba(0,0,0,0.4)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.roundRect(capX, capY, capW, capH, 999);
        ctx.fillStyle = 'rgba(255,255,255,0.96)';
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 2;
        ctx.strokeStyle = ent.theme.rim;
        ctx.stroke();

        // A/B/C/D 圓標
        ctx.fillStyle = ent.theme.rim;
        ctx.beginPath();
        ctx.arc(capX + 15, capY + capH / 2, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '900 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ent.label, capX + 15, capY + capH / 2 + 0.5);

        // 精簡標籤文字
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 13px system-ui, "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(ent.shortText, capX + 30, capY + capH / 2 + 0.5);
        ctx.restore();
      }
    }

    _drawOrganelleIcon(optIdx, r) {
      const ctx = this.ctx;
      ctx.save();
      ctx.globalAlpha = 0.7;
      if (optIdx === 0) {
        // 葉綠體：堆疊類囊體圓盤
        ctx.fillStyle = '#065f46';
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.ellipse(i * 9, i * 4, 7, 4, -0.35, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (optIdx === 1) {
        // 細胞核：雙膜＋發光核仁
        ctx.fillStyle = '#0c4a6e';
        ctx.beginPath();
        ctx.arc(0, 2, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(-2, 0, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
      } else if (optIdx === 2) {
        // 粒線體：內膜脊摺痕
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-r * 0.38, -4);
        ctx.quadraticCurveTo(-r * 0.18, r * 0.25, 0, -4);
        ctx.quadraticCurveTo(r * 0.18, -r * 0.28, r * 0.36, 4);
        ctx.stroke();
      } else {
        // 高基氏體：新月囊腔＋小囊泡
        ctx.strokeStyle = '#4c1d95';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.arc(0, i * 7, r * 0.36 - Math.abs(i) * 4, 0.3, Math.PI - 0.3);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawBoss(b) {
      const ctx = this.ctx;
      const scale = 1 + Math.sin(b.pulse) * 0.04;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(scale, scale);

      // 魔王外環刺突光暈
      ctx.shadowColor = b.hitFlash > 0 ? '#fef08a' : 'rgba(244, 63, 94, 0.8)';
      ctx.shadowBlur = 28;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + this.elapsed * 0.65;
        ctx.strokeStyle = b.hitFlash > 0 ? '#ffffff' : '#fb7185';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * b.r * 0.8, Math.sin(a) * b.r * 0.8);
        ctx.lineTo(Math.cos(a) * b.r * 1.18, Math.sin(a) * b.r * 1.18);
        ctx.stroke();
      }

      const grad = ctx.createRadialGradient(-20, -22, 10, 0, 0, b.r);
      if (b.hitFlash > 0) {
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.6, '#fde047');
        grad.addColorStop(1, '#fb7185');
      } else {
        grad.addColorStop(0, '#fda4af');
        grad.addColorStop(0.45, '#e11d48');
        grad.addColorStop(1, '#4c0519');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffe4e6';
      ctx.stroke();

      // 斬痕特效
      for (const sc of b.scars) {
        ctx.save();
        ctx.rotate(sc.ang);
        ctx.globalAlpha = sc.life / 0.35;
        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(-b.r * 0.9, sc.offset);
        ctx.lineTo(b.r * 0.9, sc.offset);
        ctx.stroke();
        ctx.restore();
      }

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 22px system-ui, "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('👑 魔王核', 0, -10);
      ctx.font = '900 18px system-ui, sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(`HP ${b.hp} / ${b.maxHp}`, 0, 18);
      ctx.restore();
    }

    _drawBladeTrail(now) {
      if (this.trail.length < 2) return;
      const ctx = this.ctx;
      const tier = BLADE_TIERS[this.bladeTier - 1] || BLADE_TIERS[0];
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 1; i < this.trail.length; i++) {
        const age = 1 - (now - this.trail[i].t) / 190;
        if (age <= 0) continue;
        const p0 = this.trail[i - 1];
        const p1 = this.trail[i];

        const outerColor = tier.tier >= 4
          ? `hsla(${(now * 0.45 + i * 24) % 360}, 95%, 64%, ${age * 0.92})`
          : tier.glow.replace(/[\d.]+\)$/, `${(age * 0.88).toFixed(2)})`);

        ctx.strokeStyle = outerColor;
        ctx.lineWidth = Math.max(2, age * (tier.width + this.wideBladeLv * 2));
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        // 熾白內芯刀鋒
        ctx.strokeStyle = `rgba(255,255,255,${age})`;
        ctx.lineWidth = Math.max(1, age * (tier.width * 0.36));
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  global.BioBladeRenderer = BioBladeRenderer;
  global.BIO_BLADE_TIERS = BLADE_TIERS;
  global.BIO_SPECIMEN_THEMES = SPECIMEN_THEMES;
})(window);

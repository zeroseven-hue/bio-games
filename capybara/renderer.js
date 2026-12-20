/**
 * 卡皮巴拉 Go：生物戰力遠征隊 — 60fps HiDPI 繪本戰場渲染引擎 (renderer.js)
 * 支援：
 *  - 繪本厚塗插畫背景 (meadow-expedition-bg.webp) 與無縫動態環境粒子
 *  - 佛系水豚騎士 ＋ 三段坐騎進化（斑點衝鋒小豬 ➔ 翡翠重裝鱷 ➔ 森靈聖光幻獸）
 *  - 頭頂巨大跳動戰力數字（綠字暴漲衝鋒撞飛紅字怪群）
 *  - 4 大生動怪物（晶岩巨像、叢林哥布林矛兵、劇毒孢子菇怪、極地暴雪魔神 Boss）
 *  - Roguelike 技能特效（飛刀連射、連鎖閃電、爆裂隕石火球、青蛙泡泡、翡翠盾格擋、頭頂橘子暴擊）
 */
(function (global) {
  'use strict';

  const LOGICAL_W = 960;
  const LOGICAL_H = 335;
  const GROUND_Y = 266;
  const HERO_HOME_X = 188;
  const INK = '#2b1d14';

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  class CapyRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      this.backdrop = new Image();
      this.backdropReady = false;
      this.backdrop.onload = () => { this.backdropReady = true; };
      this.backdrop.src = 'art/meadow-expedition-bg.webp';

      this.rafId = null;
      this.lastTime = 0;
      this.elapsed = 0;
      this.paused = false;
      this.hitStopTimer = 0;
      this.shakeTimer = 0;
      this.shakeStrength = 0;

      // 英雄狀態
      this.hero = {
        x: HERO_HOME_X,
        y: GROUND_Y,
        mountLevel: 1, // 1: 斑點小豬, 2: 翡翠重裝鱷, 3: 森靈聖光幻獸
        displayPower: 420,
        targetPower: 420,
        powerPop: 0,
        expression: 'chill', // chill | charge | dizzy | happy
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        trotSpeed: 1,
        chargeAura: 0,
        evoTimer: 0
      };

      // 已解鎖技能外觀
      this.skills = {};
      this.shieldCharges = 0;
      this.frogHopPhase = 0;

      // 敵人陣容
      this.monsters = [];

      // 特效與粒子
      this.projectiles = [];
      this.lightnings = [];
      this.particles = [];
      this.floats = [];
      this.rings = [];
      this.dustTimer = 0;

      // 環境裝飾（雲朵、路面小石、飄落花瓣與光點）
      this.laneScroll = 0;
      this.clouds = [
        { x: 140, y: 42, s: 0.9, v: 9 },
        { x: 470, y: 28, s: 1.15, v: 6 },
        { x: 800, y: 50, s: 0.85, v: 11 }
      ];
      this.pebbles = Array.from({ length: 18 }, (_, i) => ({
        x: (i * 63 + Math.random() * 25) % (LOGICAL_W + 80),
        y: GROUND_Y + 8 + Math.random() * 44,
        r: 2 + Math.random() * 3.8,
        c: Math.random() > 0.5 ? '#c6ad82' : '#b89a69'
      }));
      this.motes = Array.from({ length: 16 }, () => ({
        x: Math.random() * LOGICAL_W,
        y: 30 + Math.random() * 210,
        r: 1.8 + Math.random() * 2.6,
        vx: -14 - Math.random() * 16,
        phase: Math.random() * Math.PI * 2,
        isLeaf: Math.random() > 0.65
      }));

      // 當前演出劇本
      this.sequence = null;
      this.onResizeBound = () => this.resize();
      window.addEventListener('resize', this.onResizeBound);
      this.resize();
      this.startLoop();
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(320, rect.width || LOGICAL_W);
      const cssH = Math.max(140, rect.height || LOGICAL_H);
      this.canvas.width = Math.round(cssW * dpr);
      this.canvas.height = Math.round(cssH * dpr);
      this.scaleX = this.canvas.width / LOGICAL_W;
      this.scaleY = this.canvas.height / LOGICAL_H;
    }

    startLoop() {
      if (this.rafId) return;
      this.lastTime = performance.now();
      const tick = (now) => {
        const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
        this.lastTime = now;
        if (!this.paused) {
          this.update(rawDt);
        }
        this.draw();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    setPaused(flag) {
      this.paused = !!flag;
    }

    destroy() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      window.removeEventListener('resize', this.onResizeBound);
    }

    syncSkills(skills, shieldCharges) {
      this.skills = Object.assign({}, skills || {});
      this.shieldCharges = shieldCharges || 0;
    }

    setMountLevel(level, withFx = false) {
      this.hero.mountLevel = clamp(level, 1, 3);
      if (withFx) {
        this.hero.evoTimer = 1.35;
        this.hero.expression = 'happy';
        this.spawnRing(this.hero.x, GROUND_Y - 40, 12, 130, '#facc15', 0.65);
        this.spawnRing(this.hero.x, GROUND_Y - 40, 6, 95, '#4ade80', 0.5);
        for (let i = 0; i < 28; i++) {
          const ang = (Math.PI * 2 * i) / 28 + Math.random() * 0.2;
          const spd = 90 + Math.random() * 190;
          this.particles.push({
            x: this.hero.x,
            y: GROUND_Y - 46,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 60,
            r: 4 + Math.random() * 5,
            color: i % 2 === 0 ? '#fde047' : '#86efac',
            life: 0.75 + Math.random() * 0.4,
            maxLife: 1.15,
            gravity: 220,
            shape: 'star'
          });
        }
        this.addFloat(this.hero.x, GROUND_Y - 125, '✨ 坐騎進化！', '#fef08a', '#78350f', 1.25);
      }
    }

    setHeroPower(power, instant = false) {
      this.hero.targetPower = Math.round(power);
      if (instant) {
        this.hero.displayPower = this.hero.targetPower;
      } else {
        this.hero.powerPop = 1;
      }
    }

    setEncounter(list) {
      // list: [{ type, power, name, isBoss }]
      const count = list.length;
      const basePositions = count === 1 ? [700] : count === 2 ? [625, 770] : [560, 695, 830];
      this.monsters = list.map((m, idx) => {
        const targetX = basePositions[idx] || (560 + idx * 125);
        return {
          type: m.type || 'golem',
          name: m.name || '怪獸',
          power: Math.round(m.power || 500),
          maxPower: Math.round(m.power || 500),
          isBoss: !!m.isBoss,
          x: targetX + 260,
          targetX,
          y: GROUND_Y,
          vx: 0,
          vy: 0,
          rot: 0,
          vrot: 0,
          scale: m.isBoss ? 1.24 : 1,
          alive: true,
          defeated: false,
          hitFlash: 0,
          phase: Math.random() * Math.PI * 2,
          entering: true
        };
      });
      this.hero.x = HERO_HOME_X;
      this.hero.rotation = 0;
      this.hero.expression = 'chill';
    }

    triggerWaveAdvance(duration = 0.7) {
      this.hero.trotSpeed = 3.2;
      this.addFloat(LOGICAL_W * 0.5, 62, '前進下一天 »', '#fef08a', '#14532d', 1.05);
      setTimeout(() => {
        if (!this.sequence) this.hero.trotSpeed = 1;
      }, duration * 1000);
    }

    playCorrectSequence(opts) {
      // opts: { skillIds: [], isCrit, powerGain, newPower, damagePerMonster, onComplete }
      const { skillIds = [], isCrit = false, powerGain = 160, newPower, onComplete } = opts || {};
      this.hero.expression = 'charge';
      this.hero.chargeAura = 1;
      this.hero.trotSpeed = 2.4;
      this.setHeroPower(newPower, false);

      this.addFloat(
        this.hero.x,
        GROUND_Y - 142,
        isCrit ? `💥 橘子暴擊 +${powerGain}!` : `⚡ +${powerGain}`,
        isCrit ? '#fde047' : '#86efac',
        '#14532d',
        isCrit ? 1.32 : 1.12
      );

      this.sequence = {
        kind: 'correct',
        t: 0,
        skillIds: skillIds.slice(),
        skillsFired: false,
        smashedIds: new Set(),
        done: false,
        onComplete
      };
    }

    playWrongSequence(opts) {
      const { blockedByShield = false, onComplete } = opts || {};
      this.hero.expression = 'charge';
      this.sequence = {
        kind: 'wrong',
        t: 0,
        blockedByShield,
        clanged: false,
        done: false,
        onComplete
      };
    }

    update(dt) {
      this.elapsed += dt;

      if (this.hitStopTimer > 0) {
        this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
        return;
      }

      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      }

      // 數字滾動
      if (this.hero.displayPower !== this.hero.targetPower) {
        const diff = this.hero.targetPower - this.hero.displayPower;
        const step = Math.sign(diff) * Math.max(1, Math.abs(diff) * Math.min(1, dt * 10));
        if (Math.abs(step) >= Math.abs(diff)) this.hero.displayPower = this.hero.targetPower;
        else this.hero.displayPower += step;
      }

      this.hero.powerPop = Math.max(0, this.hero.powerPop - dt * 2.4);
      this.hero.evoTimer = Math.max(0, this.hero.evoTimer - dt);
      this.hero.chargeAura = lerp(this.hero.chargeAura, this.sequence?.kind === 'correct' ? 1 : 0, dt * 5);
      this.frogHopPhase += dt * (this.hero.trotSpeed > 1.5 ? 9 : 4.2);

      // 環境捲動
      const envSpeed = this.hero.trotSpeed * (this.sequence?.kind === 'correct' ? 1.8 : 1);
      this.laneScroll = (this.laneScroll + dt * 42 * envSpeed) % 120;

      for (const c of this.clouds) {
        c.x -= c.v * dt * (0.7 + envSpeed * 0.2);
        if (c.x < -120) c.x = LOGICAL_W + 120;
      }

      for (const p of this.pebbles) {
        p.x -= dt * 36 * envSpeed;
        if (p.x < -30) {
          p.x = LOGICAL_W + 30 + Math.random() * 40;
          p.y = GROUND_Y + 8 + Math.random() * 44;
        }
      }

      for (const m of this.motes) {
        m.x += m.vx * dt * (0.8 + envSpeed * 0.25);
        m.y += Math.sin(this.elapsed * 2 + m.phase) * 14 * dt;
        if (m.x < -20) {
          m.x = LOGICAL_W + 20;
          m.y = 30 + Math.random() * 210;
        }
      }

      // 跑步揚塵
      this.dustTimer -= dt * envSpeed;
      if (this.dustTimer <= 0 && this.hero.expression !== 'dizzy') {
        this.dustTimer = 0.24;
        this.particles.push({
          x: this.hero.x - 28,
          y: GROUND_Y - 4,
          vx: -38 - Math.random() * 25,
          vy: -14 - Math.random() * 18,
          r: 5 + Math.random() * 5,
          color: 'rgba(235, 217, 179, 0.85)',
          life: 0.45,
          maxLife: 0.45,
          gravity: -15,
          shape: 'circle'
        });
      }

      // 怪物進場與受擊擊飛
      for (const mon of this.monsters) {
        mon.phase += dt * 3.8;
        if (mon.hitFlash > 0) mon.hitFlash = Math.max(0, mon.hitFlash - dt * 5);

        if (mon.entering) {
          mon.x = lerp(mon.x, mon.targetX, Math.min(1, dt * 6.5));
          if (Math.abs(mon.x - mon.targetX) < 2) {
            mon.x = mon.targetX;
            mon.entering = false;
          }
        }

        if (mon.defeated) {
          mon.x += mon.vx * dt;
          mon.y += mon.vy * dt;
          mon.vy += 680 * dt;
          mon.rot += mon.vrot * dt;
          if (mon.y > LOGICAL_H + 140) {
            mon.alive = false;
          }
        }
      }

      // 演出劇本更新
      if (this.sequence) {
        this.updateSequence(dt);
      } else {
        this.hero.x = lerp(this.hero.x, HERO_HOME_X, Math.min(1, dt * 8));
        this.hero.rotation = lerp(this.hero.rotation, 0, Math.min(1, dt * 10));
        this.hero.scaleX = lerp(this.hero.scaleX, 1, Math.min(1, dt * 10));
        this.hero.scaleY = lerp(this.hero.scaleY, 1, Math.min(1, dt * 10));
      }

      // 投射物更新（飛刀、火球、青蛙泡泡）
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.t += dt;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.vy += (pr.gravity || 0) * dt;
        pr.rot += (pr.vrot || 0) * dt;

        if (pr.target && !pr.hit && Math.hypot(pr.x - pr.target.x, pr.y - (pr.target.y - 44)) < 42) {
          pr.hit = true;
          pr.target.hitFlash = 1;
          this.spawnHitBurst(pr.x, pr.y, pr.burstColor || '#fde047', pr.kind === 'fireball' ? 16 : 8);
          if (pr.kind === 'fireball') {
            this.spawnRing(pr.x, pr.y, 10, 74, '#fb923c', 0.35);
            this.shake(0.18, 6);
          }
          if (pr.dmgText) {
            this.addFloat(pr.target.x, pr.target.y - 88, pr.dmgText, pr.burstColor || '#fef08a', '#451a03', 1.0);
          }
          this.projectiles.splice(i, 1);
          continue;
        }
        if (pr.t > pr.life || pr.x > LOGICAL_W + 80) {
          this.projectiles.splice(i, 1);
        }
      }

      // 閃電更新
      for (let i = this.lightnings.length - 1; i >= 0; i--) {
        this.lightnings[i].life -= dt;
        if (this.lightnings[i].life <= 0) this.lightnings.splice(i, 1);
      }

      // 光環更新
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const rg = this.rings[i];
        rg.t += dt;
        if (rg.t >= rg.duration) this.rings.splice(i, 1);
      }

      // 粒子更新
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += (p.gravity || 0) * dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      // 浮動文字更新
      for (let i = this.floats.length - 1; i >= 0; i--) {
        const f = this.floats[i];
        f.life -= dt;
        f.y += f.vy * dt;
        f.vy *= 0.94;
        if (f.life <= 0) this.floats.splice(i, 1);
      }
    }

    updateSequence(dt) {
      const seq = this.sequence;
      seq.t += dt;

      if (seq.kind === 'correct') {
        // 0.00 ~ 0.34s：蓄力暴漲 ＋ 齊射所有解鎖的 Roguelike 技能特效
        if (!seq.skillsFired && seq.t >= 0.14) {
          seq.skillsFired = true;
          this.fireSkillVolley(seq.skillIds);
        }

        const chargeStart = seq.skillIds.length > 0 ? 0.38 : 0.22;
        const chargeEnd = chargeStart + 0.54;
        const returnEnd = chargeEnd + 0.42;

        if (seq.t < chargeStart) {
          const p = seq.t / chargeStart;
          this.hero.x = HERO_HOME_X - Math.sin(p * Math.PI * 0.5) * 24;
          this.hero.scaleX = 1 + Math.sin(p * Math.PI) * 0.14;
          this.hero.scaleY = 1 - Math.sin(p * Math.PI) * 0.1;
        } else if (seq.t <= chargeEnd) {
          const p = easeInOutQuad((seq.t - chargeStart) / (chargeEnd - chargeStart));
          this.hero.x = lerp(HERO_HOME_X - 24, 860, p);
          this.hero.rotation = -0.08 * Math.sin(p * Math.PI);
          this.hero.scaleX = 1.09;
          this.hero.scaleY = 0.93;

          // 撞飛沿途每隻怪物！
          this.monsters.forEach((mon, idx) => {
            if (!seq.smashedIds.has(idx) && !mon.defeated && this.hero.x >= mon.x - 46) {
              seq.smashedIds.add(idx);
              mon.defeated = true;
              mon.hitFlash = 1;
              mon.vx = 360 + Math.random() * 190;
              mon.vy = -290 - Math.random() * 130;
              mon.vrot = (Math.random() > 0.5 ? 1 : -1) * (8 + Math.random() * 6);
              if (!this.reducedMotion) this.hitStopTimer = 0.036;
              this.shake(0.22, mon.isBoss ? 11 : 7);
              this.spawnRing(mon.x, mon.y - 44, 14, mon.isBoss ? 115 : 80, '#fde047', 0.36);
              this.spawnHitBurst(mon.x, mon.y - 44, '#fb923c', 18);
              this.addFloat(
                mon.x,
                mon.y - 110,
                `💥 -${Math.max(mon.power, Math.round(this.hero.targetPower * (0.9 + Math.random() * 0.25)))}`,
                '#fde047',
                '#7f1d1d',
                mon.isBoss ? 1.45 : 1.18
              );
            }
          });
        } else if (seq.t <= returnEnd) {
          const p = easeOutCubic((seq.t - chargeEnd) / (returnEnd - chargeEnd));
          this.hero.x = lerp(860, HERO_HOME_X, p);
          this.hero.rotation = 0;
          this.hero.scaleX = 1;
          this.hero.scaleY = 1;
          this.hero.expression = 'happy';
        } else if (!seq.done) {
          seq.done = true;
          this.hero.trotSpeed = 1;
          this.hero.expression = 'chill';
          const cb = seq.onComplete;
          this.sequence = null;
          if (typeof cb === 'function') cb();
        }
      } else if (seq.kind === 'wrong') {
        const rushEnd = 0.32;
        const bounceEnd = 0.85;
        const settleEnd = 1.2;
        const lead = this.monsters.find(m => !m.defeated) || { x: 560, y: GROUND_Y };

        if (seq.t < rushEnd) {
          const p = easeInOutQuad(seq.t / rushEnd);
          this.hero.x = lerp(HERO_HOME_X, lead.x - 95, p);
          this.hero.rotation = -0.05;
        } else if (seq.t < bounceEnd) {
          if (!seq.clanged) {
            seq.clanged = true;
            this.shake(0.24, 8);
            if (seq.blockedByShield) {
              this.spawnRing(this.hero.x + 28, GROUND_Y - 46, 12, 92, '#34d399', 0.45);
              this.spawnHitBurst(this.hero.x + 30, GROUND_Y - 46, '#6ee7b7', 14);
              this.addFloat(this.hero.x + 20, GROUND_Y - 125, '🛡️ 翡翠盾格擋！', '#6ee7b7', '#064e3b', 1.25);
            } else {
              this.spawnRing(this.hero.x + 34, GROUND_Y - 46, 10, 74, '#f87171', 0.38);
              this.spawnHitBurst(this.hero.x + 34, GROUND_Y - 46, '#fca5a5', 14);
              this.addFloat(this.hero.x + 24, GROUND_Y - 125, '噹！戰力不足！', '#fecaca', '#7f1d1d', 1.2);
            }
            this.hero.expression = 'dizzy';
          }
          const p = easeOutBack((seq.t - rushEnd) / (bounceEnd - rushEnd));
          this.hero.x = lerp(lead.x - 95, HERO_HOME_X - 18, clamp(p, 0, 1));
          this.hero.rotation = Math.sin(p * Math.PI) * 0.24;
        } else if (seq.t < settleEnd) {
          const p = (seq.t - bounceEnd) / (settleEnd - bounceEnd);
          this.hero.x = lerp(HERO_HOME_X - 18, HERO_HOME_X, p);
          this.hero.rotation = lerp(this.hero.rotation, 0, p);
        } else if (!seq.done) {
          seq.done = true;
          this.hero.expression = 'chill';
          const cb = seq.onComplete;
          this.sequence = null;
          if (typeof cb === 'function') cb();
        }
      }
    }

    fireSkillVolley(skillIds) {
      const alive = this.monsters.filter(m => !m.defeated);
      if (!alive.length) return;
      const hx = this.hero.x + 28;
      const hy = GROUND_Y - 62;

      if (skillIds.includes('dagger')) {
        alive.forEach((mon, idx) => {
          for (let k = 0; k < 2; k++) {
            const dx = mon.x - hx;
            const dy = (mon.y - 44 - k * 14) - hy;
            const time = 0.22 + idx * 0.05 + k * 0.04;
            this.projectiles.push({
              kind: 'dagger',
              x: hx,
              y: hy - k * 10,
              vx: dx / time,
              vy: dy / time,
              rot: 0,
              vrot: 18,
              life: 0.7,
              t: 0,
              target: mon,
              burstColor: '#4ade80',
              dmgText: k === 0 ? '飛刀!' : ''
            });
          }
        });
      }

      if (skillIds.includes('lightning')) {
        alive.forEach((mon) => {
          this.lightnings.push({
            x1: mon.x + (Math.random() - 0.5) * 30,
            y1: 0,
            x2: mon.x,
            y2: mon.y - 48,
            life: 0.36,
            maxLife: 0.36
          });
          mon.hitFlash = 0.9;
          this.addFloat(mon.x, mon.y - 98, '⚡ 狂雷!', '#fef08a', '#1e3a8a', 0.98);
        });
        this.shake(0.16, 4);
      }

      if (skillIds.includes('fireball')) {
        alive.forEach((mon, idx) => {
          const sx = mon.x - 160;
          const sy = -20 - idx * 25;
          const time = 0.26 + idx * 0.05;
          this.projectiles.push({
            kind: 'fireball',
            x: sx,
            y: sy,
            vx: (mon.x - sx) / time,
            vy: (mon.y - 42 - sy) / time,
            rot: 0,
            vrot: 10,
            life: 0.65,
            t: 0,
            target: mon,
            burstColor: '#fb923c',
            dmgText: '🔥 火球!'
          });
        });
      }

      if (skillIds.includes('frog')) {
        const target = alive[0];
        const fx = this.hero.x + 56;
        const fy = GROUND_Y - 26;
        const time = 0.26;
        this.projectiles.push({
          kind: 'bubble',
          x: fx,
          y: fy,
          vx: (target.x - fx) / time,
          vy: (target.y - 48 - fy) / time,
          rot: 0,
          vrot: 4,
          life: 0.65,
          t: 0,
          target,
          burstColor: '#38bdf8',
          dmgText: '🐸 呱!'
        });
      }
    }

    shake(duration, strength) {
      if (this.reducedMotion) return;
      this.shakeTimer = Math.max(this.shakeTimer, duration);
      this.shakeStrength = Math.max(this.shakeStrength, strength);
    }

    spawnRing(x, y, rStart, rEnd, color, duration) {
      this.rings.push({ x, y, rStart, rEnd, color, t: 0, duration });
    }

    spawnHitBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 190;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 65,
          r: 3 + Math.random() * 5,
          color: i % 3 === 0 ? '#ffffff' : color,
          life: 0.35 + Math.random() * 0.28,
          maxLife: 0.63,
          gravity: 340,
          shape: i % 2 === 0 ? 'star' : 'circle'
        });
      }
    }

    addFloat(x, y, text, fill, stroke, scale = 1) {
      this.floats.push({
        x,
        y,
        vy: -54,
        text,
        fill,
        stroke,
        scale,
        life: 1.05,
        maxLife: 1.05
      });
    }

    // ========================================================================
    // 繪圖總入口
    // ========================================================================
    draw() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.scaleX, this.scaleY);

      if (this.shakeTimer > 0 && !this.reducedMotion) {
        const sx = (Math.random() - 0.5) * this.shakeStrength * 2;
        const sy = (Math.random() - 0.5) * this.shakeStrength * 2;
        ctx.translate(sx, sy);
      }

      this.drawBackdrop(ctx);
      this.drawMotes(ctx);
      this.drawLaneDetails(ctx);

      // 怪物
      for (const mon of this.monsters) {
        if (!mon.alive) continue;
        this.drawMonster(ctx, mon);
      }

      // 英雄與坐騎
      this.drawHeroAndMount(ctx);

      // 青蛙王子夥伴
      if (this.skills.frog > 0) {
        this.drawFrogCompanion(ctx, this.hero.x + 56, GROUND_Y + 4 - Math.abs(Math.sin(this.frogHopPhase)) * 18);
      }

      // 特效層
      this.drawRings(ctx);
      this.drawLightnings(ctx);
      this.drawProjectiles(ctx);
      this.drawParticles(ctx);
      this.drawFloats(ctx);

      ctx.restore();
    }

    drawBackdrop(ctx) {
      if (this.backdropReady) {
        const driftX = Math.sin(this.elapsed * 0.25) * 6;
        ctx.drawImage(this.backdrop, -10 + driftX, -4, LOGICAL_W + 20, LOGICAL_H + 8);
      } else {
        const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
        sky.addColorStop(0, '#7dd3fc');
        sky.addColorStop(0.65, '#bbf7d0');
        sky.addColorStop(1, '#86efac');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, LOGICAL_W, GROUND_Y);

        ctx.fillStyle = '#ead5ac';
        ctx.fillRect(0, GROUND_Y - 38, LOGICAL_W, LOGICAL_H - GROUND_Y + 38);
      }

      // 漂浮可愛繪本白雲
      ctx.save();
      ctx.globalAlpha = 0.55;
      for (const c of this.clouds) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(c.x, c.y, 20 * c.s, 0, Math.PI * 2);
        ctx.arc(c.x + 22 * c.s, c.y - 8 * c.s, 24 * c.s, 0, Math.PI * 2);
        ctx.arc(c.x + 48 * c.s, c.y + 2 * c.s, 17 * c.s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawLaneDetails(ctx) {
      // 滾動路面小石子增強奔跑感
      for (const p of this.pebbles) {
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.r * 1.4, p.r * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // 衝鋒速度線
      if (this.sequence?.kind === 'correct') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        for (let i = 0; i < 8; i++) {
          const lx = ((i * 155 - this.elapsed * 950) % (LOGICAL_W + 160) + LOGICAL_W + 160) % (LOGICAL_W + 160) - 80;
          const ly = 135 + (i % 4) * 44;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx + 72, ly);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    drawMotes(ctx) {
      ctx.save();
      for (const m of this.motes) {
        ctx.fillStyle = m.isLeaf ? 'rgba(74, 222, 128, 0.68)' : 'rgba(254, 249, 195, 0.72)';
        ctx.beginPath();
        if (m.isLeaf) {
          ctx.ellipse(m.x, m.y, m.r * 1.7, m.r * 0.85, Math.sin(this.elapsed * 2 + m.phase) * 0.8, 0, Math.PI * 2);
        } else {
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      ctx.restore();
    }

    // 繪製英雄與 3 段進化坐騎
    drawHeroAndMount(ctx) {
      const h = this.hero;
      const bob = Math.abs(Math.sin(this.elapsed * 7.5 * h.trotSpeed)) * (h.expression === 'dizzy' ? 2 : 6);

      ctx.save();
      ctx.translate(h.x, h.y);

      // 落地柔和陰影
      ctx.fillStyle = 'rgba(43, 29, 20, 0.26)';
      ctx.beginPath();
      ctx.ellipse(0, 6, h.mountLevel === 3 ? 62 : h.mountLevel === 2 ? 56 : 44, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // 進化光柱
      if (h.evoTimer > 0) {
        const a = clamp(h.evoTimer / 1.35, 0, 1);
        const grad = ctx.createLinearGradient(0, -240, 0, 10);
        grad.addColorStop(0, `rgba(254, 240, 138, 0)`);
        grad.addColorStop(0.5, `rgba(254, 240, 138, ${a * 0.7})`);
        grad.addColorStop(1, `rgba(74, 222, 128, ${a * 0.6})`);
        ctx.fillStyle = grad;
        ctx.fillRect(-58, -240, 116, 250);
      }

      // 衝鋒金色氣場
      if (h.chargeAura > 0.05) {
        ctx.save();
        ctx.globalAlpha = h.chargeAura * 0.52;
        const aura = ctx.createRadialGradient(0, -48, 12, 0, -48, 86);
        aura.addColorStop(0, '#fef08a');
        aura.addColorStop(0.55, '#4ade80');
        aura.addColorStop(1, 'rgba(74,222,128,0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, -48, 86, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.translate(0, -bob);
      ctx.rotate(h.rotation);
      ctx.scale(h.scaleX, h.scaleY);

      // 坐騎層
      if (h.mountLevel === 1) {
        this.drawPigMount(ctx);
        ctx.save();
        ctx.translate(-2, -52);
        this.drawCapybaraRider(ctx);
        ctx.restore();
      } else if (h.mountLevel === 2) {
        this.drawGatorMount(ctx);
        ctx.save();
        ctx.translate(-4, -56);
        this.drawCapybaraRider(ctx);
        ctx.restore();
      } else {
        this.drawQilinMount(ctx);
        ctx.save();
        ctx.translate(-2, -66);
        this.drawCapybaraRider(ctx);
        ctx.restore();
      }

      // 翡翠護盾光罩
      if (this.shieldCharges > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.85)';
        ctx.fillStyle = 'rgba(167, 243, 208, 0.18)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(2, -54, 68, 66, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();

      // 頭頂超大綠色戰力數字（截圖一經典亮點！）
      const powerY = h.y - (h.mountLevel === 3 ? 156 : h.mountLevel === 2 ? 144 : 138) - bob * 0.4;
      const popScale = 1 + h.powerPop * 0.28 + (h.chargeAura * 0.1);
      this.drawPowerNumber(ctx, h.x, powerY, Math.round(h.displayPower), '#22c55e', '#14532d', popScale, '⚡');
    }

    drawPigMount(ctx) {
      const legSwing = Math.sin(this.elapsed * 15 * this.hero.trotSpeed) * 7;
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = INK;
      ctx.lineJoin = 'round';

      // 後腿與前腿
      ctx.fillStyle = '#f9a8d4';
      [[-20 + legSwing, -10], [18 - legSwing, -10]].forEach(([lx, ly]) => {
        ctx.beginPath();
        ctx.roundRect(lx - 6, ly, 12, 16, 5);
        ctx.fill();
        ctx.stroke();
      });

      // 捲捲尾巴
      ctx.beginPath();
      ctx.moveTo(-36, -34);
      ctx.quadraticCurveTo(-50, -40, -44, -27);
      ctx.stroke();

      // 圓滾滾粉紅豬身
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.ellipse(0, -30, 38, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 可愛棕色斑點
      ctx.fillStyle = '#9d5c52';
      ctx.beginPath();
      ctx.ellipse(-12, -33, 12, 10, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(8, -28, 5, 0, Math.PI * 2);
      ctx.fill();

      // 小耳與豬鼻子
      ctx.fillStyle = '#f9a8d4';
      ctx.beginPath();
      ctx.ellipse(22, -52, 8, 6, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(38, -26, 9, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(36, -28, 2, 0, Math.PI * 2);
      ctx.arc(41, -28, 2, 0, Math.PI * 2);
      ctx.fill();

      // 帥氣酷眉眼睛
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(25, -36, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(26.5, -36, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(19, -43);
      ctx.lineTo(31, -39);
      ctx.stroke();
    }

    drawGatorMount(ctx) {
      const legSwing = Math.sin(this.elapsed * 14 * this.hero.trotSpeed) * 7;
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = INK;
      ctx.lineJoin = 'round';

      // 甩動長尾
      const tailWag = Math.sin(this.elapsed * 7) * 5;
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.moveTo(-36, -24);
      ctx.quadraticCurveTo(-66, -28 + tailWag, -78, -16 + tailWag);
      ctx.quadraticCurveTo(-58, -10 + tailWag, -34, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 腿
      ctx.fillStyle = '#15803d';
      [[-20 + legSwing, -10], [20 - legSwing, -10]].forEach(([lx, ly]) => {
        ctx.beginPath();
        ctx.roundRect(lx - 7, ly, 14, 16, 5);
        ctx.fill();
        ctx.stroke();
      });

      // 翡翠重裝身軀
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(2, -26, 46, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 淺黃肚皮
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(6, -16, 36, 8, 0, 0, Math.PI);
      ctx.fill();

      // 金色鞍墊
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.roundRect(-20, -45, 36, 14, 6);
      ctx.fill();
      ctx.stroke();

      // 鱷魚頭與鋸齒牙
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.roundRect(28, -42, 34, 24, 10);
      ctx.fill();
      ctx.stroke();

      // 白牙
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(39 + i * 7, -21);
        ctx.lineTo(42.5 + i * 7, -14);
        ctx.lineTo(46 + i * 7, -21);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // 眼睛
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(38, -36, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(40, -36, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    drawQilinMount(ctx) {
      const legSwing = Math.sin(this.elapsed * 16 * this.hero.trotSpeed) * 9;
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = INK;
      ctx.lineJoin = 'round';

      // 聖光背圈
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, -48, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 金色鬃尾
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(-36, -38);
      ctx.quadraticCurveTo(-68, -56, -62, -26);
      ctx.quadraticCurveTo(-50, -18, -34, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 修長幻獸腿
      ctx.fillStyle = '#fefce8';
      [[-24 + legSwing, -22], [18 - legSwing, -22]].forEach(([lx, ly]) => {
        ctx.beginPath();
        ctx.roundRect(lx - 6, ly, 12, 26, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(lx - 6, ly + 19, 12, 7);
        ctx.fillStyle = '#fefce8';
      });

      // 聖光白玉身軀
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.ellipse(0, -34, 44, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 翠綠肩甲與金紋
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.roundRect(-20, -56, 38, 16, 7);
      ctx.fill();
      ctx.stroke();

      // 幻獸頭頸
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.ellipse(34, -50, 20, 16, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 發光金鹿角
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(28, -62);
      ctx.lineTo(18, -86);
      ctx.moveTo(22, -74);
      ctx.lineTo(31, -82);
      ctx.moveTo(38, -62);
      ctx.lineTo(44, -88);
      ctx.moveTo(41, -74);
      ctx.lineTo(52, -78);
      ctx.stroke();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(40, -52, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    drawCapybaraRider(ctx) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.lineJoin = 'round';

      // 飄動紅橘圍巾尾
      const scarfWave = Math.sin(this.elapsed * 10 * this.hero.trotSpeed) * 5;
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.moveTo(-10, -4);
      ctx.quadraticCurveTo(-30, -10 + scarfWave, -38, 4 + scarfWave);
      ctx.quadraticCurveTo(-24, 12 + scarfWave, -8, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 水豚圓滾身體
      ctx.fillStyle = '#b47b4e';
      ctx.beginPath();
      ctx.ellipse(0, -12, 20, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 圍巾領圈
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.roundRect(-17, -10, 34, 10, 5);
      ctx.fill();
      ctx.stroke();

      // 水豚方圓大頭
      ctx.fillStyle = '#c28b5b';
      ctx.beginPath();
      ctx.roundRect(-18, -46, 40, 34, 16);
      ctx.fill();
      ctx.stroke();

      // 深棕大鼻頭
      ctx.fillStyle = '#7c4d2b';
      ctx.beginPath();
      ctx.ellipse(18, -28, 7, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // 可愛耳朵
      ctx.fillStyle = '#9c663d';
      ctx.beginPath();
      ctx.ellipse(-10, -46, 5, 7, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 腮紅
      ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
      ctx.beginPath();
      ctx.ellipse(6, -24, 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // 表情（佛系半閉眼 / 衝鋒閃亮眼 / 暈眩 ><）
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      if (this.hero.expression === 'dizzy') {
        ctx.moveTo(4, -35); ctx.lineTo(10, -29);
        ctx.moveTo(10, -35); ctx.lineTo(4, -29);
      } else if (this.hero.expression === 'charge') {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(7, -32, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.moveTo(2, -32);
        ctx.quadraticCurveTo(7, -35, 12, -32);
      }
      ctx.stroke();

      // 森林葉子探險帽
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.ellipse(2, -46, 26, 7, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.moveTo(-16, -47);
      ctx.quadraticCurveTo(2, -74, 18, -47);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 頭頂小橘子（解鎖「頭頂橘子禪意」或視覺亮點：未解鎖顯示迷你芽葉，解鎖顯示發光大橘子！）
      if (this.skills.tangerine > 0) {
        ctx.save();
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(2, -68, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.beginPath();
        ctx.arc(2, -68, 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.ellipse(7, -77, 5, 2.5, -0.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.ellipse(6, -65, 5, 2.8, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    drawFrogCompanion(ctx, x, y) {
      ctx.save();
      ctx.translate(x, y);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = INK;

      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.ellipse(0, -14, 16, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.ellipse(2, -9, 10, 6, 0, 0, Math.PI);
      ctx.fill();

      // 眼睛
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(5, -24, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(6.5, -24, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // 迷你金皇冠
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-6, -26);
      ctx.lineTo(-4, -36);
      ctx.lineTo(0, -30);
      ctx.lineTo(4, -36);
      ctx.lineTo(6, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 繪製 4 大怪物
    drawMonster(ctx, mon) {
      const bob = mon.defeated ? 0 : Math.abs(Math.sin(mon.phase)) * 5;
      ctx.save();
      ctx.translate(mon.x, mon.y);

      if (!mon.defeated) {
        ctx.fillStyle = 'rgba(43, 29, 20, 0.24)';
        ctx.beginPath();
        ctx.ellipse(0, 6, mon.isBoss ? 48 : 34, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.translate(0, -bob);
      ctx.rotate(mon.rot);
      ctx.scale(mon.scale, mon.scale);

      if (mon.type === 'golem') this.drawGolem(ctx);
      else if (mon.type === 'goblin') this.drawGoblin(ctx);
      else if (mon.type === 'shroom') this.drawShroom(ctx);
      else this.drawYetiBoss(ctx);

      if (mon.hitFlash > 0.1) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = `rgba(255,255,255,${mon.hitFlash * 0.6})`;
        ctx.fillRect(-70, -130, 140, 150);
        ctx.restore();
      }

      ctx.restore();

      // 頭頂醒目紅色戰力數字（截圖一經典視覺！）
      if (!mon.defeated) {
        const yOff = mon.isBoss ? 142 : 112;
        this.drawPowerNumber(ctx, mon.x, mon.y - yOff - bob * 0.4, mon.power, '#ef4444', '#450a0a', mon.isBoss ? 1.24 : 1.0, mon.isBoss ? '👑' : '');
      }
    }

    drawGolem(ctx) {
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = INK;
      ctx.lineJoin = 'round';

      // 背部發光黃晶鰭（呼應截圖一晶岩巨像）
      const fins = [-0.75, -0.35, 0.05, 0.45, 0.85];
      fins.forEach((ang, i) => {
        ctx.save();
        ctx.translate(0, -48);
        ctx.rotate(ang);
        ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#fde047';
        ctx.beginPath();
        ctx.moveTo(-7, -26);
        ctx.lineTo(-11, -50);
        ctx.lineTo(11, -50);
        ctx.lineTo(7, -26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // 岩塊身體
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.roundRect(-28, -74, 56, 56, 14);
      ctx.fill();
      ctx.stroke();

      // 雙拳
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.roundRect(-40, -52, 18, 28, 8);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(22, -52, 18, 28, 8);
      ctx.fill();
      ctx.stroke();

      // 雙腳
      ctx.fillRect(-20, -20, 14, 18);
      ctx.strokeRect(-20, -20, 14, 18);
      ctx.fillRect(6, -20, 14, 18);
      ctx.strokeRect(6, -20, 14, 18);

      // 黃色發光眼＋逗趣嘴
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-15, -56, 10, 6);
      ctx.fillRect(5, -56, 10, 6);
      ctx.beginPath();
      ctx.moveTo(-12, -38);
      ctx.lineTo(12, -38);
      ctx.stroke();
    }

    drawGoblin(ctx) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.lineJoin = 'round';

      // 長矛（呼應截圖二哥布林矛兵）
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-48, -32);
      ctx.lineTo(26, -32);
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-58, -32);
      ctx.lineTo(-42, -40);
      ctx.lineTo(-42, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 身體
      ctx.fillStyle = '#65a30d';
      ctx.beginPath();
      ctx.roundRect(-20, -46, 40, 34, 10);
      ctx.fill();
      ctx.stroke();

      // 頭與紅頭帶
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.arc(0, -62, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 紅頭帶
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-21, -72, 42, 8);
      ctx.strokeRect(-21, -72, 42, 8);

      // 尖耳朵
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.moveTo(18, -64); ctx.lineTo(36, -70); ctx.lineTo(20, -54); ctx.closePath(); ctx.fill(); ctx.stroke();

      // 眼睛
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(-8, -58, 4.5, 0, Math.PI * 2);
      ctx.arc(8, -58, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    drawShroom(ctx) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;

      // 菌柄
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.roundRect(-18, -42, 36, 38, 12);
      ctx.fill();
      ctx.stroke();

      // 鮮豔菇傘
      ctx.fillStyle = '#9333ea';
      ctx.beginPath();
      ctx.arc(0, -44, 34, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 孢子斑點
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(-14, -56, 6, 0, Math.PI * 2);
      ctx.arc(6, -64, 5, 0, Math.PI * 2);
      ctx.arc(18, -52, 5.5, 0, Math.PI * 2);
      ctx.fill();

      // 嘟嘴眼睛
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-8, -28, 3.5, 0, Math.PI * 2);
      ctx.arc(8, -28, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    drawYetiBoss(ctx) {
      ctx.lineWidth = 3.4;
      ctx.strokeStyle = INK;
      ctx.lineJoin = 'round';

      // 毛茸茸雪白大身軀（呼應截圖二暴雪魔神 Boss）
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(-38, -88, 76, 80, 28);
      ctx.fill();
      ctx.stroke();

      // 紫霜巨臂
      ctx.fillStyle = '#c4b5fd';
      ctx.beginPath();
      ctx.roundRect(-56, -68, 24, 50, 12);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(32, -68, 24, 50, 12);
      ctx.fill();
      ctx.stroke();

      // 橘紅大角
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(-22, -84); ctx.quadraticCurveTo(-40, -106, -16, -102); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(22, -84); ctx.quadraticCurveTo(40, -106, 16, -102); ctx.closePath(); ctx.fill(); ctx.stroke();

      // Boss 金皇冠
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-16, -86);
      ctx.lineTo(-12, -106);
      ctx.lineTo(0, -96);
      ctx.lineTo(12, -106);
      ctx.lineTo(16, -86);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 表情
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(-18, -66); ctx.lineTo(-8, -58); ctx.moveTo(-8, -66); ctx.lineTo(-18, -58);
      ctx.moveTo(8, -66); ctx.lineTo(18, -58); ctx.moveTo(18, -66); ctx.lineTo(8, -58);
      ctx.stroke();
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.ellipse(0, -48, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    drawPowerNumber(ctx, x, y, value, fill, stroke, scale = 1, prefix = '') {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.font = '900 28px system-ui, -apple-system, "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = prefix ? `${prefix}${value}` : `${value}`;
      ctx.lineWidth = 7;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = stroke;
      ctx.strokeText(label, 0, 0);
      ctx.fillStyle = fill;
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }

    drawRings(ctx) {
      for (const rg of this.rings) {
        const p = rg.t / rg.duration;
        const r = lerp(rg.rStart, rg.rEnd, easeOutCubic(p));
        ctx.save();
        ctx.globalAlpha = 1 - p;
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 6 * (1 - p) + 1.5;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawLightnings(ctx) {
      for (const lt of this.lightnings) {
        const a = clamp(lt.life / lt.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 7;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(lt.x1, lt.y1);
        const segs = 5;
        for (let i = 1; i < segs; i++) {
          const t = i / segs;
          ctx.lineTo(lerp(lt.x1, lt.x2, t) + (Math.random() - 0.5) * 32, lerp(lt.y1, lt.y2, t));
        }
        ctx.lineTo(lt.x2, lt.y2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.8;
        ctx.stroke();
        ctx.restore();
      }
    }

    drawProjectiles(ctx) {
      for (const pr of this.projectiles) {
        ctx.save();
        ctx.translate(pr.x, pr.y);
        ctx.rotate(pr.rot);
        if (pr.kind === 'dagger') {
          ctx.fillStyle = '#4ade80';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(16, 0);
          ctx.lineTo(-10, -7);
          ctx.lineTo(-6, 0);
          ctx.lineTo(-10, 7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (pr.kind === 'fireball') {
          const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 20);
          g.addColorStop(0, '#fef08a');
          g.addColorStop(0.5, '#f97316');
          g.addColorStop(1, 'rgba(220, 38, 38, 0.2)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, 20, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#7dd3fc';
          ctx.strokeStyle = '#0369a1';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(-4, -4, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    drawParticles(ctx) {
      for (const p of this.particles) {
        const a = clamp(p.life / p.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        if (p.shape === 'star') {
          ctx.translate(p.x, p.y);
          ctx.beginPath();
          for (let i = 0; i < 4; i++) {
            const ang = (Math.PI / 2) * i;
            ctx.lineTo(Math.cos(ang) * p.r * 1.4, Math.sin(ang) * p.r * 1.4);
            ctx.lineTo(Math.cos(ang + Math.PI / 4) * p.r * 0.55, Math.sin(ang + Math.PI / 4) * p.r * 0.55);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (0.4 + a * 0.6), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    drawFloats(ctx) {
      for (const f of this.floats) {
        const a = clamp(f.life / (f.maxLife * 0.6), 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(f.x, f.y);
        ctx.scale(f.scale, f.scale);
        ctx.font = '900 22px system-ui, -apple-system, "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = f.stroke;
        ctx.strokeText(f.text, 0, 0);
        ctx.fillStyle = f.fill;
        ctx.fillText(f.text, 0, 0);
        ctx.restore();
      }
    }
  }

  global.CapyRenderer = CapyRenderer;
})(window);

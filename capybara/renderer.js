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

  function brush(c,ink){
    c.lineJoin=c.lineCap='round';
    function paint(p,f,w=2.4,s=ink){
      if(f){c.fillStyle=f;c.fill(p)}
      if(w){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
    }
    return {
      path:(d,...a)=>paint(new Path2D(d),...a),
      oval(x,y,r,h,f,w=0,t=0){const p=new Path2D();p.ellipse(x,y,r,h,t,0,Math.PI*2);paint(p,f,w)},
      grad(y,b,...colors){const g=c.createLinearGradient(0,y,0,b);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
    }
  }
  function contact(c,r){
    c.save();c.translate(0,5);c.scale(r,12);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'#52301d80');g.addColorStop(.65,'#77422244');g.addColorStop(1,'#77422200');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }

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
      this.stride = 0;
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
      const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2);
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
      this.stride = ((this.stride || 0) + dt * (this.hero.trotSpeed > 1.5 ? 14 : 5.5)) % (Math.PI*2);
      this.frogHopPhase += dt * (this.hero.trotSpeed > 1.5 ? 9 : 4.2);

      // 環境捲動
      const envSpeed = this.hero.trotSpeed * (this.sequence?.kind === 'correct' ? 1.8 : 1);
      this.laneScroll = (this.laneScroll + dt * 42 * envSpeed) % 120;

      for (const c of this.clouds) {
        c.x -= c.v * dt * (0.7 + envSpeed * 0.2);
        if (c.x < -120) c.x = LOGICAL_W + 120;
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

      this.drawBackdrop(ctx);
      this.drawGround(ctx);
      if (this.shakeTimer > 0 && !this.reducedMotion) {
        const sx = (Math.random() - 0.5) * this.shakeStrength * 2;
        const sy = (Math.random() - 0.5) * this.shakeStrength * 2;
        ctx.translate(sx, sy);
      }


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
        const driftX = 0;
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

    drawGround(ctx) {

      for (const p of this.pebbles) {
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.r * 1.4, p.r * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawLaneDetails(ctx){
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
    get lift(){ return Math.min(1.24,Math.max(1,this.scaleX/this.scaleY)); }
    drawHeroAndMount(ctx) {
      const h = this.hero;
      const bob = Math.abs(Math.sin(this.stride || 0)) * (h.expression === "charge" ? 6 : 3);

      ctx.save();
      ctx.translate(h.x, h.y);

      // 落地柔和陰影
      contact(ctx,44+h.mountLevel*12);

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

      this.drawWake(ctx,h);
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
      ctx.scale(h.scaleX*Math.min(1,Math.max(.78,this.scaleY/this.scaleX*1.14)), h.scaleY*this.lift);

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
      const powerY = h.y - (h.mountLevel === 3 ? 156 : h.mountLevel === 2 ? 144 : 138)*this.lift - bob * 0.4;
      const popScale = 1 + h.powerPop * 0.28 + (h.chargeAura * 0.1);
      this.drawPowerNumber(ctx, h.x, powerY, Math.round(h.displayPower), '#adffbc', '#0a4631', popScale, '⚡');
    }

    drawPigMount(c) {
      const {path:p,oval:o,grad:g}=brush(c,'#542f32');
      const a=this.stride, run=this.hero.expression==='charge';
      c.save();
      c.translate(-34,-30);c.rotate(.22*Math.sin(a));
      p('M0 0 Q-16 -1 -12 -10 C-8 -17 -3 -4 -12 -6 Q-19 -8 -18 -3',null,3);
      c.restore();
      for(const side of [-1,1])for(const x of [-21,21]){
        const t=a+(side*x<0?Math.PI:0);
        c.save();c.translate(x+side*4,-16);c.rotate(Math.sin(t)*(run?.8:.42));
        c.translate(0,-Math.max(0,Math.cos(t))*6);
        p('M-6 0 L-6 13 Q0 18 6 13 L6 0Z',side<0?'#bf6b77':'#ffafae');
        p('M-5 10 L5 10 5 13 Q0 16 -5 13Z','#653740',0);c.restore()
      }
      o(-3,-31,38,22,g(-51,-10,'#fff0cc','#ffb9a8','#e47c83'),2.6);
      o(-24,-31,8,6,'#b65e55');o(-14,-24,3,3,'#c46a60');
      p('M-25 -49 Q-18 -29 6 -36 L12 -51Z','#17685d');
      p('M-21 -45 Q-12 -34 5 -39',null,2,'#ffce59');
      c.save();c.translate(30,-34);c.rotate(.055*Math.sin(a*2));
      o(0,0,22,19,g(-19,19,'#ffe4ca','#ffb4a5','#ee8691'),2.5);
      p('M-14 -12 Q-27 -33 -6 -24 Q7 -18 -14 -12Z','#f28d92');
      o(4,-4,3.2,4,'#422028');o(5,-5,1.2,1.5,'white');o(-2,4,5,3,'#f17978');
      o(18,5,11,9,'#ff94a6',2.3);for(const x of [15,22])o(x,5,1.6,2.8,'#813946');
      p('M-9 10 Q-4 14 1 10',null,1.7);c.restore()
    }

    drawGatorMount(c) {
      const {path:p,oval:o,grad:g}=brush(c,'#103e40'),a=this.stride;
      const jade=g(-55,-8,'#b8f689','#39b985','#10605e');
      c.save();c.translate(-30,-30);c.rotate(.16*Math.sin(a));
      p('M8 14 Q-39 19 -66 -20 Q-34 -4 8 -14Z',jade);
      p('M-48 -13 L-40 -22 -32 -10 -24 -22 -14 -10Z','#ffcd5a');c.restore();
      for(const s of [-1,1])for(const x of [-28,32]){
        c.save();c.translate(x+6*s,-21);c.rotate(.52*Math.sin(a+s*x/18));
        p('M-9 0 L-8 19 Q-5 23 15 20 L9 12 7 0Z',s===1?'#228b70':'#164e50');
        p('M0 19 L4 13 9 19 10 14 15 19Z','#fff2ac',1.5);c.restore()
      }
      o(-1,-32,49,24,jade,3);p('M-38 -21 Q-4 -4 49 -23 Q17 3 -38 -21Z','#ffe49a',1.6);
      for(let x=-36;x<=18;x+=18){
        c.save();c.translate(x,-45);
        p('M-9 0 L0 -17 10 0 7 13 0 20 -8 12Z','#176061');
        p('M-7 0 L0 -14 7 0 0 8Z','#ffbd39',1.5);
        p('M0 -12 V6 L-6 0Z','#fff2a1',0);c.restore()
      }
      c.save();c.translate(45,-40);c.rotate(.05*Math.sin(2*a));
      p('M-22 6 Q-22 -24 -3 -20 L13 -8 Q43 -14 42 1 Q42 20 6 20 Q-17 20 -22 6Z',jade,3);
      p('M-8 6 Q11 11 41 3 Q36 21 6 19Z','#fff1ad',2);
      p('M0 8 L5 15 9 9 M23 8 L28 14 31 6','#fff',1.5);
      o(1,-6,7,7,'#ffdc61',2);o(3,-6,2,5,'#123334');o(33,-4,3,2,'#14524b');
      p('M-23 -9 L-13 -25 7 -21 15 -10 -8 -14 -17 0Z','#196b63');
      p('M-20 -10 L-11 -19 11 -12',null,3,'#ffd463');c.restore()
    }

    drawQilinMount(c) {
      const {path:p,oval:o,grad:g}=brush(c,'#283754'),a=this.stride;
      const pearl=g(-62,-14,'#fffbea','#ecfff9','#8bcad7'),gold='#ffc44c';
      c.save();c.translate(-32,-40);c.rotate(.16*Math.sin(a));
      p('M5 2 C-28 -46 -44 7 -75 -14 Q-65 6 -48 6 L-64 13 Q-43 24 -21 12 L-33 23 Q-5 23 5 2Z',g(-19,24,'#ffed99','#57e6cb','#5166c4'));
      p('M0 1 Q-14 -10 -39 6',null,3,'#fffee0');c.restore();
      for(const s of [-1,1])for(const x of [-25,24]){
        c.save();c.translate(x+5*s,-32);c.rotate(.62*Math.sin(a+s*x/15));
        p('M-8 0 L-6 18 -4 30 7 30 5 17 11 0Z',s>0?'#edfffe':'#719cb3');
        p('M-6 22 L6 21 12 30 -6 31Z','#364569');p('M-6 20 H6',null,4,gold);c.restore()
      }
      o(0,-43,41,24,pearl,3);
      p('M-27 -58 L18 -58 13 -38 -5 -27 -23 -38Z','#344c86');
      p('M-22 -43 L-5 -32 12 -43',null,3,gold);
      c.save();c.translate(-20,-46);c.rotate(.17*Math.sin(a));
      p('M7 0 Q-21 -36 -63 -43 Q-56 -27 -39 -21 L-52 -21 Q-43 -8 -28 -6 L-37 -3 Q-17 11 7 0Z',g(-44,8,'#fff6ae','#fff','#74d6db'));
      p('M-49 -35 L-13 -12 M-39 -16 L-17 -6',null,2,'#71a6bd');c.restore();
      c.save();c.translate(40,-65);c.rotate(.08*Math.cos(a*2));
      p('M-14 31 Q-24 4 -11 -24 L-6 -44 6 -28 24 -21 36 2 Q32 15 17 11 L7 7 2 28Z',pearl,3);
      p('M0 -26 Q-25 -38 -24 -5 L-31 15 -14 7 -19 23 Q-4 19 -5 -11Z',g(-32,20,'#ffda64','#31d9bf','#4f60b7'));
      p('M11 -21 L33 -52 24 -16Z',gold);p('M16 -22 L29 -43',null,2,'#fff8ca');
      p('M4 -17 L17 -11 9 -6Z','#163c58',1);o(12,-11,2,2,'#78fff8');o(29,2,2,1.6,'#45637a');
      p('M-11 17 L0 23 9 12',null,4,gold);o(0,23,6,8,'#26cdb9',2);o(-1,20,2,3,'white');c.restore()
    }

    drawCapybaraRider(c) {
      const {path:p,oval:o,grad:g}=brush(c,'#45271d');
      const a=this.stride,e=this.hero.expression;
      c.save();c.rotate(e==='charge'?.21:e==='dizzy'?-.17:.038*Math.sin(a));
      c.translate(0,1.6*Math.cos(2*a));
      const fur=g(-52,-12,'#ffe0a1','#d69252','#a85a31');
      o(-3,-7,19,15,'#ab6036',2.6);
      c.save();c.translate(-15,-13);c.rotate(.12*Math.sin(2*a));
      p('M0 0 Q-14 -6 -36 5 L-29 7 -33 13 Q-18 5 0 9Z','#e74a24');
      p('M-26 3 L-24 8',null,3,'#ffbd40');c.restore();
      p('M-20 -18 Q-6 -9 18 -16 L17 -7 Q-2 1 -21 -8Z','#ff632b');
      o(8,-6,4,4,'#ffce51',1.3);
      o(-6,2,10,6,'#d68a43',2,-.25);
      p('M-22 -27 Q-23 -52 -3 -53 Q14 -55 20 -36 C35 -17 14 -12 -4 -13 Q-22 -13 -22 -27Z',fur,2.8);
      o(17,-25,11,9,'#874625');o(22,-31,6,4,'#42251d');o(21,-32,2,1,'#be9275');
      p('M13 -23 Q16 -19 21 -22',null,1.7);
      o(-6,-23,5,2.8,'#f18c6e');
      if(e==='dizzy')p('M-5 -36 L4 -28 M4 -36 L-5 -28',null,2.6);
      else if(e==='charge')p('M-6 -36 L4 -32 -4 -30',null,2.5);
      else if(e==='happy'||this.elapsed%3.4<.15)p('M-5 -30 Q0 -36 5 -30',null,2.4);
      else {o(0,-32,3,3.8,'#392018');o(1,-33,1.2,1.3,'white')}
      c.save();c.translate(-3,-45);c.rotate(-.08+.04*Math.sin(a));
      p('M-28 1 Q-16 -11 -6 -12 Q6 -21 27 1 Q7 7 -28 1Z',g(-14,4,'#c1ed67','#449d52','#186840'));
      p('M-19 0 Q-7 -8 6 -10 M-4 -6 L-3 1',null,1.7,'#e1f999');
      p('M-3 -11 Q-5 -18 3 -19',null,2.5,'#35582c');
      c.restore();o(-17,-41,5,5,'#a35832',2);o(-17,-41,2,2,'#592f20');c.restore()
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
        contact(ctx,mon.isBoss?65:51);
      }

      ctx.translate(0, -bob);
      ctx.rotate(mon.rot);
      ctx.scale(mon.scale*Math.min(1,Math.max(.78,this.scaleY/this.scaleX*1.14)), mon.scale*this.lift);

      if (mon.type === 'golem') this.drawGolem(ctx,mon);
      else if (mon.type === 'goblin') this.drawGoblin(ctx,mon);
      else if (mon.type === 'shroom') this.drawShroom(ctx,mon);
      else this.drawYetiBoss(ctx,mon);

      if (mon.hitFlash > 0.1) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = `rgba(255,255,255,${mon.hitFlash * 0.6})`;
        const glow=ctx.createRadialGradient(0,-50,1,0,-50,62);
        glow.addColorStop(0,'rgba(255,251,188,'+mon.hitFlash*.78+')');glow.addColorStop(1,'rgba(255,228,99,0)');
        ctx.fillStyle=glow;ctx.fillRect(-64,-114,128,128);
        ctx.restore();
      }

      ctx.restore();

      // 頭頂醒目紅色戰力數字（截圖一經典視覺！）
      if (!mon.defeated) {
        const yOff = mon.isBoss ? 176 : 118;
        this.drawPowerNumber(ctx, mon.x, mon.y - yOff*this.lift - bob * 0.4, mon.power, '#ffb4a0', '#641921', mon.isBoss ? 1.24 : 1.0, mon.isBoss ? '👑' : '');
      }
    }

    drawGolem(c,mon) {
      const {path:p,oval:o,grad:g}=brush(c,'#252b40'),a=mon.phase;
      const rock=g(-73,-21,'#e1e8ed','#8b9cb5','#495873');
      for(const s of [-1,1]){
        c.save();c.translate(15*s,-23-Math.max(0,s*Math.sin(a))*4);
        p('M-9 0 H8 L11 18 7 22 H-12 L-14 15 -9 10Z','#50617a');
        p('M-11 14 L-6 10 H7 L9 16 H-11Z','#9daec4',0);c.restore()
      }
      c.save();c.translate(0,2*Math.sin(a));
      for(let i=-2;i<=2;i++){
        c.save();c.translate(0,-46);c.rotate(.42*i);
        const h=51-4*Math.abs(i);
        p('M-10 -20 L-9 -39 0 -'+h+' 10 -38 9 -20Z','#ffba22');
        p('M0 -'+(h-2)+' L0 -24 -8 -38Z','#fffbaa',0);
        p('M0 -24 L9 -38 8 -23Z','#de7113',0);c.restore()
      }
      p('M-32 -56 L-22 -73 16 -73 31 -61 29 -30 17 -18 -17 -18 -30 -30Z',rock,3);
      p('M-30 -56 L-22 -71 16 -71 25 -63 -17 -63Z','#f5f5ea',0);
      p('M17 -62 L29 -59 27 -31 17 -22Z','#566885',0);
      p('M-29 -54 L-20 -58 17 -55 13 -40 -21 -40Z','#263044',1.8);
      c.save();c.shadowColor='#ffb421';c.shadowBlur=6;
      p('M-25 -53 L-13 -50 -14 -45 -24 -46Z M-6 -50 L9 -53 6 -46 -5 -45Z','#fff883',0);c.restore();
      p('M-13 -35 L-5 -27 3 -35 -5 -39Z','#ffcd36',2);
      p('M2 -72 L-3 -65 2 -61 M20 -36 L25 -40',null,2);
      for(const s of [-1,1]){
        c.save();c.translate(32*s,-38+s*5*Math.sin(a));c.rotate(.13*s*Math.cos(a));
        p('M-13 -10 L-6 -17 7 -17 14 -9 14 10 7 17 -8 17 -14 9Z',g(-17,17,'#cdd9e6','#8799b4','#43516d'),2.8);
        p('M-11 -9 L-5 -15 6 -15 10 -9Z','#e9eff6',0);
        p('M-11 3 H11',null,3,'#ffbf3d');
        p('M-5 10 V15 M3 10 V15',null,1.6);c.restore()
      }
      c.restore()
    }

    drawGoblin(c,mon){
      const {path:p,oval:o,grad:g}=brush(c,'#202842');
      const steel=g(-90,-38,'#bcf9fc','#488cb8','#2d416e');
      for(const s of [-1,1]){
        c.save();c.translate(s*11,-18);c.rotate(.38*s*Math.sin(mon.phase));
        p('M-6 0 H6 L8 16 H-12 L-11 10Z','#314268');c.restore()
      }
      p('M-16 -49 L15 -46 29 -8 7 -14 -16 -8Z','#8745b5');
      p('M-19 -44 Q-2 -55 17 -43 L14 -15 -16 -15Z',steel);
      p('M-17 -36 L-3 -28 15 -37',null,3,'#ffd56c');
      c.save();c.translate(-22,-29);c.rotate(.12*Math.sin(mon.phase));
      p('M-15 0 H48',null,5);p('M-37 0 L-14 -10 -8 0 -14 10Z','#79edff');p('M-33 0 H-12',null,2,'#fff');
      o(0,0,8,9,steel,2);c.restore();
      p('M-20 -67 L-38 -76 -23 -58 Q-23 -35 6 -42 L21 -55 40 -78 19 -70Z','#99ca55');
      p('M-24 -64 Q-21 -94 2 -91 Q23 -89 24 -64Z',steel);
      p('M-25 -68 H23 L25 -59 -24 -62Z','#48518a');
      p('M-6 -68 L-1 -78 5 -68 -1 -59Z','#ffce54');
      p('M-19 -59 L-7 -55 -12 -51 -19 -53Z M0 -55 L13 -59 10 -52 4 -51Z','#fffcd0',1.6)
    }
    drawShroom(c,mon){
      const {path:p,oval:o,grad:g}=brush(c,'#352451');
      for(const s of [-1,1])o(11*s,-7,10,6,'#7761ba',2);
      c.save();c.translate(0,Math.sin(mon.phase)*3);
      o(0,-28,23,24,g(-46,-6,'#bea2ed','#fff4df','#ffc9ac'),2.6);
      for(const s of [-1,1]){o(-3+s*8,-28,3.4,5,'#382554');o(-4+s*8,-30,1.4,1.5,'white');o(-2+s*15,-21,4,2,'#ff989d')}
      p('M-39 -42 Q-34 -87 -4 -85 Q34 -87 40 -42 Q2 -29 -39 -42Z',g(-86,-36,'#e8a3ff','#995be2','#423788'),3);
      p('M-37 -44 Q-20 -52 0 -44 Q20 -52 38 -44 Q10 -29 -37 -44Z','#8ff2f8',1.6);
      for(const x of [-22,19])o(x,-59,7,9,'#ffdf88',0,.35);
      p('M-12 -75 L-2 -98 9 -76 -2 -64Z','#78f7ff');p('M-9 -75 L-2 -92 V-68Z','white',0);c.restore()
    }
    drawYetiBoss(c,mon) {
      const {path:p,oval:o,grad:g}=brush(c,'#202747');
      const king=mon.name==='極地暴雪魔神',a=mon.phase;
      const ice=g(-110,-22,'#ffffff','#b4eeff','#5584be');
      const gem=king?'#e78aff':'#54faff',metal=king?'#ffce62':'#91eeff';
      const armor=g(-82,-14,king?'#8f66e1':'#508fcf','#334679','#182547');
      for(const s of [-1,1]){
        c.save();c.scale(s,1);c.translate(17,-19);
        p('M-12 -7 H11 L18 14 13 18 H-16 L-18 11Z',armor);
        p('M-14 15 L-10 5 -4 15 2 6 6 15 11 7 15 15Z',ice,1.4);c.restore()
      }
      c.save();c.translate(0,2*Math.sin(a));
      if(king){
        c.save();c.translate(0,-66);c.rotate(.15*Math.sin(a));
        c.strokeStyle='#9c78ee';c.lineWidth=2;c.beginPath();c.arc(0,0,51,0,Math.PI*2);c.stroke();
        for(let i=0;i<12;i++){c.rotate(Math.PI/6);p('M0 -59 L4 -51 0 -45 -4 -51Z',gem,1.2)}
        c.restore()
      }
      p('M-32 -72 L-42 -43 -26 -12 -15 -20 0 -10 15 -20 26 -12 41 -43 28 -77Z',armor,3);
      p('M-34 -62 L-28 -33 -20 -41 0 -19 20 -41 28 -33 34 -62Z',ice);
      p('M-14 -40 L0 -51 14 -40 0 -24Z',metal);
      p('M-9 -40 L0 -47 9 -40 0 -29Z',gem,1.6);p('M-7 -40 L0 -45 V-34Z','#fff',0);
      for(const s of [-1,1]){
        c.save();c.scale(s,1);c.translate(39,-54+5*s*Math.sin(a));c.rotate(.1*Math.cos(a));
        p('M-12 -11 L5 -40 8 -23 22 -31 17 -10 25 -5 16 6 -12 0Z',ice);
        p('M-15 -6 L-6 -18 12 -14 23 -2 18 10 -12 13Z',armor);
        p('M-10 6 L17 4',null,4,metal);
        p('M-12 11 L14 7 22 23 14 34 -11 32 -17 21Z',ice,3);
        p('M-10 20 L-6 30 M0 19 L3 30 M10 17 L13 29',null,2,'#456699');
        c.restore()
      }
      p('M-32 -77 L-20 -98 0 -104 22 -98 33 -78 28 -57 17 -62 12 -49 0 -56 -12 -49 -16 -60 -31 -54Z',ice,3);
      for(const s of [-1,1]){
        c.save();c.scale(s,1);
        p('M20 -84 Q46 -82 44 -111 Q34 -94 21 -99Z',king?goldTone():ice);
        p('M29 -96 L33 -88',null,2,'#59678c');c.restore()
      }
      function goldTone(){return g(-111,-85,'#fff3a3','#ffa833')}
      p('M-24 -80 L-11 -89 16 -87 24 -76 16 -61 -15 -61Z','#1d294e');
      c.save();c.shadowBlur=8;c.shadowColor=gem;
      p('M-21 -79 L-6 -74 -10 -70 -19 -72Z M1 -74 L17 -80 14 -72 5 -70Z',gem,0);c.restore();
      p('M-15 -65 L-10 -55 -6 -65 M1 -65 L5 -55 10 -65','#fff',1.5);
      if(king){
        p('M-24 -88 L-30 -112 -12 -100 0 -122 12 -100 30 -112 24 -88 0 -82Z',goldTone());
        p('M-8 -98 L0 -111 8 -98 0 -87Z',gem,2);
        p('M-5 -98 L0 -106 V-94Z','white',0)
      }
      c.restore()
    }

    drawWake(c,h){
      if(this.reducedMotion || h.chargeAura<.1 || h.expression!=='charge')return;
      const hue=['','#ff922f','#18dc98','#55dfff'][h.mountLevel];
      c.save();c.globalAlpha=h.chargeAura;
      for(let i=0;i<6;i++){
        c.save();c.translate(-12,-16-i*15);
        const len=110+55*Math.sin(i*8+this.elapsed*15)+h.mountLevel*20;
        const trail=c.createLinearGradient(-len,0,0,0);
        trail.addColorStop(0,hue+'00');trail.addColorStop(.7,hue);trail.addColorStop(1,'#fff6b1');
        c.fillStyle=trail;c.beginPath();c.moveTo(-len,7);c.quadraticCurveTo(-50,-9,5,-6);c.lineTo(0,7);c.fill();
        c.restore()
      }
      c.translate(h.mountLevel===1?42:65,-51);
      c.rotate(-.24);c.shadowBlur=9;c.shadowColor=hue;
      const {path:p}=brush(c,hue);
      p('M-11 -63 Q65 0 -16 61 Q41 1 -11 -63Z','#fff9cb',3);
      p('M13 -42 Q54 0 13 38',null,2,'#fff');c.restore()
    }

    drawPowerNumber(ctx, x, y, value, fill, stroke, scale = 1, prefix = '') {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale*.93, scale*this.lift);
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
        if(!this.reducedMotion && rg.color==='#fde047'){
          ctx.save();ctx.translate(rg.x,rg.y);ctx.rotate(-.25);
          const {path:ray}=brush(ctx,'#ff9622');
          for(let i=0;i<12;i++){
            ctx.rotate(Math.PI/6);ctx.save();ctx.scale(r/80,(i%2?1:1.55)*r/80);
            ray('M-6 -47 L0 -97 6 -47 0 -23Z','#fffac0',2);ctx.restore()
          }
          ctx.scale(1.2,.4);ctx.strokeStyle='white';ctx.lineWidth=3;
          const ring=new Path2D();ring.arc(0,0,r*1.25,0,Math.PI*2);ctx.stroke(ring);ctx.restore()
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    drawLightnings(ctx) {
      for (const lt of this.lightnings) {
        const a = clamp(lt.life / lt.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.shadowColor='#665aff';ctx.shadowBlur=this.reducedMotion?0:11;
        ctx.strokeStyle='#6385ff';ctx.lineWidth=10;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(lt.x1, lt.y1);
        const segs = 5;
        for (let i = 1; i < segs; i++) {
          const t = i / segs;
          ctx.lineTo(lerp(lt.x1, lt.x2, t) + (Math.random() - 0.5) * 32, lerp(lt.y1, lt.y2, t));
        }
        ctx.lineTo(lt.x2, lt.y2);
        ctx.stroke();ctx.shadowBlur=0;ctx.lineWidth=5;ctx.strokeStyle='#ffe658';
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
        if(!this.reducedMotion){
          ctx.save();ctx.rotate(Math.atan2(pr.vy,pr.vx));
          const fire=pr.kind==='fireball',hue=fire?'#ff6316':pr.kind==='dagger'?'#17df98':'#4bbaff';
          const trail=ctx.createLinearGradient(-86,0,0,0);
          trail.addColorStop(0,hue+'00');trail.addColorStop(.65,hue);trail.addColorStop(1,'#ffffd0');
          const {path:p}=brush(ctx,hue);ctx.scale(fire?1:.74,fire?1:.55);
          p('M-88 -13 L-49 -7 -66 -19 Q-28 -11 0 -15 L2 14 Q-56 14 -80 22 L-43 5Z',trail,0);
          p('M-55 1 L0 -7 V7Z','#fff8bd',0);ctx.restore()
        }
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
      const shown=new Set();
      for (const f of this.floats) {
        const slot=['飛刀!','⚡ 狂雷!','🔥 火球!','🐸 呱!'].indexOf(f.text);
        if(slot>=0 && shown.has(slot))continue;
        shown.add(slot);
        const a = clamp(f.life / (f.maxLife * 0.6), 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        if(slot>=0)ctx.translate(310+slot*122,LOGICAL_H-14);else ctx.translate(f.x,f.y);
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

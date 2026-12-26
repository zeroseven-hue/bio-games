/**
 * 合成大生物：微觀演化培養皿 — 60fps 零 CDN 軟膠物理與 3D 琉璃生物渲染引擎 (renderer.js)
 * 特色：
 *  - 8 Sub-step 專屬圓球與圓角玻璃培養皿物理求解器（防抖動、彈性阻尼、角動量滾動）
 *  - 10 階 3D 次表面透光琉璃軟膠生物（無死板粗黑外框，具備月牙果凍高光、靈動跟隨雙眼與立體特徵部位）
 *  - 90ms 磁吸擠壓融合動畫 ＋ 40ms Hit-stop 頓幀 ＋ 琉璃水滴粒子與同心水波環
 *  - 光學折射瞄準線 ＋ 落點預覽虛影 ＋ 「✨ 可進化」金色共鳴預判光圈
 *  - 滿溢 3 秒自動觸發「🌪️ 緊急離心減壓」，不中斷老師派發的剩餘考題
 */
(function (global) {
  'use strict';

  const WORLD_W = 440;
  const WORLD_H = 540;
  const LEFT_X = 12;
  const RIGHT_X = 428;
  const FLOOR_Y = 528;
  const CORNER_R = 32;
  const DROP_Y = 44;
  const DANGER_Y = 92;
  const DANGER_LIMIT_SEC = 3.0;
  const SUBSTEPS = 8;

  const CREATURES = [
    { tier: 0, name: '草履蟲',   emoji: '🦠', r: 20, top: '#a7f3d0', mid: '#34d399', deep: '#047857', rim: '#ecfdf5', points: 20 },
    { tier: 1, name: '變形蟲',   emoji: '🫧', r: 26, top: '#bae6fd', mid: '#38bdf8', deep: '#0369a1', rim: '#f0f9ff', points: 45 },
    { tier: 2, name: '海月水母', emoji: '🪼', r: 33, top: '#e9d5ff', mid: '#a855f7', deep: '#6b21a8', rim: '#faf5ff', points: 85 },
    { tier: 3, name: '小丑魚',   emoji: '🐠', r: 40, top: '#fed7aa', mid: '#fb923c', deep: '#c2410c', rim: '#fff7ed', points: 140 },
    { tier: 4, name: '翡翠樹蛙', emoji: '🐸', r: 48, top: '#d9f99d', mid: '#84cc16', deep: '#3f6212', rim: '#f7fee7', points: 220 },
    { tier: 5, name: '七彩變色龍', emoji: '🦎', r: 57, top: '#99f6e4', mid: '#14b8a6', deep: '#0f766e', rim: '#f0fdfa', points: 340 },
    { tier: 6, name: '國王企鵝', emoji: '🐧', r: 66, top: '#94a3b8', mid: '#334155', deep: '#0f172a', rim: '#e2e8f0', points: 500 },
    { tier: 7, name: '綠蠵龜',   emoji: '🐢', r: 76, top: '#86efac', mid: '#16a34a', deep: '#14532d', rim: '#dcfce7', points: 720 },
    { tier: 8, name: '大白鯊',   emoji: '🦈', r: 87, top: '#93c5fd', mid: '#2563eb', deep: '#1e3a8a', rim: '#eff6ff', points: 1050 },
    { tier: 9, name: '海洋藍鯨', emoji: '🐳', r: 99, top: '#60a5fa', mid: '#1d4ed8', deep: '#172554', rim: '#dbeafe', points: 1600 }
  ];

  const HABITATS = [
    {
      id: 'morning',
      name: '晨光顯微培養皿',
      icon: '🧫',
      tint: 'rgba(224, 242, 254, 0.24)',
      caustic: 'rgba(255, 255, 255, 0.42)',
      bubble: 'rgba(56, 189, 248, 0.28)'
    },
    {
      id: 'coral',
      name: '淺海珊瑚潮間帶',
      icon: '🪸',
      tint: 'rgba(167, 243, 208, 0.22)',
      caustic: 'rgba(254, 249, 195, 0.36)',
      bubble: 'rgba(45, 212, 191, 0.30)'
    },
    {
      id: 'rainforest',
      name: '翡翠雨林生態缸',
      icon: '🌿',
      tint: 'rgba(187, 247, 208, 0.28)',
      caustic: 'rgba(217, 249, 157, 0.32)',
      bubble: 'rgba(22, 163, 74, 0.26)'
    },
    {
      id: 'whalebay',
      name: '蔚藍深洋鯨歌灣',
      icon: '🐋',
      tint: 'rgba(191, 219, 254, 0.32)',
      caustic: 'rgba(186, 230, 253, 0.44)',
      bubble: 'rgba(59, 130, 246, 0.32)'
    }
  ];

  global.BIOSUIKA_CREATURES = CREATURES;
  global.BIOSUIKA_HABITATS = HABITATS;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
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

  function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
  }

  /**
   * 繪製單顆 3D 琉璃軟膠生物球（可用於主畫布、預覽膠囊、結算勳章）
   */
  function drawCreatureArt(ctx, tier, r, opts = {}) {
    const {
      time = 0,
      expr = 'idle',
      isRainbow = false,
      isGolden = false,
      lookX = 0,
      lookY = 0,
      alpha = 1
    } = opts;

    ctx.save();
    ctx.globalAlpha = alpha;

    // 黃金 ATP 呼吸外光環
    if (isGolden && !isRainbow) {
      const pulse = 1 + Math.sin(time * 7) * 0.06;
      const gHalo = ctx.createRadialGradient(0, 0, r * 0.72, 0, 0, r * 1.24 * pulse);
      gHalo.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
      gHalo.addColorStop(0.65, 'rgba(245, 158, 11, 0.25)');
      gHalo.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = gHalo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.24 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // 萬能幹細胞七彩流光球
    if (isRainbow) {
      const hue = (time * 95) % 360;
      const halo = ctx.createRadialGradient(0, 0, r * 0.65, 0, 0, r * 1.28);
      halo.addColorStop(0, `hsla(${hue}, 95%, 70%, 0.45)`);
      halo.addColorStop(1, `hsla(${(hue + 140) % 360}, 95%, 70%, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.28, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createRadialGradient(-r * 0.34, -r * 0.34, r * 0.08, 0, 0, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.28, `hsl(${hue}, 95%, 72%)`);
      grad.addColorStop(0.66, `hsl(${(hue + 115) % 360}, 90%, 62%)`);
      grad.addColorStop(1, `hsl(${(hue + 230) % 360}, 85%, 52%)`);

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // 菲涅耳柔白邊框
      ctx.lineWidth = Math.max(1.8, r * 0.075);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
      ctx.stroke();

      // 中心旋轉星芒
      ctx.save();
      ctx.rotate(time * 1.4);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.shadowColor = 'rgba(255,255,255,0.9)';
      ctx.shadowBlur = 8;
      drawStar(ctx, 0, 0, 4, r * 0.54, r * 0.2);
      ctx.fill();
      ctx.restore();

      // 果凍月牙高光
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.32, -r * 0.42, r * 0.28, r * 0.13, -0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    const c = CREATURES[tier] || CREATURES[0];

    // 柔影（底部輕接觸陰影）
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.9, r * 0.68, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 1. 球體外圍立體生物特徵（鰭、耳、纖毛、背鰭、水霧）
    ctx.save();
    if (tier === 0) {
      // 草履蟲擺動纖毛
      ctx.strokeStyle = 'rgba(5, 150, 105, 0.55)';
      ctx.lineWidth = Math.max(1.5, r * 0.08);
      ctx.lineCap = 'round';
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const wag = Math.sin(time * 7 + i * 0.9) * 0.14;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
        ctx.lineTo(Math.cos(a + wag) * (r * 1.2), Math.sin(a + wag) * (r * 1.2));
        ctx.stroke();
      }
    } else if (tier === 1) {
      // 變形蟲柔軟偽足
      ctx.fillStyle = 'rgba(56, 189, 248, 0.62)';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + Math.sin(time * 2.1 + i) * 0.22;
        const dist = r * 0.8 + Math.sin(time * 3 + i * 1.4) * r * 0.08;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (tier === 2) {
      // 水母半透明觸手
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.72)';
      ctx.lineWidth = Math.max(2, r * 0.08);
      ctx.lineCap = 'round';
      [-0.45, -0.15, 0.15, 0.45].forEach((offset, idx) => {
        const bx = offset * r;
        const sway = Math.sin(time * 4 + idx * 1.2) * r * 0.1;
        ctx.beginPath();
        ctx.moveTo(bx, r * 0.62);
        ctx.quadraticCurveTo(bx + sway, r * 0.9, bx - sway * 0.6, r * 1.12);
        ctx.stroke();
      });
    } else if (tier === 3) {
      // 小丑魚柔橘胸鰭
      const finGrad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.4);
      finGrad.addColorStop(0, '#fed7aa');
      finGrad.addColorStop(1, '#ea580c');
      ctx.fillStyle = finGrad;
      [-1, 1].forEach((dir) => {
        const flap = Math.sin(time * 5 + dir) * 0.08;
        ctx.beginPath();
        ctx.ellipse(dir * r * 0.9, r * 0.1, r * 0.24, r * 0.16, dir * (0.35 + flap), 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (tier === 4) {
      // 翡翠樹蛙立體凸眼眶
      [-1, 1].forEach((dir) => {
        const eGrad = ctx.createRadialGradient(dir * r * 0.44 - r * 0.08, -r * 0.78, 1, dir * r * 0.44, -r * 0.68, r * 0.34);
        eGrad.addColorStop(0, '#ecfccb');
        eGrad.addColorStop(0.6, '#84cc16');
        eGrad.addColorStop(1, '#4d7c0f');
        ctx.fillStyle = eGrad;
        ctx.beginPath();
        ctx.arc(dir * r * 0.44, -r * 0.68, r * 0.33, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (tier === 5) {
      // 變色龍頭冠
      const crestGrad = ctx.createLinearGradient(0, -r * 1.18, 0, -r * 0.75);
      crestGrad.addColorStop(0, '#facc15');
      crestGrad.addColorStop(1, '#14b8a6');
      ctx.fillStyle = crestGrad;
      ctx.beginPath();
      ctx.moveTo(-r * 0.32, -r * 0.78);
      ctx.quadraticCurveTo(0, -r * 1.24, r * 0.32, -r * 0.78);
      ctx.closePath();
      ctx.fill();
    } else if (tier === 6) {
      // 企鵝小翅膀
      ctx.fillStyle = '#1e293b';
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.ellipse(dir * r * 0.9, r * 0.16, r * 0.18, r * 0.38, dir * 0.25, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (tier === 7) {
      // 綠蠵龜泳蹼
      ctx.fillStyle = '#16a34a';
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.ellipse(dir * r * 0.86, -r * 0.15, r * 0.22, r * 0.14, dir * -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(dir * r * 0.72, r * 0.64, r * 0.18, r * 0.12, dir * 0.6, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (tier === 8) {
      // 鯊魚背鰭＋胸鰭
      const finG = ctx.createLinearGradient(0, -r * 1.24, 0, -r * 0.76);
      finG.addColorStop(0, '#60a5fa');
      finG.addColorStop(1, '#1d4ed8');
      ctx.fillStyle = finG;
      ctx.beginPath();
      ctx.moveTo(-r * 0.26, -r * 0.82);
      ctx.quadraticCurveTo(-r * 0.05, -r * 1.26, r * 0.22, -r * 0.84);
      ctx.closePath();
      ctx.fill();
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.ellipse(dir * r * 0.88, r * 0.22, r * 0.22, r * 0.12, dir * 0.48, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (tier === 9) {
      // 藍鯨頭頂水晶愛心噴泉與皇冠微芒
      const spout = Math.sin(time * 5) * r * 0.05;
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.92)';
      ctx.lineWidth = Math.max(3, r * 0.07);
      ctx.lineCap = 'round';
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.93);
        ctx.quadraticCurveTo(dir * r * 0.18, -r * 1.26 - spout, dir * r * 0.36, -r * 1.12 - spout * 0.5);
        ctx.stroke();
      });
      // 金色王者小皇冠
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-r * 0.22, -r * 0.88);
      ctx.lineTo(-r * 0.14, -r * 1.07);
      ctx.lineTo(0, -r * 0.96);
      ctx.lineTo(r * 0.14, -r * 1.07);
      ctx.lineTo(r * 0.22, -r * 0.88);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. 主 3D 次表面透光琉璃球體（無粗黑邊框）
    const bodyGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.32, r * 0.08, 0, 0, r * 1.06);
    bodyGrad.addColorStop(0, c.top);
    bodyGrad.addColorStop(0.55, c.mid);
    bodyGrad.addColorStop(1, c.deep);

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // 3. 內部花紋與生物結構（裁切於球內）
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();

    if (tier === 0) {
      // 草履蟲細胞核與伸縮泡
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.25, r * 0.3, r * 0.34, r * 0.2, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(236, 253, 245, 0.72)';
      ctx.beginPath();
      ctx.arc(r * 0.36, -r * 0.36, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else if (tier === 1) {
      // 變形蟲晶亮液泡
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(-r * 0.28, r * 0.3, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(14, 165, 233, 0.55)';
      ctx.beginPath();
      ctx.arc(r * 0.28, -r * 0.22, r * 0.19, 0, Math.PI * 2);
      ctx.fill();
    } else if (tier === 2) {
      // 海月水母粉光半透明傘緣
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.arc(0, r * 0.72, r * 0.85, Math.PI, 0);
      ctx.fill();
    } else if (tier === 3) {
      // 小丑魚柔白珍珠條紋
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.roundRect(-r * 0.16, -r * 1.05, r * 0.32, r * 2.1, r * 0.12);
      ctx.fill();
      ctx.fillStyle = 'rgba(194, 65, 12, 0.25)';
      ctx.fillRect(-r * 0.2, -r, r * 0.04, r * 2);
      ctx.fillRect(r * 0.16, -r, r * 0.04, r * 2);
    } else if (tier === 4) {
      // 樹蛙淺檸軟肚
      ctx.fillStyle = 'rgba(236, 252, 203, 0.82)';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.56, r * 0.66, r * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (tier === 5) {
      // 變色龍漸層斑紋
      ctx.fillStyle = 'rgba(253, 224, 71, 0.58)';
      ctx.fillRect(-r, -r * 0.48, r * 2, r * 0.18);
      ctx.fillStyle = 'rgba(244, 114, 182, 0.42)';
      ctx.fillRect(-r, r * 0.34, r * 2, r * 0.18);
    } else if (tier === 6) {
      // 企鵝雪白圓肚＋金黃領結光
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.26, r * 0.68, r * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      const collarG = ctx.createRadialGradient(0, -r * 0.28, 2, 0, -r * 0.28, r * 0.42);
      collarG.addColorStop(0, '#fde047');
      collarG.addColorStop(1, 'rgba(245,158,11,0)');
      ctx.fillStyle = collarG;
      ctx.beginPath();
      ctx.arc(0, -r * 0.24, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (tier === 7) {
      // 綠蠵龜柔和六角龜甲壓紋
      ctx.strokeStyle = 'rgba(220, 252, 231, 0.38)';
      ctx.lineWidth = Math.max(2, r * 0.045);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        const px = Math.cos(a) * r * 0.54;
        const py = Math.sin(a) * r * 0.54;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    } else if (tier === 8) {
      // 鯊魚雪白腹部
      ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.58, r * 0.88, r * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (tier === 9) {
      // 藍鯨腹摺紋與柔光腹部
      ctx.fillStyle = 'rgba(191, 219, 254, 0.92)';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.58, r * 0.9, r * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(29, 78, 216, 0.35)';
      ctx.lineWidth = Math.max(2, r * 0.028);
      for (let x = -r * 0.45; x <= r * 0.45; x += r * 0.22) {
        ctx.beginPath();
        ctx.moveTo(x, r * 0.22);
        ctx.lineTo(x, r * 0.96);
        ctx.stroke();
      }
    }

    // 底部次表面環境反光（增添琉璃圓潤體積感）
    const bounceG = ctx.createRadialGradient(0, r * 0.78, r * 0.08, 0, r * 0.65, r * 0.7);
    bounceG.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
    bounceG.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = bounceG;
    ctx.beginPath();
    ctx.arc(0, r * 0.62, r * 0.7, 0, Math.PI * 2);
    ctx.fill();

    // 左上果凍月牙高光
    ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.33, -r * 0.42, r * 0.27, r * 0.13, -0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(-r * 0.52, -r * 0.24, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4. 菲涅耳透光外緣描邊（取代死板粗黑線）
    ctx.beginPath();
    ctx.arc(0, 0, r - 0.8, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1.6, Math.min(3.4, r * 0.055));
    ctx.strokeStyle = isGolden ? 'rgba(251, 191, 36, 0.95)' : 'rgba(255, 255, 255, 0.62)';
    ctx.stroke();

    // 5. 靈動立體表情五官（會輕微跟隨瞄準點）
    drawFace(ctx, tier, r, expr, time, lookX, lookY);

    // 6. 黃金 ATP 星徽
    if (isGolden) {
      ctx.save();
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.6;
      drawStar(ctx, r * 0.6, -r * 0.6, 4, r * 0.28, r * 0.11);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawFace(ctx, tier, r, expr, time, lookX, lookY) {
    const eyeY = tier === 4 ? -r * 0.68 : -r * 0.06;
    const eyeX = tier === 4 ? r * 0.44 : r * 0.34;
    const eyeR = Math.max(2.6, r * 0.145);

    // 柔和腮紅
    ctx.fillStyle = 'rgba(251, 113, 133, 0.38)';
    [-1, 1].forEach((dir) => {
      ctx.beginPath();
      ctx.ellipse(dir * r * 0.52, eyeY + r * 0.22, r * 0.15, r * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    const blink = expr === 'idle' && Math.sin(time * 2.1 + tier * 1.9) > 0.972;
    const pxOff = clamp(lookX, -1, 1) * eyeR * 0.22;
    const pyOff = clamp(lookY, -1, 1) * eyeR * 0.18;

    [-1, 1].forEach((dir) => {
      const ex = dir * eyeX;
      if (expr === 'happy') {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(2, r * 0.062);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, eyeY + eyeR * 0.2, eyeR * 0.85, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else if (blink) {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(2, r * 0.06);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - eyeR * 0.72, eyeY);
        ctx.lineTo(ex + eyeR * 0.72, eyeY);
        ctx.stroke();
      } else {
        // 眼白
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex, eyeY, eyeR * (expr === 'surprised' ? 1.15 : 1), 0, Math.PI * 2);
        ctx.fill();

        // 瞳孔
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(ex + pxOff, eyeY + pyOff, eyeR * 0.56, 0, Math.PI * 2);
        ctx.fill();

        // 雙層水汪汪高光點
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex + pxOff - eyeR * 0.2, eyeY + pyOff - eyeR * 0.22, eyeR * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ex + pxOff + eyeR * 0.16, eyeY + pyOff + eyeR * 0.16, eyeR * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    const mouthY = tier === 4 ? r * 0.08 : r * 0.18;
    ctx.lineCap = 'round';

    if (tier === 6) {
      // 企鵝立體橘喙
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(-r * 0.16, mouthY - r * 0.06);
      ctx.lineTo(r * 0.16, mouthY - r * 0.06);
      ctx.quadraticCurveTo(0, mouthY + r * 0.2, -r * 0.16, mouthY - r * 0.06);
      ctx.fill();
    } else if (expr === 'surprised') {
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(0, mouthY + r * 0.03, Math.max(2.6, r * 0.115), 0, Math.PI * 2);
      ctx.fill();
    } else if (tier === 8) {
      // 可愛小鯊魚笑齒
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.6, r * 0.035);
      ctx.beginPath();
      ctx.arc(0, mouthY - r * 0.04, r * 0.24, 0.12, Math.PI - 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.8, r * 0.055);
      ctx.beginPath();
      ctx.arc(0, mouthY - r * 0.05, r * 0.17, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }

    if (expr === 'nervous') {
      // 小冷汗滴
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(r * 0.58, -r * 0.42);
      ctx.quadraticCurveTo(r * 0.72, -r * 0.2, r * 0.58, -r * 0.12);
      ctx.quadraticCurveTo(r * 0.44, -r * 0.2, r * 0.58, -r * 0.42);
      ctx.fill();
    }
  }

  class BioSuikaRenderer {
    constructor(canvas, callbacks = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cb = callbacks;
      this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      this.paused = true;
      this.feverMode = false;
      this.habitatIdx = 0;
      this.aimX = WORLD_W / 2;
      this.activeOrb = null;
      this.pendingQueueCount = 0;
      this.isDragging = false;
      this.dropCooldownMs = 0;

      this.bodies = [];
      this.mergingPairs = []; // { a, b, nextTier, fromRainbow, hadGolden, progress }
      this.particles = [];
      this.rings = [];
      this.popups = [];
      this.ambientBubbles = [];
      this.nextBodyId = 1;

      this.dangerTimer = 0;
      this.shakeMag = 0;
      this.hitStopMs = 0;
      this.chainWindowMs = 0;
      this.chainCount = 0;

      this.rafId = null;
      this.lastTime = 0;
      this.elapsed = 0;

      this.initAmbientBubbles();
      this.bindControls();
      this.resize();
      window.addEventListener('resize', () => this.resize());
      if (window.ResizeObserver) {
        this.canvasObserver = new ResizeObserver(() => this.resize());
        this.canvasObserver.observe(this.canvas);
      }
      this.startLoop();
    }

    initAmbientBubbles() {
      this.ambientBubbles = [];
      for (let i = 0; i < 18; i++) {
        this.ambientBubbles.push({
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          r: 2.5 + Math.random() * 6.5,
          spd: 14 + Math.random() * 24,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    resize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
    }

    getWorldXFromClient(clientX) {
      const rect = this.canvas.getBoundingClientRect();
      const scale = Math.min(rect.width / WORLD_W, rect.height / WORLD_H);
      const offsetX = (rect.width - WORLD_W * scale) / 2;
      const wx = (clientX - rect.left - offsetX) / scale;
      const r = this.getActiveRadius();
      return clamp(wx, LEFT_X + r + 2, RIGHT_X - r - 2);
    }

    getActiveRadius() {
      if (!this.activeOrb) return 24;
      return this.activeOrb.isRainbow ? 26 : CREATURES[this.activeOrb.tier].r;
    }

    bindControls() {
      const c = this.canvas;
      c.addEventListener('pointerdown', (e) => {
        if (this.cb.onFirstGesture) this.cb.onFirstGesture();
        if (this.paused || !this.activeOrb) return;
        c.setPointerCapture(e.pointerId);
        this.isDragging = true;
        this.aimX = this.getWorldXFromClient(e.clientX);
      });
      c.addEventListener('pointermove', (e) => {
        if (this.paused || !this.activeOrb) return;
        if (this.isDragging || e.pointerType === 'mouse') {
          this.aimX = this.getWorldXFromClient(e.clientX);
        }
      });
      const finish = (e) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        if (this.paused || !this.activeOrb) return;
        if (e && typeof e.clientX === 'number') {
          this.aimX = this.getWorldXFromClient(e.clientX);
        }
        if (this.cb.onPointerAimDrop) this.cb.onPointerAimDrop(this.aimX);
      };
      c.addEventListener('pointerup', finish);
      c.addEventListener('pointercancel', () => { this.isDragging = false; });
    }

    setPaused(paused) {
      this.paused = !!paused;
      this.lastTime = 0;
    }

    setHabitat(idx) {
      this.habitatIdx = clamp(idx, 0, HABITATS.length - 1);
    }

    setFever(active) {
      this.feverMode = !!active;
    }

    setActiveOrb(orb) {
      this.activeOrb = orb || null;
      if (this.activeOrb) {
        const r = this.getActiveRadius();
        this.aimX = clamp(this.aimX, LEFT_X + r + 2, RIGHT_X - r - 2);
      }
    }

    setPendingQueueCount(n) {
      this.pendingQueueCount = Math.max(0, n | 0);
    }

    setAimX(x) {
      const r = this.getActiveRadius();
      this.aimX = clamp(x, LEFT_X + r + 2, RIGHT_X - r - 2);
    }

    moveAimBy(delta) {
      this.setAimX(this.aimX + delta);
    }

    getCreatureCount() {
      return this.bodies.length;
    }

    reset() {
      this.bodies = [];
      this.mergingPairs = [];
      this.particles = [];
      this.rings = [];
      this.popups = [];
      this.dangerTimer = 0;
      this.shakeMag = 0;
      this.hitStopMs = 0;
      this.chainCount = 0;
      this.chainWindowMs = 0;
      this.dropCooldownMs = 0;
      this.aimX = WORLD_W / 2;
      this.feverMode = false;
      this.habitatIdx = 0;
      this.activeOrb = null;
      if (this.cb.onDangerUpdate) this.cb.onDangerUpdate({ ratio: 0, remainingSec: DANGER_LIMIT_SEC });
    }

    createBody(x, y, tier, isRainbow = false, isGolden = false) {
      const r = isRainbow ? 26 : CREATURES[tier].r;
      const mass = Math.max(1, (r * r) / 400);
      return {
        id: this.nextBodyId++,
        x, y,
        vx: 0, vy: 0,
        angle: 0, omega: 0,
        r,
        mass,
        invMass: 1 / mass,
        tier,
        isRainbow,
        isGolden,
        merging: false,
        bornAt: performance.now(),
        squash: 0.22,
        squashVel: 0,
        squashAngle: Math.PI / 2,
        expr: 'surprised',
        exprUntil: performance.now() + 420
      };
    }

    spawnSeedOrbs(tiers) {
      const list = Array.isArray(tiers) ? tiers : [1, 2];
      const count = list.length;
      list.forEach((tier, i) => {
        const spread = count === 1 ? WORLD_W / 2 : (WORLD_W * (0.28 + (i / (count - 1)) * 0.44));
        const b = this.createBody(spread, WORLD_H - 120 - i * 32, tier, false, false);
        b.vx = (Math.random() - 0.5) * 40;
        b.vy = 20;
        this.bodies.push(b);
      });
    }

    dropOrb(orb, customX = null) {
      if (!orb) return false;
      const now = performance.now();
      if (now < this.dropCooldownMs) return false;

      const r = orb.isRainbow ? 26 : CREATURES[orb.tier].r;
      const x = clamp(customX !== null ? customX : this.aimX, LEFT_X + r + 2, RIGHT_X - r - 2);
      const b = this.createBody(x, DROP_Y, orb.tier, orb.isRainbow, orb.isGolden);
      b.vy = 95;
      b.vx = (Math.random() - 0.5) * 10;
      this.bodies.push(b);
      this.dropCooldownMs = now + 220;

      if (this.cb.onDrop) this.cb.onDrop(orb);
      return true;
    }

    computeSmartAimX(orb) {
      if (!orb) return WORLD_W / 2;
      const r = orb.isRainbow ? 26 : CREATURES[orb.tier].r;
      // 優先瞄準可立即合成的最高階目標
      let bestTarget = null;
      for (const b of this.bodies) {
        if (b.merging) continue;
        const canMatch = orb.isRainbow
          ? (b.tier < CREATURES.length - 1 && !b.isRainbow)
          : (!b.isRainbow && b.tier === orb.tier);
        if (canMatch) {
          if (!bestTarget || b.y < bestTarget.y) bestTarget = b;
        }
      }
      if (bestTarget) {
        return clamp(bestTarget.x + (Math.random() - 0.5) * 4, LEFT_X + r + 4, RIGHT_X - r - 4);
      }

      // 無同階目標則挑選最空曠低窪的 X 區域
      const samples = 7;
      let bestX = WORLD_W / 2;
      let lowestSurface = -Infinity;
      for (let i = 0; i < samples; i++) {
        const sx = LEFT_X + r + 10 + (i / (samples - 1)) * (RIGHT_X - LEFT_X - (r + 10) * 2);
        let topY = FLOOR_Y;
        for (const b of this.bodies) {
          if (Math.abs(b.x - sx) < b.r + r * 0.72) {
            topY = Math.min(topY, b.y - b.r);
          }
        }
        if (topY > lowestSurface) {
          lowestSurface = topY;
          bestX = sx;
        }
      }
      return bestX;
    }

    autoDropOrb(orb) {
      if (!orb) return false;
      const targetX = this.computeSmartAimX(orb);
      this.aimX = targetX;
      return this.dropOrb(orb, targetX);
    }

    triggerVortexShake() {
      this.shakeMag = Math.max(this.shakeMag, 8.5);
      this.rings.push({
        x: WORLD_W / 2,
        y: WORLD_H * 0.65,
        r: 22,
        maxR: 260,
        color: '#0ea5e9',
        alpha: 0.92,
        width: 8
      });
      this.rings.push({
        x: WORLD_W / 2,
        y: WORLD_H * 0.65,
        r: 10,
        maxR: 190,
        color: '#22c55e',
        alpha: 0.85,
        width: 5
      });

      const cx = WORLD_W / 2;
      for (const b of this.bodies) {
        if (b.merging) continue;
        const dir = cx - b.x;
        b.vx += dir * 1.45 + (Math.random() - 0.5) * 140;
        b.vy -= 260 + Math.random() * 140;
        b.squash = 0.24;
        b.expr = 'surprised';
        b.exprUntil = performance.now() + 650;
      }

      this.popups.push({
        x: WORLD_W / 2,
        y: WORLD_H * 0.42,
        text: '🫧 超音波震盪！',
        color: '#0284c7',
        life: 1.15,
        vy: -42
      });
    }

    triggerCentrifugeRelief() {
      // 氣化最小的 4 顆低階球，保護學生完整答完所有題目
      const candidates = this.bodies
        .filter((b) => !b.merging && !b.isRainbow)
        .sort((a, b) => a.tier - b.tier || b.y - a.y)
        .slice(0, 4);

      if (!candidates.length) {
        this.dangerTimer = 0;
        return;
      }

      let bonus = 0;
      const removeIds = new Set();
      for (const b of candidates) {
        removeIds.add(b.id);
        bonus += 30 + b.tier * 20;
        this.spawnBurst(b.x, b.y, '#facc15', 10);
        this.rings.push({ x: b.x, y: b.y, r: b.r * 0.4, maxR: b.r * 1.9, color: '#f59e0b', alpha: 0.9, width: 4 });
      }
      this.bodies = this.bodies.filter((b) => !removeIds.has(b.id));
      this.dangerTimer = 0;
      this.shakeMag = Math.max(this.shakeMag, 7);

      this.popups.push({
        x: WORLD_W / 2,
        y: DANGER_Y + 34,
        text: `🌪️ 緊急離心減壓 +${bonus}`,
        color: '#ea580c',
        life: 1.35,
        vy: -36
      });

      if (this.cb.onDangerUpdate) this.cb.onDangerUpdate({ ratio: 0, remainingSec: DANGER_LIMIT_SEC });
      if (this.cb.onCentrifugeRelief) this.cb.onCentrifugeRelief({ clearedCount: candidates.length, bonus });
    }

    spawnBurst(x, y, color, count = 16) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const spd = 90 + Math.random() * 190;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 65,
          r: 3.2 + Math.random() * 4.8,
          color,
          life: 0.72 + Math.random() * 0.32,
          maxLife: 1.0
        });
      }
    }

    findDropLandingTarget() {
      if (!this.activeOrb) return null;
      const r = this.getActiveRadius();
      const ax = clamp(this.aimX, LEFT_X + r + 2, RIGHT_X - r - 2);
      let landingY = FLOOR_Y - r;
      let hitBody = null;

      for (const b of this.bodies) {
        if (b.merging) continue;
        const dx = Math.abs(ax - b.x);
        const sumR = r + b.r;
        if (dx < sumR) {
          const contactY = b.y - Math.sqrt(Math.max(0, sumR * sumR - dx * dx));
          if (contactY < landingY) {
            landingY = contactY;
            hitBody = b;
          }
        }
      }

      const willMerge = !!hitBody && (
        this.activeOrb.isRainbow
          ? (!hitBody.isRainbow && hitBody.tier < CREATURES.length - 1)
          : (!hitBody.isRainbow && hitBody.tier === this.activeOrb.tier)
      );

      return { x: ax, y: Math.max(DROP_Y, landingY), hitBody, willMerge };
    }

    startLoop() {
      const tick = (now) => {
        this.rafId = requestAnimationFrame(tick);
        if (!this.lastTime) this.lastTime = now;
        const rawDt = Math.min(0.032, (now - this.lastTime) / 1000);
        this.lastTime = now;
        this.elapsed += rawDt;

        if (!this.paused) {
          if (this.hitStopMs > 0) {
            this.hitStopMs = Math.max(0, this.hitStopMs - rawDt * 1000);
          } else {
            this.stepPhysics(rawDt, now);
          }
          this.stepEffects(rawDt);
        }

        this.render(now);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stepPhysics(dt, nowMs) {
      const gravity = 820;
      const subDt = dt / SUBSTEPS;

      // 1. 推進 90ms 磁吸融合動畫
      for (let i = this.mergingPairs.length - 1; i >= 0; i--) {
        const pair = this.mergingPairs[i];
        pair.progress += dt / 0.09;
        const midX = (pair.a.x + pair.b.x) * 0.5;
        const midY = (pair.a.y + pair.b.y) * 0.5;
        pair.a.x += (midX - pair.a.x) * 0.42;
        pair.a.y += (midY - pair.a.y) * 0.42;
        pair.b.x += (midX - pair.b.x) * 0.42;
        pair.b.y += (midY - pair.b.y) * 0.42;

        if (pair.progress >= 1) {
          this.completeMerge(pair, midX, midY, nowMs);
          this.mergingPairs.splice(i, 1);
        }
      }

      // 2. 8 Sub-step 剛體與彈性碰撞求解
      for (let s = 0; s < SUBSTEPS; s++) {
        for (const b of this.bodies) {
          if (b.merging) continue;
          b.vy += gravity * subDt;
          b.x += b.vx * subDt;
          b.y += b.vy * subDt;
          b.angle += b.omega * subDt;

          // 空氣阻尼（維持果凍沉穩感）
          const damp = Math.pow(0.92, subDt);
          b.vx *= damp;
          b.vy *= damp;
          b.omega *= Math.pow(0.45, subDt);

          // 玻璃壁面碰撞
          if (b.x - b.r < LEFT_X) {
            b.x = LEFT_X + b.r;
            if (b.vx < -40) { b.squash = Math.min(0.24, Math.abs(b.vx) / 1400); b.squashAngle = 0; }
            b.vx = Math.abs(b.vx) * 0.25;
            b.omega += b.vy * 0.002;
          } else if (b.x + b.r > RIGHT_X) {
            b.x = RIGHT_X - b.r;
            if (b.vx > 40) { b.squash = Math.min(0.24, Math.abs(b.vx) / 1400); b.squashAngle = 0; }
            b.vx = -Math.abs(b.vx) * 0.25;
            b.omega -= b.vy * 0.002;
          }

          if (b.y + b.r > FLOOR_Y) {
            b.y = FLOOR_Y - b.r;
            if (b.vy > 80) { b.squash = Math.min(0.26, b.vy / 1200); b.squashAngle = Math.PI / 2; }
            b.vy = -Math.abs(b.vy) * 0.2;
            b.vx *= 0.94;
            b.omega = b.vx / Math.max(12, b.r);
          }

          // 圓角玻璃培養皿底角平滑引導
          if (b.y > FLOOR_Y - CORNER_R) {
            if (b.x < LEFT_X + CORNER_R) {
              const cx = LEFT_X + CORNER_R;
              const cy = FLOOR_Y - CORNER_R;
              const dx = b.x - cx;
              const dy = b.y - cy;
              const dist = Math.hypot(dx, dy);
              const maxD = CORNER_R - b.r;
              if (dist > 0.001 && dist > Math.max(0, maxD)) {
                const nx = dx / dist;
                const ny = dy / dist;
                b.x = cx + nx * Math.max(0, maxD);
                b.y = cy + ny * Math.max(0, maxD);
              }
            } else if (b.x > RIGHT_X - CORNER_R) {
              const cx = RIGHT_X - CORNER_R;
              const cy = FLOOR_Y - CORNER_R;
              const dx = b.x - cx;
              const dy = b.y - cy;
              const dist = Math.hypot(dx, dy);
              const maxD = CORNER_R - b.r;
              if (dist > 0.001 && dist > Math.max(0, maxD)) {
                const nx = dx / dist;
                const ny = dy / dist;
                b.x = cx + nx * Math.max(0, maxD);
                b.y = cy + ny * Math.max(0, maxD);
              }
            }
          }
        }

        // 球體間碰撞與融合觸發
        const len = this.bodies.length;
        for (let i = 0; i < len; i++) {
          const a = this.bodies[i];
          if (a.merging) continue;
          for (let j = i + 1; j < len; j++) {
            const b = this.bodies[j];
            if (b.merging) continue;

            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const distSq = dx * dx + dy * dy;
            const minD = a.r + b.r;
            if (distSq >= minD * minD || distSq < 0.0001) continue;

            // 檢查是否符合融合條件
            const rainbowMatch = a.isRainbow !== b.isRainbow;
            const tierMatch = !a.isRainbow && !b.isRainbow && a.tier === b.tier;
            if (rainbowMatch) {
              const target = a.isRainbow ? b : a;
              if (target.tier < CREATURES.length - 1) {
                this.beginMerge(a, b, target.tier + 1, true);
                continue;
              }
            } else if (tierMatch) {
              if (a.tier < CREATURES.length - 1) {
                this.beginMerge(a, b, a.tier + 1, false);
                continue;
              } else {
                // 雙藍鯨奇蹟大爆發
                this.handleDoubleWhale(a, b);
                continue;
              }
            }

            // 一般軟膠彈性分離與衝量解算
            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minD - dist;
            const totalInv = a.invMass + b.invMass;
            const corr = (overlap * 0.78) / totalInv;
            a.x -= nx * corr * a.invMass;
            a.y -= ny * corr * a.invMass;
            b.x += nx * corr * b.invMass;
            b.y += ny * corr * b.invMass;

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const relNorm = rvx * nx + rvy * ny;
            if (relNorm < 0) {
              const restitution = 0.22;
              const jImp = -(1 + restitution) * relNorm / totalInv;
              a.vx -= jImp * nx * a.invMass;
              a.vy -= jImp * ny * a.invMass;
              b.vx += jImp * nx * b.invMass;
              b.vy += jImp * ny * b.invMass;

              // 切向滾動摩擦力
              const tx = -ny;
              const ty = nx;
              const vt = rvx * tx + rvy * ty;
              const fImp = (-vt * 0.16) / totalInv;
              a.vx -= fImp * tx * a.invMass;
              a.vy -= fImp * ty * a.invMass;
              b.vx += fImp * tx * b.invMass;
              b.vy += fImp * ty * b.invMass;

              if (Math.abs(relNorm) > 95) {
                const sq = Math.min(0.24, Math.abs(relNorm) / 1300);
                a.squash = Math.max(a.squash, sq);
                b.squash = Math.max(b.squash, sq);
                a.squashAngle = Math.atan2(ny, nx);
                b.squashAngle = a.squashAngle;
                if (nowMs > a.exprUntil) { a.expr = 'surprised'; a.exprUntil = nowMs + 220; }
                if (nowMs > b.exprUntil) { b.expr = 'surprised'; b.exprUntil = nowMs + 220; }
              }
            }
          }
        }
      }

      // 3. 更新果凍彈性張量回彈
      for (const b of this.bodies) {
        const force = -165 * b.squash - 12 * b.squashVel;
        b.squashVel += force * dt;
        b.squash += b.squashVel * dt;
      }

      // 4. 檢查滿溢警戒線（超過 3 秒自動觸發離心減壓，絕不中斷答題）
      let anyDanger = false;
      for (const b of this.bodies) {
        if (b.merging || nowMs - b.bornAt < 1450) continue;
        if (b.y - b.r < DANGER_Y) {
          anyDanger = true;
          b.expr = 'nervous';
          b.exprUntil = nowMs + 220;
        }
      }

      if (anyDanger) {
        this.dangerTimer += dt;
        const left = Math.max(0, DANGER_LIMIT_SEC - this.dangerTimer);
        if (this.cb.onDangerUpdate) this.cb.onDangerUpdate({ ratio: clamp(this.dangerTimer / DANGER_LIMIT_SEC, 0, 1), remainingSec: left });
        if (this.dangerTimer >= DANGER_LIMIT_SEC) {
          this.triggerCentrifugeRelief();
        }
      } else if (this.dangerTimer > 0) {
        this.dangerTimer = Math.max(0, this.dangerTimer - dt * 1.9);
        if (this.cb.onDangerUpdate) this.cb.onDangerUpdate({ ratio: clamp(this.dangerTimer / DANGER_LIMIT_SEC, 0, 1), remainingSec: Math.max(0, DANGER_LIMIT_SEC - this.dangerTimer) });
      }
    }

    beginMerge(a, b, nextTier, fromRainbow) {
      a.merging = true;
      b.merging = true;
      this.mergingPairs.push({
        a, b,
        nextTier,
        fromRainbow,
        hadGolden: !!(a.isGolden || b.isGolden),
        progress: 0
      });
    }

    completeMerge(pair, mx, my, nowMs) {
      const removeIds = new Set([pair.a.id, pair.b.id]);
      this.bodies = this.bodies.filter((b) => !removeIds.has(b.id));

      const evolved = this.createBody(mx, my, pair.nextTier, false, false);
      evolved.vy = -125;
      evolved.vx = (Math.random() - 0.5) * 65;
      evolved.squash = 0.34;
      evolved.expr = 'happy';
      evolved.exprUntil = nowMs + 950;
      this.bodies.push(evolved);

      if (nowMs < this.chainWindowMs) this.chainCount += 1;
      else this.chainCount = 1;
      this.chainWindowMs = nowMs + 1350;

      // 若含黃金 ATP 球，給予周邊微震波推動連鎖
      if (pair.hadGolden) {
        for (const other of this.bodies) {
          if (other.id === evolved.id || other.merging) continue;
          const dx = other.x - mx;
          const dy = other.y - my;
          const d = Math.hypot(dx, dy);
          if (d > 1 && d < 180) {
            const p = (1 - d / 180) * 180;
            other.vx += (dx / d) * p;
            other.vy += (dy / d) * p - 45;
          }
        }
      }

      const c = CREATURES[pair.nextTier];
      let mult = 1 + (this.chainCount - 1) * 0.3;
      if (this.feverMode) mult *= 2;
      if (pair.hadGolden) mult *= 2;
      const bonus = Math.round(c.points * mult);

      let label = `+${bonus}`;
      let popColor = c.deep;
      if (pair.fromRainbow) { label = `🌈 幹細胞進化 +${bonus}`; popColor = '#7c3aed'; }
      else if (pair.hadGolden) { label = `✨ 黃金ATP ×2 +${bonus}`; popColor = '#b45309'; }
      else if (this.feverMode) { label = `🔥 FEVER ×2 +${bonus}`; popColor = '#ea580c'; }
      else if (this.chainCount >= 2) { label = `⚡ ${this.chainCount}連鎖 +${bonus}`; popColor = '#0284c7'; }

      this.popups.push({ x: mx, y: my - c.r * 0.4, text: label, color: popColor, life: 1.15, vy: -52 });
      this.spawnBurst(mx, my, pair.hadGolden ? '#facc15' : c.mid, pair.nextTier >= 4 ? 24 : 15);
      this.rings.push({
        x: mx, y: my,
        r: c.r * 0.45,
        maxR: c.r * 2.15,
        color: pair.hadGolden ? '#f59e0b' : c.mid,
        alpha: 0.92,
        width: 5
      });

      if (!this.reducedMotion) {
        this.hitStopMs = pair.nextTier >= 5 || this.chainCount >= 2 ? 40 : 22;
        this.shakeMag = Math.max(this.shakeMag, Math.min(9.5, 2.5 + pair.nextTier * 0.65 + this.chainCount * 0.8));
      }

      if (this.cb.onMerge) {
        this.cb.onMerge({
          tier: pair.nextTier,
          fromRainbow: pair.fromRainbow,
          hadGolden: pair.hadGolden,
          chain: this.chainCount,
          bonus,
          x: mx, y: my
        });
      }
    }

    handleDoubleWhale(a, b) {
      a.merging = true;
      b.merging = true;
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const ids = new Set([a.id, b.id]);
      this.bodies = this.bodies.filter((x) => !ids.has(x.id));
      this.spawnBurst(mx, my, '#38bdf8', 36);
      this.spawnBurst(mx, my, '#facc15', 22);
      this.rings.push({ x: mx, y: my, r: 20, maxR: 260, color: '#0284c7', alpha: 1, width: 9 });
      this.popups.push({ x: mx, y: my, text: '🐳 雙藍鯨奇蹟 +3000！', color: '#1d4ed8', life: 1.8, vy: -45 });
      this.shakeMag = 11;
      if (this.cb.onDoubleWhale) this.cb.onDoubleWhale();
    }

    stepEffects(dt) {
      for (const b of this.ambientBubbles) {
        b.y -= b.spd * dt;
        b.x += Math.sin(this.elapsed * 1.4 + b.phase) * 9 * dt;
        if (b.y < -12) {
          b.y = WORLD_H + 10;
          b.x = Math.random() * WORLD_W;
        }
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const ring = this.rings[i];
        ring.r += (ring.maxR - ring.r) * Math.min(1, dt * 11);
        ring.alpha -= dt * 2.2;
        if (ring.alpha <= 0) this.rings.splice(i, 1);
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 420 * dt;
        p.life -= dt * 1.6;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.y += pop.vy * dt;
        pop.life -= dt;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }

      if (this.shakeMag > 0.15) this.shakeMag *= Math.pow(0.08, dt);
      else this.shakeMag = 0;
    }

    render(nowMs) {
      const ctx = this.ctx;
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      ctx.clearRect(0, 0, cw, ch);

      const scale = Math.min(cw / WORLD_W, ch / WORLD_H);
      let ox = (cw - WORLD_W * scale) / 2;
      let oy = (ch - WORLD_H * scale) / 2;

      if (this.shakeMag > 0.2) {
        ox += (Math.random() - 0.5) * this.shakeMag * 2.1;
        oy += (Math.random() - 0.5) * this.shakeMag * 2.1;
      }

      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);

      const hab = HABITATS[this.habitatIdx] || HABITATS[0];

      // 1. 生態缸柔光焦散層與水體漂浮氣泡
      ctx.fillStyle = hab.tint;
      ctx.fillRect(LEFT_X, 0, RIGHT_X - LEFT_X, FLOOR_Y);

      ctx.save();
      ctx.beginPath();
      ctx.rect(LEFT_X, 0, RIGHT_X - LEFT_X, FLOOR_Y);
      ctx.clip();
      for (let i = 0; i < 3; i++) {
        const gx = 80 + i * 135 + Math.sin(this.elapsed * 0.7 + i * 2) * 18;
        const rayG = ctx.createLinearGradient(gx, 0, gx + 45, FLOOR_Y * 0.85);
        rayG.addColorStop(0, hab.caustic);
        rayG.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rayG;
        ctx.beginPath();
        ctx.moveTo(gx - 28, 0);
        ctx.lineTo(gx + 34, 0);
        ctx.lineTo(gx + 100, FLOOR_Y * 0.9);
        ctx.lineTo(gx + 16, FLOOR_Y * 0.9);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = hab.bubble;
      for (const bb of this.ambientBubbles) {
        ctx.beginPath();
        ctx.arc(bb.x, bb.y, bb.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 2. Fever 黃金邊緣流光
      if (this.feverMode) {
        ctx.save();
        ctx.strokeStyle = `rgba(250, 204, 21, ${0.42 + Math.sin(this.elapsed * 8) * 0.25})`;
        ctx.lineWidth = 8;
        drawRoundedRect(ctx, LEFT_X + 2, 4, RIGHT_X - LEFT_X - 4, FLOOR_Y - 6, CORNER_R - 4);
        ctx.stroke();
        ctx.restore();
      }

      // 3. 玻璃培養皿刻紋量尺
      ctx.strokeStyle = 'rgba(15, 118, 110, 0.16)';
      ctx.lineWidth = 1.4;
      for (let y = 148; y < FLOOR_Y - 24; y += 64) {
        ctx.beginPath();
        ctx.moveTo(RIGHT_X - 18, y);
        ctx.lineTo(RIGHT_X - 4, y);
        ctx.stroke();
      }

      // 4. 警戒線（只在逼近時強烈閃動）
      ctx.save();
      ctx.setLineDash([7, 7]);
      const alertAlpha = this.dangerTimer > 0.1
        ? 0.55 + Math.sin(this.elapsed * 14) * 0.38
        : 0.26;
      ctx.strokeStyle = `rgba(244, 63, 94, ${alertAlpha})`;
      ctx.lineWidth = this.dangerTimer > 0.1 ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(LEFT_X + 8, DANGER_Y);
      ctx.lineTo(RIGHT_X - 8, DANGER_Y);
      ctx.stroke();
      ctx.restore();

      // 5. 光學折射瞄準線 ＋ 落點預覽虛影 ＋ 「✨ 可進化」共鳴光圈
      const landing = (!this.paused && this.activeOrb) ? this.findDropLandingTarget() : null;
      if (landing && this.activeOrb) {
        const r = this.getActiveRadius();

        ctx.save();
        const lineG = ctx.createLinearGradient(0, DROP_Y + r, 0, landing.y);
        if (landing.willMerge) {
          lineG.addColorStop(0, 'rgba(245, 158, 11, 0.85)');
          lineG.addColorStop(1, 'rgba(245, 158, 11, 0.18)');
        } else {
          lineG.addColorStop(0, 'rgba(14, 165, 233, 0.55)');
          lineG.addColorStop(1, 'rgba(14, 165, 233, 0.10)');
        }
        ctx.strokeStyle = lineG;
        ctx.setLineDash([5, 6]);
        ctx.lineWidth = landing.willMerge ? 3 : 2.2;
        ctx.beginPath();
        ctx.moveTo(landing.x, DROP_Y + r);
        ctx.lineTo(landing.x, landing.y);
        ctx.stroke();
        ctx.restore();

        // 落點預覽虛影
        ctx.save();
        ctx.translate(landing.x, landing.y);
        drawCreatureArt(ctx, this.activeOrb.tier, r, {
          time: this.elapsed,
          expr: 'idle',
          isRainbow: this.activeOrb.isRainbow,
          isGolden: this.activeOrb.isGolden,
          alpha: 0.28
        });
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
        ctx.strokeStyle = landing.willMerge ? 'rgba(245, 158, 11, 0.85)' : 'rgba(14, 165, 233, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.restore();

        // 待投球本體（懸浮呼吸）
        const bob = Math.sin(this.elapsed * 5) * 2.5;
        ctx.save();
        ctx.translate(landing.x, DROP_Y + bob);
        drawCreatureArt(ctx, this.activeOrb.tier, r, {
          time: this.elapsed,
          expr: landing.willMerge ? 'happy' : 'idle',
          isRainbow: this.activeOrb.isRainbow,
          isGolden: this.activeOrb.isGolden
        });
        ctx.restore();
      }

      // 6. 物理生物球
      for (const b of this.bodies) {
        const expr = nowMs < b.exprUntil ? b.expr : 'idle';
        const sx = 1 + b.squash * 0.55;
        const sy = Math.max(0.72, 1 - b.squash * 0.55);

        // 靈動視線追隨瞄準點
        const lx = this.activeOrb ? clamp((this.aimX - b.x) / 140, -1, 1) : 0;
        const ly = this.activeOrb ? clamp((DROP_Y - b.y) / 220, -1, 1) : 0;

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.squashAngle);
        ctx.scale(sx, sy);
        ctx.rotate(-b.squashAngle + b.angle);
        drawCreatureArt(ctx, b.tier, b.r, {
          time: this.elapsed,
          expr,
          isRainbow: b.isRainbow,
          isGolden: b.isGolden,
          lookX: lx,
          lookY: ly
        });
        ctx.restore();

        // 融合預判金色共鳴光圈與標籤
        if (landing && landing.willMerge && landing.hitBody && landing.hitBody.id === b.id) {
          const pulse = 1 + Math.sin(this.elapsed * 10) * 0.08;
          ctx.save();
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 3.5;
          ctx.shadowColor = '#facc15';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r * 1.13 * pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.font = '900 12px "Noto Sans TC", sans-serif';
          ctx.textAlign = 'center';
          const pillW = 68;
          const pillH = 20;
          const py = Math.max(20, b.y - b.r - 22);
          ctx.fillStyle = '#fef3c7';
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 1.8;
          drawRoundedRect(ctx, b.x - pillW / 2, py - pillH / 2, pillW, pillH, 999);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#92400e';
          ctx.fillText('✨ 可進化', b.x, py + 4);
          ctx.restore();
        }
      }

      // 7. 能量波紋環
      for (const ring of this.rings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ring.alpha);
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.width || 4;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 8. 琉璃水滴粒子
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = clamp(p.life, 0, 1);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * clamp(p.life, 0.2, 1), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.arc(p.x - p.r * 0.25, p.y - p.r * 0.25, p.r * 0.3 * clamp(p.life, 0.2, 1), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 9. 漂浮加分與連鎖文字
      for (const pop of this.popups) {
        ctx.save();
        ctx.globalAlpha = clamp(pop.life * 1.25, 0, 1);
        ctx.font = '900 17px "Noto Sans TC", "PingFang TC", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = 'rgba(255,255,255,0.96)';
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color || '#0284c7';
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      // 10. 玻璃圓角培養皿內框高光
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, LEFT_X, 2, RIGHT_X - LEFT_X, FLOOR_Y - 2, CORNER_R);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }
  }

  BioSuikaRenderer.drawCreatureArt = drawCreatureArt;
  BioSuikaRenderer.WORLD_W = WORLD_W;
  BioSuikaRenderer.WORLD_H = WORLD_H;

  global.BioSuikaRenderer = BioSuikaRenderer;
})(window);

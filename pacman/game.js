/**
 * 👾 生物小精靈塔防：微觀免疫大作戰 (Bio-Pacman Defense Grid) V5.0
 * 升級特徵：
 * 1. 現代 Web App 風格介面、抗日光燈眩光 Light Mode 題目卡與結算卡
 * 2. 移除所有歷史冗餘雙鍵，收斂為單一「🚀 查看結算與交卷檢核」三階段送出
 * 3. 支援 20 分鐘課堂活動節奏計時 (歷時計時器與 18 分鐘防超時提示)
 * 4. 教師全場凍結機制 (⏸️ 暫停講解 / 快捷鍵 P) 支援觀念精講
 * 5. 無障礙題目大字體切換 (🔍 放大題目)
 * 6. 完整連動 BioGameSuite 與 Google Apps Script (最高分同單元覆蓋)
 */

function cleanUnitTitle(raw) {
  if (!raw) return '精選題庫';
  let str = decodeURIComponent(String(raw)).trim();
  str = str.replace(/[\(（]\s*派卷鎖定\s*[\)）]/g, '').trim();
  str = str.replace(/^課堂指定單元\s*[:：]?\s*/, '').trim();
  if (str.startsWith('(') && str.endsWith(')')) str = str.slice(1, -1).trim();
  if (str.startsWith('（') && str.endsWith('）')) str = str.slice(1, -1).trim();
  if (str.includes(' - ')) {
    const parts = str.split(' - ');
    str = parts[parts.length - 1].trim();
  }
  str = str.replace(/^.*[\\\/]/, '');
  str = str.replace(/\.json$/i, '').trim();
  str = str.replace(/^[\(（]/, '').replace(/[\)）]$/, '').trim();
  str = str.replace(/^(翰林版|康軒版|南一版|翰林|康軒|南一)[_\s-]*/i, '');
  str = str.replace(/^[a-zA-Z]+[0-9]*[_\s-]+/, '');
  return str || raw;
}

// 1. Web Audio API 音效引擎 (支援全域靜音與 iPad 解鎖)
let soundEnabled = true;
class SoundFX {
  constructor() { this.ctx = null; }
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }
  playEat() {
    if (!soundEnabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(500, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(850, this.ctx.currentTime + 0.05);
      gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.05);
    } catch (_) {}
  }
  playPower() {
    if (!soundEnabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(300, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(750, this.ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.25);
    } catch (_) {}
  }
  playBuild() {
    if (!soundEnabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(523.25, this.ctx.currentTime);
      osc.frequency.setValueAtTime(659.25, this.ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.25);
    } catch (_) {}
  }
  playHit() {
    if (!soundEnabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(440, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(220, this.ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.12);
    } catch (_) {}
  }
}
const sfx = new SoundFX();

window.toggleSound = function() {
  soundEnabled = !soundEnabled;
  sfx.init();
  const btn = document.getElementById("sound-btn");
  if (btn) btn.textContent = soundEnabled ? "🔊 音效" : "🔇 靜音";
};

// 2. 備援離線題庫
const FALLBACK_QUESTIONS = [
  {
    q: "粒線體在細胞中主要負責下列哪一項生理功能？",
    options: ["行光合作用製造葡萄糖", "行呼吸作用釋放 ATP 能量", "合成蛋白質", "儲存遺傳物質"],
    ans: 1,
    desc: "粒線體被稱為細胞的發電廠，負責進行呼吸作用將養分分解為 ATP 能量。"
  },
  {
    q: "下列哪一種防禦構造屬於人體抵禦病原體的『特異性防禦（第三道防線）』？",
    options: ["皮膚物理屏障", "血液中的抗體與 B 淋巴細胞", "胃液中的胃酸", "發炎反應"],
    ans: 1,
    desc: "抗體由 B 淋巴細胞分泌，能專一性結合特定病原體，屬於特異性第三道防線。"
  },
  {
    q: "巨噬細胞（白血球）防禦病原體的主要作用方式為何？",
    options: ["分泌抗體", "進行吞噬作用消滅病原體", "製造葉綠素", "進行減數分裂"],
    ans: 1,
    desc: "巨噬細胞屬於非特異性防禦，能變形細胞膜延伸偽足進行吞噬作用。"
  },
  {
    q: "植物細胞中，哪一個胞器具有雙層膜並含有葉綠素？",
    options: ["葉綠體", "核糖體", "液胞", "細胞壁"],
    ans: 0,
    desc: "葉綠體含有葉綠素，機能為吸收光能進行光合作用製造葡萄糖養分。"
  }
];

// 3. 21 x 15 迷宮地圖 (Stage 1, Stage 2, Stage 3)
const STAGE_MAPS = [
  // Stage 1: 微觀細胞防線 (21x15)
  [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,3,0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0,0,4,1],
    [1,0,1,1,0,0,5,0,0,1,1,0,0,5,0,0,1,1,0,0,1],
    [1,0,1,1,0,1,1,1,0,1,1,0,1,1,1,0,1,1,0,1,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,1,0,1,1,2,2,1,1,2,2,1,1,2,2,1,0,1,0,1],
    [1,0,1,0,1,2,2,2,2,1,2,2,1,2,2,2,1,0,1,0,1],
    [1,0,0,0,1,1,1,1,1,1,2,2,1,1,1,1,1,0,0,0,1],
    [1,0,1,0,0,0,5,0,0,0,0,0,0,0,5,0,0,0,1,0,1],
    [1,4,1,1,0,1,1,1,0,1,1,1,0,1,1,1,0,1,1,3,1],
    [1,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,0,1,1,0,0,0,5,0,0,0,1,1,0,1,1,0,1],
    [1,0,0,0,0,1,1,0,1,1,1,1,1,0,1,1,0,0,0,0,1],
    [1,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
  ],
  // Stage 2: 淋巴結防禦網 (21x15)
  [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,4,0,0,1,0,0,0,0,3,1,3,0,0,0,0,1,0,0,3,1],
    [1,0,1,0,1,0,1,1,1,0,1,0,1,1,1,0,1,0,1,0,1],
    [1,0,1,0,0,0,0,5,1,0,0,0,1,5,0,0,0,0,1,0,1],
    [1,0,1,1,1,1,0,0,1,1,2,1,1,0,0,1,1,1,1,0,1],
    [1,0,0,0,0,0,0,0,0,2,2,2,0,0,0,0,0,0,0,0,1],
    [1,1,1,0,1,1,1,0,1,2,2,2,1,0,1,1,1,0,1,1,1],
    [1,3,0,0,0,5,0,0,1,1,1,1,1,0,0,5,0,0,0,4,1],
    [1,1,1,0,1,1,1,0,0,0,0,0,0,0,1,1,1,0,1,1,1],
    [1,0,0,0,0,0,0,0,1,1,2,1,1,0,0,0,0,0,0,0,1],
    [1,0,1,1,1,1,0,0,1,1,2,1,1,0,0,1,1,1,1,0,1],
    [1,0,1,0,0,0,0,5,1,0,0,0,1,5,0,0,0,0,1,0,1],
    [1,0,1,0,1,0,1,1,1,0,1,0,1,1,1,0,1,0,1,0,1],
    [1,3,0,0,1,0,0,0,0,4,1,4,0,0,0,0,1,0,0,4,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
  ],
  // Stage 3: 血管免疫大反攻 (21x15)
  [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,3,0,0,0,0,0,0,1,3,1,3,1,0,0,0,0,0,0,4,1],
    [1,0,1,1,1,1,1,0,1,0,1,0,1,0,1,1,1,1,1,0,1],
    [1,0,1,5,0,0,1,0,0,0,5,0,0,0,1,0,0,5,1,0,1],
    [1,0,1,0,1,0,1,1,1,0,1,0,1,1,1,0,1,0,1,0,1],
    [1,0,0,0,1,0,0,0,0,2,2,2,0,0,0,0,1,0,0,0,1],
    [1,1,1,0,1,1,1,0,2,2,2,2,2,0,1,1,1,0,1,1,1],
    [1,4,0,0,0,0,0,0,2,2,2,2,2,0,0,0,0,0,0,3,1],
    [1,1,1,0,1,1,1,0,2,2,2,2,2,0,1,1,1,0,1,1,1],
    [1,0,0,0,1,0,0,0,0,2,2,2,0,0,0,0,1,0,0,0,1],
    [1,0,1,0,1,0,1,1,1,0,1,0,1,1,1,0,1,0,1,0,1],
    [1,0,1,5,0,0,1,0,0,0,5,0,0,0,1,0,0,5,1,0,1],
    [1,0,1,1,1,1,1,0,1,0,1,0,1,0,1,1,1,1,1,0,1],
    [1,4,0,0,0,0,0,0,1,4,1,4,1,0,0,0,0,0,0,3,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
  ]
];

let currentStageIndex = 0;
let MAP_TILES = JSON.parse(JSON.stringify(STAGE_MAPS[0]));
const TILE_SIZE = 32;
const ROWS = 15;
const COLS = 21;

// 全域遊戲與作戰狀態
let canvas, ctx;
let atp = 0;
let score = 0;
let lives = 3;
let kills = 0;
let answeredTotal = 0;
let answeredCorrect = 0;
let dotsEatenCount = 0;
let wrongList = [];
let animFrame = 0;

let isTimeFrozen = true;
let isTeacherPaused = false;
let isCountingDown = false;
let invulnerableTimer = 0;
let powerModeTimer = 0;
let slowModeTimer = 0;
let isStressFreeMode = false;
let leaderboardData = [];
let turnMode = 3;
let stageDotTotal = 1;
let particles = [];
let toastTimer;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function showFieldToast(text) {
  const el = document.getElementById('field-toast');
  if (!el) return;
  el.textContent = text; el.classList.add('visible');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'), 2400);
}
function emitParticles(x, y, color, count = 10) {
  if(count>=10)burstAt(x,y,color);
  if (reducedMotion) return;
  for (let i=0; i<count; i++) {
    const angle = Math.random()*Math.PI*2, speed = 0.5+Math.random()*2;
    particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:24,max:24,color});
  }
  if (particles.length>160) particles.splice(0, particles.length-160);
}
function respawnGhost(g) {
  const preferred = [[10,7],[10,6],[10,5]];
  const tile = preferred.find(([c,r]) => MAP_TILES[r][c] !== 1);
  g.x = tile[0]*TILE_SIZE; g.y = tile[1]*TILE_SIZE;
  g.dirX = 0; g.dirY = -1;
}
function updateFieldReadout() {
  const setText = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };
  const remaining = MAP_TILES.flat().filter(t=>t===0).length;
  const percentage = Math.round((stageDotTotal-remaining)/stageDotTotal*100);
  const progress = document.getElementById('collect-progress');
  if (progress) progress.value = percentage;
  const label = document.getElementById('collect-label');
  if (label) label.textContent = percentage+'%';
  const detail = document.getElementById('collect-detail');
  setText(detail, '剩餘 '+remaining+' 個能量點 · 本關 '+towers.length+' 座抗體哨站');
  const energy=(selector,value)=>{
    const el=document.querySelector(selector);
    const pct=Math.min(100,Math.ceil(value*100))+'%';
    if(el && el.style.getPropertyValue('--remaining')!==pct)el.style.setProperty('--remaining',pct);
  };
  energy('.legend-mito',powerModeTimer/480);
  energy('.legend-chlo',slowModeTimer/360);
  energy('.legend-bcell',atp/20);
  const effect = document.getElementById('effect-status');
  setText(effect, powerModeTimer>0 ? '⚡ 強效吞噬 · '+Math.ceil(powerModeTimer/60)+'s' : slowModeTimer>0 ? '🌿 全場緩速 · '+Math.ceil(slowModeTimer/60)+'s' : '🧬 巨噬細胞 · 巡航模式');
  const turn = document.getElementById('turn-status');
  setText(turn, turnMode===1 ? '單人防衛任務' : '第 '+(answeredTotal%turnMode+1)+' 位隊員準備作答');
  const button = document.getElementById('btn-build');
  const tile = MAP_TILES[Math.floor((player.y+16)/32)]?.[Math.floor((player.x+16)/32)];
  if (button) button.classList.toggle('build-ready', tile===5 && atp>=20 && !isTimeFrozen && !isTeacherPaused && !isCountingDown);
  const status = document.getElementById('field-status');
  setText(status, isTeacherPaused ? '老師講解中' : isTimeFrozen ? '防線凍結 · 安心思考' : tile===5 ? (atp>=20 ? '哨站就位 · 可召喚 B 細胞' : '建塔需要 20 ATP') : '防線巡航中');
}

let allUnits = [];
let preserveSelectedUnit = new URLSearchParams(window.location.search).has('unit') || new URLSearchParams(window.location.search).has('file');
let questionPool = [];
let towers = [];
let bullets = [];
let floatingTexts = [];

// 課堂 20 分鐘計時器
let sessionElapsedSeconds = 0;
let sessionTimer = null;

function startSessionTimer() {
  if (sessionTimer) return;
  sessionTimer = setInterval(() => {
    if (!isTeacherPaused) {
      sessionElapsedSeconds++;
      const el = document.getElementById("session-time-val");
      if (el) {
        el.textContent = formatSessionTime(sessionElapsedSeconds);
        if (sessionElapsedSeconds >= 1080) { // 18 分鐘
          el.style.color = "#f43f5e";
          el.style.fontWeight = "900";
        }
      }
    }
  }, 1000);
}

function formatSessionTime(totalSec) {
  const m = Math.floor(totalSec / 60).toString().padStart(2, '0');
  const s = (totalSec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

// 教師凍結暫停控制 (快捷鍵 P)
window.togglePause = function(forceState) {
  if (typeof forceState === "boolean") {
    isTeacherPaused = forceState;
  } else {
    isTeacherPaused = !isTeacherPaused;
  }
  // Teacher pause is independent of quiz/result freeze.
  updateFieldReadout();
  const overlay = document.getElementById("pauseOverlay");
  if (overlay) {
    overlay.style.display = isTeacherPaused ? "flex" : "none";
  }
};

// 無障礙題目大字體切換
window.toggleZoom = function() {
  document.body.classList.toggle("font-zoomed");
  const isZoomed = document.body.classList.contains("font-zoomed");
  const btn = document.getElementById("btn-zoom");
  if (btn) btn.textContent = isZoomed ? "🔍 標準" : "🔍 放大";
};

// 取得當前已登入學生資料 (連動 BioGameSuite)
function getAuthenticatedStudent() {
  if (window.BioGameSuite && typeof window.BioGameSuite.getStudent === 'function') {
    const st = window.BioGameSuite.getStudent();
    if (st && st.name) return st;
  }
  try {
    const raw = sessionStorage.getItem("bgs_authed_student");
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return { class: "701", seat: "01", name: "微觀免疫員" };
}

// 玩家（巨噬細胞）
const player = {
  x: 1 * TILE_SIZE,
  y: 1 * TILE_SIZE,
  dirX: 0,
  dirY: 0,
  nextDirX: 0,
  nextDirY: 0,
  speed: 2.2,
  mouthAngle: 0.2
};

// 病原體鬼魂
let ghosts = [];

function initGhostsForStage(stageIdx) {
  if (stageIdx === 0) {
    ghosts = [
      { x: 9 * TILE_SIZE, y: 6 * TILE_SIZE, color: '#ef4444', dirX: 1, dirY: 0, type: 'influenza', name: '流感病毒' },
      { x: 11 * TILE_SIZE, y: 6 * TILE_SIZE, color: '#ec4899', dirX: -1, dirY: 0, type: 'strep', name: '鏈球菌' }
    ];
  } else if (stageIdx === 1) {
    ghosts = [
      { x: 9 * TILE_SIZE, y: 6 * TILE_SIZE, color: '#ef4444', dirX: 1, dirY: 0, type: 'influenza', name: '流感病毒' },
      { x: 11 * TILE_SIZE, y: 6 * TILE_SIZE, color: '#ec4899', dirX: -1, dirY: 0, type: 'strep', name: '鏈球菌' },
      { x: 10 * TILE_SIZE, y: 5 * TILE_SIZE, color: '#a855f7', dirX: 0, dirY: 1, type: 'adeno', name: '腺病毒' }
    ];
  } else {
    ghosts = [
      { x: 8 * TILE_SIZE, y: 6 * TILE_SIZE, color: '#ef4444', dirX: 1, dirY: 0, type: 'influenza', name: '流感病毒' },
      { x: 12 * TILE_SIZE, y: 6 * TILE_SIZE, color: '#ec4899', dirX: -1, dirY: 0, type: 'strep', name: '鏈球菌' },
      { x: 9 * TILE_SIZE, y: 5 * TILE_SIZE, color: '#a855f7', dirX: 0, dirY: 1, type: 'adeno', name: '腺病毒' },
      { x: 10 * TILE_SIZE, y: 7 * TILE_SIZE, color: '#dc2626', dirX: 0, dirY: -1, type: 'boss', name: '超級變異 Boss' }
    ];
  }
}

// 4. 載入中央題庫與 Manifest
async function loadManifestAndUnits() {
  const select = document.getElementById('unit-select');
  try {
    const res = await fetch(`../questions/manifest.json?t=${Date.now()}`);
    if (!res.ok) throw new Error("Manifest not found");
    const manifest = await res.json();
    allUnits = manifest.units || [];

    select.innerHTML = '';
    allUnits.forEach(u => {
      const opt = document.createElement('option');
      opt.value = u.file;
      opt.textContent = cleanUnitTitle(u.title || u.file);
      select.appendChild(opt);
    });

    const params = new URLSearchParams(window.location.search);
    const targetUnit = params.get('unit') || params.get('file');

    if (targetUnit) {
      const decoded = decodeURIComponent(targetUnit);
      const found = allUnits.find(u => u.file.includes(decoded) || u.title?.includes(decoded));
      if (found) {
        select.value = found.file;
        await loadUnitQuestions(found.file);
      } else {
        await loadUnitQuestions(decoded);
      }
    } else if (allUnits.length > 0) {
      select.value = allUnits[0].file;
      await loadUnitQuestions(allUnits[0].file);
    } else {
      questionPool = prepareQuestionPool(FALLBACK_QUESTIONS);
    }
  } catch (err) {
    console.warn("題庫載入降級為離線精選題庫:", err);
    questionPool = prepareQuestionPool(FALLBACK_QUESTIONS);
  }
}

async function loadUnitQuestions(unitFile) {
  try {
    const res = await fetch(`../questions/${unitFile}?t=${Date.now()}`);
    if (!res.ok) throw new Error("Unit not found");
    const data = await res.json();
    const rawList = data.questions || [];
    questionPool = prepareQuestionPool(rawList);
  } catch (err) {
    questionPool = prepareQuestionPool(FALLBACK_QUESTIONS);
  }
}

function prepareQuestionPool(rawList) {
  if (!rawList || rawList.length === 0) rawList = FALLBACK_QUESTIONS;
  const pool = rawList.map(item => {
    let options = [];
    let ansIdx = 0;
    const rawAns = item.answer !== undefined ? item.answer : item.ans;

    if (item.options && Array.isArray(item.options)) {
      options = item.options.map(o => typeof o === 'string' ? o : (o.text || JSON.stringify(o)));
      if (typeof rawAns === 'number') {
        ansIdx = rawAns;
      } else if (typeof rawAns === 'string') {
        const trimmed = rawAns.trim().toUpperCase();
        if (['A','B','C','D'].includes(trimmed)) {
          ansIdx = trimmed.charCodeAt(0) - 65;
        } else {
          const num = parseInt(trimmed, 10);
          ansIdx = !isNaN(num) ? num : (options.findIndex(opt => opt === rawAns.trim()) || 0);
        }
      }
    } else if (item.choices && typeof item.choices === 'object') {
      ['A','B','C','D'].forEach((k, idx) => {
        if (item.choices[k]) options.push(item.choices[k]);
        if (rawAns === k || rawAns === idx || rawAns === String(idx)) ansIdx = idx;
      });
    } else if (item.options && typeof item.options === 'object') {
      ['A','B','C','D'].forEach((k, idx) => {
        if (item.options[k]) options.push(item.options[k]);
        if (rawAns === k || rawAns === idx || rawAns === String(idx)) ansIdx = idx;
      });
    }
    if (options.length < 2) options = ["選項 A", "選項 B", "選項 C", "選項 D"];
    return {
      q: item.question || item.q || "請選出正確的生物學敘述：",
      options,
      ans: ansIdx,
      desc: item.explanation || item.desc || "詳讀課本對應章節以掌握核心概念。"
    };
  });
  return pool.sort(() => Math.random() - 0.5);
}

// 5. 初始化與雙重手勢/按鈕控制
window.addEventListener('DOMContentLoaded', async () => {
  canvas = document.getElementById('gameCanvas');
  ctx = canvas.getContext('2d');
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = COLS * TILE_SIZE * pixelRatio;
  canvas.height = ROWS * TILE_SIZE * pixelRatio;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  loadLeaderboard();
  await loadManifestAndUnits();
  initStage(0);

  document.getElementById('unit-select')?.addEventListener('change', async (e) => {
    preserveSelectedUnit = true;
    await loadUnitQuestions(e.target.value);
  });

  // 鍵盤操控 (支援 WASD, 方向鍵, 空白建召喚 B 細胞, P 暫停)
  window.addEventListener('keydown', (e) => {
    if (e.target?.closest('input, textarea, select, [contenteditable="true"]')) return;
    sfx.init();
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
    if (e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      togglePause();
      return;
    }
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') setPlayerDir(0, -1);
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') setPlayerDir(0, 1);
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') setPlayerDir(-1, 0);
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') setPlayerDir(1, 0);
    if (e.key === ' ' || e.key === 'Enter') tryBuildTower();
  });

  // Pointer events share one path across mouse, pen and iPad touch.
  document.querySelectorAll('.d-btn[data-dir]').forEach(btn => {
    const move = () => {
      sfx.init();
      const dirs = {UP:[0,-1],DOWN:[0,1],LEFT:[-1,0],RIGHT:[1,0]};
      setPlayerDir(...dirs[btn.dataset.dir]);
    };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); move(); btn.classList.add('pressed'); btn.setPointerCapture(e.pointerId); });
    ['pointerup','pointercancel','lostpointercapture'].forEach(type=>btn.addEventListener(type,()=>btn.classList.remove('pressed')));
    btn.addEventListener('click', e => { if(e.detail===0) move(); });
  });
  let swipeStart = null;
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary) return;
    sfx.init(); swipeStart = {x:e.clientX,y:e.clientY}; canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointerup', e => {
    if (!swipeStart) return;
    const dx=e.clientX-swipeStart.x,dy=e.clientY-swipeStart.y; swipeStart=null;
    if (Math.hypot(dx,dy)>16) setPlayerDir(...(Math.abs(dx)>Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)]));
  });
  canvas.addEventListener('pointercancel',()=>{swipeStart=null;});
  document.getElementById('btn-build')?.addEventListener('click', () => { sfx.init(); tryBuildTower(); });
  document.getElementById('btn-restart')?.addEventListener('click', () => { location.reload(); });
  document.getElementById('btn-next-stage')?.addEventListener('click', advanceNextStage);
  document.getElementById('btn-leaderboard')?.addEventListener('click', openLeaderboard);
  document.getElementById('btn-show-board')?.addEventListener('click', saveAndShowLeaderboard);
  document.getElementById('btn-close-leaderboard')?.addEventListener('click', closeLeaderboard);

  // 抽屜設定
  document.getElementById('btn-drawer')?.addEventListener('click', () => {
    document.getElementById('drawer-panel')?.classList.remove('hidden');
  });
  document.getElementById('btn-close-drawer')?.addEventListener('click', () => {
    document.getElementById('drawer-panel')?.classList.add('hidden');
  });
  document.getElementById('btn-apply-drawer')?.addEventListener('click', () => {
    isStressFreeMode = document.getElementById('check-stress-free')?.checked || false;
    turnMode = Number(document.getElementById('select-turn-mode')?.value || 1);
    document.getElementById('drawer-panel')?.classList.add('hidden');
    addFloatingText(isStressFreeMode ? "🧩 已開啟特教無壓力模式 (無限生命)" : "💾 課堂設定已套用", player.x + 16, player.y - 12, "#38bdf8");
    updateUI();
  });

  requestAnimationFrame(gameLoop);
});

function initStage(stageIdx) {
  scenery=null;flares.length=0;document.body.dataset.zone=stageIdx;
  currentStageIndex = stageIdx;
  MAP_TILES = JSON.parse(JSON.stringify(STAGE_MAPS[stageIdx]));
  player.x = 1 * TILE_SIZE;
  player.y = 1 * TILE_SIZE;
  player.dirX = 0; player.dirY = 0; player.nextDirX = 0; player.nextDirY = 0;
  towers = [];
  bullets = [];
  floatingTexts = [];
  initGhostsForStage(stageIdx);
  ghosts.forEach(g => { if (MAP_TILES[g.y/TILE_SIZE][g.x/TILE_SIZE]===1) respawnGhost(g); });
  stageDotTotal = MAP_TILES.flat().filter(t=>t===0).length;
  particles = [];
  powerModeTimer = 0; slowModeTimer = 0;
  const missionTitles = ['細胞防線巡航','淋巴結防禦網','血管免疫大反攻'];
  const title = document.getElementById('mission-title');
  if (title) title.textContent = missionTitles[stageIdx];
  const number = document.getElementById('mission-number');
  if (number) number.textContent = String(stageIdx+1).padStart(2,'0');

  const stageTitles = ["Stage 1", "Stage 2", "Stage 3"];
  const stageBadge = document.getElementById('stage-badge');
  if (stageBadge) stageBadge.textContent = stageTitles[stageIdx] || `Stage ${stageIdx + 1}`;

  // Keep explicit teaching-unit selection; retain default curriculum progression.
  if (stageIdx > 0 && !preserveSelectedUnit && allUnits.length > stageIdx) {
    const unitSelect = document.getElementById('unit-select');
    if (unitSelect) unitSelect.value = allUnits[stageIdx].file;
    loadUnitQuestions(allUnits[stageIdx].file);
  }
  updateUI();
}

function advanceNextStage() {
  document.getElementById('result-modal')?.classList.add('hidden');
  if (currentStageIndex < 2) {
    initStage(currentStageIndex + 1);
    startResumeCountdown(() => {
      startSessionTimer();
    });
  } else {
    initStage(0);
    startResumeCountdown(() => {
      startSessionTimer();
    });
  }
}

function setPlayerDir(dx, dy) {
  player.nextDirX = dx;
  player.nextDirY = dy;
}

function addFloatingText(text, x, y, color = "#ef4444") {
  floatingTexts.push({ text, x, y, timer: 75, color });
  if (floatingTexts.length>8) floatingTexts.shift();
  showFieldToast(text);
}

// 6. 出題與時間凍結 Modal (Light Mode 高對比卡片)
function formatQuestionText(text) {
  const keywords = ["粒線體", "葉綠體", "第一道防線", "第三道防線", "呼吸作用", "光合作用", "ATP", "抗體", "B 淋巴細胞", "巨噬細胞", "特異性結合"];
  let formatted = text;
  keywords.forEach(kw => {
    if (formatted.includes(kw)) {
      formatted = formatted.replaceAll(kw, `<span class="highlight-term">${kw}</span>`);
    }
  });
  return formatted;
}

function triggerQuiz(type, onCorrectCallback) {
  isTimeFrozen = true;
  if (!questionPool || questionPool.length === 0) {
    questionPool = prepareQuestionPool(FALLBACK_QUESTIONS);
  }
  const qObj = questionPool.pop();
  answeredTotal++;
  const turnLabel = document.getElementById('quiz-turn');
  if (turnLabel) turnLabel.textContent = (turnMode===1 ? '單人挑戰' : '第 '+((answeredTotal-1)%turnMode+1)+' 位隊員作答')+' · 第 '+answeredTotal+' 題';

  const modal = document.getElementById('quiz-modal');
  const typeTag = document.getElementById('quiz-type-tag');
  const questionEl = document.getElementById('quiz-question');
  const optionsGrid = document.getElementById('quiz-options');
  const feedbackBox = document.getElementById('quiz-feedback');
  const feedbackText = document.getElementById('feedback-text');
  const closeBtn = document.getElementById('feedback-close-btn');

  modal?.classList.remove('hidden');
  feedbackBox?.classList.add('hidden');
  if (optionsGrid) optionsGrid.innerHTML = '';

  const tagMap = {
    'MITO': '⚡ 粒線體事件 (呼吸作用釋放 ATP)',
    'CHLO': '🌿 葉綠體事件 (光合作用產糖)',
    'TOWER': '🛡️ 第三道防線 (B 淋巴球抗體哨站檢定)',
    'ATP_CHECK': '🧬 ATP 代謝哨卡題'
  };
  if (typeTag) typeTag.textContent = tagMap[type] || '生物學測驗';
  if (questionEl) questionEl.innerHTML = formatQuestionText(qObj.q);

  let isLocked = true;
  setTimeout(() => { isLocked = false; }, 300);

  qObj.options.forEach((optText, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'opt-card';
    btn.dataset.letter='ABCD'[idx]; btn.textContent=optText;
    btn.onclick = () => {
      if (isLocked) return;
      document.querySelectorAll('.opt-card').forEach(b => b.disabled = true);

      if (idx === qObj.ans) {
        answeredCorrect++;
        emitParticles(player.x+16,player.y+16,'#5eead4',18);
        updateUI();
        btn.classList.add('is-correct');
        if(feedbackBox) feedbackBox.dataset.success='yes';
        sfx.playBuild();
        if (feedbackText) feedbackText.innerHTML = `<strong style="color:#059669;">答對了！回場後${({MITO:'啟動強效吞噬',CHLO:'全場緩速並獲得 30 ATP',TOWER:'消耗 20 ATP 建立抗體哨站',ATP_CHECK:'獲得 20 ATP 和 80 分'})[type]||'繼續挑戰'}</strong><br>${qObj.desc}`;
        feedbackBox?.classList.remove('hidden');
        if (closeBtn) {
          closeBtn.disabled = false;
          closeBtn.textContent = "確認觀念，重返防線 🚀";
          closeBtn.onclick = () => {
            modal?.classList.add('hidden');
            startResumeCountdown(onCorrectCallback);
          };
        }
      } else {
        btn.classList.add('is-wrong');
        if(feedbackBox) feedbackBox.dataset.success='no';
        // 同時將正確答案高亮標註為綠色，方便學生立即訂正
        const correctBtn = optionsGrid.children[qObj.ans];
        if (correctBtn) correctBtn.classList.add('is-correct');

        wrongList.push({ q: qObj.q, right: qObj.options[qObj.ans], desc: qObj.desc });
        if (feedbackText) feedbackText.innerHTML = `<strong style="color:#e11d48;">再看一次線索！正解是[${qObj.options[qObj.ans]}]</strong><br>${qObj.desc}`;
        feedbackBox?.classList.remove('hidden');
        if (closeBtn) {
          closeBtn.disabled = true;
          closeBtn.textContent = "請先閱讀觀念解析 (1s)...";
          setTimeout(() => {
            closeBtn.disabled = false;
            closeBtn.textContent = "我吸收觀念了，重返防線 🚀";
          }, 1000);

          closeBtn.onclick = () => {
            modal?.classList.add('hidden');
            startResumeCountdown();
          };
        }
      }
    };
    optionsGrid?.appendChild(btn);
  });
}

// 7. 解凍極速 0.5s 快閃與防貼臉彈開機制
function startResumeCountdown(callback) {
  isCountingDown = true;
  const overlay = document.getElementById('countdown-overlay');
  const numEl = document.getElementById('countdown-num');

  // 防貼臉：將 3.5 格範圍內的鬼魂瞬間彈回中央重生 (0ms 運算)
  ghosts.forEach(g => {
    const dist = Math.hypot(player.x - g.x, player.y - g.y);
    if (dist < TILE_SIZE * 3.5) {
      respawnGhost(g);
    }
  });

  // 0.5 秒半透明金色 GO! 快閃，不阻擋背景迷宮
  if (overlay && numEl) {
    overlay.classList.remove('hidden');
    overlay.style.background = 'rgba(2, 6, 23, 0.45)';
    numEl.textContent = '⚡ GO!';
    numEl.style.fontSize = '54px';
  }

  setTimeout(() => {
    if (overlay) {
      overlay.classList.add('hidden');
      overlay.style.background = '';
    }
    isCountingDown = false;
    isTimeFrozen = false;
    invulnerableTimer = 120; // 2.0 秒無敵閃爍保護
    if (callback) callback();
  }, 500);
}

// 8. 召喚 B 淋巴球架設特異性抗體哨站
function tryBuildTower() {
  if (isTimeFrozen || isCountingDown || isTeacherPaused) return;
  const tileX = Math.floor((player.x + TILE_SIZE / 2) / TILE_SIZE);
  const tileY = Math.floor((player.y + TILE_SIZE / 2) / TILE_SIZE);

  if (MAP_TILES[tileY][tileX] !== 5) { showFieldToast('移動到青色哨站格，再召喚 B 細胞'); return; }
  if (MAP_TILES[tileY][tileX] === 5) {
    if (atp < 20) {
      addFloatingText("⚠️ ATP 能量不足 (需要 20 ATP)", player.x + 16, player.y - 12, "#ef4444");
      return;
    }
    triggerQuiz('TOWER', () => {
      atp -= 20;
      towers.push({ x: tileX * TILE_SIZE + 16, y: tileY * TILE_SIZE + 16, range: 120, cooldown: 0 });
      MAP_TILES[tileY][tileX] = 2;
      sfx.playBuild();
      addFloatingText("🛡️ B 淋巴球抗體哨站建立完成！", player.x + 16, player.y - 12, "#10b981");
      updateUI();
    });
  }
}

// 9. 遊戲主循環
let lastFrameTime = 0, frameAccumulator = 0;
document.addEventListener('visibilitychange', () => { lastFrameTime=0; frameAccumulator=0; });
function gameLoop(time) {
  if (!lastFrameTime) lastFrameTime=time;
  frameAccumulator += Math.min(time-lastFrameTime, 80);
  lastFrameTime=time;
  while(frameAccumulator >= 1000/60) {
    if (!isTimeFrozen && !isCountingDown && !isTeacherPaused) {
      animFrame++; updateGame();
      particles.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.life--;});
      particles=particles.filter(p=>p.life>0);
    }
    frameAccumulator -= 1000/60;
  }
  renderGame();
  if (time - lastReadoutTime >= 100) { updateFieldReadout(); lastReadoutTime = time; }
  requestAnimationFrame(gameLoop);
}

let lastReadoutTime = 0;

function updateGame() {
  if (powerModeTimer > 0) powerModeTimer--;
  if (slowModeTimer > 0) slowModeTimer--;
  if (invulnerableTimer > 0) invulnerableTimer--;

  // Snap only the perpendicular axis near a grid junction for reliable turns.
  if (player.nextDirX && !player.dirX) {
    const alignedY = Math.round(player.y/TILE_SIZE)*TILE_SIZE;
    if (Math.abs(player.y-alignedY)<=player.speed && canMove(player.x+player.nextDirX*player.speed,alignedY)) player.y=alignedY;
  } else if (player.nextDirY && !player.dirY) {
    const alignedX = Math.round(player.x/TILE_SIZE)*TILE_SIZE;
    if (Math.abs(player.x-alignedX)<=player.speed && canMove(alignedX,player.y+player.nextDirY*player.speed)) player.x=alignedX;
  }
  // 移動玩家
  if (canMove(player.x + player.nextDirX * player.speed, player.y + player.nextDirY * player.speed)) {
    player.dirX = player.nextDirX;
    player.dirY = player.nextDirY;
  }
  if (canMove(player.x + player.dirX * player.speed, player.y + player.dirY * player.speed)) {
    player.x += player.dirX * player.speed;
    player.y += player.dirY * player.speed;
  }

  // 吃豆與勝敗判定
  const currCol = Math.floor((player.x + TILE_SIZE / 2) / TILE_SIZE);
  const currRow = Math.floor((player.y + TILE_SIZE / 2) / TILE_SIZE);
  const tileType = MAP_TILES[currRow][currCol];

  if (tileType === 0) {
    MAP_TILES[currRow][currCol] = 2;
    atp += 2;
    score += 10;
    emitParticles(currCol*32+16,currRow*32+16,'#fde68a',4);
    dotsEatenCount++;
    sfx.playEat();
    updateUI();

    // 45 顆豆子觸發一次課堂 ATP 哨卡題
    if (dotsEatenCount > 0 && dotsEatenCount % 45 === 0) {
      triggerQuiz('ATP_CHECK', () => {
        atp += 20;
        score += 80;
        addFloatingText("⚡ ATP 充沛爆發 +20!", player.x + 16, player.y - 12, "#facc15");
        updateUI();
      });
    }

    checkStageClear();

  } else if (tileType === 3) { // 粒線體
    MAP_TILES[currRow][currCol] = 2;
    triggerQuiz('MITO', () => {
      powerModeTimer = 480;
      sfx.playPower();
      addFloatingText("⚡ 粒線體 ATP 爆發 (強效吞噬模式)!", player.x + 16, player.y - 12, "#ff5555");
    });
  } else if (tileType === 4) { // 葉綠體
    MAP_TILES[currRow][currCol] = 2;
    triggerQuiz('CHLO', () => {
      atp += 30;
      slowModeTimer = 360;
      sfx.playPower();
      addFloatingText("🌿 葉綠體光合產糖 (全場緩速)!", player.x + 16, player.y - 12, "#22c55e");
      updateUI();
    });
  }

  if (isTimeFrozen) return;

  // 🛡️ B 淋巴球抗體哨站邏輯
  towers.forEach(t => {
    if (t.cooldown > 0) t.cooldown--;
    if (t.cooldown <= 0) {
      const targetGhost = ghosts.find(g => Math.hypot(t.x - (g.x + 16), t.y - (g.y + 16)) <= t.range);
      if (targetGhost) {
        bullets.push({ x: t.x, y: t.y, targetGhost, speed: 6.5 });
        t.cooldown = 90;
      }
    }
  });

  // 更新抗體子彈位置與專一性結合
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    const dx = (b.targetGhost.x + 16) - b.x;
    const dy = (b.targetGhost.y + 16) - b.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 12) {
      emitParticles(b.x,b.y,'#67e8f9',12);
      respawnGhost(b.targetGhost);
      kills++;
      score += 60;
      sfx.playHit();
      addFloatingText("🎯 特異性結合凝集！", b.targetGhost.x + 16, b.targetGhost.y - 10, "#38bdf8");
      bullets.splice(i, 1);
      updateUI();
    } else {
      b.x += (dx / dist) * b.speed;
      b.y += (dy / dist) * b.speed;
    }
  }

  // 病原體移動與碰撞
  const ghostSpeed = slowModeTimer > 0 ? 0.7 : 1.4;
  ghosts.forEach(g => {
    if (Math.random() < 0.04 || !canMove(g.x + g.dirX * ghostSpeed, g.y + g.dirY * ghostSpeed)) {
      const dirs = [{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}];
      const valid = dirs.filter(d => canMove(g.x + d.x * 2, g.y + d.y * 2));
      if (valid.length > 0) {
        const choice = valid[Math.floor(Math.random() * valid.length)];
        g.dirX = choice.x;
        g.dirY = choice.y;
      }
    }
    if (canMove(g.x + g.dirX * ghostSpeed, g.y + g.dirY * ghostSpeed)) {
      g.x += g.dirX * ghostSpeed;
      g.y += g.dirY * ghostSpeed;
    }

    const pDist = Math.hypot(player.x - g.x, player.y - g.y);
    if (pDist < 20) {
      if (powerModeTimer > 0) {
        emitParticles(g.x+16,g.y+16,'#fbbf24',14);
        respawnGhost(g);
        kills++;
        score += 100;
        sfx.playHit();
        addFloatingText("💥 強效吞噬病原體 +100", player.x + 16, player.y - 12, "#facc15");
        updateUI();
      } else if (invulnerableTimer <= 0) {
        if (!isStressFreeMode) {
          lives--;
          invulnerableTimer = 120;
          emitParticles(player.x+16,player.y+16,'#fb7185',16);
          player.x = 1 * TILE_SIZE;
          player.y = 1 * TILE_SIZE;
          addFloatingText("💔 免疫防線受損!", player.x + 16, player.y - 12, "#ef4444");
          updateUI();
          if (lives <= 0) endGame(false);
        } else {
          addFloatingText("🧩 無壓力防護，抵擋傷害!", player.x + 16, player.y - 12, "#38bdf8");
        }
      }
    }
  });

  // 更新 Floating Text
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y -= 0.5;
    ft.timer--;
    if (ft.timer <= 0) floatingTexts.splice(i, 1);
  }
}

function checkStageClear() {
  let remainingDots = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (MAP_TILES[r][c] === 0) remainingDots++;
    }
  }
  if (remainingDots === 0) {
    endGame(true);
  }
}

function canMove(nextX, nextY) {
  const margin = 3;
  const left = Math.floor((nextX + margin) / TILE_SIZE);
  const right = Math.floor((nextX + TILE_SIZE - margin) / TILE_SIZE);
  const top = Math.floor((nextY + margin) / TILE_SIZE);
  const bottom = Math.floor((nextY + TILE_SIZE - margin) / TILE_SIZE);

  if (left<0 || right>=COLS || top<0 || bottom>=ROWS) return false;
  return (
    MAP_TILES[top][left] !== 1 &&
    MAP_TILES[top][right] !== 1 &&
    MAP_TILES[bottom][left] !== 1 &&
    MAP_TILES[bottom][right] !== 1
  );
}

// 10. 高畫質生物角色 Canvas 繪製
const cellArt=new Map();
function cellSprite(key,color){
  if(cellArt.has(key)) return cellArt.get(key);
  const el=document.createElement('canvas');el.width=el.height=96;
  const p=el.getContext('2d');p.scale(3,3);p.translate(16,16);
  const ink='#092348',white='#fff';
  function dot(x,y,r,c,h=r){
    p.fillStyle=c;p.beginPath();p.ellipse(x,y,r,h,0,0,Math.PI*2);p.fill();
  }
  function line(c,w,...points){
    p.strokeStyle=c;p.lineWidth=w;p.lineJoin=p.lineCap='round';p.beginPath();
    for(let i=0;i<points.length;i+=2)p.lineTo(points[i],points[i+1]);
    p.stroke();
  }
  function gel(a,b){
    const grad=p.createRadialGradient(-4,-6,1,0,0,14);
    grad.addColorStop(0,a);grad.addColorStop(1,b);return grad;
  }
  if(key==='3'||key==='4'){
    const red=key==='3';
    p.rotate(red?.56:-.56);
    dot(0,0,15,red?'#ff66662b':'#5eff922b');
    dot(0,0,13,red?'#ffd7ba':'#d0ff9d',9);
    dot(0,0,11.6,red?gel('#ff9961','#cb2749'):gel('#87ef66','#009879'),7.6);
    if(red)line('#fff4ca',2,-9,0,-6,-3,-3,4,0,-4,3,4,6,-3,9,0);
    else for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)line('#164e45',1.6,i*6-1.6,j*2.7,i*6+1.6,j*2.7);
  }else if(key==='5'){
    line('#62f8ff',1.6,-12,-6,0,-13,12,-6,12,6,0,13,-12,6,-12,-6);
    dot(0,0,10,'#155878');line(white,3,-5,0,5,0);line(white,3,0,-5,0,5);
  }else{
    const hero=key==='hero'||key==='gold', gold=key==='gold', scared=key==='scared';
    const rim=hero?(gold?'#fff6ac':'#aeffff'):scared?'#95ccff':color;
    if(hero){
      for(let i=0;i<8;i++){p.rotate(Math.PI/4);dot(11,0,i%2?3:4,rim);}
      dot(0,0,13,rim);dot(0,0,11.7,gel(white,gold?'#ffa724':'#19bded'));
      dot(0,1,10,ink,6.8);
      for(const x of [-4,4])dot(x,1,1.65,gold?'#ffe866':'#81ffff',3);
      dot(-4,-8,3,white,1.3);dot(0,10,2,rim,1);
    }else{
      if(key==='influenza')for(let i=0;i<9;i++){p.rotate(Math.PI*2/9);line(rim,2,9,0,13,0);dot(13,0,2,rim);}
      const w=key==='strep'?13:11;
      dot(0,0,w+.8,'#ffdedd',11);dot(0,0,w,gel(rim,scared?'#253bc5':'#8a1646'),10.4);
      for(const s of [-1,1]){
        dot(s*4,-1,3.8,white);dot(s*3,-.4,1.9,ink);
        if(!scared)line(ink,2,s*8,-6,s*1,-3);
      }
      line(ink,1.6,-3,6,0,scared?4:5,3,6);
    }
  }
  cellArt.set(key,el);return el;
}
function paintCell(key,x,y,size,color){
  drawToken(ctx,key,x,y,size,color);
}
document.querySelectorAll('canvas[data-cell]').forEach(el=>{
  el.getContext('2d').drawImage(cellSprite(el.dataset.cell),0,0,el.width,el.height);
});

const atlas=new Image(),depth=new Image();
const frames={hero:0,gold:1,influenza:2,strep:3,adeno:4,boss:5,3:6,4:7,tower:8};
let scenery=null;
function drawToken(p,key,x,y,size,color){
  const f=frames[key];
  if(f!==undefined&&atlas.naturalWidth){
    p.drawImage(atlas,f%3*192,Math.floor(f/3)*192,192,192,x-size/2,y-size/2,size,size);
  }else p.drawImage(cellSprite(key,color),x-size/2,y-size/2,size,size);
}
atlas.onload=()=>{
  document.querySelectorAll('canvas[data-cell]').forEach(el=>{
    const p=el.getContext('2d');p.clearRect(0,0,el.width,el.height);
    drawToken(p,el.dataset.cell,el.width/2,el.height/2,el.width);
  });
};
atlas.src='cells.webp';
depth.onload=()=>{scenery=null};
depth.src='depth.webp';
function makeReef(){
 const board=document.createElement('canvas');board.width=1344;board.height=960;
 const p=board.getContext('2d');p.scale(2,2);
 const s=currentStageIndex;
 const [base,mid,light,edge]=[
 ['#04132f','#105395','#249cdd','#86faff'],
 ['#031f28','#086052','#12ab84','#bcffba'],
 ['#200d29','#802548','#d04867','#ffbc94']][s];
 p.fillStyle=base;p.fillRect(0,0,672,480);
 if(depth.naturalWidth){
   p.globalAlpha=s?.19:.36;p.drawImage(depth,0,0,672,480);p.globalAlpha=1;
 }
 for(let j=0;j<32;j++){
   p.save();p.translate(j*149%672,j*217%480);p.rotate(j*.7);
   p.globalAlpha=.17;p.fillStyle=mid;p.strokeStyle=light;p.lineWidth=s===2?6:1.2;
   p.beginPath();p.ellipse(0,0,9+j%12,s===2?7:11+j%8,0,0,7);p.fill();p.stroke();
   if(s===1)for(let a=0;a<5;a++){p.rotate(1.26);p.beginPath();p.arc(6,0,4,0,7);p.fillStyle=edge;p.fill()}
   p.restore();
 }
 const links=new Path2D();
 MAP_TILES.forEach((row,r)=>row.forEach((v,c)=>{
   if(v!==1)return;
   const x=c*32+16,y=r*32+16;
   links.moveTo(x,y);links.lineTo(x+.01,y);
   if(row[c+1]===1){links.moveTo(x,y);links.lineTo(x+32,y)}
   if(MAP_TILES[r+1]?.[c]===1){links.moveTo(x,y);links.lineTo(x,y+32)}
   if(row[c+1]===1&&MAP_TILES[r+1]?.[c]===1&&MAP_TILES[r+1]?.[c+1]===1){
     for(let m=3;m<32;m+=3){links.moveTo(x+m,y);links.lineTo(x+m,y+32)}
   }
 }));
 p.lineCap=p.lineJoin='round';
 function coat(w,y,col){p.save();p.translate(0,y);p.strokeStyle=col;p.lineWidth=w;p.stroke(links);p.restore()}
 coat(32,2,'#010719aa');coat(29,0,mid);coat(27,-1,edge);coat(25,-.4,light);
 coat(23,0,mid);coat(20,1,base);coat(19,1,mid);
 const sheen=p.createLinearGradient(0,0,672,480);
 for(let a=0;a<=12;a++)sheen.addColorStop(a/12,a%2?'#ffffff12':'#03093166');
 coat(22,0,sheen);coat(10,-5,'#b5ffff12');coat(3,-9,'#edffff30');
 MAP_TILES.forEach((row,r)=>row.forEach((v,c)=>{
   if(v!==1)return;
   for(let i=0;i<3;i++){
     const k=(c*53+r*11+i*23)%17;
     p.beginPath();p.arc(c*32+9+k,r*32+10+k*7%13,1+(k%5)*.63,0,7);
     p.fillStyle='#08134c29';p.fill();p.lineWidth=.7;p.strokeStyle='#c7ffff39';p.stroke();
   }
 }));
 return board;
}
const flares=[];
function burstAt(x,y,color){
 if(!reducedMotion)flares.push({x,y,color,start:animFrame});
}
function drawFlares(){
 for(let i=flares.length-1;i>=0;i--){
   const f=flares[i],t=(animFrame-f.start)/26;
   if(t>=1||t<0){flares.splice(i,1);continue}
   ctx.save();ctx.translate(f.x,f.y);ctx.globalAlpha=(1-t)*.86;
   ctx.strokeStyle=f.color;ctx.lineWidth=3*(1-t);ctx.beginPath();ctx.arc(0,0,8+30*t,0,7);ctx.stroke();
   for(let j=0;j<8;j++){
     ctx.rotate(Math.PI/4);ctx.fillStyle=f.color;ctx.fillRect(14+t*30,-1,7*(1-t),2)
   }
   ctx.restore();
 }
}

function renderGame() {
  ctx.clearRect(0, 0, 672, 480);
  if(!scenery)scenery=makeReef();
  ctx.drawImage(scenery,0,0,672,480);
  const tick=reducedMotion?0:animFrame;
  if(!reducedMotion)for(let j=0;j<32;j++){
    ctx.fillStyle='#c3ffff57';ctx.beginPath();ctx.arc((j*137+tick*.09)%672,(j*81+480-tick*.13%480)%480,.6+j%3*.35,0,7);ctx.fill()
  }
  // 地圖牆壁與豆子
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const type = MAP_TILES[r][c];
      const x = c * TILE_SIZE;
      const y = r * TILE_SIZE;

      if(type===0){
        const i=x+16,j=y+16;
        ctx.fillStyle='#ffaf2428';ctx.beginPath();ctx.arc(i,j,6,0,7);ctx.fill();
        ctx.fillStyle='#ffbc36';ctx.beginPath();ctx.arc(i,j,3.2,0,7);ctx.fill();
        ctx.fillStyle='#fffac1';ctx.beginPath();ctx.arc(i-.5,j-.8,2.2,0,7);ctx.fill();
      }else if(type>=3&&type<=5){
        paintCell(String(type),x+16,y+16,32+1.5*Math.sin(tick*.06+c));
      }
    }
  }

  // B 淋巴球 Y 字型抗體砲塔
  towers.forEach(t => {
    paintCell('tower',t.x,t.y,31);
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.range, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 抗體子彈
  bullets.forEach(b => {
    ctx.save();ctx.translate(b.x,b.y);ctx.strokeStyle='#afffff';ctx.lineWidth=2.4;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-4,-4);ctx.lineTo(0,0);ctx.lineTo(4,-4);ctx.moveTo(0,0);ctx.lineTo(0,5);ctx.stroke();ctx.restore();
  });

  particles.forEach(p=>{ctx.globalAlpha=p.life/p.max;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,2.4,0,Math.PI*2);ctx.fill();});ctx.globalAlpha=1;
  drawFlares();
  // 巨噬細胞
  if (invulnerableTimer === 0 || Math.floor(invulnerableTimer / 8) % 2 === 0) {
    const px = player.x + 16, py = player.y + 16;
    const wave=reducedMotion?0:Math.sin(animFrame*.085);
    ctx.save();
    ctx.shadowColor=powerModeTimer>0?'#ffb523':'#30ffff';ctx.shadowBlur=9;
    paintCell(powerModeTimer>0?'gold':'hero',px,py,40+wave*1.6);ctx.restore();
  }

  // 病原體鬼魂
  ghosts.forEach(g => {
    const gx = g.x + 16, gy = g.y + 16;
    paintCell(powerModeTimer>0?'scared':g.type,gx,gy+Math.sin(tick*.07+gx/50)*1.2,g.type==='boss'?40:34,g.color);
  });

  ctx.textAlign = 'left';
  // Floating Text 漂浮字幕
  floatingTexts.forEach(ft => {
    ctx.fillStyle = ft.color;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    const half=Math.min(330,ctx.measureText(ft.text).width/2+4);
    const sx=Math.min(672-half,Math.max(half,ft.x)),sy=Math.max(16,ft.y);
    ctx.lineWidth=3;ctx.strokeStyle='#041027';ctx.strokeText(ft.text,sx,sy,660);ctx.fillText(ft.text,sx,sy,660);
  });
}

function updateUI() {
  updateFieldReadout();
  const atpEl = document.getElementById('atp-val');
  if (atpEl) atpEl.textContent = atp;
  const corEl = document.getElementById('correct-count');
  if (corEl) corEl.textContent = answeredCorrect;
  const livesEl = document.getElementById('lives-val');
  if (livesEl) livesEl.textContent = isStressFreeMode ? "∞ (無限)" : '❤️'.repeat(Math.max(0, lives));
}

// 11. 結算防偽證書卡片 (Classroom Light Mode 現代風格)
function endGame(isClear = false) {
  isTimeFrozen = true;
  if (sessionTimer) {
    clearInterval(sessionTimer);
    sessionTimer = null;
  }
  const modal = document.getElementById('result-modal');
  modal?.classList.remove('hidden');

  const student = getAuthenticatedStudent();

  // 更新身分水印與隊員姓名
  const watermarkEl = document.getElementById('cert-watermark');
  if (watermarkEl) watermarkEl.textContent = `${student.class} ${student.seat} ${student.name}`;
  const userEl = document.getElementById('cert-user');
  if (userEl) userEl.textContent = `${student.class} 班 ${student.seat} 號 ${student.name}`;

  document.getElementById('final-score').textContent = score;
  const acc = answeredTotal > 0 ? Math.round((answeredCorrect / answeredTotal) * 100) : 0;
  document.getElementById('final-accuracy').textContent = `${acc}%`;
  document.getElementById('final-kills').textContent = kills;
  document.getElementById('final-stage').textContent = `Stage ${currentStageIndex + 1}`;

  // 金銀銅評等徽章
  const medalBadge = document.getElementById('cert-medal-badge');
  if (medalBadge) {
    if (acc >= 85) {
      medalBadge.textContent = "🥇 國家金牌免疫研究員認證 🥇";
      medalBadge.style.background = "linear-gradient(135deg, #f59e0b, #d97706)";
    } else if (acc >= 70) {
      medalBadge.textContent = "🥈 國家銀牌免疫研究員認證 🥈";
      medalBadge.style.background = "linear-gradient(135deg, #94a3b8, #64748b)";
    } else {
      medalBadge.textContent = "🥉 國家銅牌免疫研究員認證 🥉";
      medalBadge.style.background = "linear-gradient(135deg, #b45309, #78350f)";
    }
  }

  const randNum = Math.floor(1000 + Math.random() * 9000);
  const verifyCode = `PAC-${randNum}`;
  const secEl = document.getElementById('security-code');
  if (secEl) secEl.textContent = verifyCode;

  // 錯題回顧清單
  const wrongBox = document.getElementById('wrong-summary');
  const wrongListEl = document.getElementById('wrong-list');
  if (wrongList.length > 0) {
    wrongBox?.classList.remove('hidden');
    if (wrongListEl) {
      wrongListEl.innerHTML = '';
      wrongList.forEach(item => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${item.q}</strong><br><span style="color:#059669; font-weight:700;">正確解答：${item.right}</span><br><span style="color:#475569;">${item.desc}</span>`;
        wrongListEl.appendChild(li);
      });
    }
  } else {
    wrongBox?.classList.add('hidden');
  }

  // 準備剪貼簿備份文本
  const copyText = `【生物小精靈：微觀免疫大作戰 成果證書】
防衛隊員：${student.class}班 ${student.seat}號 ${student.name}
作戰總分：${score} 分
命中率：${acc}%
消滅病原體：${kills} 隻
通關階段：Stage ${currentStageIndex + 1}
課堂歷時：${formatSessionTime(sessionElapsedSeconds)}
防偽碼：${verifyCode}
------------------------------
${wrongList.length > 0 ? '待訂正錯題：\n' + wrongList.map(w => `• ${w.q}（正確：${w.right}）`).join('\n') : '🎉 全數答對，觀念融會貫通！'}`;

  const copyArea = document.getElementById("copyResult");
  if (copyArea) copyArea.value = copyText;
}

// 叫起通用三階段結算彈窗 (黃金單一入口，徹底消除雙胞胎按鈕衝突)
window.triggerPacmanGasSubmit = function() {
  if (typeof showScoreSubmitModal === "function") {
    const student = getAuthenticatedStudent();
    const acc = answeredTotal > 0 ? Math.round((answeredCorrect / answeredTotal) * 100) : 0;
    showScoreSubmitModal({
      gameTitle: "人體免疫小精靈：微觀免疫大作戰",
      gameId: "pacman",
      score: score,
      scoreDisplay: `${score} 分 (Stage ${currentStageIndex + 1} · 答對率 ${acc}% · 擊殺 ${kills} 隻病原體)`,
      duration: `課堂歷時 ${formatSessionTime(sessionElapsedSeconds)} (Stage ${currentStageIndex + 1})`,
      initialClass: student.class || "701",
      initialSeat: student.seat || "01",
      initialName: student.name || "微觀免疫員",
      onBonusChallenge: () => {
        advanceNextStage();
      },
      onRetry: () => {
        location.reload();
      }
    });
  }
};

// 複製成績文字檔至剪貼簿 (斷網備用)
window.copyPacmanCertText = function() {
  const copyArea = document.getElementById("copyResult");
  const statusEl = document.getElementById("copyStatus");
  if (!copyArea) return;
  copyArea.style.display = "block";
  copyArea.select();
  try {
    document.execCommand('copy');
    if (statusEl) statusEl.textContent = "✅ 已成功複製學習成果與錯題紀錄至剪貼簿！";
  } catch (err) {
    if (statusEl) statusEl.textContent = "⚠️ 請手動複製或截圖畫面儲存。";
  }
  copyArea.style.display = "none";
};

// 12. 課堂英雄排行榜 (Leaderboard)
function loadLeaderboard() {
  try {
    const raw = localStorage.getItem("pacman_leaderboard_v5.0");
    leaderboardData = raw ? JSON.parse(raw) : [];
  } catch (e) { leaderboardData = []; }
}

function saveAndShowLeaderboard() {
  const student = getAuthenticatedStudent();
  const acc = answeredTotal > 0 ? Math.round((answeredCorrect / answeredTotal) * 100) : 0;
  const verifyCode = document.getElementById('security-code')?.textContent || "PAC-8812";

  leaderboardData.push({
    name: `${student.class} ${student.seat} ${student.name}`,
    score: score,
    acc: `${acc}%`,
    stage: `Stage ${currentStageIndex + 1}`,
    code: verifyCode,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  });

  leaderboardData.sort((a, b) => b.score - a.score);
  leaderboardData = leaderboardData.slice(0, 10);
  try {
    localStorage.setItem("pacman_leaderboard_v5.0", JSON.stringify(leaderboardData));
  } catch (_) {}

  document.getElementById('result-modal')?.classList.add('hidden');
  openLeaderboard();
}

function openLeaderboard() {
  const modal = document.getElementById('leaderboard-modal');
  const tbody = document.querySelector('#leaderboard-table tbody');
  if (tbody) {
    tbody.innerHTML = '';
    if (leaderboardData.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:16px; color:#64748b;">尚無排行榜紀錄</td></tr>';
    } else {
      leaderboardData.forEach((item, idx) => {
        const tr = document.createElement('tr');
        const badge = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `${idx + 1}`;
        tr.innerHTML = `
          <td><b>${badge}</b></td>
          <td><b>${item.name}</b></td>
          <td style="color:#0284c7; font-weight:800;">${item.score}</td>
          <td>${item.acc}</td>
          <td>${item.stage}</td>
          <td><code style="font-family:monospace; color:#d97706; background:#fef3c7; padding:2px 6px; border-radius:4px;">${item.code}</code></td>
        `;
        tbody.appendChild(tr);
      });
    }
  }
  modal?.classList.remove('hidden');
}

function closeLeaderboard() {
  document.getElementById('leaderboard-modal')?.classList.add('hidden');
}

// 支援外部啟動呼叫 (BioGameSuite 登入完畢後自動喚醒)
window.startGame = function() {
  isTimeFrozen = false;
  isTeacherPaused = false;
  startSessionTimer();
};

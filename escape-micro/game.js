/**
 * 微觀特攻隊：細胞世界大暴走 (Microverse Escape) — 高質感動態升級版 (micro1)
 * 保留 100% 原有契約：三關 6 / 5 / 5 共 16 個探索節點精準座標、manifest.json 連線選單、
 * escape-adapter.js 共用題庫適配、全場/分關/不限時倒數、教師預覽與 score-submit-modal.js 沙盒隔離。
 */

'use strict';

const $ = id => document.getElementById(id);

const BG = [
  'assets/scene0.webp?v=micro1',
  'assets/scene1.webp?v=micro1',
  'assets/scene2.webp?v=micro1',
  'assets/scene3.webp?v=micro1'
];

// 原生關卡與 16 道微觀生物精選試題 (6 / 5 / 5，座標 100% 保留不變)
const DEFAULT_LEVELS = [
  {
    name: "細胞城市交通大亂",
    desc: "運輸系統發生大塞車！檢查細胞城市的故障節點，恢復物資配送。",
    reward: "運輸通行徽章",
    quota: { '易': 4, '中': 2, '難': 0 },
    items: [
      ["運輸閘門", 21, 45, "細胞最外層主要負責控制物質進出的構造是？", ["細胞膜", "細胞核", "細胞壁", "液胞"], 0, "細胞膜控制物質進出細胞。"],
      ["能源塔", 54, 28, "負責進行呼吸作用、釋放能量的重要胞器是？", ["葉綠體", "粒線體", "細胞壁", "液胞"], 1, "粒線體與細胞呼吸作用有關。"],
      ["調度中心", 75, 36, "動物細胞與植物細胞都具有哪一構造？", ["細胞壁", "葉綠體", "細胞膜", "大型中央液胞"], 2, "細胞膜存在於動物細胞及植物細胞。"],
      ["貨運列車", 37, 68, "植物細胞中，哪一種構造常用來儲存水分及其他物質？", ["液胞", "細胞核", "細胞膜", "粒線體"], 0, "液胞可儲存水分及其他物質。"],
      ["綠色貨箱", 68, 70, "葉肉細胞進行光合作用，主要與哪一構造有關？", ["粒線體", "細胞膜", "葉綠體", "細胞核"], 2, "葉綠體內的葉綠素可吸收光能。"],
      ["中央導航", 89, 55, "控制細胞多數生命活動的重要構造是？", ["液胞", "細胞核", "細胞壁", "葉綠體"], 1, "細胞核含遺傳物質，與生命活動控制有關。"]
    ]
  },
  {
    name: "細胞防衛系統失控",
    desc: "防衛基地的生物掃描器故障！透過細胞與顯微鏡的觀察知識，修正錯誤判讀。",
    reward: "防衛識別徽章",
    quota: { '易': 1, '中': 3, '難': 1 },
    items: [
      ["防護罩", 22, 48, "細胞膜可以幫助細胞做到什麼？", ["製造全部能量", "選擇性控制物質進出", "負責光合作用", "固定所有細胞形狀"], 1, "細胞膜是細胞與外界物質交換的關鍵。"],
      ["監控平台", 45, 30, "使用顯微鏡觀察標本時，應先使用哪一種倍率找尋影像？", ["高倍率", "低倍率", "任意倍率都一樣", "只用目鏡"], 1, "先使用低倍率，更容易找到觀察目標。"],
      ["警報主機", 68, 48, "當顯微鏡的總放大倍率增加，通常視野範圍會如何變化？", ["變大", "不變", "變小", "完全消失"], 2, "倍率越高，看到的視野範圍通常越小。"],
      ["辨識終端", 81, 72, "用顯微鏡觀察細胞，應把標本放在哪裡？", ["載物臺上", "目鏡上", "光源下面", "調節輪旁"], 0, "玻片標本放在載物臺上觀察。"],
      ["檢查通道", 33, 76, "下列哪一項是細胞學說的核心概念？", ["只有動物由細胞組成", "細胞是生物體構造與功能的基本單位", "細胞都能行光合作用", "細胞全部具有細胞壁"], 1, "細胞是生物體構造與功能的基本單位。"]
    ]
  },
  {
    name: "生命核心的最後危機",
    desc: "生命核心即將停止！結合前兩關的知識，重啟整座微觀城市。",
    reward: "生命核心認證",
    quota: { '易': 0, '中': 2, '難': 3 },
    items: [
      ["核心控制台", 49, 53, "一般植物與動物細胞中，含有主要遺傳物質且與控制生命活動有關的是？", ["細胞核", "細胞壁", "液胞", "細胞膜"], 0, "細胞核是細胞的重要控制中心。"],
      ["能量環", 28, 30, "細胞要維持生命活動，通常需要持續取得什麼？", ["只有光線", "能量", "只有泥土", "只有氧氣"], 1, "生命活動需要能量。"],
      ["修復臂", 72, 33, "成熟植物細胞通常比動物細胞多哪一構造？", ["細胞膜", "細胞質", "細胞壁", "細胞核"], 2, "植物細胞通常具有細胞壁。"],
      ["中央檔案", 26, 72, "下列哪一種構造可見於一般植物細胞，但一般動物細胞沒有？", ["粒線體", "葉綠體", "細胞膜", "細胞核"], 1, "葉綠體常見於能進行光合作用的綠色植物細胞。"],
      ["最後開關", 79, 73, "要讓受損的細胞系統恢復，首先應做哪件事？", ["忽略異常", "觀察並找出問題原因", "隨意啟動全部裝置", "將所有構造當作相同"], 1, "先觀察、蒐集證據，再判斷與處理問題。"]
    ]
  }
];

let levels = JSON.parse(JSON.stringify(DEFAULT_LEVELS));

const dialogue = [
  ['哇！細胞城市比我想像的還塞！點我會噴出 O₂ 氧氣泡泡喔！', '粒線體發電、葉綠體行光合作用，別搞混啦！', '太棒了！交通節點修復完畢，準備開啟細胞膜通道！'],
  ['防衛基地有點緊張……小心病毒觸手會拍擊防護罩！', '先用低倍率找目標，再轉高倍率觀察更清楚！', '防衛解除！警報終於安靜，可以進入生命核心了！'],
  ['生命核心與兩側粒線體正在瘋狂放電！', '最後幾個故障點，拜託微觀特攻隊隊長啦！', '成功重啟！這一次真的不是我的功勞……大概！']
];

const YEKO_QUIPS = [
  '「啵啵 O₂！粒線體是發電廠，負責呼吸作用釋放能量！」',
  '「葉綠體是太陽能板，但植物根部細胞通常沒有葉綠體喔！」',
  '「細胞膜像大樓警衛，選擇性控制物質進出細胞！」',
  '「口訣記起來：顯微鏡先低倍再高倍，高倍視野會變小！」',
  '「植物細胞比動物細胞通常多了細胞壁、葉綠體與大液胞！」',
  '「細胞核藏著遺傳物質，是整座細胞城市的總指揮中心！」'
];

const beats = [
  ['🚦 運輸危機突然升級！', '交通號誌變成紫色，快遞車全面停擺。葉可：「加油！還有其他故障節點要修！」'],
  ['🛡️ 系統正在重新掃描！', '防衛基地全區警報作響。葉可：「連我都被判定成可疑目標，檢查一定要更仔細！」'],
  ['⚡ 核心開始恢復光芒！', '中央控制台發出微弱光芒。葉可：「前面觀察沒有白費！再修復剩下節點就能回家！」']
];

// 遊戲執行狀態
let stage = -1;
let solved = [new Set(), new Set(), new Set()];
let rewards = [];
let active = -1;
let remaining = 600;
let ticking = false;
let teacherPreview = false;
let modalOpen = false;
let wrongAttempts = {};
let wrongTotal = 0;
let combo = 0;
let beatFired = [false, false, false];
let startTime = 0;
let muted = false;
let dialogIdx = 0;
let ritualCleanup = null;
let comboTimer = null;
let yekoBubbleTimer = null;

// 60fps 特效與音效實例
let fx = null;
let sfx = null;

function initFX() {
  if (!fx && typeof window.MicroverseFX === 'function' && $('fxCanvas')) {
    fx = new window.MicroverseFX($('fxCanvas'));
  }
  if (!sfx && typeof window.MicroverseAudio === 'function') {
    sfx = new window.MicroverseAudio();
    sfx.setMuted(muted);
  }
}

function startFXLoop() {
  initFX();
  fx?.startLoop();
}

function stopFXLoop() {
  fx?.stopLoop();
}

// URL 參數與學生模式隔離
const PARAMS = new URLSearchParams(location.search);
const studentMode = PARAMS.get('student') === '1' || window.__ESCAPE_STUDENT_EXPORT__ === true;
const isTeacherPreviewParam = PARAMS.get('preview') === 'teacher' && PARAMS.get('student') !== '1';

if (studentMode) {
  document.body.classList.add('is-student-mode');
  ['teacherToggle', 'teacher', 'settings', 'quickStageChoices', 'teacherPreviewBtn', 'addTimeBtn'].forEach(id => {
    const el = $(id);
    if (el) el.style.setProperty('display', 'none', 'important');
  });
}

// 計時器變數
const clampMinutes = (v, fallback, max = 120) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 1 && n <= max ? Math.round(n) : fallback;
};

let timeMode = PARAMS.get('clock') === 'stage' || PARAMS.get('mode') === 'stage' ? 'stage' : 'total';
let totalMinutes = clampMinutes(PARAMS.get('total') || PARAMS.get('timer'), 10);
let stageMinutes = [4, 3, 3];
if (PARAMS.has('times')) {
  const parts = PARAMS.get('times').split(',').map(Number);
  if (parts.length === 3 && parts.every(v => Number.isInteger(v) && v >= 1 && v <= 60)) {
    stageMinutes = parts;
  }
}
let timerOff = PARAMS.get('timer') === 'off' || PARAMS.get('notime') === '1';
let deadline = 0;
let sessionStarted = false;
let sessionEnded = false;

function fmt(s) {
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

function updateClock() {
  if (timerOff) {
    $('timer').textContent = '⏱ 不限時';
    $('timer').classList.remove('urgent');
    return;
  }
  if (!teacherPreview) {
    $('timer').textContent = '⏱ ' + fmt(Math.max(0, remaining));
    $('timer').classList.toggle('urgent', remaining <= 60 && remaining > 0);
  }
}

function beginClock(reset = false) {
  if (teacherPreview || stage < 0 || stage > 2 || sessionEnded || timerOff) {
    ticking = false;
    return;
  }
  if (timeMode === 'total') {
    if (!sessionStarted || reset) {
      deadline = Date.now() + totalMinutes * 60000;
      sessionStarted = true;
      startTime = Date.now();
    }
  } else {
    deadline = Date.now() + stageMinutes[stage] * 60000;
  }
  ticking = true;
  remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  updateClock();
}

function addMinutes(mins = 3) {
  if (timerOff || sessionEnded) return;
  const addedSec = mins * 60;
  deadline += addedSec * 1000;
  remaining += addedSec;
  ticking = true;
  updateClock();
  $('timeoutOverlay').classList.add('hidden');
  speak(`太好了！老師授權延長 ${mins} 分鐘，我們繼續加油！`);
}

function finishTime() {
  if (sessionEnded || timerOff) return;
  ticking = false;
  remaining = 0;
  updateClock();
  const earnedBadges = rewards.length ? rewards.map(x => '🏅 ' + x).join('　') : '已完成的節點紀錄已保留';
  $('timeoutBadgesArea').textContent = earnedBadges;
  $('timeoutOverlay').classList.remove('hidden');
}

function speak(s) {
  const speech = $('speech');
  if (speech) speech.textContent = s;
  const btn = $('yekoBtn');
  if (btn) {
    btn.classList.remove('bounce');
    void btn.offsetWidth;
    btn.classList.add('bounce');
  }
}

function showYekoBubble(text) {
  const b = $('yekoBubble');
  if (!b) return;
  b.textContent = text;
  b.classList.remove('hidden');
  clearTimeout(yekoBubbleTimer);
  yekoBubbleTimer = setTimeout(() => b.classList.add('hidden'), 4200);
}

function triggerYekoInteract() {
  sfx?.playOxygenPop();
  fx?.triggerOxygenBubbles(6.2, 82);
  const actor = $('stageYekoActor');
  if (actor) {
    actor.classList.remove('hop');
    void actor.offsetWidth;
    actor.classList.add('hop');
    setTimeout(() => actor.classList.remove('hop'), 540);
  }
  const btn = $('yekoBtn');
  if (btn) {
    btn.classList.remove('bounce');
    void btn.offsetWidth;
    btn.classList.add('bounce');
  }
  const quip = YEKO_QUIPS[Math.floor(Math.random() * YEKO_QUIPS.length)];
  showYekoBubble(quip);
  speak(quip.replace(/[「」]/g, ''));
}

function setBg(n) {
  const bg = $('bg');
  if (!bg) return;
  const url = BG[n] || BG[0];
  bg.style.backgroundImage = `url("${url}")`;
}

function showStoryBeat(k) {
  if (beatFired[k] || !beats[k]) return;
  beatFired[k] = true;
  const [title, desc] = beats[k];
  const banner = $('storyBeatBanner');
  const text = $('storyBeatText');
  if (banner && text) {
    text.textContent = `${title} ${desc}`;
    banner.classList.remove('hidden');
    banner.style.animation = 'none';
    void banner.offsetWidth;
    banner.style.animation = 'bannerPop 4.2s cubic-bezier(0.16, 1, 0.3, 1) forwards';
    setTimeout(() => banner.classList.add('hidden'), 4200);
  }
  speak(desc);
}

/* ==================== 雙開細胞膜通道閘門轉場 ==================== */
function playMembraneGateTransition(channelIdx, onMid, onDone) {
  const doors = $('membraneDoors');
  if (!doors) {
    if (onMid) onMid();
    if (onDone) onDone();
    return;
  }
  const labels = ['CHANNEL 01', 'CHANNEL 02', 'CHANNEL 03'];
  if ($('mdChannelNum')) $('mdChannelNum').textContent = labels[Math.min(2, channelIdx)];
  if ($('mdChannelStatus')) $('mdChannelStatus').textContent = 'UNLOCKING...';
  doors.classList.add('active', 'closed');
  doors.classList.remove('unlocked');
  sfx?.playGateOpen();

  setTimeout(() => {
    if ($('mdChannelStatus')) $('mdChannelStatus').textContent = 'OPEN';
    doors.classList.add('unlocked');
    if (onMid) onMid();
  }, 520);
  setTimeout(() => {
    doors.classList.remove('closed');
    if (onDone) onDone();
  }, 980);
  setTimeout(() => {
    doors.classList.remove('active', 'unlocked');
  }, 1720);
}

function syncChannelChips() {
  levels.forEach((lv, idx) => {
    const chip = $(`channelChip${idx}`);
    if (!chip) return;
    const cleared = solved[idx].size === lv.items.length;
    chip.classList.toggle('cleared', cleared);
    chip.classList.toggle('active', idx === stage && !cleared);
  });
}

function getTotalSolved() {
  return solved.reduce((acc, s) => acc + s.size, 0);
}

// 切換關卡
function changeStage(n, preview = false) {
  if (sessionEnded && !preview && n >= 0) return;
  closeModal();
  closeQuestion();
  clearRitual();
  $('channelRitualOverlay')?.classList.add('hidden');

  stage = n;
  teacherPreview = preview;
  wrongAttempts = {};
  dialogIdx = 0;
  $('spots').innerHTML = '';
  $('home').classList.toggle('hidden', n !== -1);
  $('hint').classList.toggle('hidden', n < 0 || n > 2);
  $('teacher').classList.add('hidden');
  $('scene').classList.toggle('teacherInspect', Boolean(preview));

  if (n === -1) {
    $('stageTitle').textContent = '微觀特攻隊';
    $('status').textContent = '細胞世界大暴走';
    $('stageDescription').textContent = '準備啟動微觀縮放裝置，修復細胞世界三重危機！';
    setBg(0);
    ticking = false;
    remaining = (timeMode === 'total' ? totalMinutes : stageMinutes[0]) * 60;
    updateClock();
    syncChannelChips();
    stopFXLoop();
    return;
  }

  if (n === 3) {
    $('status').textContent = '完整通關';
    setBg(3);
    showEnding();
    return;
  }

  $('status').textContent = `第 ${n + 1} 關`;
  setBg(n + 1);
  startFXLoop();
  fx?.setStage(n);

  if (preview) {
    $('timer').textContent = '⏱ 預覽模式';
    $('timer').classList.remove('urgent');
    ticking = false;
  } else {
    beginClock();
  }

  $('stageTitle').textContent = `第 ${n + 1} 關｜${levels[n].name}`;
  $('stageDescription').textContent = levels[n].desc;
  renderSpots();
  syncChannelChips();
  speak(dialogue[n][0]);
}

// 渲染熱點與細胞膜通道鎖芯羅盤
function renderSpots() {
  if (stage < 0 || stage > 2) return;
  const lev = levels[stage];
  const spots = $('spots');
  spots.innerHTML = '';
  const solvedNodes = [];

  lev.items.forEach((q, i) => {
    const isSolved = solved[stage].has(i);
    if (isSolved) solvedNodes.push([q[1], q[2]]);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hotspot' + (isSolved ? ' solved' : '');
    b.style.setProperty('--spot-index', i);
    b.style.left = q[1] + '%';
    b.style.top = q[2] + '%';
    b.innerHTML = `${isSolved ? '✓' : '✦'}<span class="tip">${q[0]}</span>`;
    b.title = (isSolved ? '已修復：' : '探索線索：') + q[0];
    b.setAttribute('aria-label', (isSolved ? '已修復：' : '探索線索：') + q[0]);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      openQuestion(i);
    });
    spots.appendChild(b);
  });

  const totalSolved = getTotalSolved();
  $('totalProgress').textContent = `${totalSolved} / 16`;
  if ($('hubCountText')) $('hubCountText').textContent = `${solved[stage].size}/${lev.items.length}`;
  if ($('hubGems')) {
    $('hubGems').innerHTML = lev.items.map((_, i) => `<span class="hubGem ${solved[stage].has(i) ? 'lit' : ''}"></span>`).join('');
  }
  if ($('stageDots')) {
    $('stageDots').innerHTML = lev.items.map((_, i) => `<span class="dot ${solved[stage].has(i) ? 'on' : ''}"></span>`).join('');
  }
  $('badges').textContent = '🏅 ' + (rewards.length ? rewards.join('・') : '尚未取得徽章');
  syncChannelChips();
  fx?.setSolvedNodes(solvedNodes);
}

// 彈窗管理
function showModal(html) {
  $('modal').innerHTML = html;
  $('overlay').classList.remove('hidden');
  modalOpen = true;
}
function closeModal() {
  $('overlay').classList.add('hidden');
  modalOpen = false;
}
function closeQuestion() {
  $('questionOverlay')?.classList.add('hidden');
  active = -1;
}

// 開啟清透冰川白科技風題目彈窗
function openQuestion(i) {
  if (sessionEnded || stage < 0 || stage > 2) return;
  active = i;
  const q = levels[stage].items[i];
  const isSolved = solved[stage].has(i);
  sfx?.playOpen();

  $('qNodeTitle').textContent = (isSolved ? '✅ ' : '🔬 ') + q[0];
  $('qCountMeta').textContent = `探索節點 ${i + 1} / ${levels[stage].items.length} · ${levels[stage].name}`;
  $('qDiffBadge').textContent = teacherPreview ? '教師預覽' : (isSolved ? '已修復' : '微觀檢測');
  $('qText').textContent = q[3];

  const choicesEl = $('choices');
  choicesEl.innerHTML = '';
  q[4].forEach((c, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'choice';
    b.dataset.option = String(k);
    b.innerHTML = `<b>${'ABCD'[k]}</b><span>${c}</span>`;
    if (teacherPreview || isSolved) {
      b.disabled = true;
      if (k === q[5]) b.classList.add('correct');
    } else {
      b.addEventListener('click', () => answer(i, k));
    }
    choicesEl.appendChild(b);
  });

  const fb = $('feedback');
  const backBtn = $('back');
  backBtn.classList.remove('primary');

  if (teacherPreview) {
    fb.classList.remove('hidden', 'is-wrong');
    fb.textContent = '【教師預覽解析】' + q[6];
    backBtn.textContent = '返回場景';
    backBtn.onclick = closeQuestion;
  } else if (isSolved) {
    fb.classList.remove('hidden', 'is-wrong');
    fb.textContent = '✅ 已修復！' + q[6];
    backBtn.textContent = '返回場景';
    backBtn.onclick = closeQuestion;
  } else {
    fb.classList.add('hidden');
    fb.textContent = '';
    backBtn.textContent = '暫時返回探索';
    backBtn.onclick = closeQuestion;
  }

  $('questionOverlay').classList.remove('hidden');
}

// 作答邏輯（含病毒觸手拍擊防護罩裂痕 & 能量晶片飛射鎖芯）
function answer(i, ans) {
  const q = levels[stage].items[i];
  const key = stage + '-' + i;
  if (solved[stage].has(i)) return;

  const fb = $('feedback');

  if (ans !== q[5]) {
    wrongAttempts[key] = (wrongAttempts[key] || 0) + 1;
    wrongTotal += 1;
    combo = 0;
    fx?.setCombo(0);
    fx?.triggerVirusTentacleSlam();
    sfx?.playVirusSlam();

    const sc = $('scene');
    if (sc) {
      sc.classList.remove('shield-shake');
      void sc.offsetWidth;
      sc.classList.add('shield-shake');
    }
    const actor = $('stageYekoActor');
    if (actor) {
      actor.classList.remove('startled');
      void actor.offsetWidth;
      actor.classList.add('startled');
      setTimeout(() => actor.classList.remove('startled'), 480);
    }

    const b = $('choices').querySelector(`[data-option="${ans}"]`);
    if (b) {
      b.classList.add('wrong');
      b.disabled = true;
    }
    const clue = wrongAttempts[key] >= 2
      ? '｜關鍵提示：' + q[6].replace(/。$/, '') + '。'
      : '｜先排除不符合特徵的選項，再試一次。';
    fb.classList.remove('hidden');
    fb.classList.add('is-wrong');
    fb.textContent = '⚠️ 病毒觸手拍擊防護罩！葉可：別灰心，再試一次' + clue;
    speak(wrongAttempts[key] >= 2 ? '我們換個角度，看看題目的關鍵詞！' : '哇！防護罩出現裂痕了，快再觀察一次！');
    showYekoBubble('哇！病毒觸手來了！答對就能修復防護罩裂痕！');
    return;
  }

  // 答對
  solved[stage].add(i);
  combo += 1;
  fx?.setCombo(combo);
  if (combo >= 2) sfx?.playCombo(combo);
  else sfx?.playCorrect(solved[stage].size);

  $('choices').querySelectorAll('[data-option]').forEach(b => {
    b.disabled = true;
    if (Number(b.dataset.option) === ans) b.classList.add('correct');
  });

  fb.classList.remove('hidden', 'is-wrong');
  fb.textContent = '✅ 修復成功！' + q[6];
  const backBtn = $('back');
  backBtn.textContent = '繼續探索 →';
  backBtn.classList.add('primary');
  backBtn.onclick = () => {
    closeQuestion();
    renderSpots();
    fx?.healShieldCracks();
    fx?.triggerChipFlight(q[1], q[2], combo, () => {
      sfx?.playChipLock();
      const hub = $('membraneHubAnchor');
      if (hub) {
        hub.classList.remove('pulse');
        void hub.offsetWidth;
        hub.classList.add('pulse');
      }
    });

    const actor = $('stageYekoActor');
    if (actor) {
      actor.classList.remove('hop');
      void actor.offsetWidth;
      actor.classList.add('hop');
      setTimeout(() => actor.classList.remove('hop'), 540);
    }

    if (combo >= 2) {
      const cb = $('comboBanner');
      if (cb) {
        cb.textContent = `⚡ ${combo} 連擊共振！ATP 能量倍增 ×${combo}`;
        cb.classList.remove('hidden');
        clearTimeout(comboTimer);
        comboTimer = setTimeout(() => cb.classList.add('hidden'), 2200);
      }
      showYekoBubble(`太神啦！${combo} 連擊，能量晶片飛進細胞膜通道囉！`);
    }

    if (solved[stage].size === levels[stage].items.length) {
      setTimeout(() => levelComplete(), 720);
    } else if (solved[stage].size === Math.ceil(levels[stage].items.length / 2)) {
      showStoryBeat(stage);
    } else {
      speak(dialogue[stage][1]);
    }
  };
}

/* ==================== 過關「細胞膜通道親手解鎖小儀式」 ==================== */
function clearRitual() {
  if (typeof ritualCleanup === 'function') {
    ritualCleanup();
    ritualCleanup = null;
  }
}

function certificateHtml(k, preview = false) {
  const l = levels[k];
  return `
    <div class="certificate">
      <div class="seal">🏅</div>
      <div class="cert-title">微觀世界通關獎狀</div>
      <div class="cert-level">第 ${k + 1} 關｜${l.name}</div>
      <div class="cert-name">${l.reward}</div>
      <div class="cert-foot">${preview ? '教師預覽樣張｜不代表學生實際通關' : '微觀特攻隊 · 任務完成認證'}</div>
    </div>
  `;
}

function buildChannelRitual(idx, isPreview, onUnlocked) {
  clearRitual();
  const box = $('ritualBox');
  const promptEl = $('ritualPrompt');
  const stageEl = $('ritualStage');
  const certWrap = $('ritualCertWrap');
  const contBtn = $('ritualContinueBtn');
  stageEl.innerHTML = '';

  if (isPreview) {
    box.classList.add('hidden');
    certWrap.innerHTML = certificateHtml(idx, true);
    certWrap.classList.remove('hidden');
    contBtn.classList.add('hidden');
    $('ritualTeacherClose').classList.remove('hidden');
    return;
  }

  box.classList.remove('hidden');
  certWrap.classList.add('hidden');
  contBtn.classList.remove('hidden');
  contBtn.disabled = true;
  $('ritualTeacherClose').classList.add('hidden');

  if (idx === 0) {
    // 儀式 I：載體蛋白閘門拉桿
    promptEl.textContent = '通道儀式 I：點擊「載體蛋白閘門拉桿」，讓阻塞物資恢復通透！';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'leverGateBtn';
    btn.innerHTML = '<span class="leverKnob">⇄</span><span class="leverText">點擊拉開</span>';
    let done = false;
    btn.addEventListener('click', () => {
      if (done) return;
      done = true;
      btn.classList.add('open');
      btn.querySelector('.leverText').textContent = '通道已開';
      promptEl.textContent = '✨ 載體蛋白開啟成功！雙開細胞膜閘門即將解鎖！';
      sfx?.playChannelUnlock();
      onUnlocked();
    });
    stageEl.appendChild(btn);
  } else if (idx === 1) {
    // 儀式 II：醣蛋白受體辨識轉盤
    promptEl.textContent = '通道儀式 II：點擊兩個受體轉盤，讓黃色缺口朝上對齊綠色箭頭！';
    const row = document.createElement('div');
    row.className = 'receptorRow';
    const angles = [[90, 180, 270][Math.floor(Math.random() * 3)], [90, 180, 270][Math.floor(Math.random() * 3)]];
    let done = false;
    angles.forEach((deg, k) => {
      const unit = document.createElement('div');
      unit.className = 'receptorUnit';
      const ptr = document.createElement('div');
      ptr.className = 'receptorPtr';
      ptr.textContent = '▼';
      const wheel = document.createElement('button');
      wheel.type = 'button';
      wheel.className = 'receptorWheel';
      wheel.style.transform = `rotate(${deg}deg)`;
      wheel.setAttribute('aria-label', `旋轉受體轉盤 ${k + 1}`);
      wheel.addEventListener('click', () => {
        if (done) return;
        angles[k] += 90;
        wheel.style.transform = `rotate(${angles[k]}deg)`;
        const ok = angles[k] % 360 === 0;
        wheel.classList.toggle('aligned', ok);
        sfx?.tone(ok ? 880 : 440, 0.09, 'triangle', 0.08);
        if (angles.every(a => a % 360 === 0)) {
          done = true;
          promptEl.textContent = '✨ 醣蛋白辨識通過！防衛細胞膜通道即將開啟！';
          sfx?.playChannelUnlock();
          onUnlocked();
        }
      });
      unit.append(ptr, wheel);
      row.appendChild(unit);
    });
    stageEl.appendChild(row);
  } else {
    // 儀式 III：ATP 能量幫浦長按充能
    promptEl.textContent = '通道儀式 III：長按「ATP 能量幫浦」注入生物電能至 100%！';
    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:8px;';
    wrap.innerHTML = `
      <button type="button" class="atpHoldBtn" id="atpHoldBtn" aria-label="長按 ATP 能量幫浦">
        <svg class="atpRingSvg" viewBox="0 0 132 132">
          <circle class="atpRingBg" cx="66" cy="66" r="60"></circle>
          <circle class="atpRingFill" id="atpRingFill" cx="66" cy="66" r="60"></circle>
        </svg>
        <span class="atpCoreIcon">⚡</span>
      </button>
      <div class="atpPct" id="atpPct">按住充能：0%</div>
    `;
    stageEl.appendChild(wrap);
    const pad = wrap.querySelector('#atpHoldBtn');
    const fill = wrap.querySelector('#atpRingFill');
    const pct = wrap.querySelector('#atpPct');
    const C = 377;
    const dur = 1100;
    let holding = false, done = false, t0 = 0, raf = 0;

    const tickHold = (now) => {
      if (!holding || done) return;
      const p = Math.min(1, (now - t0) / dur);
      fill.style.strokeDashoffset = String(C * (1 - p));
      pct.textContent = `注入 ATP 電能：${Math.round(p * 100)}%`;
      if (p >= 1) {
        done = true; holding = false;
        pct.textContent = '✨ 生命核心通道完全啟動！100%';
        promptEl.textContent = '🎉 恭喜你解鎖三道細胞膜通道！';
        sfx?.playChannelUnlock();
        onUnlocked();
        return;
      }
      raf = requestAnimationFrame(tickHold);
    };
    const startHold = (e) => {
      if (e?.cancelable) e.preventDefault();
      if (done || holding) return;
      holding = true;
      t0 = performance.now();
      sfx?.tone(330, 0.35, 'sine', 0.08, 0, 720);
      raf = requestAnimationFrame(tickHold);
    };
    const stopHold = () => {
      if (done) return;
      holding = false;
      cancelAnimationFrame(raf);
      fill.style.strokeDashoffset = String(C);
      pct.textContent = '按住充能：0%';
    };
    pad.addEventListener('pointerdown', startHold);
    pad.addEventListener('pointerup', stopHold);
    pad.addEventListener('pointerleave', stopHold);
    pad.addEventListener('pointercancel', stopHold);
    ritualCleanup = () => cancelAnimationFrame(raf);
  }
}

function levelComplete() {
  if (sessionEnded) return;
  if (timeMode === 'stage') ticking = false;
  const name = levels[stage].reward;
  if (!teacherPreview && !rewards.includes(name)) rewards.push(name);

  $('ritualAwardTitle').textContent = name;
  $('ritualAwardStage').textContent = `第 ${stage + 1} 關｜${levels[stage].name}`;
  $('ritualDesc').textContent = `葉可：${dialogue[stage][2]}`;
  $('ritualContinueBtn').textContent = stage === 2 ? '🏆 開啟閘門檢視最終成果' : '▶ 開啟細胞膜通道前往下一關';

  buildChannelRitual(stage, teacherPreview, () => {
    $('ritualContinueBtn').disabled = false;
  });
  $('channelRitualOverlay').classList.remove('hidden');
}

function previewCertificate(k) {
  $('ritualAwardTitle').textContent = levels[k].reward;
  $('ritualAwardStage').textContent = `第 ${k + 1} 關｜${levels[k].name}`;
  $('ritualDesc').textContent = '教師預覽獎狀樣張';
  buildChannelRitual(k, true, () => {});
  $('channelRitualOverlay').classList.remove('hidden');
}

// 最終結算畫面
function showEnding() {
  stopFXLoop();
  ticking = false;
  sfx?.playChannelUnlock();
  speak('我們成功啦！你才是這次真正的微觀特攻隊隊長！');
  const elapsedSec = Math.max(0, Math.floor((Date.now() - (startTime || Date.now())) / 1000));
  const timeStr = fmt(elapsedSec);
  const totalSolved = getTotalSolved();

  const html = `
    <div class="eyebrow">MICROVERSE ESCAPE · COMPLETE</div>
    <div style="font-size:3rem;line-height:1;margin:8px 0">🏆</div>
    <h2 style="color:#7dd3fc">🎉 生命核心重啟成功！</h2>
    <p>三道危機完全解除！細胞交通恢復順暢、防衛基地重新識別，生命核心再次綻放璀璨光芒。</p>
    <div style="background:rgba(2,132,199,0.2);border:1.5px solid #38bdf8;border-radius:12px;padding:12px;margin:10px 0">
      <div style="color:#7dd3fc;font-weight:800;margin-bottom:4px">🏅 獲得榮譽認證：</div>
      <div style="font-size:1.1rem;color:#fef08a;font-weight:900">${rewards.length ? rewards.join('　|　') : '教師全關卡瀏覽樣張'}</div>
      <div style="color:#cbd5e1;font-size:.9rem;margin-top:4px">修復節點：${totalSolved} / 16　｜　總歷時：${timeStr}　｜　重試：${wrongTotal} 次</div>
    </div>
    <div class="nextStepCard">
      <strong>📸 挑戰達成！下一步：</strong>點擊下方「🚀 查看結算與交卷檢核」完成成績上傳與平板歸還檢核。
    </div>
    <div class="modalBtns">
      <button id="submitGasScoreBtn" class="primaryBtn" type="button">🚀 查看結算與交卷檢核</button>
      <button id="copyResultBtn" class="goldBtn" type="button">📋 複製探險紀錄</button>
      <button id="again" class="softBtn" type="button">↻ 返回首頁</button>
    </div>
  `;
  showModal(html);

  $('submitGasScoreBtn').onclick = () => {
    stopFXLoop();
    ticking = false;
    if (typeof window.showScoreSubmitModal === 'function') {
      window.showScoreSubmitModal({
        theme: 'scifi',
        gameIcon: '🔬',
        gameTitle: '微觀特攻隊：細胞世界大暴走',
        gameId: 'escape-micro',
        score: Math.round((totalSolved / 16) * 100),
        scoreDisplay: `${totalSolved} / 16 節點修復`,
        duration: timeStr,
        accuracy: `${totalSolved}/16`,
        errorCount: wrongTotal,
        onBonusChallenge: () => resetAllAndStart(),
        onRetry: () => resetAllAndStart()
      });
    }
  };

  $('again').onclick = () => {
    solved = [new Set(), new Set(), new Set()];
    rewards = [];
    wrongTotal = 0;
    combo = 0;
    sessionStarted = false;
    sessionEnded = false;
    beatFired = [false, false, false];
    changeStage(-1);
  };

  $('copyResultBtn').onclick = async () => {
    const text = `🔬 微觀特攻隊：細胞世界大暴走｜探險戰報\n🏅 榮譽認證：${rewards.join('、') || '微觀世界守護者'}\n✅ 修復節點：${totalSolved} / 16\n⏱️ 探索歷時：${timeStr}\n🎉 任務圓滿達成，特此證明！`;
    try { await navigator.clipboard.writeText(text); } catch (_) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
      } catch (err) {}
    }
    $('copyNoticeOverlay').classList.remove('hidden');
  };
}

function resetAllAndStart() {
  solved = [new Set(), new Set(), new Set()];
  rewards = [];
  wrongTotal = 0;
  combo = 0;
  sessionStarted = false;
  sessionEnded = false;
  beatFired = [false, false, false];
  fx?.setCombo(0);
  playMembraneGateTransition(0, () => changeStage(0));
}

/* ==================== 題庫標準化與 manifest.json 連線 ==================== */
const labels = ['A', 'B', 'C', 'D'];

function normalizeQuestion(q) {
  if (!q || typeof q.question !== 'string' || !Array.isArray(q.options) || q.options.length < 2) return null;
  let ans = q.answer;
  if (typeof ans === 'string') {
    const idx = labels.indexOf(ans.trim().toUpperCase());
    ans = idx >= 0 ? idx : q.options.findIndex(o => o && o.trim() === q.answer.trim());
  }
  if (!Number.isInteger(ans) || ans < 0 || ans >= q.options.length) ans = 0;
  const diffStr = String(q.difficulty || '中');
  const difficulty = (diffStr.includes('易') || diffStr.includes('簡單') || diffStr === '1') ? '易'
    : (diffStr.includes('難') || diffStr === '3') ? '難' : '中';
  return {
    id: q.id || 'micro-' + Math.random().toString(36).substring(2, 7),
    question: q.question.trim(),
    options: q.options.map(o => String(o).trim()),
    answer: ans,
    difficulty,
    explanation: q.explanation || '正確解答為：' + q.options[ans]
  };
}

function assignQuestions(pool) {
  const normList = (pool || []).map(normalizeQuestion).filter(Boolean);
  let safePool = normList.length ? normList : [];
  if (safePool.length < 16) {
    const origLen = safePool.length || 1;
    let i = 0;
    while (safePool.length < 16) {
      const base = safePool[i % origLen] || DEFAULT_LEVELS[0].items[0];
      safePool.push({
        id: (base.id || 'q') + '-rep-' + safePool.length,
        question: base.question || base[3],
        options: base.options || base[4],
        answer: base.answer !== undefined ? base.answer : base[5],
        difficulty: base.difficulty || '中',
        explanation: base.explanation || base[6]
      });
      i++;
    }
  }
  const groups = { '易': [], '中': [], '難': [] };
  safePool.slice().sort(() => Math.random() - 0.5).forEach(q => groups[q.difficulty].push(q));
  const newLevels = JSON.parse(JSON.stringify(DEFAULT_LEVELS));
  newLevels.forEach(lvl => {
    const picked = [];
    const quota = lvl.quota || { '易': 2, '中': 2, '難': 1 };
    for (const lv of ['易', '中', '難']) {
      for (let n = 0; n < quota[lv]; n++) if (groups[lv].length) picked.push(groups[lv].pop());
    }
    while (picked.length < lvl.items.length) {
      const rest = ['易', '中', '難'].flatMap(k => groups[k]);
      picked.push(rest.length ? groups[rest[0].difficulty].pop() : safePool[Math.floor(Math.random() * safePool.length)]);
    }
    picked.sort(() => Math.random() - 0.5);
    lvl.items.forEach((item, idx) => {
      const q = picked[idx];
      item[3] = q.question; item[4] = q.options; item[5] = q.answer; item[6] = q.explanation;
    });
  });
  return newLevels;
}

async function loadManifestAndPopulateSelect() {
  const select = $('unitSelect');
  if (!select) return;
  try {
    let res = null;
    for (const url of ['../questions/manifest.json?t=' + Date.now(), 'questions/manifest.json']) {
      try { const r = await fetch(url); if (r.ok) { res = r; break; } } catch (_) {}
    }
    if (!res) throw new Error('無法連線題庫清單');
    const manifest = await res.json();
    select.innerHTML = '<option value="demo">✨ 微觀細胞世界示範題庫 (16 題原生試題)</option>';
    if (Array.isArray(manifest.publishers)) {
      manifest.publishers.forEach(pub => {
        if (pub.status === 'placeholder' || !Array.isArray(pub.semesters)) return;
        pub.semesters.forEach(sem => {
          if (!Array.isArray(sem.units) || sem.units.length === 0) return;
          const grp = document.createElement('optgroup');
          grp.label = `📘 ${pub.name} - ${sem.name}`;
          sem.units.forEach(un => {
            const opt = document.createElement('option');
            opt.value = un.file;
            opt.textContent = `${un.title} (${un.count} 題)`;
            grp.appendChild(opt);
          });
          select.appendChild(grp);
        });
      });
    }
    const targetUnit = PARAMS.get('unit') || PARAMS.get('file');
    if (targetUnit) {
      select.value = targetUnit;
      await switchUnit(targetUnit);
    } else if ($('loadInfo')) {
      $('loadInfo').textContent = '✅ 已連線全平台題庫；當前採用「微觀細胞世界示範題庫 (16 題)」。';
    }
  } catch (err) {
    if ($('loadInfo')) $('loadInfo').textContent = '展示模式：使用內建 16 題微觀生物試題。';
  }
}

async function switchUnit(unitPath) {
  const badge = $('unitLoadedBadge');
  const info = $('loadInfo');
  if (!unitPath || unitPath === 'demo' || unitPath === 'FAST_DEFAULT') {
    levels = JSON.parse(JSON.stringify(DEFAULT_LEVELS));
    if (badge) badge.textContent = '✅ 當前題庫：微觀細胞世界示範題庫 (16 題)';
    if (info) info.textContent = '展示模式：使用內建 16 題微觀生物試題。';
    if (stage >= 0 && stage <= 2) renderSpots();
    return;
  }
  try {
    let res = null;
    for (const u of ['../questions/' + unitPath, 'questions/' + unitPath]) {
      try { const r = await fetch(u); if (r.ok) { res = r; break; } } catch (_) {}
    }
    if (!res) throw new Error('找不到題庫檔案');
    const data = await res.json();
    const rawList = data.questions || (Array.isArray(data) ? data : []);
    if (!rawList.length) throw new Error('該單元無可用題目');
    levels = assignQuestions(rawList);
    const selectedText = $('unitSelect')?.options[$('unitSelect').selectedIndex]?.text || unitPath;
    if (badge) badge.textContent = '✅ 已連線題庫：' + selectedText;
    if (info) info.textContent = `✅ 成功載入！共 ${rawList.length} 題，已依 6/5/5 分關派發。`;
    if (stage >= 0 && stage <= 2) renderSpots();
  } catch (err) {
    levels = JSON.parse(JSON.stringify(DEFAULT_LEVELS));
    if (badge) badge.textContent = '⚠️ 載入失敗，已切回示範題庫';
  }
}

/* ==================== 學生派卷 QR Code 生成器 ==================== */
function generateStudentQR() {
  const qrArea = $('studentQRArea');
  const qrBox = $('studentQRCode');
  const urlInput = $('studentUrlInput');
  const testLink = $('testStudentLaunchLink');
  if (!qrArea || !qrBox || !urlInput) return;

  const qp = new URLSearchParams();
  qp.set('student', '1');
  const unitVal = $('unitSelect')?.value || 'demo';
  if (unitVal && unitVal !== 'demo') qp.set('unit', unitVal);
  if ($('noTimeCheck')?.checked) {
    qp.set('timer', 'off');
  } else {
    const cMode = $('timeModeSelect')?.value || 'total';
    qp.set('clock', cMode);
    if (cMode === 'total') qp.set('total', String(clampMinutes($('totalMinutesInput')?.value, 10)));
    else qp.set('times', [clampMinutes($('timeStage0')?.value, 4, 60), clampMinutes($('timeStage1')?.value, 3, 60), clampMinutes($('timeStage2')?.value, 3, 60)].join(','));
  }
  const devMode = $('deviceMode')?.value || 'solo';
  if (devMode) qp.set('mode', devMode);

  const finalUrl = `${location.protocol}//${location.host}${location.pathname}?${qp.toString()}`;
  urlInput.value = finalUrl;
  if (testLink) testLink.href = finalUrl;
  qrArea.classList.remove('hidden');
  qrBox.innerHTML = '';
  let rendered = false;
  if (window.QRCode) {
    try {
      new QRCode(qrBox, { text: finalUrl, width: 165, height: 165, colorDark: '#041c2c', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
      rendered = true;
    } catch (_) {}
  }
  if (!rendered) {
    qrBox.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=170x170&data=${encodeURIComponent(finalUrl)}" alt="派發 QR Code" style="width:170px;height:170px;border-radius:8px">`;
  }
}

function copyStudentUrl() {
  const url = $('studentUrlInput')?.value;
  if (!url) return;
  navigator.clipboard.writeText(url).then(() => {
    if ($('copyUrlFeedback')) $('copyUrlFeedback').textContent = '✅ 已成功複製學生派發網址！';
    setTimeout(() => { if ($('copyUrlFeedback')) $('copyUrlFeedback').textContent = ''; }, 3000);
  }).catch(() => prompt('請手動複製學生派發網址：', url));
}

/* ==================== 冷熱距離感應顯微掃描準星 ==================== */
function setupRadarScanner() {
  const scene = $('scene');
  const lens = $('lens');
  if (!scene || !lens) return;
  let hideTimer = null;
  let prevNear = -1;

  function updateRadar(e) {
    if (stage < 0 || stage > 2 || !$('questionOverlay').classList.contains('hidden')) return;
    const r = scene.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const x = Math.max(0.02, Math.min(0.98, (e.clientX - r.left) / r.width));
    const y = Math.max(0.04, Math.min(0.96, (e.clientY - r.top) / r.height));

    lens.style.left = (x * r.width) + 'px';
    lens.style.top = (y * r.height) + 'px';
    lens.classList.add('visible');
    fx?.setPointer(x, y, true);

    const lev = levels[stage];
    let best = Infinity;
    let near = -1;
    lev.items.forEach((q, i) => {
      if (solved[stage].has(i)) return;
      const d = Math.hypot((x - q[1] / 100) * r.width, (y - q[2] / 100) * r.height);
      if (d < best) { best = d; near = i; }
    });
    const maxDetect = Math.max(220, Math.min(r.width, r.height) * 0.42);
    const prox = best < Infinity ? Math.max(0, Math.min(1, 1 - best / maxDetect)) : 0;
    fx?.setProximity(prox);

    if (best > Math.max(66, Math.min(r.width, r.height) * 0.1)) near = -1;

    const pill = $('lensRadarPill');
    if (pill) {
      if (near >= 0) pill.textContent = '🎯 鎖定節點！點擊檢測';
      else if (prox > 0.62) pill.textContent = '🔥 高能反應！超近了';
      else if (prox > 0.34) pill.textContent = '✨ 細胞訊號增強…';
      else pill.textContent = '🔎 搜尋中';
    }
    lens.classList.toggle('found', near >= 0);
    fx?.setNearby(near >= 0 ? [lev.items[near][1], lev.items[near][2]] : null);
    [...$('spots').children].forEach((b, i) => b.classList.toggle('nearby', i === near));

    if (near >= 0 && near !== prevNear && !teacherPreview) sfx?.playNear();
    prevNear = near;

    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      lens.classList.remove('visible');
      fx?.setPointer(x, y, false);
    }, 900);
  }

  scene.addEventListener('pointermove', updateRadar);
  scene.addEventListener('pointerleave', () => {
    clearTimeout(hideTimer);
    lens.classList.remove('visible');
    fx?.setPointer(0.5, 0.5, false);
    fx?.setNearby(null);
  });
}

function renderMap() {
  const holder = $('mapStages');
  if (!holder) return;
  holder.innerHTML = levels.map((lv, i) => `
    <div class="mapStage">
      <strong>${solved[i].size === lv.items.length ? '✓ ' : '🧬 '}第 ${i + 1} 關｜${lv.name}</strong>
      <small>已修復 ${solved[i].size} / ${lv.items.length} 個節點</small>
    </div>
  `).join('');
}

/* ==================== 初始化與事件綁定 ==================== */
function init() {
  initFX();
  setupRadarScanner();

  const timeModeSelect = $('timeModeSelect');
  const noTimeCheck = $('noTimeCheck');
  function syncTimerUI() {
    const isStage = timeModeSelect?.value === 'stage';
    if ($('stageTimesRow')) $('stageTimesRow').style.display = isStage ? 'flex' : 'none';
    if ($('totalMinutesLabel')) $('totalMinutesLabel').style.display = isStage ? 'none' : 'inline-flex';
    if ($('introDuration')) {
      $('introDuration').textContent = noTimeCheck?.checked ? '特教友善模式（不限時）' : isStage ? '各關獨立倒數' : `挑戰時間：全場 ${$('totalMinutesInput')?.value || 10} 分鐘`;
    }
  }
  timeModeSelect?.addEventListener('change', () => { timeMode = timeModeSelect.value; syncTimerUI(); });
  $('totalMinutesInput')?.addEventListener('change', syncTimerUI);
  noTimeCheck?.addEventListener('change', () => { timerOff = noTimeCheck.checked; syncTimerUI(); });

  $('start')?.addEventListener('click', () => {
    sfx?.unlock();
    resetAllAndStart();
  });

  $('story')?.addEventListener('click', () => {
    showModal(`
      <div class="eyebrow">MICROVERSE STORY</div>
      <h2>📖 故事背景</h2>
      <p>校園中一臺未知的縮小裝置突然啟動！當你睜開眼睛，眼前已是一座由微觀生命組成的科幻城市。只有解除三道異常，親手解鎖三道細胞膜通道，才能啟動傳送裝置回到正常世界。</p>
      <p>你將和原創生物夥伴「葉可」一同探索，點擊葉可還能噴發氧氣泡泡並取得生物口訣喔！</p>
      <div class="modalBtns"><button class="primaryBtn" id="storyOk" type="button">我知道了，準備挑戰</button></div>
    `);
    $('storyOk').onclick = closeModal;
  });

  $('soundBtn')?.addEventListener('click', () => {
    muted = !muted;
    $('soundBtn').textContent = muted ? '🔇' : '🔊';
    sfx?.setMuted(muted);
    if (!muted) sfx?.playClick();
  });

  $('helpBtn')?.addEventListener('click', () => {
    showYekoBubble('移動滑鼠或手指尋找發光節點，點我會噴出 O₂ 氧氣泡泡與生物口訣！找不到就按「💡 線索雷達」喔！');
  });

  $('stageYekoActor')?.addEventListener('click', (e) => {
    e.stopPropagation();
    triggerYekoInteract();
  });
  $('yekoBtn')?.addEventListener('click', triggerYekoInteract);

  $('rpgNext')?.addEventListener('click', () => {
    if (stage >= 0 && stage <= 2) {
      dialogIdx = (dialogIdx + 1) % dialogue[stage].length;
      speak(dialogue[stage][dialogIdx]);
    } else {
      triggerYekoInteract();
    }
  });

  $('closeQuestion')?.addEventListener('click', closeQuestion);
  $('mapBtn')?.addEventListener('click', () => { renderMap(); $('mapOverlay').classList.remove('hidden'); });
  $('closeMap')?.addEventListener('click', () => $('mapOverlay').classList.add('hidden'));
  $('mapContinue')?.addEventListener('click', () => $('mapOverlay').classList.add('hidden'));
  $('fullscreenBtn')?.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  });

  $('ritualContinueBtn')?.addEventListener('click', () => {
    if ($('ritualContinueBtn').disabled) return;
    clearRitual();
    $('channelRitualOverlay').classList.add('hidden');
    if (teacherPreview) return;
    if (!timerOff && timeMode === 'total' && Date.now() >= deadline) {
      finishTime();
      return;
    }
    const next = stage + 1;
    playMembraneGateTransition(Math.min(2, next), () => changeStage(next, teacherPreview));
  });
  $('ritualTeacherClose')?.addEventListener('click', () => {
    clearRitual();
    $('channelRitualOverlay').classList.add('hidden');
  });

  $('teacherToggle')?.addEventListener('click', () => {
    if (!studentMode) $('teacher').classList.toggle('hidden');
  });
  $('closeTeacher')?.addEventListener('click', () => $('teacher').classList.add('hidden'));
  $('teacherPreviewBtn')?.addEventListener('click', () => changeStage(0, true));

  document.querySelectorAll('[data-jump]').forEach(b => {
    b.addEventListener('click', () => {
      if (!studentMode) changeStage(Number(b.dataset.jump), true);
    });
  });
  document.querySelectorAll('[data-award]').forEach(b => {
    b.addEventListener('click', () => {
      if (!studentMode) previewCertificate(Number(b.dataset.award));
    });
  });

  $('restart')?.addEventListener('click', () => {
    if (stage >= 0 && stage < 3 && !teacherPreview) {
      sessionEnded = false;
      beginClock(true);
    }
    $('teacher').classList.add('hidden');
  });

  $('hint')?.addEventListener('click', () => {
    if (stage < 0 || stage > 2) return;
    const idx = levels[stage].items.findIndex((_, i) => !solved[stage].has(i));
    if (idx < 0) { speak('太厲害了！本關所有節點都已完成修復！'); return; }
    sfx?.playHint();
    fx?.triggerHintWave();
    const q = levels[stage].items[idx];
    speak(`葉可雷達鎖定：「${q[0]}」附近有尚未修復的節點！`);
    showYekoBubble(`雷達偵測到「${q[0]}」就在發光處喔！`);
    const spots = document.querySelectorAll('.hotspot');
    if (spots[idx]) {
      spots[idx].classList.add('pulse');
      setTimeout(() => spots[idx]?.classList.remove('pulse'), 3000);
    }
  });

  $('addTimeBtn')?.addEventListener('click', () => addMinutes(3));
  $('extend3MinBtn')?.addEventListener('click', () => addMinutes(3));
  $('extend5MinBtn')?.addEventListener('click', () => addMinutes(5));
  $('finishNowBtn')?.addEventListener('click', () => {
    $('timeoutOverlay').classList.add('hidden');
    sessionEnded = true;
    showEnding();
  });
  $('closeCopyNotice')?.addEventListener('click', () => $('copyNoticeOverlay').classList.add('hidden'));
  $('generateStudentQRBtn')?.addEventListener('click', generateStudentQR);
  $('copyStudentUrlBtn')?.addEventListener('click', copyStudentUrl);
  $('testStudentLaunchLink')?.addEventListener('click', e => {
    e.preventDefault();
    generateStudentQR();
    const url = $('studentUrlInput')?.value;
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  });
  $('unitSelect')?.addEventListener('change', e => switchUnit(e.target.value));

  // 鍵盤 1-4 / A-D 快速作答
  window.addEventListener('keydown', (e) => {
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
    if ($('questionOverlay')?.classList.contains('hidden')) return;
    if (teacherPreview || active < 0) return;
    const map = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
    const idx = map[String(e.key || '').toLowerCase()];
    if (idx !== undefined) {
      const btn = $('choices')?.querySelector(`[data-option="${idx}"]`);
      if (btn && !btn.disabled) btn.click();
    }
  });

  // 計時主迴圈
  setInterval(() => {
    if (!ticking || teacherPreview || sessionEnded || stage < 0 || stage > 2 || timerOff) return;
    remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    updateClock();
    if (remaining <= 0) finishTime();
  }, 250);

  syncTimerUI();
  loadManifestAndPopulateSelect();
  changeStage(-1);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// ⭐ 共用外殼標準進入點 (BioGameSuite / score-submit-modal.js)
window.startGame = async function () {
  initFX();
  $('home')?.classList.add('hidden');
  const student = window.BioGameSuite?.getStudent?.() || window.currentStudent;
  if (student && student.unit && student.unit !== 'FAST_DEFAULT') {
    try { await switchUnit(student.unit); } catch (_) {}
  }
  if (isTeacherPreviewParam) {
    document.body.classList.add('has-preview-banner');
    setTimeout(() => {
      const banner = document.getElementById('bgsTeacherPreviewBanner');
      if (banner) {
        banner.querySelector('button')?.addEventListener('click', () => {
          document.body.classList.remove('has-preview-banner');
        }, { once: true });
      }
    }, 150);
    changeStage(0, true);
  } else {
    resetAllAndStart();
  }
};

window.addEventListener('biogame:start', (e) => {
  if (e?.detail?.isTeacherPreview) {
    document.body.classList.add('has-preview-banner');
    setTimeout(() => {
      const banner = document.getElementById('bgsTeacherPreviewBanner');
      if (banner) {
        banner.querySelector('button')?.addEventListener('click', () => {
          document.body.classList.remove('has-preview-banner');
        }, { once: true });
      }
    }, 150);
  }
  if (stage < 0 && typeof window.startGame === 'function') {
    window.startGame();
  }
});

// ⭐ 密室逃脫共用題庫適配器 Hook
window.__ESCAPE_HOOK__ = {
  type: 'micro',
  get levels() { return levels; },
  set levels(val) {
    levels = val;
    if (stage >= 0 && stage <= 2) renderSpots();
  }
};

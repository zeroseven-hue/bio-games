/**
 * 奇幻仙境：愛麗絲生物密室逃脫 (Alice in Wonderland Biology Escape) - 動態升級版 V2.0 (alice2)
 * 100% 保留原有契約：
 *  - 三關 6 / 5 / 5 共 16 個探索熱點精準座標
 *  - 瘋帽子尺度茶杯排序 (MECHANISMS[1]) & 紅心皇后撲克牌構造層次排序 (MECHANISMS[2])
 *  - manifest.json 連線選單 & escape-adapter.js 共用題庫 Hook (__ESCAPE_HOOK__)
 *  - 全場/分關/不限時倒數、教師預覽 (?preview=teacher) & 學生實名登入三階段結算 (score-submit-modal.js)
 */

'use strict';

const $ = id => document.getElementById(id);

const BG = [
  'assets/scene0.webp?v=alice2',
  'assets/scene1.webp?v=alice2',
  'assets/scene2.webp?v=alice2',
  'assets/scene3.webp?v=alice2'
];

// 原生 16 道仙境情境試題模板 (6 / 5 / 5 梯隊配置，座標 100% 鎖定不變)
const DEFAULT_LEVELS = [
  {
    title: '兔子洞與魔法蘑菇森林',
    story: '白兔的懷錶突然倒轉！解開六個生物謎題，穿過魔法樹洞。',
    reward: '仙境初階探索家',
    quota: { '易': 4, '中': 2, '難': 0 },
    items: [
      ['發光蘑菇', 17, 32, '蘑菇通常屬於哪一類生物？', ['植物', '真菌', '動物', '細菌'], 1, '蘑菇屬於真菌，不能靠光合作用製造養分。'],
      ['白兔懷錶', 36, 70, '兔子的細胞通常不具有哪個構造？', ['細胞膜', '細胞核', '細胞壁', '細胞質'], 2, '一般動物細胞沒有細胞壁。'],
      ['魔法樹洞', 63, 45, '下列哪一項是生物體構造與功能的基本單位？', ['組織', '器官', '細胞', '系統'], 2, '細胞是生物體構造與功能的基本單位。'],
      ['樹上的葉片', 77, 24, '植物進行光合作用主要利用哪個胞器？', ['粒線體', '葉綠體', '液胞', '細胞核'], 1, '葉綠體是光合作用主要進行的場所。'],
      ['迷路指示牌', 84, 70, '研究自然現象時，應先做什麼？', ['直接下結論', '觀察並提出問題', '只猜答案', '忽略資料'], 1, '從觀察與提問開始，才能進一步進行科學探究。'],
      ['兔洞階梯', 52, 76, '用顯微鏡找尋標本時通常應先用？', ['低倍率', '高倍率', '最高倍率', '不用物鏡'], 0, '先使用低倍率較容易找到觀察目標。']
    ]
  },
  {
    title: '瘋帽子的奇怪下午茶',
    story: '瘋帽子把微觀世界的大小尺度搞混了！尋找五個線索，最後把五個魔法茶杯依尺度由小到大排好。',
    reward: '仙境茶會解謎師',
    quota: { '易': 1, '中': 3, '難': 1 },
    items: [
      ['瘋帽子的帽子', 41, 29, '依照尺度簡報，哪一項的尺寸最小？', ['金原子直徑', '病毒', '細菌', '頭髮直徑'], 0, '金原子直徑約 0.3 奈米，比約 80 奈米的病毒還小。'],
      ['跳舞的茶壺', 59, 60, '下列哪個單位表示的長度最小？', ['毫米（mm）', '微米（μm）', '奈米（nm）', '公分（cm）'], 2, '1 毫米＝1000 微米；1 微米＝1000 奈米，所以奈米最小。'],
      ['倒掛時鐘', 18, 26, '依照簡報，哪個物體約為 3 微米？', ['病毒', '細菌', '卵細胞', '金原子'], 1, '簡報中的細菌約 3 微米；病毒約 80 奈米。'],
      ['三層蛋糕', 80, 50, '頭髮直徑約 60 微米，換算成毫米約是多少？', ['0.006 毫米', '0.06 毫米', '0.6 毫米', '6 毫米'], 1, '1000 微米＝1 毫米，因此 60 微米＝0.06 毫米。'],
      ['會說話的茶杯', 33, 76, '卵細胞約 0.1 毫米，與頭髮直徑約 60 微米相比，哪個比較大？', ['卵細胞', '頭髮直徑', '一樣大', '無法比較'], 0, '0.1 毫米＝100 微米，大於頭髮直徑的 60 微米。這裡比較的是簡報提供的大小。']
    ]
  },
  {
    title: '紅心皇后的終極審判',
    story: '皇后守著最後的出口！完成五道題，再解開撲克牌排序機關，才能離開城堡。',
    reward: '紅心城堡智勇騎士',
    quota: { '易': 0, '中': 2, '難': 3 },
    items: [
      ['紅心城門', 50, 36, '細胞內與控制大部分生命活動有關的構造是？', ['細胞核', '細胞壁', '液胞', '葉綠體'], 0, '細胞核與遺傳物質及生命活動控制有關。'],
      ['左側撲克牌兵', 24, 64, '通常不具有細胞核的生物是？', ['酵母菌', '細菌', '洋蔥', '草履蟲'], 1, '細菌屬於原核生物，沒有由核膜包圍的細胞核。'],
      ['右側撲克牌兵', 76, 64, '真菌和植物的重要不同之一是：真菌通常？', ['有葉綠體', '不能行光合作用', '沒有細胞膜', '全都單細胞'], 1, '真菌通常缺乏葉綠體，無法進行光合作用。'],
      ['魔法階梯', 38, 78, '由許多相似細胞共同執行特定功能，通常稱為？', ['器官', '個體', '組織', '族群'], 2, '組織由具有相似構造或功能的細胞組成。'],
      ['皇后旗幟', 82, 28, '下列哪種說法較符合科學態度？', ['有證據時也不修正想法', '依證據修正解釋', '只相信第一次猜測', '忽略新發現'], 1, '科學解釋應依新的可靠證據修正。']
    ]
  }
];

let levels = JSON.parse(JSON.stringify(DEFAULT_LEVELS));

const dialogue = [
  ['咦？白兔又跑哪裡去了？快來幫我找發光的線索吧！', '蘑菇森林裡漂浮著發光孢子與蝴蝶光點，靠近線索時懷錶掃描環會加快旋轉！', '太棒了！魔法樹洞的鑰匙孔已經解鎖！'],
  ['這些茶杯居然不照順序排隊！瘋帽子把微觀尺度搞混了。', '奈米、微米、毫米……記住 1 mm＝1000 μm＝1,000,000 nm！', '茶會的魔法開始沸騰！準備排列尺度茶杯！'],
  ['紅心皇后在城堡門口審判！答錯會觸發撲克牌守衛震動結界喔。', '冷靜閱讀關鍵詞，每一道解答都能把能量飛進頂部懷錶羅盤！', '出口就在眼前！快解開紅心皇后的撲克牌封印！']
];

const MASCOT_QUIPS = [
  '「喵嗚～蘑菇是真菌不是植物，沒有葉綠體不能行光合作用喔！」',
  '「白兔叮嚀：動物細胞沒有細胞壁，植物細胞才通常有細胞壁！」',
  '「記好尺度口訣：奈米 (nm) ＜ 微米 (μm) ＜ 毫米 (mm)，每級差 1000 倍！」',
  '「構造層次由小到大：細胞 → 組織 → 器官 → 器官系統 → 個體！」',
  '「顯微鏡找目標先用低倍率，視野較大更容易對到標本喔！」',
  '「葉綠體行光合作用製造養分，粒線體行呼吸作用釋放能量！」'
];

const storyBeats = [
  '🐇 白兔的懷錶鈴聲響起：「快點快點！魔法蘑菇森林的出口就在前方！」',
  '🫖 瘋帽子歡呼：「茶會上的魔法沸騰了！解開所有謎題就能解鎖五個尺度茶杯！」',
  '👑 紅心皇后下令：「竟敢挑戰撲克牌封印？拿出你們對細胞到個體的真本事吧！」'
];

// 核心狀態
let stage = -1;
let complete = [new Set(), new Set(), new Set()];
let awards = [];
let mechanismDone = [false, false, false];
let mechanismState = null;
let preview = false;
let running = false;
let busy = false;
let currentQuestion = -1;
let lockedUntil = 0;
let qSequence = 0;
let cooldownTimer = null;
let beatFired = [false, false, false];
let startTime = 0;
let totalElapsedSec = 0;
let clockExpired = false;
let clockLast = Date.now();
let combo = 0;
let wrongTotal = 0;
let muted = false;
let dialogIdx = 0;
let comboTimer = null;
let mascotBubbleTimer = null;
let ritualCleanup = null;
let fx = null;
let sfx = null;
const PROGRESS_KEY = 'alice-wonderland-v2-progress';

// URL 參數與權限判定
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

// 計時參數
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
let seconds = totalMinutes * 60;

function initFX() {
  if (!fx && typeof window.WonderlandFX === 'function' && $('fxCanvas')) {
    fx = new window.WonderlandFX($('fxCanvas'));
  }
  if (!sfx && typeof window.WonderlandAudio === 'function') {
    sfx = new window.WonderlandAudio();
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

function updateClockMode() {
  timeMode = $('timeModeSelect')?.value === 'stage' ? 'stage' : 'total';
  totalMinutes = clampMinutes($('totalMinutesInput')?.value, 10);
  timerOff = $('noTimeCheck')?.checked || false;
  clockExpired = false;
}

function fmt(n) {
  const s = Math.max(0, Math.floor(n));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

function clockText() {
  if (preview) return '⏳ 教師預覽';
  if (timerOff) return '⏳ 不限時探索';
  return '⏳ ' + (timeMode === 'total' ? '' : `G${stage + 1} `) + fmt(seconds);
}

function say(msg) {
  const sp = $('speech');
  if (sp) sp.textContent = msg;
}

function showMascotBubble(text) {
  const b = $('mascotBubble');
  if (!b) return;
  b.textContent = text;
  b.classList.remove('hidden');
  clearTimeout(mascotBubbleTimer);
  mascotBubbleTimer = setTimeout(() => b.classList.add('hidden'), 4200);
}

function triggerMascotInteract() {
  sfx?.playMascot();
  fx?.triggerMascotBurst(8, 82);
  ['stageMascotActor', 'mascotBtn'].forEach(id => {
    const el = $(id);
    if (!el) return;
    el.classList.remove('hop');
    void el.offsetWidth;
    el.classList.add('hop');
  });
  const quip = MASCOT_QUIPS[Math.floor(Math.random() * MASCOT_QUIPS.length)];
  showMascotBubble(quip);
}

function overlay(html) {
  const modal = $('modal');
  if (modal) modal.innerHTML = html;
  $('overlay')?.classList.remove('hidden');
  busy = true;
}

function closeOverlay() {
  qSequence++;
  clearInterval(cooldownTimer);
  $('overlay')?.classList.add('hidden');
  busy = false;
}

function triggerStoryBeat(stageIdx) {
  if (beatFired[stageIdx]) return;
  beatFired[stageIdx] = true;
  const banner = $('storyBeatBanner');
  const txt = $('storyBeatText');
  if (!banner || !txt) return;
  txt.textContent = storyBeats[stageIdx] || '奇幻仙境的光芒正在律動！';
  banner.classList.remove('hidden');
  setTimeout(() => banner.classList.add('hidden'), 4500);
}

// 雙開「鑰匙孔魔法門」轉場
function playKeyholeDoors(doorIdx, onMid, onDone) {
  const doors = $('keyholeDoors');
  if (!doors) {
    if (onMid) onMid();
    if (onDone) onDone();
    return;
  }
  const names = ['DOOR I', 'DOOR II', 'DOOR III'];
  if ($('kdSealNum')) $('kdSealNum').textContent = names[Math.min(2, Math.max(0, doorIdx))];
  if ($('kdSealStatus')) $('kdSealStatus').textContent = 'UNLOCKING...';
  doors.classList.add('active', 'closed');
  doors.classList.remove('unlocked');
  sfx?.playDoorOpen();

  setTimeout(() => {
    if ($('kdSealStatus')) $('kdSealStatus').textContent = 'OPEN';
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

function saveProgress() {
  if (preview || studentMode === false && stage < 0) return;
  if (stage < 0 || stage > 2) return;
  try {
    sessionStorage.setItem(PROGRESS_KEY, JSON.stringify({
      ts: Date.now(),
      stage,
      complete: complete.map(s => [...s]),
      awards,
      mechanismDone,
      seconds,
      combo,
      wrongTotal,
      beatFired
    }));
  } catch (_) {}
}

function syncHUD() {
  const totalSolved = complete.reduce((acc, s) => acc + s.size, 0);
  if ($('totalProgress')) $('totalProgress').textContent = `${totalSolved} / 16`;
  if ($('awardsBadge')) $('awardsBadge').textContent = `🏅 認證 ${awards.length} / 3`;

  [0, 1, 2].forEach(i => {
    const chip = $(`sealChip${i}`);
    if (!chip) return;
    const cleared = complete[i].size === levels[i].items.length && (i === 0 || mechanismDone[i] || awards.includes(i));
    chip.classList.toggle('cleared', cleared);
    chip.classList.toggle('active', i === stage && !cleared);
  });

  if (stage >= 0 && stage <= 2) {
    const items = levels[stage].items;
    const count = complete[stage].size;
    if ($('hubGems')) {
      $('hubGems').innerHTML = items.map((_, i) => `<span class="hubGem ${complete[stage].has(i) ? 'lit' : ''}"></span>`).join('');
    }
    if ($('hubCountText')) $('hubCountText').textContent = `${count}/${items.length}`;
    if ($('stageDots')) {
      $('stageDots').innerHTML = items.map((_, i) => `<span class="dot ${complete[stage].has(i) ? 'on' : ''}"></span>`).join('');
    }
    if ($('bottomText')) {
      $('bottomText').textContent = `本關進度：${count} / ${items.length}　｜　${levels[stage].story}`;
    }
  }
}

function goto(n, isPreview = false) {
  if (clockExpired && n >= 0 && !isPreview) return;
  closeOverlay();
  if (typeof ritualCleanup === 'function') { ritualCleanup(); ritualCleanup = null; }
  $('ritualOverlay')?.classList.add('hidden');
  mechanismState = null;

  const previous = stage;
  preview = isPreview;
  stage = n;
  running = n >= 0 && n < 3 && !preview;
  dialogIdx = 0;

  if (n >= 0 && n < 3 && (n !== previous || isPreview) && (timeMode === 'stage' || preview)) {
    seconds = (stageMinutes[n] || 4) * 60;
  }

  if ($('timer')) $('timer').textContent = n < 0 ? (timerOff ? '⏳ 不限時' : '⏳ 10:00') : clockText();
  const sceneBg = BG[n < 0 ? 0 : n > 2 ? 3 : n + 1];
  const sceneEl = $('scene');
  if (sceneEl) {
    sceneEl.style.backgroundImage = `url("${sceneBg}")`;
    sceneEl.classList.toggle('teacherInspect', preview);
  }
  const introImg = $('introImage');
  if (introImg) introImg.style.backgroundImage = `url("${BG[0]}")`;

  $('home')?.classList.toggle('hidden', n !== -1);
  $('hintBtn')?.classList.toggle('hidden', n < 0 || n > 2);
  $('teacher')?.classList.add('hidden');

  if ($('stageName')) {
    $('stageName').textContent = n < 0 ? '奇幻仙境：愛麗絲密室' : n > 2 ? '奇幻仙境：成功逃脫' : `第 ${n + 1} 關｜${levels[n].title}`;
  }
  if ($('stageSub')) {
    $('stageSub').textContent = n < 0 ? '懷錶齒輪封印 · 觀察與生命的奧祕' : n > 2 ? '全數封印解除' : `探索仙境線索 · 共 ${levels[n].items.length} 道謎題`;
  }

  if ($('hotspots')) $('hotspots').innerHTML = '';

  if (n < 0) {
    stopFXLoop();
    say('仙境裡的一切都好奇怪！準備好一起追逐白兔先生了嗎？');
    syncHUD();
    return;
  }
  if (n === 3) {
    ending();
    return;
  }

  startFXLoop();
  say(dialogue[n][0]);
  render();
}

function render() {
  const container = $('hotspots');
  if (!container || stage < 0 || stage > 2) return;
  container.innerHTML = '';

  const items = levels[stage].items;
  const solvedNodes = [];
  items.forEach((q, i) => {
    const isSolved = complete[stage].has(i);
    if (isSolved) solvedNodes.push([q[1], q[2]]);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hotspot' + (isSolved ? ' solved' : '');
    b.style.left = q[1] + '%';
    b.style.top = q[2] + '%';
    b.style.setProperty('--delay', (-i * 1.4) + 's');
    b.innerHTML = `<span>${isSolved ? '✓' : '✦'}</span><em>${q[0]}</em>`;
    b.setAttribute('aria-label', '探索 ' + q[0]);
    b.onclick = () => question(i);
    container.appendChild(b);
  });

  fx?.setStage(stage);
  fx?.setSolvedNodes(solvedNodes);
  fx?.setNearby(null);
  syncHUD();

  if (complete[stage].size >= Math.ceil(items.length / 2)) {
    triggerStoryBeat(stage);
  }
}

// 選項洗牌與明亮羊皮紙題目彈窗
function shuffleOptions(q) {
  const indices = [0, 1, 2, 3];
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.map((k, pos) => `<button type="button" class="choice" data-a="${k}">${'ABCD'[pos]}．${q[4][k]}</button>`).join('');
}

function question(i) {
  if (clockExpired) return;
  sfx?.playOpen();
  currentQuestion = i;
  lockedUntil = 0;
  const q = levels[stage].items[i];

  if (complete[stage].has(i)) {
    overlay(`
      <h2>✅ ${q[0]}</h2>
      <p style="color:#15803d;font-weight:800">此謎題已順利解開！</p>
      <p style="background:#dcfce7;border-left:5px solid #16a34a;padding:12px;border-radius:10px">${q[6]}</p>
      <div class="modalActions"><button class="goldBtn" id="dismiss" type="button">返回探索</button></div>
    `);
    $('dismiss').onclick = closeOverlay;
    return;
  }

  overlay(`
    <h2>🔎 ${q[0]}</h2>
    <p class="qStem">${q[3]}</p>
    <div id="answers">${shuffleOptions(q)}</div>
    <p id="res"></p>
    <div id="cooldownBarWrap" class="cooldownBarWrap hidden"><div id="cooldownBarFill" class="cooldownBarFill"></div></div>
    <div class="modalActions"><button class="softBtn" id="dismiss" type="button">先返回探索</button></div>
  `);

  $('dismiss').onclick = closeOverlay;
  document.querySelectorAll('[data-a]').forEach(b => {
    b.onclick = () => answer(+b.dataset.a);
  });
}

function answer(k) {
  if (clockExpired || Date.now() < lockedUntil) return;
  const q = levels[stage].items[currentQuestion];
  const resEl = $('res');

  if (k !== q[5]) {
    lockedUntil = Date.now() + 4000;
    combo = 0;
    wrongTotal++;
    fx?.setCombo(0);
    fx?.triggerWardImpact();
    sfx?.playWardCrack();

    const sc = $('scene');
    if (sc) {
      sc.classList.remove('ward-shake');
      void sc.offsetWidth;
      sc.classList.add('ward-shake');
    }
    const mascot = $('stageMascotActor');
    if (mascot) {
      mascot.classList.remove('startled');
      void mascot.offsetWidth;
      mascot.classList.add('startled');
      setTimeout(() => mascot.classList.remove('startled'), 480);
    }

    if (resEl) {
      resEl.className = 'is-wrong';
      resEl.textContent = '🃏 撲克牌守衛發動震動結界！差一點，請先仔細讀題，4 秒後再試。';
    }
    const b = document.querySelector(`[data-a="${k}"]`);
    if (b) b.classList.add('wrong');
    document.querySelectorAll('[data-a]').forEach(btn => btn.disabled = true);

    const barWrap = $('cooldownBarWrap');
    const barFill = $('cooldownBarFill');
    if (barWrap && barFill) {
      barWrap.classList.remove('hidden');
      barFill.style.width = '100%';
    }
    const startMs = Date.now();
    clearInterval(cooldownTimer);
    const token = ++qSequence;
    cooldownTimer = setInterval(() => {
      if (token !== qSequence || !$('answers')) {
        clearInterval(cooldownTimer);
        return;
      }
      const leftMs = Math.max(0, 4000 - (Date.now() - startMs));
      if (barFill) barFill.style.width = `${(leftMs / 4000) * 100}%`;
      if (leftMs <= 0) {
        clearInterval(cooldownTimer);
        barWrap?.classList.add('hidden');
        document.querySelectorAll('[data-a]').forEach(btn => btn.disabled = false);
        if (resEl) {
          resEl.className = '';
          resEl.textContent = '結界能量稍微平息了，再仔細看看四個選項吧！';
        }
      }
    }, 100);
    return;
  }

  qSequence++;
  clearInterval(cooldownTimer);
  $('cooldownBarWrap')?.classList.add('hidden');
  complete[stage].add(currentQuestion);
  combo += 1;
  fx?.setCombo(combo);
  if (combo >= 2) sfx?.playCombo(combo);
  else sfx?.playCorrect(complete[stage].size);

  document.querySelectorAll('[data-a]').forEach(btn => {
    btn.disabled = true;
    if (+btn.dataset.a === k) btn.classList.add('correct');
  });

  if (resEl) {
    resEl.className = 'is-correct';
    resEl.textContent = '✔ 答對了！' + q[6];
  }
  const dismissBtn = $('dismiss');
  if (dismissBtn) {
    dismissBtn.className = 'goldBtn';
    dismissBtn.textContent = '收下齒輪金鑰，繼續冒險 ➜';
    dismissBtn.onclick = () => {
      const solvedItem = q;
      closeOverlay();
      render();
      saveProgress();

      // 彗星齒輪金鑰飛入頂部懷錶羅盤 + 修復結界裂紋
      fx?.healWardCracks();
      fx?.triggerKeyFlight(solvedItem[1], solvedItem[2], combo, () => {
        sfx?.playGearLock();
        const hub = $('watchHubAnchor');
        if (hub) {
          hub.classList.remove('pulse');
          void hub.offsetWidth;
          hub.classList.add('pulse');
        }
      });

      const mascot = $('stageMascotActor');
      if (mascot) {
        mascot.classList.remove('hop');
        void mascot.offsetWidth;
        mascot.classList.add('hop');
      }

      if (combo >= 2) {
        const cb = $('comboBanner');
        if (cb) {
          cb.textContent = `🔥 ${combo} 連破譯！懷錶齒輪共鳴 ×${combo}`;
          cb.classList.remove('hidden');
          clearTimeout(comboTimer);
          comboTimer = setTimeout(() => cb.classList.add('hidden'), 2200);
        }
        showMascotBubble(`太神啦！${combo} 連破譯，金鑰拖著星光飛進懷錶羅盤了！`);
      }

      if (complete[stage].size === levels[stage].items.length) {
        setTimeout(() => afterQuestions(), 760);
      } else {
        say('找到一個答案了！齒輪金鑰已飛入羅盤，繼續探索吧。');
      }
    };
  }
}

// 仙境特色機關專屬精品分層插圖 SVG（零外部請求阻塞，高辨識度生物科學圖騰）
const MECHANIC_HEADER_SVG = {
  1: `<svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
    <defs>
      <linearGradient id="mhPot" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fffdf5"/><stop offset="55%" stop-color="#f5e6c4"/><stop offset="100%" stop-color="#d4a759"/></linearGradient>
      <linearGradient id="mhGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="100%" stop-color="#b45309"/></linearGradient>
    </defs>
    <path d="M12 20C6 20 5 29 12 31" fill="none" stroke="url(#mhGold)" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M34 25C40 23 42 18 42 14" fill="none" stroke="url(#mhGold)" stroke-width="3.5" stroke-linecap="round"/>
    <ellipse cx="23" cy="28" rx="13" ry="11" fill="url(#mhPot)" stroke="#78350f" stroke-width="2.2"/>
    <path d="M13 20Q23 13 33 20Z" fill="#be123c" stroke="#78350f" stroke-width="1.8"/>
    <circle cx="23" cy="12" r="3.2" fill="url(#mhGold)" stroke="#78350f" stroke-width="1.4"/>
    <path d="M23 32.5C23 32.5 18 29.2 18 26.2C18 24.4 19.4 23.2 21 23.2C22 23.2 22.7 23.8 23 24.5C23.3 23.8 24 23.2 25 23.2C26.6 23.2 28 24.4 28 26.2C28 29.2 23 32.5 23 32.5Z" fill="#e11d48"/>
    <ellipse cx="23" cy="39" rx="10" ry="2.6" fill="url(#mhGold)" stroke="#78350f" stroke-width="1.4"/>
  </svg>`,
  2: `<svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
    <defs>
      <linearGradient id="mhCard" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fffdf8"/><stop offset="100%" stop-color="#f3e5c3"/></linearGradient>
    </defs>
    <rect x="6" y="10" width="22" height="31" rx="4" transform="rotate(-10 17 25)" fill="#1e1b4b" stroke="#eab657" stroke-width="2"/>
    <rect x="17" y="7" width="24" height="34" rx="4" transform="rotate(6 29 24)" fill="url(#mhCard)" stroke="#b45309" stroke-width="2"/>
    <path d="M29 30C29 30 22 25.5 22 21.5C22 19 23.8 17.5 25.8 17.5C27.2 17.5 28.4 18.3 29 19.5C29.6 18.3 30.8 17.5 32.2 17.5C34.2 17.5 36 19 36 21.5C36 25.5 29 30 29 30Z" fill="#e11d48"/>
    <path d="M23 14L25 9L29 12.5L33 9L35 14Z" fill="#f59e0b" stroke="#78350f" stroke-width="1.2" stroke-linejoin="round"/>
  </svg>`
};

function makeTeacupSvg(glazeTop, glazeBot, rimCol, emblemSvg) {
  return `<svg viewBox="0 0 112 96" class="mechArtSvg" aria-hidden="true">
    <defs>
      <linearGradient id="cup-${glazeTop.slice(1)}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${glazeTop}"/>
        <stop offset="100%" stop-color="${glazeBot}"/>
      </linearGradient>
    </defs>
    <!-- Soft specimen aura rising above cup -->
    <circle cx="56" cy="27" r="24" fill="${rimCol}" opacity="0.18"/>
    ${emblemSvg}
    <!-- Saucer -->
    <ellipse cx="56" cy="83" rx="42" ry="9" fill="#fefcf6" stroke="#b45309" stroke-width="2"/>
    <ellipse cx="56" cy="82" rx="34" ry="5.5" fill="none" stroke="${rimCol}" stroke-width="1.4" opacity="0.8"/>
    <!-- Handle -->
    <path d="M84 56C97 56 97 73 82 74" fill="none" stroke="#d97706" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M84 56C94 56 94 72 82 73" fill="none" stroke="#fef08a" stroke-width="1.6" stroke-linecap="round"/>
    <!-- Porcelain Cup Body -->
    <path d="M24 51H88C86 72 74 82 56 82C38 82 26 72 24 51Z" fill="url(#cup-${glazeTop.slice(1)})" stroke="#78350f" stroke-width="2"/>
    <ellipse cx="56" cy="51" rx="32" ry="7" fill="#fffdf5" stroke="#b45309" stroke-width="2"/>
    <ellipse cx="56" cy="51.5" rx="26" ry="4.5" fill="#7c2d12" opacity="0.7"/>
    <!-- Gold filigree trim -->
    <path d="M31 61Q56 68 81 61" fill="none" stroke="#fde047" stroke-width="2" stroke-dasharray="3 2.5"/>
    <circle cx="56" cy="69" r="3" fill="#fef08a" stroke="#78350f" stroke-width="1"/>
  </svg>`;
}

const TEACUP_ART = {
  '金原子': makeTeacupSvg('#fbbf24', '#b45309', '#f59e0b', `
    <g transform="translate(56,27)">
      <ellipse rx="20" ry="7.5" fill="none" stroke="#d97706" stroke-width="2" transform="rotate(-24)"/>
      <ellipse rx="20" ry="7.5" fill="none" stroke="#f59e0b" stroke-width="2" transform="rotate(24)"/>
      <ellipse rx="20" ry="7.5" fill="none" stroke="#b45309" stroke-width="2" transform="rotate(90)"/>
      <circle r="6" fill="#fef08a" stroke="#b45309" stroke-width="1.8"/>
      <circle cx="17" cy="-6" r="2.6" fill="#0ea5e9"/>
      <circle cx="-15" cy="-8" r="2.6" fill="#0ea5e9"/>
      <circle cx="0" cy="19" r="2.6" fill="#0ea5e9"/>
    </g>
  `),
  '病毒': makeTeacupSvg('#c084fc', '#6b21a8', '#a855f7', `
    <g transform="translate(56,27)">
      <g stroke="#7e22ce" stroke-width="2.2" stroke-linecap="round">
        <line x1="0" y1="-20" x2="0" y2="20"/>
        <line x1="-20" y1="0" x2="20" y2="0"/>
        <line x1="-14" y1="-14" x2="14" y2="14"/>
        <line x1="14" y1="-14" x2="-14" y2="14"/>
      </g>
      <circle r="12" fill="#d8b4fe" stroke="#581c87" stroke-width="2"/>
      <polygon points="0,-7 6,-3.5 6,3.5 0,7 -6,3.5 -6,-3.5" fill="#9333ea" opacity="0.55"/>
      <circle cx="0" cy="-20" r="2.6" fill="#f472b6"/>
      <circle cx="20" cy="0" r="2.6" fill="#f472b6"/>
      <circle cx="0" cy="20" r="2.6" fill="#f472b6"/>
      <circle cx="-20" cy="0" r="2.6" fill="#f472b6"/>
      <circle cx="-14" cy="-14" r="2.3" fill="#f472b6"/>
      <circle cx="14" cy="-14" r="2.3" fill="#f472b6"/>
    </g>
  `),
  '細菌': makeTeacupSvg('#2dd4bf', '#0f766e', '#14b8a6', `
    <g transform="translate(56,27) rotate(-18)">
      <path d="M18 0C25 -6 26 8 33 1" fill="none" stroke="#0f766e" stroke-width="2" stroke-linecap="round"/>
      <path d="M16 -5C22 -11 26 -6 30 -10" fill="none" stroke="#0f766e" stroke-width="1.6" stroke-linecap="round"/>
      <rect x="-18" y="-9" width="36" height="18" rx="9" fill="#99f6e4" stroke="#0f766e" stroke-width="2.2"/>
      <path d="M-9 0C-5 -5 1 5 5 0C8 -4 11 3 13 0" fill="none" stroke="#0f766e" stroke-width="2" stroke-linecap="round"/>
      <circle cx="-10" cy="-3" r="1.8" fill="#14b8a6"/>
      <circle cx="8" cy="4" r="1.6" fill="#14b8a6"/>
    </g>
  `),
  '頭髮直徑': makeTeacupSvg('#fb7185', '#9f1239', '#f43f5e', `
    <g transform="translate(56,27)">
      <path d="M-6 -20H6V20H-6Z" fill="#7c2d12" stroke="#451a03" stroke-width="1.8" rx="3"/>
      <path d="M-6 -12L6 -15M-6 -5L6 -8M-6 2L6 -1M-6 9L6 6M-6 16L6 13" stroke="#fda4af" stroke-width="1.5" opacity="0.7"/>
      <path d="M-19 -6H-9M19 -6H9M-15 -11L-9 -6L-15 -1M15 -11L9 -6L15 -1" fill="none" stroke="#e11d48" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  `),
  '卵細胞': makeTeacupSvg('#f472b6', '#a21caf', '#ec4899', `
    <g transform="translate(56,27)">
      <circle r="21" fill="#fce7f3" stroke="#db2777" stroke-width="2" stroke-dasharray="3.5 2.5"/>
      <circle r="15.5" fill="#fbcfe8" stroke="#be185d" stroke-width="2"/>
      <circle cx="-2" cy="-1" r="6.5" fill="#a21caf" opacity="0.88"/>
      <circle cx="-4" cy="-3" r="2.2" fill="#fdf2f8"/>
      <circle cx="8" cy="7" r="1.8" fill="#f472b6"/>
      <circle cx="9" cy="-6" r="1.6" fill="#db2777"/>
    </g>
  `)
};

const POKER_CARD_META = {
  '細胞': {
    rank: 'A', suit: '♥', color: '#be123c',
    art: `<svg viewBox="0 0 92 78" class="mechArtSvg pokerArt" aria-hidden="true">
      <circle cx="46" cy="39" r="30" fill="#ffe4e6" stroke="#be123c" stroke-width="2.8"/>
      <circle cx="46" cy="39" r="25" fill="none" stroke="#fb7185" stroke-width="1.5" stroke-dasharray="4 3"/>
      <circle cx="42" cy="36" r="11.5" fill="#9f1239" stroke="#4c0519" stroke-width="2"/>
      <circle cx="38.5" cy="32.5" r="3.2" fill="#fecdd3"/>
      <ellipse cx="62" cy="44" rx="7" ry="4" transform="rotate(-30 62 44)" fill="#f59e0b" stroke="#78350f" stroke-width="1.4"/>
      <ellipse cx="32" cy="54" rx="6" ry="3.4" transform="rotate(20 32 54)" fill="#14b8a6" stroke="#0f766e" stroke-width="1.4"/>
      <circle cx="57" cy="24" r="3" fill="#be123c" opacity="0.5"/>
    </svg>`
  },
  '組織': {
    rank: '2', suit: '♠', color: '#1e1b4b',
    art: `<svg viewBox="0 0 92 78" class="mechArtSvg pokerArt" aria-hidden="true">
      <g stroke="#1e1b4b" stroke-width="2" fill="#e0e7ff">
        <polygon points="31,14 45,22 45,38 31,46 17,38 17,22"/>
        <polygon points="61,14 75,22 75,38 61,46 47,38 47,22"/>
        <polygon points="46,32 60,40 60,56 46,64 32,56 32,40" fill="#c7d2fe"/>
      </g>
      <circle cx="31" cy="30" r="4.8" fill="#4338ca"/>
      <circle cx="61" cy="30" r="4.8" fill="#4338ca"/>
      <circle cx="46" cy="48" r="5" fill="#312e81"/>
    </svg>`
  },
  '器官': {
    rank: '3', suit: '♥', color: '#be123c',
    art: `<svg viewBox="0 0 92 78" class="mechArtSvg pokerArt" aria-hidden="true">
      <path d="M40 24C40 12 49 12 50 22" fill="none" stroke="#9f1239" stroke-width="6" stroke-linecap="round"/>
      <path d="M52 24C56 15 62 16 61 25" fill="none" stroke="#1d4ed8" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M46 65C46 65 20 49 20 32C20 22 28 18 35 18C41 18 44 22 46 26C48 22 52 18 57 18C65 18 72 22 72 32C72 49 46 65 46 65Z" fill="#e11d48" stroke="#881337" stroke-width="2.5"/>
      <path d="M31 28C27 32 27 39 32 45" fill="none" stroke="#fecdd3" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
    </svg>`
  },
  '器官系統': {
    rank: '4', suit: '♦', color: '#b45309',
    art: `<svg viewBox="0 0 92 78" class="mechArtSvg pokerArt" aria-hidden="true">
      <circle cx="46" cy="18" r="8" fill="#fef3c7" stroke="#b45309" stroke-width="2"/>
      <path d="M46 26V48M46 33L28 48M46 33L64 48M46 48L33 65M46 48L59 65" fill="none" stroke="#dc2626" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M42 29V49M42 36L24 51" fill="none" stroke="#2563eb" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="46" cy="36" r="6" fill="#e11d48" stroke="#881337" stroke-width="1.6"/>
      <circle cx="28" cy="48" r="3.5" fill="#f59e0b"/>
      <circle cx="64" cy="48" r="3.5" fill="#f59e0b"/>
      <circle cx="33" cy="65" r="3.5" fill="#0d9488"/>
      <circle cx="59" cy="65" r="3.5" fill="#0d9488"/>
    </svg>`
  },
  '個體': {
    rank: 'K', suit: '👑', color: '#9f1239',
    art: `<svg viewBox="0 0 92 78" class="mechArtSvg pokerArt" aria-hidden="true">
      <circle cx="46" cy="42" r="29" fill="#fef3c7" stroke="#d97706" stroke-width="2" stroke-dasharray="4 2.5"/>
      <!-- Royal Wonderland rabbit silhouette -->
      <ellipse cx="40" cy="23" rx="4.5" ry="12" transform="rotate(-12 40 23)" fill="#ffffff" stroke="#78350f" stroke-width="1.8"/>
      <ellipse cx="52" cy="23" rx="4.5" ry="12" transform="rotate(12 52 23)" fill="#ffffff" stroke="#78350f" stroke-width="1.8"/>
      <circle cx="46" cy="37" r="11" fill="#ffffff" stroke="#78350f" stroke-width="1.8"/>
      <path d="M35 49Q46 44 57 49L60 66Q46 70 32 66Z" fill="#be123c" stroke="#4c0519" stroke-width="1.8"/>
      <circle cx="42.5" cy="36" r="1.8" fill="#1e1b4b"/>
      <circle cx="49.5" cy="36" r="1.8" fill="#1e1b4b"/>
      <path d="M40 16L42.5 11L46 14.5L49.5 11L52 16Z" fill="#f59e0b" stroke="#78350f" stroke-width="1.2"/>
    </svg>`
  }
};

// 仙境特色機關（尺度茶杯排序 ＆ 撲克牌構造層次排序）
const MECHANISMS = {
  1: {
    label: '瘋帽子的尺度魔法茶杯',
    subLeft: '🔬 最小尺度',
    subRight: '👁️ 最大尺度',
    description: '瘋帽子把大小尺度搞亂了！請依「由小到大」排列五個茶杯。點選兩只茶杯即可交換位置。（1 毫米＝1000 微米，1 微米＝1000 奈米）',
    correct: ['金原子（0.3 奈米）', '病毒（80 奈米）', '細菌（3 微米）', '頭髮直徑（60 微米）', '卵細胞（0.1 毫米）'],
    start: ['卵細胞（0.1 毫米）', '細菌（3 微米）', '金原子（0.3 奈米）', '頭髮直徑（60 微米）', '病毒（80 奈米）'],
    explain: '由小到大順序：金原子約 0.3 奈米 → 病毒約 80 奈米 → 細菌約 3 微米（3000 奈米）→ 頭髮直徑約 60 微米 → 卵細胞約 0.1 毫米（100 微米）。'
  },
  2: {
    label: '紅心皇后的撲克牌封印',
    subLeft: '🧬 基礎單位',
    subRight: '👑 完整個體',
    description: '皇后把多細胞動物的構造層次打亂了！請由小到大排列五張撲克牌。點選兩張卡片即可交換位置。',
    correct: ['細胞', '組織', '器官', '器官系統', '個體'],
    start: ['個體', '器官', '細胞', '器官系統', '組織'],
    explain: '以一般多細胞動物為例：細胞組成組織，組織構成器官，相關器官形成器官系統，共同維持個體之生命機能。'
  }
};

function afterQuestions() {
  if (stage === 0 || mechanismDone[stage]) {
    clearLevel();
    return;
  }
  openMechanism(stage, false);
}

function openMechanism(n, teacherDemo = false) {
  if (clockExpired && !teacherDemo) return;
  if (timeMode === 'stage' || teacherDemo) running = false;
  if (!MECHANISMS[n]) return;
  const def = MECHANISMS[n];
  mechanismState = { n, teacherDemo, items: [...def.start], selected: -1, tries: 0, swappedPair: [] };
  drawMechanism();
}

function renderMechanicCardInner(stageNum, index, name) {
  const match = name.match(/^([^（(]+)[（(]([^）)]+)[）)]$/);
  const title = match ? match[1].trim() : name;
  const sub = match ? match[2].trim() : '';

  if (stageNum === 1) {
    const svg = TEACUP_ART[title] || '';
    return `
      <span class="slotBadge">${index + 1}</span>
      <span class="mechArtWrap">${svg}</span>
      <span class="item-name">
        <span class="item-main">${title}</span>
        ${sub ? `<span class="item-sub">${sub}</span>` : ''}
      </span>
    `;
  }

  const meta = POKER_CARD_META[title] || { rank: String(index + 1), suit: '♥', color: '#be123c', art: '' };
  return `
    <span class="pokerCorner tl" style="color:${meta.color}"><b>${meta.rank}</b><i>${meta.suit}</i></span>
    <span class="pokerInnerFrame">
      <span class="slotBadge slotBadgePoker">${index + 1}</span>
      <span class="mechArtWrap">${meta.art}</span>
      <span class="item-name"><span class="item-main">${title}</span></span>
    </span>
    <span class="pokerCorner br" style="color:${meta.color}"><b>${meta.rank}</b><i>${meta.suit}</i></span>
  `;
}

function drawMechanism(message = '') {
  const st = mechanismState;
  if (!st) return;
  const def = MECHANISMS[st.n];
  const isPoker = st.n === 2;
  const cards = st.items.map((name, i) => {
    const swapped = st.swappedPair && st.swappedPair.includes(i) ? ' just-swapped' : '';
    const sel = st.selected === i ? ' selected' : '';
    return `
      <button type="button" class="mechanic-item ${isPoker ? 'is-poker' : 'is-teacup'}${sel}${swapped}" data-swap="${i}" aria-pressed="${st.selected === i}">
        ${st.selected === i ? '<span class="swapHintChip">⇄ 再點一張</span>' : ''}
        ${renderMechanicCardInner(st.n, i, name)}
      </button>
    `;
  }).join('');

  overlay(`
    <div class="mechHead">
      ${MECHANIC_HEADER_SVG[st.n] || ''}
      <h2>${def.label}</h2>
    </div>
    <div class="mechanic-intro">${def.description}</div>
    <div class="mechScaleRail" aria-hidden="true">
      <span>${def.subLeft}</span>
      <span class="mechScaleLine"><i></i></span>
      <span>${def.subRight}</span>
    </div>
    <div class="mechanic-grid">${cards}</div>
    <p class="mechanic-progress" id="mechanicMessage">${message || '請交換順序，全部正確後按「驗證排列」。'}</p>
    <div class="mechanic-actions">
      <button class="goldBtn" id="verifyMechanic" type="button">✦ 驗證排列</button>
      <button class="softBtn" id="resetMechanic" type="button">↻ 重新排列</button>
      ${st.teacherDemo ? '<button class="softBtn" id="exitMechanic" type="button">結束教師測試</button>' : ''}
    </div>
    <p class="small" style="text-align:center;margin-top:6px">💡 點選任意兩張卡片即可交換位置，平板觸控超順暢。</p>
  `);

  document.querySelectorAll('[data-swap]').forEach(b => {
    b.onclick = () => {
      sfx?.playClick();
      const i = +b.dataset.swap;
      if (st.selected < 0) {
        st.selected = i;
        st.swappedPair = [];
      } else if (st.selected === i) {
        st.selected = -1;
        st.swappedPair = [];
      } else {
        [st.items[st.selected], st.items[i]] = [st.items[i], st.items[st.selected]];
        st.swappedPair = [st.selected, i];
        st.selected = -1;
      }
      drawMechanism();
    };
  });

  $('resetMechanic').onclick = () => {
    st.items = [...def.start];
    st.selected = -1;
    drawMechanism('已重新排列，重新挑戰吧！');
  };

  $('verifyMechanic').onclick = () => {
    st.tries++;
    if (st.items.every((x, i) => x === def.correct[i])) {
      sfx?.playCorrect(5);
      if (!st.teacherDemo) mechanismDone[st.n] = true;
      mechanismState = null;
      overlay(`
        <h2>✨ 機關成功解鎖！</h2>
        <p style="background:#dcfce7;border-left:5px solid #16a34a;padding:12px;border-radius:10px">${def.explain}</p>
        <p style="color:#15803d;font-weight:800">${st.teacherDemo ? '這是教師機關預覽，不會計入學生通關。' : '你已解開魔法封印，準備親手轉開鑰匙孔魔法門！'}</p>
        <div class="modalActions"><button class="goldBtn" id="mechanismFinish" type="button">${st.teacherDemo ? '返回教師工具' : '前往鑰匙孔解鎖儀式 ➜'}</button></div>
      `);
      $('mechanismFinish').onclick = () => {
        closeOverlay();
        if (st.teacherDemo) {
          $('teacher')?.classList.remove('hidden');
          if (stage >= 0 && stage < 3 && !preview) running = true;
        } else {
          clearLevel();
        }
      };
    } else {
      sfx?.playWardCrack();
      fx?.triggerWardImpact();
      st.selected = -1;
      $('mechanicMessage').textContent = `第 ${st.tries} 次檢查：順序還不對。${st.n === 1 ? '先統一尺度單位（1mm=1000μm=1,000,000nm），再比較大小。' : '從最小的細胞開始，再想想器官由什麼組成。'}`;
    }
  };

  if (st.teacherDemo) {
    $('exitMechanic').onclick = () => {
      mechanismState = null;
      closeOverlay();
      $('teacher')?.classList.remove('hidden');
      if (stage >= 0 && stage < 3 && !preview) running = true;
    };
  }
}

// 過關「親手觸控鑰匙孔解鎖小儀式」
function buildKeyholeRitual(idx, isPreview, onUnlocked) {
  if (typeof ritualCleanup === 'function') { ritualCleanup(); ritualCleanup = null; }
  const promptEl = $('ritualPrompt');
  const stageEl = $('ritualStage');
  const btn = $('ritualContinueBtn');
  if (!promptEl || !stageEl || !btn) { onUnlocked(); return; }
  stageEl.innerHTML = '';

  if (isPreview) {
    promptEl.textContent = '教師示範樣張｜免操作可直接關閉或預覽其他關卡。';
    btn.disabled = false;
    return;
  }
  btn.disabled = true;

  if (idx === 0) {
    promptEl.textContent = '儀式 I：點擊「黃金鑰匙」插入魔法樹洞鑰匙孔並轉動解鎖！';
    const keyBtn = document.createElement('button');
    keyBtn.type = 'button';
    keyBtn.className = 'keyholeBtn';
    keyBtn.textContent = '🗝️';
    keyBtn.setAttribute('aria-label', '轉動魔法鑰匙');
    let done = false;
    keyBtn.addEventListener('click', () => {
      if (done) return;
      done = true;
      keyBtn.classList.add('turned');
      promptEl.textContent = '✨ 魔法樹洞鑰匙孔已開啟！準備前往瘋帽子下午茶！';
      sfx?.playKeyTurn();
      onUnlocked();
    });
    stageEl.append(keyBtn);
  } else if (idx === 1) {
    promptEl.textContent = '儀式 II：點擊兩個懷錶齒輪轉輪，讓金色缺口朝上對齊青色箭頭！';
    const row = document.createElement('div');
    row.className = 'gearRow';
    const angles = [[90, 180, 270][Math.floor(Math.random() * 3)], [90, 180, 270][Math.floor(Math.random() * 3)]];
    let done = false;
    angles.forEach((deg, k) => {
      const unit = document.createElement('div');
      unit.className = 'gearUnit';
      const ptr = document.createElement('div');
      ptr.className = 'gearPtr';
      ptr.textContent = '▼';
      const wheel = document.createElement('button');
      wheel.type = 'button';
      wheel.className = 'gearWheel';
      wheel.style.transform = `rotate(${deg}deg)`;
      wheel.setAttribute('aria-label', `旋轉懷錶齒輪 ${k + 1}`);
      wheel.addEventListener('click', () => {
        if (done) return;
        angles[k] += 90;
        wheel.style.transform = `rotate(${angles[k]}deg)`;
        const ok = angles[k] % 360 === 0;
        wheel.classList.toggle('aligned', ok);
        sfx?.tone(ok ? 880 : 440, 0.09, 'triangle', 0.08);
        if (angles.every(a => a % 360 === 0)) {
          done = true;
          promptEl.textContent = '✨ 懷錶齒輪校準完成！通往紅心皇后城堡之門即將開啟！';
          sfx?.playKeyTurn();
          onUnlocked();
        }
      });
      unit.append(ptr, wheel);
      row.append(unit);
    });
    stageEl.append(row);
  } else {
    promptEl.textContent = '儀式 III：長按「紅心皇冠鑰匙孔」注入生物知識光芒至 100%！';
    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:8px;';
    wrap.innerHTML = `
      <button type="button" class="crownHoldBtn" id="crownHoldBtn" aria-label="長按紅心皇冠鑰匙孔">
        <svg class="crownRingSvg" viewBox="0 0 132 132">
          <circle class="crownRingBg" cx="66" cy="66" r="60"></circle>
          <circle class="crownRingFill" id="crownRingFill" cx="66" cy="66" r="60"></circle>
        </svg>
        <span class="crownCoreIcon">👑</span>
      </button>
      <div class="crownPct" id="crownPct">按住解封：0%</div>
    `;
    stageEl.append(wrap);
    const pad = wrap.querySelector('#crownHoldBtn');
    const fill = wrap.querySelector('#crownRingFill');
    const pct = wrap.querySelector('#crownPct');
    const C = 377;
    const dur = 1100;
    let holding = false, done = false, t0 = 0, raf = 0;

    const tickHold = (now) => {
      if (!holding || done) return;
      const p = Math.min(1, (now - t0) / dur);
      fill.style.strokeDashoffset = String(C * (1 - p));
      pct.textContent = `注入知識光芒：${Math.round(p * 100)}%`;
      if (p >= 1) {
        done = true; holding = false;
        pct.textContent = '✨ 紅心皇后終極封印已解除！100%';
        promptEl.textContent = '🎉 恭喜你破解全部奇幻仙境謎題！';
        sfx?.playKeyTurn();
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
      sfx?.tone(330, 0.32, 'sine', 0.08, 0, 660);
      raf = requestAnimationFrame(tickHold);
    };
    const stopHold = () => {
      if (done) return;
      holding = false;
      cancelAnimationFrame(raf);
      fill.style.strokeDashoffset = String(C);
      pct.textContent = '按住解封：0%';
    };
    pad.addEventListener('pointerdown', startHold);
    pad.addEventListener('pointerup', stopHold);
    pad.addEventListener('pointerleave', stopHold);
    pad.addEventListener('pointercancel', stopHold);
    ritualCleanup = () => cancelAnimationFrame(raf);
  }
}

function certificate(n, isTeacher = false) {
  return `
    <div class="cert">
      <div class="symbol">🏅</div>
      <h2>奇幻仙境通關獎狀</h2>
      <p style="color:#92400e;font-weight:800;font-size:1.05rem">第 ${n + 1} 關 · ${levels[n].title}</p>
      <h3>${levels[n].reward}</h3>
      <p style="font-size:0.95rem;color:#5c3a1d">${isTeacher ? '教師示範樣張｜非正式通關紀錄' : '順利解開仙境生物謎題，獲得本關認證！'}</p>
    </div>
  `;
}

function clearLevel() {
  if (timeMode === 'stage') running = false;
  if (!preview && !awards.includes(stage)) awards.push(stage);
  syncHUD();
  const next = stage + 1;

  $('ritualAwardTitle').textContent = levels[stage].reward;
  $('ritualAwardStage').textContent = `第 ${stage + 1} 關｜${levels[stage].title}`;
  $('ritualDesc').textContent = dialogue[stage][2];
  $('ritualContinueBtn').textContent = next === 3 ? '👑 查看最終逃脫結局' : '🗝️ 推開鑰匙孔魔法門';
  $('ritualTeacherClose')?.classList.toggle('hidden', !preview);

  buildKeyholeRitual(stage, preview, () => {
    $('ritualContinueBtn').disabled = false;
  });
  $('ritualOverlay')?.classList.remove('hidden');
}

function showCert(n) {
  running = false;
  overlay(
    certificate(n, true) +
    '<div class="modalActions"><button class="goldBtn" id="dismiss" type="button">返回教師預覽</button></div>'
  );
  $('dismiss').onclick = () => {
    closeOverlay();
    $('teacher')?.classList.remove('hidden');
  };
}

function ending() {
  stopFXLoop();
  running = false;
  sfx?.playDoorOpen();
  say('成功了！這次全靠你解開所有奇幻仙境生物謎題！');
  const elapsed = Math.floor((Date.now() - startTime) / 1000) || totalElapsedSec || 120;
  const timeStr = fmt(elapsed);
  const totalSolved = complete.reduce((acc, s) => acc + s.size, 0);
  const select = $('unitSelect');
  const unitTitle = select?.options[select.selectedIndex]?.text || '仙境愛麗絲示範題庫';

  overlay(`
    <div class="cert">
      <div class="symbol">👑</div>
      <h2>奇幻仙境成功逃脫！</h2>
      <h3>仙境生物探險家</h3>
      <p style="font-size:1rem;line-height:1.65;color:#451a03">
        你追上白兔、破解微觀尺度茶會，並通過了皇后的終極審判！<br>
        生物學的觀察與邏輯思維，成功引領你重返現實世界。
      </p>
      <div style="background:#fef3c7;border:1px solid #d97706;padding:8px 12px;border-radius:10px;margin:10px 0;font-size:0.95rem;color:#451a03;font-weight:800">
        獲得認證：${awards.length} / 3 關　｜　解開謎題：${totalSolved} / 16　｜　耗時：${timeStr}
      </div>
    </div>
    <div class="nextStepCard">
      <strong>📸 挑戰達成！下一步：</strong>點擊「🚀 查看結算與交卷檢核」完成成績上傳與平板歸還檢核；斷網亦可複製戰報備用。
    </div>
    <div class="modalActions">
      <button id="submitGasScoreBtn" class="goldBtn" type="button">🚀 查看結算與交卷檢核</button>
      <button id="copyResultBtn" class="softBtn" type="button">📋 複製探險戰報</button>
      <button class="softBtn" id="again" type="button">↻ 返回首頁</button>
    </div>
  `);

  $('again').onclick = () => {
    complete = [new Set(), new Set(), new Set()];
    awards = [];
    mechanismDone = [false, false, false];
    beatFired = [false, false, false];
    combo = 0;
    wrongTotal = 0;
    goto(-1);
  };

  $('submitGasScoreBtn').onclick = () => {
    stopFXLoop();
    running = false;
    if (typeof window.showScoreSubmitModal === 'function') {
      window.showScoreSubmitModal({
        theme: 'fantasy',
        gameIcon: '🐇',
        gameTitle: '奇幻仙境：愛麗絲生物密室逃脫',
        gameId: 'escape-alice',
        score: Math.round((totalSolved / 16) * 100),
        scoreDisplay: `${totalSolved} / 16 謎題破解`,
        duration: timeStr,
        accuracy: `${totalSolved}/16`,
        errorCount: wrongTotal,
        onBonusChallenge: () => { $('again').click(); },
        onRetry: () => { $('again').click(); }
      });
    }
  };

  $('copyResultBtn').onclick = async () => {
    const text = `🐇 奇幻仙境：愛麗絲生物密室逃脫｜探險戰報\n` +
      `🏅 榮譽認證：${awards.map(a => levels[a]?.reward).filter(Boolean).join('、') || '仙境生物探險家'}\n` +
      `✅ 解開謎題：${totalSolved} / 16\n` +
      `⏱️ 探索歷時：${timeStr}\n` +
      `📚 測驗單元：${unitTitle}\n` +
      `🎉 順利破解仙境機關，成功回到現實世界！`;
    try { await navigator.clipboard.writeText(text); } catch (_) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (__) {}
    }
    $('copyNoticeOverlay')?.classList.remove('hidden');
  };
}

function addTime(addSec = 180) {
  seconds += addSec;
  clockExpired = false;
  running = true;
  clockLast = Date.now();
  if ($('timer')) $('timer').textContent = clockText();
  closeOverlay();
  $('timeoutOverlay')?.classList.add('hidden');
}

function handleTimeOut() {
  if (clockExpired || preview || stage < 0 || stage > 2) return;
  clockExpired = true;
  running = false;
  mechanismState = null;
  if ($('timeoutBadgesArea')) {
    $('timeoutBadgesArea').textContent = `已獲得認證：${awards.length} / 3 關（${awards.map(a => levels[a].reward).join('、') || '暫無'}）`;
  }
  $('timeoutOverlay')?.classList.remove('hidden');
}

// 題庫標準化與 6 / 5 / 5 難度派題演算法
const labels = ['A', 'B', 'C', 'D'];
function normalizeQuestion(q) {
  if (!q || typeof q.question !== 'string' || !Array.isArray(q.options) || q.options.length < 2) return null;
  let ans = q.answer;
  if (typeof ans === 'string') {
    const idx = labels.indexOf(ans.trim().toUpperCase());
    if (idx >= 0) ans = idx;
    else ans = q.options.findIndex(o => o && o.trim() === q.answer.trim());
  }
  if (!Number.isInteger(ans) || ans < 0 || ans >= q.options.length) ans = 0;

  const diffStr = String(q.difficulty || '中');
  let mappedDiff = '中';
  if (diffStr.includes('易') || diffStr.includes('簡單') || diffStr === '1') mappedDiff = '易';
  else if (diffStr.includes('難') || diffStr.includes('深') || diffStr === '3') mappedDiff = '難';

  return {
    id: q.id || 'q-' + Math.random().toString(36).slice(2, 8),
    question: q.question.trim(),
    options: q.options.slice(0, 4).map(o => String(o).trim()),
    answer: ans >= 4 ? 0 : ans,
    difficulty: mappedDiff,
    explanation: q.explanation || `正確答案是【${q.options[ans] || ''}】。`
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
    for (const level of ['易', '中', '難']) {
      for (let n = 0; n < quota[level]; n++) {
        if (groups[level].length) picked.push(groups[level].pop());
      }
    }
    while (picked.length < lvl.items.length) {
      const remainingPool = ['易', '中', '難'].flatMap(k => groups[k]);
      if (remainingPool.length) picked.push(groups[remainingPool[0].difficulty].pop());
      else picked.push(safePool[Math.floor(Math.random() * safePool.length)]);
    }
    picked.sort(() => Math.random() - 0.5);
    lvl.items.forEach((item, itemIdx) => {
      const q = picked[itemIdx];
      item[3] = q.question;
      item[4] = q.options;
      item[5] = q.answer;
      item[6] = q.explanation;
    });
  });
  return newLevels;
}

async function loadManifestAndPopulateSelect() {
  const select = $('unitSelect');
  if (!select) return;
  try {
    let res = null;
    for (const url of ['../questions/manifest.json?t=' + Date.now(), 'questions/manifest.json?t=' + Date.now()]) {
      try { const r = await fetch(url); if (r.ok) { res = r; break; } } catch (_) {}
    }
    if (!res) throw new Error('無法連線題庫清單');
    const manifest = await res.json();
    select.innerHTML = '<option value="demo">✨ 仙境愛麗絲示範題庫 (16 題原生試題)</option>';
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
      $('loadInfo').textContent = '✅ 已成功連線全平台題庫；當前採用「仙境愛麗絲示範題庫 (16 題)」。';
    }
  } catch (err) {
    console.warn('連線 manifest.json 失敗，保持示範題庫:', err);
    if ($('loadInfo')) $('loadInfo').textContent = '展示模式：使用內建 16 題愛麗絲生物試題。';
  }
}

async function switchUnit(unitPath) {
  const badge = $('unitLoadedBadge');
  const info = $('loadInfo');
  if (unitPath === 'demo' || !unitPath) {
    levels = JSON.parse(JSON.stringify(DEFAULT_LEVELS));
    if (badge) badge.textContent = '✅ 當前題庫：仙境愛麗絲示範題庫 (16 題)';
    if (info) info.textContent = '展示模式：使用內建 16 題愛麗絲生物試題。';
    return;
  }
  try {
    if (info) info.textContent = '正在載入題庫：' + unitPath + '……';
    let res = null;
    for (const u of ['../questions/' + unitPath, 'questions/' + unitPath]) {
      try { const r = await fetch(u); if (r.ok) { res = r; break; } } catch (_) {}
    }
    if (!res) throw new Error('找不到題庫檔案');
    const data = await res.json();
    const rawList = data.questions || (Array.isArray(data) ? data : []);
    if (!rawList.length) throw new Error('該單元無可用題目');
    levels = assignQuestions(rawList);
    const select = $('unitSelect');
    const selectedText = select?.options[select.selectedIndex]?.text || unitPath;
    if (badge) badge.textContent = '✅ 已連線題庫：' + selectedText;
    if (info) info.textContent = `✅ 成功載入！共 ${rawList.length} 題，已依 6/5/5 難度梯隊分關派發。`;
    if (stage >= 0 && stage <= 2) render();
  } catch (err) {
    console.error('切換題庫失敗:', err);
    levels = JSON.parse(JSON.stringify(DEFAULT_LEVELS));
    if (badge) badge.textContent = '⚠️ 載入失敗，已切回示範題庫';
  }
}

function generateStudentQR() {
  const qrArea = $('studentQRArea');
  const qrBox = $('studentQRCode');
  const urlInput = $('studentUrlInput');
  const testLink = $('testStudentLaunchLink');
  if (!qrArea || !qrBox || !urlInput) return;

  const unitVal = $('unitSelect')?.value || 'demo';
  const cMode = $('timeModeSelect')?.value || 'total';
  const totMin = clampMinutes($('totalMinutesInput')?.value, 10);
  const noTime = $('noTimeCheck')?.checked;
  const t0 = clampMinutes($('timeStage0')?.value, 4, 60);
  const t1 = clampMinutes($('timeStage1')?.value, 3, 60);
  const t2 = clampMinutes($('timeStage2')?.value, 3, 60);

  const qp = new URLSearchParams();
  qp.set('student', '1');
  if (unitVal && unitVal !== 'demo') qp.set('unit', unitVal);
  if (noTime) qp.set('timer', 'off');
  else {
    qp.set('clock', cMode);
    if (cMode === 'total') qp.set('total', String(totMin));
    else qp.set('times', `${t0},${t1},${t2}`);
  }
  const finalUrl = `${location.protocol}//${location.host}${location.pathname}?${qp.toString()}`;
  urlInput.value = finalUrl;
  if (testLink) testLink.href = finalUrl;
  qrArea.classList.remove('hidden');
  qrBox.innerHTML = '';
  try {
    if (window.QRCode) {
      new QRCode(qrBox, { text: finalUrl, width: 160, height: 160, colorDark: '#1a0b2e', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
    } else {
      qrBox.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(finalUrl)}" alt="派發 QR Code" style="width:160px;height:160px;border-radius:8px">`;
    }
  } catch (_) {}
}

function copyStudentUrl() {
  const input = $('studentUrlInput');
  const feedback = $('copyUrlFeedback');
  if (!input?.value) generateStudentQR();
  const url = input?.value;
  if (!url) return;
  navigator.clipboard.writeText(url).then(() => {
    if (feedback) feedback.textContent = '✅ 已成功複製學生派發網址！';
    setTimeout(() => { if (feedback) feedback.textContent = ''; }, 3000);
  }).catch(() => prompt('請手動複製學生派發網址：', url));
}

// 冷熱距離感應懷錶掃描放大鏡
function setupExplorationLens() {
  const scene = $('scene');
  const lens = $('lens');
  if (!scene || !lens) return;
  let x = 0.5, y = 0.5, near = -1, prevNear = -1, hideTimer = null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function updateLens(e) {
    if (stage < 0 || stage > 2 || busy) return;
    const r = scene.getBoundingClientRect();
    if (!r.width || !r.height) return;
    x = clamp((e.clientX - r.left) / r.width, 0.04, 0.96);
    y = clamp((e.clientY - r.top) / r.height, 0.06, 0.94);
    const px = x * r.width;
    const py = y * r.height;
    lens.style.left = px + 'px';
    lens.style.top = py + 'px';
    lens.classList.add('visible');

    const zoom = 1.45;
    const rad = lens.getBoundingClientRect().width / 2 || 48;
    lens.style.setProperty('--lens-image', getComputedStyle(scene).backgroundImage);
    lens.style.setProperty('--lens-bg-size', `${r.width * zoom}px ${r.height * zoom}px`);
    lens.style.setProperty('--lens-bg-position', `${rad - px * zoom}px ${rad - py * zoom}px`);

    const items = levels[stage].items;
    let best = Infinity;
    near = -1;
    items.forEach((o, i) => {
      if (complete[stage].has(i)) return;
      const d = Math.hypot((x - o[1] / 100) * r.width, (y - o[2] / 100) * r.height);
      if (d < best) { best = d; near = i; }
    });
    const maxDetect = Math.max(220, Math.min(r.width, r.height) * 0.42);
    const prox = best < Infinity ? Math.max(0, Math.min(1, 1 - best / maxDetect)) : 0;
    fx?.setPointer(x, y, true);
    fx?.setProximity(prox);

    if (best > Math.max(66, Math.min(r.width, r.height) * 0.1)) near = -1;
    const pill = $('lensRadarPill');
    if (pill) {
      if (near >= 0) pill.textContent = `🎯 ${items[near][0]}！`;
      else if (prox > 0.62) pill.textContent = '🔥 超近了！';
      else if (prox > 0.34) pill.textContent = '✨ 感應微光…';
      else pill.textContent = '🔎 搜尋中';
    }
    [...$('hotspots').children].forEach((b, i) => b.classList.toggle('nearby', i === near));
    lens.classList.toggle('found', near >= 0);
    fx?.setNearby(near >= 0 ? [items[near][1], items[near][2]] : null);
    if (near >= 0 && near !== prevNear) sfx?.playNear();
    prevNear = near;

    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      lens.classList.remove('visible');
      fx?.setPointer(x, y, false);
    }, 900);
  }

  scene.addEventListener('pointermove', updateLens);
  scene.addEventListener('pointerleave', () => {
    clearTimeout(hideTimer);
    lens.classList.remove('visible');
    fx?.setPointer(x, y, false);
  });
}

function renderMap() {
  const holder = $('mapStages');
  if (!holder) return;
  holder.innerHTML = '';
  levels.forEach((lvl, i) => {
    const n = complete[i].size;
    const d = document.createElement('div');
    d.className = 'mapStage';
    d.innerHTML = `<strong>${n === lvl.items.length ? '✓ ' : '🗝️ '}第 ${i + 1} 關｜${lvl.title}</strong><small>已解開 ${n} / ${lvl.items.length} 道線索${awards.includes(i) ? ' · 已獲認證' : ''}</small>`;
    holder.appendChild(d);
  });
}

function resetAllAndStart() {
  updateClockMode();
  seconds = timerOff ? 999999 : timeMode === 'total' ? totalMinutes * 60 : (stageMinutes[0] || 4) * 60;
  clockLast = Date.now();
  startTime = Date.now();
  complete = [new Set(), new Set(), new Set()];
  awards = [];
  mechanismDone = [false, false, false];
  beatFired = [false, false, false];
  combo = 0;
  wrongTotal = 0;
  sfx?.unlock();
  playKeyholeDoors(0, () => goto(0));
}

function init() {
  initFX();
  const introImg = $('introImage');
  if (introImg) introImg.style.backgroundImage = `url("${BG[0]}")`;

  $('timeModeSelect')?.addEventListener('change', () => {
    const isStage = $('timeModeSelect').value === 'stage';
    $('stageTimesRow')?.classList.toggle('hidden', !isStage);
    $('totalMinutesLabel')?.classList.toggle('hidden', isStage);
    updateClockMode();
    generateStudentQR();
  });
  $('totalMinutesInput')?.addEventListener('change', () => { updateClockMode(); generateStudentQR(); });
  $('noTimeCheck')?.addEventListener('change', () => {
    updateClockMode();
    if ($('introDuration')) {
      $('introDuration').textContent = timerOff ? '當前設定：無時間壓力（不倒數）' : `預設時間：全場 ${totalMinutes} 分鐘`;
    }
  });
  ['timeStage0', 'timeStage1', 'timeStage2'].forEach(id => $(id)?.addEventListener('input', generateStudentQR));
  $('unitSelect')?.addEventListener('change', e => switchUnit(e.target.value));
  $('genQRBtn')?.addEventListener('click', generateStudentQR);
  $('copyUrlBtn')?.addEventListener('click', copyStudentUrl);
  $('testStudentLaunchBtn')?.addEventListener('click', e => { e.preventDefault(); generateStudentQR(); const u = $('studentUrlInput')?.value; if (u) window.open(u, '_blank', 'noopener,noreferrer'); });
  $('testStudentLaunchLink')?.addEventListener('click', e => { e.preventDefault(); generateStudentQR(); const u = $('studentUrlInput')?.value; if (u) window.open(u, '_blank', 'noopener,noreferrer'); });
  $('settings')?.addEventListener('toggle', () => { if ($('settings').open) generateStudentQR(); });

  $('start')?.addEventListener('click', resetAllAndStart);
  $('storyBtn')?.addEventListener('click', () => {
    overlay(`
      <h2>📜 仙境傳說背景</h2>
      <p style="line-height:1.75">
        午後的草地上，一隻穿著背心的白兔匆忙跑過，嘴裡唸著：「糟糕！要遲到了！」<br><br>
        愛麗絲追隨白兔跳進樹洞，進入了遵循生物法則運作的奇幻仙境——真菌與植物的界線、細胞微觀構造、奈米到毫米的尺度秩序，以及多細胞生物的構造層次。<br><br>
        唯有具備敏銳觀察力與生物學素養的探險家，才能破解層層機關，轉開鑰匙孔魔法門重返現實世界！
      </p>
      <div class="modalActions"><button class="goldBtn" id="closeStory" type="button">我知道了，準備挑戰</button></div>
    `);
    $('closeStory').onclick = closeOverlay;
  });

  $('soundBtn')?.addEventListener('click', () => {
    muted = !muted;
    sfx?.setMuted(muted);
    $('soundBtn').textContent = muted ? '🔇' : '🔊';
    if (!muted) sfx?.playClick();
  });

  $('helpBtn')?.addEventListener('click', () => {
    showMascotBubble('移動滑鼠尋找發光線索，靠近會亮起懷錶掃描環！點我可以聽生物口訣喔！');
  });

  $('stageMascotActor')?.addEventListener('click', e => { e.stopPropagation(); triggerMascotInteract(); });
  $('mascotBtn')?.addEventListener('click', triggerMascotInteract);
  $('rpgNext')?.addEventListener('click', () => {
    if (stage < 0 || stage > 2) return;
    dialogIdx = (dialogIdx + 1) % dialogue[stage].length;
    say(dialogue[stage][dialogIdx]);
  });

  $('ritualContinueBtn')?.addEventListener('click', () => {
    if ($('ritualContinueBtn').disabled) return;
    if (typeof ritualCleanup === 'function') { ritualCleanup(); ritualCleanup = null; }
    $('ritualOverlay')?.classList.add('hidden');
    const next = stage + 1;
    if (next === 3) goto(3, preview);
    else playKeyholeDoors(next, () => goto(next, preview));
  });
  $('ritualTeacherClose')?.addEventListener('click', () => {
    if (typeof ritualCleanup === 'function') { ritualCleanup(); ritualCleanup = null; }
    $('ritualOverlay')?.classList.add('hidden');
    $('teacher')?.classList.remove('hidden');
  });

  $('mapBtn')?.addEventListener('click', () => { renderMap(); $('mapOverlay')?.classList.remove('hidden'); });
  $('closeMap')?.addEventListener('click', () => $('mapOverlay')?.classList.add('hidden'));
  $('mapContinue')?.addEventListener('click', () => $('mapOverlay')?.classList.add('hidden'));
  $('fullscreenBtn')?.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  });

  // 教師抽屜與跳關
  $('teacherToggle')?.addEventListener('click', () => { if (!studentMode) $('teacher')?.classList.toggle('hidden'); });
  $('teacherPreviewBtn')?.addEventListener('click', () => { if (!studentMode) goto(0, true); });
  $('closeTeacher')?.addEventListener('click', () => $('teacher')?.classList.add('hidden'));
  document.querySelectorAll('[data-stage]').forEach(b => { b.onclick = () => { if (!studentMode) goto(+b.dataset.stage, true); }; });
  document.querySelectorAll('[data-jump]').forEach(b => { b.onclick = () => { if (!studentMode) goto(+b.dataset.jump, true); }; });
  document.querySelectorAll('[data-cert]').forEach(b => { b.onclick = () => { if (!studentMode) showCert(+b.dataset.cert); }; });
  document.querySelectorAll('[data-puzzle]').forEach(b => {
    b.onclick = () => {
      if (studentMode) return;
      $('teacher')?.classList.add('hidden');
      openMechanism(+b.dataset.puzzle, true);
    };
  });

  // 線索雷達波
  $('hintBtn')?.addEventListener('click', () => {
    if (stage < 0 || stage > 2) return;
    const unsolvedIdx = levels[stage].items.findIndex((_, j) => !complete[stage].has(j));
    if (unsolvedIdx >= 0) {
      sfx?.playHint();
      fx?.triggerHintWave();
      const q = levels[stage].items[unsolvedIdx];
      say(`雷達鎖定：「${q[0]}」附近有尚未解開的微光！`);
      showMascotBubble(`提示雷達鎖定「${q[0]}」囉！`);
      const spots = document.querySelectorAll('#hotspots .hotspot');
      if (spots[unsolvedIdx]) {
        spots[unsolvedIdx].classList.add('hint');
        setTimeout(() => spots[unsolvedIdx]?.classList.remove('hint'), 3200);
      }
    } else {
      say('所有線索都找齊了！準備解鎖鑰匙孔魔法門！');
    }
  });

  $('addTimeBtn')?.addEventListener('click', () => addTime(180));
  $('extend3MinBtn')?.addEventListener('click', () => addTime(180));
  $('extend5MinBtn')?.addEventListener('click', () => addTime(300));
  $('finishNowBtn')?.addEventListener('click', () => { $('timeoutOverlay')?.classList.add('hidden'); ending(); });
  $('closeCopyNotice')?.addEventListener('click', () => $('copyNoticeOverlay')?.classList.add('hidden'));

  // 鍵盤 1-4 / A-D 快速作答
  window.addEventListener('keydown', e => {
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
    if ($('overlay')?.classList.contains('hidden')) return;
    if (!$('answers')) return;
    const map = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
    const idx = map[String(e.key || '').toLowerCase()];
    if (idx !== undefined) {
      const btn = document.querySelectorAll('#answers .choice')[idx];
      if (btn && !btn.disabled) btn.click();
    }
  });

  // 防手滑離開保護（僅限正式學生局）
  window.addEventListener('beforeunload', e => {
    if (running && !preview && stage >= 0 && stage <= 2) {
      saveProgress();
      e.preventDefault();
      e.returnValue = '';
    }
  });

  setInterval(() => {
    const now = Date.now();
    const elapsed = Math.max(0, Math.floor((now - clockLast) / 1000));
    if (elapsed < 1) return;
    clockLast += elapsed * 1000;
    if (!running || preview || clockExpired || timerOff) return;
    totalElapsedSec += elapsed;
    seconds = Math.max(0, seconds - elapsed);
    if ($('timer')) $('timer').textContent = clockText();
    if (seconds === 0) handleTimeOut();
  }, 250);

  setupExplorationLens();
  loadManifestAndPopulateSelect();
  generateStudentQR();
  goto(-1);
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
        banner.querySelector('button')?.addEventListener('click', () => document.body.classList.remove('has-preview-banner'), { once: true });
      }
    }, 150);
    goto(0, true);
  } else {
    resetAllAndStart();
  }
};

window.addEventListener('biogame:start', e => {
  if (e?.detail?.isTeacherPreview) {
    document.body.classList.add('has-preview-banner');
    setTimeout(() => {
      const banner = document.getElementById('bgsTeacherPreviewBanner');
      if (banner) {
        banner.querySelector('button')?.addEventListener('click', () => document.body.classList.remove('has-preview-banner'), { once: true });
      }
    }, 150);
  }
  if (stage < 0 && typeof window.startGame === 'function') {
    window.startGame();
  }
});

// ⭐ 密室逃脫共用題庫適配器 Hook
window.__ESCAPE_HOOK__ = {
  type: 'alice',
  get levels() { return levels; },
  set levels(val) {
    levels = val;
    if (stage >= 0 && stage <= 2) render();
  }
};

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

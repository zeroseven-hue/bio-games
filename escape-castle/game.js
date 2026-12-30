// 皇家古堡：生物密室逃脫 - 質感動態升級版 (castle1)
// 保留 100% 原有契約：三重封印 6/5/5 共 16 個物件精準座標、放大鏡探索鏡片、
// 全場/分關/不限時倒數、escape-adapter.js 共用題庫適配、score-submit-modal.js 沙盒隔離與結算。

const SCENE_ASSETS = [
  'assets/scene0.webp?v=castle1',
  'assets/scene1.webp?v=castle1',
  'assets/scene2.webp?v=castle1',
  'assets/scene3.webp?v=castle1'
];

const PORTABLE_CSS = '';
const PORTABLE_LOGIC = '';

const DEMO_QUESTIONS = [
  { id: 1, question: '細胞是生物體構造與功能的基本單位。下列何者正確？', options: ['所有生物都有細胞壁', '細胞膜能控制物質進出', '細胞核負責行光合作用', '粒線體只存在植物細胞'], answer: 1, difficulty: '易', explanation: '細胞膜具有選擇性，能調節物質進出。' },
  { id: 2, question: '植物細胞與動物細胞相比，通常多了哪一種構造？', options: ['細胞膜', '細胞質', '細胞壁', '細胞核'], answer: 2, difficulty: '易', explanation: '植物細胞通常具有細胞壁，提供支持與保護。' },
  { id: 3, question: '觀察洋蔥表皮細胞時，使用哪一種工具最適合？', options: ['望遠鏡', '複式顯微鏡', '放大鏡看遠處', '溫度計'], answer: 1, difficulty: '易', explanation: '細胞體積微小，通常需使用顯微鏡觀察。' },
  { id: 4, question: '下列何者屬於單細胞生物？', options: ['草履蟲', '蚯蚓', '蕨類', '蝴蝶'], answer: 0, difficulty: '易', explanation: '草履蟲由單一細胞構成。' },
  { id: 5, question: '人體中負責運送氧氣的血球主要是？', options: ['白血球', '血小板', '紅血球', '神經細胞'], answer: 2, difficulty: '易', explanation: '紅血球中的血紅素可攜帶氧氣。' },
  { id: 6, question: '植物進行光合作用，主要吸收哪一種氣體？', options: ['氧氣', '氮氣', '二氧化碳', '氫氣'], answer: 2, difficulty: '中', explanation: '光合作用利用二氧化碳和水製造養分。' },
  { id: 7, question: '葉片的氣孔主要負責哪項作用？', options: ['製造種子', '氣體交換與水分散失', '吸收土壤礦物質', '固定植株'], answer: 1, difficulty: '中', explanation: '氣孔可進行氣體交換，也是蒸散作用的重要途徑。' },
  { id: 8, question: '將細胞放入高濃度鹽水，細胞可能因何作用而失水？', options: ['滲透作用', '光合作用', '呼吸作用', '受精作用'], answer: 0, difficulty: '中', explanation: '水分可經由滲透作用由低溶質濃度側往高溶質濃度側移動。' },
  { id: 9, question: '食物中的澱粉最先在哪個部位開始被分解？', options: ['口腔', '胃', '大腸', '食道'], answer: 0, difficulty: '中', explanation: '唾液中的澱粉酶會在口腔開始分解澱粉。' },
  { id: 10, question: '下列何者最能說明呼吸作用的意義？', options: ['製造葡萄糖並儲存光能', '分解養分釋放可用能量', '吸收光線形成葉綠素', '將水變成氧氣'], answer: 1, difficulty: '中', explanation: '細胞呼吸作用會分解有機養分並釋放能量。' },
  { id: 11, question: '血液由心臟流向全身組織，主要經過哪類血管？', options: ['動脈', '靜脈', '淋巴管', '輸尿管'], answer: 0, difficulty: '中', explanation: '動脈主要將血液由心臟輸送出去。' },
  { id: 12, question: '人體吸入的氧氣主要在肺部何處進入血液？', options: ['氣管', '支氣管', '肺泡', '橫膈'], answer: 2, difficulty: '中', explanation: '肺泡壁薄，周圍有微血管，有利於氣體交換。' },
  { id: 13, question: '若植物根部吸水正常但葉片蒸散量突然下降，水分向上運輸可能如何改變？', options: ['通常減弱', '必然停止', '必然加快', '與蒸散完全無關'], answer: 0, difficulty: '難', explanation: '蒸散作用形成的拉力是水分向上運輸的重要力量之一。' },
  { id: 14, question: '某人運動後呼吸加快，最合理的原因是？', options: ['細胞能量需求增加', '紅血球停止運作', '肺泡數量瞬間增加', '心臟停止收縮'], answer: 0, difficulty: '難', explanation: '運動時細胞需更多能量，呼吸與循環系統的活動通常增加。' },
  { id: 15, question: '植物置於黑暗一段時間後，光合作用與呼吸作用的情況何者正確？', options: ['兩者都停止', '光合作用停止，呼吸作用仍持續', '光合作用持續，呼吸作用停止', '兩者速率必定相同'], answer: 1, difficulty: '難', explanation: '光合作用需要光能，呼吸作用在黑暗中仍可進行。' },
  { id: 16, question: '顯微鏡目鏡 10 倍、物鏡 40 倍，總放大倍率為多少？', options: ['4 倍', '40 倍', '50 倍', '400 倍'], answer: 3, difficulty: '難', explanation: '總放大倍率＝目鏡倍率×物鏡倍率＝400 倍。' }
];

'use strict';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const isStudent = params.get('student') === '1' || window.__ROYAL_STUDENT_EXPORT__ === true;
const isTeacherPreviewParam = params.get('preview') === 'teacher' && params.get('student') !== '1';

if (isStudent) {
  document.body.classList.add('is-student-mode');
  ['teacherPreviewBtn', 'quickStageChoices', 'settings', 'teacherPanel', 'teacherQuickBtn'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.setProperty('display', 'none', 'important');
  });
}

const initialDuration = ['6', '8', '10', 'off'].includes(params.get('duration'))
  ? params.get('duration')
  : (params.get('timer') === 'off' ? 'off' : '10');

const stages = [
  {
    name: '第一重封印｜皇家起居室',
    sub: '探索古堡起居室 · 解開六道生物謎題',
    image: SCENE_ASSETS[1],
    quota: { '易': 4, '中': 2, '難': 0 },
    objects: [
      ['皇家玫瑰畫作', 90, 10],
      ['古老望遠鏡', 14, 40],
      ['皇家地球儀', 7, 75],
      ['白貓與天鵝絨沙發', 43, 65],
      ['百合花瓶', 35, 42],
      ['茶桌秘典', 68, 80]
    ]
  },
  {
    name: '第二重封印｜皇家秘典室',
    sub: '翻閱皇家秘典 · 尋找知識之光',
    image: SCENE_ASSETS[2],
    quota: { '易': 1, '中': 3, '難': 1 },
    objects: [
      ['皇家天球儀', 21, 48],
      ['植物秘典', 54, 59],
      ['玻璃藥瓶', 75, 67],
      ['皇家肖像', 77, 25],
      ['皇家地球儀', 87, 59]
    ]
  },
  {
    name: '第三重封印｜傳奇皇家禁閣',
    sub: '破解最後的生命奧祕',
    image: SCENE_ASSETS[3],
    quota: { '易': 0, '中': 2, '難': 3 },
    objects: [
      ['左側骨骼標本', 17, 44],
      ['左側封印水晶', 36, 50],
      ['皇家秘法寶珠', 50, 40],
      ['右側封印水晶', 64, 50],
      ['右側骨骼標本', 84, 42]
    ]
  }
];

const OWL_QUIPS = [
  '「咕嗚～別把壁爐的暖金燭火誤認成線索喔，真正的謎題會閃著青色微光！」',
  '「拖曳放大鏡慢慢掃過書桌與牆面，靠近線索時會浮現旋轉符文環！」',
  '「每一題解開後，奧術絲線都會把能量灌進上方的皇家封蠟徽章裡！」',
  '「找不到最後一個線索嗎？按下右上角的『💡 探索提示』我來幫你掃描！」',
  '「閱讀題目時別急，找出關鍵詞再作答，就能輕鬆收下皇家印記！」'
];

const state = {
  questions: [],
  assignments: [],
  stage: 0,
  solved: new Set(),
  remaining: 600,
  durationSec: 600,
  clockMode: 'total',
  totalMinutes: 10,
  awardPauseAt: 0,
  started: false,
  ended: false,
  muted: false,
  timerOff: initialDuration === 'off',
  active: null,
  lock: false,
  wrong: 0,
  combo: 0,
  startedAt: 0,
  interval: null,
  wrongByKey: {},
  hintTimer: null,
  teacherPreview: false,
  previewPreviousTimerOff: false,
  ritualCleanup: null,
  cooldownTimer: null
};

const labels = ['A', 'B', 'C', 'D'];
let fx = null;
let sfx = null;

function initFX() {
  if (!fx && typeof window.RoyalCastleFX === 'function' && $('fxCanvas')) {
    fx = new window.RoyalCastleFX($('fxCanvas'));
    fx.startLoop();
  }
  if (!sfx && typeof window.RoyalCastleAudio === 'function') {
    sfx = new window.RoyalCastleAudio();
    sfx.setMuted(state.muted);
  }
}

function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function normalize(q) {
  if (!q || typeof q.question !== 'string' || !Array.isArray(q.options) || q.options.length !== 4 || q.options.some((o) => typeof o !== 'string' || !o.trim())) return null;
  let a = q.answer;
  if (typeof a === 'string') {
    const t = a.trim().toUpperCase();
    a = labels.indexOf(t);
    if (a < 0) a = q.options.findIndex((o) => o.trim() === q.answer.trim());
  }
  if (!Number.isInteger(a) || a < 0 || a > 3) return null;
  return {
    ...q,
    answer: a,
    difficulty: ({ '1': '易', '2': '中', '3': '難', easy: '易', medium: '中', hard: '難', '易': '易', '中': '中', '難': '難' })[q.difficulty] || '中'
  };
}

function assignQuestions(pool) {
  if (!pool || pool.length === 0) pool = DEMO_QUESTIONS.map(normalize).filter(Boolean);
  let safePool = pool.map(normalize).filter(Boolean);
  if (safePool.length < 16) {
    let i = 0;
    const origLen = safePool.length || 1;
    while (safePool.length < 16) {
      const base = safePool[i % origLen] || DEMO_QUESTIONS[i % DEMO_QUESTIONS.length];
      safePool.push({ ...base, id: (base.id || i) + '-rep-' + safePool.length });
      i++;
    }
  }
  const groups = { '易': [], '中': [], '難': [] };
  shuffle(safePool).forEach((q) => {
    const diff = ['易', '中', '難'].includes(q.difficulty) ? q.difficulty : '中';
    groups[diff].push({ ...q, difficulty: diff });
  });
  const output = [];
  for (const st of stages) {
    const picked = [];
    for (const level of ['易', '中', '難']) {
      for (let n = 0; n < st.quota[level]; n++) {
        if (groups[level] && groups[level].length) picked.push(groups[level].pop());
      }
    }
    while (picked.length < st.objects.length) {
      const remaining = ['易', '中', '難'].flatMap((k) => groups[k] || []);
      if (!remaining.length) {
        picked.push(safePool[Math.floor(Math.random() * safePool.length)]);
        continue;
      }
      const order = ['易', '中', '難'];
      const nearest = remaining.sort((a, b) =>
        Math.min(...Object.keys(st.quota).filter((k) => st.quota[k] > 0).map((k) => Math.abs(order.indexOf(a.difficulty) - order.indexOf(k)))) -
        Math.min(...Object.keys(st.quota).filter((k) => st.quota[k] > 0).map((k) => Math.abs(order.indexOf(b.difficulty) - order.indexOf(k))))
      )[0];
      groups[nearest.difficulty].splice(groups[nearest.difficulty].indexOf(nearest), 1);
      picked.push(nearest);
    }
    output.push(shuffle(picked).map((q) => {
      const opts = shuffle(q.options.map((text, i) => ({ text, correct: i === q.answer })));
      return { ...q, options: opts.map((o) => o.text), answer: opts.findIndex((o) => o.correct) };
    }));
  }
  return output;
}

async function loadBank() {
  state.questions = DEMO_QUESTIONS.map(normalize).filter(Boolean);
  state.assignments = assignQuestions(state.questions);
  if ($('loadInfo')) $('loadInfo').textContent = '展示模式：內建 16 題生物示範題目，可直接開始探索或使用教師預覽。';
}

function show(id) { $(id)?.classList.remove('hidden'); }
function hide(id) { $(id)?.classList.add('hidden'); }

function timerRender() {
  const timerEl = $('timer');
  if (!timerEl) return;
  if (state.timerOff) {
    timerEl.textContent = '⌛ 無時間限制';
    timerEl.classList.remove('urgent');
    return;
  }
  const m = Math.floor(state.remaining / 60);
  const s = state.remaining % 60;
  timerEl.textContent = `⌛ ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  timerEl.classList.toggle('urgent', state.remaining <= 60);
}

function tick() {
  if (state.teacherPreview || state.ended || !state.started || state.timerOff || state.awarding) return;
  state.remaining = Math.max(0, state.durationSec - Math.floor((Date.now() - state.startedAt) / 1000));
  timerRender();
  if (state.remaining === 0) timeUp();
  saveProgress();
}

/* ==================== 雙開雕花橡木大門轉場 ==================== */
function playDoorTransition(sealIdx, onMid, onDone) {
  const doors = $('castleDoors');
  if (!doors) {
    if (onMid) onMid();
    if (onDone) onDone();
    return;
  }
  const numerals = ['SEAL I', 'SEAL II', 'SEAL III'];
  if ($('cdSealNum')) $('cdSealNum').textContent = numerals[Math.min(2, sealIdx)];
  if ($('cdSealStatus')) $('cdSealStatus').textContent = 'UNLOCKING...';
  doors.classList.add('active', 'closed');
  doors.classList.remove('unlocked');
  sfx?.playDoorOpen();

  setTimeout(() => {
    if ($('cdSealStatus')) $('cdSealStatus').textContent = 'GRANTED';
    doors.classList.add('unlocked');
    if (onMid) onMid();
  }, 540);
  setTimeout(() => {
    doors.classList.remove('closed');
    if (onDone) onDone();
  }, 1020);
  setTimeout(() => {
    doors.classList.remove('active', 'unlocked');
  }, 1780);
}

function start() {
  initFX();
  if (!state.assignments || !state.assignments.length) {
    state.questions = DEMO_QUESTIONS.map(normalize).filter(Boolean);
    state.assignments = assignQuestions(state.questions);
  }
  if (!state.assignments.length || !readTimes()) return;
  state.stage = 0;
  state.solved.clear();
  state.elapsed = 0;
  state.startedAt = 0;
  state.awardPauseAt = 0;
  state.wrong = 0;
  state.wrongByKey = {};
  state.ended = false;
  beginStage();
  hide('intro');
  hide('tutorialOverlay');
  state.started = true;
  state.startedAt = Date.now();
  renderStage();
  timerRender();
  clearInterval(state.interval);
  state.interval = setInterval(tick, 250);
  sfx?.unlock();
  playDoorTransition(0);
}

function syncSealChips() {
  stages.forEach((st, idx) => {
    const chip = $(`sealChip${idx}`);
    if (!chip) return;
    const cleared = st.objects.every((_, j) => state.solved.has(`${idx}-${j}`));
    chip.classList.toggle('cleared', cleared);
    chip.classList.toggle('active', idx === state.stage && !cleared);
  });
}

function renderStage() {
  initFX();
  const st = stages[state.stage];
  $('stageName').textContent = st.name;
  $('stageSub').textContent = st.sub;
  $('scene').style.backgroundImage = `url('${st.image}')`;
  $('sceneCaption').textContent = '觀察物件附近的微弱青色光點；找不到時按右上角「探索提示」';
  $('hotspots').innerHTML = '';

  const solvedNodes = [];
  st.objects.forEach(([name, x, y], i) => {
    const key = `${state.stage}-${i}`;
    const done = state.solved.has(key);
    if (done) solvedNodes.push([x, y]);
    const b = document.createElement('button');
    b.className = 'hotspot' + (done ? ' done' : '');
    b.style.left = x + '%';
    b.style.top = y + '%';
    b.setAttribute('aria-label', name + (done ? '，已完成' : ''));
    b.innerHTML = (done ? '✓' : '') + `<span>${name}</span>`;
    b.addEventListener('click', () => openQuestion(i));
    $('hotspots').append(b);
  });

  const count = solvedNodes.length;
  $('stageDots').innerHTML = st.objects.map((_, i) => `<span class="dot ${state.solved.has(`${state.stage}-${i}`) ? 'on' : ''}"></span>`).join('');
  if ($('hubGems')) {
    $('hubGems').innerHTML = st.objects.map((_, i) => `<span class="hubGem ${state.solved.has(`${state.stage}-${i}`) ? 'lit' : ''}"></span>`).join('');
  }
  $('totalProgress').textContent = `${state.solved.size} / 16`;
  if ($('hubCountText')) $('hubCountText').textContent = `${count}/${st.objects.length}`;
  $('bottomText').textContent = `本重封印：${count} / ${st.objects.length}　｜　全程 ${state.solved.size} / 16`;

  syncSealChips();
  fx?.setStage(state.stage);
  fx?.setSolvedNodes(solvedNodes);
  fx?.setNearby(null);
}

function openQuestion(i) {
  if (state.teacherPreview) { window.previewQuestion(i); return; }
  if (state.ended || !state.started) return;
  const key = `${state.stage}-${i}`;
  if (state.solved.has(key)) {
    $('sceneCaption').textContent = '這件物品的皇家印記已經取得，繼續尋找其他青色線索！';
    return;
  }
  sfx?.playOpen();
  state.active = i;
  state.lock = false;
  clearInterval(state.cooldownTimer);
  hide('cooldownBarWrap');
  $('continueBtn').disabled = false;
  const q = state.assignments[state.stage][i];
  $('objectTitle').textContent = '✦ ' + stages[state.stage].objects[i][0];
  $('questionCount').textContent = `第 ${i + 1} 道線索 · ${stages[state.stage].name}`;
  const diffEl = $('questionDiff');
  if (diffEl) {
    diffEl.textContent = q.difficulty || '中';
    diffEl.className = 'diffBadge ' + (q.difficulty === '易' ? 'diff-easy' : (q.difficulty === '難' ? 'diff-hard' : ''));
  }
  $('questionText').textContent = q.question;
  $('options').innerHTML = '';
  q.options.forEach((opt, j) => {
    const b = document.createElement('button');
    b.className = 'answerBtn';
    b.dataset.index = String(j);
    const letter = document.createElement('b');
    letter.textContent = labels[j];
    const text = document.createElement('span');
    text.textContent = opt;
    b.append(letter, text);
    b.addEventListener('click', () => answer(j));
    $('options').append(b);
  });
  $('feedback').classList.remove('is-wrong');
  hide('feedback');
  hide('continueBtn');
  show('questionOverlay');
}

function answer(i) {
  tick();
  if (state.lock || state.ended || state.timedOut) return;
  const q = state.assignments[state.stage][state.active];
  const buttons = [...$('options').children];
  const feedbackEl = $('feedback');
  clearInterval(state.cooldownTimer);

  if (i === q.answer) {
    state.lock = true;
    state.combo += 1;
    buttons[i].classList.add('correct');
    buttons.forEach((b) => { b.disabled = true; });
    state.solved.add(`${state.stage}-${state.active}`);
    saveProgress();
    feedbackEl.classList.remove('is-wrong');
    feedbackEl.textContent = '✔ 皇家印證通過！\n' + (q.explanation || '你已成功解開這道生物謎題。');
    show('feedback');
    hide('cooldownBarWrap');
    $('continueBtn').disabled = false;
    $('continueBtn').textContent = '收下皇家印記，繼續探索 →';
    show('continueBtn');
    const stageSolved = stages[state.stage].objects.filter((_, k) => state.solved.has(`${state.stage}-${k}`)).length;
    fx?.setCombo(state.combo);
    if (state.combo >= 2) sfx?.playCombo(state.combo);
    else sfx?.playCorrect(stageSolved);
  } else {
    state.lock = true;
    state.wrong++;
    state.combo = 0;
    fx?.setCombo(0);
    fx?.triggerWardImpact();
    const sc = $('scene');
    if (sc) {
      sc.classList.remove('ward-shake');
      void sc.offsetWidth;
      sc.classList.add('ward-shake');
    }
    const owlStage = $('stageOwlActor');
    if (owlStage) {
      owlStage.classList.remove('startled');
      void owlStage.offsetWidth;
      owlStage.classList.add('startled');
      setTimeout(() => owlStage.classList.remove('startled'), 480);
    }
    buttons[i].classList.add('wrong');
    buttons.forEach((b) => { b.disabled = true; });
    const wrongKey = `${state.stage}-${state.active}`;
    state.wrongByKey[wrongKey] = (state.wrongByKey[wrongKey] || 0) + 1;
    feedbackEl.classList.add('is-wrong');
    feedbackEl.textContent = '再試一次！\n' + (q.explanation || '請仔細檢查題目中的關鍵詞與各選項。') + '\n\n請仔細閱讀解析，5 秒後可重新作答。';
    show('feedback');
    sfx?.playWardCrack();

    const totalMs = 5000;
    const startMs = Date.now();
    const barWrap = $('cooldownBarWrap');
    const barFill = $('cooldownBarFill');
    if (barWrap && barFill) {
      barFill.style.width = '100%';
      show('cooldownBarWrap');
    }
    $('continueBtn').textContent = '重新作答（5）';
    show('continueBtn');
    $('continueBtn').disabled = true;
    state.cooldownTimer = setInterval(() => {
      if (state.ended) { clearInterval(state.cooldownTimer); return; }
      const leftMs = Math.max(0, totalMs - (Date.now() - startMs));
      const sec = Math.ceil(leftMs / 1000);
      if (barFill) barFill.style.width = `${(leftMs / totalMs) * 100}%`;
      if (leftMs <= 0) {
        clearInterval(state.cooldownTimer);
        hide('cooldownBarWrap');
        $('continueBtn').disabled = false;
        $('continueBtn').textContent = '再試一次 ↻';
      } else {
        $('continueBtn').textContent = `重新作答（${sec}）`;
      }
    }, 120);
  }
}

function continueQuestion() {
  if (state.teacherPreview) { hide('questionOverlay'); return; }
  if (state.ended) return;
  const key = `${state.stage}-${state.active}`;
  if (!state.solved.has(key)) { openQuestion(state.active); return; }

  const activeObj = stages[state.stage].objects[state.active];
  hide('questionOverlay');
  renderStage();

  // 彗星金鑰飛射咬合寶石齒輪羅盤 + 修復結界裂紋 + COMBO 橫幅
  if (activeObj && fx) {
    fx.healWardCracks();
    fx.triggerKeyFlight(activeObj[1], activeObj[2], state.combo, () => {
      sfx?.playGearLock();
      const hub = $('sealHubAnchor');
      if (hub) {
        hub.classList.remove('pulse');
        void hub.offsetWidth;
        hub.classList.add('pulse');
      }
    });
  }
  const owlStage = $('stageOwlActor');
  if (owlStage) {
    owlStage.classList.remove('hop');
    void owlStage.offsetWidth;
    owlStage.classList.add('hop');
    setTimeout(() => owlStage.classList.remove('hop'), 540);
  }
  if (state.combo >= 2) {
    const cb = $('comboBanner');
    if (cb) {
      cb.textContent = `🔥 ${state.combo} 連破譯！皇家奧術共鳴 ×${state.combo}`;
      cb.classList.remove('hidden');
      clearTimeout(state.comboTimer);
      state.comboTimer = setTimeout(() => cb.classList.add('hidden'), 2200);
    }
    showOwlBubble(`漂亮！${state.combo} 連破譯，金鑰拖著星光飛進羅盤啦！`);
  }

  const st = stages[state.stage];
  if (st.objects.every((_, i) => state.solved.has(`${state.stage}-${i}`))) {
    setTimeout(() => showStageAward(state.stage), 780);
  } else {
    $('sceneCaption').textContent = '✔ 皇家印證通過！符文金鑰已飛入封印羅盤，繼續尋找青色微光。';
  }
}

/* ==================== 三重封印親手破封儀式 ==================== */
const rankTitles = ['皇家見習探險家', '皇家知識守護者', '傳奇皇家生物大師'];
const rankDescriptions = [
  '你已完成第一重六道生物謎題，正式取得皇家見習資格！',
  '你已解開皇家秘典室五道生物謎題，晉升皇家知識守護者！',
  '十六道謎題全部解開！你已破解古堡三重封印，成為傳奇皇家生物大師！'
];

function clearRitual() {
  if (typeof state.ritualCleanup === 'function') {
    state.ritualCleanup();
    state.ritualCleanup = null;
  }
}

function buildSealRitual(index, isPreview, onComplete) {
  clearRitual();
  const promptEl = $('ritualPrompt');
  const stageEl = $('ritualStage');
  const boxEl = $('sealRitualBox');
  const emblemEl = $('awardEmblem');
  const continueBtn = $('sealContinue');
  if (!promptEl || !stageEl || !boxEl) {
    onComplete();
    return;
  }
  stageEl.innerHTML = '';

  if (isPreview) {
    boxEl.classList.add('hidden');
    emblemEl?.classList.remove('hidden');
    continueBtn.disabled = false;
    return;
  }

  boxEl.classList.remove('hidden');
  emblemEl?.classList.add('hidden');
  continueBtn.disabled = true;

  if (index === 0) {
    // 第一重：加蓋皇家獅鷲封蠟印章
    promptEl.textContent = '儀式 I：點擊紅色封蠟，蓋下「皇家獅鷲金漆印章」解除封印！';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'waxStampBtn';
    btn.textContent = '♛';
    btn.setAttribute('aria-label', '蓋下皇家封蠟印章');
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      btn.classList.add('stamped');
      btn.textContent = '✓';
      promptEl.textContent = '✨ 封蠟認證成功！皇家起居室之門即將開啟！';
      sfx?.playStamp();
      onComplete();
    };
    btn.addEventListener('click', finish);
    stageEl.append(btn);
  } else if (index === 1) {
    // 第二重：旋轉星象天球儀對齊青色箭頭
    promptEl.textContent = '儀式 II：點擊兩個星象轉輪，讓金色缺口朝上對齊青色箭頭！';
    const row = document.createElement('div');
    row.className = 'astroRingRow';
    const angles = [[90, 180, 270][Math.floor(Math.random() * 3)], [90, 180, 270][Math.floor(Math.random() * 3)]];
    let done = false;
    angles.forEach((deg, idx) => {
      const unit = document.createElement('div');
      unit.className = 'astroUnit';
      const ptr = document.createElement('div');
      ptr.className = 'astroPointer';
      ptr.textContent = '▼';
      const wheel = document.createElement('button');
      wheel.type = 'button';
      wheel.className = 'astroWheel';
      wheel.style.transform = `rotate(${deg}deg)`;
      wheel.setAttribute('aria-label', `旋轉星象環 ${idx + 1}`);
      wheel.addEventListener('click', () => {
        if (done) return;
        angles[idx] += 90;
        wheel.style.transform = `rotate(${angles[idx]}deg)`;
        const ok = angles[idx] % 360 === 0;
        wheel.classList.toggle('aligned', ok);
        sfx?.tone(ok ? 880 : 440, 0.09, 'triangle', 0.08);
        if (angles.every((a) => a % 360 === 0)) {
          done = true;
          promptEl.textContent = '✨ 星象對齊完成！皇家禁閣通道已解除封鎖！';
          sfx?.playStamp();
          onComplete();
        }
      });
      unit.append(ptr, wheel);
      row.append(unit);
    });
    stageEl.append(row);
  } else {
    // 第三重：長按秘法寶珠注入生命之光
    promptEl.textContent = '儀式 III：長按「傳奇秘法寶珠」注入生命之光至 100%！';
    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:8px;';
    wrap.innerHTML = `
      <button type="button" class="orbHoldBtn" id="orbHoldBtn" aria-label="長按傳奇秘法寶珠">
        <svg class="orbRingSvg" viewBox="0 0 132 132">
          <circle class="orbRingBg" cx="66" cy="66" r="60"></circle>
          <circle class="orbRingFill" id="orbRingFill" cx="66" cy="66" r="60"></circle>
        </svg>
        <span class="orbCoreIcon">🔮</span>
      </button>
      <div class="orbPct" id="orbPct">按住充能：0%</div>
    `;
    stageEl.append(wrap);
    const pad = wrap.querySelector('#orbHoldBtn');
    const fill = wrap.querySelector('#orbRingFill');
    const pct = wrap.querySelector('#orbPct');
    const C = 377;
    const dur = 1150;
    let holding = false, done = false, t0 = 0, raf = 0;

    const tickHold = (now) => {
      if (!holding || done) return;
      const p = Math.min(1, (now - t0) / dur);
      fill.style.strokeDashoffset = String(C * (1 - p));
      pct.textContent = `注入生命之光：${Math.round(p * 100)}%`;
      if (p >= 1) {
        done = true; holding = false;
        pct.textContent = '✨ 傳奇封印完全解除！100%';
        promptEl.textContent = '🎉 恭喜你解開三重皇家封印！';
        sfx?.playCorrect(6);
        onComplete();
        return;
      }
      raf = requestAnimationFrame(tickHold);
    };
    const startHold = (e) => {
      if (e?.cancelable) e.preventDefault();
      if (done || holding) return;
      holding = true;
      t0 = performance.now();
      sfx?.tone(330, 0.35, 'sine', 0.08, 0, 660);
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
    const kd = (e) => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) startHold(e); };
    const ku = (e) => { if (e.code === 'Space' || e.code === 'Enter') stopHold(); };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    state.ritualCleanup = () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
    };
  }
}

function showStageAward(index) {
  if (!state.teacherPreview) {
    tick();
    if (state.ended || state.timedOut) return;
    state.awarding = true;
    if (state.clockMode === 'stage') state.elapsed = (state.elapsed || 0) + Math.floor((Date.now() - state.startedAt) / 1000);
    else state.elapsed = Math.floor((Date.now() - state.startedAt) / 1000);
    state.awardPauseAt = Date.now();
    saveProgress();
  }
  $('teacherAwardClose').style.display = state.teacherPreview ? 'inline-block' : 'none';
  $('sealContinue').style.display = state.teacherPreview ? 'none' : 'inline-block';
  $('awardTitle').textContent = rankTitles[index];
  $('awardDesc').textContent = rankDescriptions[index];
  $('awardStage').textContent = ['第一重封印 6 / 6', '第二重封印 5 / 5', '第三重封印 5 / 5'][index];
  $('sealContinue').textContent = index === 2 ? '檢視最終探險成果 →' : '開啟下一重封印之門 →';
  $('awardEmblem').textContent = ['♛', '❖', '✦'][index];

  buildSealRitual(index, state.teacherPreview, () => {
    $('sealContinue').disabled = false;
  });
  show('sealOverlay');
}

function renderMap() {
  $('mapStages').innerHTML = '';
  stages.forEach((st, i) => {
    const n = st.objects.filter((_, j) => state.solved.has(`${i}-${j}`)).length;
    const d = document.createElement('div');
    d.className = 'mapStage';
    const h = document.createElement('strong');
    h.textContent = (n === st.objects.length ? '✓ ' : '♛ ') + st.name;
    const s = document.createElement('small');
    s.textContent = `已解開 ${n} / ${st.objects.length} 道線索` + (i > state.stage ? ' · 尚未開放' : '');
    d.append(h, s);
    $('mapStages').append(d);
  });
}

function closeMap() { hide('mapOverlay'); }

function endGame(completed) {
  if (state.ended) return;
  state.ended = true;
  clearInterval(state.interval);
  clearInterval(state.cooldownTimer);
  clearRitual();
  hide('questionOverlay');
  hide('mapOverlay');
  hide('sealOverlay');
  $('resultTitle').textContent = completed ? '恭喜！皇家古堡探險成功' : '皇家探險紀錄';
  $('resultMessage').textContent = completed
    ? '你成功破解三重封印，揭開皇家生物學家的生命奧祕！'
    : '時間到了！每一道完成的謎題，都是你探索生命科學的收穫。';
  const earned = stages.filter((st, i) => st.objects.every((_, j) => state.solved.has(`${i}-${j}`))).length;
  const badges = ['皇家見習探險家', '皇家知識守護者', '傳奇皇家生物大師'];
  $('resultMessage').textContent += earned
    ? ` 已取得 ${earned} 枚認證：${badges.slice(0, earned).join('、')}。`
    : ' 今天的探索也有收穫，下一次繼續挑戰！';
  const elapsed = state.clockMode === 'total'
    ? Math.max(0, Math.floor(((state.awardPauseAt || Date.now()) - state.startedAt) / 1000))
    : (state.elapsed || 0) + Math.min(state.durationSec, Math.floor((Date.now() - state.startedAt) / 1000));
  const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const secs = String(elapsed % 60).padStart(2, '0');
  $('resultStats').textContent = `完成題數：${state.solved.size} / 16　｜　探索時間：${mins}:${secs}　｜　重新嘗試：${state.wrong} 次`;
  show('resultOverlay');
  if (completed) sfx?.playDoorOpen();
}

function restart() {
  state.awarding = false;
  state.timedOut = false;
  clearRitual();
  clearInterval(state.cooldownTimer);
  sessionStorage.removeItem(progressKey);
  state.teacherPreview = false;
  hide('teacherPanel');
  clearInterval(state.interval);
  state.assignments = assignQuestions(state.questions);
  state.stage = 0;
  state.solved.clear();
  state.remaining = state.durationSec;
  state.startedAt = 0;
  state.awardPauseAt = 0;
  state.started = false;
  state.ended = false;
  state.active = null;
  state.lock = false;
  state.wrong = 0;
  state.wrongByKey = {};
  clearTimeout(state.hintTimer);
  hide('resultOverlay');
  show('intro');
  timerRender();
}

function narrate() {
  if (!('speechSynthesis' in window)) {
    $('rpgLine').textContent = '目前瀏覽器不支援語音朗讀，請直接閱讀故事內容。';
    return;
  }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance($('story').textContent + '城門在身後轟然關閉。請在探索時間內努力破解三重封印。');
  u.lang = 'zh-TW';
  u.rate = 0.92;
  speechSynthesis.speak(u);
}

/* ==================== 基礎按鈕與鍵盤快捷鍵 ==================== */
$('startBtn').addEventListener('click', () => { hide('intro'); show('tutorialOverlay'); });
$('tutorialStart').addEventListener('click', start);
$('tutorialSkip').addEventListener('click', start);

$('sealContinue').addEventListener('click', () => {
  if ($('sealContinue').disabled) return;
  clearRitual();
  hide('sealOverlay');
  if (state.teacherPreview) return;
  if (state.stage === 2) { endGame(true); return; }
  if (state.clockMode === 'total' && state.awardPauseAt) {
    state.startedAt += Date.now() - state.awardPauseAt;
  }
  const nextStage = state.stage + 1;
  playDoorTransition(
    nextStage,
    () => {
      state.stage = nextStage;
      beginStage();
      if (!state.timerOff && state.remaining <= 0) { timeUp(); return; }
      renderStage();
    },
    () => {
      $('sceneCaption').textContent = '✦ 晉級成功！探索新的房間，解開下一重封印。';
    }
  );
});

$('continueBtn').addEventListener('click', continueQuestion);
$('closeQuestion').addEventListener('click', () => {
  if (state.teacherPreview || !state.lock) hide('questionOverlay');
  else if (state.solved.has(`${state.stage}-${state.active}`)) continueQuestion();
});
$('mapBtn').addEventListener('click', () => { renderMap(); $('mapContinue').textContent = '返回探索'; show('mapOverlay'); });
$('closeMap').addEventListener('click', closeMap);
$('mapContinue').addEventListener('click', closeMap);
$('restartBtn').addEventListener('click', restart);
$('narrateBtn').addEventListener('click', narrate);

$('soundBtn').addEventListener('click', () => {
  state.muted = !state.muted;
  $('soundBtn').textContent = state.muted ? '♫̸' : '♫';
  sfx?.setMuted(state.muted);
  if (!state.muted) sfx?.playClick();
});

$('helpBtn').addEventListener('click', () => {
  $('owlLine') && ($('owlLine').textContent = '');
  showOwlBubble('移動滑鼠或拖曳手指尋找青色微光，靠近時會浮現符文環！找不到可按「💡 探索提示」喔！');
});

$('hintBtn').addEventListener('click', () => {
  if (!state.started || state.ended) return;
  sfx?.playHint();
  fx?.triggerHintWave();
  clearTimeout(state.hintTimer);
  [...$('hotspots').children].forEach((b, i) => {
    b.classList.toggle('hint', !state.solved.has(`${state.stage}-${i}`));
  });
  $('sceneCaption').textContent = '✦ 奧利釋放了奧術探測波，尚未探索的線索已短暫標示！';
  state.hintTimer = setTimeout(() => {
    [...$('hotspots').children].forEach((b) => b.classList.remove('hint'));
  }, 3600);
});

/* 學者奧利活體點擊互動 */
let owlBubbleTimer = null;
function showOwlBubble(text) {
  const b = $('owlBubble');
  if (!b) return;
  b.textContent = text;
  b.classList.remove('hidden');
  clearTimeout(owlBubbleTimer);
  owlBubbleTimer = setTimeout(() => b.classList.add('hidden'), 4200);
}
function triggerOwlInteract() {
  sfx?.playOwl();
  fx?.triggerOwlFeathers(92, 82);
  ['owlBtn', 'stageOwlActor'].forEach((id) => {
    const el = $(id);
    if (!el) return;
    el.classList.remove('bounce', 'hop');
    void el.offsetWidth;
    el.classList.add(id === 'owlBtn' ? 'bounce' : 'hop');
  });
  const quip = OWL_QUIPS[Math.floor(Math.random() * OWL_QUIPS.length)];
  showOwlBubble(quip);
}
$('owlBtn')?.addEventListener('click', triggerOwlInteract);
$('stageOwlActor')?.addEventListener('click', (e) => {
  e.stopPropagation();
  triggerOwlInteract();
});

/* 鍵盤 1-4 / A-D 快速作答 */
window.addEventListener('keydown', (e) => {
  if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
  if ($('questionOverlay')?.classList.contains('hidden')) return;
  if (state.lock || state.teacherPreview) return;
  const map = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
  const idx = map[String(e.key || '').toLowerCase()];
  if (idx !== undefined) {
    const btn = $('options').querySelector(`.answerBtn[data-index="${idx}"]`);
    if (btn && !btn.disabled) btn.click();
  }
});

$('submitGasScoreBtn')?.addEventListener('click', () => {
  if (typeof window.showScoreSubmitModal === 'function') {
    window.showScoreSubmitModal({
      theme: 'fantasy',
      gameIcon: '🏰',
      gameTitle: '皇家古堡：生物密室逃脫',
      gameId: 'escape-castle',
      score: Math.round((state.solved.size / 16) * 100),
      scoreDisplay: `${state.solved.size} / 16 謎題解鎖`,
      duration: $('resultStats')?.textContent || '完成探險',
      accuracy: `${state.solved.size}/16`,
      errorCount: state.wrong,
      onBonusChallenge: () => restart(),
      onRetry: () => restart()
    });
  }
});

$('copyResultBtn').addEventListener('click', async () => {
  const text = `🏰 皇家古堡生物密室逃脫｜${$('resultStats').textContent}\n🏆 認證成就：${$('resultMessage').textContent}\n✅ 守護成功，特此證明！`;
  try { await navigator.clipboard.writeText(text); } catch (e) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (_) {}
  }
  show('copyNoticeOverlay');
});
$('closeCopyNotice')?.addEventListener('click', () => hide('copyNoticeOverlay'));

const durationSelect = $('durationSelect');
durationSelect.value = initialDuration;
function applyDuration(value) {
  const chosen = ['6', '8', '10', 'off'].includes(value) ? value : '10';
  state.timerOff = chosen === 'off';
  state.durationSec = chosen === 'off' ? 600 : Number(chosen) * 60;
  if (!state.started) {
    state.remaining = state.durationSec;
    timerRender();
  }
  $('introDuration').textContent = chosen === 'off' ? '不限時間' : `${chosen} 分鐘`;
}
durationSelect.addEventListener('change', () => applyDuration(durationSelect.value));
applyDuration(initialDuration);
$('soundBtn').textContent = state.muted ? '♫̸' : '♫';
timerRender();
loadBank().catch((e) => {
  if ($('loadInfo')) $('loadInfo').textContent = '⚠ ' + e.message;
  $('startBtn').disabled = true;
  console.error(e);
});

/* ==================== 放大鏡探索系統（精準保持原比例座標運算） ==================== */
(function setupExploration() {
  const scene = $('scene');
  const lens = $('lens');
  let x = 0.5, y = 0.5, dragging = false, near = -1, prevNear = -1, hideLensTimer = null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function redraw() {
    const r = scene.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const px = x * r.width;
    const py = y * r.height;
    lens.style.left = px + 'px';
    lens.style.top = py + 'px';

    const zoom = 1.48;
    const dw = r.width * zoom;
    const dh = r.height * zoom;
    const rad = lens.getBoundingClientRect().width / 2 || 52;
    lens.style.setProperty('--lens-image', getComputedStyle(scene).backgroundImage);
    lens.style.setProperty('--lens-bg-size', `${dw}px ${dh}px`);
    lens.style.setProperty('--lens-bg-position', `${rad - px * zoom}px ${rad - py * zoom}px`);

    const st = stages[state.stage];
    let best = Infinity;
    near = -1;
    st.objects.forEach((o, i) => {
      if (state.solved.has(`${state.stage}-${i}`)) return;
      const d = Math.hypot((x - o[1] / 100) * r.width, (y - o[2] / 100) * r.height);
      if (d < best) { best = d; near = i; }
    });
    const maxDetect = Math.max(220, Math.min(r.width, r.height) * 0.42);
    const prox = best < Infinity ? Math.max(0, Math.min(1, 1 - best / maxDetect)) : 0;
    fx?.setProximity(prox);

    if (best > Math.max(66, Math.min(r.width, r.height) * 0.105)) near = -1;

    const radarPill = $('lensRadarPill');
    if (radarPill) {
      if (near >= 0) radarPill.textContent = '🎯 發現線索！點擊';
      else if (prox > 0.62) radarPill.textContent = '🔥 超近了！再找找';
      else if (prox > 0.34) radarPill.textContent = '✨ 感應微光…';
      else radarPill.textContent = '🔎 搜尋中';
    }

    [...$('hotspots').children].forEach((b, i) => b.classList.toggle('nearby', i === near));
    lens.classList.toggle('found', near >= 0);
    fx?.setNearby(near >= 0 ? [st.objects[near][1], st.objects[near][2]] : null);

    if (near >= 0 && near !== prevNear && state.started && !state.ended) {
      sfx?.playNear();
    }
    prevNear = near;

    if (near >= 0 && state.started && !state.ended) {
      $('sceneCaption').textContent = '✦ 發現線索：' + st.objects[near][0] + '｜點一下或放開手指調查';
    }
  }

  function move(e) {
    const r = scene.getBoundingClientRect();
    x = clamp((e.clientX - r.left) / r.width, 0.05, 0.95);
    y = clamp((e.clientY - r.top) / r.height, 0.07, 0.93);
    lens.classList.add('visible');
    fx?.setPointer(x, y, true);
    clearTimeout(hideLensTimer);
    redraw();
  }

  function hideLensSoon(ms = 1000) {
    clearTimeout(hideLensTimer);
    hideLensTimer = setTimeout(() => {
      if (!dragging) {
        lens.classList.remove('visible');
        fx?.setPointer(x, y, false);
      }
    }, ms);
  }

  scene.addEventListener('pointerdown', (e) => {
    if (state.teacherPreview) return;
    if (!state.started || state.ended || !$('questionOverlay').classList.contains('hidden')) return;
    dragging = true;
    if (scene.setPointerCapture) scene.setPointerCapture(e.pointerId);
    move(e);
  });
  scene.addEventListener('pointermove', (e) => {
    if (!state.started || state.ended) return;
    if (e.pointerType === 'mouse' || dragging) {
      move(e);
      if (!dragging) hideLensSoon(700);
    }
  });
  scene.addEventListener('pointerup', (e) => {
    if (state.teacherPreview || !dragging) return;
    move(e);
    dragging = false;
    const candidate = near;
    hideLensSoon(450);
    if (candidate >= 0 && state.started && !state.ended) openQuestion(candidate);
  });
  scene.addEventListener('pointercancel', () => { dragging = false; hideLensSoon(); });
  scene.addEventListener('pointerleave', () => hideLensSoon(350));
  window.addEventListener('resize', redraw);

  function glow() {
    const nodes = [...$('hotspots').children];
    nodes.forEach((b) => b.classList.remove('spark'));
    if (!state.started || state.ended || !$('questionOverlay').classList.contains('hidden')) return;
    const choices = nodes.filter((_, i) => !state.solved.has(`${state.stage}-${i}`));
    shuffle(choices).slice(0, Math.min(2, choices.length)).forEach((b) => b.classList.add('spark'));
  }
  setInterval(glow, 3000);

  const oldRender = renderStage;
  renderStage = function () {
    clearTimeout(state.hintTimer);
    oldRender();
    near = -1;
    prevNear = -1;
    lens.classList.remove('visible');
    glow();
    redraw();
  };
  redraw();
})();

/* ==================== 三重封印專屬學者奧利對話 ==================== */
(function () {
  const dialogue = [
    ['歡迎來到皇家起居室。請尋找六件閃著青色微光的生物線索。', '壁爐與燭台的金色光芒只是古堡氣氛，青色微光才是題目線索喔！', '移動滑鼠或拖曳手指掃描，靠近線索會浮現旋轉符文環。', '集齊六道線索後，就能蓋下皇家獅鷲封蠟印章開啟秘典室！'],
    ['皇家秘典室已開啟！這一重需要解開五道生物謎題。', '留意天球儀、植物秘典、玻璃藥瓶與肖像附近的青色微光。', '解開每一題，奧術能量都會透過絲線注入頂部徽章。', '完成五題後，旋轉星象天球儀對齊缺口即可進入皇家禁閣！'],
    ['傳奇皇家禁閣就在眼前！這是最後的五道生物挑戰。', '仔細調查恐龍骨骼標本、封印水晶與中央秘法寶珠。', '需要幫忙時，點擊「💡 探索提示」或點我領取探險小叮嚀。', '完成最後五題，長按秘法寶珠注入生命之光就能破除三重封印！']
  ];
  let lastStage = -1, n = 0;
  const lineEl = $('rpgLine');
  function stageLine() {
    if (lastStage !== state.stage) { lastStage = state.stage; n = 0; }
    lineEl.textContent = dialogue[state.stage][n];
  }
  $('rpgNext').addEventListener('click', () => {
    if (lastStage !== state.stage) { lastStage = state.stage; n = 0; }
    else n = (n + 1) % dialogue[state.stage].length;
    stageLine();
  });
  const oldOpen = openQuestion;
  openQuestion = function (i) {
    oldOpen(i);
    if (!$('questionOverlay').classList.contains('hidden')) {
      lineEl.textContent = state.teacherPreview
        ? '教師預覽：可查看此物件對應的題目與觀念解析。'
        : '找到線索了！仔細閱讀這張羊皮紙上的生物謎題。';
    }
  };
  const oldContinue = continueQuestion;
  continueQuestion = function () {
    const done = state.active !== null && state.solved.has(`${state.stage}-${state.active}`);
    oldContinue();
    if (done && !state.teacherPreview) {
      lineEl.textContent = '太棒了！皇家印記已收下，繼續尋找下一處青色微光吧。';
    }
  };
  const oldStage = renderStage;
  renderStage = function () { oldStage(); lastStage = -1; stageLine(); };
  stageLine();
})();

/* ==================== 教師快速預覽工具列（免作答一鍵巡檢三關） ==================== */
(function initTeacherPreview() {
  const panel = $('teacherPanel');
  const btn = $('teacherPreviewBtn');
  const quickBtn = $('teacherQuickBtn');
  if (isStudent) return;

  btn?.classList.remove('hidden');
  if (isTeacherPreviewParam) quickBtn?.classList.remove('hidden');

  const stageBtns = [...panel.querySelectorAll('[data-preview-stage]')];
  const toggleBtn = $('teacherToggle');

  function refresh() {
    stageBtns.forEach((b, i) => b.classList.toggle('selected', i === state.stage));
    $('teacherCurrent').textContent = `目前查看：${stages[state.stage].name}｜${stages[state.stage].objects.length} 個探索區域`;
    $('scene').classList.add('teacherInspect');
    const holder = $('teacherObjects');
    holder.replaceChildren();
    stages[state.stage].objects.forEach((o, i) => {
      const bt = document.createElement('button');
      bt.type = 'button';
      bt.textContent = `${i + 1}. ${o[0]}`;
      bt.addEventListener('click', () => window.previewQuestion(i));
      holder.append(bt);
    });
  }

  function enterTeacherInspect() {
    initFX();
    if (!state.assignments.length) {
      state.questions = DEMO_QUESTIONS.map(normalize).filter(Boolean);
      state.assignments = assignQuestions(state.questions);
    }
    state.teacherPreview = true;
    state.started = true;
    state.ended = false;
    state.previewPreviousTimerOff = state.timerOff;
    state.timerOff = true;
    clearInterval(state.interval);
    hide('intro'); hide('tutorialOverlay'); hide('mapOverlay');
    hide('questionOverlay'); hide('sealOverlay'); hide('resultOverlay');
    show('teacherPanel');
    panel.classList.remove('collapsed');
    if (toggleBtn) toggleBtn.textContent = '收合工具列';
    renderStage();
    refresh();
    timerRender();
  }

  toggleBtn?.addEventListener('click', () => {
    const collapsed = panel.classList.toggle('collapsed');
    toggleBtn.textContent = collapsed ? '展開更多' : '收合工具列';
  });

  quickBtn?.addEventListener('click', () => {
    if (!state.teacherPreview) {
      enterTeacherInspect();
    } else if (panel.classList.contains('hidden')) {
      show('teacherPanel');
      panel.classList.remove('collapsed');
      if (toggleBtn) toggleBtn.textContent = '收合工具列';
    } else {
      hide('teacherPanel');
      state.teacherPreview = false;
      $('scene').classList.remove('teacherInspect');
    }
  });

  btn?.addEventListener('click', enterTeacherInspect);
  stageBtns.forEach((b) => b.addEventListener('click', () => {
    hide('questionOverlay'); hide('sealOverlay');
    state.stage = Number(b.dataset.previewStage);
    renderStage();
    refresh();
  }));

  $('teacherExit').addEventListener('click', () => {
    state.teacherPreview = false;
    state.timerOff = isTeacherPreviewParam ? true : state.previewPreviousTimerOff;
    $('scene').classList.remove('teacherInspect');
    hide('teacherPanel');
    hide('questionOverlay');
    if (!isTeacherPreviewParam) {
      state.started = false;
      state.stage = 0;
      state.solved.clear();
      show('intro');
    }
    renderStage();
    timerRender();
  });

  window.previewQuestion = function (i) {
    const q = state.assignments[state.stage]?.[i];
    if (!q) return;
    state.active = i;
    $('objectTitle').textContent = '教師預覽｜' + stages[state.stage].objects[i][0];
    $('questionCount').textContent = `${stages[state.stage].name} · 第 ${i + 1} 個物件`;
    const diffEl = $('questionDiff');
    if (diffEl) {
      diffEl.textContent = q.difficulty || '中';
      diffEl.className = 'diffBadge ' + (q.difficulty === '易' ? 'diff-easy' : (q.difficulty === '難' ? 'diff-hard' : ''));
    }
    $('questionText').textContent = q.question;
    $('options').replaceChildren();
    q.options.forEach((opt, j) => {
      const b = document.createElement('button');
      b.className = 'answerBtn' + (j === q.answer ? ' correct' : '');
      b.disabled = true;
      const a = document.createElement('b'); a.textContent = labels[j];
      const v = document.createElement('span'); v.textContent = opt + (j === q.answer ? ' ✓ 正確答案' : '');
      b.append(a, v);
      $('options').append(b);
    });
    $('feedback').classList.remove('is-wrong');
    $('feedback').textContent = '【教師預覽：觀念解析】\n' + (q.explanation || '題庫未提供解析');
    show('feedback');
    hide('cooldownBarWrap');
    hide('continueBtn');
    show('questionOverlay');
  };

  panel.addEventListener('pointerdown', (e) => e.stopPropagation());
})();

document.querySelectorAll('[data-open-stage]').forEach((button) => {
  button.addEventListener('click', () => {
    $('teacherPreviewBtn')?.click();
    if (!state.teacherPreview) return;
    const stageButton = document.querySelector(`#teacherPanel [data-preview-stage="${button.dataset.openStage}"]`);
    if (stageButton) stageButton.click();
  });
});

document.querySelectorAll('[data-preview-award]').forEach((btn) => btn.addEventListener('click', () => {
  if (!state.teacherPreview) return;
  hide('questionOverlay');
  showStageAward(Number(btn.dataset.previewAward));
  $('teacherAwardClose').style.display = 'inline-block';
  $('sealContinue').style.display = 'none';
}));
$('teacherAwardClose').addEventListener('click', () => {
  clearRitual();
  hide('sealOverlay');
  $('teacherAwardClose').style.display = 'none';
});

/* ==================== V6 計時、題庫 manifest 與 QR 派卷 ==================== */
const progressKey = 'royal-castle-v6-progress';
document.querySelectorAll('.introImage').forEach((el) => el.style.setProperty('background-image', `url("${SCENE_ASSETS[0]}")`, 'important'));
let stageMinutes = [6, 4, 4];
let bankTitle = '生物綜合示範題庫';

function readTimes() {
  const a = [0, 1, 2].map((i) => Number($(`time${i}`)?.value || [6, 4, 4][i]));
  if (a.some((v) => !Number.isInteger(v) || v < 1 || v > 60)) return false;
  stageMinutes = a;
  state.timerOff = Boolean($('noTime')?.checked);
  state.clockMode = $('clockMode')?.value === 'stage' ? 'stage' : 'total';
  const total = Number($('totalMinutes')?.value || 10);
  if (!Number.isInteger(total) || total < 1 || total > 120) return false;
  state.totalMinutes = total;
  if ($('introDuration')) {
    $('introDuration').textContent = state.timerOff ? '不限時' : (state.clockMode === 'total' ? `全場 ${total} 分鐘` : `分關 ${a.join('／')} 分鐘`);
  }
  try { localStorage.setItem('royal-v6-settings', JSON.stringify({ times: a, off: state.timerOff, clockMode: state.clockMode, totalMinutes: state.totalMinutes })); } catch (_) {}
  return true;
}

function beginStage() {
  state.awarding = false;
  state.timedOut = false;
  if (state.clockMode === 'stage') {
    state.durationSec = stageMinutes[state.stage] * 60;
    state.remaining = state.durationSec;
    state.startedAt = Date.now();
  } else {
    if (!state.startedAt) { state.durationSec = state.totalMinutes * 60; state.startedAt = Date.now(); }
    state.remaining = Math.max(0, state.durationSec - Math.floor((Date.now() - state.startedAt) / 1000));
  }
  state.awardPauseAt = 0;
  timerRender();
}

function saveProgress() {
  if (!state.started || state.teacherPreview || state.ended) return;
  try {
    sessionStorage.setItem(progressKey, JSON.stringify({
      version: 6, stage: state.stage, solved: [...state.solved],
      assignments: state.assignments, questions: state.questions,
      times: stageMinutes, timerOff: state.timerOff, clockMode: state.clockMode,
      totalMinutes: state.totalMinutes, awardPauseAt: state.awardPauseAt,
      startedAt: state.startedAt, remaining: state.remaining, durationSec: state.durationSec,
      wrong: state.wrong, wrongByKey: state.wrongByKey, elapsed: state.elapsed || 0,
      awarding: Boolean(state.awarding), timedOut: Boolean(state.timedOut), title: bankTitle
    }));
  } catch (_) {}
}

function timeUp() {
  state.timedOut = true;
  clearInterval(state.interval);
  hide('questionOverlay');
  hide('mapOverlay');
  saveProgress();
  $('timeoutTitle').textContent = state.clockMode === 'total' ? '全場挑戰時間到了' : `第 ${state.stage + 1} 關時間到了`;
  show('timeoutOverlay');
}

async function loadManifestAndPopulateSelect() {
  const selects = [$('unitSelect'), $('teacherUnitQuick')].filter(Boolean);
  selects.forEach((s) => { s.innerHTML = '<option value="demo">✨ 生物綜合示範題庫 (16 題精選)</option>'; });
  try {
    const res = await fetch('../questions/manifest.json?t=' + Date.now());
    if (!res.ok) throw new Error('無法載入題庫清單');
    const manifestData = await res.json();
    if (manifestData.publishers && Array.isArray(manifestData.publishers)) {
      manifestData.publishers.forEach((pub) => {
        if (pub.status === 'placeholder') return;
        pub.semesters.forEach((sem) => {
          if (!sem.units || sem.units.length === 0) return;
          selects.forEach((select) => {
            const grp = document.createElement('optgroup');
            grp.label = `${pub.name} - ${sem.name}`;
            sem.units.forEach((u) => {
              const opt = document.createElement('option');
              opt.value = u.file;
              opt.textContent = `${u.title} (${u.count} 題)`;
              grp.appendChild(opt);
            });
            select.appendChild(grp);
          });
        });
      });
    }
  } catch (err) {
    console.warn('載入 manifest.json 失敗:', err);
  }
  const unitInUrl = params.get('unit') || params.get('file');
  if (unitInUrl) {
    selects.forEach((s) => { s.value = unitInUrl; });
    await switchUnit(unitInUrl);
  }
}

async function switchUnit(unitVal) {
  const badge = $('unitLoadedBadge');
  const info = $('loadInfo');
  if (!unitVal || unitVal === 'demo' || unitVal === 'FAST_DEFAULT') {
    state.questions = DEMO_QUESTIONS.map(normalize).filter(Boolean);
    state.assignments = assignQuestions(state.questions);
    bankTitle = '生物綜合示範題庫';
    if (badge) badge.textContent = '✅ 當前題庫：生物綜合示範題庫 (16 題)';
    if (info) info.textContent = '生物綜合示範題庫｜16 題；依 6/5/5 難度分關派發 16 題！';
    if (state.started) renderStage();
    return;
  }
  if (badge) badge.textContent = '⏳ 正在連線題庫載入試題...';
  try {
    let res = null;
    for (const u of [`../questions/${unitVal}`, `questions/${unitVal}`]) {
      try { const r = await fetch(u); if (r.ok) { res = r; break; } } catch (_) {}
    }
    if (!res) throw new Error('題庫檔案無法讀取');
    const data = await res.json();
    const rawList = data.questions || (Array.isArray(data) ? data : []);
    const valid = rawList.map(normalize).filter(Boolean);
    if (!valid.length) throw new Error('題庫中無符合格式之有效題目');
    state.questions = valid;
    state.assignments = assignQuestions(valid);
    const optText = $('unitSelect')?.selectedOptions?.[0]?.textContent || unitVal;
    bankTitle = optText;
    if (badge) badge.textContent = `✅ 當前題庫：${optText} (全卷共 ${valid.length} 題，每場依 6/5/5 抽取 16 題)`;
    if (info) info.textContent = `${optText}｜共 ${valid.length} 題；依 6/5/5 難度分關派發 16 題！`;
    if (state.started) renderStage();
  } catch (err) {
    console.error('切換題庫失敗:', err);
    if (badge) badge.textContent = `⚠️ 載入失敗：${err.message}，已保留示範題庫`;
  }
}

function updateClockModeUI() {
  const mode = $('clockMode')?.value || 'total';
  if ($('stageTimesRow')) $('stageTimesRow').style.display = mode === 'stage' ? 'flex' : 'none';
  if ($('totalMinutesLabel')) $('totalMinutesLabel').style.display = mode === 'stage' ? 'none' : 'block';
}

function generateStudentQR() {
  if (!readTimes()) return;
  const base = new URL(location.href.split('?')[0]);
  base.searchParams.set('v', 'castle1');
  base.searchParams.set('student', '1');
  const selUnit = $('unitSelect')?.value;
  if (selUnit && selUnit !== 'demo') base.searchParams.set('unit', selUnit);
  const clockMode = $('clockMode')?.value || 'total';
  base.searchParams.set('clock', clockMode);
  if (clockMode === 'total') base.searchParams.set('total', $('totalMinutes')?.value || '10');
  else base.searchParams.set('times', [$('time0')?.value || '6', $('time1')?.value || '4', $('time2')?.value || '4'].join(','));
  if ($('noTime')?.checked) base.searchParams.set('timer', 'off');
  const devMode = $('deviceMode')?.value || 'solo';
  if (devMode) base.searchParams.set('mode', devMode);

  const finalUrl = base.toString();
  $('studentQRArea')?.classList.remove('hidden');
  if ($('studentUrlInput')) $('studentUrlInput').value = finalUrl;
  if ($('testStudentLaunchLink')) $('testStudentLaunchLink').href = finalUrl;
  if ($('copyUrlFeedback')) $('copyUrlFeedback').textContent = '';
  const qrBox = $('studentQRCode');
  if (qrBox) {
    qrBox.innerHTML = '';
    try {
      if (window.QRCode) {
        new QRCode(qrBox, { text: finalUrl, width: 180, height: 180, colorDark: '#0f172a', colorLight: '#ffffff' });
      } else {
        qrBox.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(finalUrl)}" alt="派發 QR Code" style="width:180px;height:180px;border-radius:8px;">`;
      }
    } catch (_) {}
  }
}

function copyStudentUrl() {
  const input = $('studentUrlInput');
  if (!input?.value) generateStudentQR();
  const url = input?.value || '';
  if (!url) return;
  navigator.clipboard.writeText(url).then(() => {
    if ($('copyUrlFeedback')) $('copyUrlFeedback').textContent = '✅ 已成功複製學生派發網址至剪貼簿！';
    setTimeout(() => { if ($('copyUrlFeedback')) $('copyUrlFeedback').textContent = ''; }, 3000);
  }).catch(() => prompt('請手動複製學生派發網址：', url));
}

function initV6() {
  let settings = {};
  try { settings = JSON.parse(localStorage.getItem('royal-v6-settings') || '{}'); } catch (_) {}
  const times = settings.times || [6, 4, 4];
  const mode = params.get('clock') || params.get('clockMode') || settings.clockMode || 'total';
  if ($('clockMode')) $('clockMode').value = mode === 'stage' ? 'stage' : 'total';
  updateClockModeUI();
  const whole = Number(params.get('total') || settings.totalMinutes || 10);
  if ($('totalMinutes')) $('totalMinutes').value = Number.isInteger(whole) && whole >= 1 && whole <= 120 ? whole : 10;
  const urlTimes = params.get('times')?.split(',').map(Number);
  const scalar = Number(params.get('timer') || params.get('duration'));
  const chosen = urlTimes?.length === 3 ? urlTimes : (scalar >= 1 && scalar <= 60 ? [scalar, scalar, scalar] : times);
  chosen.forEach((v, i) => { if ($(`time${i}`)) $(`time${i}`).value = Number.isInteger(v) && v >= 1 && v <= 60 ? v : [6, 4, 4][i]; });
  if ($('noTime')) $('noTime').checked = params.has('timer') ? params.get('timer') === 'off' : Boolean(settings.off);
  if (params.has('mode') && $('deviceMode')) $('deviceMode').value = params.get('mode');
  loadManifestAndPopulateSelect();
  readTimes();
  state.durationSec = (state.clockMode === 'total' ? state.totalMinutes : stageMinutes[0]) * 60;
  state.remaining = state.durationSec;
  timerRender();
  try {
    const p = JSON.parse(sessionStorage.getItem(progressKey) || 'null');
    if (p?.version === 6 && !isTeacherPreviewParam) $('resumeBtn')?.classList.remove('hidden');
  } catch (_) {}
}

$('unitSelect')?.addEventListener('change', (e) => {
  if ($('teacherUnitQuick')) $('teacherUnitQuick').value = e.target.value;
  switchUnit(e.target.value);
});
$('teacherUnitQuick')?.addEventListener('change', async (e) => {
  if ($('unitSelect')) $('unitSelect').value = e.target.value;
  await switchUnit(e.target.value);
  if (state.teacherPreview) {
    $('teacherObjects').querySelectorAll('button').forEach((_, i) => {});
  }
});
for (let i = 0; i < 3; i++) $(`time${i}`)?.addEventListener('change', readTimes);
$('noTime')?.addEventListener('change', readTimes);
$('clockMode')?.addEventListener('change', () => { updateClockModeUI(); readTimes(); });
$('totalMinutes')?.addEventListener('change', readTimes);
$('generateStudentQRBtn')?.addEventListener('click', generateStudentQR);
$('copyStudentUrlBtn')?.addEventListener('click', copyStudentUrl);

$('resumeBtn')?.addEventListener('click', () => {
  try {
    const p = JSON.parse(sessionStorage.getItem(progressKey));
    if (!p || p.version !== 6 || !Array.isArray(p.assignments) || p.assignments.length !== 3) throw Error('紀錄不完整');
    Object.assign(state, {
      stage: p.stage, solved: new Set(p.solved), assignments: p.assignments, questions: p.questions,
      timerOff: p.timerOff, clockMode: p.clockMode || 'stage', totalMinutes: p.totalMinutes || 10,
      awardPauseAt: p.awardPauseAt || 0, startedAt: p.startedAt, remaining: p.remaining,
      durationSec: p.durationSec, wrong: p.wrong, wrongByKey: p.wrongByKey, elapsed: p.elapsed,
      awarding: p.awarding, timedOut: p.timedOut, teacherPreview: false, started: true, ended: false
    });
    stageMinutes = p.times; bankTitle = p.title;
    hide('intro'); renderStage(); timerRender();
    state.interval = setInterval(tick, 250);
    if (p.timedOut) timeUp();
    else if (p.awarding) { const e = state.elapsed; showStageAward(state.stage); state.elapsed = e; }
    else tick();
  } catch (_) {
    alert('無法恢復，請重新開始。');
  }
});

$('fullscreenBtn')?.addEventListener('click', () => {
  if (document.fullscreenElement) { document.exitFullscreen?.(); return; }
  if (document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => {});
  }
});

window.addEventListener('pagehide', saveProgress);
window.addEventListener('beforeunload', (e) => {
  if (state.started && !state.ended && !state.teacherPreview) {
    saveProgress(); e.preventDefault(); e.returnValue = '';
  }
});

const timeout = document.createElement('div');
timeout.id = 'timeoutOverlay';
timeout.className = 'overlay hidden';
timeout.innerHTML = '<div class="modalCard"><div class="eyebrow">KEEP EXPLORING</div><h2 id="timeoutTitle">本關時間到了</h2><p>已完成的題目都保留。先向老師確認是否延長時間，再繼續挑戰。</p><button id="extendTime" class="goldBtn">經老師同意，延長 3 分鐘</button> <button id="finishNow" class="softBtn">結束並查看紀錄</button></div>';
document.body.append(timeout);

$('extendTime').addEventListener('click', () => {
  hide('timeoutOverlay');
  state.timedOut = false;
  const spent = Math.floor((Date.now() - state.startedAt) / 1000);
  if (state.clockMode === 'stage') {
    state.elapsed = (state.elapsed || 0) + spent;
    state.durationSec = 180; state.remaining = 180; state.startedAt = Date.now();
  } else {
    state.durationSec += 180;
    state.remaining = Math.max(0, state.durationSec - Math.floor((Date.now() - state.startedAt) / 1000));
  }
  timerRender();
  state.interval = setInterval(tick, 250);
  saveProgress();
});
$('finishNow').addEventListener('click', () => {
  hide('timeoutOverlay');
  if (state.clockMode === 'stage') state.elapsed = (state.elapsed || 0) + Math.min(state.durationSec, Math.floor((Date.now() - state.startedAt) / 1000));
  endGame(false);
});

const baseEnd = endGame;
endGame = function (done) { baseEnd(done); try { sessionStorage.removeItem(progressKey); } catch (_) {} };
const baseRender = renderStage;
renderStage = function () { baseRender(); if (!state.teacherPreview) saveProgress(); };

$('startBtn').addEventListener('click', (e) => {
  if (!readTimes()) { e.stopImmediatePropagation(); e.preventDefault(); }
}, true);
setTimeout(initV6, 0);

// 暴露標準開局進入點供 BioGameSuite 喚醒
window.startGame = async function () {
  initFX();
  hide('intro');
  hide('tutorialOverlay');
  if (!state.assignments || !state.assignments.length) {
    state.questions = DEMO_QUESTIONS.map(normalize).filter(Boolean);
    state.assignments = assignQuestions(state.questions);
  }
  readTimes();
  const student = (window.BioGameSuite && window.BioGameSuite.getStudent && window.BioGameSuite.getStudent()) || window.currentStudent;
  if (student && student.unit && student.unit !== 'FAST_DEFAULT' && typeof switchUnit === 'function') {
    try { await switchUnit(student.unit); } catch (_) {}
  }
  start();
};

window.addEventListener('biogame:start', (e) => {
  if (e?.detail?.isTeacherPreview) {
    document.body.classList.add('has-preview-banner');
    setTimeout(() => {
      const banner = document.getElementById('bgsTeacherPreviewBanner');
      if (banner) {
        banner.querySelector('button')?.addEventListener('click', () => document.body.classList.remove('has-preview-banner'), { once: true });
      }
    }, 200);
  }
  if (!state.started) {
    if (typeof window.startGame === 'function') window.startGame();
    else start();
  }
});

window.__ESCAPE_HOOK__ = {
  type: 'castle',
  setQuestions: (pool) => {
    if (!pool || !pool.length) return;
    try {
      state.questions = pool;
      state.assignments = assignQuestions(pool);
      const info = $('loadInfo');
      if (info) info.textContent = '已連線共用題庫｜' + pool.length + ' 題；依 6/5/5 難度分關派發 16 題！';
      if (typeof renderStage === 'function') renderStage();
    } catch (err) {
      console.warn('套用共用題庫失敗:', err);
    }
  }
};

/**
 * 🐑 羊羊農場：生物大逃脫 V1.0 (Escape-Farm)
 * 國中生物 108 課綱三消分類密室逃脫遊戲
 * 支援全平台共用題庫連線、教師派卷 QR 碼、雙計時模式、可拖曳 3D 伴讀小雞
 */

const BG=["assets/scene0.webp?v=farm2","assets/scene1.webp?v=farm2","assets/scene2.webp?v=farm2","assets/scene3.webp?v=farm2"];

const LEVELS = [
  null,
  {
    title: '植物器官大搜查',
    intro: '辨認開花植物的營養器官（根、莖、葉）與生殖器官（花、果實、種子）！找三張相同圖卡消除。',
    groups: 6,
    depth: 1,
    award: '農場植物達人'
  },
  {
    title: '生物三界大逃脫',
    intro: '辨認動物界、植物界與真菌界，圖卡開始堆疊！注意真菌與植物的特徵差異。',
    groups: 8,
    depth: 2,
    award: '生態分類守護者'
  },
  {
    title: '野狼來了！終極農場大逃脫',
    intro: '單子葉／雙子葉／裸子／被子與動物門別綜合挑戰！注意野狼追擊限時選牌！',
    groups: 10,
    depth: 3,
    award: '終極羊羊救援王'
  }
];

// 📚 108 課綱 24 題原生生物題庫（高頻會考重點、器官特化、界別分類與生態系角色）
const EXAMPLE_BANK = [
  { id: 'FARM-01', unit: '植物的器官與功能', difficulty: 1, question: '開花植物的哪一個構造主要屬於「營養器官」？', options: ['葉片', '花朵', '果實', '種子'], answer: 0, explanation: '根、莖、葉主要負責製造、儲存或運輸養分，屬於營養器官。' },
  { id: 'FARM-02', unit: '植物的器官與功能', difficulty: 1, question: '下列哪一個構造屬於開花植物的「生殖器官」？', options: ['花', '根', '莖', '葉'], answer: 0, explanation: '花、果實、種子直接參與繁殖下一代，屬於生殖器官。' },
  { id: 'FARM-03', unit: '植物的器官與功能', difficulty: 1, question: '我們平時食用的「胡蘿蔔」，主要是植物的哪一個部位？', options: ['肉質主根', '地下塊莖', '變態葉', '果實'], answer: 0, explanation: '胡蘿蔔肥大的部位是肉質主根，能儲存大量養分。' },
  { id: 'FARM-04', unit: '植物的器官與功能', difficulty: 1, question: '日常食用的「馬鈴薯」具有芽眼與節，屬於哪一種器官？', options: ['塊莖（地下莖）', '塊根（根部）', '果實', '種子'], answer: 0, explanation: '馬鈴薯有節與芽眼，屬於塊莖（莖）；地瓜（甘藷）才是塊根，為國中生物經典考題。' },
  { id: 'FARM-05', unit: '植物的器官與功能', difficulty: 1, question: '廚房常見的「洋蔥」，主要食用的肥厚層狀部位是？', options: ['鱗葉（葉）', '果實', '塊根', '種子'], answer: 0, explanation: '洋蔥是一層一層肉質肥厚的鱗葉，基部短縮的才是扁平鱗莖。' },
  { id: 'FARM-06', unit: '植物的器官與功能', difficulty: 1, question: '蘋果可食用的香甜果肉，屬於植物的哪一部分？', options: ['果實', '葉片', '根部', '花瓣'], answer: 0, explanation: '蘋果是被子植物的果實，內部包裹著種子。' },
  { id: 'FARM-07', unit: '植物的器官與功能', difficulty: 1, question: '綠豆、紅豆是植物的哪一種器官？', options: ['種子', '果實', '地下莖', '芽'], answer: 0, explanation: '豆莢是果實，裡面的豆子（綠豆、紅豆）是由胚珠發育而來的種子。' },
  { id: 'FARM-08', unit: '生物分類與特徵', difficulty: 2, question: '下列哪一種生物屬於「真菌界（菌物界）」？', options: ['香菇', '向日葵', '兔子', '石蓴'], answer: 0, explanation: '香菇、靈芝、酵母菌、黴菌缺乏葉綠體，具幾丁質細胞壁，屬於真菌界。' },
  { id: 'FARM-09', unit: '生物分類與特徵', difficulty: 2, question: '真菌界的生物如何獲取維持生命所需的養分？', options: ['分泌酵素分解外界有機物後吸收', '行光合作用自造養分', '吞食固體獵物消化', '吸收無機礦物質維生'], answer: 0, explanation: '真菌界生物為異營生物，靠菌絲分泌酵素至環境中分解有機物並吸收。' },
  { id: 'FARM-10', unit: '生物分類與特徵', difficulty: 2, question: '下列哪一種生物「不具備」維管束構造？', options: ['蘚苔植物（如土馬騌）', '蕨類植物（如腎蕨）', '裸子植物（如二葉松）', '被子植物（如榕樹）'], answer: 0, explanation: '蘚苔植物無維管束，植株通常矮小；蕨類、裸子與被子植物均具有發達的維管束。' },
  { id: 'FARM-11', unit: '生物分類與特徵', difficulty: 2, question: '下列何者屬於以「孢子」繁殖的維管束植物？', options: ['蕨類', '蘚苔', '向日葵', '黑松'], answer: 0, explanation: '蕨類具有維管束，但不開花、不結果，成熟時葉背有孢子囊群，靠孢子繁殖。' },
  { id: 'FARM-12', unit: '生物分類與特徵', difficulty: 2, question: '松樹的「毬果」是否屬於植物的果實？', options: ['不是，裸子植物無子房壁，故無果實', '是，毬果由子房發育而成', '是，毬果內有果肉包裹', '不是，毬果屬於營養器官'], answer: 0, explanation: '松樹是裸子植物，胚珠裸露、無子房構造，毬果僅為生殖構造，不能稱為果實。' },
  { id: 'FARM-13', unit: '生物分類與特徵', difficulty: 2, question: '下列哪一組生物全部屬於「動物界」？', options: ['綿羊與蝴蝶', '香菇與酵母菌', '水綿與草履蟲', '松樹與海帶'], answer: 0, explanation: '綿羊（哺乳綱）與蝴蝶（昆蟲綱）均為多細胞且能主動運動的動物界生物。' },
  { id: 'FARM-14', unit: '生物分類與特徵', difficulty: 2, question: '日常用於發酵製作麵包的「酵母菌」，在分類上屬於？', options: ['單細胞真菌', '原核生物', '單細胞植物', '原生動物'], answer: 0, explanation: '酵母菌有真正的細胞核與幾丁質細胞壁，屬於單細胞的真菌界生物。' },
  { id: 'FARM-15', unit: '生物分類與特徵', difficulty: 2, question: '下列何者為「環節動物門」的代表生物？', options: ['蚯蚓', '烏賊', '蝴蝶', '渦蟲'], answer: 0, explanation: '蚯蚓、水蛭身體由許多體節組成，具剛毛，屬於環節動物門。' },
  { id: 'FARM-16', unit: '植物特化與演化', difficulty: 3, question: '下列何者為單子葉植物（如百合、水稻）的典型特徵？', options: ['平行脈與鬚根系', '網狀脈與軸根系', '花瓣數目通常為 4 或 5 的倍數', '莖內維管束呈環狀排列'], answer: 0, explanation: '單子葉植物葉脈為平行脈、根系為鬚根、花瓣數多為 3 的倍數、維管束散生。' },
  { id: 'FARM-17', unit: '植物特化與演化', difficulty: 3, question: '下列關於「雙子葉植物（如油桐、榕樹）」的敘述何者正確？', options: ['葉脈為網狀脈，花瓣多為 4 或 5 的倍數', '葉脈為平行脈', '莖內維管束散生排列', '種子僅具一枚子葉'], answer: 0, explanation: '雙子葉植物種子具兩枚子葉，葉脈呈網狀脈，莖內維管束環狀排列。' },
  { id: 'FARM-18', unit: '生態系與能量流動', difficulty: 3, question: '在「青草 → 兔子 → 野狼」的食物鏈中，野狼扮演什麼角色？', options: ['次級消費者', '初級消費者', '生產者', '分解者'], answer: 0, explanation: '青草為生產者，兔子吃草是初級消費者，野狼吃兔子是次級消費者。' },
  { id: 'FARM-19', unit: '生態系與能量流動', difficulty: 3, question: '生態系中的能量，主要透過什麼途徑由非生物環境流入生物體內？', options: ['綠色植物與藻類的光合作用', '消費者的呼吸作用', '分解者的發酵分解', '草食動物的消化吸收'], answer: 0, explanation: '太陽能經由生產者進行光合作用轉換為化學能，引領能量進入生物圈食物網。' },
  { id: 'FARM-20', unit: '生態系與能量流動', difficulty: 3, question: '在農場生態系中，真菌（如香菇、木耳）主要扮演何種生態角色？', options: ['分解者', '初級生產者', '三級消費者', '非生物因子'], answer: 0, explanation: '真菌將動植物枯枝落葉分解為簡單無機物回歸土壤，是關鍵的分解者。' },
  { id: 'FARM-21', unit: '植物的器官與功能', difficulty: 1, question: '下列哪一組構造全部屬於開花植物的「生殖器官」？', options: ['花、果實、種子', '根、莖、葉', '根、花、葉', '莖、葉、果實'], answer: 0, explanation: '開花植物由花發育為果實與種子，三者皆為生殖器官。' },
  { id: 'FARM-22', unit: '生物分類與特徵', difficulty: 3, question: '下列哪一種生物的細胞「缺乏葉綠體」且具有「幾丁質細胞壁」？', options: ['靈芝', '向日葵', '土馬騌', '變形蟲'], answer: 0, explanation: '靈芝為大型真菌（擔子菌綱），無葉綠體，細胞壁含幾丁質。' },
  { id: 'FARM-23', unit: '植物特化與演化', difficulty: 3, question: '植物演化出「維管束」構造，在陸地生活上具有何種最大優勢？', options: ['能有效運輸水分與養分，並支持植物體向上生長', '可以直接吸收大氣中的氮氣', '能取代種子進行無性生殖', '避免被草食性動物啃食'], answer: 0, explanation: '維管束木質部運送水分並提供支持力，韌皮部運送養分，使植物能長得高大適應陸生環境。' },
  { id: 'FARM-24', unit: '生態系與能量流動', difficulty: 3, question: '若某農場遭受嚴重農藥污染，哪一種生物體內的毒素濃度通常最高？', options: ['最高級消費者（如野狼）', '初級生產者（如青草）', '初級消費者（如綿羊）', '土壤中的固氮細菌'], answer: 0, explanation: '難以分解的脂溶性毒素會經由食物鏈產生「生物放大作用」，最高級消費者累積濃度最高。' }
];

const BIO = {
  vegetative: {
    label: '植物的營養器官',
    cards: [['CARROT7', '胡蘿蔔的根', '軸根系'], ['BROAD7', '闊葉葉片', '網狀脈'], ['POTATO7', '馬鈴薯塊莖', '具芽眼'], ['SWEET7', '地瓜的塊根', '儲存根']]
  },
  reproductive: {
    label: '開花植物的生殖器官',
    cards: [['TUNG7', '油桐花朵', '具花蕊'], ['LILY7', '百合花朵', '具花蕊'], ['APPLE7', '蘋果果實', '果皮包覆'], ['CORN_EAR7', '玉米果穗種子', '穎果種子']]
  },
  gymnosperm: {
    label: '裸子植物的生殖構造',
    cards: [['CONE7', '毬果（非果實）', '裸子']]
  },
  animal: {
    label: '動物界',
    cards: [['SHEEP7', '綿羊', '哺乳'], ['RABBIT7', '兔子', '哺乳'], ['BUTTERFLY7', '蝴蝶', '節肢'], ['FISH7', '鯊魚', '軟骨魚'], ['WORM7', '蚯蚓', '環節']]
  },
  plant: {
    label: '植物界',
    cards: [['CACTUS7', '仙人掌', '肉質莖'], ['FERN7', '蕨類', '蕨類'], ['MOSS7', '土馬騌', '蘚苔'], ['PINE7', '松樹針葉', '裸子'], ['DANDELION7', '蒲公英', '雙子葉'], ['TREE_FERN7', '筆筒樹', '樹蕨']]
  },
  fungi: {
    label: '真菌界',
    cards: [['SHIITAKE7', '香菇', '蕈類'], ['REISHI7', '靈芝', '木質蕈'], ['MOLD7', '黑黴菌', '菌絲孢子']]
  }
};

const TASK_KEYS = [
  null,
  ['vegetative', 'reproductive'],
  ['animal', 'plant', 'fungi'],
  ['vegetative', 'reproductive', 'gymnosperm', 'animal', 'plant', 'fungi']
];

const CARD_ART = {
  APPLE7: 'assets/cards/APPLE7.webp?v=farm3',
  BROAD7: 'assets/cards/BROAD7.webp?v=farm3',
  BUTTERFLY7: 'assets/cards/BUTTERFLY7.webp?v=farm3',
  CACTUS7: 'assets/cards/CACTUS7.webp?v=farm3',
  CARROT7: 'assets/cards/CARROT7.webp?v=farm3',
  CINNAMON7: 'assets/cards/CINNAMON7.webp?v=farm3',
  CONE7: 'assets/cards/CONE7.webp?v=farm3',
  CORN7: 'assets/cards/CORN7.webp?v=farm3',
  CORN_EAR7: 'assets/cards/CORN_EAR7.webp?v=farm3',
  DANDELION7: 'assets/cards/DANDELION7.webp?v=farm3',
  FERN7: 'assets/cards/FERN7.webp?v=farm3',
  FISH7: 'assets/cards/FISH7.webp?v=farm3',
  LILY7: 'assets/cards/LILY7.webp?v=farm3',
  MOLD7: 'assets/cards/MOLD7.webp?v=farm3',
  MOSS7: 'assets/cards/MOSS7.webp?v=farm3',
  PINE7: 'assets/cards/PINE7.webp?v=farm3',
  POTATO7: 'assets/cards/POTATO7.webp?v=farm3',
  RABBIT7: 'assets/cards/RABBIT7.webp?v=farm3',
  REISHI7: 'assets/cards/REISHI7.webp?v=farm3',
  SHEEP7: 'assets/cards/SHEEP7.webp?v=farm3',
  SHIITAKE7: 'assets/cards/SHIITAKE7.webp?v=farm3',
  SWEET7: 'assets/cards/SWEET7.webp?v=farm3',
  TREE_FERN7: 'assets/cards/TREE_FERN7.webp?v=farm3',
  TUNG7: 'assets/cards/TUNG7.webp?v=farm3',
  WORM7: 'assets/cards/WORM7.webp?v=farm3'
};
const STAGE3_ART = CARD_ART;

const STAGE3_POOL = {
  vegetative: [['CARROT7', '胡蘿蔔的根', '被子'], ['POTATO7', '馬鈴薯塊莖', '被子'], ['SWEET7', '地瓜的塊根', '被子']],
  reproductive: [['APPLE7', '蘋果果實', '被子'], ['TUNG7', '雙子葉 油桐', '被子'], ['LILY7', '單子葉 百合', '被子']],
  gymnosperm: [['CONE7', '毬果', '裸子']],
  plant: [['MOSS7', '土馬騌', '蘚苔'], ['FERN7', '蕨葉', '蕨類'], ['PINE7', '松針', '裸子'], ['BROAD7', '闊葉', '被子']],
  animal: [['RABBIT7', '兔子', '哺乳'], ['SHEEP7', '綿羊', '哺乳'], ['BUTTERFLY7', '蝴蝶', '節肢'], ['WORM7', '蚯蚓', '環節']],
  fungi: [['SHIITAKE7', '香菇', '蕈類'], ['REISHI7', '靈芝', '木質蕈']]
};

const DEFAULTS = {
  minutes: [0, 6, 4, 4],
  questionCounts: [0, 6, 5, 5],
  rescueLimits: [0, 2, 2, 2],
  challengeSeconds: 10,
  challengeCount: 3,
  bankUrl: '',
  unit: '全部',
  timeMode: 'total',
  totalMinutes: 10,
  noTime: false
};

const urlParams = new URLSearchParams(location.search);
const studentMode = urlParams.get('student') === '1';

let settings = JSON.parse(JSON.stringify(DEFAULTS));
let questionBank = EXAMPLE_BANK.map(x => ({ ...x }));
let activeQuestionUnit = 'demo';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let seed = 1;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

let stage = 0;
let board = [];
let tray = [];
let stageTasks = [];
let groupPlan = [];
let taskIndex = 0;
let taskGroupsDone = 0;
let matched = 0;
let history = [];
let usedUndo = 0;
let rescueAsked = 0;
let cleared = new Set();
let teacherMode = false;
let muted = false;
let wrongBusy = false;
let questionQueue = [];
let askedIds = new Set();
let questionsAnswered = 0;
let quizOpen = false;
let quizLock = false;
let activeQuestion = null;
let questionMilestones = [];
let stageEndAt = 0;
let challengeEndAt = 0;
let challengeTasks = new Set();
let challengeFailed = new Set();
let clockPauseAt = 0;
let ended = false;
let sessionEndAt = 0;
let sessionStarted = false;

function say(t) {
  const speech = $('speech');
  if (speech) speech.textContent = t;
}

function alertToast(t) {
  const toast = $('toast');
  if (!toast) return;
  toast.textContent = t;
  toast.classList.remove('hide');
  clearTimeout(window.toastT);
  window.toastT = setTimeout(() => toast.classList.add('hide'), 2400);
}

function setBg(n) {
  const game = $('game');
  if (game && BG[n]) game.style.backgroundImage = `url("${BG[n]}")`;
}

function tone(hz = 540, d = .1) {
  if (muted) return;
  try {
    const c = new (window.AudioContext || window.webkitAudioContext)();
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.value = hz;
    g.gain.value = .04;
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + d);
    o.onended = () => c.close();
  } catch (_) {}
}

function safeSave() {
  try {
    localStorage.setItem('sheep-v6-settings', JSON.stringify(settings));
    localStorage.setItem('sheep-awards', JSON.stringify([...cleared]));
  } catch (_) {}
}

// 讀取本地儲存與過關進度
try {
  let s = JSON.parse(localStorage.getItem('sheep-v6-settings') || 'null');
  if (s) {
    for (const k of Object.keys(DEFAULTS)) {
      if (s[k] !== undefined) settings[k] = s[k];
    }
  }
  cleared = new Set(JSON.parse(localStorage.getItem('sheep-awards') || '[]'));
} catch (_) {}

// 讀取 URL 覆寫參數
if (urlParams.has('mode')) settings.timeMode = urlParams.get('mode') === 'stage' ? 'stage' : 'total';
if (urlParams.has('total')) settings.totalMinutes = clamp(Number(urlParams.get('total')) || 10, 1, 120);
if (urlParams.has('notime') || urlParams.get('timer') === 'off') settings.noTime = urlParams.get('notime') === '1' || urlParams.get('timer') === 'off';
if (urlParams.has('qcount')) {
  const qc = clamp(Number(urlParams.get('qcount')) || 16, 3, 50);
  const q1 = Math.max(1, Math.round(qc * 0.375));
  const q2 = Math.max(1, Math.round(qc * 0.3125));
  const q3 = Math.max(1, qc - q1 - q2);
  settings.questionCounts = [0, q1, q2, q3];
}
if (urlParams.has('times')) {
  const x = urlParams.get('times').split(',').map(Number);
  if (x.length === 3 && x.every(v => Number.isFinite(v) && v >= 1 && v <= 60)) {
    settings.minutes = [0, ...x];
  }
}

const isTeacherPreviewUrl = urlParams.get('preview') === 'teacher' && !studentMode;
if (studentMode) {
  document.body.classList.add('is-student-mode');
  teacherMode = false;
}

// ==================== farm3 動態特效引擎 & 單一主角「3D 伴讀小雞」 ====================
let farmFX = null;
let farmSFX = null;
let comboCount = 0;
let lastPickEl = null;
let preLoginFrozen = !isTeacherPreviewUrl;
let barnTransitioning = false;

const CHICK_MNEMONICS = [
  '啾啾！馬鈴薯有芽眼是塊莖，地瓜才是塊根喔！',
  '松樹毬果裸露沒子房壁，所以不是果實啾！',
  '香菇、靈芝、黑黴菌都有幾丁質細胞壁，屬真菌界！',
  '花、果實、種子是生殖器官；根、莖、葉是營養器官啾！',
  '單子葉平行脈鬚根系，雙子葉網狀脈軸根系喔！',
  '蘚苔植物沒有維管束，蕨類有維管束靠孢子繁殖啾！',
  '蚯蚓身體有體節和剛毛，是環節動物門的代表！',
  '洋蔥肥厚的層狀部位是鱗葉，屬於葉子不是莖啾！',
  '真菌靠分泌酵素分解有機物吸收，是生態系分解者！',
  '野狼吃兔子吃草：最高級消費者體內毒素放大最多啾！'
];

function triggerChickCelebrate(text, mood = 'happy', hold = 3200) {
  if (typeof window.sheepChickMood === 'function') window.sheepChickMood(mood, hold);
  if (text) say(text);
  const body = $('chickBody');
  if (farmFX && body && (mood === 'happy' || mood === 'jump')) {
    const pt = farmFX.getNormFromElement(body);
    farmFX.triggerChickHearts(pt.x, pt.y);
  }
}

function initFarmFX() {
  const canvas = $('fxCanvas');
  if (canvas && typeof window.FarmEscapeFX === 'function' && !farmFX) {
    farmFX = new window.FarmEscapeFX(canvas);
  }
  if (typeof window.FarmEscapeAudio === 'function' && !farmSFX) {
    farmSFX = new window.FarmEscapeAudio();
  }
  // 教師預覽免登入立即啟動；學生端必須等 biogame:start 後才啟動迴圈
  if (!preLoginFrozen && farmFX) {
    farmFX.startLoop();
  }
}

function showComboBanner(n) {
  const el = $('comboBanner');
  if (!el || n < 2) return;
  el.textContent = `🌟 COMBO ×${n} 連勝！金風車加速轉動！`;
  el.classList.remove('hide');
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
  clearTimeout(window.__comboHideT);
  window.__comboHideT = setTimeout(() => el.classList.add('hide'), 1500);
}

function pulseBarnCompass() {
  const hub = $('barnCompassHub');
  if (!hub) return;
  hub.classList.remove('hub-pulse');
  void hub.offsetWidth;
  hub.classList.add('hub-pulse');
  setTimeout(() => hub.classList.remove('hub-pulse'), 450);
}


function runBarnDoorTransition(targetStage, onMidpoint) {
  const doors = $('barnDoors');
  if (!doors || barnTransitioning) {
    if (typeof onMidpoint === 'function') onMidpoint();
    return;
  }
  barnTransitioning = true;
  const numEl = $('bdStageNum');
  const stEl = $('bdGateStatus');
  if (numEl) numEl.textContent = `STAGE 0${targetStage}`;
  if (stEl) stEl.textContent = 'LOCKED';

  doors.classList.remove('unlocked');
  doors.classList.add('active');
  requestAnimationFrame(() => {
    doors.classList.add('closed');
  });

  setTimeout(() => {
    if (typeof onMidpoint === 'function') onMidpoint();
    if (stEl) stEl.textContent = 'OPEN!';
    doors.classList.add('unlocked');
    farmSFX?.playBarnDoorsOpen();
  }, 620);

  setTimeout(() => {
    doors.classList.remove('closed');
  }, 880);

  setTimeout(() => {
    doors.classList.remove('active', 'unlocked');
    barnTransitioning = false;
    farmFX?.syncHubAnchor();
  }, 1580);
}

function triggerChickPeck() {
  const chick = $('chick');
  if (!chick) return;
  chick.classList.remove('is-pecking');
  void chick.offsetWidth;
  chick.classList.add('is-pecking');
  farmSFX?.playChickPeck();
  setTimeout(() => chick.classList.remove('is-pecking'), 360);
}

function sendChickToEatTile(tileEl) {
  const chick = $('chick');
  const sprite = $('chickSprite');
  if (!chick || !tileEl) return;

  const r = tileEl.getBoundingClientRect();
  const bodyW = chick.offsetWidth || 180;
  const bodyH = chick.offsetHeight || 100;
  const onLeftHalf = (r.left + r.width * 0.5) < (window.innerWidth * 0.45);
  chick.classList.toggle('flip-bubble', onLeftHalf);

  // 將小雞本體停在圖卡旁最佳啄食位置，且不超出視窗邊界
  const targetLeft = onLeftHalf
    ? Math.min(window.innerWidth - bodyW - 10, r.right - 22)
    : Math.max(10, r.right - bodyW + 18);
  const targetTop = Math.max(56, Math.min(window.innerHeight - bodyH - 12, r.bottom - bodyH + 14));

  chick.style.position = 'fixed';
  chick.style.bottom = 'auto';
  chick.style.right = 'auto';
  chick.classList.add('is-hopping');
  chick.style.left = `${Math.round(targetLeft)}px`;
  chick.style.top = `${Math.round(targetTop)}px`;

  if (typeof window.sheepChickMood === 'function') window.sheepChickMood('jump', 550);
  setTimeout(() => {
    chick.classList.remove('is-hopping');
    triggerChickPeck();
    if (farmFX && sprite) {
      const pt = farmFX.getNormFromElement(sprite);
      farmFX.spawnSparks(pt.x * 1600, pt.y * 900, '#fde047', 6);
    }
  }, 190);
}

function parkChickHome() {
  const chick = $('chick');
  if (!chick) return;
  chick.classList.remove('is-hopping', 'is-pecking', 'flip-bubble', 'is-dragging');
  chick.style.left = '';
  chick.style.top = '';
  chick.style.right = '';
  chick.style.bottom = '';
}

function initBoardRadar() {
  // 舊版旋轉綠虛線雷達圈已移除；改為清爽提示＋小雞親自飛撲／拖曳啄食圖卡
  const pill = $('farmRadarPill');
  if (pill) {
    pill.classList.remove('hot', 'warm');
    pill.textContent = '🐥 點圖卡或拖小雞去吃牌！';
  }
}

function triggerStageShake() {
  const g = $('game');
  if (!g) return;
  g.classList.remove('stage-shake');
  void g.offsetWidth;
  g.classList.add('stage-shake');
  setTimeout(() => g.classList.remove('stage-shake'), 400);
}

function syncTeacherBannerPadding() {
  const banner = document.getElementById('bgsTeacherPreviewBanner');
  if (banner) {
    document.body.classList.add('has-preview-banner');
    banner.querySelector('button')?.addEventListener('click', () => {
      document.body.classList.remove('has-preview-banner');
    }, { once: true });
  }
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, Math.round(v)));
}

function modal(html) {
  pauseClock();
  const overlay = $('overlay');
  if (!overlay) return;
  overlay.innerHTML = `<div class="modal">${html}</div>`;
  overlay.classList.remove('hide');
}

function closeModal() {
  const overlay = $('overlay');
  if (overlay && !overlay.classList.contains('hide')) {
    overlay.classList.add('hide');
    overlay.innerHTML = '';
    resumeClock();
  }
}

function pauseClock() {
  if (stage && !ended && !clockPauseAt) clockPauseAt = Date.now();
}

function resumeClock() {
  if (clockPauseAt) {
    let elapsed = Date.now() - clockPauseAt;
    stageEndAt += elapsed;
    if (settings.timeMode === 'total' && sessionEndAt) sessionEndAt += elapsed;
    if (challengeEndAt) challengeEndAt += elapsed;
    clockPauseAt = 0;
  }
}

function remainingMs() {
  if (settings.noTime) return 999999;
  if (!stage) return 0;
  return Math.max(0, (settings.timeMode === 'total' ? sessionEndAt : stageEndAt) - (clockPauseAt || Date.now()));
}

function mmss(ms) {
  if (settings.noTime) return '∞ 無限時';
  let s = Math.ceil(ms / 1000);
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

// 頂部導覽列更新（整合穀倉風車進度羅盤與三關進度晶片）
function head() {
  const header = $('header');
  if (!header) return;

  const doneCount = stage ? Math.min(stageTasks.length, taskIndex) : 0;
  const totalCount = stage ? Math.max(1, stageTasks.length) : 6;
  const gemSlots = Array.from({ length: Math.min(totalCount, 10) }, (_, i) =>
    `<span class="compassGem ${i < doneCount ? 'filled' : ''}"></span>`
  ).join('');

  header.innerHTML = `
    <div class="pill hTitle">
      <img src="assets/barn-windmill-crest.svg?v=farm2" alt="" class="hudCrestImg" width="30" height="30">
      <span>羊羊農場：生物大逃脫</span>
    </div>
    ${stage ? `
      <div class="barnCompassHub" id="barnCompassHub" title="穀倉風車進度羅盤：每完成一組分類飛入金蘋果！">
        <div class="compassWheelWrap">
          <span class="compassWheelRing"></span>
          <img src="assets/barn-windmill-crest.svg?v=farm2" alt="" width="24" height="24">
        </div>
        <div class="compassGems" id="compassGems">${gemSlots}</div>
        <span class="compassCountText" id="compassCountText">${doneCount}/${totalCount}</span>
      </div>
    ` : ''}
    <div class="headerActions">
      <div class="stageChipGroup" aria-label="三關進度">
        ${[1, 2, 3].map(n => `<span class="stageChip ${cleared.has(n) ? 'cleared' : (stage === n ? 'active' : '')}">${n}</span>`).join('')}
      </div>
      <span class="pill clockBig" id="mainClock">${stage ? mmss(remainingMs()) : (settings.noTime ? '∞' : (settings.timeMode === 'total' ? String(settings.totalMinutes).padStart(2,'0')+':00' : '06:00'))}</span>
      <button type="button" class="btn small dark" onclick="showHome()">🏡 首頁</button>
      ${studentMode ? '' : '<button type="button" class="btn small alt teacherOnly" onclick="toggleTeacher()">👩‍🏫 教師預覽</button>'}
      <button type="button" class="btn small" onclick="muted=!muted;farmSFX?.setMuted(muted);head()">${muted ? '🔇 靜音' : '🔊 音效開'}</button>
    </div>
  `;
  farmFX?.syncHubAnchor();
}

function toggleTeacher() {
  if (studentMode) return;
  teacherMode = !teacherMode;
  const panel = $('teacherPanel');
  if (panel) panel.classList.toggle('hide', !teacherMode);
}

// 教師面板收合與展開
function collapseTeacherHome() {
  const home = $('home');
  const btn = $('expandHomeBtn');
  if (home) home.classList.add('is-collapsed');
  if (btn && !studentMode) btn.classList.remove('hidden');
}

function expandTeacherHome() {
  const home = $('home');
  const btn = $('expandHomeBtn');
  if (home) home.classList.remove('is-collapsed');
  if (btn) btn.classList.add('hidden');
}

// 首頁視圖（教師端含派卷與題庫設定、學生端為純淨冒險入口）
function showHome() {
  closeModal();
  sessionStarted = false;
  sessionEndAt = 0;
  stage = 0;
  ended = false;
  quizOpen = false;
  clockPauseAt = 0;
  setBg(0);
  parkChickHome();
  farmFX?.setStage(0);
  farmFX?.setWolfUrgent(false);
  comboCount = 0;

  const main = $('main');
  const home = $('home');
  if (main) main.classList.add('hide');
  if (home) {
    home.classList.remove('hide');
    home.classList.remove('is-collapsed');
  }

  const expandBtn = $('expandHomeBtn');
  if (expandBtn) expandBtn.classList.add('hidden');

  let awardText = [1, 2, 3].map(n => cleared.has(n) ? `🏅 第 ${n} 關已通過` : `○ 第 ${n} 關待挑戰`).join('　');

  if (studentMode) {
    // 學生端純淨版
    home.innerHTML = `
      <div class="homeHeader">
        <h1>🐑 羊羊農場：生物大逃脫</h1>
      </div>
      <p class="heroIntro">
        農場的羊羊被調皮的小動物與植物器官搞得團團轉！<br>
        請運用國中生物學科知識，依照小雞指派的任務，在暫存槽中找出 3 張相同且符合條件的圖卡進行消除。<br>
        小心第三關有野狼追擊限時挑戰！
      </p>
      <div class="homeBtns">
        <button type="button" class="btn" id="startBtn" onclick="startLevel(1)">▶ 開始冒險</button>
        <button type="button" class="btn alt" id="storyBtn" onclick="showRules()">📖 玩法說明</button>
      </div>
      <p class="homeAwards">${awardText}</p>
    `;
  } else {
    // 教師端完整版：含題庫單元選擇、時間模式設定、學生版 QR Code 生成器
    home.innerHTML = `
      <div class="homeHeader">
        <h1>🐑 羊羊農場：生物大逃脫</h1>
        <button type="button" id="collapseHomeBtn" class="btn small dark" onclick="collapseTeacherHome()">◀ 收合面板</button>
      </div>
      <p class="heroIntro">
        生物分類挑戰 × 隨機題庫 × 野狼限時逃脫<br>
        三消暫存槽機制（7 格）結合成對生物概念審查，兼具趣味性與形成性診斷。
      </p>

      <!-- 🔐 教師派卷與題庫設定面板 -->
      <details id="settings" class="teacherOnly" open>
        <summary>⚙️ 教師派卷與題庫設定（點擊展開 / 單元選擇・時間・派發 QR Code）</summary>
        <div class="settingsBox">
          <div class="settingGroup">
            <label for="unitSelect" class="settingLabel">📚 1. 選擇測驗題庫單元（連線全平台 94 單元 5,269+ 題）：</label>
            <select id="unitSelect" class="unitSelect" onchange="onSelectUnitChange(this.value)">
              <option value="demo">✨ 羊羊農場原生生物題庫 (24 題 108 課綱核心試題)</option>
            </select>
            <div id="unitLoadedBadge" class="unitBadge">✅ 當前題庫：羊羊農場原生生物題庫 (24 題)</div>
            <small id="loadInfo" style="display:block;margin-top:4px;color:#78532e">正在連線題庫清單……</small>
          </div>

          <div class="settingGroup">
            <div class="settingLabel">⏱️ 2. 設定倒數時間與計時模式：</div>
            <div class="settingsGrid">
              <label>計時模式
                <select id="timeModeSelect" onchange="onTimeModeChange(this.value)">
                  <option value="total" ${settings.timeMode === 'total' ? 'selected' : ''}>全場統一計時</option>
                  <option value="stage" ${settings.timeMode === 'stage' ? 'selected' : ''}>各關獨立計時</option>
                </select>
              </label>
              <label id="totalMinutesLabel">全場時間
                <input id="totalMinutesInput" type="number" min="1" max="120" value="${settings.totalMinutes}"> 分鐘
              </label>
              <label style="grid-column: 1 / -1; flex-direction: row; align-items: center; gap: 8px;">
                <input type="checkbox" id="noTimeCheck" ${settings.noTime ? 'checked' : ''} onchange="onNoTimeChange(this.checked)">
                無時間壓力模式（不倒數，適合自主探索）
              </label>
            </div>
            <div id="stageTimesRow" class="${settings.timeMode === 'stage' ? '' : 'hidden'} settingsGrid" style="margin-top:8px">
              <label>第 1 關 <input id="timeStage1" type="number" min="1" max="60" value="${settings.minutes[1]}"> 分鐘</label>
              <label>第 2 關 <input id="timeStage2" type="number" min="1" max="60" value="${settings.minutes[2]}"> 分鐘</label>
              <label>第 3 關 <input id="timeStage3" type="number" min="1" max="60" value="${settings.minutes[3]}"> 分鐘</label>
            </div>
          </div>

          <div class="settingGroup" style="border-color:#ca8a04">
            <div class="settingLabel" style="color:#854d0e">📱 3. 課堂學生派發專區（自動生成免登入學生端）：</div>
            <button type="button" id="genQRBtn" class="btn gold small" onclick="renderStudentQRCode()">📱 產生學生端 QR Code 與派發網址</button>
            <div id="studentQRArea" class="hidden">
              <div id="studentQRCode"></div>
              <div class="urlInputRow">
                <input id="studentUrlInput" readonly>
                <button type="button" id="copyUrlBtn" class="btn small dark" onclick="copyStudentUrl()">複製網址</button>
              </div>
              <div id="copyUrlFeedback"></div>
              <div class="qrLaunchActions">
                <button type="button" class="btn small" onclick="launchStudentView()">
                  🚀 在新分頁試開學生版 ↗
                </button>
                <a id="testStudentLaunchLink" href="#" target="_blank" rel="noopener noreferrer" style="font-size:12px;color:#854d0e;text-decoration:underline;padding:4px">
                  （備用直接點擊連結 ↗）
                </a>
              </div>
            </div>
          </div>
        </div>
      </details>

      <div class="homeBtns">
        <button type="button" class="btn" id="startBtn" onclick="startLevel(1)">▶ 開始冒險</button>
        <button type="button" class="btn alt" id="storyBtn" onclick="showRules()">📖 玩法說明</button>
      </div>
      <p class="homeAwards">${awardText}</p>
    `;

    loadManifestAndPopulateSelect();
  }

  say('歡迎來到羊羊農場！點擊開始冒險，跟我一起拯救小羊吧！');
  head();
}

function onTimeModeChange(val) {
  settings.timeMode = val;
  const stageRow = $('stageTimesRow');
  const totalLbl = $('totalMinutesLabel');
  if (stageRow) stageRow.classList.toggle('hidden', val !== 'stage');
  if (totalLbl) totalLbl.style.display = val === 'total' ? 'flex' : 'none';
  safeSave();
}

function onNoTimeChange(checked) {
  settings.noTime = checked;
  safeSave();
  head();
}

// 產生學生端專屬網址
function generateStudentUrl() {
  const base = window.location.origin + window.location.pathname;
  const p = new URLSearchParams();
  p.set('student', '1');
  p.set('v', '1.0');

  if (activeQuestionUnit && activeQuestionUnit !== 'demo') {
    p.set('unit', activeQuestionUnit);
  }

  const tm = $('timeModeSelect')?.value || settings.timeMode;
  p.set('mode', tm);

  if ($('noTimeCheck')?.checked) {
    p.set('notime', '1');
  } else if (tm === 'total') {
    const mins = Number($('totalMinutesInput')?.value) || settings.totalMinutes;
    p.set('total', String(mins));
  } else {
    const t1 = Number($('timeStage1')?.value) || settings.minutes[1];
    const t2 = Number($('timeStage2')?.value) || settings.minutes[2];
    const t3 = Number($('timeStage3')?.value) || settings.minutes[3];
    p.set('times', `${t1},${t2},${t3}`);
  }

  return `${base}?${p.toString()}`;
}

function renderStudentQRCode() {
  const url = generateStudentUrl();
  const input = $('studentUrlInput');
  const qrDiv = $('studentQRCode');
  const link = $('testStudentLaunchLink');
  const qrArea = $('studentQRArea');

  if (input) input.value = url;
  if (link) link.href = url;
  if (qrDiv) {
    qrDiv.replaceChildren();
    if (window.QRCode) {
      new window.QRCode(qrDiv, {
        text: url,
        width: 170,
        height: 170,
        colorDark: '#4a2f13',
        colorLight: '#ffffff',
        correctLevel: window.QRCode.CorrectLevel.M
      });
    }
  }
  if (qrArea) qrArea.classList.remove('hidden');
}

function launchStudentView() {
  const url = generateStudentUrl();
  const win = window.open(url, '_blank', 'noopener,noreferrer');
  if (!win || win.closed || typeof win.closed === 'undefined') {
    if (confirm('瀏覽器攔截了自動開啟新分頁！是否直接在當前視窗載入學生版？')) {
      window.location.href = url;
    }
  }
}

async function copyStudentUrl() {
  const input = $('studentUrlInput');
  const feedback = $('copyUrlFeedback');
  if (!input) return;
  try {
    await navigator.clipboard.writeText(input.value);
    if (feedback) {
      feedback.textContent = '✅ 已成功複製學生端連結！可直接傳送給全班。';
      setTimeout(() => feedback.textContent = '', 3500);
    }
  } catch (_) {
    alertToast('請手動選取並複製網址：' + input.value);
  }
}

// 📚 連線全平台 manifest.json 題庫
async function loadManifestAndPopulateSelect() {
  const select = $('unitSelect');
  if (!select) return;

  try {
    const candidates = ['../questions/manifest.json', 'questions/manifest.json'];
    let res = null;
    for (const u of candidates) {
      try {
        const r = await fetch(u);
        if (r.ok) { res = r; break; }
      } catch (_) {}
    }
    if (!res) throw new Error('無法連線題庫清單');

    const manifest = await res.json();
    select.innerHTML = '<option value="demo">✨ 羊羊農場原生生物題庫 (24 題 108 課綱核心試題)</option>';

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

    const targetUnit = urlParams.get('unit');
    if (targetUnit) {
      select.value = targetUnit;
      await onSelectUnitChange(targetUnit);
    } else {
      const loadInfo = $('loadInfo');
      if (loadInfo) loadInfo.textContent = '✅ 已成功連線全平台題庫；當前採用「羊羊農場原生生物題庫 (24 題)」。';
    }
  } catch (err) {
    const loadInfo = $('loadInfo');
    if (loadInfo) loadInfo.textContent = '展示模式：使用內建 24 題 108 課綱核心生物試題。';
  }
}

async function onSelectUnitChange(unitPath) {
  activeQuestionUnit = unitPath;
  const badge = $('unitLoadedBadge');
  const info = $('loadInfo');

  if (unitPath === 'demo' || !unitPath) {
    questionBank = EXAMPLE_BANK.map(x => ({ ...x }));
    if (badge) badge.textContent = '✅ 當前題庫：羊羊農場原生生物題庫 (24 題)';
    if (info) info.textContent = '使用內建 24 題 108 課綱核心生物試題。';
    return;
  }

  try {
    if (info) info.textContent = '正在載入題庫單元：' + unitPath + '……';
    const urls = ['../questions/' + unitPath, 'questions/' + unitPath];
    let res = null;
    for (const u of urls) {
      try {
        const r = await fetch(u);
        if (r.ok) { res = r; break; }
      } catch (_) {}
    }
    if (!res) throw new Error('找不到題庫檔案');

    const data = await res.json();
    const rawList = data.questions || (Array.isArray(data) ? data : []);
    if (!rawList.length) throw new Error('該單元無可用試題');

    questionBank = rawList.map((q, i) => {
      let ans = q.answer;
      if (typeof ans === 'string') {
        const letters = ['A', 'B', 'C', 'D'];
        const idx = letters.indexOf(ans.trim().toUpperCase());
        if (idx >= 0) ans = idx;
        else ans = q.options.findIndex(o => o && o.trim() === q.answer.trim());
      }
      if (ans === -1 || ans === undefined || ans === null) ans = 0;
      return {
        id: String(q.id || 'QB-' + (i + 1)),
        unit: String(q.unit || '自然領域'),
        difficulty: Number(q.difficulty) || 2,
        question: String(q.question || ''),
        options: Array.isArray(q.options) ? q.options.map(String) : ['A', 'B', 'C', 'D'],
        answer: ans,
        explanation: String(q.explanation || '依據國中生物學科原理可知正確解答。')
      };
    });

    const select = $('unitSelect');
    const selectedText = select?.options[select.selectedIndex]?.text || unitPath;
    if (badge) badge.textContent = '✅ 已套用題庫：' + selectedText;
    if (info) info.textContent = `成功載入單元「${selectedText}」，共 ${questionBank.length} 題已連線！`;
    alertToast('題庫已切換為：' + selectedText);
  } catch (err) {
    if (badge) badge.textContent = '⚠️ 載入失敗，維持內建題庫';
    if (info) info.textContent = '連線失敗，自動回退為羊羊農場原生 24 題。';
    questionBank = EXAMPLE_BANK.map(x => ({ ...x }));
  }
}

function showRules() {
  modal(`
    <h2>📖 羊羊分類消除玩法</h2>
    <p>🐥 <strong>1. 看清小雞任務：</strong>依上方任務標題，在 6×4 盤面找出三張符合條件的相同圖卡。</p>
    <p>🧺 <strong>2. 暫存槽機制（7 格）：</strong>點選的圖卡會進入下方暫存槽；集滿 3 張相同且符合任務即成功消除！若選到不符合條件的圖卡會自動退回原位，不扣罰。</p>
    <p>📖 <strong>3. 共同題庫闖關：</strong>消除過程中會穿插生物選擇題挑戰，答對才能繼續解救小羊。答題期間時間完全暫停！</p>
    <p>🐺 <strong>4. 第三關野狼追擊：</strong>第三關部分任務會啟動限時選牌，時間到野狼會追上來，但不會清除已選牌卡，隨時可再次挑戰！</p>
    <button type="button" class="btn" onclick="closeModal()">我懂了，開始挑戰！</button>
  `);
}

function currentTask() {
  return stageTasks[taskIndex] || null;
}

function visibleTriples() {
  const groups = new Map();
  board.forEach(p => {
    if (!p.length) return;
    let c = p[p.length - 1];
    if (!groups.has(c.groupIndex)) groups.set(c.groupIndex, { card: c, count: 0 });
    groups.get(c.groupIndex).count++;
  });
  return [...groups.values()].filter(x => x.count === 3).map(x => x.card);
}

function chooseNextCategory() {
  const candidates = visibleTriples().filter(c => !c.decoy);
  if (!candidates.length) return;
  let last = taskIndex > 0 ? stageTasks[taskIndex - 1]?.key : null;
  let different = candidates.filter(c => c.key !== last);
  let pool = different.length ? different : candidates;
  stageTasks[taskIndex] = { key: pool[Math.floor(random() * pool.length)].key, groups: 1 };
}

function makeTaskBoard(n) {
  const keys = TASK_KEYS[n];
  const groups = n === 1 ? 6 : n === 2 ? 8 : 10;
  const lanes = 8;
  taskIndex = 0;
  taskGroupsDone = 0;
  groupPlan = [];

  const categories = n === 3
    ? shuffle(['plant', 'plant', 'vegetative', 'vegetative', 'reproductive', 'reproductive', 'reproductive', 'gymnosperm', 'animal', 'fungi'])
    : shuffle(Array.from({ length: groups }, (_, i) => keys[i % keys.length]));

  const iconUsed = {};
  const stage3Deck = n === 3
    ? Object.fromEntries(Object.entries(STAGE3_POOL).map(([key, cards]) => [key, shuffle(cards.slice())]))
    : {};

  if (n === 3) stage3Deck.reproductive = shuffle(STAGE3_POOL.reproductive.slice());

  for (let i = 0; i < groups; i++) {
    const key = categories[i];
    const cards = n === 3 ? stage3Deck[key] : BIO[key].cards;
    const card = cards[(iconUsed[key] || 0) % cards.length];
    iconUsed[key] = (iconUsed[key] || 0) + 1;
    groupPlan.push({ key, emoji: card[0], name: card[1], categoryLabel: card[2] || '', groupIndex: i });
  }

  board = Array.from({ length: lanes * 3 }, () => []);
  const laneOrder = shuffle(Array.from({ length: lanes }, (_, i) => i));

  // 第一關加入兩組干擾項（真菌香菇與蒲公英整株個體）
  const decoys = n === 1 ? [
    { key: 'fungi', emoji: 'SHIITAKE7', name: '香菇（真菌無器官）', categoryLabel: '蕈類', groupIndex: -1, decoy: true },
    { key: 'plant', emoji: 'DANDELION7', name: '蒲公英（整株個體）', categoryLabel: '完整植株', groupIndex: -2, decoy: true }
  ] : [];

  const arranged = shuffle([...groupPlan, ...decoys]);
  arranged.forEach((card, i) => {
    const lane = laneOrder[i % lanes];
    for (let j = 0; j < 3; j++) board[lane * 3 + j].push(card);
  });

  stageTasks = Array.from({ length: groups }, () => ({ key: null, groups: 1 }));
  chooseNextCategory();

  challengeTasks = new Set();
  challengeFailed = new Set();
  if (n === 3) {
    const eligible = shuffle(Array.from({ length: groups }, (_, i) => i));
    for (let i = 0; i < Math.min(settings.challengeCount, groups); i++) challengeTasks.add(eligible[i]);
  }
}

function taskBanner() {
  let t = currentTask();
  if (!t) return '<div class="bioTask"><strong>🎉 分類任務全部完成！</strong></div>';
  let timed = stage === 3 && challengeTasks.has(taskIndex);
  return `
    <div class="bioTask">
      <div class="bioTaskTag">🐥 分類任務 ${taskIndex + 1}／${stageTasks.length} ${timed ? '｜🐺 野狼追擊！' : ''}</div>
      <strong>找出三張相同的「<em>${BIO[t.key].label}</em>」圖卡！</strong>
      <small>本任務 ${taskGroupsDone}／${t.groups} 組${timed ? '｜⏱ 限時選牌 <b id="challengeClock">' + settings.challengeSeconds + '</b> 秒' : ''}</small>
    </div>
  `;
}

function pickQuizPool(n) {
  const want = settings.questionCounts[n];
  if (want <= 0) return [];
  const unit = settings.unit;
  let available = questionBank.filter(q => (unit === '全部' || q.unit === unit) && !askedIds.has(q.id));

  if (!available.length) {
    available = EXAMPLE_BANK.filter(q => !askedIds.has(q.id));
  }

  let exact = shuffle(available.filter(q => q.difficulty === n));
  let fallback = shuffle(available.filter(q => q.difficulty !== n).sort((a, b) => Math.abs(a.difficulty - n) - Math.abs(b.difficulty - n)));
  let pool = [...exact, ...fallback];
  return pool.slice(0, want);
}

function makeMilestones(n) {
  const q = questionQueue.length, g = LEVELS[n].groups;
  return Array.from({ length: q }, (_, i) => Math.max(1, Math.min(g, Math.floor((i * g) / Math.max(1, q)) + 1)));
}

window.startGame = function() {
  closeModal();
  if (typeof farmFX !== 'undefined' && farmFX) {
    preLoginFrozen = false;
    farmFX.startLoop();
  }
  farmSFX?.unlock();
  startLevel(1);
};

async function startLevel(n) {
  closeModal();
  stage = n;
  ended = false;
  wrongBusy = false;
  tray = [];
  history = [];
  usedUndo = 0;
  rescueAsked = 0;
  matched = 0;
  questionsAnswered = 0;
  quizOpen = false;
  quizLock = false;
  activeQuestion = null;
  seed = (Date.now() ^ n * 591482) >>> 0;

  makeTaskBoard(n);
  questionQueue = pickQuizPool(n);
  questionMilestones = makeMilestones(n);

  stageEndAt = Date.now() + settings.minutes[n] * 60000;
  if (settings.timeMode === 'total' && !sessionStarted) {
    sessionEndAt = Date.now() + settings.totalMinutes * 60000;
    sessionStarted = true;
  }
  clockPauseAt = 0;
  challengeEndAt = 0;
  askedIds = new Set(askedIds);

  setBg(n);
  parkChickHome();
  farmFX?.setStage(n);
  $('home').classList.add('hide');
  $('main').classList.remove('hide');

  // 若為教師端巡堂，進入關卡時自動收合左側面板
  if (!studentMode) {
    collapseTeacherHome();
  }

  say(['', '先找出植物的營養器官或生殖器官！', '認出動物界、植物界和真菌界！', '野狼來了！快看清分類任務！'][n]);
  head();
  render();

  modal(`
    <h2>第 ${n} 關｜${LEVELS[n].title}</h2>
    <p>${LEVELS[n].intro}</p>
    <p>⏱ ${settings.noTime ? '無時間壓力模式' : (settings.timeMode === 'total' ? '全場 ' + settings.totalMinutes + ' 分鐘（剩餘 ' + mmss(remainingMs()) + '）' : '本關 ' + settings.minutes[n] + ' 分鐘')}｜📖 ${questionQueue.length} 道生物挑戰題｜🧩 ${stageTasks.length} 個分類任務</p>
    <p>${n === 3 ? '🐺 其中 ' + challengeTasks.size + ' 個分類任務需要在 ' + settings.challengeSeconds + ' 秒內選牌。' : '選出三張相同且符合條件的圖卡進行消除。'}</p>
    <button type="button" class="btn" onclick="closeModal();startChallengeIfNeeded();maybeAskQuiz()">🐑 開始挑戰</button>
  `);
}

function startChallengeIfNeeded() {
  challengeEndAt = stage === 3 && challengeTasks.has(taskIndex) ? Date.now() + settings.challengeSeconds * 1000 : 0;
}

function render() {
  if (!stage) return;
  let remaining = board.reduce((n, p) => n + p.filter(c => !c.decoy).length, 0);

  const status = $('status');
  if (status) {
    status.innerHTML = `
      <span>🌾 第 ${stage} 關｜${LEVELS[stage].title}</span>
      <span>目標圖卡剩餘 <b>${remaining}</b> 張｜已消除 <b>${matched}</b> 張</span>
      <span class="quizProgress">📖 題庫 ${questionsAnswered}/${questionQueue.length}｜🧠 分類 ${taskIndex}/${stageTasks.length}</span>
    `;
  }

  const boardEl = $('board');
  if (boardEl) {
    boardEl.style.gridTemplateRows = `repeat(${Math.ceil(board.length / 6)}, minmax(0, 1fr))`;
    boardEl.innerHTML = board.map((pile, i) => `
      <div class="tilecell">
        ${pile.length > 1 ? '<div class="back"></div>' : ''}
        ${pile.length > 2 ? '<div class="back b2"></div>' : ''}
        ${pile.length ? `
          <button type="button" class="tile" data-pile-index="${i}" aria-label="${esc(pile[pile.length - 1].name)}" onclick="pick(${i}, this)">
            ${pile[pile.length - 1].categoryLabel ? `<span class="tileCategory">${esc(pile[pile.length - 1].categoryLabel)}</span>` : ''}
            <span class="emo">${tileArt(pile[pile.length - 1])}</span>
            <span class="tileName">${esc(pile[pile.length - 1].name)}</span>
            ${pile.length > 1 ? `<span class="depth">×${pile.length}</span>` : ''}
          </button>
        ` : ''}
      </div>
    `).join('');
  }

  const trayEl = $('tray');
  if (trayEl) {
    trayEl.innerHTML = Array.from({ length: 7 }, (_, i) => `
      <div class="slot">${tray[i] ? tileArt(tray[i]) : ''}</div>
    `).join('');
  }

  const taskHeadline = $('taskHeadline');
  if (taskHeadline) taskHeadline.innerHTML = taskBanner();

  const side = $('side');
  if (side) {
    side.innerHTML = `
      <h2>🧰 羊羊救援工具</h2>
      <div class="tools">
        <button type="button" class="btn" onclick="undo()">↩ 撤回 (${1 - usedUndo})</button>
        <button type="button" class="btn alt" onclick="rescue()">🧺 退回 (${Math.max(0, settings.rescueLimits[stage] - rescueAsked)})</button>
      </div>
      <p>💡 移動滑鼠感應目標分類；集滿 3 張相同圖卡即飛出金蘋果點亮風車羅盤！</p>
      <button type="button" class="btn dark small" onclick="startLevel(stage)">🔄 重新挑戰本關</button>
      <div class="chickGuideCard">
        <strong>🐥 小雞吃牌雙玩法</strong>
        直接點圖卡：小雞立刻飛去啄食！<br>
        按住拖曳小雞：移到圖卡上放開吃掉它！<br>
        輕點小雞空白處：聽生物分類口訣！
      </div>
      <div class="foot">四選一題目來自共用題庫；答錯可立即重試。</div>
    `;
  }
  head();

  updateClocks();
}

function snapshot() {
  history.push({
    board: board.map(p => p.slice()),
    tray: tray.slice(),
    taskIndex,
    taskGroupsDone,
    matched,
    challengeEndAt,
    stageTasks: stageTasks.map(x => ({ ...x }))
  });
  if (history.length > 30) history.shift();
}

function advanceTask() {
  taskIndex++;
  taskGroupsDone = 0;
  challengeEndAt = 0;
  if (taskIndex < stageTasks.length) {
    chooseNextCategory();
    say('太棒了！分類成功！');
    alertToast('新任務：' + BIO[currentTask().key].label);
  } else {
    say('太棒了！所有目標都完成了！其他干擾圖卡不用清除。');
  }
}

function matchesCategory(card, taskKey) {
  if (!card || card.decoy) return false;
  if (stage === 3 && taskKey === 'vegetative' && ['FERN7', 'PINE7', 'BROAD7'].includes(card.emoji)) return true;
  if (taskKey === 'plant') return card.key === 'plant' || (stage === 3 && ['vegetative', 'reproductive'].includes(card.key));
  return card.key === taskKey;
}

function tileArt(card) {
  if (CARD_ART[card.emoji]) return `<img class="stage3Art" alt="${esc(card.name || '')}" src="${CARD_ART[card.emoji]}" loading="eager">`;
  return card.emoji;
}

function pick(i, btnEl, viaDrag = false) {
  if (!stage || ended || wrongBusy || quizOpen || !$('overlay').classList.contains('hide') || !board[i]?.length) return;
  if (maybeAskQuiz()) return;

  lastPickEl = btnEl || null;
  if (viaDrag) {
    triggerChickPeck();
  } else if (btnEl) {
    sendChickToEatTile(btnEl);
  }
  const icon = board[i][board[i].length - 1];
  const t = currentTask();
  if (!t) return;

  if (challengeEndAt && Date.now() >= challengeEndAt) {
    timeChallengeFailed();
    return;
  }

  // 檢查是否符合當前小雞指派的分類任務
  if (!matchesCategory(icon, t.key)) {
    wrongBusy = true;
    comboCount = 0;
    farmFX?.setCombo(0);
    farmFX?.triggerWardImpact();
    triggerStageShake();
    farmSFX?.playWrong();
    triggerChickCelebrate('再想想：這張符合「' + BIO[t.key].label + '」嗎？', 'worried', 2600);
    board[i].pop();
    tray.push({ ...icon, sourceIndex: i });
    render();
    setTimeout(() => {
      if (!stage || ended) return;
      const k = tray.findIndex(x => x.groupIndex === icon.groupIndex && x.sourceIndex === i);
      if (k >= 0) tray.splice(k, 1);
      board[i].push(icon);
      wrongBusy = false;
      render();
    }, 650);
    return;
  }

  if (tray.length && tray.some(x => x.groupIndex !== icon.groupIndex)) {
    say('分類正確！但請先找齊暫存槽裡同一張圖卡的另外兩張。');
    alertToast('先完成目前這組三張相同圖卡');
    return;
  }

  snapshot();
  board[i].pop();
  tray.push({ ...icon, sourceIndex: i });
  farmSFX?.playPick();

  const count = tray.filter(x => x.groupIndex === icon.groupIndex).length;
  if (count >= 3) {
    const pt = farmFX && lastPickEl ? farmFX.getNormFromElement(lastPickEl) : { x: 0.42, y: 0.48 };
    let removed = 0;
    tray = tray.filter(x => {
      if (x.groupIndex === icon.groupIndex && removed < 3) {
        removed++;
        return false;
      }
      return true;
    });
    matched += 3;
    comboCount++;
    farmFX?.setCombo(comboCount);
    farmFX?.healWardCracks();
    farmSFX?.playMatch(comboCount);
    if (comboCount >= 2) showComboBanner(comboCount);
    farmFX?.triggerHarvestFlight(pt.x, pt.y, 'apple', comboCount, () => {
      pulseBarnCompass();
    });
    triggerChickCelebrate('啾啾～太棒啦！金蘋果飛進風車羅盤！', 'happy', 3200);
    advanceTask();
  } else {
    say('正確！還差 ' + (3 - count) + ' 張相同圖卡！');
  }

  render();

  if (count >= 3) {
    startChallengeIfNeeded();
    if (maybeAskQuiz()) return;
    checkCompletion();
  }

  if (tray.length >= 7) {
    modal(`
      <h2>😵 暫存槽滿了！</h2>
      <p>可以使用免費救援退回圖卡，或重新挑戰本關。</p>
      <button type="button" class="btn alt" onclick="closeModal();rescue()">🧺 免費救援退回</button>
      <button type="button" class="btn" onclick="startLevel(stage)">🔄 重玩本關</button>
    `);
  }
}

function maybeAskQuiz() {
  if (!stage || ended || quizOpen || questionsAnswered >= questionQueue.length) return false;
  const target = questionMilestones[questionsAnswered] ?? 1;
  if (taskIndex >= target || matched / 3 >= target) {
    showQuiz();
    return quizOpen;
  }
  return false;
}

function teacherTestQuiz() {
  if (!stage) {
    alertToast('請先進入第一、二或第三關，再測試題庫出題');
    return;
  }
  if (quizOpen) {
    alertToast('目前已有試題正在作答中');
    return;
  }
  if (!questionQueue.length) {
    alertToast('本關目前題庫是 0 題，請檢查題庫設定');
    return;
  }
  if (questionsAnswered >= questionQueue.length) {
    alertToast('本關設定的題目已全部完成');
    return;
  }
  closeModal();
  showQuiz();
}

function showQuiz() {
  if (!stage || ended || quizOpen || questionsAnswered >= questionQueue.length) return;
  activeQuestion = questionQueue[questionsAnswered];
  if (!activeQuestion) return;
  quizOpen = true;
  quizLock = false;

  let q = activeQuestion;
  let opts = shuffle(q.options.map((txt, i) => ({ txt, i })));
  const letters = ['A', 'B', 'C', 'D'];
  modal(`
    <div class="quizHeaderBadge">📖 生物知識挑戰 ${questionsAnswered + 1}／${questionQueue.length}｜⏸️ 倒數暫停中</div>
    <p class="quizQuestionStem">${esc(q.question)}</p>
    <div class="quizChoices">
      ${opts.map((x, idx) => `
        <button type="button" class="choice" onclick="answerQuiz(${x.i}, this)">
          <span class="choiceBadge">${letters[idx] || (idx + 1)}</span>
          <span>${esc(x.txt)}</span>
        </button>
      `).join('')}
    </div>
    <div id="quizFeedback" class="quizFeedback">答題期間，關卡倒數完全暫停。</div>
  `);
  say('小雞出題！動動腦筋，選出正確解答吧！');
}

function answerQuiz(i, btnEl) {
  if (!quizOpen || quizLock || !activeQuestion) return;
  let q = activeQuestion;
  if (i !== q.answer) {
    comboCount = 0;
    farmFX?.setCombo(0);
    farmFX?.triggerWardImpact();
    farmSFX?.playWrong();
    triggerChickCelebrate('再仔細想想這題的概念啾！', 'worried', 2800);
    if (btnEl) btnEl.classList.add('is-wrong');
    const modalEl = document.querySelector('#overlay .modal');
    if (modalEl) {
      modalEl.classList.remove('modal-shake');
      void modalEl.offsetWidth;
      modalEl.classList.add('modal-shake');
    }
    const fb = $('quizFeedback');
    if (fb) {
      fb.classList.add('is-error');
      fb.textContent = '❌ 再想一想！答錯不扣題數，可以換個選項重試。';
    }
    return;
  }

  quizLock = true;
  askedIds.add(q.id);
  questionsAnswered++;
  comboCount++;
  farmFX?.setCombo(comboCount);
  farmFX?.healWardCracks();
  farmSFX?.playCorrect(comboCount);
  if (comboCount >= 2) showComboBanner(comboCount);
  farmFX?.triggerHarvestFlight(0.5, 0.45, 'quiz', comboCount, () => {
    pulseBarnCompass();
  });
  triggerChickCelebrate('啾啾！答對了，牧場結界變得更堅固！', 'happy', 3400);

  modal(`
    <div class="quizHeaderBadge">🎉 回答正確｜COMBO ×${comboCount}</div>
    <h2>🌟 太棒了，答對了！</h2>
    <p class="quizQuestionStem">${esc(q.explanation || '生物知識任務完成！')}</p>
    <div style="margin-top:12px">
      <button type="button" class="btn" onclick="finishQuiz()">繼續完成分類任務 ➜</button>
    </div>
  `);
  say('答對了！太厲害了，繼續拯救羊羊！');
}

function finishQuiz() {
  quizOpen = false;
  quizLock = false;
  activeQuestion = null;
  closeModal();
  if (maybeAskQuiz()) return;
  checkCompletion();
}

function checkCompletion() {
  if (!stage || ended || board.some(p => p.some(c => !c.decoy)) || tray.length) return;
  if (taskIndex !== stageTasks.length) {
    modal('<h2>還有分類任務未完成</h2><button type="button" class="btn" onclick="closeModal()">繼續</button>');
    return;
  }
  if (questionsAnswered < questionQueue.length) {
    showQuiz();
    return;
  }
  finishWin();
}

function timeChallengeFailed() {
  if (!challengeEndAt || ended || quizOpen) return;
  challengeEndAt = 0;
  challengeFailed.add(taskIndex);
  say('野狼追上來了！別灰心，再試一次！');
  tone(220, .3);
  modal(`
    <h2>🐺 野狼追擊！</h2>
    <p>這次限時選牌沒有及時完成，不會扣分，也不會清除已選圖卡。</p>
    <p>再給你 ${settings.challengeSeconds} 秒，繼續找出三張相同且符合條件的圖卡！</p>
    <button type="button" class="btn" onclick="closeModal();startChallengeIfNeeded();render()">再挑戰一次</button>
  `);
}

function updateClocks() {
  if (!stage || ended) return;
  let c = $('mainClock');
  if (c) {
    c.textContent = mmss(remainingMs());
    c.classList.toggle('urgent', remainingMs() < 30000 && !settings.noTime);
  }
  let t = $('challengeClock');
  if (t) {
    t.textContent = challengeEndAt ? Math.max(0, Math.ceil((challengeEndAt - (clockPauseAt || Date.now())) / 1000)) : settings.challengeSeconds;
  }
}

setInterval(() => {
  if (!stage || ended || clockPauseAt || preLoginFrozen) return;
  updateClocks();
  farmFX?.setWolfUrgent(Boolean(stage === 3 && challengeEndAt && (challengeEndAt - Date.now()) < 5500));
  if (!settings.noTime && remainingMs() <= 0) {
    ended = true;
    challengeEndAt = 0;
    quizOpen = false;
    modal(`
      <h2>⏰ 本次挑戰時間到</h2>
      <p>已取得 ${cleared.size} 枚關卡認證：${[...cleared].sort().map(n => LEVELS[n].award).join('、') || '今天的農場探索也很有收穫！'}</p>
      <p>每完成一關，都是值得肯定的生物知識成就。</p>
      ${settings.timeMode === 'stage' ? '<button type="button" class="btn" onclick="startLevel(stage)">🔄 重試本關</button>' : ''}
      <button type="button" class="btn dark" onclick="showHome()">返回首頁</button>
    `);
    return;
  }
  if (challengeEndAt && Date.now() >= challengeEndAt) timeChallengeFailed();
}, 150);

function undo() {
  if (usedUndo >= 1) {
    alertToast('撤回次數已用完');
    return;
  }
  let old = history.pop();
  if (!old) {
    alertToast('還沒有可撤回的動作');
    return;
  }
  board = old.board;
  tray = old.tray;
  taskIndex = old.taskIndex;
  taskGroupsDone = old.taskGroupsDone;
  matched = old.matched;
  challengeEndAt = old.challengeEndAt;
  stageTasks = old.stageTasks;
  usedUndo++;
  render();
}

function rescue() {
  if (rescueAsked >= settings.rescueLimits[stage]) {
    alertToast('救援退回次數已用完');
    return;
  }
  if (!tray.length) {
    alertToast('暫存槽目前沒有圖卡');
    return;
  }
  snapshot();
  let returned = tray.splice(0, Math.min(3, tray.length));
  returned.forEach((icon, k) => {
    let p = Number.isInteger(icon.sourceIndex) ? icon.sourceIndex : board.findIndex(a => a.length < LEVELS[stage].depth);
    board[p >= 0 ? p : (k * 7) % board.length].push(icon);
  });
  rescueAsked++;
  render();
  say('暫存槽有空位了！繼續加油！');
}

function teacherWin() {
  if (studentMode || !stage) return;
  board = Array.from({ length: board.length }, () => []);
  tray = [];
  taskIndex = stageTasks.length;
  questionsAnswered = questionQueue.length;
  quizOpen = false;
  ended = false;
  finishWin();
}

window.unlockBarnLatch = function (btnEl) {
  if (!btnEl || btnEl.dataset.unlocked === '1') return;
  btnEl.dataset.unlocked = '1';
  farmSFX?.playBarnLatch();
  farmFX?.triggerLambHearts(0.5, 0.5);
  btnEl.classList.add('unlocked');
  btnEl.textContent = '✅ 木穀倉門栓已解開！';
  const track = btnEl.parentElement;
  if (track) {
    const moveX = Math.max(0, track.clientWidth - btnEl.offsetWidth - 14);
    btnEl.style.transform = `translateX(${moveX}px)`;
  }
  const prompt = $('latchPrompt');
  if (prompt) prompt.textContent = '🎉 風車金鎖已轉動！可以推開雙開木穀倉大門啦！';
  const goBtn = $('barnProceedBtn');
  if (goBtn) goBtn.disabled = false;
};

window.goNextBarnStage = function (nextStage) {
  closeModal();
  runBarnDoorTransition(nextStage, () => {
    startLevel(nextStage);
  });
};

function finishWin() {
  if (!stage || ended) return;
  ended = true;
  challengeEndAt = 0;
  cleared.add(stage);
  safeSave();

  say('恭喜過關！咕咕咕！羊羊安全逃脫了！');
  farmSFX?.playCorrect(4);
  farmFX?.setWolfUrgent(false);
  triggerChickCelebrate('恭喜過關！啾啾！快拉開木穀倉門栓吧！', 'happy', 4000);

  let lev = LEVELS[stage];
  let next = stage < 3
    ? (!settings.noTime && settings.timeMode === 'total' && remainingMs() <= 0
        ? `<button type="button" class="btn" id="barnProceedBtn" disabled onclick="showHome()">🏡 返回首頁</button>`
        : `<button type="button" class="btn" id="barnProceedBtn" disabled onclick="goNextBarnStage(${stage + 1})">🚪 推開穀倉大門・挑戰第 ${stage + 1} 關 ➜</button>`)
    : `<button type="button" class="btn" id="barnProceedBtn" disabled onclick="showHome()">🎉 返回首頁</button>`;

  window.lastCert = `
    <div class="cert">
      <div style="font-size:44px">🏅</div>
      <h3>羊羊英雄認證</h3>
      <h2>${lev.award}</h2>
      <p>恭喜成功通過<br>第 ${stage} 關｜${lev.title}</p>
      <small>羊羊農場：生物大逃脫</small>
    </div>
  `;

  modal(`
    ${window.lastCert}
    <div class="barnLatchRitual">
      <div class="latchPrompt" id="latchPrompt">🔓 過關小儀式：點擊（或滑動）拉開紅木穀倉門栓解鎖大門！</div>
      <div class="latchTrack">
        <button type="button" class="latchHandle" id="barnLatchBtn" onclick="unlockBarnLatch(this)">🪵 拉開木門栓 ▶</button>
        <span class="latchTargetText">OPEN GATE</span>
      </div>
    </div>
    <div style="margin-top:8px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
      <button type="button" class="btn" style="background:linear-gradient(135deg, #0284c7, #0369a1); border-color:#075985; box-shadow:0 3.5px 0 #0c4a6e; color:white; font-weight:800;" onclick="submitFarmScore(${stage}, '${lev.award}')">🚀 查看結算與交卷檢核</button>
      <button type="button" class="btn alt" onclick="printCert()">🖨️ 列印獎狀</button>
      ${next}
    </div>
  `);
}

function submitFarmScore(stg, award) {
  // Post-Game Freeze: 結算彈窗前強制凍結背景動畫、計時與音效
  clockPauseAt = clockPauseAt || Date.now();
  farmFX?.stopLoop();
  farmSFX?.suspendAll();
  if (typeof showScoreSubmitModal === 'function') {
    showScoreSubmitModal({
      gameTitle: '羊羊農場・生物大逃脫',
      score: stg * 33 + (stg === 3 ? 1 : 0),
      scoreDisplay: `第 ${stg} 關通關 (${award})`,
      duration: '羊羊安全逃脫'
    });
  }
}

function printCert() {
  const prt = $('printCertificate');
  if (prt) prt.innerHTML = window.lastCert || '';
  window.print();
}

// 🐥 伴讀小雞拖曳與表情切換模組
const SPRITES = {"normal":"assets/chick-normal.webp?v=farm4","happy":"assets/chick-happy.webp?v=farm4","jump":"assets/chick-jump.webp?v=farm4","thinking":"assets/chick-thinking.webp?v=farm4","dizzy":"assets/chick-dizzy.webp?v=farm4","worried":"assets/chick-worried.webp?v=farm4"};

function initDraggableChick() {
  const chick = $('chick');
  const bubble = $('speech');
  const sprite = $('chickSprite');
  if (!chick || !bubble || !sprite) return;

  let current = 'normal';
  let restTimer = null;

  // 預載表情
  Object.values(SPRITES).forEach(src => {
    let img = new Image();
    img.src = src;
  });

  function setMood(mood, hold = 0) {
    const moodName = SPRITES[mood] ? mood : 'normal';
    clearTimeout(restTimer);
    const change = moodName !== current;
    current = moodName;

    chick.classList.remove('excited', 'worried', 'thinking');
    if (moodName === 'happy' || moodName === 'jump') chick.classList.add('excited');
    else if (moodName === 'worried' || moodName === 'dizzy') chick.classList.add('worried');
    else if (moodName === 'thinking') chick.classList.add('thinking');

    if (change) {
      sprite.src = SPRITES[moodName];
      sprite.alt = '小雞表情：' + ({ 'normal': '微笑', 'happy': '歡呼', 'jump': '跳躍', 'thinking': '思考', 'worried': '緊張', 'dizzy': '頭暈' }[moodName] || '微笑');
    }

    if (hold) restTimer = setTimeout(() => setMood('normal'), hold);
  }

  function react() {
    const t = bubble.textContent || '';
    if (/恭喜|過關|成功|太棒|完成|獲得|勝利|答對|棒|歡呼/.test(t)) setMood('happy', 4600);
    else if (/暈|搞混|糊塗/.test(t)) setMood('dizzy', 4200);
    else if (/危險|快滿|失敗|野狼|不好|糟糕|滿了|答錯|救命|追/.test(t)) setMood('worried', 4300);
    else if (/想想|問題|準備|思考|生物|答題|加油/.test(t)) setMood('thinking', 3600);
    else setMood('normal');
  }

  new MutationObserver(react).observe(bubble, { subtree: true, childList: true, characterData: true });
  window.sheepChickMood = setMood;

  // 點擊對話氣泡可收合或展開
  bubble.addEventListener('click', () => {
    bubble.classList.toggle('collapsed');
  });

  // 觸控與滑鼠拖曳小雞 ＋ 移到圖卡上放開直接「吃牌」＋ 輕點（位移 < 7px）互動口訣與冒愛心
  let isDragging = false;
  let startX = 0, startY = 0;
  let startLeft = 0, startTop = 0;
  let movedDist = 0;
  let aimedTile = null;

  const setAimedTile = (nextTile) => {
    if (aimedTile && aimedTile !== nextTile) aimedTile.classList.remove('chick-aim');
    aimedTile = nextTile;
    if (aimedTile) aimedTile.classList.add('chick-aim');
  };

  chick.addEventListener('pointerdown', e => {
    if (e.target === bubble || bubble.contains(e.target)) return;
    if (e.button && e.button !== 0) return;

    isDragging = true;
    movedDist = 0;
    chick.classList.remove('is-hopping');
    chick.classList.add('is-dragging');
    try { chick.setPointerCapture(e.pointerId); } catch (_) {}

    const rect = chick.getBoundingClientRect();
    startX = e.clientX;
    startY = e.clientY;
    startLeft = rect.left;
    startTop = rect.top;

    chick.style.position = 'fixed';
    chick.style.bottom = 'auto';
    chick.style.right = 'auto';
    chick.style.left = `${startLeft}px`;
    chick.style.top = `${startTop}px`;
    e.preventDefault();
  });

  chick.addEventListener('pointermove', e => {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    movedDist = Math.max(movedDist, Math.hypot(dx, dy));

    const maxLeft = Math.max(10, window.innerWidth - chick.offsetWidth - 10);
    const maxTop = Math.max(10, window.innerHeight - chick.offsetHeight - 10);

    const nextLeft = Math.min(Math.max(10, startLeft + dx), maxLeft);
    const nextTop = Math.min(Math.max(10, startTop + dy), maxTop);

    chick.style.left = `${nextLeft}px`;
    chick.style.top = `${nextTop}px`;

    // 偵測小雞腳下是否有可啄食的圖卡，加上溫和暖金靜態外框
    if (movedDist >= 7 && stage && !ended && !quizOpen && $('overlay')?.classList.contains('hide')) {
      const prevPE = chick.style.pointerEvents;
      chick.style.pointerEvents = 'none';
      const elBelow = document.elementFromPoint(e.clientX, e.clientY);
      chick.style.pointerEvents = prevPE;
      const tile = elBelow?.closest?.('.tile[data-pile-index]') || null;
      setAimedTile(tile);
    } else {
      setAimedTile(null);
    }
  });

  const stopDrag = e => {
    if (!isDragging) return;
    isDragging = false;
    chick.classList.remove('is-dragging');
    try { chick.releasePointerCapture(e.pointerId); } catch (_) {}

    const eatTarget = aimedTile;
    setAimedTile(null);

    if (eatTarget && movedDist >= 7 && stage && !ended && !quizOpen && $('overlay')?.classList.contains('hide')) {
      const idx = Number(eatTarget.dataset.pileIndex);
      if (Number.isFinite(idx)) {
        pick(idx, eatTarget, true);
        return;
      }
    }

    if (movedDist < 7) {
      farmSFX?.playChickChirp();
      const tip = CHICK_MNEMONICS[Math.floor(Math.random() * CHICK_MNEMONICS.length)];
      bubble.classList.remove('collapsed');
      say(tip);
      setMood('jump', 2600);
      if (farmFX) {
        const pt = farmFX.getNormFromElement(sprite);
        farmFX.triggerChickHearts(pt.x, pt.y);
      }
    }
  };

  chick.addEventListener('pointerup', stopDrag);
  chick.addEventListener('pointercancel', stopDrag);
}

// 展開教師設定浮鈕綁定與 farm2 初始化
window.addEventListener('DOMContentLoaded', () => {
  const expandBtn = $('expandHomeBtn');
  if (expandBtn) expandBtn.onclick = expandTeacherHome;
  initDraggableChick();
  initFarmFX();
  initBoardRadar();
  syncTeacherBannerPadding();
});

// 監聽 BioGameSuite 實名登入完成 / 教師預覽啟動事件（解除 Pre-Login Freeze）
window.addEventListener('biogame:start', () => {
  preLoginFrozen = false;
  farmSFX?.unlock();
  farmFX?.startLoop();
  syncTeacherBannerPadding();
});

// 適配器回呼 Hook
window.__ESCAPE_HOOK__ = {
  type: "farm",
  setBank: (b) => {
    if (Array.isArray(b) && b.length) {
      questionBank = b;
      activeQuestionUnit = 'adapter';
    }
  }
};

// 啟動首頁
showHome();

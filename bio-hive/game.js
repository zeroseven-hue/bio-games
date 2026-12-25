/**
 * 蜂巢實驗室：生化防爆門密室逃脫 (bio-hive) — 主遊戲核心引擎 (game.js)
 * 遵循大廳一 bio-games 標準架構：
 *  - 動態載入 ../questions/manifest.json ＋ 25 題七年級生物核心備援題庫
 *  - 支援 ?unit= / ?file= / ?qcount= / ?preview=teacher / ?student=1
 *  - 嚴守 Pre-Login Freeze 與 Post-Game Freeze（接聽 biogame:start、完賽呼叫 showScoreSubmitModal）
 *  - 零倒數壓力專注讀題 + 經典 ECG (FINE / CAUTION / DANGER) + 連對 3 題抗體回復
 *  - 4 道防爆門 × 4 種 iPad 觸控機關（密碼鍵盤 / 安全拉桿 / 生化轉盤 / 生物辨識長按）
 *  - 藍光抗體掃描儀（每場限用 2 次，50/50 排除干擾選項）
 */
(function () {
  'use strict';

  const GAME_TITLE = '🧪 蜂巢實驗室：生化防爆門密室逃脫';
  const GAME_ID = 'bio-hive';
  const DEFAULT_Q_COUNT = 12;
  const LABELS = ['A', 'B', 'C', 'D'];
  const KEY_TO_IDX = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };

  const SECTORS = [
    {
      code: 'SECTOR 01',
      name: '檢體冷藏庫',
      tag: 'SECTOR 01 // CRYO VAULT',
      lockType: 'keypad',
      title: '冷藏庫防爆門解鎖',
      hint: '依序點擊破譯出的 4 位數電子密碼（可點擊或按鍵盤 1–9）'
    },
    {
      code: 'SECTOR 02',
      name: '病毒分析室',
      tag: 'SECTOR 02 // VIROLOGY LAB',
      lockType: 'lever',
      title: '氣閘液壓安全栓釋放',
      hint: '單指按住紅色拉桿向右拖曳到底（鍵盤可連按 → 釋放壓力）'
    },
    {
      code: 'SECTOR 03',
      name: '基因定序核心',
      tag: 'SECTOR 03 // GENOME CORE',
      lockType: 'dial',
      title: '生化轉盤鎖雷射校準',
      hint: '點擊 3 組生化轉盤，讓所有發光缺口朝上對齊綠箭頭'
    },
    {
      code: 'SECTOR 04',
      name: '地下列車逃生氣閘',
      tag: 'SECTOR 04 // EVAC AIRLOCK',
      lockType: 'biometric',
      title: '最終逃生生物辨識',
      hint: '長按中央生物辨識區不放（或長按空白鍵 / Enter），直到授權達 100%'
    }
  ];

  const DOOR_SPLITS = {
    10: [3, 3, 2, 2],
    12: [3, 3, 3, 3],
    15: [4, 4, 4, 3],
    20: [5, 5, 5, 5]
  };

  const SECTOR_CLUES = [
    [
      { icon: '🧊', name: '冷凍培養艙' },
      { icon: '💻', name: '低溫終端機' },
      { icon: '💉', name: '抗體保險箱' },
      { icon: '📋', name: '研究員手札' },
      { icon: '🔬', name: '液態氮閥' }
    ],
    [
      { icon: '🦠', name: '病毒全息儀' },
      { icon: '🧪', name: '血清冷藏架' },
      { icon: '📟', name: '隔離對講機' },
      { icon: '🩸', name: '電子顯微鏡' },
      { icon: '⚠️', name: '封鎖氣閥' }
    ],
    [
      { icon: '🧬', name: '螺旋反應爐' },
      { icon: '💾', name: '記憶晶體' },
      { icon: '⚡', name: '雷射光柵' },
      { icon: '🔐', name: '基因密碼櫃' },
      { icon: '📡', name: '核心主機' }
    ],
    [
      { icon: '🚆', name: '列車控制台' },
      { icon: '🔋', name: '高壓動力芯' },
      { icon: '🚨', name: '月台防爆閘' },
      { icon: '🪪', name: '指揮通行證' },
      { icon: '🛤️', name: '軌道轉轍器' }
    ]
  ];

  const SECTOR_INTRO_LINES = [
    '「NOVA，這裡是 RED-IRIS！後方感染體正被雷射柵欄攔截，快點擊房間發光線索破譯密碼！」',
    '「進入病毒分析室！這區隔離玻璃出現裂痕，點擊病毒全息儀或冷藏架收集解鎖碎片！」',
    '「抵達基因定序核心！雙股螺旋反應爐還在運轉，收集所有密碼碎片突破核心大門！」',
    '「最終站——地下列車逃生月台！TYRANT-X 暴君正在逼近，快啟動控制台搭上逃生列車！」'
  ];

  const TIER_CATALOG = [
    { min: 8, name: '幽靈級首席研究員', icon: '👑' },
    { min: 6, name: '阿爾法鎮壓隊長', icon: '🛡️' },
    { min: 4, name: '蜂巢解碼專家', icon: '🔐' },
    { min: 2, name: '生化偵測特務', icon: '🔬' },
    { min: 0, name: '見習防疫員', icon: '🪪' }
  ];

  // 25 題七年級生物核心備援題庫（離線或快速試玩秒開）
  const FALLBACK_BANK = [
    { question: '使用複式顯微鏡觀察玻片標本時，若視野中的影像位於右上方，應將玻片往哪個方向移動才能移至中央？', options: ['右上方', '左下方', '右下方', '左上方'], answer: 0, difficulty: '易', explanation: '複式顯微鏡成像是上下顛倒、左右相反，因此影像偏哪裡，玻片就要往同方向（右上方）移動。' },
    { question: '植物細胞與動物細胞相比，植物細胞通常多出哪一項構造，能提供保護與支持作用？', options: ['細胞膜', '細胞核', '細胞壁', '粒線體'], answer: 2, difficulty: '易', explanation: '植物細胞外層具有由纖維素構成的細胞壁，能保護並維持細胞固定形狀。' },
    { question: '細胞內進行呼吸作用、分解養分並產生能量（ATP）的主要場所，被稱為細胞「發電廠」的是？', options: ['葉綠體', '粒線體', '液胞', '細胞質'], answer: 1, difficulty: '易', explanation: '粒線體是細胞進行呼吸作用產生能量的主要胞器。' },
    { question: '下列哪一種物質最容易直接以擴散作用通過細胞膜？', options: ['澱粉', '蛋白質', '氧氣', '脂肪'], answer: 2, difficulty: '易', explanation: '氧氣與二氧化碳屬於小分子氣體，可直接藉由擴散作用自由進出細胞膜。' },
    { question: '將紅血球放入濃食鹽水中一段時間後，在顯微鏡下最可能觀察到什麼現象？', options: ['細胞膨脹破裂', '細胞萎縮皺縮', '細胞體積完全不變', '細胞開始進行分裂'], answer: 1, difficulty: '中', explanation: '濃食鹽水濃度高於細胞內液，水分會由紅血球滲透流出，導致紅血球失水萎縮。' },
    { question: '人體唾液中的澱粉酶主要能將澱粉初步分解成何種物質？', options: ['胺基酸', '脂肪酸', '麥芽糖', '甘油'], answer: 2, difficulty: '易', explanation: '唾液中的澱粉酶可將大分子澱粉初步分解為較小的麥芽糖。' },
    { question: '關於酵素（酶）的特性，下列敘述何者正確？', options: ['主要成分為醣類', '高溫煮沸後仍可恢復活性', '具有專一性，一種酵素只催化特定反應', '反應完成後酵素會被消耗殆盡'], answer: 2, difficulty: '中', explanation: '酵素主要成分為蛋白質，具有專一性且可重複使用；高溫會破壞其結構導致永久失活。' },
    { question: '植物進行光合作用時，葉綠體吸收光能後，光反應階段會釋放出哪一種氣體？', options: ['二氧化碳', '氧氣', '氮氣', '水蒸氣'], answer: 1, difficulty: '易', explanation: '光合作用光反應階段會分解水分子並釋放出氧氣。' },
    { question: '植物體內負責將根部吸收的水分與礦物質向上運輸至葉片的構造為？', options: ['木質部', '韌皮部', '形成層', '表皮細胞'], answer: 0, difficulty: '易', explanation: '維管束中的木質部負責由下往上單向運輸水分與礦物質。' },
    { question: '人體血液循環中，負責將血液從心臟輸送至全身各處的血管稱為？', options: ['靜脈', '動脈', '微血管', '淋巴管'], answer: 1, difficulty: '易', explanation: '離開心臟的血管皆稱為動脈，管壁較厚且富有彈性以承受較高血壓。' },
    { question: '當手不小心觸碰到滾燙的熱水壺而立刻縮回，此反射動作的控制中樞位於何處？', options: ['大腦', '小腦', '腦幹', '脊髓'], answer: 3, difficulty: '易', explanation: '四肢的縮回反射屬於脊髓控制的反射動作，能在訊號傳到大腦前快速保護身體。' },
    { question: '人體內負責分泌胰島素、協助降低血糖濃度的內分泌腺是？', options: ['甲狀腺', '腎上腺', '胰島', '腦垂腺'], answer: 2, difficulty: '易', explanation: '胰島分泌的胰島素能促進細胞吸收葡萄糖並轉化為肝糖儲存，使血糖下降。' },
    { question: '細胞進行減數分裂產生配子（精子或卵）時，染色體複製與細胞分裂的次數分別為？', options: ['複製 1 次、分裂 1 次', '複製 1 次、分裂 2 次', '複製 2 次、分裂 2 次', '複製 2 次、分裂 1 次'], answer: 1, difficulty: '中', explanation: '減數分裂中染色體只複製 1 次，但連續分裂 2 次，使配子染色體數目減半。' },
    { question: '若某性狀的顯性等位基因為 T、隱性為 t，將 Tt 與 Tt 雜交，子代出現隱性性狀（tt）的機率為？', options: ['0%', '25%', '50%', '75%'], answer: 1, difficulty: '中', explanation: 'Tt × Tt 的子代基因型比例為 TT : Tt : tt = 1 : 2 : 1，故 tt 佔 1/4（25%）。' },
    { question: '下列哪一種生物構造屬於原核生物，不具有核膜包圍的細胞核？', options: ['草履蟲', '酵母菌', '大腸桿菌', '變形蟲'], answer: 2, difficulty: '中', explanation: '大腸桿菌屬於細菌（原核生物），遺傳物質直接散佈於細胞質中，無核膜。' },
    { question: '人體呼吸運動中，「吸氣」時胸腔與橫膈的變化為何？', options: ['肋骨上舉、橫膈下降、胸腔擴大', '肋骨下降、橫膈上升、胸腔縮小', '肋骨上舉、橫膈上升、胸腔擴大', '肋骨下降、橫膈下降、胸腔縮小'], answer: 0, difficulty: '中', explanation: '吸氣時肋骨上舉、橫膈收縮下降，使胸腔體積變大、內部壓力變小，空氣進入肺部。' },
    { question: '血液中負責攜帶氧氣的血球，其主要特徵為何？', options: ['體積最大、具細胞核', '雙凹圓盤狀、成熟時無細胞核', '形狀不規則、負責凝血', '可變形穿出微血管吞噬病菌'], answer: 1, difficulty: '易', explanation: '成熟紅血球呈雙凹圓盤狀且無細胞核，富含血紅素以攜帶氧氣。' },
    { question: '植物葉片下表皮通常分布較多氣孔，控制氣孔開閉的細胞稱為？', options: ['葉肉細胞', '表皮細胞', '保衛細胞', '伴細胞'], answer: 2, difficulty: '易', explanation: '成對半月形的保衛細胞含有葉綠體，藉由吸水膨脹或失水萎縮來控制氣孔開閉。' },
    { question: '生態系中，能將動植物遺體與排泄物分解為無機物回歸環境的角色是？', options: ['生產者', '初級消費者', '次級消費者', '分解者'], answer: 3, difficulty: '易', explanation: '細菌與真菌等分解者負責分解有機物，促進生態系物質循環。' },
    { question: '人類體細胞含有 23 對染色體，正常男性體細胞中的性染色體組合為？', options: ['XX', 'XY', 'YY', 'XO'], answer: 1, difficulty: '易', explanation: '正常女性性染色體為 XX，正常男性性染色體為 XY。' },
    { question: '人體心臟四個腔室中，肌肉壁最厚、負責將充氧血壓送至主動脈的是？', options: ['左心室', '右心室', '左心房', '右心房'], answer: 0, difficulty: '中', explanation: '左心室須將血液壓送流遍全身，因此心肌壁最厚。' },
    { question: '維持人體呼吸、心跳、吞嚥與血壓等基本生命現象的中樞位於？', options: ['大腦', '小腦', '腦幹', '脊髓'], answer: 2, difficulty: '易', explanation: '腦幹被稱為生命中樞，掌控呼吸與心跳等維持生命的重要作用。' },
    { question: '防止靜脈內血液逆流，確保血液單向流回心臟的構造是？', options: ['瓣膜', '絨毛', '氣孔', '纖毛'], answer: 0, difficulty: '易', explanation: '靜脈管壁與心臟內部皆有瓣膜，能有效防止血液倒流。' },
    { question: '人體排出代謝廢物「尿素」最主要的器官是？', options: ['腎臟', '肝臟', '肺臟', '心臟'], answer: 0, difficulty: '易', explanation: '肝臟將有毒的氨轉化為尿素，再由腎臟過濾形成尿液排出體外。' },
    { question: '被稱為「遺傳學之父」，並以豌豆進行遺傳實驗的科學家是？', options: ['孟德爾', '達爾文', '虎克', '巴斯德'], answer: 0, difficulty: '易', explanation: '孟德爾透過豌豆雜交實驗提出顯性、隱性與分離律等遺傳學基礎。' }
  ];

  /* =========================================================================
   * Web Audio API 合成音效引擎（零外部音檔阻塞，iPad 友善）
   * ========================================================================= */
  class BioHiveAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    toggle() {
      this.muted = !this.muted;
      return this.muted;
    }

    tone(freq, dur, type = 'sine', gainVal = 0.12, delay = 0, endFreq = null) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + dur);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    playClick() {
      this.tone(720, 0.05, 'triangle', 0.09);
    }

    playCorrect(combo = 1) {
      const boost = Math.min(1.28, 1 + Math.floor(combo / 2) * 0.05);
      this.tone(587.3 * boost, 0.09, 'sine', 0.12, 0);
      this.tone(880 * boost, 0.12, 'triangle', 0.12, 0.06);
      this.tone(1174.6 * boost, 0.2, 'sine', 0.13, 0.12);
    }

    playHeal() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.tone(f, 0.18, 'sine', 0.11, i * 0.07);
      });
    }

    playZombieBang() {
      this.tone(118, 0.34, 'sawtooth', 0.28, 0, 32);
      this.tone(72, 0.38, 'triangle', 0.22, 0.02, 26);
      this.tone(420, 0.16, 'sawtooth', 0.1, 0.09);
      this.tone(310, 0.22, 'sawtooth', 0.1, 0.26);
    }

    playWeld() {
      this.tone(920, 0.1, 'triangle', 0.08, 0, 1480);
      this.tone(660, 0.16, 'sine', 0.1, 0.08, 880);
    }

    playScanner() {
      for (let i = 0; i < 6; i++) {
        this.tone(620 + i * 170, 0.07, 'sine', 0.08, i * 0.052);
      }
    }

    playDoorUnlock() {
      this.tone(240, 0.12, 'square', 0.11, 0);
      this.tone(520, 0.14, 'triangle', 0.12, 0.1);
      this.tone(980, 0.26, 'sine', 0.13, 0.2);
      if (this.muted || !this.ctx) return;
      try {
        const bufferSize = Math.floor(this.ctx.sampleRate * 0.42);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1400;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.11, this.ctx.currentTime + 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.56);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(this.ctx.currentTime + 0.14);
      } catch (_) {}
    }

    playVictory() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
        this.tone(f, 0.28, 'triangle', 0.13, idx * 0.1);
      });
    }
  }

  const urlParams = new URLSearchParams(window.location.search);
  const urlUnit = urlParams.get('unit') || urlParams.get('file') || '';
  const urlQCount = parseInt(urlParams.get('qcount') || '', 10);
  const isTeacherPreview = urlParams.get('preview') === 'teacher' && urlParams.get('student') !== '1';
  const isLockedDispatch = !isTeacherPreview && (!!urlUnit || urlParams.get('student') === '1');

  const sfx = new BioHiveAudio();
  const el = (id) => document.getElementById(id);

  let renderer = null;
  let manifestUnits = [];
  let manifestLoadPromise = null;
  const cachedUnitPools = new Map();

  let currentUnitFile = urlUnit || 'FAST_DEFAULT';
  let currentUnitTitle = '精選快問快答';
  let targetQCount = Number.isFinite(urlQCount) && urlQCount >= 3 && urlQCount <= 50 ? urlQCount : DEFAULT_Q_COUNT;

  const state = {
    started: false,
    finished: false,
    paused: false,
    phase: 'idle',
    questions: [],
    doorPlan: [3, 3, 3, 3],
    doorIndex: 0,
    qInDoor: 0,
    doorStartGlobal: 0,
    globalIndex: 0,
    correctCount: 0,
    alertCount: 0,
    ecgLevel: 0,
    streak: 0,
    maxStreak: 0,
    serumProgress: 0,
    scannerLeft: 2,
    scannerUsedThisQ: false,
    lockedInput: false,
    fragmentCodes: [],
    wrongRecords: [],
    startTimeMs: 0,
    pausedAccumMs: 0,
    pauseStartMs: 0,
    bannerTimer: null,
    activeLockCleanup: null
  };

  function clampCount(val) {
    const n = parseInt(val, 10);
    return Number.isFinite(n) ? Math.max(3, Math.min(50, n)) : DEFAULT_Q_COUNT;
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/"/g, '&quot;');
  }

  function cleanTitle(raw) {
    return String(raw || '').replace(/^.*\//, '').replace(/\.json$/i, '').replace(/^bio\d+_/i, '').replace(/_/g, ' ').trim();
  }

  function formatDuration(ms) {
    const totalSec = Math.max(1, Math.round(ms / 1000));
    return `${String(Math.floor(totalSec / 60)).padStart(2, '0')}:${String(totalSec % 60).padStart(2, '0')}`;
  }

  function computeDoorPlan(total) {
    if (DOOR_SPLITS[total]) return DOOR_SPLITS[total].slice();
    if (total === 3) return [1, 1, 1];
    const doors = 4;
    const base = Math.floor(total / doors);
    const rem = total % doors;
    return Array.from({ length: doors }, (_, i) => Math.max(1, base + (i < rem ? 1 : 0)));
  }

  function getClearanceTier(maxStreak) {
    return TIER_CATALOG.find((t) => maxStreak >= t.min) || TIER_CATALOG[TIER_CATALOG.length - 1];
  }

  function sanitizeQuestions(rawList) {
    if (!Array.isArray(rawList)) return [];
    const seen = new Set();
    const valid = [];
    for (const q of rawList) {
      if (!q || typeof q.question !== 'string' || !q.question.trim()) continue;
      if (!Array.isArray(q.options) || q.options.length !== 4) continue;
      if (q.options.some((o) => typeof o !== 'string' || !o.trim())) continue;
      let ans = -1;
      if (typeof q.answer === 'number' && q.answer >= 0 && q.answer <= 3) ans = q.answer;
      else if (typeof q.answer === 'string') {
        const t = q.answer.trim().toUpperCase();
        const idx = ['A', 'B', 'C', 'D'].indexOf(t);
        if (idx >= 0) ans = idx;
        else if (/^[0-3]$/.test(t)) ans = Number(t);
      }
      if (ans < 0) continue;
      const stem = q.question.trim();
      if (seen.has(stem)) continue;
      seen.add(stem);
      valid.push({
        question: stem,
        options: q.options.map((o) => o.trim()),
        answer: ans,
        difficulty: q.difficulty || '中',
        explanation: (typeof q.explanation === 'string' && q.explanation.trim())
          ? q.explanation.trim()
          : '請核對正確金鑰並複習本單元課本核心觀念。'
      });
    }
    return valid;
  }

  function shuffleQuestionOptions(q) {
    const tagged = q.options.map((text, idx) => ({ text, isCorrect: idx === q.answer }));
    const mixed = shuffle(tagged);
    return {
      question: q.question,
      options: mixed.map((x) => x.text),
      answer: mixed.findIndex((x) => x.isCorrect),
      difficulty: q.difficulty,
      explanation: q.explanation
    };
  }

  async function loadManifestUnits() {
    if (manifestLoadPromise) return manifestLoadPromise;
    manifestLoadPromise = (async () => {
      manifestUnits = [{ file: 'FAST_DEFAULT', title: '🎯 精選快問快答 (25 題)', label: '精選快問快答' }];
      try {
        const res = await fetch(`../questions/manifest.json?t=${Date.now()}`);
        if (!res.ok) throw new Error('manifest unavailable');
        const data = await res.json();
        if (Array.isArray(data.publishers)) {
          data.publishers.forEach((pub) => {
            if (pub.status === 'placeholder' || !Array.isArray(pub.semesters)) return;
            pub.semesters.forEach((sem) => {
              if (!Array.isArray(sem.units)) return;
              sem.units.forEach((u) => {
                if (!u.file) return;
                const clean = String(u.title || cleanTitle(u.file)).replace(/\[.*?\]\s*/, '');
                manifestUnits.push({
                  file: u.file,
                  title: `[${pub.name.replace('版', '')} ${sem.name}] ${clean}`,
                  label: clean
                });
              });
            });
          });
        }
      } catch (_) {}
      syncUnitSelects();
    })();
    return manifestLoadPromise;
  }

  function syncUnitSelects() {
    const optsHtml = manifestUnits
      .map((u) => `<option value="${escapeAttr(u.file)}">${escapeHtml(u.title)}</option>`)
      .join('');
    ['unitSelect', 'briefingUnitSelect'].forEach((id) => {
      const sel = el(id);
      if (!sel) return;
      sel.innerHTML = optsHtml;
      if (manifestUnits.some((u) => u.file === currentUnitFile)) {
        sel.value = currentUnitFile;
      } else {
        const match = manifestUnits.find((u) => u.file.includes(currentUnitFile));
        if (match) {
          currentUnitFile = match.file;
          sel.value = match.file;
        } else {
          sel.value = 'FAST_DEFAULT';
        }
      }
    });
    const found = manifestUnits.find((u) => u.file === currentUnitFile);
    currentUnitTitle = found ? found.label : cleanTitle(currentUnitFile);
    updateLockedBadges();
  }

  function updateLockedBadges() {
    const unlocked = el('unlockedControls');
    const locked = el('lockedBankBadges');
    const setupBox = el('briefingSetupBox');
    const lockedNote = el('briefingLockedNote');
    const backBtn = el('btnBackLobby');

    if (isLockedDispatch) {
      unlocked?.classList.add('hidden');
      locked?.classList.remove('hidden');
      setupBox?.classList.add('hidden');
      lockedNote?.classList.remove('hidden');
      backBtn?.classList.add('hidden');
      el('lockedUnitBadge').textContent = `🎯 ${currentUnitTitle}`;
      el('lockedCountBadge').textContent = `📝 共 ${targetQCount} 題`;
      el('briefingLockedText').textContent = `🎯 課堂指定單元：${currentUnitTitle}（共 ${targetQCount} 題 · 自動切分 4 道防爆門）`;
    } else {
      unlocked?.classList.remove('hidden');
      locked?.classList.add('hidden');
      setupBox?.classList.remove('hidden');
      lockedNote?.classList.add('hidden');
      backBtn?.classList.remove('hidden');
    }
  }

  async function fetchUnitPool(file) {
    if (!file || file === 'FAST_DEFAULT') return sanitizeQuestions(FALLBACK_BANK);
    if (cachedUnitPools.has(file)) return cachedUnitPools.get(file);
    try {
      const url = file.startsWith('http') ? file : `../questions/${file.replace(/^\.?\//, '')}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('unit fetch failed');
      const data = await res.json();
      const raw = Array.isArray(data) ? data : (data.questions || []);
      const valid = sanitizeQuestions(raw);
      if (valid.length > 0) {
        cachedUnitPools.set(file, valid);
        return valid;
      }
    } catch (_) {}
    return sanitizeQuestions(FALLBACK_BANK);
  }

  function syncCountControlsUI() {
    const presets = ['5', '8', '10', '12', '15', '20', '25'];
    const isPreset = presets.includes(String(targetQCount));
    const sel = el('qCountSelect');
    const inp = el('customQCountInput');
    if (sel && inp) {
      sel.value = isPreset ? String(targetQCount) : 'custom';
      inp.value = String(targetQCount);
      inp.classList.toggle('hidden', isPreset);
    }
    document.querySelectorAll('#countPills .count-pill').forEach((p) => {
      p.classList.toggle('active', Number(p.dataset.count) === targetQCount);
    });
    if (!state.started) {
      el('qProgressBadge').textContent = `📄 01 / ${String(targetQCount).padStart(2, '0')} 題`;
    }
  }

  function showBanner(text, variant = 'normal', dur = 2000) {
    const b = el('sectorBanner');
    if (!b) return;
    b.className = 'sector-banner show';
    if (variant === 'heal') b.classList.add('banner-heal');
    else if (variant === 'alert') b.classList.add('banner-alert');
    b.textContent = text;
    clearTimeout(state.bannerTimer);
    state.bannerTimer = setTimeout(() => {
      b.classList.remove('show');
    }, dur);
  }

  function setRadioStory(text) {
    const r = el('radioStoryText');
    if (r) r.textContent = text;
  }

  function updateECG() {
    const mod = el('ecgModule');
    const txt = el('ecgStatusText');
    const dot = el('vpLiveDot');
    const dist = el('zombieDistBadge');
    mod.classList.remove('status-fine', 'status-caution', 'status-danger');
    dot.classList.remove('caution', 'danger');
    if (dist) dist.classList.remove('dist-fine', 'dist-caution', 'dist-danger');

    if (state.ecgLevel <= 0) {
      mod.classList.add('status-fine');
      txt.textContent = 'FINE';
      if (dist) { dist.classList.add('dist-fine'); dist.textContent = '🧟 18m'; }
      renderer?.setECGState('fine');
    } else if (state.ecgLevel === 1) {
      mod.classList.add('status-caution');
      dot.classList.add('caution');
      txt.textContent = 'CAUTION';
      if (dist) { dist.classList.add('dist-caution'); dist.textContent = '🧟 10m'; }
      renderer?.setECGState('caution');
    } else {
      mod.classList.add('status-danger');
      dot.classList.add('danger');
      txt.textContent = 'DANGER';
      if (dist) { dist.classList.add('dist-danger'); dist.textContent = '🧟 3m!'; }
      renderer?.setECGState('danger');
    }
  }

  function updateScannerUI() {
    el('scannerCount').textContent = String(state.scannerLeft);
    el('scannerBtn').disabled =
      state.phase !== 'play' ||
      state.scannerLeft <= 0 ||
      state.scannerUsedThisQ ||
      state.lockedInput ||
      state.paused;
  }

  function setupDoorFragments() {
    const needed = state.doorPlan[state.doorIndex] || 3;
    const isKeypad = SECTORS[state.doorIndex]?.lockType === 'keypad';
    const cluePool = SECTOR_CLUES[state.doorIndex] || SECTOR_CLUES[0];
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    state.fragmentCodes = Array.from({ length: needed }, (_, idx) => {
      const d = Math.floor(Math.random() * 9) + 1;
      const tail = isKeypad
        ? String(Math.floor(Math.random() * 9) + 1)
        : letters[Math.floor(Math.random() * letters.length)];
      const clue = cluePool[idx % cluePool.length];
      return {
        code: isKeypad ? `${d}` : `${d}${tail}`,
        digit: d,
        status: 'locked',
        clueIcon: clue.icon,
        clueName: clue.name
      };
    });
    renderLockConsole();
  }

  function renderLockConsole() {
    const sector = SECTORS[state.doorIndex] || SECTORS[0];
    el('sectorBadge').textContent = `🚪 ${sector.code} · ${sector.name}`;
    el('vpSectorTag').textContent = sector.tag;

    el('doorsStepper').querySelectorAll('.door-step').forEach((step, idx) => {
      step.classList.remove('active', 'cleared');
      if (idx < state.doorIndex) step.classList.add('cleared');
      else if (idx === state.doorIndex) step.classList.add('active');
    });

    const totalInDoor = state.fragmentCodes.length;
    const doneCount = state.fragmentCodes.filter((f) => f.status !== 'locked').length;
    el('fragProgressText').textContent = `${doneCount}/${totalInDoor}`;
    el('vpBoltStatus').textContent = `🔒 鎖栓 ${doneCount} / ${totalInDoor} 已充電`;

    const slotsEl = el('fragmentSlots');
    slotsEl.innerHTML = '';
    state.fragmentCodes.forEach((frag) => {
      const slot = document.createElement('div');
      slot.className = `frag-slot ${frag.status !== 'locked' ? frag.status : ''}`;
      slot.textContent = frag.status === 'locked' ? '??' : frag.code;
      slotsEl.appendChild(slot);
    });

    // Clue selector pills next to RED-IRIS radio
    const pillsEl = el('cluePillsBar');
    if (pillsEl) {
      pillsEl.innerHTML = '';
      state.fragmentCodes.forEach((frag, idx) => {
        const pill = document.createElement('button');
        pill.type = 'button';
        const isCurrent = idx === state.qInDoor && frag.status === 'locked';
        pill.className = `clue-pill ${isCurrent ? 'active' : ''} ${frag.status !== 'locked' ? frag.status : ''}`;
        pill.textContent = frag.status === 'unlocked'
          ? `✅ ${frag.clueName}`
          : (frag.status === 'patched' ? `⚡ ${frag.clueName}` : `${frag.clueIcon} ${frag.clueName}`);
        pill.disabled = frag.status !== 'locked' || state.lockedInput || state.phase !== 'play';
        pill.addEventListener('click', () => selectClueInDoor(idx));
        pillsEl.appendChild(pill);
      });
    }

    renderer?.setClueNodes(state.fragmentCodes, state.qInDoor);
  }

  function selectClueInDoor(idx) {
    if (state.phase !== 'play' || state.lockedInput || state.paused) return;
    if (!state.fragmentCodes[idx] || state.fragmentCodes[idx].status !== 'locked') return;
    if (idx === state.qInDoor) return;
    sfx.unlock();
    sfx.playClick();
    state.qInDoor = idx;
    state.globalIndex = state.doorStartGlobal + idx;
    const clue = state.fragmentCodes[idx];
    setRadioStory(`「已切換目標至【${clue.clueIcon} ${clue.clueName}】，掃描完成！請破譯機密題目。」`);
    renderLockConsole();
    renderQuestion();
  }

  function updateClearanceBadge() {
    const tier = getClearanceTier(state.maxStreak);
    el('clearanceTierBadge').textContent = `${tier.icon} ${tier.name}`;
    el('streakBadge').textContent = `連勝 ${state.streak}`;
    el('serumBadge').textContent = state.ecgLevel > 0
      ? `💉 抗體回復 ${state.serumProgress}/3`
      : `🛡️ 門鎖穩定`;
  }

  function playDoorTransition(nextDoorIdx, callback) {
    state.phase = 'transition';
    const numStr = String(Math.min(4, nextDoorIdx + 1)).padStart(2, '0');
    el('doorLeftNum').textContent = numStr;
    el('doorRightStatus').textContent = 'UNLOCKING...';
    const bd = el('blastDoors');
    bd.classList.add('active', 'closed');
    bd.classList.remove('unlocked');

    sfx.playDoorUnlock();
    renderer?.triggerDoorOpen();

    setTimeout(() => {
      el('doorRightStatus').textContent = 'ACCESS GRANTED';
      bd.classList.add('unlocked');
      if (callback) callback();
    }, 520);

    setTimeout(() => {
      bd.classList.remove('closed');
    }, 980);

    setTimeout(() => {
      bd.classList.remove('active', 'unlocked');
    }, 1780);
  }

  async function startGame(opts = {}) {
    const isBonus = Boolean(opts.bonus);
    sfx.unlock();
    sfx.playClick();

    const rawPool = await fetchUnitPool(currentUnitFile);
    let sourcePool = rawPool;
    let desiredCount = targetQCount;

    if (isBonus) {
      const hardPool = rawPool.filter((q) => q.difficulty === '中' || q.difficulty === '難');
      sourcePool = hardPool.length >= 6 ? hardPool : rawPool;
      desiredCount = Math.min(10, Math.max(8, targetQCount));
    }

    let pool = shuffle(sourcePool);
    while (pool.length < desiredCount) {
      pool = pool.concat(shuffle(sourcePool));
    }

    state.started = true;
    state.finished = false;
    state.paused = false;
    state.phase = 'play';
    state.questions = pool.slice(0, desiredCount).map(shuffleQuestionOptions);
    state.doorPlan = computeDoorPlan(desiredCount);
    state.doorIndex = 0;
    state.doorStartGlobal = 0;
    state.qInDoor = 0;
    state.globalIndex = 0;
    state.correctCount = 0;
    state.alertCount = 0;
    state.ecgLevel = 0;
    state.streak = 0;
    state.maxStreak = 0;
    state.serumProgress = 0;
    state.scannerLeft = 2;
    state.scannerUsedThisQ = false;
    state.lockedInput = false;
    state.wrongRecords = [];
    state.startTimeMs = Date.now();
    state.pausedAccumMs = 0;
    state.pauseStartMs = 0;

    if (state.activeLockCleanup) {
      state.activeLockCleanup();
      state.activeLockCleanup = null;
    }

    renderer?.setPaused(false);
    renderer?.setSector(0);
    renderer?.preloadOtherSectors();
    renderer?.startLoop();

    setupDoorFragments();
    updateECG();
    updateClearanceBadge();
    setRadioStory(SECTOR_INTRO_LINES[0]);
    renderQuestion();
    showBanner(`🚪 進入 SECTOR 01 · ${SECTORS[0].name}`, 'normal', 2200);
  }

  function renderQuestion() {
    const q = state.questions[state.globalIndex];
    if (!q) {
      finishGame();
      return;
    }

    state.phase = 'play';
    state.lockedInput = false;
    state.scannerUsedThisQ = false;

    const total = state.questions.length;
    const curStr = String(state.globalIndex + 1).padStart(2, '0');
    const totStr = String(total).padStart(2, '0');

    el('qProgressBadge').textContent = `📄 ${curStr} / ${totStr} 題`;
    const activeClue = state.fragmentCodes[state.qInDoor];
    el('qFileId').textContent = activeClue
      ? `${activeClue.clueIcon} ${activeClue.clueName} // ${currentUnitTitle}`
      : `FILE #${curStr} // ${currentUnitTitle}`;
    el('qDiffBadge').textContent = q.difficulty || '標準';
    el('questionText').textContent = q.question;
    updateClearanceBadge();

    if (document.activeElement && document.activeElement.classList?.contains('option-btn')) {
      document.activeElement.blur();
    }
    const grid = el('optionsGrid');
    grid.innerHTML = '';
    q.options.forEach((optText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.dataset.index = String(idx);
      btn.innerHTML = `
        <span class="opt-key">${LABELS[idx]}</span>
        <span class="opt-text">${escapeHtml(optText)}</span>
        <span class="opt-shortcut">${idx + 1}</span>
      `;
      btn.addEventListener('click', () => handleAnswer(idx, btn));
      grid.appendChild(btn);
    });

    updateScannerUI();
  }

  function handleScanner() {
    if (state.phase !== 'play' || state.scannerLeft <= 0 || state.scannerUsedThisQ || state.lockedInput || state.paused) return;
    const q = state.questions[state.globalIndex];
    const buttons = Array.from(el('optionsGrid').querySelectorAll('.option-btn'));
    const wrongBtns = buttons.filter((b) => Number(b.dataset.index) !== q.answer);
    const toEliminate = shuffle(wrongBtns).slice(0, 2);

    state.scannerLeft -= 1;
    state.scannerUsedThisQ = true;
    sfx.unlock();
    sfx.playScanner();

    renderer?.triggerScannerSweep();
    const bar = el('laserScanBar');
    bar.classList.remove('scanning');
    void bar.offsetWidth;
    bar.classList.add('scanning');

    toEliminate.forEach((btn) => {
      btn.classList.add('eliminated');
      btn.disabled = true;
      const stamp = document.createElement('span');
      stamp.className = 'elim-stamp';
      stamp.textContent = '✗ 已排除';
      btn.appendChild(stamp);
    });

    showBanner('🔬 藍光抗體掃描完成：已排除 2 個干擾選項！', 'normal', 2000);
    setRadioStory('「藍光抗體掃描儀發射完畢！已幫你排除 2 個偽裝干擾選項，從剩下 2 項找出正解！」');
    updateScannerUI();
  }

  function handleAnswer(selectedIdx, btnEl) {
    if (state.phase !== 'play' || state.lockedInput || state.paused) return;
    state.lockedInput = true;
    updateScannerUI();

    const q = state.questions[state.globalIndex];
    const buttons = Array.from(el('optionsGrid').querySelectorAll('.option-btn'));
    buttons.forEach((b) => { b.disabled = true; });

    const isCorrect = selectedIdx === q.answer;
    if (isCorrect) {
      btnEl.classList.add('correct');
      state.correctCount += 1;
      state.streak += 1;
      state.maxStreak = Math.max(state.maxStreak, state.streak);
      state.fragmentCodes[state.qInDoor].status = 'unlocked';

      if (state.ecgLevel > 0) {
        state.serumProgress += 1;
        if (state.serumProgress >= 3) {
          state.serumProgress = 0;
          state.ecgLevel = Math.max(0, state.ecgLevel - 1);
          sfx.playHeal();
          renderer?.triggerHealShield();
          updateECG();
          showBanner('💉 抗體穩定血清注入！防爆門警戒降低一級', 'heal', 2200);
          setRadioStory('「太神了！連續 3 題破譯成功，抗體防護罩將喪屍群全部震退，防線穩定一級！」');
        } else {
          sfx.playCorrect(state.streak);
          renderer?.triggerCorrectPulse();
          setRadioStory(`「命中要害！抗體脈衝成功擊退感染體，繼續破譯下一個線索！」`);
        }
      } else {
        state.serumProgress = 0;
        sfx.playCorrect(state.streak);
        renderer?.triggerCorrectPulse();
        setRadioStory(`「漂亮解碼！密碼碎片已充能防爆門鎖栓，繼續前進！」`);
      }

      updateClearanceBadge();
      renderLockConsole();

      setTimeout(() => advanceAfterQuestion(), 680);
    } else {
      btnEl.classList.add('wrong');
      if (buttons[q.answer]) buttons[q.answer].classList.add('correct');

      state.alertCount += 1;
      state.ecgLevel = Math.min(2, state.ecgLevel + 1);
      state.streak = 0;
      state.serumProgress = 0;
      state.fragmentCodes[state.qInDoor].status = 'patched';

      state.wrongRecords.push({
        question: q.question,
        options: q.options,
        answer: q.answer,
        yourAns: `${LABELS[selectedIdx]}. ${q.options[selectedIdx]}`,
        rightAns: `${LABELS[q.answer]}. ${q.options[q.answer]}`,
        explanation: q.explanation
      });

      sfx.playZombieBang();
      renderer?.triggerZombieSlam();
      updateECG();
      updateClearanceBadge();
      renderLockConsole();

      const alarm = el('alarmOverlay');
      alarm.classList.remove('flash');
      void alarm.offsetWidth;
      alarm.classList.add('flash');
      document.body.classList.add('shake-screen');
      setTimeout(() => document.body.classList.remove('shake-screen'), 470);
      showBanner('⚠️ 喪屍撞擊防爆門！請覆寫漏洞修復報告', 'alert', 2200);
      setRadioStory('「糟糕！雷射柵欄被感染體突破逼近！立刻閱讀【緊急漏洞修復報告】並電弧加固！」');

      setTimeout(() => {
        if (state.finished) return;
        clearTimeout(state.bannerTimer);
        el('sectorBanner')?.classList.remove('show');
        state.phase = 'repair';
        el('repairYourAns').textContent = `${LABELS[selectedIdx]}. ${q.options[selectedIdx]}`;
        el('repairRightAns').textContent = `${LABELS[q.answer]}. ${q.options[q.answer]}`;
        el('repairExplanation').textContent = q.explanation;
        el('repairModal').classList.add('active');
      }, 420);
    }
  }

  function advanceAfterQuestion() {
    if (state.finished) return;
    const nextLocal = state.fragmentCodes.findIndex((f) => f.status === 'locked');
    if (nextLocal === -1) {
      setRadioStory('「本區密碼碎片已全數集齊！後方喪屍快到了，立刻親手解開防爆門！」');
      openDoorUnlockGame(state.doorIndex);
    } else {
      state.qInDoor = nextLocal;
      state.globalIndex = state.doorStartGlobal + nextLocal;
      renderLockConsole();
      renderQuestion();
    }
  }

  function openDoorUnlockGame(doorIdx) {
    state.phase = 'unlock';
    const totalDoors = state.doorPlan.length;
    const isFinalDoor = doorIdx >= totalDoors - 1;
    const visualIdx = isFinalDoor ? 3 : doorIdx;
    const sector = SECTORS[visualIdx] || SECTORS[0];

    el('unlockSectorTag').textContent = `${sector.code} // UNLOCK READY`;
    el('unlockTitle').textContent = sector.title;
    el('unlockHint').textContent = sector.hint;
    el('unlockStage').innerHTML = '';

    if (state.activeLockCleanup) {
      state.activeLockCleanup();
      state.activeLockCleanup = null;
    }

    const onUnlocked = () => {
      if (state.activeLockCleanup) {
        state.activeLockCleanup();
        state.activeLockCleanup = null;
      }
      el('unlockModal').classList.remove('active');

      // 先在舞台播放 NOVA 衝刺衝進防爆門（或逃生列車）的動態動畫，再接雙開門轉場！
      if (isFinalDoor) {
        setRadioStory('「最終氣閘開啟！NOVA 快衝上地下磁浮逃生列車！！」');
        renderer?.playEscapeSprint(() => playDoorTransition(3, () => finishGame()));
      } else {
        const nextIdx = doorIdx + 1;
        setRadioStory(`「防爆門打開了！快衝進 ${SECTORS[nextIdx].name}，甩開喪屍群！」`);
        renderer?.playEscapeSprint(() => {
          playDoorTransition(nextIdx, () => {
            state.doorStartGlobal += state.doorPlan[state.doorIndex] || 0;
            state.doorIndex = nextIdx;
            state.qInDoor = 0;
            state.globalIndex = state.doorStartGlobal;
            renderer?.setSector(nextIdx);
            setupDoorFragments();
            setRadioStory(SECTOR_INTRO_LINES[nextIdx] || SECTOR_INTRO_LINES[0]);
            renderQuestion();
            showBanner(`🚪 進入 ${SECTORS[nextIdx].code} · ${SECTORS[nextIdx].name}`, 'normal', 2200);
          });
        });
      }
    };

    if (sector.lockType === 'keypad') buildKeypadLock(onUnlocked);
    else if (sector.lockType === 'lever') buildLeverLock(onUnlocked);
    else if (sector.lockType === 'dial') buildDialLock(onUnlocked);
    else buildBiometricLock(onUnlocked);

    el('unlockModal').classList.add('active');
  }

  function buildKeypadLock(onUnlocked) {
    const baseDigits = state.fragmentCodes.map((f) => f.digit);
    const targetCode = [];
    for (let i = 0; i < 4; i++) {
      targetCode.push(baseDigits[i % baseDigits.length] || (Math.floor(Math.random() * 9) + 1));
    }
    let step = 0;
    let done = false;

    const targetRow = document.createElement('div');
    targetRow.className = 'keypad-target';
    const digitEls = targetCode.map((num) => {
      const d = document.createElement('div');
      d.className = 'kp-digit';
      d.textContent = String(num);
      targetRow.appendChild(d);
      return d;
    });

    const grid = document.createElement('div');
    grid.className = 'keypad-grid';
    const btns = [];

    const highlightNext = () => {
      btns.forEach((b) => b.classList.remove('glow-hint'));
      if (step < targetCode.length) {
        const nextBtn = btns[targetCode[step] - 1];
        if (nextBtn) nextBtn.classList.add('glow-hint');
      }
    };

    const pressDigit = (n) => {
      if (done) return;
      if (n === targetCode[step]) {
        sfx.tone(660 + step * 140, 0.09, 'triangle', 0.13);
        digitEls[step].classList.add('entered');
        step += 1;
        highlightNext();
        if (step === targetCode.length) {
          done = true;
          setTimeout(onUnlocked, 260);
        }
      } else {
        sfx.tone(180, 0.14, 'sawtooth', 0.12);
        digitEls.forEach((d) => { d.classList.remove('entered'); d.classList.add('error'); });
        setTimeout(() => digitEls.forEach((d) => d.classList.remove('error')), 260);
        step = 0;
        highlightNext();
      }
    };

    for (let n = 1; n <= 9; n++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kp-btn';
      btn.textContent = String(n);
      btn.addEventListener('click', () => pressDigit(n));
      btns.push(btn);
      grid.appendChild(btn);
    }

    const onKey = (e) => {
      if (state.paused) return;
      if (/^[1-9]$/.test(e.key)) {
        e.preventDefault();
        pressDigit(Number(e.key));
      }
    };
    window.addEventListener('keydown', onKey);
    state.activeLockCleanup = () => window.removeEventListener('keydown', onKey);

    highlightNext();
    el('unlockStage').append(targetRow, grid);
  }

  function buildLeverLock(onUnlocked) {
    const psiEl = document.createElement('div');
    psiEl.className = 'lever-psi';
    psiEl.textContent = 'HYDRAULIC PRESSURE // 0%';

    const track = document.createElement('div');
    track.className = 'lever-track';
    track.innerHTML = `
      <div class="lever-fill" id="leverFill"></div>
      <div class="lever-label">向右拖曳釋放安全栓 ➔➔➔</div>
      <div class="lever-knob" id="leverKnob" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">➔</div>
    `;

    const hint = document.createElement('div');
    hint.className = 'lever-a11y-hint';
    hint.textContent = '提示：iPad 請單指拖曳紅桿到底；電腦亦可連按方向鍵 →';

    el('unlockStage').append(psiEl, track, hint);

    const fill = track.querySelector('#leverFill');
    const knob = track.querySelector('#leverKnob');
    let dragging = false;
    let done = false;
    let startX = 0;
    let currentPct = 0;

    const getMaxX = () => Math.max(10, track.clientWidth - knob.clientWidth - 14);

    const applyPct = (pct) => {
      currentPct = Math.max(0, Math.min(100, pct));
      const maxX = getMaxX();
      const x = (currentPct / 100) * maxX;
      knob.style.transform = `translateX(${x}px)`;
      knob.setAttribute('aria-valuenow', String(Math.round(currentPct)));
      fill.style.width = `${Math.min(100, currentPct + 12)}%`;
      psiEl.textContent = `HYDRAULIC PRESSURE // ${Math.round(currentPct)}%`;

      if (currentPct >= 88 && !done) {
        done = true;
        dragging = false;
        knob.style.transform = `translateX(${maxX}px)`;
        fill.style.width = '100%';
        psiEl.textContent = 'AIRLOCK SEAL RELEASED // 100%';
        psiEl.style.color = '#6ee7b7';
        sfx.playCorrect(3);
        setTimeout(onUnlocked, 250);
      }
    };

    knob.addEventListener('pointerdown', (e) => {
      if (done) return;
      dragging = true;
      startX = e.clientX - (currentPct / 100) * getMaxX();
      knob.setPointerCapture(e.pointerId);
      sfx.playClick();
    });

    knob.addEventListener('pointermove', (e) => {
      if (!dragging || done) return;
      const pct = ((e.clientX - startX) / getMaxX()) * 100;
      applyPct(pct);
    });

    const resetKnob = () => {
      if (!dragging || done) return;
      dragging = false;
      applyPct(0);
    };

    knob.addEventListener('pointerup', resetKnob);
    knob.addEventListener('pointercancel', resetKnob);

    const onKey = (e) => {
      if (done || state.paused) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        sfx.tone(420 + currentPct * 4, 0.05, 'triangle', 0.08);
        applyPct(currentPct + 25);
      }
    };
    window.addEventListener('keydown', onKey);
    state.activeLockCleanup = () => window.removeEventListener('keydown', onKey);
  }

  function buildDialLock(onUnlocked) {
    const arena = document.createElement('div');
    arena.className = 'dial-arena';
    const angleChoices = [90, 180, 270];
    const angles = [
      angleChoices[Math.floor(Math.random() * 3)],
      angleChoices[Math.floor(Math.random() * 3)],
      angleChoices[Math.floor(Math.random() * 3)]
    ];
    let solved = false;

    angles.forEach((deg, idx) => {
      const unit = document.createElement('div');
      unit.className = 'dial-unit';
      unit.innerHTML = `<div class="dial-pointer">▼</div>`;

      const wheel = document.createElement('button');
      wheel.type = 'button';
      wheel.className = 'dial-wheel';
      wheel.style.transform = `rotate(${deg}deg)`;
      wheel.setAttribute('aria-label', `旋轉鎖芯 ${idx + 1}`);

      const label = document.createElement('span');
      label.className = 'dial-label';
      label.textContent = `LOCK 0${idx + 1}`;

      wheel.addEventListener('click', () => {
        if (solved) return;
        angles[idx] += 90;
        wheel.style.transform = `rotate(${angles[idx]}deg)`;
        const isAligned = angles[idx] % 360 === 0;
        wheel.classList.toggle('aligned', isAligned);
        label.classList.toggle('aligned', isAligned);
        sfx.tone(isAligned ? 880 : 420, 0.08, 'triangle', 0.12);

        if (angles.every((a) => a % 360 === 0)) {
          solved = true;
          sfx.playCorrect(4);
          setTimeout(onUnlocked, 300);
        }
      });

      unit.append(wheel, label);
      arena.appendChild(unit);
    });

    el('unlockStage').appendChild(arena);
  }

  function buildBiometricLock(onUnlocked) {
    const wrap = document.createElement('div');
    wrap.className = 'bio-hold-wrap';
    wrap.innerHTML = `
      <button type="button" class="bio-pad" id="bioPad" aria-label="長按啟動生物辨識">
        <span class="bio-pad-laser" aria-hidden="true"></span>
        <svg class="bio-ring-svg" viewBox="0 0 158 158">
          <circle class="bio-ring-bg" cx="79" cy="79" r="68"></circle>
          <circle class="bio-ring-fill" id="bioRingFill" cx="79" cy="79" r="68"></circle>
        </svg>
        <span class="bio-finger-icon">🧬</span>
      </button>
      <div class="bio-percent" id="bioPercent">按住辨識：0%</div>
    `;
    el('unlockStage').appendChild(wrap);

    const pad = wrap.querySelector('#bioPad');
    const ring = wrap.querySelector('#bioRingFill');
    const pctEl = wrap.querySelector('#bioPercent');
    const circumference = 427;
    const holdDuration = 1350;
    let holding = false;
    let done = false;
    let startTime = 0;
    let rafId = null;

    const tick = (now) => {
      if (!holding || done) return;
      const progress = Math.min(1, (now - startTime) / holdDuration);
      ring.style.strokeDashoffset = String(circumference * (1 - progress));
      pctEl.textContent = `生物辨識授權中：${Math.round(progress * 100)}%`;

      if (progress >= 1) {
        done = true;
        holding = false;
        pad.classList.remove('scanning');
        pctEl.textContent = 'AUTHORIZATION CONFIRMED // 100%';
        pctEl.style.color = '#6ee7b7';
        sfx.playCorrect(5);
        setTimeout(onUnlocked, 280);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    const startHold = (e) => {
      if (e && e.cancelable) e.preventDefault();
      if (done || holding) return;
      holding = true;
      startTime = performance.now();
      pad.classList.add('scanning');
      sfx.tone(360, 0.3, 'sine', 0.1, 0, 720);
      rafId = requestAnimationFrame(tick);
    };

    const stopHold = () => {
      if (done) return;
      holding = false;
      pad.classList.remove('scanning');
      if (rafId) cancelAnimationFrame(rafId);
      ring.style.strokeDashoffset = String(circumference);
      pctEl.textContent = '按住辨識：0%';
    };

    pad.addEventListener('pointerdown', startHold);
    pad.addEventListener('pointerup', stopHold);
    pad.addEventListener('pointerleave', stopHold);
    pad.addEventListener('pointercancel', stopHold);

    const onKeyDown = (e) => {
      if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !state.paused) {
        startHold(e);
      }
    };
    const onKeyUp = (e) => {
      if (e.code === 'Space' || e.code === 'Enter') stopHold();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    state.activeLockCleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }

  function populateReportModal(showReplay = false) {
    const total = Math.max(1, state.questions.length);
    const acc = Math.round((state.correctCount / total) * 100);
    const tier = getClearanceTier(state.maxStreak);

    let rank = 'B';
    if (acc === 100) rank = 'SS';
    else if (acc >= 85) rank = 'S';
    else if (acc >= 70) rank = 'A';

    el('reportStatsGrid').innerHTML = `
      <div class="rep-stat"><span>任務評級</span><strong>${rank} 級</strong></div>
      <div class="rep-stat"><span>解碼準確率</span><strong>${acc}%</strong></div>
      <div class="rep-stat"><span>喪屍撞門警報</span><strong>${state.alertCount} 次</strong></div>
      <div class="rep-stat"><span>最高連勝</span><strong>${state.maxStreak}</strong></div>
      <div class="rep-stat"><span>答對 / 總題數</span><strong>${state.correctCount} / ${total}</strong></div>
      <div class="rep-stat"><span>最高權限</span><strong>${tier.icon} ${tier.name}</strong></div>
      <div class="rep-stat"><span>藍光掃描剩餘</span><strong>${state.scannerLeft} / 2</strong></div>
      <div class="rep-stat"><span>通關狀態</span><strong>${state.finished ? '✅ 已逃脫' : '進行中'}</strong></div>
    `;

    const list = el('reportMistakesList');
    if (state.wrongRecords.length === 0) {
      list.innerHTML = `<div class="mistake-empty">🛡️ 本次行動零警報失誤，所有生物機密檔案皆一次完美破譯！</div>`;
    } else {
      list.innerHTML = state.wrongRecords.map((m, i) => `
        <div class="mistake-card">
          <strong>${i + 1}. ${escapeHtml(m.question)}</strong>
          <div class="m-ans">✅ 正確金鑰：${escapeHtml(m.rightAns)}（你選：${escapeHtml(m.yourAns)}）</div>
          <div class="m-exp">解析：${escapeHtml(m.explanation)}</div>
        </div>
      `).join('');
    }
    el('btnReplayFromReport').classList.toggle('hidden', !showReplay);
  }

  function finishGame() {
    state.phase = 'finished';
    state.finished = true;
    state.lockedInput = true;
    renderer?.stopLoop();
    sfx.playVictory();

    const total = Math.max(1, state.questions.length);
    const acc = Math.round((state.correctCount / total) * 100);
    const tier = getClearanceTier(state.maxStreak);
    const durationStr = formatDuration(Date.now() - state.startTimeMs - state.pausedAccumMs);
    const keywords = Array.from(new Set(state.wrongRecords.map((m) => m.options[m.answer]).filter(Boolean))).slice(0, 5);

    populateReportModal(true);

    if (typeof window.showScoreSubmitModal === 'function') {
      window.showScoreSubmitModal({
        theme: 'scifi',
        gameIcon: '🧪',
        gameTitle: GAME_TITLE,
        gameId: GAME_ID,
        score: acc,
        scoreDisplay: `${acc} 分（${tier.icon} ${tier.name} · 警報 ${state.alertCount} 次）`,
        duration: durationStr,
        accuracy: `${state.correctCount}/${total} (${acc}%)`,
        errorCount: state.wrongRecords.length,
        keywords,
        onBonusChallenge: () => {
          el('reportModal').classList.remove('active');
          startGame({ bonus: true });
        },
        onRetry: () => {
          el('reportModal').classList.remove('active');
          startGame({ bonus: false });
        }
      });
    } else {
      el('reportModal').classList.add('active');
    }
  }

  function togglePause() {
    if (!state.started || state.finished || state.phase === 'unlock' || state.phase === 'transition') return;
    state.paused = !state.paused;
    renderer?.setPaused(state.paused);
    if (state.paused) {
      state.pauseStartMs = Date.now();
      el('teacherPauseModal').classList.add('active');
    } else {
      if (state.pauseStartMs) {
        state.pausedAccumMs += Date.now() - state.pauseStartMs;
        state.pauseStartMs = 0;
      }
      el('teacherPauseModal').classList.remove('active');
    }
    updateScannerUI();
  }

  function bindEvents() {
    document.querySelectorAll('#countPills .count-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        sfx.unlock();
        sfx.playClick();
        targetQCount = clampCount(pill.dataset.count);
        syncCountControlsUI();
      });
    });

    el('briefingUnitSelect').addEventListener('change', (e) => {
      currentUnitFile = e.target.value;
      el('unitSelect').value = currentUnitFile;
      const found = manifestUnits.find((u) => u.file === currentUnitFile);
      currentUnitTitle = found ? found.label : cleanTitle(currentUnitFile);
    });

    el('unitSelect').addEventListener('change', (e) => {
      if (isLockedDispatch) return;
      currentUnitFile = e.target.value;
      el('briefingUnitSelect').value = currentUnitFile;
      const found = manifestUnits.find((u) => u.file === currentUnitFile);
      currentUnitTitle = found ? found.label : cleanTitle(currentUnitFile);
      if (state.started && !state.finished) startGame({ bonus: false });
    });

    el('qCountSelect').addEventListener('change', (e) => {
      if (isLockedDispatch) return;
      if (e.target.value === 'custom') {
        el('customQCountInput').classList.remove('hidden');
        targetQCount = clampCount(el('customQCountInput').value);
      } else {
        targetQCount = clampCount(e.target.value);
        syncCountControlsUI();
        if (state.started && !state.finished) startGame({ bonus: false });
      }
    });

    el('customQCountInput').addEventListener('change', (e) => {
      if (isLockedDispatch) return;
      targetQCount = clampCount(e.target.value);
      syncCountControlsUI();
      if (state.started && !state.finished) startGame({ bonus: false });
    });

    el('btnLaunchGame').addEventListener('click', () => {
      el('briefingModal').classList.remove('active');
      el('btnCloseBriefing').classList.remove('hidden');
      startGame({ bonus: false });
    });

    el('btnCloseBriefing').addEventListener('click', () => {
      el('briefingModal').classList.remove('active');
    });

    el('scannerBtn').addEventListener('click', handleScanner);

    el('confirmRepairBtn').addEventListener('click', () => {
      sfx.unlock();
      sfx.playWeld();
      el('repairModal').classList.remove('active');
      renderer?.triggerWeldRepair();
      advanceAfterQuestion();
    });

    el('btnHelp').addEventListener('click', () => {
      el('btnCloseBriefing').classList.toggle('hidden', !state.started);
      el('briefingModal').classList.add('active');
    });

    el('btnReport').addEventListener('click', () => {
      populateReportModal(state.finished);
      el('reportModal').classList.add('active');
    });

    el('btnCloseReport').addEventListener('click', () => el('reportModal').classList.remove('active'));

    el('btnReplayFromReport').addEventListener('click', () => {
      el('reportModal').classList.remove('active');
      startGame({ bonus: false });
    });

    el('btnPause').addEventListener('click', togglePause);
    el('btnResumeGame').addEventListener('click', togglePause);

    el('btnSound').addEventListener('click', () => {
      sfx.unlock();
      sfx.toggle();
      el('btnSound').textContent = sfx.muted ? '🔇' : '🔊';
      if (!sfx.muted) sfx.playClick();
    });

    window.addEventListener('keydown', (e) => {
      if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
      if (e.repeat) return;

      if (e.code === 'Space' && state.started && !state.finished && state.phase !== 'unlock' && state.phase !== 'transition') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (state.paused || state.phase !== 'play' || state.lockedInput) return;

      const key = String(e.key || '').toLowerCase();
      if (key === 's') {
        handleScanner();
        return;
      }
      const idx = KEY_TO_IDX[key];
      if (idx !== undefined) {
        const btn = el('optionsGrid').querySelector(`.option-btn[data-index="${idx}"]`);
        if (btn && !btn.disabled && !btn.classList.contains('eliminated')) {
          btn.click();
        }
      }
    });
  }

  window.addEventListener('biogame:start', async (e) => {
    const detail = (e && e.detail) ? e.detail : {};
    if (detail.isTeacherPreview) {
      el('studentBadge').textContent = '👩‍🏫 教師預覽模式（自由選題・不登錄成績）';
      document.body.classList.add('has-preview-banner');
      setTimeout(() => {
        const banner = document.getElementById('bgsTeacherPreviewBanner');
        if (banner) {
          banner.querySelector('button')?.addEventListener('click', () => {
            document.body.classList.remove('has-preview-banner');
          }, { once: true });
        }
      }, 200);
    } else if (detail.name) {
      const clsDisp = String(detail.class || '').replace(/^七([甲乙丙])$/, '7$1');
      el('studentBadge').textContent = `🎒 ${clsDisp} · ${detail.seat} ${detail.name}`;
    }

    if (!urlUnit && detail.unit && detail.unit !== currentUnitFile) {
      currentUnitFile = detail.unit;
    }

    await loadManifestUnits();
    syncCountControlsUI();
    el('briefingModal').classList.add('active');
  });

  window.addEventListener('DOMContentLoaded', async () => {
    renderer = new window.BioHiveRenderer(el('hiveCanvas'), {
      onSelectHotspot: (idx) => selectClueInDoor(idx)
    });
    bindEvents();
    await loadManifestUnits();
    syncCountControlsUI();
  });
})();

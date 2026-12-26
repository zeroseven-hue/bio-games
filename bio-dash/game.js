/**
 * 血管極速衝刺：微觀奈米大作戰 — 核心遊戲邏輯引擎 (game.js)
 * 遵循專案 01（大廳一 bio-games）共用題庫與外殼沙盒隔離標準：
 *  - 動態載入 ../questions/manifest.json ＋ 25 題內建精選生物題庫備援
 *  - 支援 ?unit= / ?file= / ?qcount= / ?timer=off / ?preview=teacher / ?student=1
 *  - 接聽 biogame:start 唯一入口（開局前完全凍結），完賽呼叫 showScoreSubmitModal
 *  - 5 段連擊艦體進化 ＋ 雙底盤選擇 ＋ 黃金血漿狂熱衝刺潮 ＋ 微觀超頻武裝三選一
 *  - 空白鍵教師一鍵緊急暫停、白血球維修解析鷹架、完賽 Top 3 錯題重衝覆盤＋雙成就勳章
 */
(function () {
  'use strict';

  const GAME_TITLE = '🫀 血管極速衝刺：微觀奈米大作戰';
  const GAME_ID = 'bio-dash';
  const QUESTION_TIME_NORMAL = 28;
  const QUESTION_TIME_SLOW = 38;
  const QUICK_BOOST_SEC_BASE = 8;
  const FEVER_DURATION_SEC = 4.5;
  const DEFAULT_Q_COUNT = 10;
  const LABELS = ['A', 'B', 'C', 'D'];

  function extractOptionKeywords(options) {
    if (!Array.isArray(options) || options.length === 0) return [];
    const cleaned = options.map((o) => String(o || '').replace(/\s+/g, '').trim());
    const MAX_LEN = 9;

    const pairRegex = /[\d.]+\s*[×xX%℃°]/g;
    const pairs = cleaned.map((s) => (s.match(pairRegex) || []));
    if (pairs.every((m) => m.length >= 2)) {
      const joined = pairs.map((m) => m.slice(0, 2).join('＋'));
      if (new Set(joined).size === joined.length) return joined;
    }

    let sharedPre = '';
    for (let i = 0; i < cleaned[0].length; i++) {
      const ch = cleaned[0][i];
      if (cleaned.every((s) => s[i] === ch)) sharedPre += ch;
      else break;
    }
    let sharedSuf = '';
    for (let i = 1; i <= cleaned[0].length; i++) {
      const ch = cleaned[0][cleaned[0].length - i];
      if (cleaned.every((s) => s.length >= i && s[s.length - i] === ch)) sharedSuf = ch + sharedSuf;
      else break;
    }

    const negRe = /(不|無|未|非|缺乏|沒有|永遠|絕對|唯一|僅|只|減半|增加|減少|擴張|收縮)/;
    const numRe = /(\d+[×xX%℃°nN/]*|ATP|DNA|RNA|CO2|O2|pH|AA|Aa|aa)/;

    const smartTrim = (str, maxLen = MAX_LEN) => {
      const s = String(str || '').replace(/^[，。、；：,.;:]+|[，。、；：,.;:]+$/g, '');
      return s.length <= maxLen ? s : s.slice(0, maxLen - 1) + '…';
    };

    const labels = cleaned.map((raw, idx) => {
      if (raw.length <= MAX_LEN) return raw;
      const quoteMatch = raw.match(/[「『]([^」』]{2,8})[」』]/);
      if (quoteMatch && !cleaned.every((o) => o.includes(quoteMatch[0]))) return quoteMatch[1];

      let core = raw;
      if (sharedPre.length >= 3 && !negRe.test(sharedPre.slice(-2))) core = core.slice(sharedPre.length);
      if (sharedSuf.length >= 3 && core.length - sharedSuf.length >= 3) core = core.slice(0, core.length - sharedSuf.length);
      if (core.length < 2) core = raw;

      const clauses = core.split(/[，。；、！？,.;!?]/).map((c) => c.trim()).filter((c) => c.length >= 2);
      if (clauses.length > 1) {
        let best = clauses[0];
        let bestScore = -1;
        for (const cl of clauses) {
          let sc = 0;
          if (negRe.test(cl)) sc += 5;
          if (numRe.test(cl)) sc += 4;
          const dupCount = cleaned.filter((o, j) => j !== idx && o.includes(cl)).length;
          sc += (3 - dupCount) * 3;
          if (cl.length >= 3 && cl.length <= MAX_LEN) sc += 2;
          if (sc > bestScore) { bestScore = sc; best = cl; }
        }
        core = best;
      }
      return smartTrim(core, MAX_LEN);
    });

    const seen = new Map();
    labels.forEach((l, i) => {
      if (!seen.has(l)) seen.set(l, []);
      seen.get(l).push(i);
    });
    for (const [, idxs] of seen.entries()) {
      if (idxs.length <= 1) continue;
      for (const i of idxs) {
        let firstDiff = 0;
        for (const j of idxs) {
          if (i === j) continue;
          let k = 0;
          while (k < cleaned[i].length && k < cleaned[j].length && cleaned[i][k] === cleaned[j][k]) k++;
          firstDiff = Math.max(firstDiff, k);
        }
        const start = Math.max(0, firstDiff - 2);
        const chunk = cleaned[i].slice(start, start + MAX_LEN - 1);
        if (chunk.length >= 2) labels[i] = (start > 0 ? '…' : '') + chunk;
      }
    }
    return labels;
  }

  // 25 題精選國中生物核心試題（FAST_DEFAULT / 離線備援）
  const FAST_BIOLOGY_QUESTIONS = [
    { question: '人體血液中負責攜帶氧氣的血球是？', options: ['紅血球', '白血球', '血小板', '淋巴球'], answer: 0, difficulty: '易', explanation: '紅血球富含血紅素，專門將肺部的氧氣運送到全身細胞。' },
    { question: '人體血管中，管壁最薄、僅由單層細胞構成，利於物質交換的是？', options: ['微血管', '動脈', '靜脈', '主動脈'], answer: 0, difficulty: '易', explanation: '微血管管壁僅一層細胞厚且血流最慢，最適合氣體與養分交換。' },
    { question: '人體心臟的四個腔室中，肌肉壁最厚、負責將充氧血送往全身的是？', options: ['左心室', '右心室', '左心房', '右心房'], answer: 0, difficulty: '中', explanation: '左心室須將血液壓送至主動脈並流遍全身，因此心肌壁最厚。' },
    { question: '防止靜脈血液逆流、確保血液單向流回心臟的構造是？', options: ['瓣膜', '絨毛', '氣孔', '纖毛'], answer: 0, difficulty: '易', explanation: '靜脈內與心臟內具有瓣膜，可防止血液倒流。' },
    { question: '下列哪一種血球具有細胞核，並能進行吞噬作用以抵禦病菌？', options: ['白血球', '成熟紅血球', '血小板', '血漿'], answer: 0, difficulty: '易', explanation: '白血球具細胞核且能變形穿出微血管壁，負責吞噬病原體。' },
    { question: '受傷流血時，主要協助血液凝固、減少失血的血液成分是？', options: ['血小板', '紅血球', '白血球', '抗體'], answer: 0, difficulty: '易', explanation: '血小板在傷口處破裂釋放物質，啟動凝血反應形成血栓止血。' },
    { question: '細胞內進行呼吸作用、產生能量（ATP）的主要胞器是？', options: ['粒線體', '葉綠體', '液泡', '細胞壁'], answer: 0, difficulty: '易', explanation: '粒線體被稱為細胞的發電廠，分解養分釋放能量供生命活動使用。' },
    { question: '將紅血球放入「濃食鹽水」中會發生什麼現象？', options: ['失水萎縮皺縮', '吸水膨脹破裂', '體積維持不變', '進行減數分裂'], answer: 0, difficulty: '中', explanation: '濃食鹽水濃度高於細胞質，水分經滲透作用往外流失導致萎縮。' },
    { question: '使用複式顯微鏡觀察時，若視野太暗，應該優先調整哪個構造？', options: ['光圈或反光鏡', '粗調節輪', '細調節輪', '旋轉盤'], answer: 0, difficulty: '易', explanation: '光圈可改變通光孔大小，凹面反光鏡可聚光，皆能增加視野亮度。' },
    { question: '在複式顯微鏡下觀察字母「b」，看到的影像會是什麼？', options: ['q', 'd', 'p', 'b'], answer: 0, difficulty: '易', explanation: '複式顯微鏡成像上下顛倒、左右相反，旋轉 180° 即為 q。' },
    { question: '植物細胞與動物細胞相比，植物細胞特有且負責支撐保護的構造是？', options: ['細胞壁', '細胞膜', '細胞核', '粒線體'], answer: 0, difficulty: '易', explanation: '細胞壁主要由纖維素構成，位於植物細胞最外層，具支撐保護功能。' },
    { question: '酵素（酶）的化學成分主要屬於哪一類養分？', options: ['蛋白質', '醣類', '脂質', '維生素'], answer: 0, difficulty: '易', explanation: '絕大多數酵素由蛋白質組成，高溫會使其變性而失去活性。' },
    { question: '人體口腔中的唾液澱粉酶，最適合在什麼酸鹼環境下發揮作用？', options: ['中性附近（pH 7）', '強酸性', '強鹼性', '沸水環境'], answer: 0, difficulty: '易', explanation: '唾液澱粉酶在中性與接近體溫 37°C 環境下活性最佳。' },
    { question: '人體消化系統中，同時具有「消化」與「吸收大部分養分」功能的器官是？', options: ['小腸', '胃', '大腸', '食道'], answer: 0, difficulty: '易', explanation: '小腸具多種消化液且內壁佈滿絨毛，大大增加吸收表面積。' },
    { question: '膽汁由哪一個器官製造，並儲存在哪裡？', options: ['肝臟製造、膽囊儲存', '膽囊製造、肝臟儲存', '胰臟製造、小腸儲存', '胃腺製造、膽囊儲存'], answer: 0, difficulty: '中', explanation: '肝臟製造膽汁送至膽囊濃縮儲存，可將脂質乳化成小油滴。' },
    { question: '植物體內負責將根部吸收的水分與礦物質向上運輸的構造是？', options: ['木質部', '韌皮部', '氣孔', '形成層'], answer: 0, difficulty: '易', explanation: '木質部由下往上運輸水分與礦物質；韌皮部負責雙向運輸養分。' },
    { question: '光合作用的第一階段（光反應）主要是利用光能做什麼？', options: ['分解水並釋放氧氣', '直接合成澱粉', '吸收土壤礦物質', '將葡萄糖轉為脂肪'], answer: 0, difficulty: '中', explanation: '光反應在葉綠體中分解水分子釋放氧氣，並產生能量供碳反應使用。' },
    { question: '人體呼吸時，氣體在肺泡與微血管之間進行交換的原理是？', options: ['擴散作用', '滲透作用', '主動運輸', '酵素催化'], answer: 0, difficulty: '易', explanation: '氧氣與二氧化碳皆由高濃度往低濃度進行自然擴散。' },
    { question: '「手碰到滾燙茶壺立刻縮回」的反射動作，其控制中樞位於？', options: ['脊髓', '大腦', '小腦', '腦幹'], answer: 0, difficulty: '易', explanation: '四肢反射動作由脊髓直接下令完成，能以最快速度避開危險。' },
    { question: '維持人體呼吸、心跳與吞嚥等基本生命現象的中樞位於？', options: ['腦幹', '大腦', '小腦', '脊髓'], answer: 0, difficulty: '易', explanation: '腦幹被稱為生命中樞，掌控呼吸頻率、心跳與血壓等重要反射。' },
    { question: '當人體血糖濃度過高時，胰島會分泌哪一種激素來降低血糖？', options: ['胰島素', '升糖素', '腎上腺素', '甲狀腺素'], answer: 0, difficulty: '易', explanation: '胰島素促進細胞吸收葡萄糖並轉存肝糖，使血糖降回正常範圍。' },
    { question: '人體「天熱時」維持體溫恆定的正常生理反應是？', options: ['流汗增加、微血管擴張', '顫抖產熱、血管收縮', '停止排汗、食慾大增', '心跳減慢、豎毛肌收縮'], answer: 0, difficulty: '中', explanation: '炎熱時皮膚微血管擴張散熱，並靠汗液蒸發帶走熱量。' },
    { question: '生物體行減數分裂後，產生的配子染色體數目會變成原來的多少？', options: ['一半（1n）', '維持不變（2n）', '變成兩倍（4n）', '變成四倍（8n）'], answer: 0, difficulty: '中', explanation: '減數分裂經一次複製、兩次分裂，使配子染色體減半以維持物種恆定。' },
    { question: '人類捲舌（A）為顯性，Aa × Aa 的子代出現不捲舌（aa）的機率是？', options: ['1/4（25%）', '1/2（50%）', '3/4（75%）', '0%'], answer: 0, difficulty: '中', explanation: 'Aa × Aa 產生 AA：Aa：aa ＝ 1：2：1，故 aa 佔 1/4。' },
    { question: '人體排出代謝廢物「尿素」最主要的器官是？', options: ['腎臟', '肝臟', '肺臟', '心臟'], answer: 0, difficulty: '易', explanation: '肝臟將氨轉變為毒性較低的尿素，再由腎臟過濾形成尿液排出。' }
  ];

  const SKILL_CATALOG = [
    { id: 'shield', icon: '🛡️', name: '血小板凝血盾', tag: '防護流', desc: '立即獲得 1 層凝血護盾，抵擋一次誤撞閉鎖閘門（不中斷連擊外觀）！' },
    { id: 'focus', icon: '⏳', name: '神經髓鞘凝神', tag: '穩健流', desc: '立即補充 2 次慢動作神經凝神，從容看清基因閘門關鍵字！' },
    { id: 'magnet', icon: '🧲', name: '載體蛋白磁場', tag: '收集流', desc: '自動擴大磁場吸取鄰近車道 ⚡ATP 晶核，並提升收集積分！' },
    { id: 'engine', icon: '⚡', name: '粒線體超頻引擎', tag: '疾風流', desc: '疾風超頻速答窗口延長 3 秒，並額外提升氮氣衝破加分！' }
  ];

  // Web Audio 科幻脈衝合成音效引擎
  class DashAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }
    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    }
    tone(freq, endFreq, dur, type = 'sine', vol = 0.11, delay = 0) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
    playLaneSwitch() { this.tone(420, 660, 0.055, 'triangle', 0.075); }
    playBoost() { this.tone(190, 880, 0.22, 'sawtooth', 0.09); }
    playPickup(isFever) {
      this.tone(740, 1080, 0.08, 'sine', 0.095);
      if (isFever) this.tone(1080, 1480, 0.1, 'triangle', 0.08, 0.045);
    }
    playGood(combo) {
      const notes = combo >= 5 ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
      notes.forEach((f, i) => this.tone(f, f * 1.02, 0.19, 'sine', 0.11, i * 0.04));
    }
    playWrong(shielded) {
      if (shielded) {
        this.tone(540, 840, 0.16, 'sine', 0.11);
      } else {
        this.tone(190, 68, 0.26, 'sawtooth', 0.11);
        this.tone(125, 52, 0.28, 'triangle', 0.12, 0.05);
      }
    }
    playFocus() {
      [783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, f * 0.94, 0.2, 'sine', 0.085, i * 0.04));
    }
    playVictory() {
      [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5].forEach((f, i) => this.tone(f, f, 0.22, 'triangle', 0.12, i * 0.07));
    }
  }

  // URL 參數解析
  const urlParams = new URLSearchParams(window.location.search);
  const urlUnit = urlParams.get('unit') || urlParams.get('file') || '';
  const urlQCount = parseInt(urlParams.get('qcount') || '', 10);
  const isTeacherPreview = urlParams.get('preview') === 'teacher' && urlParams.get('student') !== '1';
  const isLockedDispatch = !isTeacherPreview && (!!urlUnit || urlParams.get('student') === '1');
  const timerOff = urlParams.get('timer') === 'off';

  const sfx = new DashAudio();
  const el = (id) => document.getElementById(id);

  let renderer = null;
  let manifestUnits = [];
  let currentUnitFile = urlUnit || 'FAST_DEFAULT';
  let currentUnitTitle = '精選快問快答';
  let targetQCount = Number.isFinite(urlQCount) && urlQCount >= 3 && urlQCount <= 50 ? urlQCount : DEFAULT_Q_COUNT;
  let selectedSpeed = 'normal';
  let selectedChassis = 'rbc';
  const cachedUnitPools = new Map();

  const state = {
    started: false,
    finished: false,
    paused: false,
    phase: 'idle', // idle | play | committing | explain | fever | draft | retry | awards | finished
    pool: [],
    questions: [],
    qIndex: 0,
    totalQ: DEFAULT_Q_COUNT,
    shields: 4,
    focusCharges: 1,
    combo: 0,
    maxCombo: 0,
    correctSinceFever: 0,
    atpCount: 0,
    score: 0,
    firstTryCorrect: 0,
    skills: {},
    mistakes: [],
    retryList: [],
    retryIndex: 0,
    recovered: 0,
    startTimeMs: 0,
    pausedAccumMs: 0,
    pauseStartMs: 0,
    endMs: 0,
    qTimerLeft: QUESTION_TIME_NORMAL,
    qTimerInterval: null,
    feverLeft: 0,
    feverInterval: null,
    currentQ: null,
    bannerTimer: null,
    pendingTimer: null,
    answeredThisQ: false
  };

  function getQuestionDuration() {
    return selectedSpeed === 'slow' ? QUESTION_TIME_SLOW : QUESTION_TIME_NORMAL;
  }

  function getQuickThreshold() {
    return QUICK_BOOST_SEC_BASE + (state.skills.engine || 0) * 3;
  }

  function getCraftTierFromCombo(combo) {
    if (combo >= 8) return 5;
    if (combo >= 6) return 4;
    if (combo >= 4) return 3;
    if (combo >= 2) return 2;
    return 1;
  }

  function getTierMeta(tier) {
    const map = window.BIODASH_CRAFT_TIERS || {};
    return map[tier] || { name: '微觀見習艇', icon: '🩸' };
  }

  function getBiomeIdxForQuestion(idx, total) {
    const ratio = total > 1 ? idx / total : 0;
    if (ratio < 0.28) return 0;
    if (ratio < 0.54) return 1;
    if (ratio < 0.80) return 2;
    return 3;
  }

  function clampCount(val) {
    const n = parseInt(val, 10);
    return Number.isFinite(n) ? Math.max(3, Math.min(50, n)) : DEFAULT_Q_COUNT;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function cleanTitle(raw) {
    return String(raw || '').replace(/^.*\//, '').replace(/\.json$/i, '').replace(/^bio\d+_/i, '').replace(/_/g, ' ').trim();
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/"/g, '&quot;');
  }

  function formatDuration(ms) {
    const totalSec = Math.max(1, Math.round(ms / 1000));
    return `${String(Math.floor(totalSec / 60)).padStart(2, '0')}:${String(totalSec % 60).padStart(2, '0')}`;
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
          : '請複習本單元的課本核心概念，再次確認正確閘門原因！'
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

  let manifestLoadPromise = null;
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
    const optsHtml = manifestUnits.map((u) => `<option value="${escapeAttr(u.file)}">${escapeHtml(u.title)}</option>`).join('');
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
      el('briefingLockedText').textContent = `🎯 本局指定：${currentUnitTitle}（共 ${targetQCount} 題${timerOff ? ' · 不限時友善模式' : ''}）— 衝破正確基因閘門！`;
    } else {
      unlocked?.classList.remove('hidden');
      locked?.classList.add('hidden');
      setupBox?.classList.remove('hidden');
      lockedNote?.classList.add('hidden');
      backBtn?.classList.remove('hidden');
    }
    el('timerWrap')?.classList.toggle('hidden', timerOff);
  }

  async function fetchUnitPool(file) {
    if (!file || file === 'FAST_DEFAULT') return sanitizeQuestions(FAST_BIOLOGY_QUESTIONS);
    if (cachedUnitPools.has(file)) return cachedUnitPools.get(file);
    try {
      const url = file.startsWith('http') ? file : `../questions/${file.replace(/^\.?\//, '')}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('unit load failed');
      const data = await res.json();
      const raw = Array.isArray(data) ? data : (data.questions || []);
      const valid = sanitizeQuestions(raw);
      if (valid.length > 0) {
        cachedUnitPools.set(file, valid);
        return valid;
      }
    } catch (_) {}
    return sanitizeQuestions(FAST_BIOLOGY_QUESTIONS);
  }

  function showBanner(text, dur = 1900) {
    const b = el('waveBanner');
    if (!b) return;
    b.textContent = text;
    b.classList.add('show');
    clearTimeout(state.bannerTimer);
    state.bannerTimer = setTimeout(() => b.classList.remove('show'), dur);
  }

  function stopTimers() {
    clearInterval(state.qTimerInterval);
    clearInterval(state.feverInterval);
    clearTimeout(state.pendingTimer);
    state.qTimerInterval = null;
    state.feverInterval = null;
    state.pendingTimer = null;
  }

  function updateHUD() {
    const qShown = Math.min(state.qIndex + 1, Math.max(1, state.totalQ));
    el('qProgressBadge').textContent = `🧬 第 ${qShown} / ${state.totalQ} 題`;
    el('qNumberBadge').textContent = `第 ${qShown} / ${state.totalQ} 題`;

    const biomeIdx = getBiomeIdxForQuestion(state.qIndex, state.totalQ);
    const biome = (window.BIODASH_BIOMES || [])[biomeIdx];
    if (biome) el('zoneBadge').textContent = `${biome.icon} ${biome.name.replace(/高速道|交換區|回流峽谷|超頻迴路/g, '')}`;

    const tier = getCraftTierFromCombo(state.combo);
    const tMeta = getTierMeta(tier);
    el('craftTierBadge').textContent = `${tMeta.icon} ${tMeta.name}`;

    const shieldStr = state.shields > 0 ? '🛡️'.repeat(Math.min(6, state.shields)) : '⚠️';
    el('shieldsDisplay').textContent = shieldStr;
    el('comboTrack').dataset.fill = Math.min(3, state.correctSinceFever);
    el('comboDisplay').textContent = `×${state.combo}`;
    el('atpDisplay').textContent = String(state.atpCount);
    el('scoreDisplay').textContent = String(state.score);

    el('focusCountText').textContent = String(state.focusCharges);
    el('btnFocusSlow').disabled = state.phase !== 'play' || state.paused || state.focusCharges <= 0;
    el('btnNitroCommit').disabled = state.phase !== 'play' || state.paused;

    const slots = el('arsenalSlots');
    const entries = Object.entries(state.skills).filter(([, lv]) => lv > 0);
    if (!entries.length) {
      slots.innerHTML = '<span class="arsenal-empty">連對 3 題開狂熱潮＋抽武裝！</span>';
    } else {
      slots.innerHTML = entries.map(([id, lv]) => {
        const sk = SKILL_CATALOG.find((s) => s.id === id);
        return sk ? `<span class="skill-badge">${sk.icon} ${sk.name} Lv.${lv}</span>` : '';
      }).join('');
    }
  }

  function updateTimerUI() {
    if (timerOff) return;
    const total = getQuestionDuration();
    const left = Math.max(0, state.qTimerLeft);
    const elapsed = total - left;
    const pct = Math.max(0, Math.min(100, (left / total) * 100));
    el('timerText').textContent = `${Math.ceil(left)}s`;
    el('timerBarFill').style.width = `${pct}%`;
    const wrap = el('timerWrap');
    wrap.classList.toggle('is-urgent', left <= 6);
    wrap.classList.toggle('is-quick', left > 6 && elapsed <= getQuickThreshold());
    if (state.phase === 'play' && renderer) {
      renderer.setGateProgress(elapsed / total);
    }
  }

  async function prepareAndStartGame({ bonus = false } = {}) {
    stopTimers();
    const pool = await fetchUnitPool(currentUnitFile);
    state.pool = pool;

    let selected;
    if (bonus) {
      const hardPool = pool.filter((q) => q.difficulty === '難' || q.difficulty === '中');
      selected = shuffle(hardPool.length >= 10 ? hardPool : pool).slice(0, Math.min(10, pool.length));
    } else {
      selected = shuffle(pool).slice(0, Math.min(targetQCount, pool.length));
    }

    state.questions = selected;
    state.totalQ = selected.length;
    state.qIndex = 0;
    state.shields = selectedChassis === 'rbc' ? 4 : 3;
    state.focusCharges = 1;
    state.combo = 0;
    state.maxCombo = 0;
    state.correctSinceFever = 0;
    state.atpCount = 0;
    state.score = 0;
    state.firstTryCorrect = 0;
    state.skills = {};
    state.mistakes = [];
    state.started = true;
    state.finished = false;
    state.paused = false;
    state.startTimeMs = Date.now();
    state.pausedAccumMs = 0;
    state.pauseStartMs = 0;
    state.endMs = 0;

    el('feverOverlayBar').classList.add('hidden');
    renderer.setPaused(false);
    renderer.setCraftState({
      chassis: selectedChassis,
      tier: 1,
      hasShield: state.shields > 0,
      hasMagnet: false
    });
    updateHUD();
    enterQuestion();
  }

  function enterQuestion() {
    stopTimers();
    if (state.qIndex >= state.totalQ) {
      startDebrief();
      return;
    }

    const baseQ = state.questions[state.qIndex];
    const q = shuffleQuestionOptions(baseQ);
    state.currentQ = q;
    state.answeredThisQ = false;
    state.phase = 'play';

    const prevBiome = state.qIndex > 0 ? getBiomeIdxForQuestion(state.qIndex - 1, state.totalQ) : -1;
    const biomeIdx = getBiomeIdxForQuestion(state.qIndex, state.totalQ);
    if (biomeIdx !== prevBiome && biomeIdx >= 0) {
      const b = (window.BIODASH_BIOMES || [])[biomeIdx];
      if (b) showBanner(`${b.icon} 進入新區段：${b.name}！`, 2000);
    }

    el('questionText').textContent = q.question;
    el('qDiffBadge').textContent = q.difficulty || '中';

    const grid = el('optionsGrid');
    grid.innerHTML = '';
    q.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.dataset.index = String(i);
      btn.innerHTML = `<span class="opt-letter">${LABELS[i]}</span><span class="opt-text">${escapeHtml(opt)}</span>`;
      btn.addEventListener('pointerenter', () => {
        if (state.phase === 'play' && !state.answeredThisQ) renderer.setAim(i);
      });
      btn.addEventListener('click', () => {
        sfx.unlock();
        submitAnswer(i);
      });
      grid.appendChild(btn);
    });

    const keywords = extractOptionKeywords(q.options);
    renderer.resetForQuestion(keywords, biomeIdx);
    renderer.setCraftState({
      chassis: selectedChassis,
      tier: getCraftTierFromCombo(state.combo),
      hasShield: state.shields > 0,
      hasMagnet: (state.skills.magnet || 0) > 0
    });

    state.qTimerLeft = getQuestionDuration();
    updateTimerUI();
    updateHUD();

    if (!timerOff) {
      state.qTimerInterval = setInterval(() => {
        if (state.paused || state.phase !== 'play') return;
        const step = renderer.isFocusSlow() ? 0.045 : 0.1;
        state.qTimerLeft = Math.max(0, state.qTimerLeft - step);
        updateTimerUI();
        if (state.qTimerLeft <= 0) {
          clearInterval(state.qTimerInterval);
          state.qTimerInterval = null;
          submitAnswer(renderer.getLane());
        }
      }, 100);
    }
  }

  function submitAnswer(idx) {
    if (state.phase !== 'play' || state.paused || state.answeredThisQ || !state.currentQ) return;
    state.answeredThisQ = true;
    state.phase = 'committing';
    stopTimers();

    const safeIdx = Math.max(0, Math.min(3, idx));
    const isCorrect = safeIdx === state.currentQ.answer;
    const buttons = Array.from(el('optionsGrid').children);
    buttons.forEach((b, i) => {
      b.disabled = true;
      b.classList.toggle('is-aimed', i === safeIdx);
    });
    updateHUD();
    renderer.triggerCommitBoost(safeIdx, isCorrect);
  }

  function handleCommitImpact(chosenIdx, isCorrect) {
    const q = state.currentQ;
    if (!q) return;

    const buttons = Array.from(el('optionsGrid').children);
    if (buttons[q.answer]) buttons[q.answer].classList.add('is-correct');
    if (!isCorrect && buttons[chosenIdx]) buttons[chosenIdx].classList.add('is-wrong');

    if (isCorrect) {
      const elapsed = getQuestionDuration() - state.qTimerLeft;
      const isQuick = !timerOff && elapsed <= getQuickThreshold();
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.correctSinceFever += 1;
      state.firstTryCorrect += 1;

      const base = 100 + state.combo * 18;
      const quickBonus = isQuick ? Math.round((45 + (state.skills.engine || 0) * 15) * (selectedChassis === 'nano' ? 1.15 : 1)) : 0;
      state.score += base + quickBonus;

      sfx.playGood(state.combo);
      renderer.setCraftState({
        tier: getCraftTierFromCombo(state.combo),
        hasShield: state.shields > 0
      });
      renderer.triggerImpactFeedback(true, false);
      updateHUD();

      if (state.correctSinceFever >= 3 && state.qIndex + 1 < state.totalQ) {
        state.correctSinceFever = 0;
        state.pendingTimer = setTimeout(() => startFeverPhase(), 620);
      } else {
        state.pendingTimer = setTimeout(() => {
          state.qIndex += 1;
          enterQuestion();
        }, 680);
      }
    } else {
      const shieldBlocked = state.shields > 0;
      if (shieldBlocked) {
        state.shields -= 1;
      }
      state.combo = 0;
      state.correctSinceFever = 0;
      state.mistakes.push({
        qNum: state.qIndex + 1,
        question: q.question,
        chosen: `${LABELS[chosenIdx]}. ${q.options[chosenIdx]}`,
        correctText: `${LABELS[q.answer]}. ${q.options[q.answer]}`,
        explanation: q.explanation
      });

      sfx.playWrong(shieldBlocked);
      renderer.setCraftState({
        tier: 1,
        hasShield: state.shields > 0,
        dizzy: !shieldBlocked
      });
      renderer.triggerImpactFeedback(false, shieldBlocked);
      updateHUD();

      state.pendingTimer = setTimeout(() => openExplanationModal(q, chosenIdx, shieldBlocked), 420);
    }
  }

  function openExplanationModal(q, chosenIdx, shieldBlocked) {
    state.phase = 'explain';
    el('expBadge').textContent = shieldBlocked ? '🛡️ 凝血護盾擋下撞擊！' : '⚠️ 撞到閉鎖基因閘門';
    el('expTitle').textContent = shieldBlocked ? '護盾吸收震盪，快確認正確答案！' : '白血球維修隊出動！';
    el('expSubNote').textContent = shieldBlocked
      ? `剩餘凝血護盾 ${state.shields} 層，下一道閘門繼續全速衝破！`
      : '快速記下這個生物觀念，下一道閘門一舉奪回連擊！';
    el('expWrongText').textContent = `${LABELS[chosenIdx]}. ${q.options[chosenIdx]}`;
    el('expCorrectText').textContent = `${LABELS[q.answer]}. ${q.options[q.answer]}`;
    el('expBodyText').textContent = q.explanation;
    el('explanationModal').classList.add('active');
  }

  function startFeverPhase() {
    state.phase = 'fever';
    state.feverLeft = FEVER_DURATION_SEC;
    el('feverOverlayBar').classList.remove('hidden');
    el('feverSecText').textContent = `${FEVER_DURATION_SEC.toFixed(1)}s`;
    el('feverProgressFill').style.width = '100%';
    renderer.startFeverMode();

    clearInterval(state.feverInterval);
    state.feverInterval = setInterval(() => {
      if (state.paused || state.phase !== 'fever') return;
      state.feverLeft = Math.max(0, state.feverLeft - 0.1);
      el('feverSecText').textContent = `${state.feverLeft.toFixed(1)}s`;
      el('feverProgressFill').style.width = `${(state.feverLeft / FEVER_DURATION_SEC) * 100}%`;
      if (state.feverLeft <= 0) {
        finishFeverAndOpenDraft();
      }
    }, 100);
  }

  function finishFeverAndOpenDraft() {
    clearInterval(state.feverInterval);
    state.feverInterval = null;
    el('feverOverlayBar').classList.add('hidden');
    renderer.stopFeverMode();
    openSkillDraft();
  }

  function openSkillDraft() {
    state.phase = 'draft';
    const choices = shuffle(SKILL_CATALOG).slice(0, 3);
    const grid = el('draftCardsGrid');
    grid.innerHTML = '';
    choices.forEach((sk) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skill-card';
      btn.innerHTML = `
        <span class="skill-card-icon">${sk.icon}</span>
        <span class="skill-card-tag">${sk.tag}</span>
        <h3>${sk.name}</h3>
        <p>${sk.desc}</p>
      `;
      btn.addEventListener('click', () => {
        sfx.unlock();
        sfx.playGood(4);
        state.skills[sk.id] = (state.skills[sk.id] || 0) + 1;
        if (sk.id === 'shield') state.shields = Math.min(6, state.shields + 1);
        if (sk.id === 'focus') state.focusCharges += 2;
        if (sk.id === 'magnet') renderer.setCraftState({ hasMagnet: true });
        el('draftModal').classList.remove('active');
        updateHUD();
        state.qIndex += 1;
        enterQuestion();
      });
      grid.appendChild(btn);
    });
    el('draftModal').classList.add('active');
  }

  function populateReportModal(isEnd) {
    const pct = state.totalQ > 0 ? Math.round((state.firstTryCorrect / state.totalQ) * 100) : 0;
    const tMeta = getTierMeta(getCraftTierFromCombo(state.maxCombo));
    el('reportStatsGrid').innerHTML = `
      <div class="report-stat-box"><small>首答正確率</small><strong>${pct}%</strong></div>
      <div class="report-stat-box"><small>最高連擊</small><strong>×${state.maxCombo}</strong></div>
      <div class="report-stat-box"><small>收集 ATP</small><strong>${state.atpCount}</strong></div>
      <div class="report-stat-box"><small>最高艦體</small><strong>${tMeta.icon}</strong></div>
    `;

    const list = el('reportMistakesList');
    if (!state.mistakes.length) {
      list.innerHTML = '<div class="mistake-empty">🌟 目前零誤撞！表現超神，繼續保持滿血衝刺！</div>';
    } else {
      list.innerHTML = state.mistakes.slice(0, 3).map((m) => `
        <div class="mistake-item">
          <strong>第 ${m.qNum} 題：${escapeHtml(m.question)}</strong>
          <div class="m-ans">✅ 正解：${escapeHtml(m.correctText)}</div>
          <div>${escapeHtml(m.explanation)}</div>
        </div>
      `).join('');
    }
    el('btnReplayFromReport').classList.toggle('hidden', !isEnd);
  }

  function startDebrief() {
    stopTimers();
    state.endMs = Math.max(1000, Date.now() - state.startTimeMs - state.pausedAccumMs);
    renderer.setPaused(true);
    state.retryList = state.mistakes.slice(0, 3);
    state.retryIndex = 0;
    state.recovered = 0;
    state.phase = 'retry';
    el('missionEnd').classList.add('active');
    renderDebriefStep();
  }

  function renderDebriefStep() {
    const item = state.retryList[state.retryIndex];
    const grid = el('retryOptions');
    const feedback = el('endFeedback');
    const next = el('endNext');
    grid.innerHTML = '';
    feedback.innerHTML = '';
    next.classList.add('hidden');

    if (!item) {
      state.phase = 'awards';
      const pct = state.totalQ > 0 ? Math.round((state.firstTryCorrect / state.totalQ) * 100) : 0;
      const knowledge = state.firstTryCorrect === state.totalQ ? '全對超頻神' : pct >= 80 ? '血管達人' : '微觀領航員';
      const tMeta = getTierMeta(getCraftTierFromCombo(state.maxCombo));
      el('endLabel').textContent = 'BIO-DASH / 雙成就結算戰報';
      el('endTitle').textContent = `${tMeta.icon} ${tMeta.name} · 最高連擊 ×${state.maxCombo}`;
      feedback.innerHTML = `
        <div class="medals-grid">
          <div class="medal-box">
            <div>📘 生物循環知識勳章</div>
            <strong>${knowledge}</strong>
            <span>首答 ${state.firstTryCorrect} / ${state.totalQ} 題（${pct}%）</span>
          </div>
          <div class="medal-box">
            <div>🫀 微觀超頻王艦勳章</div>
            <strong>${tMeta.name}</strong>
            <span>收集 ATP ${state.atpCount} 顆 · 積分 ${state.score}</span>
          </div>
        </div>
        <p style="margin:0;">${state.retryList.length ? `錯題重衝答對 ${state.recovered} / ${state.retryList.length} 題（不影響首答正式分數）。` : '全程零誤撞，完美制霸血管高速道！'}</p>
      `;
      next.textContent = '前往成績結算 →';
      next.classList.remove('hidden');
      next.onclick = () => {
        el('missionEnd').classList.remove('active');
        finishGame();
      };
      return;
    }

    const q = shuffleQuestionOptions(state.questions[item.qNum - 1]);
    el('endLabel').textContent = `誤撞錯題重衝 ${state.retryIndex + 1} / ${state.retryList.length} · 不扣首答分數`;
    el('endTitle').textContent = q.question;
    let answered = false;
    q.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.dataset.index = String(i);
      btn.innerHTML = `<span class="opt-letter">${LABELS[i]}</span><span class="opt-text">${escapeHtml(opt)}</span>`;
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        Array.from(grid.children).forEach((b) => { b.disabled = true; });
        grid.children[q.answer].classList.add('is-correct');
        const ok = i === q.answer;
        if (ok) { state.recovered += 1; sfx.playGood(2); }
        else btn.classList.add('is-wrong');
        feedback.textContent = (ok ? '衝破成功！' : `正確閘門是 ${LABELS[q.answer]}「${q.options[q.answer]}」。`) + ' ' + q.explanation;
        next.textContent = state.retryIndex + 1 === state.retryList.length ? '查看雙成就 →' : '下一題 →';
        next.classList.remove('hidden');
        next.focus();
      });
      grid.appendChild(btn);
    });
    next.onclick = () => {
      if (answered) {
        state.retryIndex += 1;
        renderDebriefStep();
      }
    };
  }

  function finishGame() {
    if (state.finished) return;
    state.finished = true;
    state.phase = 'finished';
    stopTimers();
    renderer.setPaused(true);
    sfx.playVictory();

    const accuracyPct = state.totalQ > 0 ? Math.round((state.firstTryCorrect / state.totalQ) * 100) : 0;
    const durationStr = formatDuration(state.endMs || (Date.now() - state.startTimeMs));
    const tMeta = getTierMeta(getCraftTierFromCombo(state.maxCombo));
    const errorCount = state.mistakes.length;
    const keywords = errorCount === 0
      ? '全對無錯題'
      : state.mistakes.slice(0, 3).map((m) => `第${m.qNum}題`).join('、');

    populateReportModal(true);

    if (typeof window.showScoreSubmitModal === 'function') {
      window.showScoreSubmitModal({
        theme: 'scifi',
        gameIcon: '🫀',
        gameTitle: GAME_TITLE,
        gameId: GAME_ID,
        score: accuracyPct,
        scoreDisplay: `${accuracyPct} 分（${tMeta.icon} ${tMeta.name} · 最高 ×${state.maxCombo} 連擊）`,
        duration: durationStr,
        accuracy: `${state.firstTryCorrect}/${state.totalQ} (${accuracyPct}%)`,
        errorCount,
        keywords,
        onBonusChallenge: () => {
          el('reportModal').classList.remove('active');
          prepareAndStartGame({ bonus: true });
        },
        onRetry: () => {
          el('reportModal').classList.remove('active');
          prepareAndStartGame({ bonus: false });
        }
      });
    } else {
      el('reportModal').classList.add('active');
    }
  }

  function activateFocusSlow() {
    if (state.phase !== 'play' || state.paused || state.focusCharges <= 0 || renderer.isFocusSlow()) return;
    state.focusCharges -= 1;
    sfx.playFocus();
    renderer.activateFocusSlow(4.5);
    updateHUD();
  }

  function togglePause() {
    if (!state.started || state.finished || state.phase === 'retry' || state.phase === 'awards') return;
    state.paused = !state.paused;
    renderer.setPaused(state.paused);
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
    updateHUD();
  }

  function applyCountSelection(val, customInputEl) {
    if (val === 'custom') {
      customInputEl?.classList.remove('hidden');
      targetQCount = clampCount(customInputEl ? customInputEl.value : 10);
    } else {
      customInputEl?.classList.add('hidden');
      targetQCount = clampCount(val);
    }
    syncCountControlsUI();
  }

  function syncCountControlsUI() {
    const presets = ['5', '8', '10', '12', '15', '20', '25'];
    const isPreset = presets.includes(String(targetQCount));
    [['qCountSelect', 'customQCountInput'], ['briefingQCountSelect', 'briefingCustomQCount']].forEach(([selId, inpId]) => {
      const sel = el(selId);
      const inp = el(inpId);
      if (!sel || !inp) return;
      sel.value = isPreset ? String(targetQCount) : 'custom';
      inp.value = String(targetQCount);
      inp.classList.toggle('hidden', isPreset);
    });
    if (!state.started) {
      el('qProgressBadge').textContent = `🧬 第 1 / ${targetQCount} 題`;
      el('qNumberBadge').textContent = `第 1 / ${targetQCount} 題`;
    }
  }

  function bindEvents() {
    document.querySelectorAll('#speedGroup .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#speedGroup .seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedSpeed = btn.dataset.speed === 'slow' ? 'slow' : 'normal';
      });
    });

    document.querySelectorAll('#chassisGroup .chassis-card').forEach((card) => {
      card.addEventListener('click', () => {
        document.querySelectorAll('#chassisGroup .chassis-card').forEach((c) => c.classList.remove('active'));
        card.classList.add('active');
        selectedChassis = card.dataset.chassis === 'nano' ? 'nano' : 'rbc';
      });
    });

    el('btnLaunchGame').addEventListener('click', () => {
      sfx.unlock();
      el('briefingModal').classList.remove('active');
      el('btnCloseBriefing').classList.remove('hidden');
      prepareAndStartGame({ bonus: false });
    });
    el('btnCloseBriefing').addEventListener('click', () => el('briefingModal').classList.remove('active'));

    el('btnAckExplanation').addEventListener('click', () => {
      el('explanationModal').classList.remove('active');
      state.qIndex += 1;
      enterQuestion();
    });

    el('btnSkipFever').addEventListener('click', finishFeverAndOpenDraft);

    el('btnFocusSlow').addEventListener('click', () => {
      sfx.unlock();
      activateFocusSlow();
    });

    el('btnNitroCommit').addEventListener('click', () => {
      sfx.unlock();
      if (state.phase === 'play' && !state.paused) {
        submitAnswer(renderer.getLane());
      }
    });

    el('briefingUnitSelect').addEventListener('change', (e) => {
      currentUnitFile = e.target.value;
      el('unitSelect').value = currentUnitFile;
      const found = manifestUnits.find((u) => u.file === currentUnitFile);
      currentUnitTitle = found ? found.label : cleanTitle(currentUnitFile);
    });
    el('briefingQCountSelect').addEventListener('change', (e) => applyCountSelection(e.target.value, el('briefingCustomQCount')));
    el('briefingCustomQCount').addEventListener('input', (e) => { targetQCount = clampCount(e.target.value); syncCountControlsUI(); });

    el('unitSelect').addEventListener('change', (e) => {
      if (isLockedDispatch) return;
      currentUnitFile = e.target.value;
      el('briefingUnitSelect').value = currentUnitFile;
      const found = manifestUnits.find((u) => u.file === currentUnitFile);
      currentUnitTitle = found ? found.label : cleanTitle(currentUnitFile);
      if (state.started && !state.finished) prepareAndStartGame({ bonus: false });
    });
    el('qCountSelect').addEventListener('change', (e) => {
      if (isLockedDispatch) return;
      applyCountSelection(e.target.value, el('customQCountInput'));
      if (state.started && !state.finished && e.target.value !== 'custom') prepareAndStartGame({ bonus: false });
    });
    el('customQCountInput').addEventListener('change', (e) => {
      if (isLockedDispatch) return;
      targetQCount = clampCount(e.target.value);
      syncCountControlsUI();
      if (state.started && !state.finished) prepareAndStartGame({ bonus: false });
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
      prepareAndStartGame({ bonus: false });
    });

    el('btnPause').addEventListener('click', togglePause);
    el('btnResumeGame').addEventListener('click', togglePause);
    el('btnSound').addEventListener('click', () => {
      sfx.unlock();
      sfx.muted = !sfx.muted;
      el('btnSound').textContent = sfx.muted ? '🔇' : '🔊';
    });

    window.addEventListener('keydown', (e) => {
      if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
      if (e.code === 'Space' && state.started && !state.finished && state.phase !== 'retry' && state.phase !== 'awards') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (state.paused) return;
      if (state.phase === 'play') {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') renderer.setLane(renderer.getLane() - 1, true);
        else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') renderer.setLane(renderer.getLane() + 1, true);
        else if (['1', '2', '3', '4'].includes(e.key)) renderer.setLane(Number(e.key) - 1, true);
        else if (e.key === 'Enter' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
          e.preventDefault();
          sfx.unlock();
          submitAnswer(renderer.getLane());
        } else if (e.key === 'f' || e.key === 'F' || e.key === 'Shift') {
          activateFocusSlow();
        }
      } else if (state.phase === 'fever') {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') renderer.setLane(renderer.getLane() - 1, true);
        else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') renderer.setLane(renderer.getLane() + 1, true);
        else if (['1', '2', '3', '4'].includes(e.key)) renderer.setLane(Number(e.key) - 1, true);
      }
    });
  }

  // 接聽大廳一統一外殼登入完成事件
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
    renderer = new window.BioDashRenderer(el('tunnelCanvas'), {
      onFirstGesture: () => sfx.unlock(),
      onLaneSwitch: () => sfx.playLaneSwitch(),
      onBoostStart: () => sfx.playBoost(),
      onCommitLane: (idx) => submitAnswer(idx),
      onCommitImpact: (idx, isCorrect) => handleCommitImpact(idx, isCorrect),
      onHoverLane: (idx) => {
        Array.from(el('optionsGrid').children).forEach((b, i) => {
          b.classList.toggle('is-aimed', i === idx);
        });
      },
      onPickup: ({ type, isFever }) => {
        sfx.playPickup(isFever);
        if (type === 'shield') {
          state.shields = Math.min(6, state.shields + 1);
          renderer.setCraftState({ hasShield: state.shields > 0 });
        } else {
          state.atpCount += 1;
          state.score += isFever ? 30 : 35 + (state.skills.magnet || 0) * 10;
        }
        updateHUD();
      }
    });

    bindEvents();
    await loadManifestUnits();
    syncCountControlsUI();
  });
})();

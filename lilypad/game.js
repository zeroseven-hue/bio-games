/**
 * 荷葉跳跳樂：厚唇蛙過河大冒險 — 核心遊戲邏輯引擎 (game.js)
 * 遵循專案 01（大廳一 bio-games）共用題庫與外殼沙盒隔離標準：
 *  - 動態載入 ../questions/manifest.json ＋ 25 題內建精選生物題庫備援
 *  - 支援 ?unit= / ?file= / ?qcount= / ?mode= / ?timer=off / ?preview=teacher / ?student=1
 *  - 接聽 biogame:start 唯一入口（開局前完全凍結），完賽呼叫 showScoreSubmitModal
 *  - 5 段厚唇蛙連擊進化 ＋ 落水紫包腫眼顏藝 ＋ 金蜻蜓吐舌瞬捕 ＋ 螢火蟲狂熱捕食潮 ＋ 兩棲秘技三選一
 *  - 空白鍵教師緊急暫停、落水觀念解析鷹架、完賽 Top 3 錯題重跳覆盤＋雙成就勳章
 */
(function () {
  'use strict';

  const GAME_TITLE = '🐸 荷葉跳跳樂：厚唇蛙過河大冒險';
  const GAME_ID = 'lilypad';
  const QUESTION_TIME_NORMAL = 28;
  const QUESTION_TIME_SLOW = 38;
  const QUICK_JUMP_SEC_BASE = 8;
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
        let best = clauses[0], bestScore = -1;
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
    { question: '使用複式顯微鏡觀察洋蔥表皮細胞時，若視野太暗，應該優先調整哪一個構造？', options: ['光圈或反光鏡', '粗調節輪', '細調節輪', '旋轉盤'], answer: 0, difficulty: '易', explanation: '光圈與反光鏡負責控制進入視野的光量；調節輪則用來調整焦距清晰度。' },
    { question: '植物細胞與動物細胞相比，植物細胞通常「多出」哪一組構造？', options: ['細胞壁、葉綠體', '細胞膜、粒線體', '細胞核、液泡', '粒線體、核糖體'], answer: 0, difficulty: '易', explanation: '細胞壁與葉綠體是植物細胞常見的特色構造，動物細胞沒有細胞壁與葉綠體。' },
    { question: '細胞中負責進行呼吸作用、產生能量供給生命活動的胞器是？', options: ['粒線體', '葉綠體', '液泡', '細胞壁'], answer: 0, difficulty: '易', explanation: '粒線體被稱為細胞的「發電廠」，透過呼吸作用分解養分產生能量（ATP）。' },
    { question: '將紅血球放入清水中，紅血球最終會發生什麼現象？', options: ['吸水膨脹甚至破裂', '失水萎縮皺縮', '完全沒有變化', '長出細胞壁保護'], answer: 0, difficulty: '中', explanation: '清水濃度低於紅血球內部，水會由滲透作用大量進入紅血球，因動物細胞無細胞壁而脹破。' },
    { question: '酵素（酶）的化學成分主要屬於哪一類養分？', options: ['蛋白質', '醣類', '脂質', '維生素'], answer: 0, difficulty: '易', explanation: '絕大多數酵素由蛋白質構成，高溫或強酸強鹼會破壞其結構並使其永久失去活性。' },
    { question: '人體口腔中的唾液澱粉酶，最適合在什麼酸鹼環境下發揮作用？', options: ['中性附近', '強酸性', '強鹼性', '沸水中'], answer: 0, difficulty: '易', explanation: '唾液澱粉酶在中性（約 pH 7）與接近人體體溫（37°C）下活性最佳。' },
    { question: '光合作用的第一階段（光反應）主要是利用太陽能做什麼？', options: ['分解水並釋放氧氣', '直接合成澱粉', '吸收土壤中的礦物質', '將葡萄糖轉為脂肪'], answer: 0, difficulty: '中', explanation: '光反應在葉綠體中吸收光能將水分解，釋放氧氣並產生能量供碳反應使用。' },
    { question: '植物體內負責將根部吸收的水分與礦物質向上運輸的構造是？', options: ['木質部', '韌皮部', '氣孔', '葉肉'], answer: 0, difficulty: '易', explanation: '木質部負責「由下往上」運輸水分與礦物質；韌皮部則負責雙向運輸養分。' },
    { question: '人體消化系統中，同時具有「消化」與「吸收養分」主要功能的器官是？', options: ['小腸', '胃', '食道', '大腸'], answer: 0, difficulty: '易', explanation: '小腸內有腸腺並接收胰液與膽汁，且內壁具絨毛大幅增加吸收面積。' },
    { question: '膽汁由哪一個器官製造，並儲存在哪裡？', options: ['肝臟製造、膽囊儲存', '膽囊製造、肝臟儲存', '胰臟製造、小腸儲存', '胃腺製造、膽囊儲存'], answer: 0, difficulty: '中', explanation: '膽汁由肝臟分泌後送往膽囊濃縮儲存，進食脂質時排入小腸將脂肪乳化成小油滴。' },
    { question: '人體心臟的四個腔室中，肌肉壁最厚、負責將充氧血送往全身的是？', options: ['左心室', '右心室', '左心房', '右心房'], answer: 0, difficulty: '中', explanation: '左心室必須將血液壓送至主動脈並流遍全身，需要最大的推動壓力。' },
    { question: '下列哪一種血球具有細胞核，並能進行吞噬作用以抵禦病菌？', options: ['白血球', '成熟紅血球', '血小板', '血漿'], answer: 0, difficulty: '易', explanation: '白血球具有細胞核且能變形穿透微血管壁，負責吞噬入侵病原體。' },
    { question: '人體呼吸時，氣體在肺泡與微血管之間進行交換的原理是？', options: ['擴散作用', '滲透作用', '主動運輸', '酵素催化'], answer: 0, difficulty: '易', explanation: '氧氣與二氧化碳皆由高濃度處往低濃度處進行自由擴散。' },
    { question: '「手碰到燙杯子立刻縮回」這類不經大腦意識的快速反應，其控制中樞位於？', options: ['脊髓', '大腦', '小腦', '腦幹'], answer: 0, difficulty: '易', explanation: '四肢的反射動作由脊髓直接下令完成，能縮短反應時間、保護身體。' },
    { question: '維持人體呼吸、心跳與吞嚥等基本生命現象的中樞，位於腦部的哪個位置？', options: ['腦幹', '大腦', '小腦', '脊髓'], answer: 0, difficulty: '易', explanation: '腦幹被稱為「生命中樞」，控制心跳、呼吸頻率、血壓等重要反射。' },
    { question: '當人體血糖濃度過高時，胰島會分泌哪一種激素來降低血糖？', options: ['胰島素', '升糖素', '腎上腺素', '甲狀腺素'], answer: 0, difficulty: '易', explanation: '胰島素促進細胞吸收葡萄糖並轉存為肝糖，使血糖濃度降回正常範圍。' },
    { question: '下列哪一組生理反應屬於人體「天熱時」的體溫恆定調節？', options: ['流汗增加、微血管擴張', '顫抖產熱、血管收縮', '停止排汗、食慾大增', '心跳減慢、豎毛肌收縮'], answer: 0, difficulty: '中', explanation: '環境炎熱時，皮膚微血管擴張加速散熱，並透過汗液蒸發帶走熱量。' },
    { question: '生物體行減數分裂後，產生的配子染色體數目會變成原來的多少？', options: ['一半（1n）', '維持不變（2n）', '變成兩倍（4n）', '變成四倍（8n）'], answer: 0, difficulty: '中', explanation: '減數分裂經一次複製、兩次連續分裂，使配子染色體減半以維持物種恆定。' },
    { question: '若人類捲舌（A）對不捲舌（a）為顯性，Aa × Aa 的子代出現不捲舌（aa）的機率是？', options: ['1/4（25%）', '1/2（50%）', '3/4（75%）', '0%'], answer: 0, difficulty: '中', explanation: '依棋盤方格法，Aa × Aa 產生 AA：Aa：aa ＝ 1：2：1，故 aa 佔 1/4。' },
    { question: '下列哪一種生殖方式產生的後代，最能保留親代優良性狀且幾乎沒有變異？', options: ['營養器官繁殖（扦插）', '人類的有性生殖', '開花植物異花授粉', '兩棲類的體外受精'], answer: 0, difficulty: '易', explanation: '無性生殖不經過配子結合，後代遺傳物質幾乎與親代完全相同。' },
    { question: '生物學家在研究「光線是否影響豆芽生長」時，實驗組與對照組唯一的差異應為？', options: ['是否有光照（操作變因）', '澆水量多寡', '土壤種類', '豆芽的品種'], answer: 0, difficulty: '易', explanation: '科學實驗須維持控制變因相同，僅改變唯一的「操作變因（光照）」。' },
    { question: '接種疫苗後能讓身體產生專一性免疫力，這屬於哪一種防禦機制？', options: ['第三道專一性防禦', '第一道皮膜屏障', '發炎反應', '白血球吞噬'], answer: 0, difficulty: '中', explanation: '疫苗讓免疫系統產生抗體與記憶細胞，屬於第三道專一性防禦。' },
    { question: '人體排出體內代謝廢物「尿素」最主要的器官是？', options: ['腎臟', '肝臟', '肺臟', '心臟'], answer: 0, difficulty: '易', explanation: '肝臟將氨轉變為尿素，再由腎臟過濾形成尿液排出體外。' },
    { question: '植物葉片表皮上的氣孔，是由哪一種細胞控制其張開與關閉？', options: ['保衛細胞', '表皮細胞', '導管細胞', '葉肉細胞'], answer: 0, difficulty: '易', explanation: '一對含葉綠體的腎形保衛細胞透過吸水膨脹與失水萎縮調節氣孔開閉。' },
    { question: '生態系中能直接利用太陽能或化學能製造養分，提供其他生物能量來源的是？', options: ['生產者', '初級消費者', '次級消費者', '分解者'], answer: 0, difficulty: '易', explanation: '生產者（綠色植物、藻類）行光合作用將太陽能轉化為化學能，是食物鏈起點。' }
  ];

  // 兩棲演化秘技清單（擴充為 6 大流派）
  const SKILL_CATALOG = [
    { id: 'shield', icon: '🛡️', name: '荷葉浮力泡', tag: '防護流', desc: '立即獲得 1 層透明浮力泡，抵擋一次跳錯落水（不會長紫眼大腫包）並回復 1 💚！' },
    { id: 'sonar', icon: '🔍', name: '鳴囊聲納波', tag: '洞察流', desc: '立即補充 2 次「聲納識破」，危急時發出聲納震沉 2 片錯誤假荷葉！' },
    { id: 'focus', icon: '⏳', name: '兩棲凝神露', tag: '穩健流', desc: '立即補充 2 次慢動作凝神次數，從容鎖定正確荷葉！' },
    { id: 'tongue', icon: '👅', name: '彈射長舌王', tag: '捕食流', desc: '每題登場自動捲走金蜻蜓／蓮花苞，且捕食積分再 +40%！' },
    { id: 'legs', icon: '⚡', name: '強健彈簧腿', tag: '疾風流', desc: '疾風閃跳判定時間延長 3 秒，並額外提升速答獎勵 +35 分！' },
    { id: 'aura', icon: '👑', name: '蛙王霸氣威壓', tag: '霸主流', desc: '讀題滿 3.5 秒後，霸氣震得 1 片錯誤假荷葉冒泡搖晃提示！' }
  ];

  // Web Audio 溪流木琴與蛙鳴音效
  class PondAudio {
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
    tone(freq, endFreq, dur, type = 'sine', vol = 0.13, delay = 0) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
    playJump() {
      this.tone(240, 520, 0.14, 'triangle', 0.11);
    }
    playLandGood(combo) {
      const notes = combo >= 5 ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
      notes.forEach((f, i) => this.tone(f, f * 1.02, 0.2, 'sine', 0.12, i * 0.045));
    }
    playSplash(shielded) {
      if (shielded) {
        this.tone(587, 880, 0.18, 'sine', 0.12);
      } else {
        this.tone(220, 75, 0.3, 'sawtooth', 0.12);
        this.tone(140, 55, 0.34, 'triangle', 0.14, 0.05);
      }
    }
    playTongue(isFever) {
      this.tone(660, 990, 0.09, 'triangle', 0.095);
      if (isFever) this.tone(1046.5, 1318.5, 0.12, 'sine', 0.08, 0.05);
    }
    playFocus() {
      [783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, f * 0.94, 0.22, 'sine', 0.09, i * 0.045));
    }
    playVictory() {
      [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5].forEach((f, i) => this.tone(f, f, 0.24, 'triangle', 0.13, i * 0.075));
    }
  }

  // URL 參數解析
  const urlParams = new URLSearchParams(window.location.search);
  const urlUnit = urlParams.get('unit') || urlParams.get('file') || '';
  const urlQCount = parseInt(urlParams.get('qcount') || '', 10);
  const isTeacherPreview = urlParams.get('preview') === 'teacher' && urlParams.get('student') !== '1';
  const isLockedDispatch = !isTeacherPreview && (!!urlUnit || urlParams.get('student') === '1');
  const timerOff = urlParams.get('timer') === 'off';

  const sfx = new PondAudio();
  const el = (id) => document.getElementById(id);

  let renderer = null;
  let manifestUnits = [];
  let currentUnitFile = urlUnit || 'FAST_DEFAULT';
  let currentUnitTitle = '精選快問快答';
  let targetQCount = Number.isFinite(urlQCount) && urlQCount >= 3 && urlQCount <= 50 ? urlQCount : DEFAULT_Q_COUNT;
  let selectedSpeed = 'normal';
  let lockedFrogTier = 0; // 0 = 預設隨連擊變身，2~8 = 固定出戰愛蛙
  const cachedUnitPools = new Map();

  const state = {
    started: false,
    finished: false,
    paused: false,
    phase: 'idle', // idle | play | jumping | explain | fever | draft | retry | awards | finished
    pool: [],
    questions: [],
    qIndex: 0,
    totalQ: DEFAULT_Q_COUNT,
    hearts: 3,
    maxHearts: 4,
    shieldCharges: 0,
    sonarCharges: 1,
    focusCharges: 1,
    sonarUsedThisQ: false,
    eliminatedIndices: [],
    dewdropIdx: -1,
    isBossWave: false,
    feverCount: 0,
    wobbleTimer: null,
    combo: 0,
    maxCombo: 0,
    correctSinceFever: 0,
    dragonflies: 0,
    score: 0,
    firstTryCorrect: 0,
    skills: {},
    mistakes: [],
    retryList: [],
    retryIndex: 0,
    recovered: 0,
    bruised: false,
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
    return QUICK_JUMP_SEC_BASE + (state.skills.legs || 0) * 3;
  }

  function getCampaignConfig(totalQ) {
    const n = clampCount(totalQ);
    if (n <= 10) {
      const bossList = n >= 6 ? [5, n] : [n];
      return { name: '閃電渡河戰', icon: '⚡', kingCombo: 6, startSonar: 1, startFocus: 1, bossQs: bossList };
    }
    if (n <= 12) {
      return { name: '四域標準戰', icon: '🌿', kingCombo: 7, startSonar: 1, startFocus: 1, bossQs: [6, n] };
    }
    if (n <= 15) {
      return { name: '激流探險戰', icon: '🌊', kingCombo: 8, startSonar: 2, startFocus: 1, bossQs: [5, 10, n] };
    }
    if (n === 20) {
      return { name: '史詩橫渡戰', icon: '👑', kingCombo: 8, startSonar: 2, startFocus: 2, bossQs: [5, 10, 15, 20] };
    }
    const step = Math.max(4, Math.round(n / 4));
    const list = [];
    for (let q = step; q < n; q += step) list.push(q);
    list.push(n);
    return { name: '長河遠征戰', icon: '👑', kingCombo: 8, startSonar: 2, startFocus: 2, bossQs: list };
  }

  function isBossQuestion(qIdx, totalQ) {
    const cfg = getCampaignConfig(totalQ);
    return cfg.bossQs.includes(qIdx + 1);
  }

  function getFrogTierFromCombo(combo) {
    const cfg = getCampaignConfig(state.totalQ || targetQCount);
    if (lockedFrogTier >= 6) return lockedFrogTier;
    if (lockedFrogTier > 0) return combo >= Math.max(5, cfg.kingCombo - 1) ? 5 : lockedFrogTier;
    if (combo >= cfg.kingCombo) return 5;
    if (combo >= Math.max(4, cfg.kingCombo - 2)) return 4;
    if (combo >= Math.max(3, cfg.kingCombo - 4)) return 3;
    if (combo >= 2) return 2;
    return 1;
  }

  function updateCampaignPreviewUI() {
    const cfg = getCampaignConfig(targetQCount);
    const note = `🗺️ ${cfg.icon} ${cfg.name}：${cfg.kingCombo} 連擊登基蛙王 · ${cfg.bossQs.length} 場巨鱷守關（第 ${cfg.bossQs.join('、')} 題）· 凝神×${cfg.startFocus} · 四選一可用聲納`;
    const elNote = el('campaignPreviewNote');
    if (elNote) elNote.textContent = note;
    document.querySelectorAll('#campaignQuickPills .camp-pill').forEach((b) => {
      b.classList.toggle('active', parseInt(b.dataset.count, 10) === targetQCount);
    });
  }

  function renderRouteBar() {
    const bar = el('riverRouteBar');
    if (!bar) return;
    const total = Math.max(1, state.totalQ || targetQCount);
    const cfg = getCampaignConfig(total);
    let nodesHtml = '';
    for (let i = 1; i <= total; i++) {
      const isBoss = cfg.bossQs.includes(i);
      const isDone = i - 1 < state.qIndex;
      const isNow = i - 1 === state.qIndex;
      const cls = ['route-node', isBoss ? 'is-boss' : '', isDone ? 'is-done' : '', isNow ? 'is-now' : ''].filter(Boolean).join(' ');
      nodesHtml += isBoss
        ? `<span class="${cls}" title="第 ${i} 題 巨鱷守關戰">🐊</span>`
        : `<span class="${cls}" title="第 ${i} 題"></span>`;
    }
    bar.innerHTML = `<span class="route-edge" title="草岸起點">🪵</span><div class="route-track">${nodesHtml}</div><span class="route-edge" title="蛙王神殿">👑</span>`;
  }

  function getTierMeta(tier) {
    const map = window.LILYPAD_FROG_TIERS || {};
    return map[tier] || { name: '霸氣厚唇蛙哥', icon: '💚', img: 'art/frog-boss.webp?v=hop3' };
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
      if (!Array.isArray(q.options) || ![2, 4].includes(q.options.length)) continue;
      if (q.options.some((o) => typeof o !== 'string' || !o.trim())) continue;
      let ans = -1;
      if (typeof q.answer === 'number' && q.answer >= 0 && q.answer <= 3) ans = q.answer;
      else if (typeof q.answer === 'string') {
        const t = q.answer.trim().toUpperCase();
        const idx = ['A', 'B', 'C', 'D'].indexOf(t);
        if (idx >= 0) ans = idx;
        else if (/^[0-3]$/.test(t)) ans = Number(t);
      }
      if (!Number.isInteger(ans) || ans < 0 || ans >= q.options.length) continue;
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
          : '請複習本單元的課本核心概念，再次確認正確選項原因！'
      });
    }
    return valid;
  }

  function shuffleQuestionOptions(q) {
    // Keep two-choice explanations with their original A/B references.
    if (q.options.length === 2) return q;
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
      el('briefingLockedText').textContent = `🎯 本局指定：${currentUnitTitle}（共 ${targetQCount} 題${timerOff ? ' · 不限時友善模式' : ''}）— 專心跳上正確荷葉！`;
    } else {
      unlocked?.classList.remove('hidden');
      locked?.classList.add('hidden');
      setupBox?.classList.remove('hidden');
      lockedNote?.classList.add('hidden');
      backBtn?.classList.remove('hidden');
    }
    el('timerWrap')?.classList.toggle('hidden', timerOff);
    document.querySelector('.speed-row').classList.toggle('hidden', timerOff);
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
    return [];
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
    clearTimeout(state.wobbleTimer);
    state.qTimerInterval = null;
    state.feverInterval = null;
    state.pendingTimer = null;
    state.wobbleTimer = null;
  }

  function updateHUD() {
    const progress = state.correctSinceFever;
    const goal = el('stageHintTag');
    goal.hidden = !['play', 'jumping'].includes(state.phase);
    goal.dataset.progress = progress;
    const lastQuestion = state.qIndex + 1 >= state.totalQ;
    const finishRun = state.totalQ - state.qIndex - Number(state.answeredThisQ) <= 3 - progress;
    el('bonusGoal').textContent = lastQuestion
      ? '最後一跳，衝向對岸！'
      : progress >= 3 ? '三連擊！小遊戲開啟'
      : finishRun ? '對岸就在眼前，穩穩跳！' : `再答對 ${3 - progress} 題，開啟小遊戲`;
    goal.classList.toggle('last-hop', lastQuestion || finishRun);
    const qShown = Math.min(state.qIndex + 1, Math.max(1, state.totalQ));
    el('qProgressBadge').textContent = `🪷 第 ${qShown} / ${state.totalQ} 題`;
    el('qNumberBadge').textContent = `第 ${qShown} / ${state.totalQ} 題`;

    const biomeIdx = getBiomeIdxForQuestion(state.qIndex, state.totalQ);
    const biome = (window.LILYPAD_BIOMES || [])[biomeIdx];
    if (biome) el('biomeBadge').textContent = `${biome.icon} ${biome.name}`;

    const tier = getFrogTierFromCombo(state.combo);
    const tMeta = getTierMeta(tier);
    const miniImg = state.bruised ? 'art/frog-bruised.webp?v=hop3' : (tMeta.img || 'art/frog-boss.webp?v=hop3');
    const miniName = state.bruised ? '紫眼大腫包蛙' : tMeta.name;
    el('frogTierBadge').innerHTML = `<img src="${miniImg}" alt="" class="pill-mini-frog" /> ${miniName}`;

    const heartsStr = '💚'.repeat(Math.max(0, state.hearts)) + (state.shieldCharges > 0 ? '🛡️'.repeat(state.shieldCharges) : '');
    el('heartsDisplay').textContent = heartsStr || '💧';
    el('comboDisplay').textContent = `×${state.combo}`;
    el('dragonflyDisplay').textContent = String(state.dragonflies);
    el('scoreDisplay').textContent = String(state.score);

    el('focusCountText').textContent = String(state.focusCharges);
    el('btnFocusSlow').disabled = state.phase !== 'play' || state.paused || state.focusCharges <= 0;
    const sonarBtn = el('btnSonarHint');
    if (sonarBtn) {
      el('sonarCountText').textContent = String(state.sonarCharges);
      sonarBtn.disabled = state.phase !== 'play' || state.paused || state.sonarCharges <= 0 || state.sonarUsedThisQ;
    }
    renderRouteBar();

    // 渲染已獲得秘技徽章
    const slots = el('arsenalSlots');
    const entries = Object.entries(state.skills).filter(([, lv]) => lv > 0);
    if (!entries.length) {
      slots.innerHTML = '<span class="arsenal-empty">連對 3 題觸發螢火蟲狂熱捕食潮，並解鎖兩棲秘技三選一！</span>';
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
    const pct = clampPercent((left / total) * 100);
    el('timerText').textContent = `${Math.ceil(left)}s`;
    el('timerBarFill').style.width = `${pct}%`;
    const wrap = el('timerWrap');
    wrap.classList.toggle('is-urgent', left <= 6);
    wrap.classList.toggle('is-quick', left > 6 && elapsed <= getQuickThreshold());
  }

  function clampPercent(v) {
    return Math.max(0, Math.min(100, v));
  }

  let loadId = 0;
  async function prepareAndStartGame({ bonus = false } = {}) {
    stopTimers();
    const request = ++loadId;
    state.phase = 'loading';
    renderer.setPaused(true);
    const pool = await fetchUnitPool(currentUnitFile);
    if (request !== loadId) return;
    if (!pool.length) {
      state.started = false;
      el('btnCloseBriefing').classList.add('hidden');
      el('btnLaunchGame').textContent = '題庫讀取失敗，點此重試';
      el('briefingModal').classList.add('active');
      return;
    }
    state.pool = pool;

    let selected;
    if (bonus) {
      const hardPool = pool.filter((q) => q.difficulty === '難' || q.difficulty === '中');
      selected = shuffle(hardPool.length >= 10 ? hardPool : pool).slice(0, Math.min(10, pool.length));
    } else {
      selected = shuffle(pool).slice(0, Math.min(targetQCount, pool.length));
    }

    const camp = getCampaignConfig(selected.length);
    state.questions = selected;
    state.hasFour = selected.some(q => q.options.length === 4);
    el('btnLaunchGame').textContent = '準備好了，起跳！ →';
    state.totalQ = selected.length;
    state.qIndex = 0;
    state.hearts = 3;
    state.shieldCharges = 0;
    state.sonarCharges = camp.startSonar;
    state.focusCharges = camp.startFocus;
    state.sonarUsedThisQ = false;
    state.eliminatedIndices = [];
    state.feverCount = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.correctSinceFever = 0;
    state.dragonflies = 0;
    state.score = 0;
    state.firstTryCorrect = 0;
    state.skills = {};
    state.mistakes = [];
    state.bruised = false;
    el('newFriend').hidden = true;
    state.started = true;
    state.finished = false;
    state.paused = false;
    state.startTimeMs = Date.now();
    state.pausedAccumMs = 0;
    state.pauseStartMs = 0;
    state.endMs = 0;

    el('feverOverlayBar').classList.add('hidden');
    el('btnSprintTap')?.classList.add('hidden');
    renderer.setPaused(false);
    renderer.setBossActive(false);
    renderer.wearWing(worn);
    renderer.setFrogState({ tier: getFrogTierFromCombo(0), bruised: false, shield: false });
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
    el('btnSonarHint').classList.toggle('hidden', q.options.length === 2);
    document.querySelector('.main-stage').scrollTop = 0;
    state.answeredThisQ = false;
    state.sonarUsedThisQ = false;
    state.eliminatedIndices = [];
    state.phase = 'play';
    if (document.hidden && !state.paused) togglePause();
    el('btnSprintTap')?.classList.add('hidden');

    const prevBiome = state.qIndex > 0 ? getBiomeIdxForQuestion(state.qIndex - 1, state.totalQ) : -1;
    const biomeIdx = getBiomeIdxForQuestion(state.qIndex, state.totalQ);
    state.isBossWave = isBossQuestion(state.qIndex, state.totalQ);
    if (state.isBossWave) {
      showBanner('🐊 水域守關懸賞：潛水巨鱷出沒！（答對震飛享雙倍補給）', 2600);
    } else if (biomeIdx !== prevBiome && biomeIdx >= 0) {
      const b = (window.LILYPAD_BIOMES || [])[biomeIdx];
      const tips = ['黃金晨露葉登場！', '荷葉微漂＋幸運蓮花苞！', q.options.length === 2 ? '看清兩片荷葉再起跳！' : '假荷葉冒泡預警！', '夜蓮燈 ×1.5 懸賞衝刺！'];
      if (b) showBanner(`${b.icon} ${b.name}：${tips[biomeIdx] || ''}`, 2300);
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
      btn.addEventListener('pointerleave', () => {
        if (state.phase === 'play' && !state.answeredThisQ) renderer.setAim(-1);
      });
      btn.addEventListener('click', () => {
        sfx.unlock();
        submitAnswer(i);
      });
      grid.appendChild(btn);
    });

    const keywords = extractOptionKeywords(q.options);
    renderer.resetForQuestion(keywords, q.answer, biomeIdx);
    renderer.setBossActive(state.isBossWave);
    // 第一幕黃金晨露加分葉
    state.dewdropIdx = biomeIdx === 0 ? Math.floor(Math.random() * q.options.length) : -1;
    renderer.setDewdropPad(state.dewdropIdx);
    renderer.setFrogState({
      tier: getFrogTierFromCombo(state.combo),
      bruised: state.bruised,
      shield: state.shieldCharges > 0
    });

    // 第三幕冒泡鬆動假荷葉預警 OR 蛙王霸氣威壓秘技
    const hasAura = (state.skills.aura || 0) > 0;
    if (q.options.length === 4 && (biomeIdx >= 2 || hasAura)) {
      const delayMs = hasAura ? 3500 : 6000;
      state.wobbleTimer = setTimeout(() => {
        if (state.phase === 'play' && !state.paused && !state.answeredThisQ) {
          const wrongs = [0, 1, 2, 3].filter((idx) => idx !== q.answer && !state.eliminatedIndices.includes(idx));
          if (wrongs.length > 0) {
            const pick = wrongs[Math.floor(Math.random() * wrongs.length)];
            renderer.setWobblePad(pick);
          }
        }
      }, delayMs);
    }

    // 若已獲得「彈射長舌」，有機率自動捕獲蜻蜓
    if ((state.skills.tongue || 0) > 0 && state.qIndex > 0 && Math.random() < 0.45) {
      state.pendingTimer = setTimeout(() => {
        if (state.phase === 'play' && !state.paused) {
          renderer.spawnBug(false);
          setTimeout(() => {
            if (state.currentQ === q && state.phase === 'play' && !state.paused) renderer.autoSnapBug();
          }, 450);
        }
      }, 900);
    }

    state.qTimerLeft = getQuestionDuration();
    updateTimerUI();
    updateHUD();

    if (!timerOff) {
      state.qTimerInterval = setInterval(() => {
        if (state.paused || state.phase !== 'play') return;
        const slowFactor = renderer.isFocusSlow() ? 0.5 : 1;
        state.qTimerLeft -= 0.2 * slowFactor;
        updateTimerUI();
        if (state.qTimerLeft <= 0) {
          clearInterval(state.qTimerInterval);
          handleTimeout();
        }
      }, 200);
    }
  }

  function submitAnswer(optIdx) {
    if (state.phase !== 'play' || state.answeredThisQ || state.paused || !state.currentQ || state.eliminatedIndices.includes(optIdx)) return;
    state.answeredThisQ = true;
    state.phase = 'jumping';
    clearInterval(state.qTimerInterval);

    const isCorrect = optIdx === state.currentQ.answer;
    const elapsed = getQuestionDuration() - state.qTimerLeft;
    const isQuick = !timerOff && elapsed <= getQuickThreshold();
    const shielded = !isCorrect && state.shieldCharges > 0;

    Array.from(el('optionsGrid').children).forEach((b) => { b.disabled = true; });
    renderer.triggerJump(optIdx, isCorrect, { isQuick, shielded });
  }

  function handleJumpLand(optIdx, isCorrect) {
    const q = state.currentQ;
    const buttons = Array.from(el('optionsGrid').children);
    if (buttons[q.answer]) buttons[q.answer].classList.add('is-correct');
    if (!isCorrect && buttons[optIdx]) buttons[optIdx].classList.add('is-wrong');

    if (isCorrect) {
      sfx.playLandGood(state.combo + 1);
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.firstTryCorrect += 1;
      discoverFrog();
      state.correctSinceFever += 1;
      state.bruised = false;

      const elapsed = getQuestionDuration() - state.qTimerLeft;
      const isQuick = !timerOff && elapsed <= getQuickThreshold();
      const quickBonus = isQuick ? (50 + (state.skills.legs || 0) * 35) : 0;
      const dewBonus = optIdx === state.dewdropIdx ? 40 : 0;
      const biomeMult = getBiomeIdxForQuestion(state.qIndex, state.totalQ) === 3 ? 1.5 : 1;
      const gain = Math.round((100 + state.combo * 15 + quickBonus + dewBonus) * biomeMult);
      state.score += gain;

      if (state.isBossWave) {
        renderer.triggerBossKnockout();
        state.score += 250;
        if (state.hasFour && Math.random() > 0.45) state.sonarCharges += 1;
        else state.focusCharges += 1;
        if (state.hearts < state.maxHearts) state.hearts += 1;
      }

      const newTier = getFrogTierFromCombo(state.combo);
      renderer.salute();
      renderer.setFrogState({ tier: newTier, bruised: false, shield: state.shieldCharges > 0 });
      updateHUD();

      state.pendingTimer = setTimeout(() => {
        if (state.correctSinceFever >= 3 && state.qIndex + 1 < state.totalQ) {
          state.correctSinceFever = 0;
          startFeverMode();
        } else {
          state.qIndex += 1;
          enterQuestion();
        }
      }, 650);
    } else {
      handleMistake(optIdx, 'wrong');
    }
  }

  function handleTimeout() {
    if (state.answeredThisQ || state.phase !== 'play') return;
    state.answeredThisQ = true;
    Array.from(el('optionsGrid').children).forEach((b) => { b.disabled = true; });
    const q = state.currentQ;
    if (q && el('optionsGrid').children[q.answer]) {
      el('optionsGrid').children[q.answer].classList.add('is-correct');
    }
    handleMistake(-1, 'timeout');
  }

  function handleMistake(optIdx, reason) {
    streak = 0;
    relay = 0;
    refreshWings();
    const q = state.currentQ;
    let shielded = false;
    if (state.shieldCharges > 0) {
      state.shieldCharges -= 1;
      shielded = true;
    } else {
      state.hearts = Math.max(1, state.hearts - 1);
      state.combo = 0;
      state.correctSinceFever = 0;
      state.bruised = true;
    }
    sfx.playSplash(shielded);
    renderer.setFrogState({
      tier: getFrogTierFromCombo(state.combo),
      bruised: state.bruised,
      shield: state.shieldCharges > 0
    });

    state.mistakes.push({
      qNum: state.qIndex + 1,
      question: q.question,
      correctOption: `${LABELS[q.answer]}. ${q.options[q.answer]}`,
      explanation: q.explanation,
      priority: reason === 'timeout' ? 2 : 3
    });

    updateHUD();
    state.phase = 'explain';
    renderer.setPaused(true);
    el('expBadge').textContent = shielded
      ? '🛡️ 荷葉浮力泡抵擋落水！'
      : (reason === 'timeout' ? '⏱️ 時間到！荷葉沉下去啦' : '💦 噗通！荷葉沉下去啦');
    el('expTitle').textContent = shielded
      ? '好險！浮力泡幫你守住了帥臉！'
      : '哎呀～右眼撞出紫眼大腫包了！';
    el('expCorrectText').textContent = `${LABELS[q.answer]}. ${q.options[q.answer]}`;
    el('expBodyText').textContent = q.explanation;
    el('explanationModal').classList.add('active');
  }

  function startFeverMode() {
    stopTimers();
    state.feverCount += 1;
    const isSprint = state.feverCount % 2 === 0;
    state.phase = isSprint ? 'sprint' : 'fever';
    if (document.hidden && !state.paused) togglePause();
    state.feverLeft = FEVER_DURATION_SEC;
    el('feverOverlayBar').classList.remove('hidden');
    el('feverSecText').textContent = `${state.feverLeft.toFixed(1)}s`;
    el('feverProgressFill').style.width = '100%';

    if (isSprint) {
      el('feverBarTag').textContent = '🪷 荷葉極速連環跳';
      el('feverBarSub').textContent = '狂點畫布或下方大鈕連跳 8 步，撞開黃金寶箱 +200！';
      el('btnSprintTap')?.classList.remove('hidden');
      renderer.setMode('sprint');
      showBanner('🪷 連對 3 題！荷葉極速連環跳奪寶！', 1600);
    } else {
      el('feverBarTag').textContent = '✨ 螢火蟲狂熱捕食潮';
      el('feverBarSub').textContent = '快點或滑過金蜻蜓與螢火蟲，讓厚唇蛙極速吐舌狂吃！';
      el('btnSprintTap')?.classList.add('hidden');
      renderer.setMode('fever');
      showBanner('✨ 連對 3 題！螢火蟲狂熱捕食潮開始！', 1600);
    }

    state.feverInterval = setInterval(() => {
      if (state.paused) return;
      state.feverLeft -= 0.1;
      el('feverSecText').textContent = `${Math.max(0, state.feverLeft).toFixed(1)}s`;
      el('feverProgressFill').style.width = `${clampPercent((state.feverLeft / FEVER_DURATION_SEC) * 100)}%`;
      if (state.feverLeft <= 0) finishFeverAndOpenDraft();
    }, 100);
  }

  function finishFeverAndOpenDraft() {
    if (!['fever', 'sprint'].includes(state.phase)) return;
    clearTimeout(state.pendingTimer);
    clearInterval(state.feverInterval);
    state.feverInterval = null;
    el('feverOverlayBar').classList.add('hidden');
    el('btnSprintTap')?.classList.add('hidden');
    renderer.setMode('play');

    state.phase = 'draft';
    const choices = shuffle(SKILL_CATALOG.filter(sk => state.hasFour || !['sonar', 'aura'].includes(sk.id))).slice(0, 3);
    const grid = el('draftCardsGrid');
    grid.innerHTML = choices.map((sk) => `
      <button type="button" class="draft-option-card" data-skill="${sk.id}">
        <span class="draft-icon">${sk.icon}</span>
        <span class="draft-tag">${sk.tag}</span>
        <span class="draft-name">${sk.name}</span>
        <span class="draft-desc">${sk.desc}</span>
      </button>
    `).join('');
    Array.from(grid.children).forEach((btn) => {
      btn.addEventListener('click', () => {
        applySkill(btn.dataset.skill);
        el('draftModal').classList.remove('active');
        state.qIndex += 1;
        enterQuestion();
      });
    });
    el('draftModal').classList.add('active');
  }

  function applySkill(id) {
    state.skills[id] = (state.skills[id] || 0) + 1;
    if (id === 'shield') {
      state.shieldCharges += 1;
      if (state.hearts < state.maxHearts) state.hearts += 1;
    } else if (id === 'focus') {
      state.focusCharges += 2;
    } else if (id === 'sonar') {
      state.sonarCharges += 2;
    }
    renderer.setFrogState({ shield: state.shieldCharges > 0 });
    updateHUD();
  }

  function activateSonarHint() {
    if (state.phase !== 'play' || state.paused || state.sonarCharges <= 0 || state.sonarUsedThisQ || !state.currentQ) return;
    if (state.currentQ.options.length !== 4) return;
    const wrongs = [0, 1, 2, 3].filter((i) => i !== state.currentQ.answer && !state.eliminatedIndices.includes(i));
    if (wrongs.length < 1) return;
    const pick = shuffle(wrongs).slice(0, 2);
    state.sonarCharges -= 1;
    state.sonarUsedThisQ = true;
    state.eliminatedIndices.push(...pick);
    sfx.playFocus();
    renderer.sinkDecoyPads(pick);
    const buttons = Array.from(el('optionsGrid').children);
    pick.forEach((idx) => {
      if (buttons[idx]) {
        buttons[idx].disabled = true;
        buttons[idx].classList.add('is-eliminated');
      }
    });
    updateHUD();
  }

  function populateReportModal(showReplay) {
    const pct = state.totalQ > 0 ? Math.round((state.firstTryCorrect / state.totalQ) * 100) : 0;
    const tMeta = getTierMeta(getFrogTierFromCombo(state.maxCombo));
    el('reportStatsGrid').innerHTML = `
      <div class="r-stat"><span class="rk">首答正確率</span><span class="rv">${pct}%</span></div>
      <div class="r-stat"><span class="rk">過河總積分</span><span class="rv">${state.score}</span></div>
      <div class="r-stat"><span class="rk">最高連擊</span><span class="rv">×${state.maxCombo}</span></div>
      <div class="r-stat"><span class="rk">最高形態</span><span class="rv">${tMeta.icon} ${tMeta.name}</span></div>
    `;

    const list = el('reportMistakesList');
    if (!state.mistakes.length) {
      list.innerHTML = '<div class="mistake-item"><div class="ma">🎉 太強了！全程零落水，完美橫渡生態大河！</div></div>';
    } else {
      list.innerHTML = state.mistakes.slice(0, 3).map((m, i) => `
        <div class="mistake-item">
          <div class="mq">錯題 ${i + 1}（第 ${m.qNum} 題）：${escapeHtml(m.question)}</div>
          <div class="ma">✅ 正確荷葉：${escapeHtml(m.correctOption)}</div>
          <div class="me">💡 ${escapeHtml(m.explanation)}</div>
        </div>
      `).join('');
    }
    el('btnReplayFromReport').classList.toggle('hidden', !showReplay);
  }

  function startDebrief() {
    stopTimers();
    state.endMs = Date.now() - state.startTimeMs - state.pausedAccumMs;
    state.retryList = [...state.mistakes].sort((a, b) => b.priority - a.priority).slice(0, 3);
    state.retryIndex = 0;
    state.recovered = 0;
    state.phase = 'retry';
    renderer.setPaused(true);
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
      const knowledge = state.firstTryCorrect === state.totalQ ? '全對過河神' : pct >= 80 ? '濕地達人' : '池畔見習蛙';
      const tMeta = getTierMeta(getFrogTierFromCombo(state.maxCombo));
      const nextUnlock = goals.findIndex(n => n > discoveries);
      el('endLabel').textContent = nextUnlock < 0
        ? '飛翼 ' + wings + ' / 3　' + mission()
        : '隱藏圖鑑 ' + nextUnlock + ' / 3　同頁再玩，答對 ' + (goals[nextUnlock] - discoveries) + ' 題就能解鎖' + getTierMeta(nextUnlock + 6).name;
      el('endTitle').textContent = `${tMeta.icon} ${tMeta.name} · 最高連擊 ×${state.maxCombo}`;
      feedback.innerHTML = `
        ${wings ? '<div class="flight-award"><img alt="" src="' + wingPath(wings) + '"><strong>' + styles[wings] + ' 已收藏</strong>' + (wings === 3 ? '再玩挑戰每連對 3 題跑一輪' : '同頁再玩可繼續換裝') + '</div>' : ''}
        <div class="medals-grid">
          <div class="medal-box">
            <div>📘 生物知識勳章</div>
            <strong>${knowledge}</strong>
            <span>首答 ${state.firstTryCorrect} / ${state.totalQ} 題（${pct}%）</span>
          </div>
          <div class="medal-box">
            <div>🐸 厚唇蛙王勳章</div>
            <strong>${tMeta.name}</strong>
            <span>捕獲蜻蜓 ${state.dragonflies} 隻 · 積分 ${state.score}</span>
          </div>
        </div>
        <p>${state.retryList.length ? `錯題重跳答對 ${state.recovered} / ${state.retryList.length} 題（不影響首答正式分數）。` : '全程零落水，完美保持帥氣不腫眼！'}</p>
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
    el('endLabel').textContent = `落水錯題重跳 ${state.retryIndex + 1} / ${state.retryList.length} · 不扣首答分數`;
    el('endTitle').textContent = q.question;
    let answered = false;
    q.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.innerHTML = `<span class="opt-letter">${LABELS[i]}</span><span class="opt-text">${escapeHtml(opt)}</span>`;
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        Array.from(grid.children).forEach((b) => { b.disabled = true; });
        grid.children[q.answer].classList.add('is-correct');
        const ok = i === q.answer;
        if (ok) { state.recovered += 1; sfx.playLandGood(2); }
        else btn.classList.add('is-wrong');
        feedback.textContent = (ok ? '跳對了！' : `正確荷葉是 ${LABELS[q.answer]}「${q.options[q.answer]}」。`) + ' ' + q.explanation;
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
    const tMeta = getTierMeta(getFrogTierFromCombo(state.maxCombo));
    const errorCount = state.mistakes.length;
    const keywords = errorCount === 0
      ? '全對無錯題'
      : state.mistakes.slice(0, 3).map((m) => `第${m.qNum}題`).join('、');

    populateReportModal(true);

    if (typeof window.showScoreSubmitModal === 'function') {
      window.showScoreSubmitModal({
        theme: 'nature',
        gameTitle: GAME_TITLE,
        gameId: GAME_ID,
        score: accuracyPct,
        scoreDisplay: `${accuracyPct} 分（${tMeta.icon} ${tMeta.name} · 最高 ×${state.maxCombo} 連擊）`,
        duration: durationStr,
        accuracy: `${state.firstTryCorrect}/${state.totalQ} (${accuracyPct}%)`,
        errorCount,
        keywords,
        onViewAnswers: () => {
          populateReportModal(false);
          el('reportModal').classList.add('active');
        },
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

  function holdPanel(opening) {
    if (!state.started || state.finished) return;
    if (opening && state.paused) return;
    if (opening) {
      state.paused = true;
      state.pauseStartMs = Date.now();
    } else if (state.paused) {
      state.pausedAccumMs += Date.now() - state.pauseStartMs;
      state.pauseStartMs = 0;
      state.paused = false;
    }
    renderer.setPaused(state.paused);
    updateHUD();
  }

  function togglePause() {
    if (!state.started || state.finished || !['play','fever','sprint'].includes(state.phase)) return;
    holdPanel(!state.paused);
    el('teacherPauseModal').classList.toggle('active', state.paused);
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
      el('qProgressBadge').textContent = `🪷 第 1 / ${targetQCount} 題`;
      el('qNumberBadge').textContent = `第 1 / ${targetQCount} 題`;
    }
    updateCampaignPreviewUI();
    renderRouteBar();
  }

  // Page-local cosmetic collection. Replays keep progress on this page only.
  let discoveries = 0;
  const goals = [1, 3, 6];
  const lines = ['我沒睡，我在想答案。', '先看我，再看題目。', '這一跳，給你個讚！'];

  let wings = 0, worn = 0, streak = 0, relay = 0, laps = 0;
  const styles = ['原貌', '冰晶翼', '蓮花翼', '金羽翼'];
  const wingPath = i => 'art/wing-' + i + '.webp';
  function mission() {
    if (!wings) return '集齊 3 隻隱藏蛙，獲得冰晶翼';
    if (wings === 1) return '再答對 ' + (8 - discoveries) + ' 題得蓮花翼';
    if (wings === 2) return '連對 ' + streak + ' / 2 題得金羽翼';
    return '連對 ' + relay + ' / 3・接力 ' + laps + ' 輪';
  }

  function wear(i) {
    worn = i;
    renderer?.wearWing(i);
    const preview = el('heroWing');
    preview.hidden = !i;
    if (i) preview.src = wingPath(i);
    refreshWings();
  }

  function refreshWings() {
    const cycle = el('wingCycle');
    cycle.hidden = !wings;
    if (wings) {
      cycle.querySelector('img').src = worn ? wingPath(worn) : getTierMeta(1).img;
      cycle.querySelector('span').textContent = styles[worn] + ' ⇄ 換裝';
      cycle.dataset.quest = mission();
    }
    el('wardrobe').querySelectorAll('button').forEach((b,i) => {
      b.disabled = i > wings;
      b.setAttribute('aria-pressed', String(i === worn));
      b.querySelector('small').textContent = i > wings ? ['', '集齊隱藏蛙', '集齊後再對 2 題', '拿蓮花翼後連對 2 題'][i] : i === worn ? '穿戴中' : '點我換裝';
    });
    if (el('wingTab').getAttribute('aria-pressed') === 'true') el('squadTip').textContent = mission();
  }

  function showSquad(rare, dressing = false) {
    el('wingTab').setAttribute('aria-pressed', String(dressing));
    el('wardrobe').classList.toggle('hidden', !dressing);
    el('mainSquad').setAttribute('aria-pressed', String(!rare && !dressing));
    el('rareSquad').setAttribute('aria-pressed', String(rare));
    el('frogSquadPicker').classList.toggle('hidden', rare || dressing);
    el('rareCards').classList.toggle('hidden', !rare);
    el('squadTip').textContent = dressing ? mission() : rare ? '答對就累積，答錯不扣。同頁再玩保留，重整歸零。' : '選一隻蛙，陪你過河！';
  }

  function refreshCollection() {
    el('foundCount').textContent = goals.filter(n => discoveries >= n).length + ' / 3';
    document.querySelectorAll('#rareCards button').forEach((card, i) => {
      const left = goals[i] - discoveries;
      card.disabled = left > 0;
      card.querySelector('small').textContent = left > 0 ? '再答對 ' + left + ' 題' : lines[i];
    });
  }

  function discoverFrog() {
    const index = goals.indexOf(++discoveries);

    if (wings === 3) {
      relay++;
      if (relay === 3) {
        laps++;
        relay = 0;
        renderer.addFloat(renderer.W * .5, renderer.H * .52, '飛翼接力完成 ×' + laps, '#ffec94', '#134739');
      }
    }
    if (wings === 2) streak++;
    if (discoveries === 6 || discoveries === 8 || (wings === 2 && streak >= 2)) {
      wear(++wings);
    } else refreshWings();
    refreshCollection();
    if (index < 0) return;
    const meta = getTierMeta(index + 6);
    const notice = el('newFriend');
    notice.querySelector('img').src = meta.img;
    notice.querySelector('span').textContent = '解鎖 ' + meta.name + '　點我出戰';
    notice.onclick = () => {
      document.querySelectorAll('#rareCards button')[index].click();
      notice.hidden = true;
    };
    notice.hidden = false;
    notice.getAnimations().forEach(anim => { anim.currentTime = 0; });
  }

  function bindEvents() {
    styles.forEach((name,i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = '<img alt="" src="' + (i ? wingPath(i) : getTierMeta(1).img) + '"><strong>' + name + '</strong><small></small>';
      b.onclick = () => wear(i);
      el('wardrobe').append(b);
    });
    refreshWings();
    el('wingTab').onclick = () => showSquad(false,true);
    el('wingCycle').onclick = () => wear((worn + 1) % (wings + 1));
    el('mainSquad').onclick = () => showSquad(false);
    el('rareSquad').onclick = () => showSquad(true);
    goals.forEach((_, i) => {
      const meta = getTierMeta(i + 6);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'evo-pill evo-pick';
      card.dataset.tier = i + 6;
      card.innerHTML = '<img class="evo-img" alt="" src="' + meta.img + '"><strong>' + meta.name + '</strong><small></small>';
      el('rareCards').append(card);
    });
    refreshCollection();
    document.querySelectorAll('#campaignQuickPills .camp-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (isLockedDispatch) return;
        targetQCount = clampCount(btn.dataset.count || 10);
        syncCountControlsUI();
      });
    });
    document.querySelectorAll('.briefing-card .evo-pick').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.briefing-card .evo-pick').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        el('newFriend').hidden = true;
        document.querySelector('.briefing-emblem').src = btn.querySelector('img').src;
        lockedFrogTier = parseInt(btn.dataset.tier || '0', 10) || 0;
        const t = getFrogTierFromCombo(state.combo);
        renderer?.setFrogState({ tier: t, bruised: false, evoFlash: true });
        updateHUD();
      });
    });

    document.querySelectorAll('#speedGroup .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#speedGroup .seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedSpeed = btn.dataset.speed === 'slow' ? 'slow' : 'normal';
      });
    });

    el('btnLaunchGame').addEventListener('click', () => {
      sfx.unlock();
      el('briefingModal').classList.remove('active');
      el('btnCloseBriefing').classList.remove('hidden');
      prepareAndStartGame({ bonus: false });
    });
    el('btnCloseBriefing').addEventListener('click', () => { el('briefingModal').classList.remove('active'); holdPanel(false); });

    el('btnAckExplanation').addEventListener('click', () => {
      el('explanationModal').classList.remove('active');
      renderer.setPaused(false);
      state.qIndex += 1;
      enterQuestion();
    });

    el('btnSkipFever').addEventListener('click', finishFeverAndOpenDraft);

    el('btnFocusSlow').addEventListener('click', () => {
      sfx.unlock();
      activateFocusSlow();
    });
    el('btnSonarHint')?.addEventListener('click', () => {
      sfx.unlock();
      activateSonarHint();
    });
    el('btnSprintTap')?.addEventListener('click', () => {
      sfx.unlock();
      renderer?.sprintStep();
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
      if (['jumping','loading'].includes(state.phase)) return;
      holdPanel(true);
      el('btnCloseBriefing').classList.toggle('hidden', !state.started);
      el('btnLaunchGame').textContent = state.started ? '重新開局' : '準備好了，起跳！ →';
      el('btnCloseBriefing').textContent = '繼續本局';
      showSquad(lockedFrogTier >= 6);
      el('briefingModal').classList.add('active');
    });
    el('btnReport').addEventListener('click', () => {
      if (['jumping','loading'].includes(state.phase)) return;
      holdPanel(true);
      populateReportModal(state.finished);
      el('reportModal').classList.add('active');
    });
    el('btnCloseReport').addEventListener('click', () => { el('reportModal').classList.remove('active'); holdPanel(false); });
    el('btnReplayFromReport').addEventListener('click', () => {
      el('reportModal').classList.remove('active');
      prepareAndStartGame({ bonus: false });
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !state.paused && ['play','sprint','fever'].includes(state.phase)) togglePause();
    });
    el('btnPause').addEventListener('click', togglePause);
    el('btnResumeGame').addEventListener('click', togglePause);
    el('btnSound').addEventListener('click', () => {
      sfx.unlock();
      sfx.muted = !sfx.muted;
      el('btnSound').textContent = sfx.muted ? '🔇' : '🔊';
    });

    window.addEventListener('keydown', (e) => {
      if (document.querySelector('.pond-modal-overlay.active:not(#teacherPauseModal)')) return;
      if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
      if (e.code === 'Space' && state.started && !state.finished && state.phase !== 'retry' && state.phase !== 'awards') {
        e.preventDefault();
        if (state.phase === 'sprint' && !state.paused) renderer?.sprintStep();
        else togglePause();
      } else if ((e.key === 'f' || e.key === 'F' || e.key === 'Shift') && state.phase === 'play') {
        activateFocusSlow();
      } else if ((e.key === 'e' || e.key === 'E') && state.phase === 'play') {
        activateSonarHint();
      }
    });
  }

  // 接聽大廳一統一外殼登入完成事件
  window.addEventListener('biogame:identity', ({ detail }) => {
    el('studentBadge').textContent = '🎒 ' + detail.class.replace(/^七/, '7') + ' · ' + detail.seat + ' ' + detail.name;
  });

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
    syncUnitSelects();
    syncCountControlsUI();
    el('briefingModal').classList.add('active');
  });

  window.addEventListener('DOMContentLoaded', async () => {
    renderer = new window.LilypadRenderer(el('pondCanvas'), {
      onFirstGesture: () => sfx.unlock(),
      onJumpStart: () => sfx.playJump(),
      onJumpLand: (idx, isCorrect) => handleJumpLand(idx, isCorrect),
      onPadClick: (idx) => submitAnswer(idx),
      onHoverPad: (idx) => {
        Array.from(el('optionsGrid').children).forEach((b, i) => {
          b.classList.toggle('is-aimed', i === idx);
        });
      },
      onBugCaught: ({ isFever }) => {
        sfx.playTongue(isFever);
        state.dragonflies += 1;
        const mult = 1 + (state.skills.tongue || 0) * 0.4;
        state.score += Math.round((isFever ? 35 : 40) * mult);
        updateHUD();
      },
      onLotusCaught: () => {
        sfx.playLandGood(3);
        state.score += 45;
        if (state.hasFour && Math.random() > 0.5) state.sonarCharges += 1;
        else state.focusCharges += 1;
        updateHUD();
      },
      onBossTap: () => {
        sfx.playTongue(false);
        state.score += 25;
        updateHUD();
      },
      onSprintStep: (step) => {
        sfx.tone(440 + step * 52, 520 + step * 58, 0.11, 'triangle', 0.12);
        state.score += 20;
        updateHUD();
      },
      onSprintComplete: () => {
        sfx.playVictory();
        state.score += 200;
        updateHUD();
        state.feverLeft = Math.min(state.feverLeft, 0.65);
      }
    });

    bindEvents();
    await loadManifestUnits();
    syncCountControlsUI();
  });
})();

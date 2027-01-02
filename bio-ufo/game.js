/* =========================================================
   UFO 綁架大逃亡：星際牧場保衛戰 — game.js (V2.0)
   - 支援小組逃亡競賽 (2~5組) 與 個人極限逃亡 (solo)
   - 選項自動洗牌、5秒討論雷達鎖、連對充能、戰術道具、EMP逆轉砲
   - 完整對齊大廳一：教師預覽 / 派卷守門員 / 學生實名 / 8088 PIN 鎖
   - 四分頁教師設定與 QR Code 派卷後台 + 全組課堂戰報 (CSV/TXT/A4/重答)
   ========================================================= */
(function () {
  'use strict';

  const GAME_TITLE = 'UFO 綁架大逃亡：星際牧場保衛戰';
  const GAME_ID = 'bio-ufo';
  const MANIFEST_URL = '../questions/manifest.json';
  const LABELS = ['A', 'B', 'C', 'D'];
  const $ = (id) => document.getElementById(id);

  // 內建 24 題七年級生物精選題庫
  const DEFAULT_QUESTIONS = [
    { question: '使用複式顯微鏡觀察細胞時，若影像過暗，應該調整哪個構造？', options: ['光圈與反光鏡', '粗調節輪', '細調節輪', '旋轉盤'], answer: 0, difficulty: '易', explanation: '光圈大小與反光鏡角度（平面／凹面）負責控制進光量。' },
    { question: '植物細胞與動物細胞相比，植物細胞通常多出哪兩項構造？', options: ['細胞壁與葉綠體', '細胞核與粒線體', '細胞膜與細胞質', '液泡與細胞核'], answer: 0, difficulty: '易', explanation: '植物細胞具有支持保護的細胞壁，以及行光合作用的葉綠體（綠色部位）。' },
    { question: '細胞中負責行呼吸作用、產生能量的「發電廠」是哪個胞器？', options: ['粒線體', '葉綠體', '液泡', '細胞核'], answer: 0, difficulty: '易', explanation: '粒線體分解養分釋放能量，供應細胞生命活動所需。' },
    { question: '物質從高濃度區域自然移動到低濃度區域的現象稱為什麼？', options: ['擴散作用', '滲透作用', '主動運輸', '光合作用'], answer: 0, difficulty: '易', explanation: '擴散作用不需消耗能量，粒子由高濃度向低濃度移動直到均勻分布。' },
    { question: '將紅血球放入清水中，紅血球會發生什麼變化？', options: ['膨脹甚至破裂', '萎縮皺掉', '維持原狀', '分裂成兩個'], answer: 0, difficulty: '易', explanation: '清水濃度低於細胞內，水分會透過滲透作用大量進入紅血球導致膨脹破裂。' },
    { question: '動物體組成層次由小到大的正確排列順序是？', options: ['細胞→組織→器官→器官系統→個體', '細胞→器官→組織→器官系統→個體', '組織→細胞→器官→個體', '細胞→器官系統→器官→組織'], answer: 0, difficulty: '易', explanation: '動物體組成層次為：細胞 → 組織 → 器官 → 器官系統 → 個體。' },
    { question: '植物體的組成層次中，缺少下列哪一個層次？', options: ['器官系統', '組織', '器官', '細胞'], answer: 0, difficulty: '易', explanation: '植物沒有「器官系統」，由根、莖、葉、花、果實、種子等器官直接組成個體。' },
    { question: '人體消化道中，負責吸收絕大部分養分的主要器官是？', options: ['小腸', '食道', '胃', '大腸'], answer: 0, difficulty: '易', explanation: '小腸內壁有大量絨毛，可大幅增加吸收面積，是吸收養分的主要場所。' },
    { question: '唾液中含有的酵素主要能初步分解哪一種養分？', options: ['澱粉', '蛋白質', '脂質', '纖維素'], answer: 0, difficulty: '易', explanation: '唾液澱粉酶可將澱粉初步分解為麥芽糖。' },
    { question: '膽汁是由哪一個器官製造，並儲存在膽囊中協助乳化脂質？', options: ['肝臟', '胃', '胰臟', '小腸'], answer: 0, difficulty: '易', explanation: '肝臟製造膽汁、膽囊儲存膽汁，膽汁不含酵素但能乳化脂質。' },
    { question: '植物行光合作用時，主要在哪個構造進行並釋放何種氣體？', options: ['葉綠體；氧氣', '粒線體；二氧化碳', '葉綠體；二氧化碳', '細胞質；氧氣'], answer: 0, difficulty: '易', explanation: '光合作用在葉綠體進行，分解水分子並釋放出氧氣。' },
    { question: '植物莖中負責將水分由根部向上運輸到葉片的構造是？', options: ['木質部', '韌皮部', '形成層', '表皮細胞'], answer: 0, difficulty: '易', explanation: '木質部負責單向由下往上運輸水分與礦物質。' },
    { question: '葉片上負責控制氣體進出與水分蒸散的氣孔是由何者圍成的？', options: ['保衛細胞', '表皮細胞', '葉肉細胞', '角質層'], answer: 0, difficulty: '易', explanation: '兩兩成對的保衛細胞圍成氣孔，並內含葉綠體可調節氣孔開閉。' },
    { question: '人體血液中，負責運送氧氣且成熟後沒有細胞核的血球是？', options: ['紅血球', '白血球', '血小板', '淋巴球'], answer: 0, difficulty: '易', explanation: '成熟哺乳類紅血球呈雙凹圓盤狀且無細胞核，內含血紅素可攜帶氧氣。' },
    { question: '心臟的四個腔室中，將充氧血打向全身（體循環起點）的是？', options: ['左心室', '左心房', '右心房', '右心室'], answer: 0, difficulty: '中', explanation: '左心室肌肉最厚實，負責將充氧血經主動脈送往全身。' },
    { question: '人體內管壁最薄、僅由單層細胞構成，負責物質交換的血管是？', options: ['微血管', '動脈', '靜脈', '淋巴管'], answer: 0, difficulty: '易', explanation: '微血管管壁僅一層細胞厚且血流最慢，最適合氣體與養分交換。' },
    { question: '手碰到滾燙熱水立刻縮回，這個反射動作的控制中樞位於？', options: ['脊髓', '大腦', '小腦', '腦幹'], answer: 0, difficulty: '易', explanation: '四肢與軀幹的縮回反射由脊髓直接控制，反應速度比經過大腦快。' },
    { question: '維持身體平衡、協調肌肉運動的主要腦部構造是？', options: ['小腦', '大腦', '腦幹', '脊髓'], answer: 0, difficulty: '易', explanation: '小腦負責平衡感與精細動作的協調。' },
    { question: '有「生命中樞」之稱，負責控制呼吸與心跳節律的構造是？', options: ['腦幹', '大腦', '小腦', '脊髓'], answer: 0, difficulty: '易', explanation: '腦幹控制心跳、呼吸、吞嚥與血壓等維持生命的基本功能。' },
    { question: '進食後血糖升高，胰島會分泌哪一種激素促使血糖降低？', options: ['胰島素', '升糖素', '腎上腺素', '甲狀腺素'], answer: 0, difficulty: '易', explanation: '胰島素促使細胞吸收利用葡萄糖，並將多餘葡萄糖轉為肝糖儲存。' },
    { question: '遇到緊急危險時，體內大量分泌使心跳加快與血壓升高的激素是？', options: ['腎上腺素', '生長激素', '胰島素', '副甲狀腺素'], answer: 0, difficulty: '易', explanation: '腎上腺素能讓人體迅速進入「戰鬥或逃跑」的備戰狀態。' },
    { question: '植物向著光源彎曲生長的「向光性」，主要與哪種激素分布不均有關？', options: ['生長素', '乙烯', '葉綠素', '胰島素'], answer: 0, difficulty: '中', explanation: '生長素會往背光側移動，使背光側細胞伸長較快，造成莖向光彎曲。' },
    { question: '人體泌尿系統中，負責過濾血液並形成尿液的器官是？', options: ['腎臟', '膀胱', '輸尿管', '尿道'], answer: 0, difficulty: '易', explanation: '腎臟過濾血液中的含氮廢物（尿素）與多餘水分形成尿液。' },
    { question: '人體呼吸運動中，吸氣時橫膈與肋骨的變化為何？', options: ['橫膈下降、肋骨上升', '橫膈上升、肋骨下降', '橫膈下降、肋骨下降', '橫膈上升、肋骨上升'], answer: 0, difficulty: '中', explanation: '吸氣時橫膈收縮下降、肋骨上舉，使胸腔體積變大、壓力變小而吸入空氣。' }
  ];

  // 八組原生 3D 動物角色（注意：pilot5.webp 為外星飛碟，新角色 5~7 採 racer5~7.webp）
  const TEAM_PRESETS = [
    { id: 0, animal: '乳牛', defaultName: '第 1 組 乳牛', short: '1 組', color: '#38bdf8', avatar: 'art/pilot0.webp' },
    { id: 1, animal: '綿羊', defaultName: '第 2 組 綿羊', short: '2 組', color: '#f472b6', avatar: 'art/pilot1.webp' },
    { id: 2, animal: '小豬', defaultName: '第 3 組 小豬', short: '3 組', color: '#fb923c', avatar: 'art/pilot2.webp' },
    { id: 3, animal: '羊駝', defaultName: '第 4 組 羊駝', short: '4 組', color: '#a78bfa', avatar: 'art/pilot3.webp' },
    { id: 4, animal: '牧羊犬', defaultName: '第 5 組 牧羊犬', short: '5 組', color: '#4ade80', avatar: 'art/pilot4.webp' },
    { id: 5, animal: '小馬', defaultName: '第 6 組 小馬', short: '6 組', color: '#facc15', avatar: 'art/racer5.webp' },
    { id: 6, animal: '小兔', defaultName: '第 7 組 小兔', short: '7 組', color: '#fb7185', avatar: 'art/racer6.webp' },
    { id: 7, animal: '橘貓', defaultName: '第 8 組 橘貓', short: '8 組', color: '#2dd4bf', avatar: 'art/racer7.webp' }
  ];

  const ALIEN_EVENTS = [
    { icon: '🪨', title: '飛碟吸錯大石頭！', desc: '外星人瞄準失誤，吸進一顆牧場大石頭卡住艙門！所有隊伍自動前進 +0.5 步。', apply: (st) => st.teams.forEach((t) => { t.score += 0.5; }) },
    { icon: '⚡', title: '神秘麥田圈捷徑', desc: '目前落後的組別發現發光麥田圈，一口氣往前衝刺 +1 步！', apply: (st) => getTrailingTeams(st.teams).forEach((t) => { t.score += 1; }) },
    { icon: '🛸', title: '低重力強風', desc: '飛碟引擎掀起強風，領先組被吹退 0.5 步，大家距離拉近了！', apply: (st) => getLeadingTeams(st.teams).forEach((t) => { t.score = Math.max(0, t.score - 0.5); }) },
    { icon: '🥤', title: '外星能量飲料', desc: '天上掉下一箱發光飲料，目前輪到的隊伍喝下後 +0.5 步！', apply: (st) => { st.teams[st.currentTeamIdx].score += 0.5; } },
    { icon: '🌀', title: '時空小錯亂', desc: '牽引光束閃了一下，但什麼事都沒發生……全場虛驚一場！', apply: () => {} },
    { icon: '🌟', title: '幸運流星雨', desc: '流星劃過極光夜空，步數最少的組別獲得星光庇佑 +0.5 步！', apply: (st) => getTrailingTeams(st.teams).forEach((t) => { t.score += 0.5; }) }
  ];

  const TAUNT_OK = ['居然掙脫光束了？！', '可惡，跑太快啦！', '引擎過熱追不上！', '這題你們也會？！'];
  const TAUNT_WRONG = ['哈哈，抓到機會囉！', '再答錯就要升空了！', '牽引光束預熱中～', '滑倒囉，快點起來！'];
  const TAUNT_FEVER = ['🚨 雙倍衝刺啟動！', '全速鎖定最後一名！'];

  // ---------- 網址參數與儲存金鑰 ----------
  const params = new URLSearchParams(location.search);
  const urlUnit = params.get('unit') || params.get('file') || '';
  const urlMode = params.get('mode') || '';
  const urlQCount = parseInt(params.get('qcount') || '', 10);
  const urlTimerOff = params.get('timer') === 'off';
  const isTeacherPreview = window.BioGameSuite && typeof window.BioGameSuite.isTeacherPreview === 'function'
    ? window.BioGameSuite.isTeacherPreview()
    : (params.get('preview') === 'teacher' && params.get('student') !== '1');
  const hasDispatchUnit = Boolean(urlUnit);

  const SETTINGS_KEY = 'bio_ufo_teacher_settings_v2';
  const SNAPSHOT_KEY = 'bio_ufo_snapshot_v2';
  const REPORTS_KEY = isTeacherPreview ? 'bio_ufo_preview_reports_v2' : 'bio_ufo_class_reports_v2';

  const readJson = (key, fb) => {
    try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fb; } catch (_) { return fb; }
  };
  const clampNum = (v, fb, min, max) => Number.isFinite(Number(v)) ? Math.min(max, Math.max(min, Math.round(Number(v)))) : fb;

  function normalizeConfig(raw = {}) {
    const mode = ['group-tablet', 'projector', 'solo'].includes(raw.mode || raw.m) ? (raw.mode || raw.m) : 'group-tablet';
    const namesRaw = raw.names || raw.n || {};
    const names = {};
    if (namesRaw && typeof namesRaw === 'object') {
      Object.entries(namesRaw).forEach(([k, v]) => {
        if (/^[0-7]$/.test(k) && typeof v === 'string' && v.trim()) names[k] = v.trim().slice(0, 20);
      });
    }
    const itemsRaw = raw.items || raw.i || {};
    return {
      mode,
      teamCount: clampNum(raw.teamCount ?? raw.c, 4, 2, 8),
      totalRounds: clampNum(raw.totalRounds ?? raw.r, 4, 2, 6),
      paceMode: clampNum(raw.paceMode ?? raw.pm, 0, 0, 3),
      tieMode: (raw.tieMode || raw.t) === 'buzz' ? 'buzz' : 'turn',
      lockTimer: raw.lockTimer !== undefined ? Boolean(raw.lockTimer) : (raw.l !== undefined ? Boolean(raw.l) : true),
      qTimeSec: clampNum(raw.qTimeSec ?? raw.qt, 0, 0, 120),
      randomEvents: raw.randomEvents !== undefined ? Boolean(raw.randomEvents) : (raw.e !== undefined ? Boolean(raw.e) : true),
      showDuty: raw.showDuty !== undefined ? Boolean(raw.showDuty) : (raw.d !== undefined ? Boolean(raw.d) : true),
      dutyText: typeof (raw.dutyText || raw.dt) === 'string' ? String(raw.dutyText || raw.dt).trim().slice(0, 60) : '關窗、關門、關燈與檢查歸還平板車',
      soloQCount: clampNum(raw.soloQCount ?? raw.q, 10, 5, 25),
      items: {
        fifty: clampNum(itemsRaw.fifty ?? itemsRaw.x, 1, 0, 9),
        shield: clampNum(itemsRaw.shield ?? itemsRaw.s, 1, 0, 9)
      },
      names
    };
  }

  function decodeHashConfig() {
    try {
      const encoded = new URLSearchParams(location.hash.slice(1)).get('ufo');
      if (!encoded) return null;
      const b64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
      const jsonStr = new TextDecoder().decode(Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0)));
      return JSON.parse(jsonStr);
    } catch (_) {
      return null;
    }
  }

  function encodeHashConfig(cfg) {
    const compact = {
      m: cfg.mode, c: cfg.teamCount, r: cfg.totalRounds, pm: cfg.paceMode, t: cfg.tieMode,
      l: cfg.lockTimer ? 1 : 0, qt: cfg.qTimeSec, e: cfg.randomEvents ? 1 : 0,
      d: cfg.showDuty ? 1 : 0, dt: cfg.dutyText, q: cfg.soloQCount,
      i: { x: cfg.items.fifty, s: cfg.items.shield }, n: cfg.names
    };
    const bytes = new TextEncoder().encode(JSON.stringify(compact));
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  const initialConfig = normalizeConfig(decodeHashConfig() || (isTeacherPreview ? readJson(SETTINGS_KEY, {}) : {}));
  if (urlMode && ['group-tablet', 'projector', 'solo'].includes(urlMode)) initialConfig.mode = urlMode;
  if (!isNaN(urlQCount) && urlQCount >= 5 && urlQCount <= 25) initialConfig.soloQCount = urlQCount;
  if (urlTimerOff) { initialConfig.lockTimer = false; initialConfig.qTimeSec = 0; }

  // ---------- Web Audio 合成音效 ----------
  const SoundFX = {
    ctx: null,
    enabled: true,
    init() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    },
    playTone(freq, type = 'sine', duration = 0.2, gainVal = 0.14, slideTo = null) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, this.ctx.currentTime + duration);
      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    },
    correct() {
      this.playTone(523.25, 'triangle', 0.13, 0.16);
      setTimeout(() => this.playTone(659.25, 'triangle', 0.13, 0.16), 90);
      setTimeout(() => this.playTone(783.99, 'triangle', 0.22, 0.18), 180);
    },
    wrong() { this.playTone(290, 'sawtooth', 0.34, 0.12, 110); },
    unlock() { this.playTone(880, 'sine', 0.1, 0.11, 1120); },
    alarm() {
      this.playTone(440, 'square', 0.17, 0.08, 620);
      setTimeout(() => this.playTone(440, 'square', 0.17, 0.08, 620), 210);
    },
    abduct() { this.playTone(220, 'sine', 1.25, 0.16, 980); }
  };

  // ---------- 遊戲全域狀態 ----------
  const state = {
    config: { ...initialConfig, items: { ...initialConfig.items }, names: { ...initialConfig.names } },
    draftNames: { ...initialConfig.names },
    draftItems: { ...initialConfig.items },
    selectedUnitFile: urlUnit ? urlUnit.replace(/^(\.\.\/)?questions\//, '') : 'FAST_DEFAULT',
    uploadedQuestions: [],
    rawBank: [...DEFAULT_QUESTIONS],
    bankName: '內建七年級生物精選題庫 (24 題)',
    deck: [],

    sessionId: '',
    startedAt: '',
    startMs: 0,
    teams: [],
    currentRound: 1,
    currentTeamIdx: 0,
    currentQuestion: null,
    phase: 'idle', // idle | playing | explain | emp | sudden_death | finale
    paused: false,
    isLocked: false,
    lockInterval: null,
    qTimerInterval: null,
    qTimeLeft: 0,
    soloIdx: 0,
    soloTotal: 10,
    soloUfoDist: 0, // 0..100, >=100 被飛碟追上
    shieldActive: false,
    empUsedTeams: new Set(),
    sdTeams: [],
    sdTurnPtr: 0,
    sdRoundResults: {},
    activeAdjustTeam: null,

    mistakes: [],
    ledger: [],
    log: [],
    lastReport: null,
    chosenReport: null,
    lastLoser: null,
    lastWon: false,
    retryList: [],
    retryIndex: 0,
    retryRecovered: 0
  };

  let toastTimer = null;
  let confirmResolver = null;
  let pendingTeacherAction = null;
  let dispatchTimer = null;
  let dispatchReady = false;

  // ---------- 工具函式 ----------
  const escapeHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const shuffle = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  const getTrailingTeams = (teams) => {
    if (!teams.length) return [];
    const min = Math.min(...teams.map((t) => t.score));
    return teams.filter((t) => t.score === min);
  };
  const getLeadingTeams = (teams) => {
    if (!teams.length) return [];
    const max = Math.max(...teams.map((t) => t.score));
    return teams.filter((t) => t.score === max);
  };
  const isFeverTime = () => {
    if (state.config.mode === 'solo' || state.phase !== 'playing') return false;
    const pace = resolveEffectivePace(state.config);
    return state.currentRound >= pace.feverStartRound;
  };

  function resolveEffectivePace(cfg = state.config) {
    const paceMode = clampNum(cfg.paceMode, 0, 0, 3);
    const isSolo = cfg.mode === 'solo';
    const baseGoal = isSolo
      ? Math.max(5, Math.round(cfg.soloQCount * 1.2))
      : Math.max(4, cfg.totalRounds * 2);

    let barnGoal = baseGoal;
    let lockSec = 5;
    let comboNeed = 2;
    let label = '智慧自動配速';
    let shortLabel = '✨ 智慧自動配速';

    if (paceMode === 1) {
      barnGoal = isSolo ? Math.max(4, Math.round(cfg.soloQCount * 1.0)) : Math.max(3, Math.round(baseGoal * 0.8));
      lockSec = 3;
      comboNeed = 2;
      label = '疾風快閃配速';
      shortLabel = '🚀 疾風快閃配速';
    } else if (paceMode === 2) {
      barnGoal = baseGoal;
      lockSec = 5;
      comboNeed = 2;
      label = '標準經典配速';
      shortLabel = '⚖️ 標準經典配速';
    } else if (paceMode === 3) {
      barnGoal = isSolo ? Math.max(6, Math.round(cfg.soloQCount * 1.35)) : Math.round(baseGoal * 1.25);
      lockSec = 6;
      comboNeed = 3;
      label = '深度耐力配速';
      shortLabel = '🧠 深度耐力配速';
    } else {
      // 0: 智慧自動配速（依組數／輪數／題數最佳化）
      barnGoal = baseGoal;
      if (cfg.teamCount >= 7) lockSec = 3;
      else if (cfg.teamCount >= 5) lockSec = 4;
      else lockSec = 5;
      comboNeed = isSolo
        ? (cfg.soloQCount >= 20 ? 3 : 2)
        : (cfg.totalRounds >= 6 ? 3 : 2);
      label = '智慧自動';
      shortLabel = '✨ 智慧自動配速';
    }

    if (!cfg.lockTimer || isSolo) lockSec = 0;
    const feverStartRound = cfg.totalRounds <= 2 ? 2 : Math.max(2, cfg.totalRounds - 1);
    const catchUpGap = paceMode === 0 ? 2.5 : Infinity;

    return { barnGoal, lockSec, comboNeed, feverStartRound, catchUpGap, label, shortLabel };
  }

  function isCatchUpEligible(team, allTeams, pace) {
    if (state.config.mode === 'solo' || state.currentRound < 2 || !allTeams.length) return false;
    const minScore = Math.min(...allTeams.map((t) => t.score));
    if (team.score === minScore) return true;
    if (Number.isFinite(pace.catchUpGap)) {
      const maxScore = Math.max(...allTeams.map((t) => t.score));
      if (maxScore - team.score >= pace.catchUpGap) return true;
    }
    return false;
  }
  const teamNameFor = (idx) => {
    if (state.config.mode === 'solo') return '星際逃亡者';
    const custom = state.config.names[idx];
    return (custom && custom.trim()) || TEAM_PRESETS[idx]?.defaultName || `第 ${idx + 1} 組`;
  };
  const toolsOpen = () => {
    return ['teacher-settings-modal', 'report-modal', 'confirm-modal', 'teacher-pin-modal', 'retry-modal', 'empModal', 'eventModal']
      .some((id) => !$(id)?.classList.contains('hidden'));
  };

  function showToast(msg, ms = 2200) {
    const el = $('toast-banner');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms);
  }

  function showConfirm(title, desc) {
    $('confirm-title').textContent = title;
    $('confirm-desc').textContent = desc;
    $('confirm-modal').classList.remove('hidden');
    return new Promise((resolve) => {
      confirmResolver = resolve;
    });
  }

  function resolveConfirm(ans) {
    $('confirm-modal').classList.add('hidden');
    if (confirmResolver) {
      const fn = confirmResolver;
      confirmResolver = null;
      fn(ans);
    }
  }

  function requireTeacher(action) {
    if (isTeacherPreview || sessionStorage.getItem('bio_teacher_auth_passed') === 'true') {
      action();
      return;
    }
    pendingTeacherAction = action;
    $('teacher-pin-input').value = '';
    $('teacher-pin-error').textContent = '';
    $('teacher-pin-modal').classList.remove('hidden');
    setTimeout(() => $('teacher-pin-input').focus(), 40);
  }

  function showScreen(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
    if (id === 'screen-play') UfoRenderer.markChaseDirty();
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.round(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function parseQuestions(data) {
    const arr = Array.isArray(data) ? data : (data.questions || data.items || []);
    return arr.map((item) => {
      const q = item.question || item.q || item.title || '';
      const opts = item.options || item.choices || [item.A, item.B, item.C, item.D].filter(Boolean);
      let ans = item.answer ?? item.ans ?? NaN;
      if (typeof ans === 'string') {
        const map = { A: 0, B: 1, C: 2, D: 3, a: 0, b: 1, c: 2, d: 3 };
        if (ans.trim() in map) ans = map[ans.trim()];
        else {
          const found = opts.indexOf(ans);
          ans = found >= 0 ? found : Number(ans);
        }
      }
      return {
        question: String(q).trim(),
        options: opts.map((o) => String(o).trim()),
        answer: Number(ans),
        difficulty: item.difficulty || '中',
        explanation: String(item.explanation || item.exp || item.note || '答題完成！').trim()
      };
    }).filter((x) => x.question && x.options.length >= 2 && x.options.length <= 4 && Number.isInteger(x.answer) && x.answer >= 0 && x.answer < x.options.length);
  }

  // 防抄襲選項洗牌
  function drawShuffledQuestion() {
    if (state.deck.length === 0) state.deck = shuffle(state.rawBank);
    const raw = state.deck.pop();
    const tagged = raw.options.map((text, idx) => ({ text, correct: idx === raw.answer }));
    const mixed = shuffle(tagged);
    return {
      ...raw,
      options: mixed.map((x) => x.text),
      answer: mixed.findIndex((x) => x.correct)
    };
  }

  async function loadManifest() {
    const sel = $('tset-unit-select');
    if (!sel) return;
    try {
      const res = await fetch(`${MANIFEST_URL}?t=${Date.now()}`);
      if (!res.ok) throw new Error('manifest failed');
      const manifest = await res.json();
      sel.innerHTML = '<option value="FAST_DEFAULT">🎯 內建七年級生物精選題庫（24 題）</option>';
      for (const p of manifest.publishers || []) {
        if (p.status === 'placeholder') continue;
        for (const sem of p.semesters || []) {
          if (!sem.units || !sem.units.length) continue;
          const group = document.createElement('optgroup');
          group.label = `${p.name} · ${sem.name}`;
          for (const u of sem.units) {
            if (u.file) group.append(new Option(`${p.name} ${u.title}`, u.file));
          }
          sel.append(group);
        }
      }
      if (state.selectedUnitFile && Array.from(sel.options).some((o) => o.value === state.selectedUnitFile)) {
        sel.value = state.selectedUnitFile;
      } else if (urlUnit) {
        state.selectedUnitFile = 'FAST_DEFAULT';
        showToast('⚠️ 找不到指定單元，已暫時切換為內建精選題庫。', 2800);
      }
      await loadSelectedUnit(state.selectedUnitFile);
    } catch (_) {
      showToast('⚠️ 暫時無法連線至共用題庫，可使用內建精選題庫。', 2600);
    }
    syncBriefBadges();
  }

  async function loadSelectedUnit(file) {
    if (file === 'UPLOADED' && state.uploadedQuestions.length > 0) {
      state.rawBank = state.uploadedQuestions;
      state.bankName = `自訂匯入題庫 (${state.uploadedQuestions.length} 題)`;
      return;
    }
    if (!file || file === 'FAST_DEFAULT') {
      state.rawBank = [...DEFAULT_QUESTIONS];
      state.bankName = '內建七年級生物精選題庫 (24 題)';
      return;
    }
    try {
      const res = await fetch(`../questions/${file}`);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const parsed = parseQuestions(await res.json());
      if (parsed.length === 0) throw new Error('empty');
      const sel = $('tset-unit-select');
      const label = Array.from(sel?.options || []).find((o) => o.value === file)?.textContent || file.split('/').pop().replace(/\.json$/i, '');
      state.rawBank = parsed;
      state.bankName = `${label} (${parsed.length} 題)`;
      state.selectedUnitFile = file;
    } catch (_) {
      state.rawBank = [...DEFAULT_QUESTIONS];
      state.bankName = '內建七年級生物精選題庫 (24 題)';
      state.selectedUnitFile = 'FAST_DEFAULT';
      showToast('⚠️ 單元題庫讀取失敗，已自動切回內建題庫。', 2400);
    }
  }

  function syncBriefBadges() {
    const pace = resolveEffectivePace(state.config);
    $('brief-unit-label').textContent = `📚 ${state.bankName}`;
    $('brief-rounds-label').textContent = state.config.mode === 'solo' ? `🎯 ${state.config.soloQCount} 題逃亡` : `🔁 ${state.config.totalRounds} 輪`;
    $('brief-mode-hint').textContent = state.config.mode === 'solo' ? '🧑‍🚀 個人極限逃亡' : `👥 ${state.config.teamCount} 組競賽`;
    if ($('brief-pace-hint')) $('brief-pace-hint').textContent = `${pace.shortLabel}`;
  }

  // ---------- 戰報與快照 ----------
  function buildReport(reason = '進行中', ended = false) {
    const goal = resolveEffectivePace(state.config).barnGoal;
    const rows = state.teams.map((t) => {
      const totalAns = t.correct + t.wrong + t.timeouts;
      const pct = Math.min(100, Math.round((t.score / goal) * 100));
      const acc = totalAns > 0 ? Math.round((t.correct / totalAns) * 100) : null;
      return {
        id: t.id, name: t.name, score: t.score, pct,
        totalAnswers: totalAns, correctAnswers: t.correct, wrongAnswers: t.wrong, timeouts: t.timeouts,
        accuracy: acc,
        status: ended ? (state.lastLoser && t.id === state.lastLoser.id ? '被飛碟抓走' : '安全逃脫') : (totalAns === 0 ? '尚未作答' : '逃亡中')
      };
    });
    return {
      id: state.sessionId || `ufo_${Date.now()}`,
      updatedAt: new Date().toISOString(),
      mode: state.config.mode,
      unitTitle: state.bankName,
      ended,
      reason,
      preview: isTeacherPreview,
      rows,
      mistakes: state.mistakes.slice(0, 60),
      ledger: state.ledger.slice(0, 120),
      log: state.log.slice(0, 120)
    };
  }

  function persistReport(reason = '進行中', ended = false) {
    if (!state.teams.length) return null;
    const report = buildReport(reason, ended);
    state.lastReport = report;
    try {
      const list = readJson(REPORTS_KEY, []);
      const filtered = Array.isArray(list) ? list.filter((r) => r.id !== report.id) : [];
      filtered.unshift(report);
      localStorage.setItem(REPORTS_KEY, JSON.stringify(filtered.slice(0, 20)));
    } catch (_) {}
    return report;
  }

  function saveSnapshot() {
    if (!state.teams.length || state.phase === 'idle' || state.phase === 'finale') return;
    try {
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({
        sessionId: state.sessionId,
        startedAt: state.startedAt,
        config: state.config,
        unitFile: state.selectedUnitFile,
        bankName: state.bankName,
        teams: state.teams,
        currentRound: state.currentRound,
        currentTeamIdx: state.currentTeamIdx,
        soloIdx: state.soloIdx,
        soloTotal: state.soloTotal,
        soloUfoDist: state.soloUfoDist,
        mistakes: state.mistakes,
        ledger: state.ledger,
        log: state.log
      }));
    } catch (_) {}
  }

  function clearTimers() {
    clearInterval(state.lockInterval);
    clearInterval(state.qTimerInterval);
    state.lockInterval = null;
    state.qTimerInterval = null;
  }

  // ---------- 啟動遊戲 ----------
  async function launchMode(mode) {
    SoundFX.init();
    UfoRenderer.prepareCrowdAudio(SoundFX);
    state.config.mode = mode;
    await loadSelectedUnit(state.selectedUnitFile);
    clearTimers();

    state.sessionId = `ufo_${Date.now()}`;
    state.startedAt = new Date().toISOString();
    state.startMs = Date.now();
    state.deck = shuffle(state.rawBank);
    state.currentRound = 1;
    state.currentTeamIdx = 0;
    state.soloIdx = 0;
    state.soloTotal = state.config.soloQCount;
    state.soloUfoDist = 0;
    state.phase = 'playing';
    state.paused = false;
    state.shieldActive = false;
    state.empUsedTeams = new Set();
    state.sdTeams = [];
    state.sdRoundResults = {};
    state.activeAdjustTeam = null;
    state.mistakes = [];
    state.ledger = [];
    state.log = [];
    state.lastLoser = null;
    state.lastWon = false;

    const count = mode === 'solo' ? 1 : state.config.teamCount;
    state.teams = TEAM_PRESETS.slice(0, count).map((t, i) => ({
      id: t.id,
      animal: t.animal,
      avatar: t.avatar,
      name: teamNameFor(i),
      short: mode === 'solo' ? '逃亡者' : (state.config.names[i]?.trim() ? state.config.names[i].trim().slice(0, 6) : t.short),
      color: t.color,
      score: 0,
      streak: 0,
      correct: 0,
      wrong: 0,
      timeouts: 0,
      perks: { fifty: state.config.items.fifty, shield: state.config.items.shield }
    }));

    state.log.push(`開局：${mode === 'solo' ? `個人逃亡 (${state.soloTotal} 題)` : `${count} 組 × ${state.config.totalRounds} 輪`}｜題庫：${state.bankName}`);
    $('unitTitle').textContent = state.bankName;
    $('explainOverlay').classList.add('hidden');
    $('buzzControls').classList.add('hidden');
    $('radarBox').classList.remove('hidden');
    $('finaleModal').classList.add('hidden');

    showScreen('screen-play');
    renderLanes();
    updateTopStatus();
    UfoRenderer.showTaunt(mode === 'solo' ? '跑呀，別被光束吸到囉！' : '鎖定落後組啦！', 2800);
    loadNextTurn();
  }

  function renderLanes() {
    const container = $('lanesContainer');
    const oldLeft = Array.from(container.querySelectorAll('.racer-unit'), (el) => el.style.left);
    container.innerHTML = '';
    const pace = resolveEffectivePace(state.config);
    const goal = Math.max(pace.barnGoal, ...state.teams.map((t) => t.score));
    const trailingIds = state.phase === 'sudden_death'
      ? new Set(state.sdTeams)
      : new Set(getTrailingTeams(state.teams).map((t) => t.id));

    state.teams.forEach((team, idx) => {
      const row = document.createElement('div');
      row.className = 'lane-row';
      row.style.setProperty('--color', team.color);
      if (state.phase === 'playing' && idx === state.currentTeamIdx) row.classList.add('active-turn');
      if (state.phase === 'sudden_death' && !state.sdTeams.includes(idx)) row.classList.add('safe-out');
      if (state.phase === 'sudden_death' && state.config.tieMode === 'turn' && state.sdTeams[state.sdTurnPtr] === idx) row.classList.add('active-turn');

      const pill = document.createElement('div');
      pill.className = 'team-pill';
      if (team.streak >= 1 && state.phase !== 'sudden_death') pill.classList.add('charged');
      pill.innerHTML = `<span class="team-pill-name">${escapeHtml(team.short)}</span><span class="team-pill-score">${team.score.toFixed(1).replace(/\.0$/, '')} 步</span>`;
      row.appendChild(pill);

      const unit = document.createElement('div');
      unit.className = 'racer-unit';
      unit.id = `racer-${team.id}`;
      if (trailingIds.has(team.id) && state.phase !== 'idle') unit.classList.add('targeted');
      const pct = state.phase === 'sudden_death'
        ? (state.sdTeams.includes(idx) ? 18 : 92)
        : Math.min(88, (team.score / goal) * 84 + 4);
      unit.style.left = `${pct}%`;
      unit.innerHTML = `<div class="racer-avatar-wrap"><canvas class="runner" width="288" height="240" data-id="${team.id}" aria-label="${escapeHtml(team.name)}"></canvas></div>`;

      if (state.config.mode !== 'solo') {
        unit.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleTeacherAdjust(team.id, unit);
        });
      }

      row.appendChild(unit);
      if (oldLeft[idx] && oldLeft[idx] !== unit.style.left && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        unit.animate([{ left: oldLeft[idx] }, { left: unit.style.left }], { duration: 560, easing: 'ease-out' });
      }
      container.appendChild(row);
    });

    UfoRenderer.markChaseDirty();
  }

  function toggleTeacherAdjust(teamId, unitEl) {
    document.querySelectorAll('.teacher-adjust-pop').forEach((el) => el.remove());
    if (state.activeAdjustTeam === teamId) { state.activeAdjustTeam = null; return; }
    state.activeAdjustTeam = teamId;
    const pop = document.createElement('div');
    pop.className = 'teacher-adjust-pop';
    pop.innerHTML = '<button type="button" data-d="-1">-1</button><button type="button" data-d="1">+1</button>';
    pop.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const delta = Number(btn.dataset.d);
        const t = state.teams.find((x) => x.id === teamId);
        if (!t) return;
        t.score = Math.max(0, t.score + delta);
        spawnFloatText(teamId, delta > 0 ? '+1 教師加分' : '-1 教師扣分', delta > 0 ? '#4ade80' : '#fb7185');
        state.activeAdjustTeam = null;
        renderLanes();
      });
    });
    unitEl.appendChild(pop);
  }

  function spawnFloatText(teamId, text, color = '#4ade80') {
    const el = $(`racer-${teamId}`);
    const stage = $('stageArea');
    if (!el || !stage) return;
    const sRect = stage.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const div = document.createElement('div');
    div.className = 'float-text';
    div.textContent = text;
    div.style.color = color;
    div.style.left = `${Math.max(12, Math.min(sRect.width - 210, r.left - sRect.left + 40))}px`;
    div.style.top = `${Math.max(48, r.top - sRect.top - 12)}px`;
    $('fxLayer').appendChild(div);
    setTimeout(() => div.remove(), 1180);
  }

  function updateTopStatus() {
    const strip = $('alertStrip');
    const pace = resolveEffectivePace(state.config);
    strip.classList.remove('fever', 'sudden-death');
    if (state.config.mode === 'solo') {
      $('roundIndicator').textContent = `第 ${Math.min(state.soloTotal, state.soloIdx + 1)} / ${state.soloTotal} 題`;
      $('alertText').textContent = `🛸 距離安全穀倉還差 ${Math.max(0, pace.barnGoal - state.teams[0].score).toFixed(1).replace(/\.0$/, '')} 步！`;
      return;
    }
    if (state.phase === 'sudden_death') {
      $('roundIndicator').textContent = '🚨 驟死賽';
      strip.classList.add('sudden-death');
      $('alertText').textContent = '雙重光束鎖定：平手驟死賽 — 一題定生死！';
      return;
    }
    $('roundIndicator').textContent = `第 ${state.currentRound} / ${state.config.totalRounds} 輪`;
    if (isFeverTime()) {
      strip.classList.add('fever');
      $('alertText').textContent = '🔥 FEVER 雙倍衝刺！墊底組答對解鎖電磁干擾砲！';
    } else {
      $('alertText').textContent = `🛸 ${pace.label} — 目標 ${pace.barnGoal} 步衝進安全紅穀倉！`;
    }
  }

  function updatePerkButtons(team) {
    const fifty = team?.perks?.fifty ?? 0;
    const shield = team?.perks?.shield ?? 0;
    $('countFifty').textContent = String(fifty);
    $('countShield').textContent = String(shield);
    $('btnUseFifty').disabled = fifty <= 0 || state.isLocked || state.phase === 'explain';
    $('btnUseShield').disabled = shield <= 0 || state.shieldActive || state.phase === 'explain';
    $('shieldTag').classList.toggle('hidden', !state.shieldActive);
    $('fx-overlay').classList.toggle('shield-glow', state.shieldActive);
  }

  function loadNextTurn() {
    clearTimers();
    $('explainOverlay').classList.add('hidden');
    state.shieldActive = false;
    state.currentQuestion = drawShuffledQuestion();
    document.body.classList.toggle('danger', isFeverTime() || state.phase === 'sudden_death');
    if (isFeverTime() && state.currentTeamIdx === 0) {
      UfoRenderer.showTaunt(TAUNT_FEVER[Math.floor(Math.random() * TAUNT_FEVER.length)], 2600);
    }

    const teamIdx = state.phase === 'sudden_death' ? state.sdTeams[state.sdTurnPtr] : state.currentTeamIdx;
    const team = state.teams[teamIdx];
    const turnCard = $('turnCard');
    turnCard.classList.remove('targeted-glow', 'sudden-glow');

    const isBuzz = state.phase === 'sudden_death' && state.config.tieMode === 'buzz';
    $('radarBox').classList.toggle('hidden', isBuzz);
    $('buzzControls').classList.toggle('hidden', !isBuzz);

    if (state.phase === 'sudden_death') {
      turnCard.classList.add('sudden-glow');
      $('boostPill').textContent = '🚨 一題定生死';
      if (isBuzz) {
        $('turnTag').textContent = '搶答驟死賽';
        $('activeTeamDisplay').textContent = '平手組別舉手搶答！';
        $('activeTeamDisplay').style.color = '#fda4af';
        renderBuzzButtons();
      } else {
        $('turnTag').textContent = '輪流生存驟死賽';
        $('activeTeamDisplay').innerHTML = `<img src="${team.avatar || TEAM_PRESETS[team.id]?.avatar}" alt="" /><span>${escapeHtml(team.name)}</span>`;
        $('activeTeamDisplay').style.color = team.color;
      }
    } else {
      const pace = resolveEffectivePace(state.config);
      const isTargeted = isCatchUpEligible(team, state.teams, pace);
      $('turnTag').textContent = state.config.mode === 'solo' ? `逃亡進度 ${state.soloIdx + 1}/${state.soloTotal}` : `第 ${state.currentRound} 輪作答`;
      $('activeTeamDisplay').innerHTML = `<img src="${team.avatar || TEAM_PRESETS[team.id]?.avatar}" alt="" /><span>${escapeHtml(team.name)}</span>`;
      $('activeTeamDisplay').style.color = team.color;
      $('boostPill').textContent = team.streak >= pace.comboNeed - 1
        ? `⚡ 再答對 +1 步＋補給 (${team.streak}/${pace.comboNeed})`
        : (isFeverTime() ? '🔥 雙倍 +2 步' : (isTargeted ? '追趕 ×1.5' : `連對 ${team.streak}/${pace.comboNeed} +1`));
      if (isTargeted) turnCard.classList.add('targeted-glow');
    }

    renderQuestionUI();
    renderLanes();
    updateTopStatus();
    updatePerkButtons(team);

    const activePace = resolveEffectivePace(state.config);
    if (activePace.lockSec > 0 && !isBuzz && state.config.mode !== 'solo') {
      startRadarLock(activePace.lockSec);
    } else {
      unlockOptions(false);
    }
    saveSnapshot();
  }

  function renderQuestionUI() {
    document.body.classList.remove('reading');
    $('zoomBtn').textContent = '🔍 放大';
    $('zoomBtn').classList.remove('suggested');
    const q = state.currentQuestion;
    $('qMetaTag').textContent = `${state.phase === 'sudden_death' ? '🚨 驟死賽' : '生物挑戰題'} · ${q.difficulty}`;
    $('questionText').textContent = q.question;
    const grid = $('optionsGrid');
    grid.innerHTML = '';
    q.options.forEach((optText, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.dataset.idx = String(i);
      btn.innerHTML = `<span class="opt-key">${LABELS[i] || i + 1}</span><span>${escapeHtml(optText)}</span>`;
      btn.addEventListener('click', () => handleAnswer(i, btn));
      grid.appendChild(btn);
    });
    requestAnimationFrame(() => {
      const card = $('questionCard');
      if (card.scrollHeight > card.clientHeight + 6) {
        $('zoomBtn').classList.add('suggested');
        $('zoomBtn').textContent = '🔍 長題放大';
      }
    });
  }

  function startRadarLock(lockSec = 5) {
    clearInterval(state.lockInterval);
    state.isLocked = true;
    document.querySelectorAll('#optionsGrid .opt-btn').forEach((b) => { b.disabled = true; });
    $('unlockNowBtn').classList.remove('hidden');
    const totalTicks = Math.max(10, Math.round(lockSec * 10));
    let remain = totalTicks;
    $('radarLabel').textContent = `📡 小組討論鎖定中 (${lockSec}s)...`;
    $('radarTimer').textContent = `${(remain / 10).toFixed(1)}s`;
    $('radarBarFill').style.width = '100%';
    updatePerkButtons(state.teams[state.phase === 'sudden_death' ? state.sdTeams[state.sdTurnPtr] : state.currentTeamIdx]);

    state.lockInterval = setInterval(() => {
      if (state.paused || toolsOpen()) return;
      remain--;
      $('radarTimer').textContent = `${(remain / 10).toFixed(1)}s`;
      $('radarBarFill').style.width = `${(remain / totalTicks) * 100}%`;
      if (remain <= 0) unlockOptions(true);
    }, 100);
  }

  function unlockOptions(playSound = true) {
    clearInterval(state.lockInterval);
    state.lockInterval = null;
    state.isLocked = false;
    document.querySelectorAll('#optionsGrid .opt-btn').forEach((b) => { b.disabled = false; });
    $('radarLabel').textContent = '✅ 已解鎖，請作答！';
    $('radarTimer').textContent = 'GO!';
    $('radarBarFill').style.width = '100%';
    $('unlockNowBtn').classList.add('hidden');
    updatePerkButtons(state.teams[state.phase === 'sudden_death' ? state.sdTeams[state.sdTurnPtr] : state.currentTeamIdx]);
    if (playSound) SoundFX.unlock();
    if (state.config.qTimeSec > 0 && !(state.phase === 'sudden_death' && state.config.tieMode === 'buzz')) {
      startQuestionTimer(state.config.qTimeSec);
    } else {
      $('qTimerTag').classList.add('hidden');
    }
  }

  function startQuestionTimer(sec) {
    clearInterval(state.qTimerInterval);
    state.qTimeLeft = sec;
    const tag = $('qTimerTag');
    tag.classList.remove('hidden', 'urgent');
    tag.textContent = `⏱️ ${state.qTimeLeft}s`;
    state.qTimerInterval = setInterval(() => {
      if (state.paused || toolsOpen() || state.phase === 'explain') return;
      state.qTimeLeft--;
      tag.textContent = `⏱️ ${Math.max(0, state.qTimeLeft)}s`;
      if (state.qTimeLeft <= 5) tag.classList.add('urgent');
      if (state.qTimeLeft <= 0) {
        clearInterval(state.qTimerInterval);
        state.qTimerInterval = null;
        handleTimeout();
      }
    }, 1000);
  }

  function handleTimeout() {
    if (state.phase === 'explain' || state.phase === 'finale') return;
    const teamIdx = state.phase === 'sudden_death' ? state.sdTeams[state.sdTurnPtr] : state.currentTeamIdx;
    const team = state.teams[teamIdx];
    const q = state.currentQuestion;
    team.timeouts++;
    state.ledger.push({ teamName: team.name, status: 'timeout', question: q.question });
    state.mistakes.push({
      team: team.name, question: q.question, chosen: '（逾時未答）',
      correct: q.options[q.answer], options: q.options, answer: q.answer, explanation: q.explanation
    });
    document.querySelectorAll('#optionsGrid .opt-btn').forEach((b, i) => {
      b.disabled = true;
      if (i === q.answer) b.classList.add('correct');
    });
    SoundFX.wrong();
    team.streak = 0;
    spawnFloatText(team.id, '⏱️ 逾時停頓', '#fb7185');
    showExplainCard(false, q, '⏱️ 作答時間到！');
  }

  function handleAnswer(selectedIdx, btnEl) {
    if (state.isLocked || state.paused || toolsOpen() || btnEl?.disabled) return;
    clearTimers();
    const q = state.currentQuestion;
    const isCorrect = selectedIdx === q.answer;
    const allBtns = document.querySelectorAll('#optionsGrid .opt-btn');
    allBtns.forEach((b) => { b.disabled = true; });
    if (allBtns[q.answer]) allBtns[q.answer].classList.add('correct');
    if (!isCorrect && btnEl) btnEl.classList.add('wrong');

    if (state.phase === 'sudden_death' && state.config.tieMode === 'buzz') {
      isCorrect ? SoundFX.correct() : SoundFX.wrong();
      return;
    }

    const teamIdx = state.phase === 'sudden_death' ? state.sdTeams[state.sdTurnPtr] : state.currentTeamIdx;
    const team = state.teams[teamIdx];
    const racerEl = $(`racer-${team.id}`);

    if (isCorrect) {
      team.correct++;
      state.ledger.push({ teamName: team.name, status: 'correct', question: q.question });
      state.log.push(`✅ ${team.name} 答對：${q.question}`);
      SoundFX.correct();
      UfoRenderer.showTaunt(TAUNT_OK[Math.floor(Math.random() * TAUNT_OK.length)], 2200);
    } else {
      team.wrong++;
      state.ledger.push({ teamName: team.name, status: 'wrong', question: q.question });
      state.mistakes.push({
        team: team.name, question: q.question, chosen: q.options[selectedIdx],
        correct: q.options[q.answer], options: q.options, answer: q.answer, explanation: q.explanation
      });
      state.log.push(`❌ ${team.name} 答錯（正解：${q.options[q.answer]}）：${q.question}`);
      SoundFX.wrong();
      UfoRenderer.showTaunt(TAUNT_WRONG[Math.floor(Math.random() * TAUNT_WRONG.length)], 2200);
    }

    if (state.phase === 'sudden_death') {
      state.sdRoundResults[teamIdx] = isCorrect;
      if (isCorrect) {
        racerEl?.classList.add('anim-jump');
        spawnFloatText(team.id, '✅ 存活！', '#4ade80');
      } else {
        racerEl?.classList.add('anim-slip');
        spawnFloatText(team.id, '💥 危險！', '#fb7185');
      }
      persistReport('驟死賽進行中', false);
      setTimeout(() => showExplainCard(isCorrect, q), 620);
      return;
    }

    const pace = resolveEffectivePace(state.config);
    const trailingIds = getTrailingTeams(state.teams).map((t) => t.id);
    const wasTrailing = state.config.mode !== 'solo' && trailingIds.includes(team.id);
    const getsCatchUp = isCatchUpEligible(team, state.teams, pace);

    if (isCorrect) {
      let step = isFeverTime() ? 2 : 1;
      if (getsCatchUp && state.currentRound >= 2 && !isFeverTime()) step = 1.5;
      team.streak = (team.streak || 0) + 1;
      const hitCombo = team.streak >= pace.comboNeed;
      if (hitCombo) {
        team.streak = 0;
        step += 1;
        // 達連對門檻補給 1 張隨機戰術道具
        const refillKey = Math.random() < 0.5 ? 'fifty' : 'shield';
        team.perks[refillKey] = Math.min(5, (team.perks[refillKey] || 0) + 1);
        showToast(`⚡ ${team.name} 達成 ${pace.comboNeed} 連對充能！額外 +1 步並獲得${refillKey === 'fifty' ? '刪去卡' : '反重力護盾'}！`, 2400);
      }
      team.score += step;
      state.shieldActive = false;
      renderLanes();
      $(`racer-${team.id}`)?.classList.add('anim-jump');
      spawnFloatText(team.id, `${hitCombo ? '連擊！' : ''}+${step} 步！`, '#4ade80');
      persistReport('進行中', false);

      if (isFeverTime() && wasTrailing && !state.empUsedTeams.has(team.id)) {
        state.empUsedTeams.add(team.id);
        setTimeout(() => openEmpModal(team), 620);
        return;
      }
    } else if (state.shieldActive) {
      state.shieldActive = false;
      spawnFloatText(team.id, '🛡️ 護盾抵擋滑倒！', '#38bdf8');
      persistReport('進行中', false);
    } else {
      team.streak = 0;
      racerEl?.classList.add('anim-slip');
      $('fx-overlay').classList.add('flash-red');
      setTimeout(() => $('fx-overlay').classList.remove('flash-red'), 340);
      spawnFloatText(team.id, '💫 滑倒停頓', '#fb7185');
      persistReport('進行中', false);
    }

    updatePerkButtons(team);
    setTimeout(() => showExplainCard(isCorrect, q), 620);
  }

  function showExplainCard(isCorrect, q, customTitle) {
    const badge = $('explainBadge');
    badge.className = `explain-badge ${isCorrect ? 'is-correct' : 'is-wrong'}`;
    badge.textContent = customTitle || (isCorrect ? '✅ 答對了！逃亡加速' : '❌ 答錯了！星際檔案訂正');
    $('explainAnswer').textContent = `正確答案：(${LABELS[q.answer]}) ${q.options[q.answer]}`;
    $('explainDetail').textContent = q.explanation;
    $('nextTurnBtn').textContent = state.config.mode === 'solo'
      ? (state.soloIdx + 1 >= state.soloTotal ? '查看逃亡結局 (Enter) ➜' : '繼續下一題 (Enter) ➜')
      : '繼續下一組 (Enter) ➜';
    document.body.classList.remove('reading');
    $('explainOverlay').classList.remove('hidden');
    if (state.phase !== 'sudden_death') state.phase = 'explain';
  }

  function openEmpModal(team) {
    state.phase = 'emp';
    const leaders = getLeadingTeams(state.teams).filter((t) => t.id !== team.id);
    const leaderName = leaders.length ? leaders[0].name : '領先組';
    $('empAttackBtn').disabled = !leaders.length;
    $('empAttackBtn').classList.toggle('hidden', !leaders.length);
    $('empDesc').textContent = `${team.name} 在 FEVER TIME 逆轉答對！請選擇戰術：`;
    $('empTargetText').textContent = `讓 ${leaderName} 倒退 -1 步`;
    $('empModal').classList.remove('hidden');
  }

  function applyEmpChoice(mode) {
    $('empModal').classList.add('hidden');
    const team = state.teams[state.currentTeamIdx];
    if (mode === 'self') {
      team.score += 1.5;
      spawnFloatText(team.id, '🚀 渦輪 +1.5', '#38bdf8');
      state.log.push(`⚡ ${team.name} 發動渦輪自推 +1.5 步`);
    } else if (mode === 'attack') {
      const leaders = getLeadingTeams(state.teams).filter((t) => t.id !== team.id);
      if (leaders.length) {
        leaders[0].score = Math.max(0, leaders[0].score - 1);
        spawnFloatText(leaders[0].id, '📡 電磁干擾 -1', '#ff3366');
        state.log.push(`⚡ ${team.name} 干擾 ${leaders[0].name} 倒退 1 步`);
      }
    } else {
      team.score += 0.5;
      team.perks.shield = Math.min(5, (team.perks.shield || 0) + 1);
      spawnFloatText(team.id, '🛡️ +0.5 ＆ 護盾', '#38bdf8');
      state.log.push(`⚡ ${team.name} 發動雙向護盾 +0.5 步並獲護盾`);
    }
    SoundFX.unlock();
    state.phase = 'playing';
    renderLanes();
    showExplainCard(true, state.currentQuestion);
  }

  function advanceTurn() {
    $('explainOverlay').classList.add('hidden');

    if (state.config.mode === 'solo') {
      state.soloIdx++;
      if (state.soloIdx >= state.soloTotal) {
        finishSoloGame();
        return;
      }
      state.phase = 'playing';
      loadNextTurn();
      return;
    }

    if (state.phase === 'sudden_death') {
      state.sdTurnPtr++;
      if (state.sdTurnPtr >= state.sdTeams.length) {
        const survived = state.sdTeams.filter((id) => state.sdRoundResults[id] === true);
        const failed = state.sdTeams.filter((id) => state.sdRoundResults[id] === false);
        if (failed.length === 1) {
          triggerAbductionFinale(state.teams.find((t) => t.id === failed[0]));
          return;
        }
        if (failed.length > 1 && survived.length > 0) state.sdTeams = failed;
        state.sdTurnPtr = 0;
        state.sdRoundResults = {};
        SoundFX.alarm();
      }
      loadNextTurn();
      return;
    }

    state.phase = 'playing';
    state.currentTeamIdx++;
    if (state.currentTeamIdx >= state.teams.length) {
      state.currentTeamIdx = 0;
      state.currentRound++;
      if (state.currentRound > state.config.totalRounds) {
        evaluateEndOfGame();
        return;
      }
      if (isFeverTime()) SoundFX.alarm();
    }

    if (state.config.randomEvents && state.currentRound >= 2 && Math.random() < 0.22) {
      const ev = ALIEN_EVENTS[Math.floor(Math.random() * ALIEN_EVENTS.length)];
      ev.apply(state);
      renderLanes();
      SoundFX.alarm();
      $('eventIcon').textContent = ev.icon;
      $('eventTitle').textContent = ev.title;
      $('eventDesc').textContent = ev.desc;
      $('eventModal').classList.remove('hidden');
    } else {
      loadNextTurn();
    }
  }

  function finishSoloGame() {
    clearTimers();
    const player = state.teams[0];
    const acc = player.correct / Math.max(1, state.soloTotal);
    const won = acc >= 0.6;
    state.phase = 'finale';
    state.lastWon = won;
    state.lastLoser = won ? null : player;
    persistReport(won ? '成功衝進安全穀倉' : '被外星飛碟捕獲', true);
    localStorage.removeItem(SNAPSHOT_KEY);

    UfoRenderer.playEnding(won ? null : player, won ? [player] : [], SoundFX, () => {
      renderFinaleModal(won ? null : player, won);
    });
  }

  function evaluateEndOfGame() {
    const trailers = getTrailingTeams(state.teams);
    if (trailers.length === 1) {
      triggerAbductionFinale(trailers[0]);
    } else {
      state.phase = 'sudden_death';
      state.sdTeams = trailers.map((t) => t.id);
      state.sdTurnPtr = 0;
      state.sdRoundResults = {};
      SoundFX.alarm();
      loadNextTurn();
    }
  }

  function renderBuzzButtons() {
    const box = $('buzzBtnGroup');
    box.innerHTML = '';
    state.sdTeams.forEach((id) => {
      const team = state.teams.find((t) => t.id === id);
      if (!team) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'buzz-escape-btn';
      btn.textContent = `🏃 ${team.short} 逃脫`;
      btn.addEventListener('click', () => {
        SoundFX.correct();
        state.sdTeams = state.sdTeams.filter((x) => x !== id);
        if (state.sdTeams.length === 1) {
          triggerAbductionFinale(state.teams.find((t) => t.id === state.sdTeams[0]));
        } else {
          loadNextTurn();
        }
      });
      box.appendChild(btn);
    });
  }

  function triggerAbductionFinale(loserTeam) {
    clearTimers();
    state.phase = 'finale';
    state.lastLoser = loserTeam;
    state.lastWon = false;
    $('buzzControls').classList.add('hidden');
    document.querySelectorAll('#optionsGrid .opt-btn').forEach((b) => { b.disabled = true; });
    persistReport('星際綁架大逃亡結算', true);
    localStorage.removeItem(SNAPSHOT_KEY);

    const safeTeams = state.teams.filter((t) => t.id !== loserTeam.id).sort((a, b) => b.score - a.score);
    UfoRenderer.playEnding(loserTeam, safeTeams, SoundFX, () => {
      renderFinaleModal(loserTeam, false);
    });
  }

  function renderFinaleModal(loserTeam, isSoloWin) {
    const modal = $('finaleModal');
    const card = modal.querySelector('.finale-modal');
    card.classList.toggle('is-victory', isSoloWin);

    if (isSoloWin) {
      $('finaleBadge').textContent = '🏆 逃亡成功';
      $('finaleAvatar').innerHTML = `<img src="${state.teams[0].avatar || TEAM_PRESETS[state.teams[0].id]?.avatar}" alt="" />`;
      $('finaleTitle').textContent = '成功衝進安全紅穀倉！';
      $('finaleDutyBox').classList.add('hidden');
    } else {
      $('finaleBadge').textContent = '🛸 星際綁架通報';
      $('finaleAvatar').innerHTML = `<img src="${loserTeam.avatar || TEAM_PRESETS[loserTeam.id]?.avatar}" alt="" />`;
      $('finaleTitle').textContent = `${loserTeam.name} 已被外星人帶走！`;
      $('finaleDutyBox').classList.toggle('hidden', !state.config.showDuty || state.config.mode === 'solo');
      $('finaleDutyText').textContent = state.config.dutyText || '關窗、關門、關燈與檢查歸還平板車';
    }

    const sorted = [...state.teams].sort((a, b) => b.score - a.score || (loserTeam ? Number(a.id === loserTeam.id) - Number(b.id === loserTeam.id) : 0));
    const list = $('rankingList');
    list.innerHTML = '';
    sorted.forEach((t) => {
      const isLoser = loserTeam && t.id === loserTeam.id;
      const rank = 1 + sorted.findIndex((o) => o.score === t.score);
      const div = document.createElement('div');
      div.className = `rank-item ${isLoser ? 'is-loser' : ''}`;
      div.innerHTML = `<span>${isLoser ? '🛸 被抓走值日組' : `🏆 第 ${rank} 名`} — ${escapeHtml(t.name)}</span><span>${t.score.toFixed(1).replace(/\.0$/, '')} 步</span>`;
      list.appendChild(div);
    });

    $('btnFinaleSubmit').classList.toggle('hidden', state.config.mode !== 'solo');
    modal.classList.remove('hidden');
  }

  // ---------- 教師四分頁設定後台 ----------
  function switchTsetTab(tab) {
    document.querySelectorAll('[data-tset-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tsetTab === tab)));
    document.querySelectorAll('[data-tset-panel]').forEach((p) => p.classList.toggle('hidden', p.dataset.tsetPanel !== tab));
    if (tab === 'dispatch') buildDispatchQR();
  }

  function readDraftConfig() {
    return normalizeConfig({
      mode: $('tset-mode').value,
      teamCount: Number($('tset-team-count').value),
      soloQCount: Number($('tset-solo-qcount').value),
      totalRounds: Number($('tset-rounds').value),
      paceMode: Number($('tset-pace').value),
      qTimeSec: Number($('tset-qtime').value),
      tieMode: $('tset-tie-mode').value,
      lockTimer: $('tset-lock-timer').checked,
      randomEvents: $('tset-events').checked,
      showDuty: $('tset-duty').checked,
      dutyText: $('tset-duty-text').value,
      items: { ...state.draftItems },
      names: { ...state.draftNames }
    });
  }

  function syncDraftForm(cfg) {
    $('tset-mode').value = cfg.mode;
    $('tset-team-count').value = String(cfg.teamCount);
    $('tset-solo-qcount').value = String(cfg.soloQCount);
    $('tset-rounds').value = String(cfg.totalRounds);
    $('tset-pace').value = String(cfg.paceMode);
    $('tset-qtime').value = String(cfg.qTimeSec);
    $('tset-tie-mode').value = cfg.tieMode;
    $('tset-lock-timer').checked = cfg.lockTimer;
    $('tset-events').checked = cfg.randomEvents;
    $('tset-duty').checked = cfg.showDuty;
    $('tset-duty-text').value = cfg.dutyText;
    state.draftItems = { ...cfg.items };
    state.draftNames = { ...cfg.names };
    $('tset-count-fifty').textContent = String(state.draftItems.fifty);
    $('tset-count-shield').textContent = String(state.draftItems.shield);
    const isSolo = cfg.mode === 'solo';
    $('tset-team-count-wrap').classList.toggle('hidden', isSolo);
    $('tset-solo-qcount-wrap').classList.toggle('hidden', !isSolo);
    renderTsetRoster();
    renderPacePreview(cfg);
  }

  function renderPacePreview(cfg) {
    const el = $('tset-pace-hint');
    if (!el) return;
    const pace = resolveEffectivePace(cfg);
    const lockText = pace.lockSec > 0 ? `${pace.lockSec} 秒雷達鎖` : '免討論鎖';
    const rubberText = Number.isFinite(pace.catchUpGap) ? `・落後 ≥${pace.catchUpGap} 步追趕 ×1.5` : '';
    el.textContent = `${pace.shortLabel} ➜ 目標 ${pace.barnGoal} 步・${lockText}・${pace.comboNeed} 連對充能${rubberText}`;
  }

  function renderTsetRoster() {
    const host = $('tset-roster');
    const isSolo = $('tset-mode').value === 'solo';
    const count = isSolo ? 1 : Number($('tset-team-count').value || 4);
    host.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const p = TEAM_PRESETS[i];
      const card = document.createElement('div');
      card.className = 'tset-team-card';
      card.style.setProperty('--team-color', p.color);
      const val = state.draftNames[i] || (isSolo ? '星際逃亡者' : p.defaultName);
      card.innerHTML = `<img src="${p.avatar}" alt="" /><input type="text" maxlength="20" value="${escapeHtml(val)}" aria-label="第 ${i + 1} 隊隊名" />`;
      const inp = card.querySelector('input');
      inp.addEventListener('input', () => {
        state.draftNames[i] = inp.value;
        scheduleDispatchRefresh();
      });
      host.appendChild(card);
    }
  }

  function renderDispatchSummary(cfg) {
    const sel = $('tset-unit-select');
    const unitText = sel.selectedOptions[0]?.textContent || state.bankName;
    const modeText = $('tset-mode').selectedOptions[0]?.textContent || cfg.mode;
    const pace = resolveEffectivePace(cfg);
    const lockText = pace.lockSec > 0 ? `${pace.lockSec}秒鎖` : '免鎖定';
    $('tset-dispatch-summary').innerHTML = `
      <div><strong>模式：</strong>${escapeHtml(modeText)}｜${cfg.mode === 'solo' ? `${cfg.soloQCount} 題逃亡` : `${cfg.teamCount} 組 × ${cfg.totalRounds} 輪`}</div>
      <div><strong>配速：</strong>${escapeHtml(pace.label)}（目標 ${pace.barnGoal} 步・${lockText}・${pace.comboNeed}連對充能）｜<strong>道具：</strong>✂️ ${cfg.items.fifty} / 🛡️ ${cfg.items.shield}</div>
      <div><strong>單元：</strong>${escapeHtml(unitText)}</div>
    `;
  }

  function scheduleDispatchRefresh() {
    dispatchReady = false;
    $('btn-tset-copy-url').disabled = true;
    const draft = readDraftConfig();
    renderPacePreview(draft);
    renderDispatchSummary(draft);
    clearTimeout(dispatchTimer);
    dispatchTimer = setTimeout(() => {
      if (!$('teacher-settings-modal').classList.contains('hidden')) buildDispatchQR();
    }, 220);
  }

  function buildDispatchQR() {
    clearTimeout(dispatchTimer);
    const cfg = readDraftConfig();
    renderDispatchSummary(cfg);
    const unitVal = $('tset-unit-select').value;
    const url = new URL(location.href);
    ['preview', 'reset', 'fresh', 'file', 'timer'].forEach((k) => url.searchParams.delete(k));
    url.searchParams.set('student', '1');
    url.searchParams.set('unit', unitVal && unitVal !== 'FAST_DEFAULT' && unitVal !== 'UPLOADED' ? unitVal : '翰林版/bio01/bio01_1-1生命現象.json');
    url.searchParams.set('mode', cfg.mode);
    url.searchParams.set('qcount', String(cfg.soloQCount));
    if (!cfg.lockTimer && cfg.qTimeSec === 0) url.searchParams.set('timer', 'off');
    url.hash = new URLSearchParams({ ufo: encodeHashConfig(cfg) }).toString();

    const href = url.toString();
    $('tset-dispatch-url').value = href;
    $('btn-tset-copy-url').disabled = false;
    dispatchReady = true;

    const preview = $('tset-student-preview');
    preview.href = href;
    preview.classList.remove('hidden');

    const host = $('tset-qr-code');
    host.innerHTML = '';
    let ok = false;
    try {
      if (window.QRCode) {
        new QRCode(host, {
          text: href, width: 280, height: 280,
          colorDark: '#0f2f4a', colorLight: '#ffffff',
          correctLevel: (QRCode.CorrectLevel && QRCode.CorrectLevel.L !== undefined) ? QRCode.CorrectLevel.L : 1
        });
        if (host.querySelector('canvas, img')) ok = true;
      }
    } catch (_) {}
    if (!ok) {
      host.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(href)}" alt="派卷 QR Code" />`;
    }
    $('tset-qr-hint').textContent = '學生掃描 QR Code 即可帶入隊伍、輪數與規則設定，並進行實名核對登入。';
    $('tset-notice').textContent = '已產生最新學生派卷網址與 QR Code！';
  }

  function openTeacherSettings(tab = 'teams') {
    requireTeacher(() => {
      syncDraftForm(state.config);
      const sel = $('tset-unit-select');
      if (Array.from(sel.options).some((o) => o.value === state.selectedUnitFile)) sel.value = state.selectedUnitFile;
      switchTsetTab(tab);
      $('teacher-settings-modal').classList.remove('hidden');
      renderDispatchSummary(readDraftConfig());
    });
  }

  async function applySettingsAndStart() {
    const cfg = readDraftConfig();
    if (state.phase !== 'idle' && state.phase !== 'finale') {
      const ok = await showConfirm('套用設定並開新局？', '目前進行中的所有組別戰報會先自動保存於本機，確定以新設定開始逃亡嗎？');
      if (!ok) return;
      persistReport('套用新設定並重開新局', true);
    }
    state.config = cfg;
    state.selectedUnitFile = $('tset-unit-select').value || 'FAST_DEFAULT';
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(cfg)); } catch (_) {}
    $('teacher-settings-modal').classList.add('hidden');
    await launchMode(cfg.mode);
  }

  async function restoreSnapshot() {
    const snap = readJson(SNAPSHOT_KEY, null);
    if (!snap || !Array.isArray(snap.teams) || snap.teams.length === 0) {
      showToast('本機目前沒有可恢復的上一局快照。');
      return;
    }
    const ok = await showConfirm('恢復上一局快照？', '確定恢復至上次自動保存的牧場賽道進度嗎？');
    if (!ok) return;
    clearTimers();
    state.config = normalizeConfig(snap.config || {});
    state.selectedUnitFile = snap.unitFile || 'FAST_DEFAULT';
    await loadSelectedUnit(state.selectedUnitFile);
    state.sessionId = snap.sessionId || `ufo_${Date.now()}`;
    state.startedAt = snap.startedAt || new Date().toISOString();
    state.teams = snap.teams;
    state.currentRound = snap.currentRound || 1;
    state.currentTeamIdx = snap.currentTeamIdx || 0;
    state.soloIdx = snap.soloIdx || 0;
    state.soloTotal = snap.soloTotal || state.config.soloQCount;
    state.mistakes = snap.mistakes || [];
    state.ledger = snap.ledger || [];
    state.log = snap.log || [];
    state.phase = 'playing';
    $('teacher-settings-modal').classList.add('hidden');
    $('unitTitle').textContent = state.bankName;
    showScreen('screen-play');
    renderLanes();
    updateTopStatus();
    loadNextTurn();
    showToast('✅ 已恢復上一局逃亡進度！');
  }

  // ---------- 戰報、匯出與錯題重答 ----------
  function renderReportModal(report) {
    state.chosenReport = report;
    $('report-status-line').textContent = `狀態：${report.ended ? '已結束' : '進行中'}（${report.reason}）｜更新時間：${new Date(report.updatedAt).toLocaleString('zh-TW')}`;
    $('report-unit-line').textContent = `題庫單元：${report.unitTitle}`;

    const rowsHtml = report.rows.map((r, i) => `
      <tr>
        <td>${i + 1}</td>
        <td><strong>${escapeHtml(r.name)}</strong></td>
        <td>${escapeHtml(r.status)}</td>
        <td>${r.score.toFixed(1).replace(/\.0$/, '')} 步</td>
        <td>${r.totalAnswers}</td>
        <td>${r.correctAnswers} / ${r.wrongAnswers} / ${r.timeouts}</td>
        <td>${r.accuracy === null ? '尚未作答' : `${r.accuracy}%`}</td>
      </tr>
    `).join('');
    $('report-team-table-wrap').innerHTML = `<table class="ufo-table"><thead><tr><th>#</th><th>組別</th><th>狀態</th><th>步數</th><th>作答</th><th>對/錯/逾時</th><th>正確率</th></tr></thead><tbody>${rowsHtml}</tbody></table>`;

    const mHost = $('report-mistakes-list');
    if (!report.mistakes.length) {
      mHost.innerHTML = '<div class="mistake-item" style="border-color:#22c55e;">🏆 本局零錯題！表現超亮眼！</div>';
    } else {
      mHost.innerHTML = report.mistakes.slice(0, 3).map((m, i) => `
        <div class="mistake-item">
          <div><strong>[錯題 ${i + 1}]</strong> ${m.team ? `(${escapeHtml(m.team)}) ` : ''}${escapeHtml(m.question)}</div>
          <div>✅ 正解：${escapeHtml(m.correct)}　｜　💡 ${escapeHtml(m.explanation)}</div>
        </div>
      `).join('');
    }
    $('btn-report-retry-mistakes').classList.toggle('hidden', !report.mistakes.length);

    const ledgerEl = $('report-ledger-list');
    ledgerEl.innerHTML = report.ledger.length
      ? report.ledger.map((x) => `<li>${escapeHtml(x.teamName)}｜${x.status === 'correct' ? '✅ 答對' : (x.status === 'timeout' ? '⏱️ 逾時' : '❌ 答錯')}｜${escapeHtml(x.question)}</li>`).join('')
      : '<li>尚未作答；各組保留初始狀態。</li>';

    const sel = $('report-score-team');
    sel.innerHTML = report.rows.map((r) => `<option value="${r.id}">${escapeHtml(r.name)}｜${r.score.toFixed(1).replace(/\.0$/, '')} 步｜${r.accuracy === null ? '尚未作答' : `${r.accuracy}%`}</option>`).join('');

    const submitBtn = $('btn-report-submit-selected');
    submitBtn.disabled = report.preview || report.id !== state.sessionId;
    submitBtn.textContent = report.preview ? '教師預覽：不登錄正式成績' : (report.id !== state.sessionId ? '歷史戰報請下載 CSV/TXT' : '核對身分並登錄此組成績');
    $('report-notice').textContent = report.preview ? '目前為教師預覽模式，不會寫入學生試算表。' : '請選擇組別並核對真實身分後登錄成績。';
  }

  function openReportModal() {
    const report = persistReport() || state.lastReport;
    if (!report) { showToast('目前尚無戰報紀錄，請先開始一場逃亡！'); return; }
    renderReportModal(report);
    $('report-modal').classList.remove('hidden');
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCsv(report) {
    if (!report) return;
    const safe = (v) => {
      let t = String(v ?? '');
      if (/^[=+@\-\t\r]/.test(t)) t = "'" + t;
      return `"${t.replace(/"/g, '""')}"`;
    };
    const header = ['組別', '狀態', '步數', '完成度(%)', '作答次數', '答對', '答錯', '逾時', '正確率', '單元'];
    const lines = [header, ...report.rows.map((r) => [r.name, r.status, r.score, r.pct, r.totalAnswers, r.correctAnswers, r.wrongAnswers, r.timeouts, r.accuracy === null ? '尚未作答' : `${r.accuracy}%`, report.unitTitle])];
    downloadFile('\uFEFF' + lines.map((row) => row.map(safe).join(',')).join('\r\n'), `UFO綁架大逃亡戰報_${report.id}.csv`, 'text/csv;charset=utf-8');
  }

  function exportTxt(report) {
    if (!report) return;
    let txt = `🛸 UFO 綁架大逃亡：星際牧場保衛戰 實況戰報\n單元：${report.unitTitle}\n狀態：${report.ended ? '已結束' : '進行中'}（${report.reason}）\n--------------------------------\n`;
    report.rows.forEach((r, i) => { txt += `第 ${i + 1} 名：${r.name} | ${r.status} | ${r.score} 步 | 正確率 ${r.accuracy === null ? '尚未作答' : r.accuracy + '%'}\n`; });
    txt += '\n【錯題觀念解析】\n';
    if (!report.mistakes.length) txt += '本局零錯題！\n';
    else report.mistakes.forEach((m, i) => { txt += `[錯題 ${i + 1}] ${m.question}\n  正解：${m.correct}\n  解析：${m.explanation}\n`; });
    downloadFile(txt, `UFO綁架大逃亡戰報_${new Date().toISOString().slice(0, 10)}.txt`, 'text/plain;charset=utf-8');
  }

  function printWrongsA4(report) {
    const target = report || state.chosenReport || state.lastReport;
    if (!target || !target.mistakes.length) { showToast('🏆 本局無錯題紀錄，無需列印複習單！'); return; }
    const items = target.mistakes.map((m, idx) => `
      <div class="q-item">
        <div class="q-title">${idx + 1}. ${escapeHtml(m.question)}</div>
        <div class="q-opt">${(m.options || []).map((o, i) => `<div>(${LABELS[i] || i + 1}) ${escapeHtml(o)}</div>`).join('')}</div>
        <div class="q-ans">✅ 正確答案：${escapeHtml(m.correct)}</div>
        <div class="q-exp">💡 觀念解析：${escapeHtml(m.explanation)}</div>
      </div>
    `).join('');
    const html = `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><title>UFO 錯題覆盤單</title>
      <style>body{font-family:"Microsoft JhengHei",sans-serif;padding:24px;color:#111}h1{text-align:center;color:#0369a1}
      .meta{text-align:center;color:#475569;border-bottom:2px solid #0284c7;padding-bottom:10px;margin-bottom:18px}
      .q-item{border:1px solid #cbd5e1;border-radius:10px;padding:12px 16px;margin-bottom:14px;page-break-inside:avoid}
      .q-title{font-weight:bold;margin-bottom:6px}.q-opt{margin-left:16px;line-height:1.6}.q-ans{margin-top:6px;color:#065f46;font-weight:bold}.q-exp{margin-top:4px;color:#b45309}
      @media print{.no-print{display:none}}</style></head><body>
      <div class="no-print" style="text-align:right;margin-bottom:10px"><button onclick="window.print()" style="padding:8px 18px;background:#0284c7;color:#fff;border:none;border-radius:8px;cursor:pointer">🖨️ 列印 / 另存 PDF</button></div>
      <h1>🛸 UFO 綁架大逃亡 課堂錯題覆盤單</h1>
      <div class="meta">單元：${escapeHtml(target.unitTitle)} ｜ 錯題數：${target.mistakes.length} 題</div>${items}</body></html>`;
    const w = window.open('', '_blank');
    if (w) { w.document.write(html); w.document.close(); }
    else showToast('⚠️ 瀏覽器攔截了彈出視窗，請允許彈出視窗後重試。');
  }

  function startRetryMistakes() {
    const src = state.chosenReport?.mistakes || state.mistakes;
    if (!src.length) return;
    $('report-modal').classList.add('hidden');
    state.retryList = src.slice(0, 3);
    state.retryIndex = 0;
    state.retryRecovered = 0;
    renderRetryStep();
    $('retry-modal').classList.remove('hidden');
  }

  function renderRetryStep() {
    const item = state.retryList[state.retryIndex];
    if (!item) {
      $('retry-modal').classList.add('hidden');
      showToast(`🛠️ 錯題重答完成！成功修正 ${state.retryRecovered} / ${state.retryList.length} 題`);
      return;
    }
    $('retry-progress').textContent = `錯題重答 ${state.retryIndex + 1} / ${state.retryList.length}`;
    $('retry-title').textContent = item.question;
    $('retry-feedback').className = 'explain-inline hidden';
    $('btn-retry-next').classList.add('hidden');
    const box = $('retry-options');
    box.innerHTML = '';
    (item.options || []).forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.innerHTML = `<span class="opt-key">${LABELS[idx] || idx + 1}</span><span>${escapeHtml(opt)}</span>`;
      btn.addEventListener('click', () => {
        Array.from(box.children).forEach((b) => { b.disabled = true; });
        const fb = $('retry-feedback');
        if (idx === item.answer) {
          state.retryRecovered++;
          btn.classList.add('correct');
          SoundFX.correct();
          fb.className = 'explain-inline ok';
          fb.textContent = `✅ 修正成功！${item.explanation}`;
        } else {
          btn.classList.add('wrong');
          if (box.children[item.answer]) box.children[item.answer].classList.add('correct');
          SoundFX.wrong();
          fb.className = 'explain-inline err';
          fb.textContent = `💡 正解：${item.correct}。${item.explanation}`;
        }
        $('btn-retry-next').textContent = state.retryIndex + 1 === state.retryList.length ? '完成重答 ✓' : '下一題 →';
        $('btn-retry-next').classList.remove('hidden');
      });
      box.appendChild(btn);
    });
  }

  function submitScoreForRow(row, isGroup) {
    if (!row || typeof window.showScoreSubmitModal !== 'function') return;
    $('report-modal').classList.add('hidden');
    $('finaleModal').classList.add('hidden');
    window.showScoreSubmitModal({
      theme: 'scifi',
      gameIcon: '🛸',
      gameTitle: GAME_TITLE,
      gameId: GAME_ID,
      score: row.pct,
      scoreDisplay: `${row.name}｜${row.score.toFixed(1).replace(/\.0$/, '')} 步（${row.pct}%）`,
      groupMode: isGroup,
      duration: formatDuration((Date.now() - state.startMs) / 1000),
      accuracy: row.accuracy === null ? '尚未作答' : `${row.accuracy}%`,
      errorCount: row.wrongAnswers,
      keywords: `${row.name}；${row.status}；對${row.correctAnswers}／錯${row.wrongAnswers}／逾時${row.timeouts}`,
      onBonusChallenge: () => launchMode('solo'),
      onRetry: () => launchMode(state.config.mode),
      onViewAnswers: openReportModal
    });
  }

  function togglePause() {
    if (state.phase === 'idle' || state.phase === 'finale') return;
    state.paused = !state.paused;
    $('teacher-pause-modal').classList.toggle('hidden', !state.paused);
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) await exit.call(document);
      } else {
        const enter = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
        if (enter) await enter.call(document.documentElement);
      }
    } catch (_) {
      showToast('此瀏覽器不支援自動全螢幕，可手動隱藏網址列。');
    }
  }

  // ---------- 事件綁定 ----------
  function bindEvents() {
    $('briefLineup').innerHTML = TEAM_PRESETS.map((t) => `<img src="${t.avatar}" alt="${t.animal}" />`).join('');

    $('btn-launch-team').addEventListener('click', () => launchMode(state.config.mode === 'projector' ? 'projector' : 'group-tablet'));
    $('btn-launch-solo').addEventListener('click', () => launchMode('solo'));
    ['btn-setup-settings', 'openSettingsBtn'].forEach((id) => $(id).addEventListener('click', () => openTeacherSettings('teams')));
    ['btn-setup-report', 'btn-open-report', 'btnFinaleReport'].forEach((id) => $(id).addEventListener('click', openReportModal));
    ['btn-setup-fullscreen', 'btn-fullscreen'].forEach((id) => $(id).addEventListener('click', toggleFullscreen));

    $('btn-quit-play').addEventListener('click', async () => {
      if (await showConfirm('返回任務簡報？', '目前進度與戰報將保留於本機快照中，確定返回嗎？')) {
        clearTimers();
        persistReport('返回簡報', false);
        state.phase = 'idle';
        showScreen('screen-setup');
      }
    });

    $('confirm-cancel').addEventListener('click', () => resolveConfirm(false));
    $('confirm-ok').addEventListener('click', () => resolveConfirm(true));

    // 教師 PIN 密碼鎖（不外洩預設碼）
    $('btn-pin-cancel').addEventListener('click', () => { pendingTeacherAction = null; $('teacher-pin-modal').classList.add('hidden'); });
    $('btn-pin-unlock').addEventListener('click', () => {
      const expected = localStorage.getItem('teacher_global_pin') || '8088';
      if ($('teacher-pin-input').value.trim() === expected) {
        sessionStorage.setItem('bio_teacher_auth_passed', 'true');
        $('teacher-pin-modal').classList.add('hidden');
        const act = pendingTeacherAction;
        pendingTeacherAction = null;
        if (act) act();
      } else {
        $('teacher-pin-error').textContent = '❌ 密碼不正確，請重新輸入！';
        $('teacher-pin-input').value = '';
        $('teacher-pin-input').focus();
      }
    });
    $('teacher-pin-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('btn-pin-unlock').click(); });

    // 四分頁教師設定後台
    document.querySelectorAll('[data-tset-tab]').forEach((btn) => btn.addEventListener('click', () => switchTsetTab(btn.dataset.tsetTab)));
    ['btn-tset-close-x', 'btn-tset-cancel'].forEach((id) => $(id).addEventListener('click', () => $('teacher-settings-modal').classList.add('hidden')));
    $('btn-tset-to-qr').addEventListener('click', () => switchTsetTab('dispatch'));
    $('btn-tset-apply').addEventListener('click', applySettingsAndStart);
    $('btn-tset-refresh-qr').addEventListener('click', buildDispatchQR);
    $('btn-tset-save-local').addEventListener('click', () => {
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(readDraftConfig()));
        $('tset-notice').textContent = '💾 已儲存設定至本機瀏覽器。';
      } catch (_) {}
    });
    $('btn-tset-copy-url').addEventListener('click', async () => {
      const val = $('tset-dispatch-url').value;
      if (!dispatchReady || !val) return;
      try { await navigator.clipboard.writeText(val); showToast('✅ 已複製學生派卷網址！'); }
      catch (_) { $('tset-dispatch-url').select(); showToast('已選取網址，請手動複製。'); }
    });
    $('btn-tset-default-names').addEventListener('click', () => {
      const count = Number($('tset-team-count').value || 4);
      for (let i = 0; i < count; i++) state.draftNames[i] = `第 ${i + 1} 組`;
      renderTsetRoster();
      scheduleDispatchRefresh();
    });
    $('btn-tset-animal-names').addEventListener('click', () => {
      TEAM_PRESETS.forEach((p, i) => { state.draftNames[i] = p.defaultName; });
      renderTsetRoster();
      scheduleDispatchRefresh();
    });
    ['tset-mode', 'tset-team-count'].forEach((id) => $(id).addEventListener('change', () => {
      const isSolo = $('tset-mode').value === 'solo';
      $('tset-team-count-wrap').classList.toggle('hidden', isSolo);
      $('tset-solo-qcount-wrap').classList.toggle('hidden', !isSolo);
      renderTsetRoster();
      scheduleDispatchRefresh();
    }));
    ['tset-solo-qcount', 'tset-rounds', 'tset-pace', 'tset-qtime', 'tset-tie-mode', 'tset-lock-timer', 'tset-events', 'tset-duty', 'tset-duty-text', 'tset-unit-select']
      .forEach((id) => $(id).addEventListener('change', scheduleDispatchRefresh));
    document.querySelectorAll('[data-tset-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.tsetItem;
        const delta = Number(btn.dataset.delta);
        state.draftItems[key] = Math.max(0, Math.min(9, state.draftItems[key] + delta));
        $(`tset-count-${key}`).textContent = String(state.draftItems[key]);
        scheduleDispatchRefresh();
      });
    });

    $('btn-tset-end-lesson').addEventListener('click', async () => {
      if (!state.teams.length) { showToast('尚未開始對戰，無法結算。'); return; }
      if (await showConfirm('結束本堂並保留戰報？', '將保留所有組別（含未完成與尚未作答組別）成績，並進入結算判定。')) {
        $('teacher-settings-modal').classList.add('hidden');
        if (state.config.mode === 'solo') finishSoloGame();
        else evaluateEndOfGame();
      }
    });
    $('btn-tset-open-report').addEventListener('click', () => { $('teacher-settings-modal').classList.add('hidden'); openReportModal(); });
    $('btn-tset-restore-snap').addEventListener('click', restoreSnapshot);
    $('json-upload-modal').addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      let loaded = [];
      for (const f of files) {
        try { loaded = loaded.concat(parseQuestions(JSON.parse(await f.text()))); } catch (_) {}
      }
      if (loaded.length > 0) {
        state.uploadedQuestions = loaded;
        const sel = $('tset-unit-select');
        if (!Array.from(sel.options).some((o) => o.value === 'UPLOADED')) {
          sel.add(new Option(`📂 自訂匯入題庫 (${loaded.length} 題)`, 'UPLOADED'), 0);
        }
        sel.value = 'UPLOADED';
        state.selectedUnitFile = 'UPLOADED';
        $('tset-notice').textContent = `✅ 已匯入 ${loaded.length} 題自訂題庫，套用設定即可使用。`;
      } else {
        showToast('⚠️ 找不到有效的 JSON 題目，請確認格式包含 question / options / answer。');
      }
    });

    // 遊戲內控制
    $('zoomBtn').addEventListener('click', () => {
      const on = document.body.classList.toggle('reading');
      $('zoomBtn').classList.remove('suggested');
      $('zoomBtn').textContent = on ? '🔙 返回賽道' : '🔍 放大';
    });
    $('soundToggleBtn').addEventListener('click', () => {
      SoundFX.enabled = !SoundFX.enabled;
      $('soundToggleBtn').textContent = SoundFX.enabled ? '🔊' : '🔇';
    });
    $('btn-pause').addEventListener('click', togglePause);
    $('btn-resume-game').addEventListener('click', togglePause);
    $('finishEarlyBtn').addEventListener('click', async () => {
      if (state.phase !== 'playing' && state.phase !== 'explain') return;
      if (await showConfirm('提前結算本局？', state.config.mode === 'solo' ? '將立即判定個人逃亡結果！' : '若有並列末位組別，將自動進入驟死賽！')) {
        clearTimers();
        if (state.config.mode === 'solo') finishSoloGame();
        else evaluateEndOfGame();
      }
    });
    $('unlockNowBtn').addEventListener('click', () => unlockOptions(true));
    $('nextTurnBtn').addEventListener('click', advanceTurn);

    // 戰術道具
    $('btnUseFifty').addEventListener('click', () => {
      const team = state.teams[state.phase === 'sudden_death' ? state.sdTeams[state.sdTurnPtr] : state.currentTeamIdx];
      if (!team || team.perks.fifty <= 0 || state.isLocked || !state.currentQuestion) return;
      const wrongs = Array.from(document.querySelectorAll('#optionsGrid .opt-btn')).filter((b) => Number(b.dataset.idx) !== state.currentQuestion.answer && !b.classList.contains('eliminated'));
      if (wrongs.length < 2) return;
      team.perks.fifty--;
      shuffle(wrongs).slice(0, 2).forEach((b) => b.classList.add('eliminated'));
      SoundFX.unlock();
      updatePerkButtons(team);
      showToast('✂️ 已消去 2 個錯誤選項！', 1600);
    });
    $('btnUseShield').addEventListener('click', () => {
      const team = state.teams[state.phase === 'sudden_death' ? state.sdTeams[state.sdTurnPtr] : state.currentTeamIdx];
      if (!team || team.perks.shield <= 0 || state.shieldActive) return;
      team.perks.shield--;
      state.shieldActive = true;
      SoundFX.correct();
      updatePerkButtons(team);
      showToast('🛡️ 反重力護盾啟動！本題答錯不滑倒、不斷連擊！', 1900);
    });

    // EMP & 事件卡 & 結局
    $('empSelfBtn').addEventListener('click', () => applyEmpChoice('self'));
    $('empAttackBtn').addEventListener('click', () => applyEmpChoice('attack'));
    $('empShieldBtn').addEventListener('click', () => applyEmpChoice('shield'));
    $('closeEventBtn').addEventListener('click', () => { $('eventModal').classList.add('hidden'); loadNextTurn(); });
    $('replayBtn').addEventListener('click', () => {
      if (state.lastWon && state.config.mode === 'solo') {
        UfoRenderer.playEnding(null, [state.teams[0]], SoundFX, () => renderFinaleModal(null, true));
      } else if (state.lastLoser) {
        const safe = state.teams.filter((t) => t.id !== state.lastLoser.id).sort((a, b) => b.score - a.score);
        UfoRenderer.playEnding(state.lastLoser, safe, SoundFX, () => renderFinaleModal(state.lastLoser, false));
      }
    });
    $('btnFinaleSubmit').addEventListener('click', () => {
      const report = state.lastReport || persistReport('逃亡結算', true);
      if (report?.rows[0]) submitScoreForRow(report.rows[0], false);
    });
    $('playAgainBtn').addEventListener('click', () => launchMode(state.config.mode));

    // 戰報彈窗事件
    ['btn-close-report', 'btn-report-close-bottom'].forEach((id) => $(id).addEventListener('click', () => $('report-modal').classList.add('hidden')));
    $('btn-report-save').addEventListener('click', () => { const r = persistReport(); if (r) renderReportModal(r); showToast('💾 戰報已保存於本機！'); });
    $('btn-report-csv').addEventListener('click', () => exportCsv(state.chosenReport || state.lastReport));
    $('btn-report-txt').addEventListener('click', () => exportTxt(state.chosenReport || state.lastReport));
    $('btn-report-a4').addEventListener('click', () => printWrongsA4(state.chosenReport || state.lastReport));
    $('btn-report-retry-mistakes').addEventListener('click', startRetryMistakes);
    $('btn-retry-next').addEventListener('click', () => { state.retryIndex++; renderRetryStep(); });
    $('btn-report-submit-selected').addEventListener('click', () => {
      const report = state.chosenReport || state.lastReport;
      if (!report || report.preview || report.id !== state.sessionId) return;
      const row = report.rows.find((r) => String(r.id) === String($('report-score-team').value));
      submitScoreForRow(row, report.mode !== 'solo');
    });
    $('btn-report-show-history').addEventListener('click', () => {
      const list = readJson(REPORTS_KEY, []);
      if (!Array.isArray(list) || !list.length) { showToast('本機尚無歷史戰報。'); return; }
      const sel = $('report-history-select');
      sel.innerHTML = list.map((r) => `<option value="${r.id}">${new Date(r.updatedAt).toLocaleString('zh-TW')}｜${escapeHtml(r.unitTitle)}｜${r.ended ? '已結束' : '進行中'}</option>`).join('');
      $('report-history-label').classList.remove('hidden');
      sel.onchange = () => { const hit = list.find((r) => r.id === sel.value); if (hit) renderReportModal(hit); };
    });

    // 鍵盤快捷鍵：Space 教師暫停、Enter 下一組、A-D / 1-4 作答、Esc 關閉放大
    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
      if (e.key === 'Escape') { document.body.classList.remove('reading'); $('zoomBtn').textContent = '🔍 放大'; return; }
      if (e.code === 'Space' && (state.phase === 'playing' || state.phase === 'explain' || state.phase === 'sudden_death') && !toolsOpen()) {
        e.preventDefault();
        togglePause();
        return;
      }
      if (e.code === 'Enter' && !$('explainOverlay').classList.contains('hidden') && !toolsOpen() && !state.paused) {
        e.preventDefault();
        advanceTurn();
        return;
      }
      if (state.paused || toolsOpen() || !$('explainOverlay').classList.contains('hidden')) return;
      const key = e.key.toUpperCase();
      if (/^[A-D1-4]$/.test(key)) {
        const idx = 'ABCD'.includes(key) ? 'ABCD'.indexOf(key) : Number(key) - 1;
        document.querySelectorAll('#optionsGrid .opt-btn')[idx]?.click();
      }
    });

    document.addEventListener('click', () => {
      document.querySelectorAll('.teacher-adjust-pop').forEach((el) => el.remove());
      state.activeAdjustTeam = null;
    });
    window.addEventListener('resize', () => UfoRenderer.markChaseDirty());
  }

  function applyStudentLocks() {
    if (isTeacherPreview) return;
    $('setup-back-lobby').classList.add('hidden');
    if (urlMode === 'solo') $('btn-launch-team').classList.add('hidden');
    else if (urlMode === 'projector' || urlMode === 'group-tablet') $('btn-launch-solo').classList.add('hidden');
  }

  // ---------- 初始化 ----------
  window.addEventListener('DOMContentLoaded', async () => {
    bindEvents();
    UfoRenderer.init(() => ({
      isPlaying: state.phase !== 'idle' && state.phase !== 'finale' && !state.paused,
      trailingIds: state.phase === 'sudden_death'
        ? [...state.sdTeams]
        : getTrailingTeams(state.teams).map((t) => t.id)
    }));
    const manifestPromise = loadManifest();

    if (isTeacherPreview) {
      if (window.BioGameSuite && typeof window.BioGameSuite.showLogin === 'function') {
        window.BioGameSuite.showLogin({
          theme: 'scifi', gameIcon: '🛸', gameTitle: GAME_TITLE, hideUnit: false,
          onStart: () => { syncBriefBadges(); }
        });
      }
      await manifestPromise;
      syncBriefBadges();
      return;
    }

    if (!hasDispatchUnit) {
      $('dispatch-gate').classList.remove('hidden');
      await manifestPromise;
      return;
    }

    applyStudentLocks();
    if (window.BioGameSuite && typeof window.BioGameSuite.showLogin === 'function') {
      window.BioGameSuite.showLogin({
        theme: 'scifi', gameIcon: '🛸', gameTitle: GAME_TITLE, hideUnit: false,
        onStart: async (student) => {
          await manifestPromise;
          const clsDisp = String(student.class || '').replace(/^七([甲乙丙])$/, '7$1');
          const badge = $('setup-student-badge');
          badge.textContent = `🎒 ${clsDisp} · ${student.seat} ${student.name}`;
          badge.classList.remove('hidden');
          syncBriefBadges();
        }
      });
    }
    await manifestPromise;
  });
})();

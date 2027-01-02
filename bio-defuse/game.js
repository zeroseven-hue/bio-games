/* =========================================================
   全員拆彈大作戰：生化實驗室危機 (Bio Defuse) — game.js
   V2.0 完整整合：
   - 3D 拆彈機器人、連擊超頻能量槽、剪線緩衝獎勵、突發危機
   - 對齊《侏羅紀叢林逃生記》四分頁教師設定與遊戲內派卷 QR 後台
   - 全組課堂戰報（明細表 / 逐題帳本 / 歷史20份 / CSV / TXT / A4錯題單 / 單組登錄）
   - 本機快照恢復、8088 教師 PIN 鎖、全螢幕滿版、toolsOpen 自動凍時
   ========================================================= */
(function () {
  'use strict';

  const GAME_TITLE = '全員拆彈大作戰：生化實驗室危機';
  const GAME_ID = 'bio-defuse';
  const MANIFEST_URL = '../questions/manifest.json';

  const FALLBACK_QUESTIONS = [
    { question: '使用複式顯微鏡觀察洋蔥表皮細胞時，若視野太暗，應該優先調整哪個構造？', options: ['光圈或反光鏡', '粗調節輪', '目鏡倍率', '載物台夾片'], answer: 0, difficulty: '易', explanation: '光圈大小與反光鏡（凹面鏡聚光）負責調節視野亮度。' },
    { question: '植物細胞具有而動物細胞通常缺乏的支撐保護構造是下列何者？', options: ['細胞壁', '細胞核', '細胞膜', '粒線體'], answer: 0, difficulty: '易', explanation: '植物細胞外圍有纖維素組成的細胞壁，動物細胞沒有。' },
    { question: '細胞內負責進行呼吸作用、產生能量的「發電廠」是哪一個胞器？', options: ['粒線體', '葉綠體', '液胞', '細胞核'], answer: 0, difficulty: '易', explanation: '粒線體能將養分分解並釋放能量，供細胞利用。' },
    { question: '將紅血球放入清水中，紅血球會發生什麼現象？', options: ['吸水膨脹甚至破裂', '萎縮皺掉', '維持原狀', '立即分裂'], answer: 0, difficulty: '易', explanation: '清水濃度較低，水分會透過滲透作用進入紅血球導致脹破。' },
    { question: '食物中的澱粉在人體內最先開始進行化學性消化的部位是？', options: ['口腔', '食道', '胃', '小腸'], answer: 0, difficulty: '易', explanation: '口腔內的唾液含有澱粉酶，能初步分解澱粉。' },
    { question: '人體消化道中，負責吸收大部分水分與養分的主要場所是？', options: ['小腸', '胃', '大腸', '肝臟'], answer: 0, difficulty: '易', explanation: '小腸內壁有大量絨毛，大大增加吸收養分與水分的表面積。' },
    { question: '下列哪一種消化液「不含」消化酵素，但能將脂質乳化成微粒？', options: ['膽汁', '唾液', '胃液', '胰液'], answer: 0, difficulty: '中', explanation: '膽汁由肝臟分泌、膽囊儲存，不含酵素但可乳化脂肪。' },
    { question: '植物體內負責將根部吸收的水分由下往上運送的構造是？', options: ['木質部', '韌皮部', '形成層', '表皮'], answer: 0, difficulty: '易', explanation: '木質部負責單向向上運輸水分與無機鹽類。' },
    { question: '人體血液中，負責運送氧氣的主要成分是？', options: ['紅血球', '血漿', '白血球', '血小板'], answer: 0, difficulty: '易', explanation: '紅血球內含血紅素，可與氧氣結合並運送到全身。' },
    { question: '心臟四個腔室中，負責將充氧血打向全身大動脈的是？', options: ['左心室', '左心房', '右心房', '右心室'], answer: 0, difficulty: '中', explanation: '左心室壁最厚，負責將充氧血經主動脈送往全身。' },
    { question: '人體內三種血管中，管壁最薄、僅由單層細胞構成，利於物質交換的是？', options: ['微血管', '動脈', '靜脈', '淋巴管'], answer: 0, difficulty: '易', explanation: '微血管管壁僅一層細胞厚，方便氧氣、養分與廢物交換。' },
    { question: '手不小心摸到熱鍋立刻縮回，這個反射動作的控制中樞位於？', options: ['脊髓', '大腦', '小腦', '腦幹'], answer: 0, difficulty: '易', explanation: '四肢遇熱縮回屬於脊髓控制的反射作用，反應極快。' },
    { question: '維持身體平衡、協調肌肉活動讓動作流暢的腦部構造是？', options: ['小腦', '大腦', '腦幹', '脊髓'], answer: 0, difficulty: '易', explanation: '小腦負責平衡與肌肉協調。' },
    { question: '人體的呼吸、心跳與吞嚥等基本生命現象，主要由哪個部位控制？', options: ['腦幹', '大腦', '小腦', '脊髓'], answer: 0, difficulty: '易', explanation: '腦幹被稱為「生命中樞」，控制呼吸與心跳。' },
    { question: '吃飽飯後血糖升高，人體會分泌哪一種激素來促使血糖下降？', options: ['胰島素', '升糖素', '腎上腺素', '甲狀腺素'], answer: 0, difficulty: '易', explanation: '胰島素能促進細胞利用血糖並將多餘血糖轉存為肝糖。' },
    { question: '遇到緊急危險時，能讓人心跳加快、血壓上升、肌肉爆發力增強的激素是？', options: ['腎上腺素', '生長激素', '胰島素', '副甲狀腺素'], answer: 0, difficulty: '易', explanation: '腎上腺素能讓身體迅速進入備戰或逃跑狀態。' },
    { question: '人體內將劇毒的氨轉變為毒性較低的尿素的器官是？', options: ['肝臟', '腎臟', '膀胱', '肺臟'], answer: 0, difficulty: '中', explanation: '肝臟負責解毒，將氨轉化為尿素，再由腎臟過濾排出。' },
    { question: '植物葉片上負責進行氣體交換與蒸散作用散失水分的構造是？', options: ['氣孔', '皮孔', '根毛', '角質層'], answer: 0, difficulty: '易', explanation: '氣孔由兩個保衛細胞控制開關，負責氣體進出與蒸散。' },
    { question: '植物進行光合作用時，主要吸收的氣體與釋放的氣體依序為何？', options: ['二氧化碳、氧氣', '氧氣、二氧化碳', '氮氣、氧氣', '氧氣、水蒸氣'], answer: 0, difficulty: '易', explanation: '光合作用利用光能將二氧化碳與水合成葡萄糖，並釋放氧氣。' },
    { question: '下列哪一種生物屬於「內溫動物（恆溫動物）」？', options: ['企鵝', '青蛙', '烏龜', '錦鯉'], answer: 0, difficulty: '易', explanation: '鳥類（企鵝）與哺乳類屬於內溫動物，能維持體溫相對恆定。' },
    { question: '酵素（酶）的主要化學成分屬於下列哪一類物質？', options: ['蛋白質', '醣類', '脂質', '纖維素'], answer: 0, difficulty: '易', explanation: '絕大多數酵素由蛋白質構成，高溫容易使其變性失活。' },
    { question: '複式顯微鏡下觀察字母「b」，看到的影像會是什麼？', options: ['q', 'd', 'p', 'b'], answer: 0, difficulty: '中', explanation: '複式顯微鏡成像上下顛倒、左右相反，旋轉 180° 即為 q。' },
    { question: '將葉片煮沸後放入酒精隔水加熱，酒精的主要目的是？', options: ['溶解葉綠素', '軟化細胞壁', '檢驗澱粉', '補充水分'], answer: 0, difficulty: '易', explanation: '酒精可溶去綠色葉綠素，方便後續碘液變色觀察。' },
    { question: '減數分裂產生配子後，染色體數目會變成體細胞的多少？', options: ['一半（1n）', '維持不變（2n）', '兩倍（4n）', '四倍（8n）'], answer: 0, difficulty: '中', explanation: '減數分裂經一次複製與兩次分裂，讓染色體減半以維持世代恆定。' },
    { question: '在生態系中，能將動植物遺體分解回無機物的角色是？', options: ['分解者', '生產者', '初級消費者', '次級消費者'], answer: 0, difficulty: '易', explanation: '分解者（如細菌、真菌）負責將有機物分解歸還自然循環。' }
  ];

  const TEAM_PALETTE = [
    { id: 0, name: '紅隊', emoji: '🔴', color: '#ef4444' },
    { id: 1, name: '藍隊', emoji: '🔵', color: '#3b82f6' },
    { id: 2, name: '黃隊', emoji: '🟡', color: '#eab308' },
    { id: 3, name: '綠隊', emoji: '🟢', color: '#22c55e' },
    { id: 4, name: '紫隊', emoji: '🟣', color: '#8b5cf6' },
    { id: 5, name: '橘隊', emoji: '🟠', color: '#f97316' }
  ];

  const REWARD_POOL = [
    { key: 'freeze', icon: '❄️', name: '冷凍液 ×1' },
    { key: 'shield', icon: '🛡️', name: '絕緣護盾 ×1' },
    { key: 'fifty', icon: '✂️', name: '刪去卡 ×1' }
  ];

  const LABELS = ['A', 'B', 'C', 'D'];
  const $ = (id) => document.getElementById(id);

  // ---------- 網址參數、模式與儲存金鑰 ----------
  const params = new URLSearchParams(location.search);
  const urlUnit = params.get('unit') || params.get('file') || '';
  const urlMode = params.get('mode') || '';
  const urlQCount = parseInt(params.get('qcount') || '', 10);
  const urlTimerOff = params.get('timer') === 'off';
  const isTeacherPreview = window.BioGameSuite && typeof window.BioGameSuite.isTeacherPreview === 'function'
    ? window.BioGameSuite.isTeacherPreview()
    : (params.get('preview') === 'teacher' && params.get('student') !== '1');
  const hasDispatchUnit = Boolean(urlUnit);

  const SETTINGS_KEY = 'bio_defuse_teacher_settings_v1';
  const SNAPSHOT_KEY = 'bio_defuse_snapshot_v1';
  const REPORTS_KEY = isTeacherPreview ? 'bio_defuse_preview_reports_v1' : 'bio_defuse_class_reports_v1';

  const readJson = (key, fallback) => {
    try {
      const val = JSON.parse(localStorage.getItem(key));
      return val ?? fallback;
    } catch (_) {
      return fallback;
    }
  };

  function normalizeConfig(raw = {}) {
    const num = (v, fb, min, max) => Number.isFinite(Number(v)) ? Math.min(max, Math.max(min, Math.round(Number(v)))) : fb;
    const mode = ['group-tablet', 'projector', 'solo'].includes(raw.mode || raw.m) ? (raw.mode || raw.m) : 'group-tablet';
    const itemsRaw = raw.items || raw.i || {};
    const namesRaw = raw.names || raw.n || {};
    const names = {};
    if (namesRaw && typeof namesRaw === 'object') {
      Object.entries(namesRaw).forEach(([k, v]) => {
        if (/^\d$/.test(k) && typeof v === 'string' && v.trim()) names[k] = v.trim().slice(0, 24);
      });
    }
    return {
      mode,
      teamCount: num(raw.teamCount ?? raw.c, 4, 2, 6),
      totalTime: num(raw.totalTime ?? raw.t, 300, 0, 3600),
      locksPerWire: num(raw.locksPerWire ?? raw.l, 4, 1, 25),
      penaltySec: num(raw.penaltySec ?? raw.p, 15, 0, 60),
      eventsEnabled: raw.eventsEnabled !== undefined ? Boolean(raw.eventsEnabled) : (raw.e !== undefined ? Boolean(raw.e) : true),
      soloQCount: num(raw.soloQCount ?? raw.q, 10, 3, 50),
      items: {
        freeze: num(itemsRaw.freeze ?? itemsRaw.f, 1, 0, 9),
        shield: num(itemsRaw.shield ?? itemsRaw.s, 1, 0, 9),
        fifty: num(itemsRaw.fifty ?? itemsRaw.x, 1, 0, 9)
      },
      names
    };
  }

  function decodeHashConfig() {
    try {
      const encoded = new URLSearchParams(location.hash.slice(1)).get('bd');
      if (!encoded) return null;
      const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
      const jsonStr = new TextDecoder().decode(Uint8Array.from(atob(normalized), (c) => c.charCodeAt(0)));
      return JSON.parse(jsonStr);
    } catch (_) {
      return null;
    }
  }

  function encodeHashConfig(cfg) {
    const compact = {
      m: cfg.mode,
      c: cfg.teamCount,
      t: cfg.totalTime,
      l: cfg.locksPerWire,
      p: cfg.penaltySec,
      e: cfg.eventsEnabled ? 1 : 0,
      q: cfg.soloQCount,
      i: { f: cfg.items.freeze, s: cfg.items.shield, x: cfg.items.fifty },
      n: cfg.names
    };
    const bytes = new TextEncoder().encode(JSON.stringify(compact));
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  const hashCfgRaw = decodeHashConfig();
  const initialConfig = normalizeConfig(hashCfgRaw || (isTeacherPreview ? readJson(SETTINGS_KEY, {}) : {}));
  if (urlMode && ['group-tablet', 'projector', 'solo'].includes(urlMode)) initialConfig.mode = urlMode;
  if (!isNaN(urlQCount) && urlQCount >= 3 && urlQCount <= 50) initialConfig.soloQCount = urlQCount;
  if (urlTimerOff) initialConfig.totalTime = 0;

  // ---------- Web Audio 合成音效 ----------
  const SoundFX = (() => {
    let ctx = null;
    let mode = 'all';

    function unlock() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      }
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    }

    function tone(freq, dur, type = 'sine', vol = 0.14, delay = 0) {
      if (mode === 'mute') return;
      unlock();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    }

    return {
      unlock,
      toggleMute() {
        mode = mode === 'all' ? 'mute' : 'all';
        return mode === 'mute';
      },
      isMuted: () => mode === 'mute',
      tick(urgent = false) { tone(urgent ? 940 : 620, 0.05, 'square', urgent ? 0.1 : 0.05); },
      correct(streak = 1) {
        const b = Math.min(180, (streak - 1) * 35);
        tone(523 + b, 0.11, 'triangle', 0.16, 0);
        tone(659 + b, 0.12, 'triangle', 0.16, 0.09);
        tone(784 + b, 0.2, 'triangle', 0.18, 0.18);
      },
      wrong() { tone(190, 0.22, 'sawtooth', 0.2, 0); tone(132, 0.28, 'sawtooth', 0.2, 0.16); },
      wireCut() { tone(1240, 0.06, 'sawtooth', 0.16, 0); tone(880, 0.13, 'triangle', 0.18, 0.06); tone(1320, 0.24, 'triangle', 0.2, 0.15); },
      freeze() { tone(1046, 0.15, 'sine', 0.15, 0); tone(1318, 0.18, 'sine', 0.15, 0.09); tone(1568, 0.3, 'sine', 0.15, 0.18); },
      alert() { tone(880, 0.12, 'sawtooth', 0.16, 0); tone(660, 0.12, 'sawtooth', 0.16, 0.14); },
      win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, i * 0.11)); },
      boom() { tone(95, 0.55, 'sawtooth', 0.28, 0); tone(58, 0.85, 'square', 0.22, 0.1); },
      blastOffBoom() {
        tone(110, 0.45, 'sawtooth', 0.3, 0);
        tone(68, 0.72, 'square', 0.24, 0.06);
        tone(48, 0.9, 'sawtooth', 0.22, 0.14);
      },
      blastOffWhoosh() {
        if (mode === 'mute') return;
        unlock();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(1480, now + 2.1);
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.14, now + 0.35);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 2.25);
      },
      starTwinkle() {
        tone(2093, 0.55, 'sine', 0.2, 0);
        tone(4186, 0.45, 'sine', 0.1, 0.02);
        tone(3136, 0.4, 'triangle', 0.09, 0.05);
      }
    };
  })();

  // ---------- 全域狀態 ----------
  const state = {
    started: false,
    ended: false,
    endReason: '',
    paused: false,
    sessionId: '',
    startedAt: '',
    config: { ...initialConfig, items: { ...initialConfig.items }, names: { ...initialConfig.names } },
    draftNames: { ...initialConfig.names },
    draftItems: { ...initialConfig.items },

    manifestUnits: [],
    selectedUnitFile: urlUnit ? urlUnit.replace(/^(\.\.\/)?questions\//, '') : 'FAST_DEFAULT',
    uploadedQuestions: [],
    activeBank: [],
    questionDeck: [],
    unitDisplayTitle: '精選快問快答（25 題）',

    // 共同統計與帳本
    startMs: 0,
    pausedAccumMs: 0,
    pauseStartMs: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    streak: 0,
    maxStreak: 0,
    comboCharge: 0,
    mistakes: [],
    ledger: [],
    gameLog: [],
    lastWon: false,
    lastReport: null,
    chosenReport: null,
    isBonusRound: false,

    // 個人特訓
    soloTargetQ: initialConfig.soloQCount,
    soloTimerOff: initialConfig.totalTime === 0,
    soloTimeLeft: 250,
    soloTotalTime: 250,
    soloIndex: 0,
    soloWireStates: [],
    soloItems: { ...initialConfig.items },
    soloShield: false,
    soloFrozenUntil: 0,
    soloTimerInterval: null,
    soloCurrentQ: null,
    soloLocked: false,

    // 小組接力
    teamCount: initialConfig.teamCount,
    totalTime: initialConfig.totalTime,
    timeLeft: initialConfig.totalTime,
    timerOff: initialConfig.totalTime === 0,
    locksPerWire: initialConfig.locksPerWire,
    penaltySec: initialConfig.penaltySec,
    eventsEnabled: initialConfig.eventsEnabled,
    items: { ...initialConfig.items },
    teams: [],
    currentTeamIdx: 0,
    masterPhase: false,
    shieldActive: false,
    frozenUntil: 0,
    timerInterval: null,
    miniTimerInterval: null,
    finishTransition: null,
    nextTurnTimer: null,
    eventCount: 0,
    currentQ: null,
    activeEvent: null,
    lockedInput: false,

    // 錯題重拆
    retryList: [],
    retryIndex: 0,
    retryRecovered: 0
  };

  let pendingTeacherAction = null;
  let dispatchTimer = null;
  let dispatchReady = false;
  let storageMsg = '';

  // ---------- 工具函式 ----------
  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function cleanTitle(raw) {
    if (typeof window.cleanUnitTitle === 'function') return window.cleanUnitTitle(raw);
    return String(raw || '').replace(/^.*[\\/]/, '').replace(/\.json$/i, '').trim() || '精選課堂題庫';
  }

  function toolsOpen() {
    return ['teacher-settings-modal', 'report-modal', 'confirm-modal', 'teacher-pin-modal', 'retry-modal']
      .some((id) => {
        const el = $(id);
        return el && !el.classList.contains('hidden');
      });
  }

  let toastTimer = null;
  function showToast(msg, ms = 2200) {
    const el = $('toast-banner');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms);
  }

  function showConfirm(title, desc) {
    return new Promise((resolve) => {
      $('confirm-title').textContent = title;
      $('confirm-desc').textContent = desc;
      $('confirm-modal').classList.remove('hidden');
      const done = (ok) => {
        $('confirm-modal').classList.add('hidden');
        $('confirm-ok').onclick = null;
        $('confirm-cancel').onclick = null;
        resolve(ok);
      };
      $('confirm-ok').onclick = () => done(true);
      $('confirm-cancel').onclick = () => done(false);
    });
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
    setTimeout(() => $('teacher-pin-input').focus(), 60);
  }

  function addLog(line) {
    const stamp = new Date().toLocaleTimeString('zh-TW', { hour12: false });
    state.gameLog.push(`[${stamp}] ${line}`);
  }

  function showScreen(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    $(id).classList.add('active');
    window.scrollTo(0, 0);
  }

  function teamNameFor(idx) {
    const custom = state.config.names[idx];
    if (custom && custom.trim()) return custom.trim();
    return TEAM_PALETTE[idx]?.name || `第 ${idx + 1} 組`;
  }

  // ---------- 題庫載入與洗牌 ----------
  function normalizeQuestions(rawData) {
    const list = Array.isArray(rawData) ? rawData : (rawData.questions || rawData.items || rawData.data || []);
    const out = [];
    for (const item of list) {
      const qText = item.question || item.q || item.title || item.stem;
      if (!qText) continue;
      let options = item.options || item.choices;
      if (!Array.isArray(options)) options = [item.A || item.a, item.B || item.b, item.C || item.c, item.D || item.d].filter(Boolean);
      if (!Array.isArray(options) || options.length < 2) continue;

      let ans = item.answer ?? item.ans ?? item.correct ?? item.correctIndex ?? 0;
      if (typeof ans === 'string') {
        const up = ans.trim().toUpperCase();
        const idx = LABELS.indexOf(up);
        ans = idx >= 0 ? idx : Math.max(0, options.findIndex((o) => String(o).trim() === ans.trim()));
      } else if (typeof ans === 'number' && ans >= options.length) {
        ans = ans - 1;
      }
      out.push({
        question: String(qText).trim(),
        options: options.slice(0, 4).map((o) => String(o).trim()),
        answer: Math.max(0, Math.min(options.length - 1, Number(ans) || 0)),
        difficulty: String(item.difficulty || '中'),
        explanation: String(item.explanation || item.exp || item.note || '').trim()
      });
    }
    return out;
  }

  function prepareQuestion(rawQ) {
    const tagged = rawQ.options.map((text, idx) => ({ text, isCorrect: idx === rawQ.answer }));
    const shuffled = shuffle(tagged);
    const answer = shuffled.findIndex((t) => t.isCorrect);
    return {
      question: rawQ.question,
      options: shuffled.map((t) => t.text),
      answer: answer >= 0 ? answer : 0,
      difficulty: rawQ.difficulty || '中',
      explanation: rawQ.explanation || ''
    };
  }

  function drawQuestion(preferHard = false) {
    if (state.questionDeck.length === 0) {
      let pool = [...state.activeBank];
      if (preferHard) {
        const hard = pool.filter((q) => q.difficulty === '難' || q.difficulty === '中');
        if (hard.length >= 1) pool = hard;
      }
      state.questionDeck = shuffle(pool);
    }
    let idx = state.questionDeck.length - 1;
    if (preferHard) {
      const hardIdx = state.questionDeck.findIndex((q) => q.difficulty === '難' || q.difficulty === '中');
      if (hardIdx >= 0) idx = hardIdx;
    }
    return prepareQuestion(state.questionDeck.splice(idx, 1)[0]);
  }

  async function loadManifest() {
    const unitSel = $('tset-unit-select');
    try {
      const res = await fetch(`${MANIFEST_URL}?t=${Date.now()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const units = [];
      unitSel.innerHTML = '<option value="FAST_DEFAULT">🎯 精選快問快答（25 題備援）</option>';

      if (Array.isArray(data.publishers)) {
        data.publishers.forEach((pub) => {
          if (pub.status === 'placeholder') return;
          (pub.semesters || []).forEach((sem) => {
            if (!Array.isArray(sem.units) || sem.units.length === 0) return;
            const group = document.createElement('optgroup');
            group.label = `${pub.name} · ${sem.name}`;
            sem.units.forEach((u) => {
              if (!u.file) return;
              const label = `${pub.name} ${u.title || cleanTitle(u.file)}`;
              units.push({ file: u.file, title: u.title || cleanTitle(u.file), label });
              group.appendChild(new Option(label, u.file));
            });
            unitSel.appendChild(group);
          });
        });
      }

      state.manifestUnits = units;
      if (hasDispatchUnit) {
        const cleanFile = urlUnit.replace(/^(\.\.\/)?questions\//, '');
        state.selectedUnitFile = cleanFile;
        const found = units.find((u) => u.file === cleanFile);
        state.unitDisplayTitle = found ? found.label : cleanTitle(cleanFile);
        if (found) unitSel.value = cleanFile;
      } else {
        unitSel.value = state.selectedUnitFile || 'FAST_DEFAULT';
        const found = units.find((u) => u.file === unitSel.value);
        state.unitDisplayTitle = found ? found.label : '精選快問快答（25 題）';
      }
    } catch (_) {
      state.unitDisplayTitle = '精選快問快答（25 題備援）';
    }
    syncBriefBadges();
  }

  async function loadSelectedBank() {
    if (state.uploadedQuestions.length > 0) {
      state.unitDisplayTitle = `本機匯入題庫（${state.uploadedQuestions.length} 題）`;
      return [...state.uploadedQuestions];
    }
    const target = state.selectedUnitFile;
    if (!target || target === 'FAST_DEFAULT') {
      state.unitDisplayTitle = '精選快問快答（25 題）';
      return [...FALLBACK_QUESTIONS];
    }
    try {
      const res = await fetch(`../questions/${target.replace(/^(\.\.\/)?questions\//, '')}`);
      if (res.ok) {
        const qs = normalizeQuestions(await res.json());
        if (qs.length > 0) {
          const found = state.manifestUnits.find((u) => u.file === target);
          state.unitDisplayTitle = found ? found.label : cleanTitle(target);
          return qs;
        }
      }
    } catch (_) {}
    showToast('⚠️ 無法載入指定單元，已切換為精選 25 題備援題庫');
    state.unitDisplayTitle = '精選快問快答（25 題）';
    return [...FALLBACK_QUESTIONS];
  }

  function syncBriefBadges() {
    $('brief-unit-label').textContent = `📚 ${state.unitDisplayTitle}`;
    $('brief-time-label').textContent = state.config.totalTime === 0 ? '♾️ 不限時友善模式' : `⏱️ ${formatTime(state.config.totalTime)}`;
    $('brief-mode-hint').textContent = state.config.mode === 'solo'
      ? `🧑‍🚀 個人 ${state.config.soloQCount} 題闖關`
      : `👥 ${state.config.teamCount} 組 × 每組 ${state.config.locksPerWire} 題`;
    const qt = $('quick-team-count');
    const ql = $('quick-locks');
    const qtm = $('quick-time');
    if (qt) qt.value = String(state.config.teamCount);
    if (ql && Array.from(ql.options).some((o) => Number(o.value) === state.config.locksPerWire)) {
      ql.value = String(state.config.locksPerWire);
    }
    if (qtm) {
      const hasOpt = Array.from(qtm.options).some((o) => o.value === String(state.config.totalTime));
      qtm.value = hasOpt ? String(state.config.totalTime) : 'custom';
      const wrap = $('quick-time-custom-wrap');
      if (wrap) wrap.classList.toggle('hidden', hasOpt);
      if ($('quick-time-min')) $('quick-time-min').value = String(Math.floor(state.config.totalTime / 60));
      if ($('quick-time-sec')) $('quick-time-sec').value = String(state.config.totalTime % 60);
    }
  }

  // ---------- 戰報建構、快照、歷史紀錄、匯出 ----------
  function buildReport(reason = '', ended = state.ended) {
    const isSolo = state.config.mode === 'solo';
    const rows = isSolo
      ? [{
          id: 0,
          name: '個人特訓',
          status: ended ? (state.lastWon ? '通關成功' : '未完成') : (state.totalAnswered > 0 ? '挑戰中' : '尚未作答'),
          solved: state.totalCorrect,
          goal: state.soloTargetQ,
          score: state.totalAnswered > 0 ? Math.round((state.totalCorrect / state.totalAnswered) * 100) : 0,
          totalAnswers: state.totalAnswered,
          correctAnswers: state.totalCorrect,
          wrongAnswers: state.mistakes.length,
          timeouts: state.ledger.filter((x) => x.status === 'timeout').length,
          accuracy: state.totalAnswered > 0 ? Math.round((state.totalCorrect / state.totalAnswered) * 100) : null
        }]
      : state.teams.map((t) => {
          const score = Math.round((t.solved / Math.max(1, state.locksPerWire)) * 100);
          const status = t.cut ? '已剪斷專家' : ended ? '未完成' : t.totalAnswers > 0 ? '拆彈中' : '尚未作答';
          return {
            id: t.id,
            name: t.name,
            status,
            solved: t.solved,
            goal: state.locksPerWire,
            score,
            totalAnswers: t.totalAnswers,
            correctAnswers: t.correctAnswers,
            wrongAnswers: t.wrongAnswers,
            timeouts: t.timeouts,
            accuracy: t.totalAnswers > 0 ? Math.round((t.correctAnswers / t.totalAnswers) * 100) : null
          };
        }).sort((a, b) => b.solved - a.solved || b.correctAnswers - a.correctAnswers || a.id - b.id);

    return {
      schema: 1,
      id: state.sessionId || `bd_${Date.now()}`,
      startedAt: state.startedAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ended: Boolean(ended),
      reason: reason || state.endReason || '課堂進行中',
      preview: isTeacherPreview,
      mode: state.config.mode,
      unitFile: state.selectedUnitFile,
      unitTitle: state.unitDisplayTitle,
      maxStreak: state.maxStreak,
      timeLeft: isSolo ? state.soloTimeLeft : state.timeLeft,
      timerOff: isSolo ? state.soloTimerOff : state.timerOff,
      rows,
      ledger: state.ledger.map((x) => ({ ...x })),
      mistakes: state.mistakes.map((x) => ({ ...x })),
      log: [...state.gameLog]
    };
  }

  function persistReport(reason = '', ended = state.ended) {
    if (!state.sessionId) return null;
    if (state.config.mode !== 'solo' && state.teams.length === 0) return null;
    const report = buildReport(reason, ended);
    state.lastReport = report;
    try {
      const old = readJson(REPORTS_KEY, []);
      const next = [report, ...(Array.isArray(old) ? old : []).filter((r) => r.id !== report.id)].slice(0, 20);
      localStorage.setItem(REPORTS_KEY, JSON.stringify(next));
      storageMsg = isTeacherPreview
        ? '已保存於本機預覽戰報（教師預覽不上傳試算表）。'
        : '全部組別成績與戰報已保存於本機；正式登錄請於下方核對身分。';
    } catch (_) {
      storageMsg = '本機儲存空間不足，請立即下載 CSV / TXT 保存戰報。';
    }
    return report;
  }

  function saveSnapshot() {
    if (!state.started || state.config.mode === 'solo' || !state.teams.length) return;
    try {
      const snap = {
        sessionId: state.sessionId,
        startedAt: state.startedAt,
        config: state.config,
        unitFile: state.selectedUnitFile,
        unitTitle: state.unitDisplayTitle,
        teams: state.teams,
        currentTeamIdx: state.currentTeamIdx,
        timeLeft: state.timeLeft,
        masterPhase: state.masterPhase,
        items: state.items,
        totalAnswered: state.totalAnswered,
        totalCorrect: state.totalCorrect,
        streak: state.streak,
        maxStreak: state.maxStreak,
        comboCharge: state.comboCharge,
        mistakes: state.mistakes,
        ledger: state.ledger,
        gameLog: state.gameLog
      };
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snap));
    } catch (_) {}
  }

  function renderTeamTableInto(container, report) {
    if (!container || !report) return;
    const head = ['隊伍', '狀態', '解鎖進度 / 分數', '作答', '答對', '答錯', '逾時', '正確率'];
    const rowsHtml = report.rows.map((r) => `
      <tr>
        <td>${escapeHtml(r.name)}</td>
        <td>${escapeHtml(r.status)}</td>
        <td>${r.solved}/${r.goal}（${r.score}%）</td>
        <td>${r.totalAnswers}</td>
        <td>${r.correctAnswers}</td>
        <td>${r.wrongAnswers}</td>
        <td>${r.timeouts}</td>
        <td>${r.accuracy === null ? '尚未作答' : `${r.accuracy}%`}</td>
      </tr>
    `).join('');
    container.innerHTML = `<table class="defuse-report-table"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rowsHtml}</tbody></table>`;
  }

  function renderMistakesInto(container, list, limit = 3) {
    if (!container) return;
    if (!list || list.length === 0) {
      container.innerHTML = '<div class="mistake-item is-empty">🏆 完美表現！本局零錯題，防爆知識滿點！</div>';
      return;
    }
    container.innerHTML = list.slice(0, limit).map((m, i) => `
      <div class="mistake-item">
        <div class="mistake-q">錯題 ${i + 1}${m.team ? `（${escapeHtml(m.team)}）` : ''}：${escapeHtml(m.question)}</div>
        <div class="mistake-meta">誤選：${escapeHtml(m.chosen)}</div>
        <div class="mistake-ans">✅ 正解：${escapeHtml(m.correct)}</div>
        ${m.explanation ? `<div class="mistake-exp">💡 ${escapeHtml(m.explanation)}</div>` : ''}
      </div>
    `).join('');
  }

  function renderReportModal(report) {
    state.chosenReport = report;
    $('report-status-line').textContent = `${report.preview ? '教師預覽 · ' : ''}${report.ended ? '已結束' : '進行中'}｜${report.reason}｜${new Date(report.updatedAt).toLocaleString('zh-TW')}`;
    $('report-unit-line').textContent = `單元：${report.unitTitle}`;
    renderTeamTableInto($('report-team-table-wrap'), report);
    renderMistakesInto($('report-mistakes-list'), report.mistakes, 3);
    $('btn-report-retry-mistakes').classList.toggle('hidden', !report.mistakes || report.mistakes.length === 0);

    const ledgerEl = $('report-ledger-list');
    if (report.ledger.length === 0) {
      ledgerEl.innerHTML = '<li>尚未作答；各組仍保留初始狀態與零分紀錄。</li>';
    } else {
      const map = { correct: '✅ 答對', wrong: '❌ 答錯', timeout: '⚡ 逾時' };
      ledgerEl.innerHTML = report.ledger.map((item) => `<li>${escapeHtml(item.teamName)}｜${map[item.status] || item.status}｜${escapeHtml(item.question)}</li>`).join('');
    }

    const sel = $('report-score-team');
    sel.innerHTML = report.rows.map((r) => `<option value="${r.id}">${escapeHtml(r.name)}｜${escapeHtml(r.status)}｜${r.score}%</option>`).join('');

    const submitBtn = $('btn-report-submit-selected');
    submitBtn.disabled = report.preview || report.id !== state.sessionId;
    submitBtn.textContent = report.preview
      ? '教師預覽：不登錄正式成績'
      : report.id !== state.sessionId
        ? '歷史戰報請下載 CSV / TXT 留存'
        : '核對身分並登錄此組成績';

    $('report-notice').textContent = storageMsg;
  }

  function openReportModal() {
    const report = persistReport() || state.lastReport;
    if (!report) {
      showToast('目前尚無戰報紀錄，請先開始一局挑戰！');
      return;
    }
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
      return '"' + t.replace(/"/g, '""') + '"';
    };
    const header = ['隊伍', '狀態', '解鎖進度', '換算成績(%)', '作答次數', '答對', '答錯', '逾時', '正確率', '單元'];
    const lines = [header, ...report.rows.map((r) => [
      r.name, r.status, `${r.solved}/${r.goal}`, r.score, r.totalAnswers, r.correctAnswers, r.wrongAnswers, r.timeouts,
      r.accuracy === null ? '尚未作答' : `${r.accuracy}%`, report.unitTitle
    ])];
    const csv = '\uFEFF' + lines.map((row) => row.map(safe).join(',')).join('\r\n');
    downloadFile(csv, `全員拆彈全組戰報_${report.id}.csv`, 'text/csv;charset=utf-8');
  }

  function exportTxt(report) {
    if (!report) return;
    let text = `💣 全員拆彈大作戰 課堂實況戰報\n`;
    text += `單元：${report.unitTitle}\n狀態：${report.ended ? '已結束' : '進行中'}（${report.reason}）\n時間：${new Date(report.updatedAt).toLocaleString('zh-TW')}\n`;
    text += `--------------------------------------------------\n【各組表現總覽】\n`;
    report.rows.forEach((r, i) => {
      text += `第 ${i + 1} 名：${r.name} | ${r.status} | 進度 ${r.solved}/${r.goal} (${r.score}%) | 作答 ${r.totalAnswers} | 正確率 ${r.accuracy === null ? '尚未作答' : r.accuracy + '%'}\n`;
    });
    text += `\n【高頻錯題觀念解析】\n`;
    if (!report.mistakes.length) text += '本局零錯題！表現優異！\n';
    else {
      report.mistakes.forEach((m, i) => {
        text += `[錯題 ${i + 1}] ${m.team ? `(${m.team}) ` : ''}${m.question}\n  正解：${m.correct}\n  解析：${m.explanation}\n`;
      });
    }
    text += `\n【詳細行動歷程】\n${report.log.join('\n') || '（無紀錄）'}\n`;
    downloadFile(text, `全員拆彈戰報_${new Date().toISOString().slice(0, 10)}.txt`, 'text/plain;charset=utf-8');
  }

  function printWrongQuestionsA4(report) {
    const target = report || state.chosenReport || state.lastReport;
    if (!target || !target.mistakes || target.mistakes.length === 0) {
      showToast('🏆 本局無錯題紀錄，無需列印複習單！', 2400);
      return;
    }
    const freqMap = new Map();
    target.mistakes.forEach((m) => {
      if (!freqMap.has(m.question)) {
        freqMap.set(m.question, { ...m, count: 0, teams: [] });
      }
      const entry = freqMap.get(m.question);
      entry.count++;
      if (m.team && !entry.teams.includes(m.team)) entry.teams.push(m.team);
    });
    const list = Array.from(freqMap.values()).sort((a, b) => b.count - a.count);
    const itemsHtml = list.map((item, idx) => {
      const optsHtml = (item.options || []).map((o, i) => `<div>(${LABELS[i] || i + 1}) ${escapeHtml(o)}</div>`).join('');
      return `<div class="q-item">
        <div class="q-title">${idx + 1}. [累計錯 ${item.count} 次${item.teams.length ? `｜${escapeHtml(item.teams.join('、'))}` : ''}] ${escapeHtml(item.question)}</div>
        <div class="q-opt">${optsHtml}</div>
        <div class="q-ans">✅ 正確答案：${escapeHtml(item.correct)}</div>
        <div class="q-exp">💡 觀念解析：${escapeHtml(item.explanation || '請參照課本重點複習。')}</div>
      </div>`;
    }).join('');

    const html = `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><title>【全員拆彈錯題複習單】${escapeHtml(target.unitTitle)}</title>
      <style>body{font-family:"Microsoft JhengHei","PingFang TC",sans-serif;padding:24px;color:#111}h1{text-align:center;color:#0f3f3c;margin:0 0 6px}
      .meta{text-align:center;color:#475569;border-bottom:2px solid #0d9488;padding-bottom:10px;margin-bottom:18px;font-size:11pt}
      .q-item{border:1px solid #cbd5e1;border-radius:10px;padding:12px 16px;margin-bottom:16px;page-break-inside:avoid;background:#f8fafc}
      .q-title{font-weight:bold;font-size:12.5pt;margin-bottom:8px}.q-opt{margin-left:18px;line-height:1.65;font-size:11pt}
      .q-ans{margin-top:8px;padding-top:6px;border-top:1px dashed #94a3b8;color:#065f46;font-weight:bold}.q-exp{margin-top:4px;color:#b45309;font-size:10.5pt}
      @media print{body{padding:0}.no-print{display:none}}</style></head><body>
      <div class="no-print" style="text-align:right;margin-bottom:12px"><button onclick="window.print()" style="padding:8px 18px;background:#0d9488;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:12pt">🖨️ 列印此單 / 另存 PDF</button></div>
      <h1>💣 全員拆彈大作戰 課堂錯題覆盤學習單</h1>
      <div class="meta"><b>單元：</b>${escapeHtml(target.unitTitle)} ｜ <b>日期：</b>${new Date().toLocaleDateString('zh-TW')} ｜ <b>錯題數：</b>${list.length} 題</div>
      ${itemsHtml}</body></html>`;

    const w = window.open('', '_blank');
    if (w) { w.document.write(html); w.document.close(); }
    else showToast('⚠️ 瀏覽器攔截了彈出視窗，請允許彈出視窗以列印錯題單。', 2800);
  }

  // ---------- 教師四分頁設定後台與派卷 QR Code ----------
  function switchTsetTab(tab) {
    document.querySelectorAll('[data-tset-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tsetTab === tab)));
    document.querySelectorAll('[data-tset-panel]').forEach((p) => p.classList.toggle('hidden', p.dataset.tsetPanel !== tab));
    if (tab === 'dispatch') buildDispatchQR();
  }

  function getTsetLocksValue() {
    const sel = $('tset-locks');
    const inp = $('tset-locks-custom');
    if (sel.value === 'custom') {
      const v = Math.round(Number(inp.value) || 4);
      return Math.min(25, Math.max(1, v));
    }
    return Math.min(25, Math.max(1, Number(sel.value) || 4));
  }

  function updateTotalQPreview() {
    const el = $('tset-total-q-preview');
    if (!el) return;
    const mode = $('tset-mode').value;
    if (mode === 'solo') {
      el.textContent = `個人模式合計：${$('tset-solo-qcount').value} 題`;
    } else {
      const tc = Number($('tset-team-count').value || 4);
      const l = getTsetLocksValue();
      el.textContent = `全班合計：${tc} 組 × ${l} 題 ＋ 1 題終極主線 ＝ 共 ${tc * l + 1} 題`;
    }
  }

  function getTsetTimeValue() {
    const sel = $('tset-time');
    if (sel.value === 'custom') {
      const m = Math.min(60, Math.max(0, Math.floor(Number($('tset-time-min')?.value) || 0)));
      const s = Math.min(59, Math.max(0, Math.floor(Number($('tset-time-sec')?.value) || 0)));
      return Math.min(3600, m * 60 + s);
    }
    return Math.min(3600, Math.max(0, Math.floor(Number(sel.value) || 0)));
  }

  function readDraftConfig() {
    return normalizeConfig({
      mode: $('tset-mode').value,
      teamCount: Number($('tset-team-count').value),
      soloQCount: Number($('tset-solo-qcount').value),
      totalTime: getTsetTimeValue(),
      locksPerWire: getTsetLocksValue(),
      penaltySec: Number($('tset-penalty').value),
      eventsEnabled: $('tset-events').checked,
      items: { ...state.draftItems },
      names: { ...state.draftNames }
    });
  }

  function syncDraftFormFromConfig(cfg) {
    $('tset-mode').value = cfg.mode;
    $('tset-team-count').value = String(cfg.teamCount);
    $('tset-solo-qcount').value = String(cfg.soloQCount);
    const timeSel = $('tset-time');
    const isTimePreset = Array.from(timeSel.options).some((o) => o.value === String(cfg.totalTime));
    timeSel.value = isTimePreset ? String(cfg.totalTime) : 'custom';
    $('tset-time-custom-wrap')?.classList.toggle('hidden', isTimePreset);
    if ($('tset-time-min')) $('tset-time-min').value = String(Math.floor(cfg.totalTime / 60));
    if ($('tset-time-sec')) $('tset-time-sec').value = String(cfg.totalTime % 60);
    const lockSel = $('tset-locks');
    const lockInp = $('tset-locks-custom');
    const isPreset = Array.from(lockSel.options).some((o) => o.value === String(cfg.locksPerWire));
    lockSel.value = isPreset ? String(cfg.locksPerWire) : 'custom';
    lockInp.value = String(cfg.locksPerWire);
    lockInp.classList.toggle('hidden', isPreset);
    updateTotalQPreview();
    $('tset-penalty').value = String(cfg.penaltySec);
    $('tset-events').checked = cfg.eventsEnabled;
    state.draftItems = { ...cfg.items };
    state.draftNames = { ...cfg.names };
    ['freeze', 'shield', 'fifty'].forEach((k) => {
      $(`tset-count-${k}`).textContent = String(state.draftItems[k]);
    });
    const isSolo = cfg.mode === 'solo';
    $('tset-team-count-wrap').classList.toggle('hidden', isSolo);
    $('tset-solo-qcount-wrap').classList.toggle('hidden', !isSolo);
    renderTsetRoster();
  }

  function renderTsetRoster() {
    const host = $('tset-roster');
    const isSolo = $('tset-mode').value === 'solo';
    const count = isSolo ? 1 : Number($('tset-team-count').value || 4);
    host.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const p = TEAM_PALETTE[i] || TEAM_PALETTE[0];
      const card = document.createElement('div');
      card.className = 'tset-team-card';
      card.style.setProperty('--team-color', p.color);
      const val = state.draftNames[i] || (isSolo ? '個人特訓員' : p.name);
      card.innerHTML = `<span class="tset-team-dot">${i + 1}</span><input type="text" maxlength="24" value="${escapeHtml(val)}" aria-label="第 ${i + 1} 隊隊名" />`;
      const inp = card.querySelector('input');
      inp.addEventListener('input', () => {
        state.draftNames[i] = inp.value;
        scheduleDispatchRefresh();
      });
      host.appendChild(card);
    }
  }

  function renderDispatchSummary(cfg) {
    const unitSel = $('tset-unit-select');
    const unitText = unitSel.selectedOptions[0]?.textContent || state.unitDisplayTitle;
    const modeText = $('tset-mode').selectedOptions[0]?.textContent || cfg.mode;
    const names = Array.from({ length: cfg.mode === 'solo' ? 1 : cfg.teamCount }, (_, i) => cfg.names[i] || TEAM_PALETTE[i]?.name || `第${i + 1}組`).join('、');
    $('tset-dispatch-summary').innerHTML = `
      <div><strong>模式與計時：</strong>${escapeHtml(modeText)}｜${cfg.totalTime === 0 ? '不限時' : formatTime(cfg.totalTime)}｜${cfg.mode === 'solo' ? `${cfg.soloQCount} 題` : `${cfg.teamCount} 組 × ${cfg.locksPerWire} 道鎖`}</div>
      <div><strong>拆彈小隊：</strong>${escapeHtml(names)}</div>
      <div><strong>初始裝備：</strong>❄️ ${cfg.items.freeze} / 🛡️ ${cfg.items.shield} / ✂️ ${cfg.items.fifty}｜<strong>單元：</strong>${escapeHtml(unitText)}</div>
    `;
  }

  function scheduleDispatchRefresh() {
    dispatchReady = false;
    $('btn-tset-copy-url').disabled = true;
    renderDispatchSummary(readDraftConfig());
    clearTimeout(dispatchTimer);
    dispatchTimer = setTimeout(() => {
      if (!$('teacher-settings-modal').classList.contains('hidden')) buildDispatchQR();
    }, 240);
  }

  function buildDispatchQR() {
    clearTimeout(dispatchTimer);
    const cfg = readDraftConfig();
    renderDispatchSummary(cfg);
    const unitVal = $('tset-unit-select').value;
    const url = new URL(location.href);
    ['preview', 'reset', 'fresh', 'file', 'timer'].forEach((k) => url.searchParams.delete(k));
    url.searchParams.set('student', '1');
    url.searchParams.set('unit', unitVal && unitVal !== 'FAST_DEFAULT' ? unitVal : '翰林版/bio01/bio01_1-1生命現象.json');
    url.searchParams.set('mode', cfg.mode);
    url.searchParams.set('qcount', String(cfg.soloQCount));
    if (cfg.totalTime === 0) url.searchParams.set('timer', 'off');
    url.hash = new URLSearchParams({ bd: encodeHashConfig(cfg) }).toString();

    const href = url.toString();
    $('tset-dispatch-url').value = href;
    $('btn-tset-copy-url').disabled = false;
    dispatchReady = true;

    const previewLink = $('tset-student-preview');
    previewLink.href = href;
    previewLink.classList.remove('hidden');

    const qrHost = $('tset-qr-code');
    qrHost.innerHTML = '';
    let ok = false;
    try {
      if (window.QRCode) {
        new QRCode(qrHost, {
          text: href,
          width: 300,
          height: 300,
          colorDark: '#0f3f3c',
          colorLight: '#ffffff',
          correctLevel: (QRCode.CorrectLevel && QRCode.CorrectLevel.L !== undefined) ? QRCode.CorrectLevel.L : 1
        });
        if (qrHost.querySelector('canvas, img')) ok = true;
      }
    } catch (_) {}

    if (!ok) {
      qrHost.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(href)}" alt="派卷 QR Code" />`;
    }
    $('tset-qr-hint').textContent = '學生掃描 QR Code 即可帶入本次隊伍、時間、鎖扣與裝備設定，並進行實名登入。';
    $('tset-notice').textContent = '已產生最新學生派卷網址與 QR Code！';
  }

  function openTeacherSettings(tab = 'teams') {
    requireTeacher(() => {
      syncDraftFormFromConfig(state.config);
      $('tset-unit-select').value = state.selectedUnitFile || 'FAST_DEFAULT';
      switchTsetTab(tab);
      $('teacher-settings-modal').classList.remove('hidden');
      if (tab === 'dispatch') buildDispatchQR();
      else renderDispatchSummary(readDraftConfig());
    });
  }

  async function applySettingsAndStart() {
    const cfg = readDraftConfig();
    if (state.started) {
      const ok = await showConfirm('套用設定並開新局？', '目前進行中的所有組別戰報會先自動保存於本機，確定以新設定開始遊戲嗎？');
      if (!ok) return;
      persistReport('套用新設定並重開新局', true);
    }
    state.config = cfg;
    state.selectedUnitFile = $('tset-unit-select').value || 'FAST_DEFAULT';
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(cfg)); } catch (_) {}
    $('teacher-settings-modal').classList.add('hidden');
    syncBriefBadges();
    await launchByMode(cfg.mode);
  }

  async function restoreSnapshot() {
    const snap = readJson(SNAPSHOT_KEY, null);
    if (!snap || !Array.isArray(snap.teams) || snap.teams.length === 0) {
      showToast('目前本機尚無可恢復的上一局快照。');
      return;
    }
    const ok = await showConfirm('恢復上一局快照？', '目前戰報將先保存，確定恢復至上一局儲存的隊伍進度與剩餘時間嗎？');
    if (!ok) return;
    if (state.started) persistReport('恢復上一局快照', true);
    clearAllTimers();
    state.config = normalizeConfig(snap.config || {});
    state.selectedUnitFile = snap.unitFile || 'FAST_DEFAULT';
    state.activeBank = await loadSelectedBank();
    state.questionDeck = shuffle(state.activeBank);
    state.sessionId = snap.sessionId || `bd_${Date.now()}`;
    state.startedAt = snap.startedAt || new Date().toISOString();
    state.teams = snap.teams;
    state.currentTeamIdx = Math.min(snap.teams.length - 1, Math.max(0, snap.currentTeamIdx || 0));
    state.timeLeft = snap.timeLeft ?? state.config.totalTime;
    state.totalTime = state.config.totalTime;
    state.timerOff = state.totalTime === 0;
    state.locksPerWire = state.config.locksPerWire;
    state.penaltySec = state.config.penaltySec;
    state.eventsEnabled = state.config.eventsEnabled;
    state.masterPhase = Boolean(snap.masterPhase);
    state.items = snap.items || { ...state.config.items };
    state.totalAnswered = snap.totalAnswered || 0;
    state.totalCorrect = snap.totalCorrect || 0;
    state.streak = snap.streak || 0;
    state.maxStreak = snap.maxStreak || 0;
    state.comboCharge = snap.comboCharge || 0;
    state.mistakes = snap.mistakes || [];
    state.ledger = snap.ledger || [];
    state.gameLog = snap.gameLog || [];
    state.started = true;
    state.ended = false;
    state.paused = false;
    $('teacher-settings-modal').classList.add('hidden');
    $('team-unit-chip').textContent = state.unitDisplayTitle;
    renderWires();
    updateTeamItemButtons();
    updateTeamTimerUI();
    updateComboUI('team', state.comboCharge, state.streak);
    showScreen('screen-team');
    if (!state.timerOff) state.timerInterval = setInterval(tickTeamCountdown, 1000);
    renderTeamQuestion();
    showToast('✅ 已恢復上一局戰局快照！');
  }

  // ---------- 全螢幕切換 ----------
  async function toggleFullscreen() {
    const root = document.documentElement;
    if (root.classList.contains('defuse-fill-screen')) {
      root.classList.remove('defuse-fill-screen');
      return;
    }
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) await exit.call(document);
      } else {
        const enter = root.requestFullscreen || root.webkitRequestFullscreen;
        if (!enter) throw new Error('no fullscreen');
        await enter.call(root);
      }
    } catch (_) {
      root.classList.add('defuse-fill-screen');
    }
  }

  // ---------- 彩帶 / 計時 / 暫停 / 連擊超頻 ----------
  function buildConfetti() {
    const layer = $('confetti-layer');
    if (!layer || layer.children.length > 0) return;
    const colors = ['#ef4444', '#3b82f6', '#fbbf24', '#10b981', '#8b5cf6'];
    for (let i = 0; i < 64; i++) {
      const el = document.createElement('i');
      el.style.cssText = `--x:${(i * 37) % 101}vw;--fall:${(2.1 + (i % 9) * 0.18).toFixed(2)}s;--delay:${((i % 12) * 0.08).toFixed(2)}s;--drift:${((i % 7) - 3) * 24}px;background:${colors[i % colors.length]}`;
      layer.appendChild(el);
    }
  }

  function clearAllTimers() {
    clearInterval(state.timerInterval);
    clearInterval(state.miniTimerInterval);
    clearInterval(state.soloTimerInterval);
    clearTimeout(state.finishTransition);
    clearTimeout(state.nextTurnTimer);
    state.timerInterval = null;
    state.miniTimerInterval = null;
    state.soloTimerInterval = null;
    state.finishTransition = null;
    state.nextTurnTimer = null;
    $('mini-timer-bar').classList.add('hidden');
  }

  function togglePause() {
    if (!state.started) return;
    const id = document.querySelector('.screen.active')?.id;
    if (id !== 'screen-team' && id !== 'screen-solo') return;
    state.paused = !state.paused;
    if (state.paused) {
      state.pauseStartMs = Date.now();
      $('teacher-pause-modal').classList.remove('hidden');
    } else {
      if (state.pauseStartMs) state.pausedAccumMs += Date.now() - state.pauseStartMs;
      state.pauseStartMs = 0;
      $('teacher-pause-modal').classList.add('hidden');
    }
  }

  function updateComboUI(prefix, charge, streakNum) {
    const countEl = $(`${prefix}-combo-count`);
    const dotsEl = $(`${prefix}-combo-dots`);
    if (countEl) countEl.textContent = `${charge} / 3`;
    if (dotsEl) Array.from(dotsEl.children).forEach((d, i) => d.classList.toggle('lit', i < charge));
    const sEl = $(`${prefix}-streak-num`);
    if (sEl) sEl.textContent = String(streakNum);
  }

  function showEventBanner(ev, callback, duration = 1700) {
    SoundFX.alert();
    const inner = $('event-banner-inner');
    inner.className = 'event-banner-inner ' + (ev.cls || '');
    $('event-icon').textContent = ev.icon;
    $('event-title').textContent = ev.title;
    $('event-desc').textContent = ev.desc;
    $('event-banner').classList.remove('hidden');
    setTimeout(() => {
      $('event-banner').classList.add('hidden');
      if (typeof callback === 'function') callback();
    }, duration);
  }

  function setBotSpeech(prefix, text) {
    const el = $(`${prefix}-bot-speech`);
    if (el) el.textContent = text;
  }

  function flashItemCard(btnId) {
    const el = $(btnId);
    if (!el) return;
    el.classList.remove('reward-flash');
    void el.offsetWidth;
    el.classList.add('reward-flash');
    setTimeout(() => el.classList.remove('reward-flash'), 800);
  }

  function grantOverchargeReward(isSolo) {
    const reward = REWARD_POOL[Math.floor(Math.random() * REWARD_POOL.length)];
    if (isSolo) {
      state.soloItems[reward.key] = Math.min(9, state.soloItems[reward.key] + 1);
      updateSoloItemButtons();
      flashItemCard(`solo-use-${reward.key}`);
      setBotSpeech('solo', `⚡ 超頻滿格！補給 ${reward.icon} ${reward.name}！`);
      showToast(`⚡ 3 連擊超頻！獲得補給：${reward.icon} ${reward.name}`, 2800);
    } else {
      state.items[reward.key] = Math.min(9, state.items[reward.key] + 1);
      if (!state.timerOff) state.timeLeft += 10;
      updateTeamItemButtons();
      updateTeamTimerUI();
      flashItemCard(`use-${reward.key}`);
      setBotSpeech('team', `⚡ 全班 3 連對！補給 ${reward.icon} ${reward.name}${state.timerOff ? '' : ' ＋10秒！'}`);
      addLog(`⚡ 3 連擊超頻補給：獲得 ${reward.name}${state.timerOff ? '' : '，倒數 +10 秒'}`);
      showEventBanner({
        cls: 'is-bonus', icon: reward.icon, title: '⚡ 超頻連擊補給！',
        desc: `連續答對 3 題！獲得 ${reward.name}${state.timerOff ? '' : '，且倒數 +10 秒！'}`
      }, null, 1500);
    }
  }

  // ---------- 個人拆彈特訓模式 ----------
  function getSoloRank(streak) {
    if (streak >= 8) return '👑 傳奇生化守護神';
    if (streak >= 5) return '⚡ 王牌拆彈專家';
    if (streak >= 3) return '🛡️ 二級防爆特工';
    return '🔧 實習拆彈員';
  }

  function startSoloMode({ bonus = false } = {}) {
    clearAllTimers();
    state.started = true;
    state.ended = false;
    state.endReason = '';
    state.paused = false;
    state.isBonusRound = bonus;
    state.config.mode = 'solo';
    state.sessionId = `bd_${Date.now()}`;
    state.startedAt = new Date().toISOString();
    state.totalAnswered = 0;
    state.totalCorrect = 0;
    state.streak = 0;
    state.maxStreak = 0;
    state.comboCharge = 0;
    state.mistakes = [];
    state.ledger = [];
    state.gameLog = [];
    state.startMs = Date.now();
    state.pausedAccumMs = 0;

    state.soloTargetQ = bonus ? 10 : state.config.soloQCount;
    state.soloTimerOff = state.config.totalTime === 0;
    state.soloTotalTime = state.soloTargetQ * 25;
    state.soloTimeLeft = state.soloTotalTime;
    state.soloIndex = 0;
    state.soloWireStates = Array(state.soloTargetQ).fill('pending');
    state.soloItems = { ...state.config.items };
    state.soloShield = false;
    state.soloFrozenUntil = 0;
    state.soloLocked = false;
    state.questionDeck = shuffle(bonus
      ? (state.activeBank.filter((q) => q.difficulty === '難' || q.difficulty === '中').length >= 10
        ? state.activeBank.filter((q) => q.difficulty === '難' || q.difficulty === '中')
        : state.activeBank)
      : state.activeBank);

    addLog(`開始個人特訓（${state.soloTargetQ} 題）｜單元：${state.unitDisplayTitle}`);
    $('solo-shield-tag').classList.add('hidden');
    updateSoloStats();
    updateSoloItemButtons();
    renderSoloWires();
    showScreen('screen-solo');
    if (!state.soloTimerOff) state.soloTimerInterval = setInterval(tickSoloTimer, 1000);
    renderSoloQuestion();
  }

  function tickSoloTimer() {
    if (state.paused || toolsOpen()) return;
    if (Date.now() < state.soloFrozenUntil) {
      $('solo-core-status').textContent = `❄️ 冷凍液生效中（剩 ${Math.ceil((state.soloFrozenUntil - Date.now()) / 1000)} 秒）`;
      $('solo-core-timer').className = 'timer-display frozen';
      return;
    }
    state.soloTimeLeft = Math.max(0, state.soloTimeLeft - 1);
    updateSoloStats();
    if (state.soloTimeLeft <= 0) finishGame(false, '時間歸零');
    else if (state.soloTimeLeft <= 20) SoundFX.tick(true);
  }

  function updateSoloStats() {
    $('solo-progress-text').textContent = `${Math.min(state.soloIndex + 1, state.soloTargetQ)} / ${state.soloTargetQ}`;
    $('solo-streak').textContent = String(state.streak);
    $('solo-rank-badge').textContent = getSoloRank(state.maxStreak);
    $('solo-timer-display').textContent = state.soloTimerOff ? '♾️ 不限時' : formatTime(state.soloTimeLeft);
    $('solo-core-timer').textContent = state.soloTimerOff ? '∞' : formatTime(state.soloTimeLeft);
    const pct = state.soloTimerOff
      ? ((state.soloTargetQ - state.soloIndex) / Math.max(1, state.soloTargetQ)) * 100
      : (state.soloTimeLeft / Math.max(1, state.soloTotalTime)) * 100;
    $('solo-meter').style.setProperty('--remaining', `${Math.max(0, pct)}%`);
    updateComboUI('solo', state.comboCharge, state.streak);
  }

  function renderSoloWires() {
    const track = $('solo-wires-track');
    track.innerHTML = '';
    for (let i = 0; i < state.soloTargetQ; i++) {
      const node = document.createElement('span');
      const st = state.soloWireStates[i];
      node.className = 'solo-wire-node' + (st === 'cut' ? ' cut' : st === 'miss' ? ' miss' : i === state.soloIndex ? ' current' : '');
      node.textContent = st === 'cut' ? '✓' : st === 'miss' ? '✕' : String(i + 1);
      track.appendChild(node);
    }
  }

  function updateSoloItemButtons() {
    ['freeze', 'shield', 'fifty'].forEach((k) => {
      $(`solo-count-${k}`).textContent = String(state.soloItems[k]);
      $(`solo-use-${k}`).disabled = state.soloItems[k] <= 0 || state.soloLocked || (k === 'freeze' && state.soloTimerOff);
    });
  }

  function renderSoloQuestion() {
    if (state.soloIndex >= state.soloTargetQ) { finishGame(true, '完成全部芯線'); return; }
    const q = drawQuestion(state.isBonusRound);
    state.soloCurrentQ = q;
    state.soloLocked = false;
    $('solo-q-meta-text').textContent = `${state.isBonusRound ? '🔥 菁英加碼' : '雷管芯線'} 第 ${state.soloIndex + 1} / ${state.soloTargetQ} 題 · ${q.difficulty}`;
    $('solo-quiz-card')?.classList.toggle('has-shield', state.soloShield);
    setBotSpeech('solo', state.comboCharge === 2
      ? '🔥 再答對 1 題就觸發超頻補給裝備！'
      : `🔧 第 ${state.soloIndex + 1} 條芯線，看準生物關鍵字再下鉗！`);
    $('solo-q-text').textContent = q.question;
    $('solo-feedback').className = 'feedback-box hidden';
    $('btn-solo-next').classList.add('hidden');
    const box = $('solo-options');
    box.innerHTML = '';
    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.dataset.idx = String(idx);
      btn.innerHTML = `<span class="option-label">${LABELS[idx] || idx + 1}</span><span>${escapeHtml(opt)}</span>`;
      btn.addEventListener('click', () => handleSoloAnswer(idx, btn));
      box.appendChild(btn);
    });
    updateSoloStats();
    updateSoloItemButtons();
    renderSoloWires();
  }

  function handleSoloAnswer(idx, clickedBtn) {
    if (state.soloLocked || state.paused || toolsOpen()) return;
    state.soloLocked = true;
    const q = state.soloCurrentQ;
    const btns = Array.from(document.querySelectorAll('#solo-options .option-btn'));
    btns.forEach((b) => { b.disabled = true; });
    state.totalAnswered++;

    const fb = $('solo-feedback');
    if (idx === q.answer) {
      state.totalCorrect++;
      state.streak++;
      state.maxStreak = Math.max(state.maxStreak, state.streak);
      state.comboCharge++;
      state.soloShield = false;
      $('solo-shield-tag').classList.add('hidden');
      state.soloWireStates[state.soloIndex] = 'cut';
      state.ledger.push({ teamName: '個人特訓', status: 'correct', question: q.question });
      clickedBtn.classList.add('correct');
      SoundFX.correct(state.streak);
      fb.className = 'feedback-box ok';
      fb.textContent = `✅ 芯線剪斷！${q.explanation ? '解析：' + q.explanation : ''}`;
      if (state.comboCharge >= 3) { state.comboCharge = 0; grantOverchargeReward(true); }
    } else {
      clickedBtn.classList.add('wrong');
      if (btns[q.answer]) btns[q.answer].classList.add('correct');
      state.soloWireStates[state.soloIndex] = 'miss';
      state.ledger.push({ teamName: '個人特訓', status: 'wrong', question: q.question });
      state.mistakes.push({
        qNum: state.soloIndex + 1, team: '個人特訓', question: q.question, chosen: q.options[idx],
        correct: q.options[q.answer], options: q.options, answer: q.answer, explanation: q.explanation
      });
      SoundFX.wrong();
      if (state.soloShield) {
        state.soloShield = false;
        $('solo-shield-tag').classList.add('hidden');
        fb.className = 'feedback-box err';
        fb.textContent = `🛡️ 絕緣護盾保護連擊！正解：${q.options[q.answer]}。${q.explanation}`;
      } else {
        state.streak = 0;
        state.comboCharge = 0;
        if (!state.soloTimerOff) state.soloTimeLeft = Math.max(0, state.soloTimeLeft - 10);
        fb.className = 'feedback-box err';
        fb.textContent = `❌ 答錯！正解：${q.options[q.answer]}。${q.explanation}`;
      }
    }
    persistReport('進行中', false);
    updateSoloStats();
    renderSoloWires();
    updateSoloItemButtons();
    $('btn-solo-next').textContent = state.soloIndex + 1 >= state.soloTargetQ ? '📊 查看結算戰報 →' : '下一條芯線 →';
    $('btn-solo-next').classList.remove('hidden');
  }

  // ---------- 小組接力拆彈模式 ----------
  function startTeamMode() {
    clearAllTimers();
    $('screen-team').classList.remove('secured', 'final-round', 'halfway', 'arming');
    state.started = true;
    state.ended = false;
    state.endReason = '';
    state.paused = false;
    state.isBonusRound = false;
    state.sessionId = `bd_${Date.now()}`;
    state.startedAt = new Date().toISOString();
    state.teamCount = state.config.teamCount;
    state.totalTime = state.config.totalTime;
    state.timerOff = state.totalTime === 0;
    state.timeLeft = state.timerOff ? 0 : state.totalTime;
    state.locksPerWire = state.config.locksPerWire;
    state.penaltySec = state.config.penaltySec;
    state.eventsEnabled = state.config.eventsEnabled;
    state.items = { ...state.config.items };

    state.teams = TEAM_PALETTE.slice(0, state.teamCount).map((t, i) => ({
      ...t,
      name: teamNameFor(i),
      solved: 0,
      seatTurn: 1,
      cut: false,
      totalAnswers: 0,
      correctAnswers: 0,
      wrongAnswers: 0,
      timeouts: 0
    }));

    state.currentTeamIdx = 0;
    state.masterPhase = false;
    state.shieldActive = false;
    state.frozenUntil = 0;
    state.eventCount = 0;
    state.totalAnswered = 0;
    state.totalCorrect = 0;
    state.streak = 0;
    state.maxStreak = 0;
    state.comboCharge = 0;
    state.mistakes = [];
    state.ledger = [];
    state.gameLog = [];
    state.startMs = Date.now();
    state.pausedAccumMs = 0;
    state.lockedInput = false;
    state.activeEvent = null;

    addLog(`開始小組拆彈（${state.teamCount} 組 × ${state.locksPerWire} 道鎖）｜單元：${state.unitDisplayTitle}`);
    $('team-unit-chip').textContent = state.unitDisplayTitle;
    $('fx-overlay').className = 'fx-overlay';
    $('master-wire-box').className = 'master-wire-box locked';
    $('shield-active-tag').classList.add('hidden');
    $('reactor').querySelector('strong').textContent = '終極主線';

    renderWires();
    updateTeamItemButtons();
    updateTeamTimerUI();
    updateComboUI('team', state.comboCharge, state.streak);
    showScreen('screen-team');
    saveSnapshot();
    if (!state.timerOff) state.timerInterval = setInterval(tickTeamCountdown, 1000);
    renderTeamQuestion();
  }

  function tickTeamCountdown() {
    if (state.paused || toolsOpen()) return;
    const now = Date.now();
    if (now < state.frozenUntil) {
      $('timer-status').textContent = `❄️ 冷凍液生效中（剩 ${Math.ceil((state.frozenUntil - now) / 1000)} 秒）`;
      $('timer-display').className = 'timer-display frozen';
      $('screen-team').dataset.tempo = 'ice';
      $('fx-overlay').className = 'fx-overlay freeze-border';
      return;
    }
    state.timeLeft--;
    updateTeamTimerUI();
    if (state.timeLeft <= 0) { finishGame(false, '時間歸零'); return; }
    SoundFX.tick(state.timeLeft <= 60);
  }

  function updateTeamTimerUI() {
    const el = $('timer-display');
    const status = $('timer-status');
    const fx = $('fx-overlay');
    const screen = $('screen-team');
    const bombDev = $('bomb-device');
    if (bombDev) bombDev.classList.toggle('is-frozen', Date.now() < state.frozenUntil);
    if (state.timerOff) {
      el.textContent = '∞'; el.className = 'timer-display'; status.textContent = '🧩 特教友善：不限時安心合作';
      screen.style.setProperty('--remaining', '100%'); screen.dataset.tempo = 'normal'; fx.className = 'fx-overlay';
      return;
    }
    el.textContent = formatTime(state.timeLeft);
    screen.style.setProperty('--remaining', `${Math.max(0, (state.timeLeft / Math.max(1, state.totalTime)) * 100)}%`);
    if (Date.now() < state.frozenUntil) return;
    if (state.timeLeft <= 15) { el.className = 'timer-display danger'; status.textContent = '🚨 最後 15 秒！全力搶救！'; screen.dataset.tempo = 'critical'; fx.className = 'fx-overlay danger-pulse'; }
    else if (state.timeLeft <= 60) { el.className = 'timer-display danger'; status.textContent = '🚨 最後一分鐘衝刺！'; screen.dataset.tempo = 'red'; fx.className = 'fx-overlay danger-pulse'; }
    else if (state.timeLeft <= 120) { el.className = 'timer-display warn'; status.textContent = '⚠️ 時間不到 2 分鐘！'; screen.dataset.tempo = 'amber'; fx.className = 'fx-overlay warning-border'; }
    else { el.className = 'timer-display'; status.textContent = '倒數運作中'; screen.dataset.tempo = 'normal'; fx.className = 'fx-overlay'; }
  }

  function renderWires(justTeamIdx = -1) {
    const container = $('wires-container');
    container.innerHTML = '';
    let solvedTotal = 0;
    let cutCount = 0;

    state.teams.forEach((team, idx) => {
      solvedTotal += team.solved;
      if (team.cut) cutCount++;
      const isCurrent = !state.masterPhase && idx === state.currentTeamIdx;
      const card = document.createElement('div');
      card.className = `wire-card ${isCurrent ? 'active-turn' : ''} ${team.cut ? 'cut' : ''} ${idx === justTeamIdx ? 'just-opened' : ''}`;
      card.style.setProperty('--lead', team.color);
      let locksHTML = '';
      for (let i = 0; i < state.locksPerWire; i++) {
        const unlocked = i < team.solved;
        locksHTML += `<div class="lock-node ${unlocked ? 'unlocked' : ''} ${unlocked && i === team.solved - 1 && idx === justTeamIdx ? 'spark' : ''}">${unlocked ? '✓' : i + 1}</div>`;
      }
      card.innerHTML = `
        <div class="wire-header">
          <span class="wire-name-group"><span class="wire-dot"></span><span>${escapeHtml(team.name)}</span>${isCurrent && !team.cut ? '<span class="turn-pill-mini">作答中</span>' : ''}</span>
          <span class="wire-actions-mini"><span class="wire-status-badge">${team.cut ? '專家 ✓' : `${team.solved}/${state.locksPerWire}`}</span><button type="button" class="wire-admin-btn" data-jump="${idx}" title="切換至該組">▶</button></span>
        </div>
        <div class="wire-locks${state.locksPerWire > 6 ? ' is-dense' : ''}">${locksHTML}${team.cut ? '<span class="cut-badge-float">✂️ 拆彈專家</span>' : ''}</div>
      `;
      card.querySelector('[data-jump]').addEventListener('click', () => {
        if (state.masterPhase || state.lockedInput || team.cut) return;
        state.currentTeamIdx = idx;
        renderWires();
        $('turn-indicator').textContent = `輪到 ${team.emoji} ${team.name} — 第 ${team.seatTurn} 棒！`;
        $('turn-indicator').style.borderColor = team.color;
        showToast(`👨‍🏫 已切換輪到「${team.name}」`, 1400);
      });
      container.appendChild(card);
    });

    const totalLocks = state.locksPerWire * state.teamCount;
    $('screen-team').classList.toggle('halfway', solvedTotal >= totalLocks / 2);
    $('screen-team').classList.toggle('arming', cutCount === state.teamCount && !state.masterPhase);
    $('progress-title').textContent = state.masterPhase
      ? '⚡ 終極主線已解鎖！全班合力作答'
      : `已剪斷 ${cutCount} / ${state.teamCount} 條線路（解鎖 ${solvedTotal}/${totalLocks}）`;

    const tracks = $('tracks');
    tracks.innerHTML = state.teams.map((t) => `<span style="--team:${t.color};--fill:${(100 * t.solved) / state.locksPerWire}%">${escapeHtml(t.name)} ${t.cut ? '✓' : `${t.solved}/${state.locksPerWire}`}</span>`).join('');
  }

  function updateTeamItemButtons() {
    ['freeze', 'shield', 'fifty'].forEach((k) => {
      $(`team-count-${k}`).textContent = String(state.items[k]);
      $(`use-${k}`).disabled = state.items[k] <= 0 || state.lockedInput || (k === 'freeze' && state.timerOff);
    });
  }

  function maybeTriggerEvent() {
    if (!state.eventsEnabled || state.masterPhase || state.eventCount >= 3 || state.totalAnswered < 2 || Math.random() > 0.24) return null;
    state.eventCount++;
    const events = [
      { type: 'overheat', cls: 'is-overheat', icon: '⚡', title: '線路過熱警報！', desc: '12 秒內極速拆解，成功額外 +8 秒冷卻獎勵！' },
      { type: 'swap', cls: 'is-swap', icon: '🔄', title: '王牌救援換手！', desc: '指定新棒次上場救援，答對享雙倍超頻充能！' },
      { type: 'glitch', cls: '', icon: '🧲', title: '電磁脈衝干擾！', desc: '選項出現短暫抖動，冷靜看準關鍵字！' }
    ];
    return events[Math.floor(Math.random() * events.length)];
  }

  function renderTeamQuestion() {
    clearInterval(state.miniTimerInterval);
    state.miniTimerInterval = null;
    $('mini-timer-bar').classList.add('hidden');
    const ev = maybeTriggerEvent();
    if (ev) {
      state.lockedInput = true;
      showEventBanner(ev, () => { state.lockedInput = false; buildTeamQuestionUI(ev); });
    } else buildTeamQuestionUI(null);
  }

  function buildTeamQuestionUI(ev) {
    state.activeEvent = ev;
    const q = drawQuestion(state.masterPhase);
    state.currentQ = q;
    state.lockedInput = false;
    const indicator = $('turn-indicator');
    const team = state.teams[state.currentTeamIdx];

    if (state.masterPhase) {
      $('screen-team').classList.add('final-round');
      indicator.textContent = '🚨 終極主線決戰！全班一起作答！';
      indicator.style.borderColor = '#fbbf24';
      $('team-q-meta-text').textContent = `終極壓軸題（${q.difficulty}）· 答對立即拆除主線`;
      setBotSpeech('team', '🚨 終極主線解鎖！全班一起討論，剪斷最後一道鎖！');
    } else {
      let seat = team.seatTurn;
      if (ev?.type === 'swap' && state.locksPerWire > 1) {
        const others = [];
        for (let i = 1; i <= state.locksPerWire; i++) if (i !== seat) others.push(i);
        seat = others[Math.floor(Math.random() * others.length)];
      }
      indicator.textContent = `輪到 ${team.emoji} ${team.name} — 請第 ${seat} 棒作答！`;
      indicator.style.borderColor = team.color;
      $('team-q-meta-text').textContent = `${team.name} 第 ${team.solved + 1} / ${state.locksPerWire} 道電子鎖 · ${q.difficulty}`;
      const speech = ev?.type === 'overheat'
        ? `⚡ 線路過熱！${team.name} 12 秒內拆解成功就多送 +8 秒！`
        : ev?.type === 'swap'
          ? `🔄 王牌換手！${team.name} 第 ${seat} 棒上場，答對雙倍充能！`
          : state.comboCharge === 2
            ? `🔥 全班已 2 連對！${team.name} 再對 1 題就領超頻裝備！`
            : `${team.emoji} ${team.name} 第 ${seat} 棒，看準關鍵字再剪線！`;
      setBotSpeech('team', speech);
    }
    $('team-quiz-card')?.classList.toggle('has-shield', state.shieldActive);

    $('team-q-text').textContent = q.question;
    $('team-feedback').className = 'feedback-box hidden';
    const box = $('team-options');
    box.innerHTML = '';
    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.dataset.idx = String(idx);
      btn.innerHTML = `<span class="option-label">${LABELS[idx] || idx + 1}</span><span>${escapeHtml(opt)}</span>`;
      btn.addEventListener('click', () => handleTeamAnswer(idx, btn));
      box.appendChild(btn);
    });
    if (ev?.type === 'glitch') { box.classList.add('glitch-shake'); setTimeout(() => box.classList.remove('glitch-shake'), 1050); }
    if (ev?.type === 'overheat' && !state.timerOff) startMiniTimer(12);
    renderWires();
    updateTeamItemButtons();
  }

  function startMiniTimer(sec) {
    let remain = sec;
    $('mini-timer-bar').classList.remove('hidden');
    $('mini-timer-sec').textContent = String(remain);
    state.miniTimerInterval = setInterval(() => {
      if (state.paused || toolsOpen()) return;
      remain--;
      $('mini-timer-sec').textContent = String(Math.max(0, remain));
      if (remain <= 0) {
        clearInterval(state.miniTimerInterval);
        state.miniTimerInterval = null;
        if (!state.lockedInput) applyTeamWrongPenalty('⚡ 線路過熱超時！', true);
      }
    }, 1000);
  }

  function handleTeamAnswer(idx, clickedBtn) {
    if (state.lockedInput || state.paused || toolsOpen()) return;
    state.lockedInput = true;
    clearInterval(state.miniTimerInterval);
    state.miniTimerInterval = null;
    $('mini-timer-bar').classList.add('hidden');

    const q = state.currentQ;
    const btns = Array.from(document.querySelectorAll('#team-options .option-btn'));
    btns.forEach((b) => { b.disabled = true; });
    state.totalAnswered++;

    const team = state.masterPhase ? null : state.teams[state.currentTeamIdx];
    const teamLabel = team ? team.name : '全班主線';
    if (team) team.totalAnswers++;

    const fb = $('team-feedback');
    if (idx === q.answer) {
      state.totalCorrect++;
      if (team) team.correctAnswers++;
      state.streak++;
      state.maxStreak = Math.max(state.maxStreak, state.streak);
      state.comboCharge += (state.activeEvent?.type === 'swap' ? 2 : 1);
      state.ledger.push({ teamName: teamLabel, status: 'correct', question: q.question });
      addLog(`✅ ${teamLabel} 答對：${q.question}`);
      clickedBtn.classList.add('correct');
      state.shieldActive = false;
      $('shield-active-tag').classList.add('hidden');
      $('team-quiz-card')?.classList.remove('has-shield');

      if (state.activeEvent?.type === 'overheat' && !state.timerOff) {
        state.timeLeft += 8;
        updateTeamTimerUI();
        showToast('⚡ 極速降溫成功！倒數額外 +8 秒！', 2200);
      }

      if (state.masterPhase) {
        clearAllTimers();
        SoundFX.wireCut();
        $('screen-team').classList.add('secured');
        $('reactor').querySelector('strong').textContent = '主線已切斷';
        $('turn-indicator').textContent = '任務完成　警報解除！';
        $('timer-status').textContent = '計時已停止';
        $('fx-overlay').className = 'fx-overlay';
        fb.className = 'feedback-box ok';
        fb.textContent = '🎉 終極主線已剪斷！全班成功拯救生化實驗室！';
        state.finishTransition = setTimeout(() => finishGame(true, '成功剪斷終極主線'), 1500);
        return;
      }

      team.solved++;
      team.seatTurn = (team.seatTurn % state.locksPerWire) + 1;
      const justCutWire = team.solved >= state.locksPerWire;
      if (justCutWire) team.cut = true;
      renderWires(state.currentTeamIdx);
      if (justCutWire) {
        SoundFX.wireCut();
        if (!state.timerOff) { state.timeLeft += 12; updateTeamTimerUI(); }
        fb.className = 'feedback-box ok';
        fb.textContent = `✂️ ${team.name} 線路剪斷！晉升「拆彈專家」${state.timerOff ? '' : '（全班 +12 秒緩衝）'}！`;
        addLog(`✂️ ${team.name} 剪斷全部鎖扣，晉升拆彈專家！`);
      } else {
        SoundFX.correct(state.streak);
        fb.className = 'feedback-box ok';
        fb.textContent = `🔓 解鎖成功！${q.explanation ? '解析：' + q.explanation : ''}`;
      }
      if (state.comboCharge >= 3) { state.comboCharge -= 3; grantOverchargeReward(false); }
      updateComboUI('team', state.comboCharge, state.streak);
      saveSnapshot();
      persistReport('進行中', false);
      state.nextTurnTimer = setTimeout(() => { advanceTeamTurn(); state.lockedInput = false; renderTeamQuestion(); }, justCutWire ? 1750 : 1450);
    } else {
      clickedBtn.classList.add('wrong');
      if (btns[q.answer]) btns[q.answer].classList.add('correct');
      if (team) team.wrongAnswers++;
      state.ledger.push({ teamName: teamLabel, status: 'wrong', question: q.question });
      state.mistakes.push({
        qNum: state.totalAnswered, team: teamLabel, question: q.question,
        chosen: q.options[idx], correct: q.options[q.answer],
        options: q.options, answer: q.answer, explanation: q.explanation
      });
      addLog(`❌ ${teamLabel} 答錯（正解：${q.options[q.answer]}）：${q.question}`);
      applyTeamWrongPenalty(`❌ 答錯！正解：${q.options[q.answer]}。${q.explanation}`, false);
    }
  }

  function applyTeamWrongPenalty(msg, isTimeout = false) {
    state.lockedInput = true;
    document.querySelectorAll('#team-options .option-btn').forEach((b) => { b.disabled = true; });
    SoundFX.wrong();
    const team = state.masterPhase ? null : state.teams[state.currentTeamIdx];
    if (isTimeout) {
      if (team) team.timeouts++;
      state.ledger.push({ teamName: team ? team.name : '全班主線', status: 'timeout', question: state.currentQ?.question || '' });
      addLog(`⚡ ${team ? team.name : '全班主線'} 過熱超時`);
    }

    const fb = $('team-feedback');
    if (state.shieldActive) {
      state.shieldActive = false;
      $('shield-active-tag').classList.add('hidden');
      $('team-quiz-card')?.classList.remove('has-shield');
      fb.className = 'feedback-box err';
      fb.textContent = `🛡️ 絕緣護盾抵擋懲罰（不扣時、不斷連擊）！${msg}`;
    } else {
      state.streak = 0;
      state.comboCharge = 0;
      updateComboUI('team', 0, 0);
      if (!state.timerOff && state.penaltySec > 0) {
        state.timeLeft = Math.max(0, state.timeLeft - state.penaltySec);
        updateTeamTimerUI();
        $('fx-overlay').classList.add('flash-red');
        setTimeout(() => $('fx-overlay').classList.remove('flash-red'), 350);
        fb.className = 'feedback-box err';
        fb.textContent = `💥 倒數 -${state.penaltySec} 秒！${msg}`;
      } else {
        fb.className = 'feedback-box err';
        fb.textContent = msg;
      }
    }

    saveSnapshot();
    persistReport('進行中', false);
    if (!state.timerOff && state.timeLeft <= 0) {
      state.nextTurnTimer = setTimeout(() => finishGame(false, '時間歸零'), 950);
      return;
    }
    if (team) team.seatTurn = (team.seatTurn % state.locksPerWire) + 1;
    state.nextTurnTimer = setTimeout(() => { advanceTeamTurn(); state.lockedInput = false; renderTeamQuestion(); }, 1850);
  }

  function advanceTeamTurn() {
    if (state.masterPhase) return;
    if (state.teams.every((t) => t.cut)) {
      state.masterPhase = true;
      SoundFX.alert();
      $('master-wire-box').classList.remove('locked');
      $('master-wire-box').classList.add('active-master');
      return;
    }
    let next = (state.currentTeamIdx + 1) % state.teams.length;
    while (state.teams[next].cut) next = (next + 1) % state.teams.length;
    state.currentTeamIdx = next;
  }

  // ---------- 💥 火箭隊式炸飛變星星劇場 ----------
  const BLAST_QUIPS = [
    '下次一定要先把生物課本看熟啦～～！',
    '我的斜口鉗還沒拿穩就飛上平流層啦～～！',
    '連粒線體發電廠都救不了這顆炸彈啦～～！',
    '我們下次一定會順利剪斷終極主線的～～！'
  ];
  let blastTimers = [];
  let blastCallback = null;

  function stopBlastOff() {
    blastTimers.forEach(clearTimeout);
    blastTimers = [];
    const scene = $('blastoff-scene');
    if (scene) {
      scene.classList.remove('is-playing');
      scene.classList.add('hidden');
    }
    const cb = blastCallback;
    blastCallback = null;
    if (typeof cb === 'function') cb();
  }

  function playBlastOffScene(onDone) {
    const scene = $('blastoff-scene');
    if (!scene) { if (onDone) onDone(); return; }
    blastTimers.forEach(clearTimeout);
    blastTimers = [];
    blastCallback = onDone || null;

    const orbit = $('blast-team-orbit');
    if (orbit) {
      const flyers = state.teams.length > 0
        ? state.teams.filter((t) => !t.cut).slice(0, 6)
        : [{ name: '挑戰者', color: '#38bdf8' }];
      orbit.innerHTML = flyers.map((t) => `<span style="--c:${t.color}">${escapeHtml(t.name)}</span>`).join('');
    }
    const sub = $('blast-quote-sub');
    if (sub) sub.textContent = BLAST_QUIPS[Math.floor(Math.random() * BLAST_QUIPS.length)];

    scene.classList.remove('hidden', 'is-playing');
    void scene.offsetWidth;
    scene.classList.add('is-playing');

    SoundFX.blastOffBoom();
    blastTimers.push(setTimeout(() => SoundFX.blastOffWhoosh(), 650));
    blastTimers.push(setTimeout(() => SoundFX.starTwinkle(), 3150));
    blastTimers.push(setTimeout(() => stopBlastOff(), 4350));
  }

  // ---------- 結算與錯題重拆 ----------
  function showResultScreen(won, reason = '') {
    $('fx-overlay').className = 'fx-overlay';
    $('screen-result').classList.toggle('victory', won);
    $('btn-replay-blast')?.classList.toggle('hidden', won);

    if (won) {
      SoundFX.win();
      buildConfetti();
      $('result-title').textContent = state.config.mode === 'solo' ? '個人拆彈特訓成功！' : '全員拆彈成功！';
      $('result-subtitle').textContent = state.config.mode === 'solo'
        ? `獲得頭銜：${getSoloRank(state.maxStreak)}，所有芯線順利拆除！`
        : '所有隊伍線路解除並切斷終極主線，實驗室恢復安全！';
    } else {
      $('result-title').textContent = reason === '老師結束本堂' ? '本堂任務已結束並保存戰報' : '好討厭的感覺啊～！拆彈未完成！';
      $('result-subtitle').textContent = reason === '老師結束本堂'
        ? '全組戰報已保留於本機，可匯出 CSV / TXT 或列印 A4 錯題覆盤單！'
        : '炸彈引爆大家都飛上天變星星了✨！快看 Top 3 錯題解析再戰一場！';
    }

    const report = persistReport(state.endReason, true);
    const acc = state.totalAnswered > 0 ? Math.round((state.totalCorrect / state.totalAnswered) * 100) : 0;
    $('res-time').textContent = state.config.mode === 'solo'
      ? (state.soloTimerOff ? '不限時' : formatTime(state.soloTimeLeft))
      : (state.timerOff ? '不限時' : formatTime(state.timeLeft));
    $('res-acc').textContent = `${acc}%`;
    $('res-total').textContent = `${state.totalAnswered} 題 / ×${state.maxStreak}`;

    renderTeamTableInto($('result-team-table'), report);
    renderMistakesInto($('result-mistakes-preview'), state.mistakes, 3);
    showScreen('screen-result');
  }

  function finishGame(won, reason = '') {
    clearAllTimers();
    state.started = false;
    state.ended = true;
    state.endReason = reason || (won ? '拆彈成功' : '提前結束');
    state.paused = false;
    state.lastWon = won;
    if (!won && reason === '時間歸零') {
      playBlastOffScene(() => showResultScreen(false, reason));
    } else {
      if (!won) SoundFX.boom();
      showResultScreen(won, reason);
    }
  }

  function startRetryMistakes() {
    const src = state.chosenReport?.mistakes || state.mistakes;
    if (!src || src.length === 0) return;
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
      showToast(`🛠️ 錯題重拆完成！成功修正 ${state.retryRecovered} / ${state.retryList.length} 題`, 2600);
      return;
    }
    $('retry-progress').textContent = `錯題重拆 ${state.retryIndex + 1} / ${state.retryList.length}`;
    $('retry-title').textContent = item.question;
    $('retry-feedback').className = 'feedback-box hidden';
    $('btn-retry-next').classList.add('hidden');
    const box = $('retry-options');
    box.innerHTML = '';
    (item.options || []).forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.innerHTML = `<span class="option-label">${LABELS[idx] || idx + 1}</span><span>${escapeHtml(opt)}</span>`;
      btn.addEventListener('click', () => {
        Array.from(box.children).forEach((b) => { b.disabled = true; });
        const fb = $('retry-feedback');
        if (idx === item.answer) {
          state.retryRecovered++;
          btn.classList.add('correct');
          SoundFX.correct(2);
          fb.className = 'feedback-box ok';
          fb.textContent = `✅ 修正成功！${item.explanation || ''}`;
        } else {
          btn.classList.add('wrong');
          if (box.children[item.answer]) box.children[item.answer].classList.add('correct');
          SoundFX.wrong();
          fb.className = 'feedback-box err';
          fb.textContent = `💡 正解：${item.correct}。${item.explanation || ''}`;
        }
        $('btn-retry-next').textContent = state.retryIndex + 1 === state.retryList.length ? '完成重拆 ✓' : '下一題 →';
        $('btn-retry-next').classList.remove('hidden');
      });
      box.appendChild(btn);
    });
  }

  function submitSelectedTeamScore() {
    const report = state.chosenReport || state.lastReport;
    if (!report || report.preview || report.id !== state.sessionId) return;
    const row = report.rows.find((r) => String(r.id) === String($('report-score-team').value));
    if (!row || typeof window.showScoreSubmitModal !== 'function') return;
    $('report-modal').classList.add('hidden');
    window.showScoreSubmitModal({
      theme: 'scifi',
      gameIcon: '💣',
      gameTitle: GAME_TITLE,
      gameId: GAME_ID,
      score: row.score,
      scoreDisplay: `${row.name}｜${row.status}｜${row.solved}/${row.goal}（${row.score}%）`,
      groupMode: report.mode !== 'solo',
      duration: formatTime(Math.max(0, Math.floor((Date.now() - state.startMs) / 1000))),
      accuracy: row.accuracy === null ? '尚未作答' : `${row.accuracy}%`,
      errorCount: row.wrongAnswers,
      keywords: `${row.name}；${row.status}；作答${row.totalAnswers}題；答對${row.correctAnswers}題；逾時${row.timeouts}題`,
      onBonusChallenge: () => startSoloMode({ bonus: true }),
      onRetry: () => (state.config.mode === 'solo' ? startSoloMode() : startTeamMode()),
      onViewAnswers: openReportModal
    });
  }

  async function launchByMode(mode) {
    SoundFX.unlock();
    state.config.mode = mode;
    state.activeBank = await loadSelectedBank();
    state.questionDeck = shuffle(state.activeBank);
    if (mode === 'solo') startSoloMode({ bonus: false });
    else startTeamMode();
  }

  // ---------- 事件綁定 ----------
  function bindEvents() {
    $('quick-team').addEventListener('click', () => launchByMode(state.config.mode === 'projector' ? 'projector' : 'group-tablet'));
    $('quick-solo').addEventListener('click', () => launchByMode('solo'));

    ['btn-setup-settings', 'btn-team-settings', 'btn-solo-settings'].forEach((id) => $(id).addEventListener('click', () => openTeacherSettings('teams')));
    ['btn-setup-report', 'btn-team-report', 'btn-solo-report', 'btn-result-report'].forEach((id) => $(id).addEventListener('click', openReportModal));
    ['btn-setup-fullscreen', 'btn-team-fullscreen', 'btn-solo-fullscreen'].forEach((id) => $(id).addEventListener('click', toggleFullscreen));

    // PIN 鎖事件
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

    // 四分頁設定後台事件
    document.querySelectorAll('[data-tset-tab]').forEach((btn) => btn.addEventListener('click', () => switchTsetTab(btn.dataset.tsetTab)));
    ['btn-tset-close-x', 'btn-tset-cancel'].forEach((id) => $(id).addEventListener('click', () => $('teacher-settings-modal').classList.add('hidden')));
    $('btn-tset-to-qr').addEventListener('click', () => {
      switchTsetTab('dispatch');
      $('tset-qr-code').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    $('btn-tset-apply').addEventListener('click', applySettingsAndStart);
    $('btn-tset-refresh-qr').addEventListener('click', buildDispatchQR);
    $('btn-tset-save-local').addEventListener('click', () => {
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(readDraftConfig()));
        $('tset-notice').textContent = '💾 已儲存設定到本機瀏覽器（不影響目前戰局）。';
      } catch (_) {}
    });
    $('btn-tset-copy-url').addEventListener('click', async () => {
      const val = $('tset-dispatch-url').value;
      if (!dispatchReady || !val) return;
      try {
        await navigator.clipboard.writeText(val);
        showToast('✅ 已複製學生派卷網址！');
      } catch (_) {
        $('tset-dispatch-url').select();
        showToast('已選取網址，請手動複製。');
      }
    });
    $('btn-tset-default-names').addEventListener('click', () => {
      const count = Number($('tset-team-count').value || 4);
      for (let i = 0; i < count; i++) state.draftNames[i] = `第 ${i + 1} 組`;
      renderTsetRoster();
      scheduleDispatchRefresh();
    });
    ['tset-mode', 'tset-team-count'].forEach((id) => $(id).addEventListener('change', () => {
      const isSolo = $('tset-mode').value === 'solo';
      $('tset-team-count-wrap').classList.toggle('hidden', isSolo);
      $('tset-solo-qcount-wrap').classList.toggle('hidden', !isSolo);
      renderTsetRoster();
      updateTotalQPreview();
      scheduleDispatchRefresh();
    }));
    $('tset-locks').addEventListener('change', () => {
      const isCustom = $('tset-locks').value === 'custom';
      $('tset-locks-custom').classList.toggle('hidden', !isCustom);
      if (isCustom) $('tset-locks-custom').focus();
      updateTotalQPreview();
      scheduleDispatchRefresh();
    });
    $('tset-locks-custom').addEventListener('input', () => {
      updateTotalQPreview();
      scheduleDispatchRefresh();
    });
    $('tset-time').addEventListener('change', () => {
      const isCustom = $('tset-time').value === 'custom';
      $('tset-time-custom-wrap')?.classList.toggle('hidden', !isCustom);
      if (isCustom) $('tset-time-min')?.focus();
      scheduleDispatchRefresh();
    });
    ['tset-time-min', 'tset-time-sec'].forEach((id) => $(id)?.addEventListener('input', scheduleDispatchRefresh));
    ['tset-solo-qcount', 'tset-penalty', 'tset-events', 'tset-unit-select'].forEach((id) => $(id).addEventListener('change', () => {
      updateTotalQPreview();
      scheduleDispatchRefresh();
    }));

    // 簡報首頁快速設定連動
    $('quick-team-count')?.addEventListener('change', (e) => {
      state.config.teamCount = Number(e.target.value) || 4;
      syncBriefBadges();
    });
    $('quick-locks')?.addEventListener('change', (e) => {
      state.config.locksPerWire = Math.min(25, Math.max(1, Number(e.target.value) || 4));
      syncBriefBadges();
    });
    const applyQuickCustomTime = () => {
      const m = Math.min(60, Math.max(0, Math.floor(Number($('quick-time-min')?.value) || 0)));
      const s = Math.min(59, Math.max(0, Math.floor(Number($('quick-time-sec')?.value) || 0)));
      state.config.totalTime = Math.min(3600, m * 60 + s);
      $('brief-time-label').textContent = state.config.totalTime === 0 ? '♾️ 不限時友善模式' : `⏱️ ${formatTime(state.config.totalTime)}`;
    };
    $('quick-time')?.addEventListener('change', (e) => {
      const isCustom = e.target.value === 'custom';
      $('quick-time-custom-wrap')?.classList.toggle('hidden', !isCustom);
      if (isCustom) {
        applyQuickCustomTime();
        $('quick-time-min')?.focus();
      } else {
        state.config.totalTime = Math.min(3600, Math.max(0, Number(e.target.value) || 0));
        syncBriefBadges();
      }
    });
    ['quick-time-min', 'quick-time-sec'].forEach((id) => $(id)?.addEventListener('input', applyQuickCustomTime));

    // 炸飛變星星動畫：略過與重播
    $('btn-skip-blast')?.addEventListener('click', stopBlastOff);
    $('btn-replay-blast')?.addEventListener('click', () => playBlastOffScene(null));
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
      const ok = await showConfirm('結束本堂並保留戰報？', '將保留目前所有組別（含未完成與尚未作答組別）的成績與戰報。');
      if (!ok) return;
      $('teacher-settings-modal').classList.add('hidden');
      finishGame(false, '老師結束本堂');
    });
    $('btn-tset-open-report').addEventListener('click', () => { $('teacher-settings-modal').classList.add('hidden'); openReportModal(); });
    $('btn-tset-restore-snap').addEventListener('click', restoreSnapshot);
    $('json-upload-modal').addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      let loaded = [];
      for (const f of files) {
        try { loaded = loaded.concat(normalizeQuestions(JSON.parse(await f.text()))); } catch (_) {}
      }
      if (loaded.length > 0) {
        state.uploadedQuestions = loaded;
        $('tset-notice').textContent = `✅ 已匯入本機自訂題庫（共 ${loaded.length} 題），套用設定即可使用。`;
      }
    });

    // 戰報匯出與歷史紀錄
    ['btn-close-report', 'btn-report-close-bottom'].forEach((id) => $(id).addEventListener('click', () => $('report-modal').classList.add('hidden')));
    $('btn-report-save').addEventListener('click', () => { const r = persistReport(); if (r) renderReportModal(r); });
    $('btn-report-csv').addEventListener('click', () => exportCsv(state.chosenReport || state.lastReport));
    $('btn-report-txt').addEventListener('click', () => exportTxt(state.chosenReport || state.lastReport));
    ['btn-report-a4', 'btn-result-a4'].forEach((id) => $(id).addEventListener('click', () => printWrongQuestionsA4(state.chosenReport || state.lastReport)));
    $('btn-report-retry-mistakes').addEventListener('click', startRetryMistakes);
    $('btn-retry-next').addEventListener('click', () => { state.retryIndex++; renderRetryStep(); });
    $('btn-report-submit-selected').addEventListener('click', submitSelectedTeamScore);
    $('btn-report-show-history').addEventListener('click', () => {
      const list = readJson(REPORTS_KEY, []);
      if (!Array.isArray(list) || list.length === 0) { showToast('本機尚無歷史戰報。'); return; }
      const sel = $('report-history-select');
      sel.innerHTML = list.map((r) => `<option value="${r.id}">${new Date(r.updatedAt).toLocaleString('zh-TW')}｜${escapeHtml(r.unitTitle)}｜${r.ended ? '已結束' : '進行中'}</option>`).join('');
      $('report-history-label').classList.remove('hidden');
      sel.onchange = () => {
        const hit = list.find((r) => r.id === sel.value);
        if (hit) renderReportModal(hit);
      };
    });

    // 遊戲控制
    ['btn-mute', 'btn-solo-mute'].forEach((id) => $(id).addEventListener('click', () => {
      const icon = SoundFX.toggleMute() ? '🔇' : '🔊';
      $('btn-mute').textContent = icon;
      $('btn-solo-mute').textContent = icon;
    }));
    ['btn-team-zoom', 'btn-solo-zoom'].forEach((id) => $(id).addEventListener('click', () => {
      document.body.classList.toggle('has-zoom');
      showToast(document.body.classList.contains('has-zoom') ? '🔍 已放大題目與選項字體' : '🔍 已恢復標準字體', 1200);
    }));
    ['btn-team-pause', 'btn-solo-pause'].forEach((id) => $(id).addEventListener('click', togglePause));
    $('btn-resume-game').addEventListener('click', togglePause);
    $('btn-team-quit').addEventListener('click', async () => {
      if (await showConfirm('結束目前拆彈任務？', '戰報會自動保留於本機，確定返回任務簡報嗎？')) {
        persistReport('返回簡報', true);
        clearAllTimers();
        state.started = false;
        showScreen('screen-setup');
      }
    });
    $('btn-team-finish-early').addEventListener('click', async () => {
      if (await showConfirm('結束本堂並保留全組戰報？', '將保留所有組別（含未完成與尚未作答組別）成績與戰報。')) finishGame(false, '老師結束本堂');
    });
    $('btn-solo-back').addEventListener('click', async () => {
      if (await showConfirm('返回任務簡報？', '目前作答紀錄已保存於本機，確定返回嗎？')) {
        persistReport('返回簡報', true);
        clearAllTimers();
        state.started = false;
        showScreen('screen-setup');
      }
    });
    $('btn-solo-next').addEventListener('click', () => { state.soloIndex++; renderSoloQuestion(); });

    // 小組道具
    $('use-freeze').addEventListener('click', () => {
      if (state.items.freeze <= 0 || state.lockedInput || state.timerOff) return;
      state.items.freeze--; state.frozenUntil = Date.now() + 15000; SoundFX.freeze(); updateTeamItemButtons();
      $('bomb-device')?.classList.add('is-frozen');
      setBotSpeech('team', '❄️ 液態氮注入！倒數冷凍 15 秒，大家冷靜思考！');
      addLog('❄️ 使用冷凍液：倒數暫停 15 秒'); showToast('❄️ 液態氮冷凍啟動！倒數暫停 15 秒！');
    });
    $('use-shield').addEventListener('click', () => {
      if (state.items.shield <= 0 || state.lockedInput || state.shieldActive) return;
      state.items.shield--; state.shieldActive = true; $('shield-active-tag').classList.remove('hidden'); SoundFX.correct(1); updateTeamItemButtons();
      $('team-quiz-card')?.classList.add('has-shield');
      setBotSpeech('team', '🛡️ 絕緣護盾展開！這題安心討論不怕扣時！');
      addLog('🛡️ 使用絕緣護盾'); showToast('🛡️ 絕緣護盾已啟用！本題答錯不扣時！');
    });
    $('use-fifty').addEventListener('click', () => {
      if (state.items.fifty <= 0 || state.lockedInput || !state.currentQ) return;
      const wrongBtns = Array.from(document.querySelectorAll('#team-options .option-btn')).filter((b) => Number(b.dataset.idx) !== state.currentQ.answer && !b.classList.contains('eliminated'));
      if (wrongBtns.length < 2) return;
      state.items.fifty--; shuffle(wrongBtns).slice(0, 2).forEach((b) => b.classList.add('eliminated')); SoundFX.wireCut(); updateTeamItemButtons();
      setBotSpeech('team', '✂️ 咔嚓！已幫你們剪除 2 個干擾選項，二選一衝啊！');
      addLog('✂️ 使用刪去卡：消去 2 個錯誤選項');
    });

    // 個人道具
    $('solo-use-freeze').addEventListener('click', () => {
      if (state.soloItems.freeze <= 0 || state.soloLocked || state.soloTimerOff) return;
      state.soloItems.freeze--; state.soloFrozenUntil = Date.now() + 15000; SoundFX.freeze(); updateSoloItemButtons();
      setBotSpeech('solo', '❄️ 倒數冷凍 15 秒，仔細讀題！');
    });
    $('solo-use-shield').addEventListener('click', () => {
      if (state.soloItems.shield <= 0 || state.soloLocked || state.soloShield) return;
      state.soloItems.shield--; state.soloShield = true; $('solo-shield-tag').classList.remove('hidden'); SoundFX.correct(1); updateSoloItemButtons();
      $('solo-quiz-card')?.classList.add('has-shield');
      setBotSpeech('solo', '🛡️ 護盾展開！本題不斷連擊！');
    });
    $('solo-use-fifty').addEventListener('click', () => {
      if (state.soloItems.fifty <= 0 || state.soloLocked || !state.soloCurrentQ) return;
      const wrongBtns = Array.from(document.querySelectorAll('#solo-options .option-btn')).filter((b) => Number(b.dataset.idx) !== state.soloCurrentQ.answer && !b.classList.contains('eliminated'));
      if (wrongBtns.length < 2) return;
      state.soloItems.fifty--; shuffle(wrongBtns).slice(0, 2).forEach((b) => b.classList.add('eliminated')); SoundFX.wireCut(); updateSoloItemButtons();
      setBotSpeech('solo', '✂️ 已剪除 2 個錯項，鎖定正解！');
    });

    $('btn-result-submit').addEventListener('click', () => {
      if (state.config.mode === 'solo' && typeof window.showScoreSubmitModal === 'function' && state.lastReport) {
        const r = state.lastReport.rows[0];
        window.showScoreSubmitModal({
          theme: 'scifi', gameIcon: '💣', gameTitle: GAME_TITLE, gameId: GAME_ID, score: r.score,
          scoreDisplay: `${r.score}% 正確率（${state.lastWon ? '拆彈成功' : '未完成'} · 最高連擊 ×${state.maxStreak}）`,
          duration: formatTime(Math.max(0, Math.floor((Date.now() - state.startMs) / 1000))),
          accuracy: `${r.correctAnswers}/${r.totalAnswers} (${r.score}%)`, errorCount: r.wrongAnswers,
          onBonusChallenge: () => startSoloMode({ bonus: true }),
          onRetry: () => startSoloMode({ bonus: false }),
          onViewAnswers: openReportModal
        });
      } else openReportModal();
    });
    $('btn-play-again').addEventListener('click', () => (state.config.mode === 'solo' ? startSoloMode({ bonus: false }) : startTeamMode()));
    $('btn-back-home').addEventListener('click', () => { clearAllTimers(); state.started = false; showScreen('screen-setup'); });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.documentElement.classList.contains('defuse-fill-screen')) {
        document.documentElement.classList.remove('defuse-fill-screen');
      }
      if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
      if (e.code === 'Space' && state.started && !toolsOpen()) { e.preventDefault(); togglePause(); return; }
      if (state.paused || toolsOpen()) return;
      const key = e.key.toUpperCase();
      const activeId = document.querySelector('.screen.active')?.id;
      if (key === 'Z') { $(activeId === 'screen-solo' ? 'solo-use-freeze' : 'use-freeze')?.click(); return; }
      if (key === 'X') { $(activeId === 'screen-solo' ? 'solo-use-shield' : 'use-shield')?.click(); return; }
      if (key === 'C') { $(activeId === 'screen-solo' ? 'solo-use-fifty' : 'use-fifty')?.click(); return; }
      if (/^[A-D1-4]$/.test(key)) {
        const idx = 'ABCD'.includes(key) ? 'ABCD'.indexOf(key) : Number(key) - 1;
        if (activeId === 'screen-team') document.querySelectorAll('#team-options .option-btn')[idx]?.click();
        else if (activeId === 'screen-solo') document.querySelectorAll('#solo-options .option-btn')[idx]?.click();
      }
    });
  }

  function applyStudentLocks() {
    if (!isTeacherPreview) {
      $('setup-back-lobby').classList.add('hidden');
      if (urlMode === 'solo') $('quick-team').classList.add('hidden');
      else if (urlMode === 'projector' || urlMode === 'group-tablet') $('quick-solo').classList.add('hidden');
    }
  }

  window.addEventListener('DOMContentLoaded', async () => {
    bindEvents();
    const manifestPromise = loadManifest();

    if (isTeacherPreview) {
      if (window.BioGameSuite && typeof window.BioGameSuite.showLogin === 'function') {
        window.BioGameSuite.showLogin({
          theme: 'scifi', gameIcon: '💣', gameTitle: GAME_TITLE, hideUnit: false,
          onStart: () => { document.body.classList.add('has-preview-banner'); syncBriefBadges(); }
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
        theme: 'scifi', gameIcon: '💣', gameTitle: GAME_TITLE, hideUnit: false,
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

/* =====================================================================
   生物元素手套：五指覺醒 — game.js (V2.0)
   - 免裝伺服器、100% GitHub Pages 靜態即開即玩
   - 支援 2~6 組戰隊爭霸 (projector / group-tablet) 與 個人覺醒特訓 (solo)
   - 五指寶石自由配點 + 五大生物元素主動技 + 蝕界巨眼 Boss 合擊討伐戰
   - 五石全亮解鎖「上台彈指首領題 + 掌心精準蓄力條 QTE + Canvas 握拳爆裂演出」
   - 完整對齊大廳一：?preview=teacher / 裸網址派卷守門員 / ScoreSubmitModal /
     8088 PIN 鎖 / Space 教師暫停 / 四分頁 QR 派卷後台 / 全組錯題戰報
   ===================================================================== */
(function () {
  'use strict';

  const GAME_ID = 'bio-gauntlet';
  const GAME_TITLE = '生物元素手套：五指覺醒';
  const MANIFEST_URL = '../questions/manifest.json';
  const LABELS = ['A', 'B', 'C', 'D'];
  const $ = (id) => document.getElementById(id);

  const R = window.GauntletRenderer;
  const SQUADS = R.SQUADS;
  const GEMS = R.GEMS;

  // 內建 25 題七年級生物精選備援題庫（僅用於教師預覽無指定單元時秒開）
  const DEFAULT_QUESTIONS = [
    { question: '使用複式顯微鏡觀察細胞時，若視野過暗，應調整哪一組構造？', options: ['光圈與反光鏡', '粗調節輪', '細調節輪', '旋轉盤'], answer: 0, difficulty: '易', explanation: '光圈大小與反光鏡（平面／凹面）負責控制進入顯微鏡的光量。' },
    { question: '植物細胞比動物細胞通常多出哪兩種構造？', options: ['細胞壁與葉綠體', '細胞核與粒線體', '細胞膜與細胞質', '液泡與細胞核'], answer: 0, difficulty: '易', explanation: '植物細胞具有保護與支持的細胞壁，以及行光合作用的葉綠體。' },
    { question: '細胞中負責行呼吸作用、產生能量的「發電廠」是哪個胞器？', options: ['粒線體', '葉綠體', '液泡', '細胞核'], answer: 0, difficulty: '易', explanation: '粒線體分解養分釋放能量，供應細胞各項生命活動。' },
    { question: '物質由高濃度區域自然擴散至低濃度區域的現象稱為什麼？', options: ['擴散作用', '滲透作用', '主動運輸', '光合作用'], answer: 0, difficulty: '易', explanation: '擴散作用不需消耗能量，直到濃度均勻分布為止。' },
    { question: '將紅血球放入清水中，紅血球會發生什麼變化？', options: ['膨脹甚至破裂', '萎縮皺掉', '維持原狀', '分裂成兩個'], answer: 0, difficulty: '易', explanation: '清水濃度低於細胞內，水分透過滲透作用大量進入紅血球使其脹破。' },
    { question: '動物體組成層次由小到大的正確排列順序為何？', options: ['細胞→組織→器官→器官系統→個體', '細胞→器官→組織→器官系統→個體', '組織→細胞→器官→個體', '細胞→器官系統→器官→組織'], answer: 0, difficulty: '易', explanation: '動物比植物多出「器官系統」這個層次。' },
    { question: '植物體的組成層次中，缺少下列哪一個層次？', options: ['器官系統', '組織', '器官', '細胞'], answer: 0, difficulty: '易', explanation: '植物由根、莖、葉、花、果實、種子等器官直接組成個體。' },
    { question: '人體消化道中，負責吸收絕大部分養分的主要器官是？', options: ['小腸', '食道', '胃', '大腸'], answer: 0, difficulty: '易', explanation: '小腸內壁有大量絨毛可大幅增加表面積，是養分吸收主要場所。' },
    { question: '唾液中的酵素主要能初步分解哪一種養分？', options: ['澱粉', '蛋白質', '脂質', '纖維素'], answer: 0, difficulty: '易', explanation: '唾液澱粉酶可將澱粉初步分解為麥芽糖。' },
    { question: '膽汁由哪一個器官製造，儲存在膽囊中協助乳化脂質？', options: ['肝臟', '胃', '胰臟', '小腸'], answer: 0, difficulty: '易', explanation: '肝臟製造膽汁、膽囊儲存膽汁；膽汁不含酵素但可乳化脂質。' },
    { question: '植物行光合作用時，主要在哪個構造進行並釋放何種氣體？', options: ['葉綠體；氧氣', '粒線體；二氧化碳', '葉綠體；二氧化碳', '細胞質；氧氣'], answer: 0, difficulty: '易', explanation: '葉綠體吸收光能分解水分子並釋放氧氣，製造葡萄糖。' },
    { question: '植物莖中負責將水分由根部向上運輸至葉片的構造是？', options: ['木質部', '韌皮部', '形成層', '表皮細胞'], answer: 0, difficulty: '易', explanation: '木質部負責由下往上運輸水分與礦物質。' },
    { question: '葉片上調節氣孔開閉、控制水分蒸散的細胞是？', options: ['保衛細胞', '表皮細胞', '葉肉細胞', '角質層'], answer: 0, difficulty: '易', explanation: '成對的保衛細胞圍成氣孔，且內含葉綠體。' },
    { question: '人體血液中，負責運送氧氣且成熟後無細胞核的是？', options: ['紅血球', '白血球', '血小板', '淋巴球'], answer: 0, difficulty: '易', explanation: '成熟哺乳類紅血球為雙凹圓盤狀、無細胞核，內含血紅素。' },
    { question: '心臟四個腔室中，將充氧血送向全身（體循環起點）的是？', options: ['左心室', '左心房', '右心房', '右心室'], answer: 0, difficulty: '中', explanation: '左心室管壁肌肉最厚，將充氧血經主動脈送往全身。' },
    { question: '管壁僅由單層細胞構成、負責物質交換的血管是？', options: ['微血管', '動脈', '靜脈', '淋巴管'], answer: 0, difficulty: '易', explanation: '微血管管壁最薄、血流最慢，利於氣體與養分交換。' },
    { question: '人體非專一性防禦中，能吞噬入侵病原體的白血球防線屬於？', options: ['第二道防線（吞噬作用與發炎反應）', '第一道防線（皮膜屏障）', '抗體專一結合', '疫苗記憶反應'], answer: 0, difficulty: '中', explanation: '皮膜屏障是第一道，吞噬與發炎反應為第二道非專一性防禦。' },
    { question: '手碰到滾燙熱水立刻縮回，此反射動作的控制中樞位於？', options: ['脊髓', '大腦', '小腦', '腦幹'], answer: 0, difficulty: '易', explanation: '四肢軀幹縮回反射由脊髓直接控制，反應速度更快。' },
    { question: '維持身體平衡與協調肌肉運動的主要腦部構造是？', options: ['小腦', '大腦', '腦幹', '脊髓'], answer: 0, difficulty: '易', explanation: '小腦負責平衡與精細動作的協調。' },
    { question: '有「生命中樞」之稱，控制呼吸與心跳節律的構造是？', options: ['腦幹', '大腦', '小腦', '脊髓'], answer: 0, difficulty: '易', explanation: '腦幹負責維持呼吸、心跳、血壓與吞嚥等基本生命活動。' },
    { question: '進食後血糖升高，胰島會分泌何種激素促使血糖降低？', options: ['胰島素', '升糖素', '腎上腺素', '甲狀腺素'], answer: 0, difficulty: '易', explanation: '胰島素促進細胞吸收葡萄糖並轉存為肝糖，以降低血糖。' },
    { question: '遇到緊急危險時，使心跳加快、血壓升高的激素是？', options: ['腎上腺素', '生長激素', '胰島素', '副甲狀腺素'], answer: 0, difficulty: '易', explanation: '腎上腺素能讓身體進入緊急應變狀態。' },
    { question: '植物莖向光源彎曲的「向光性」主要與哪種激素分布不均有關？', options: ['生長素', '乙烯', '葉綠素', '胰島素'], answer: 0, difficulty: '中', explanation: '生長素向背光側集中，促使背光側細胞伸長較快。' },
    { question: '人體泌尿系統中，負責過濾血液形成尿液的器官是？', options: ['腎臟', '膀胱', '輸尿管', '尿道'], answer: 0, difficulty: '易', explanation: '腎臟過濾血液中的尿素與多餘水分，經輸尿管送至膀胱儲存。' },
    { question: '人體吸氣時，橫膈與肋骨的正確變化為何？', options: ['橫膈下降、肋骨上升', '橫膈上升、肋骨下降', '橫膈下降、肋骨下降', '橫膈上升、肋骨上升'], answer: 0, difficulty: '中', explanation: '吸氣時胸腔體積擴大、壓力下降，外界空氣流入肺部。' }
  ];

  const RANDOM_EVENTS = [
    {
      icon: '🌿', title: '光合作用爆發！',
      desc: '聖殿充滿高濃度能量光子！目前落後戰隊的所有已選擇寶石獲得 +1 能量灌注！',
      apply: (st) => {
        const minScore = Math.min(...st.teams.map((t) => t.score));
        st.teams.filter((t) => t.score === minScore).forEach((t) => {
          grantEnergy(t, t.targetGem, 1);
          t.score += 30;
        });
      }
    },
    {
      icon: '🛡️', title: '白血球免疫風暴！',
      desc: '全員構築防護屏障！所有戰隊獲得 +1 層免疫護盾（上限 3 層）！',
      apply: (st) => st.teams.forEach((t) => { t.shields = Math.min(3, t.shields + 1); })
    },
    {
      icon: '⚡', title: '神經突觸超頻！',
      desc: '靈感瞬間貫通！目前行動戰隊本題答對將額外獲得 +60 戰力！',
      apply: (st) => { st.doubleScoreBuff = true; }
    },
    {
      icon: '🧬', title: '基因突變・隨機充能！',
      desc: '所有戰隊隨機一顆未滿階寶石獲得 +1 能量進化！',
      apply: (st) => st.teams.forEach((t) => {
        const unmaxed = GEMS.filter((g) => getGemLv(t.gems[g.id], resolveEffectiveStep(st.config)) < 3);
        if (unmaxed.length) {
          const pick = unmaxed[Math.floor(Math.random() * unmaxed.length)];
          grantEnergy(t, pick.id, 1);
        }
      })
    }
  ];

  // ---------- 網址參數與狀態 ----------
  const params = new URLSearchParams(location.search);
  const urlUnit = params.get('unit') || params.get('file') || '';
  const urlMode = params.get('mode') || '';
  const urlQCount = parseInt(params.get('qcount') || '', 10);
  const urlTimerOff = params.get('timer') === 'off';
  const isTeacherPreview = window.BioGameSuite && typeof window.BioGameSuite.isTeacherPreview === 'function'
    ? window.BioGameSuite.isTeacherPreview()
    : (params.get('preview') === 'teacher' && params.get('student') !== '1');
  const hasDispatchUnit = Boolean(urlUnit);

  const SETTINGS_KEY = 'bio_gauntlet_settings_v2';
  const SNAPSHOT_KEY = 'bio_gauntlet_snapshot_v2';
  const REPORTS_KEY = isTeacherPreview ? 'bio_gauntlet_preview_reports_v2' : 'bio_gauntlet_class_reports_v2';

  const readJson = (key, fb) => {
    try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fb; } catch (_) { return fb; }
  };
  const clampNum = (v, fb, min, max) => Number.isFinite(Number(v)) ? Math.min(max, Math.max(min, Math.round(Number(v)))) : fb;
  const escapeHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const shuffle = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  function normalizeConfig(raw = {}) {
    const mode = ['group-tablet', 'projector', 'solo'].includes(raw.mode || raw.m) ? (raw.mode || raw.m) : 'projector';
    const namesRaw = raw.names || raw.n || {};
    const names = {};
    if (namesRaw && typeof namesRaw === 'object') {
      Object.entries(namesRaw).forEach(([k, v]) => {
        if (/^[0-5]$/.test(k) && typeof v === 'string' && v.trim()) names[k] = v.trim().slice(0, 18);
      });
    }
    return {
      mode,
      teamCount: clampNum(raw.teamCount ?? raw.c, 4, 2, 6),
      totalRounds: clampNum(raw.totalRounds ?? raw.r, 4, 2, 999),
      energyStep: clampNum(raw.energyStep ?? raw.s, 0, 0, 3),
      qTimeSec: clampNum(raw.qTimeSec ?? raw.qt, 0, 0, 120),
      lockTimer: raw.lockTimer !== undefined ? Boolean(raw.lockTimer) : (raw.l !== undefined ? Boolean(raw.l) : true),
      enableRaid: raw.enableRaid !== undefined ? Boolean(raw.enableRaid) : (raw.rd !== undefined ? Boolean(raw.rd) : true),
      randomEvents: raw.randomEvents !== undefined ? Boolean(raw.randomEvents) : (raw.e !== undefined ? Boolean(raw.e) : true),
      soloQCount: clampNum(raw.soloQCount ?? raw.q, 10, 1, 200),
      soloAllBank: Boolean(raw.soloAllBank ?? raw.ab),
      soloArmorId: clampNum(raw.soloArmorId ?? raw.a, 3, 1, 6),
      dutyText: typeof (raw.dutyText ?? raw.dt) === 'string' ? String(raw.dutyText ?? raw.dt).trim().slice(0, 60) : '歸還平板插好充電線、檢查桌面與關燈',
      names
    };
  }

  function decodeHashConfig() {
    try {
      const encoded = new URLSearchParams(location.hash.slice(1)).get('gauntlet');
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
      m: cfg.mode, c: cfg.teamCount, r: cfg.totalRounds, s: cfg.energyStep,
      qt: cfg.qTimeSec, l: cfg.lockTimer ? 1 : 0, rd: cfg.enableRaid ? 1 : 0,
      e: cfg.randomEvents ? 1 : 0, q: cfg.soloQCount, ab: cfg.soloAllBank ? 1 : 0, a: cfg.soloArmorId,
      dt: cfg.dutyText, n: cfg.names
    };
    const bytes = new TextEncoder().encode(JSON.stringify(compact));
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  const initialConfig = normalizeConfig(decodeHashConfig() || (isTeacherPreview ? readJson(SETTINGS_KEY, {}) : {}));
  if (urlMode && ['group-tablet', 'projector', 'solo'].includes(urlMode)) initialConfig.mode = urlMode;
  if (!isNaN(urlQCount) && urlQCount >= 1 && urlQCount <= 100) initialConfig.soloQCount = urlQCount;
  if (urlTimerOff) { initialConfig.lockTimer = false; initialConfig.qTimeSec = 0; }

  function resolveEffectiveStep(cfg) {
    const manual = Number(cfg.energyStep);
    if (manual >= 1 && manual <= 3) return manual;
    if (cfg.mode === 'solo') {
      const total = cfg.soloAllBank ? (state.bankQuestions?.length || 25) : cfg.soloQCount;
      if (total >= 25) return 3;
      if (total >= 15) return 2;
      return 1;
    }
    if (cfg.totalRounds >= 999) return 2;
    if (cfg.totalRounds >= 10) return 3;
    return cfg.totalRounds >= 6 ? 2 : 1;
  }

  // ---------- Web Audio 合成音效 ----------
  const SFX = {
    ctx: null,
    enabled: true,
    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    },
    tone(freq, type = 'sine', dur = 0.18, gain = 0.12, endFreq = null) {
      if (!this.enabled) return;
      this.unlock();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      g.gain.setValueAtTime(gain, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    },
    correct() {
      this.tone(523.25, 'triangle', 0.14, 0.15);
      setTimeout(() => this.tone(659.25, 'triangle', 0.16, 0.15), 90);
      setTimeout(() => this.tone(783.99, 'triangle', 0.24, 0.16), 180);
    },
    wrong() {
      this.tone(240, 'sawtooth', 0.22, 0.1, 140);
    },
    shield() {
      this.tone(880, 'sine', 0.22, 0.12, 1320);
    },
    powerUp() {
      [440, 554, 659, 880].forEach((f, i) => setTimeout(() => this.tone(f, 'triangle', 0.18, 0.12), i * 80));
    },
    snap() {
      this.tone(180, 'sawtooth', 0.12, 0.18, 45);
      setTimeout(() => this.tone(1046.5, 'triangle', 0.45, 0.18, 523), 70);
    },
    fanfare() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => setTimeout(() => this.tone(f, 'triangle', 0.28, 0.14), i * 110));
    },
    bossHit(isCrit) {
      this.tone(isCrit ? 120 : 165, 'sawtooth', 0.22, isCrit ? 0.2 : 0.14, 48);
      if (isCrit) setTimeout(() => this.tone(880, 'triangle', 0.18, 0.12, 440), 40);
    },
    buzzer() {
      this.tone(660, 'square', 0.08, 0.08);
      setTimeout(() => this.tone(990, 'square', 0.12, 0.09), 80);
    }
  };

  // ---------- 遊戲核心狀態 ----------
  const state = {
    config: initialConfig,
    draftNames: { ...initialConfig.names },
    phase: 'idle', // idle | playing | explain | finale
    paused: false,
    sessionId: '',
    startMs: 0,
    bankQuestions: [...DEFAULT_QUESTIONS],
    bankName: '精選七年級生物題庫（25 題）',
    selectedUnitFile: urlUnit || 'FAST_DEFAULT',
    uploadedQuestions: [],
    manifestData: null,
    questionPool: [],
    currentQ: null,
    currentRound: 1,
    currentTeamIdx: 0,
    soloAnswered: 0,
    soloTotal: 10,
    effectiveStep: resolveEffectiveStep(initialConfig),
    teams: [],
    raid: null, // { active, hp, maxHp, bonus, defeated }
    doubleEnergyBuff: false,
    doubleScoreBuff: false,
    shieldActive: false,
    buzzerMode: false,
    buzzerTriedIds: [],
    isLocked: false,
    lockTimerId: null,
    qTimerId: null,
    qRemaining: 0,
    mistakes: [],
    lastReport: null,
    chosenReport: null,
    retryList: [],
    retryIndex: 0,
    retryRecovered: 0,
    snapTeamIdx: null,
    snapQ: null,
    activeAdjustTeam: null
  };

  let toastTimer = null;
  let dispatchTimer = null;
  let dispatchReady = false;
  let vaultController = null;
  let chargeCancelFn = null;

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
        resolve(ok);
      };
      $('confirm-ok').onclick = () => done(true);
      $('confirm-cancel').onclick = () => done(false);
    });
  }

  function toolsOpen() {
    return ['teacher-settings-modal', 'report-modal', 'retry-modal', 'confirm-modal', 'teacher-pin-modal', 'vault-modal', 'snap-modal', 'event-modal']
      .some((id) => !$(id).classList.contains('hidden'));
  }

  function getGemLv(energy, step) {
    return Math.min(3, Math.floor((energy || 0) / Math.max(1, step)));
  }

  function calcTotalPower(team, step) {
    let gemPts = 0;
    let litCount = 0;
    GEMS.forEach((g) => {
      const e = team.gems[g.id] || 0;
      const lv = getGemLv(e, step);
      if (lv >= 1) litCount++;
      gemPts += lv === 1 ? 100 : lv === 2 ? 160 : lv === 3 ? 240 : 0;
      if (e > step * 3) gemPts += (e - step * 3) * 15;
    });
    return { total: team.score + gemPts, litCount, gemPts };
  }

  function currentStep() {
    return Math.max(1, state.effectiveStep || resolveEffectiveStep(state.config));
  }

  function grantEnergy(team, gemId, amount) {
    const step = currentStep();
    const prevLv = getGemLv(team.gems[gemId], step);
    team.gems[gemId] = (team.gems[gemId] || 0) + amount;
    const newLv = getGemLv(team.gems[gemId], step);
    if (gemId === 'g2' && newLv > prevLv) {
      team.shields = Math.min(3, team.shields + 1);
    }
    return { prevLv, newLv, leveledUp: newLv > prevLv };
  }

  function clearTimers() {
    if (state.lockTimerId) { clearInterval(state.lockTimerId); state.lockTimerId = null; }
    if (state.qTimerId) { clearInterval(state.qTimerId); state.qTimerId = null; }
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${Math.floor(s / 60)}分${String(s % 60).padStart(2, '0')}秒`;
  }

  // ---------- 題庫載入與洗牌 ----------
  function parseQuestions(raw) {
    const list = Array.isArray(raw) ? raw : (raw?.questions || []);
    return list.filter((q) => q && (q.question || q.q) && Array.isArray(q.options) && q.options.length >= 2)
      .map((q) => {
        let ans = typeof q.answer === 'number' ? q.answer : Number(q.answer);
        if (!Number.isFinite(ans) || ans < 0 || ans >= q.options.length) ans = 0;
        return {
          question: String(q.question || q.q).trim(),
          options: q.options.map((o) => String(o).trim()),
          answer: ans,
          difficulty: String(q.difficulty || '基礎'),
          explanation: String(q.explanation || '熟讀課本核心觀念，就能穩定點亮元素寶石！')
        };
      });
  }

  function prepareShuffledQuestion(rawQ) {
    const indexed = rawQ.options.map((text, idx) => ({ text, isAns: idx === rawQ.answer }));
    const shuffled = shuffle(indexed);
    return {
      question: rawQ.question,
      options: shuffled.map((o) => o.text),
      answer: shuffled.findIndex((o) => o.isAns),
      difficulty: rawQ.difficulty || '基礎',
      explanation: rawQ.explanation || ''
    };
  }

  async function loadManifest() {
    try {
      const res = await fetch(`${MANIFEST_URL}?t=${Date.now()}`);
      if (!res.ok) throw new Error('manifest fetch failed');
      state.manifestData = await res.json();
      populateUnitSelect();
      if (urlUnit) await loadUnitBank(urlUnit);
      else updateUnitBadges();
    } catch (_) {
      updateUnitBadges();
    }
  }

  function populateUnitSelect() {
    const sel = $('tset-unit-select');
    if (!sel || !state.manifestData) return;
    sel.innerHTML = '<option value="FAST_DEFAULT">🎯 內建七年級生物精選題庫（25 題）</option>';
    const pubs = state.manifestData.publishers || [];
    pubs.forEach((pub) => {
      if (pub.status === 'placeholder') return;
      (pub.semesters || []).forEach((sem) => {
        if (!sem.units || !sem.units.length) return;
        const og = document.createElement('optgroup');
        og.label = `${pub.name} - ${sem.name}`;
        sem.units.forEach((u) => {
          const opt = document.createElement('option');
          opt.value = u.file;
          opt.textContent = u.title;
          og.appendChild(opt);
        });
        sel.appendChild(og);
      });
    });
    if (urlUnit && Array.from(sel.options).some((o) => o.value === urlUnit)) {
      sel.value = urlUnit;
    }
  }

  async function loadUnitBank(unitFile) {
    if (!unitFile || unitFile === 'FAST_DEFAULT') {
      state.bankQuestions = [...DEFAULT_QUESTIONS];
      state.bankName = '精選七年級生物題庫（25 題）';
      state.selectedUnitFile = 'FAST_DEFAULT';
      updateUnitBadges();
      return;
    }
    if (unitFile === 'UPLOADED' && state.uploadedQuestions.length) {
      state.bankQuestions = [...state.uploadedQuestions];
      state.bankName = `自訂匯入題庫（${state.uploadedQuestions.length} 題）`;
      state.selectedUnitFile = 'UPLOADED';
      updateUnitBadges();
      return;
    }
    try {
      const res = await fetch(`../questions/${unitFile}?t=${Date.now()}`);
      if (!res.ok) throw new Error('unit fetch failed');
      const json = await res.json();
      const parsed = parseQuestions(json);
      if (!parsed.length) throw new Error('empty bank');
      state.bankQuestions = parsed;
      state.bankName = json.unitTitle || unitFile.split('/').pop().replace(/\.json$/i, '');
      state.selectedUnitFile = unitFile;
    } catch (_) {
      showToast('⚠️ 指定單元載入失敗，已暫時使用內建精選題庫');
      state.bankQuestions = [...DEFAULT_QUESTIONS];
      state.bankName = '精選七年級生物題庫（25 題）';
      state.selectedUnitFile = 'FAST_DEFAULT';
    }
    updateUnitBadges();
  }

  function updateUnitBadges() {
    $('setup-unit-badge').textContent = `📚 ${state.bankName}`;
    $('hud-unit-label').textContent = state.bankName;
  }

  function drawQuestion() {
    if (!state.questionPool.length) {
      state.questionPool = shuffle(state.bankQuestions);
    }
    return prepareShuffledQuestion(state.questionPool.pop());
  }

  // ---------- 初始化團隊與開局 ----------
  function createTeams(mode) {
    const isSolo = mode === 'solo';
    const count = isSolo ? 1 : state.config.teamCount;
    return Array.from({ length: count }, (_, i) => {
      const armorId = isSolo ? state.config.soloArmorId : (i + 1);
      const sq = R.getSquad(armorId);
      const customName = state.config.names[i];
      return {
        id: i + 1,
        armorId,
        name: customName || (isSolo ? `覺醒者・${sq.shortName}` : sq.name),
        score: 0,
        gems: { g1: 0, g2: 0, g3: 0, g4: 0, g5: 0 },
        targetGem: 'g1',
        shields: 0,
        streak: 0,
        maxStreak: 0,
        correct: 0,
        wrong: 0,
        damage: 0,
        snapped: false,
        snappedBonus: 0,
        awakenedShown: false,
        skillCd: { g1: 0, g2: 0, g3: 0, g4: 0 }
      };
    });
  }

  function launchGame(mode) {
    SFX.unlock();
    clearTimers();
    state.config.mode = mode;
    state.sessionId = `BG_${Date.now().toString(36)}`;
    state.startMs = Date.now();
    state.phase = 'playing';
    state.paused = false;
    state.buzzerMode = false;
    state.buzzerTriedIds = [];
    state.currentRound = 1;
    state.currentTeamIdx = 0;
    state.soloAnswered = 0;
    state.soloTotal = state.config.soloAllBank ? Math.max(1, state.bankQuestions.length) : state.config.soloQCount;
    state.effectiveStep = resolveEffectiveStep(state.config);
    state.mistakes = [];
    state.questionPool = shuffle(state.bankQuestions);
    state.teams = createTeams(mode);
    state.raid = mode === 'solo'
      ? { active: true, hp: state.soloTotal * 95, maxHp: state.soloTotal * 95, bonus: 150, defeated: false }
      : null;

    $('gauntlet-setup-screen').classList.add('hidden');
    $('arena-screen').classList.remove('hidden');
    $('finale-modal').classList.add('hidden');
    $('report-modal').classList.add('hidden');
    $('btn-summon-boss').classList.toggle('hidden', mode === 'solo' || !state.config.enableRaid);
    $('btn-buzzer-mode').classList.toggle('hidden', mode === 'solo');
    $('btn-buzzer-mode').classList.remove('active');
    $('buzzer-banner').classList.add('hidden');
    $('hud-mode-badge').textContent = mode === 'solo' ? '個人覺醒特訓' : (mode === 'group-tablet' ? '戰隊輪流爭霸' : '投影戰隊爭霸');

    updateBattleStageLayout();
    renderTeamsGrid();
    renderBossPanel();
    loadNextTurn();
  }

  function updateBattleStageLayout() {
    const stage = $('battle-stage');
    const isSolo = state.config.mode === 'solo';
    const raidOn = Boolean(state.raid?.active);
    stage.classList.toggle('solo-mode', isSolo);
    stage.classList.toggle('raid-active', !isSolo && raidOn);
    $('boss-panel').classList.toggle('hidden', !raidOn);
  }

  function renderTeamsGrid() {
    const grid = $('teams-grid');
    const step = currentStep();
    grid.dataset.count = String(state.teams.length);
    const activeTeam = state.teams[state.currentTeamIdx];
    const powers = state.teams.map((t) => calcTotalPower(t, step));
    const maxPower = Math.max(...powers.map((p) => p.total));

    grid.innerHTML = '';
    state.teams.forEach((team, idx) => {
      const p = powers[idx];
      const isLeader = state.teams.length > 1 && p.total > 0 && p.total === maxPower;
      const allLit = p.litCount === 5;
      const card = document.createElement('article');
      card.id = `team-card-${team.id}`;
      card.className = `team-card ${team.id === activeTeam?.id ? 'is-active' : ''} ${state.buzzerMode && team.id === activeTeam?.id ? 'buzzer-target' : ''} ${isLeader ? 'is-leader' : ''} ${allLit && !team.snapped ? 'is-ready-snap' : ''}`;
      card.style.cssText = R.paintVars(team.armorId);
      if (state.buzzerMode) card.style.cursor = 'pointer';

      const levels = GEMS.map((g) => getGemLv(team.gems[g.id], step));
      const rack = GEMS.map((g, gi) => {
        const e = team.gems[g.id];
        const lv = levels[gi];
        const pct = lv >= 3 ? 100 : Math.round(((e % step) / step) * 100);
        return `<div class="tc-gem-chip ${lv >= 1 ? 'lit' : ''}" style="--gc:${g.uiColor};--pct:${pct}%">${g.short}<b>L${lv}</b><i></i></div>`;
      }).join('');

      card.innerHTML = `
        <div class="tc-top">
          <div class="tc-name-wrap">
            <span class="tc-num">${team.id}</span>
            <span class="tc-name">${escapeHtml(team.name)}</span>
          </div>
          <button type="button" class="tc-score-btn" data-adjust="${idx}" title="教師微調分數">${p.total}</button>
        </div>
        <div class="tc-body">
          <div class="tc-emblem-pod">${R.buildGauntletHTML(team.armorId, levels)}</div>
          <div class="tc-stats">
            <div class="tc-meta-line">
              <span class="tc-pill lit">💎 ${p.litCount}/5</span>
              <span class="tc-pill shield">🛡️ ${team.shields}</span>
              <span class="tc-pill streak">🔥 ${team.streak}</span>
            </div>
            <div class="tc-gems-rack">${rack}</div>
            ${allLit && !team.snapped ? `<button type="button" class="tc-snap-btn" data-snap="${idx}">⚡ 發動彈指必殺！</button>` : ''}
            ${team.snapped ? `<div class="tc-pill streak" style="text-align:center;">👑 已彈指 +${team.snappedBonus}</div>` : ''}
          </div>
        </div>
      `;

      const adjBtn = card.querySelector('[data-adjust]');
      adjBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openAdjustPop(card, idx);
      });
      const snapBtn = card.querySelector('[data-snap]');
      if (snapBtn) {
        snapBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openSnapModal(idx);
        });
      }
      card.addEventListener('click', () => {
        if (!state.buzzerMode || state.phase !== 'playing') return;
        if (state.buzzerTriedIds.includes(team.id)) return;
        state.currentTeamIdx = idx;
        SFX.tone(720, 'triangle', 0.08, 0.08);
        renderBuzzerBar();
        renderTeamsGrid();
        renderTurnControls();
      });
      grid.appendChild(card);
    });
  }

  function openAdjustPop(card, idx) {
    document.querySelectorAll('.adjust-pop').forEach((el) => el.remove());
    const pop = document.createElement('div');
    pop.className = 'adjust-pop';
    [-50, +50, '+盾'].forEach((val) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = val === '+盾' ? '🛡️+1' : (val > 0 ? `+${val}` : `${val}`);
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const t = state.teams[idx];
        if (val === '+盾') t.shields = Math.min(3, t.shields + 1);
        else t.score = Math.max(0, t.score + val);
        pop.remove();
        renderTeamsGrid();
        saveSnapshot();
      });
      pop.appendChild(b);
    });
    card.appendChild(pop);
  }

  function renderBossPanel() {
    if (!state.raid?.active) return;
    $('boss-tag').textContent = state.config.mode === 'solo' ? '👁️ 覺醒試煉首領' : '👁️ 全班合擊討伐戰';
    $('boss-bonus').textContent = `擊破 +${state.raid.bonus}`;
    const pct = Math.max(0, (state.raid.hp / state.raid.maxHp) * 100);
    $('boss-hp-fill').style.width = `${pct}%`;
    $('boss-hp-text').textContent = `${Math.max(0, state.raid.hp)} / ${state.raid.maxHp}`;
    const ranked = [...state.teams].sort((a, b) => b.damage - a.damage);
    $('boss-dmg-list').innerHTML = ranked.map((t) => (
      `<span class="boss-dmg-pill" style="color:${R.getSquad(t.armorId).tint}">${t.id}組 ${t.damage}</span>`
    )).join('');
  }

  function summonRaidBoss(manual = false) {
    if (state.raid?.active) return;
    const maxHp = Math.max(400, state.teams.length * 220);
    state.raid = { active: true, hp: maxHp, maxHp, bonus: 100, defeated: false };
    updateBattleStageLayout();
    renderBossPanel();
    R.flashScreen('gold');
    SFX.snap();
    showToast(manual ? '👁️ 教師召喚【蝕界巨眼】！全班答對即刻合擊！' : '👁️ 警告！中場首領【蝕界巨眼】降臨，答對發射光束討伐！', 3200);
  }

  // ---------- 回合與答題控制台 ----------
  function renderTurnControls() {
    const team = state.teams[state.currentTeamIdx];
    if (!team) return;
    const sq = R.getSquad(team.armorId);
    const step = currentStep();

    $('turn-label').textContent = state.config.mode === 'solo' ? `第 ${state.soloAnswered + 1} / ${state.soloTotal} 題` : '目前行動';
    $('turn-team-name').textContent = `${sq.icon} ${team.name}`;
    $('turn-streak').textContent = `🔥 連擊 ${team.streak}`;

    // 充能目標選擇列（含元素圖示與效益提示）
    const gemIcons = ['🌿', '🛡️', '💡', '🌌', '❤️'];
    const gemSubs = ['雙倍', '+盾', '刪2錯', '奪分', '連擊'];
    const tRow = $('target-gem-row');
    tRow.innerHTML = '';
    GEMS.forEach((g, gi) => {
      const lv = getGemLv(team.gems[g.id], step);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `gem-target-btn ${team.targetGem === g.id ? 'active' : ''}`;
      btn.style.setProperty('--gc', g.uiColor);
      btn.title = `${g.name}：${g.desc}`;
      btn.innerHTML = `<span class="gt-icon">${gemIcons[gi]}</span><span class="gt-short">${g.short} L${lv}</span><span class="gt-sub">${gemSubs[gi]}</span>`;
      btn.addEventListener('click', () => {
        team.targetGem = g.id;
        renderTurnControls();
      });
      tRow.appendChild(btn);
    });

    // 主動技按鈕（已解鎖且可用時發光提示）
    const sRow = $('skills-row');
    sRow.innerHTML = '';
    const skillMeta = [
      { id: 'g1', label: '雙倍充', note: (lv, cd) => !lv ? '待亮' : (state.doubleEnergyBuff ? '生效中' : (cd ? `${cd}回合` : '⚡施放')) },
      { id: 'g2', label: '補護盾', note: (lv, cd) => !lv ? '待亮' : (team.shields >= 3 ? '已滿' : (cd ? `${cd}回合` : '⚡施放')) },
      { id: 'g3', label: '刪2錯', note: (lv, cd) => !lv ? '待亮' : (cd ? `${cd}回合` : '⚡施放') },
      { id: 'g4', label: state.config.mode === 'solo' ? '轟魔王' : '汲戰力', note: (lv, cd) => !lv ? '待亮' : (cd ? `${cd}回合` : '⚡施放') },
      { id: 'g5', label: '連擊↑', note: (lv) => !lv ? '待亮' : '被動' }
    ];
    skillMeta.forEach((sk, i) => {
      const g = GEMS[i];
      const lv = getGemLv(team.gems[g.id], step);
      const cd = team.skillCd[g.id] || 0;
      const disabled = sk.id === 'g5' || !lv || cd > 0 || state.phase !== 'playing'
        || (sk.id === 'g2' && team.shields >= 3)
        || (sk.id === 'g1' && state.doubleEnergyBuff);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `skill-btn ${!disabled ? 'is-ready' : ''}`;
      btn.style.setProperty('--gc', g.uiColor);
      btn.title = g.desc;
      btn.disabled = disabled;
      btn.innerHTML = `<span>${sk.label}</span><small>${sk.note(lv, cd)}</small>`;
      btn.addEventListener('click', () => castSkill(sk.id));
      sRow.appendChild(btn);
    });

    const buffs = [];
    if (state.doubleEnergyBuff) buffs.push('<span class="q-buff">⚡ 雙倍充能</span>');
    if (state.doubleScoreBuff) buffs.push('<span class="q-buff">✨ 神經超頻 +60</span>');
    if (state.shieldActive) buffs.push('<span class="q-buff">🛡️ 護盾守護</span>');
    $('q-buff-tags').innerHTML = buffs.join('');
  }

  function castSkill(skillId) {
    if (state.phase !== 'playing') return;
    const team = state.teams[state.currentTeamIdx];
    const teamCard = $(`team-card-${team.id}`);
    SFX.unlock();

    if (skillId === 'g1') {
      state.doubleEnergyBuff = true;
      team.skillCd.g1 = 2;
      SFX.powerUp();
      showToast('🌿 代謝超頻啟動！本題答對獲得雙倍寶石能量與 +60 戰力！');
    } else if (skillId === 'g2') {
      team.shields = Math.min(3, team.shields + 1);
      team.skillCd.g2 = 2;
      SFX.shield();
      R.fireBeam(teamCard, teamCard, '#38bdf8', '🛡️ 護盾 +1');
      showToast('🛡️ 免疫護盾已強化 +1！');
    } else if (skillId === 'g3') {
      const wrongs = Array.from(document.querySelectorAll('#options-grid .opt-btn'))
        .filter((b) => Number(b.dataset.idx) !== state.currentQ.answer && !b.classList.contains('eliminated'));
      if (wrongs.length < 2) return;
      shuffle(wrongs).slice(0, 2).forEach((b) => b.classList.add('eliminated'));
      team.skillCd.g3 = 2;
      SFX.tone(740, 'sine', 0.16, 0.12);
      showToast('💡 神經突觸直覺啟動！已排除 2 個錯誤選項！');
    } else if (skillId === 'g4') {
      team.skillCd.g4 = 2;
      if (state.config.mode === 'solo' && state.raid?.active) {
        const dmg = 140;
        damageBoss(team, dmg, teamCard);
        showToast(`🌌 生態共鳴！直接對蝕界巨眼造成 ${dmg} 傷害！`);
      } else {
        const targets = state.teams.filter((t) => t.id !== team.id).sort((a, b) => b.score - a.score);
        if (targets.length) {
          const target = targets[0];
          const tCard = $(`team-card-${target.id}`);
          if (target.shields > 0) {
            target.shields--;
            SFX.shield();
            R.fireBeam(teamCard, tCard, '#38bdf8', '🛡️ 完美防禦！');
            showToast(`🛡️ ${target.name} 以免疫護盾擋下了生態迷霧！`);
          } else {
            team.score += 50;
            SFX.powerUp();
            R.fireBeam(teamCard, tCard, '#a855f7', '汲取 +50');
            showToast(`🌌 ${team.name} 對 ${target.name} 施放生態汲取，獲得 +50 戰力！`);
          }
        }
      }
    }
    renderTeamsGrid();
    renderTurnControls();
  }

  function autoPickTargetGem(team) {
    const step = currentStep();
    const unlit = GEMS.find((g) => getGemLv(team.gems[g.id], step) < 1);
    if (unlit) { team.targetGem = unlit.id; return; }
    const unmax = GEMS.find((g) => getGemLv(team.gems[g.id], step) < 3);
    if (unmax) team.targetGem = unmax.id;
  }

  function renderBuzzerBar() {
    const banner = $('buzzer-banner');
    const btn = $('btn-buzzer-mode');
    btn.classList.toggle('active', state.buzzerMode);
    banner.classList.toggle('hidden', !state.buzzerMode);
    if (!state.buzzerMode) return;
    const pills = $('buzzer-team-pills');
    pills.innerHTML = '';
    state.teams.forEach((t, idx) => {
      const tried = state.buzzerTriedIds.includes(t.id);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `buzzer-pill ${idx === state.currentTeamIdx ? 'selected' : ''} ${tried ? 'tried-wrong' : ''}`;
      b.disabled = tried;
      b.textContent = `${t.id}組 ${tried ? '✕' : ''}`.trim();
      b.addEventListener('click', () => {
        if (tried || state.phase !== 'playing') return;
        state.currentTeamIdx = idx;
        SFX.tone(720, 'triangle', 0.08, 0.08);
        renderBuzzerBar();
        renderTeamsGrid();
        renderTurnControls();
      });
      pills.appendChild(b);
    });
  }

  function toggleBuzzerMode() {
    if (state.config.mode === 'solo' || state.phase === 'finale') return;
    state.buzzerMode = !state.buzzerMode;
    state.buzzerTriedIds = [];
    if (state.buzzerMode) {
      SFX.buzzer();
      unlockRadarNow();
      showToast('🚨 全班搶答回合啟動！先點「搶答組別」，答對雙倍能量＋100 戰力！', 2600);
    } else {
      showToast('已切換回輪流答題模式。', 1400);
    }
    renderBuzzerBar();
    renderTeamsGrid();
    renderTurnControls();
  }

  function loadNextTurn() {
    clearTimers();
    state.phase = 'playing';
    state.doubleEnergyBuff = false;
    state.doubleScoreBuff = false;
    state.shieldActive = false;
    state.buzzerTriedIds = [];
    $('explain-overlay').classList.add('hidden');
    renderBuzzerBar();

    const team = state.teams[state.currentTeamIdx];
    autoPickTargetGem(team);
    Object.keys(team.skillCd).forEach((k) => {
      if (team.skillCd[k] > 0) team.skillCd[k]--;
    });

    $('hud-round-badge').textContent = state.config.mode === 'solo'
      ? `第 ${state.soloAnswered + 1} / ${state.soloTotal} 題`
      : (state.config.totalRounds >= 999 ? `第 ${state.currentRound} 輪（自由無限）` : `第 ${state.currentRound} / ${state.config.totalRounds} 輪`);

    state.currentQ = drawQuestion();
    $('q-meta-tag').textContent = state.config.mode === 'solo' ? '個人覺醒試煉' : `第 ${team.id} 組・元素充能題`;
    $('q-diff-tag').textContent = state.currentQ.difficulty;
    $('q-text').textContent = state.currentQ.question;

    const optGrid = $('options-grid');
    optGrid.innerHTML = '';
    state.currentQ.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.dataset.idx = String(idx);
      btn.innerHTML = `<span class="opt-key">${LABELS[idx]}</span><span>${escapeHtml(opt)}</span>`;
      btn.addEventListener('click', () => handleAnswer(idx, btn));
      optGrid.appendChild(btn);
    });

    renderTeamsGrid();
    renderTurnControls();
    startRadarLock();
    startQuestionTimer();
    saveSnapshot();
  }

  function startRadarLock() {
    const box = $('radar-box');
    if (!state.config.lockTimer || state.config.mode === 'solo') {
      state.isLocked = false;
      box.classList.add('hidden');
      return;
    }
    box.classList.remove('hidden', 'unlocked');
    $('btn-unlock-now').classList.remove('hidden');
    state.isLocked = true;
    let left = 5.0;
    $('radar-label').textContent = '📡 小組討論鎖定中…';
    $('radar-timer').textContent = `${left.toFixed(1)}s`;
    $('radar-bar-fill').style.width = '0%';
    state.lockTimerId = setInterval(() => {
      if (state.paused || toolsOpen()) return;
      left = Math.max(0, left - 0.1);
      $('radar-timer').textContent = `${left.toFixed(1)}s`;
      $('radar-bar-fill').style.width = `${((5 - left) / 5) * 100}%`;
      if (left <= 0) unlockRadarNow();
    }, 100);
  }

  function unlockRadarNow() {
    if (state.lockTimerId) { clearInterval(state.lockTimerId); state.lockTimerId = null; }
    state.isLocked = false;
    $('radar-box').classList.add('unlocked');
    $('radar-label').textContent = '✅ 已解鎖，請點擊答案！';
    $('radar-timer').textContent = 'GO!';
    $('btn-unlock-now').classList.add('hidden');
  }

  function startQuestionTimer() {
    const tag = $('q-timer-tag');
    if (!state.config.qTimeSec) {
      tag.classList.add('hidden');
      return;
    }
    state.qRemaining = state.config.qTimeSec;
    tag.textContent = `⏱️ ${state.qRemaining}s`;
    tag.classList.remove('hidden');
    state.qTimerId = setInterval(() => {
      if (state.paused || toolsOpen() || state.phase !== 'playing') return;
      state.qRemaining--;
      tag.textContent = `⏱️ ${Math.max(0, state.qRemaining)}s`;
      if (state.qRemaining <= 0) {
        clearTimers();
        handleAnswer(-1, null);
      }
    }, 1000);
  }

  function damageBoss(team, dmg, fromEl) {
    if (!state.raid?.active) return;
    const isCrit = dmg >= 180;
    state.raid.hp = Math.max(0, state.raid.hp - dmg);
    team.damage += dmg;
    R.fireBeam(
      fromEl,
      $('boss-img'),
      isCrit ? '#fde047' : R.getSquad(team.armorId).tint,
      isCrit ? `💥 CRIT! −${dmg}` : `−${dmg}`,
      () => {
        R.hitBossFX(isCrit);
        SFX.bossHit(isCrit);
      },
      isCrit
    );
    renderBossPanel();
    if (state.raid.hp <= 0 && !state.raid.defeated) {
      state.raid.defeated = true;
      state.raid.active = false;
      state.teams.forEach((t) => {
        if (t.damage > 0) t.score += state.raid.bonus;
      });
      SFX.fanfare();
      R.flashScreen('gold');
      showToast(`🎉 蝕界巨眼討伐成功！參戰戰隊獲得 +${state.raid.bonus} 賞金！`, 3500);
      updateBattleStageLayout();
    }
  }

  function handleAnswer(selectedIdx, btnEl) {
    if (state.phase !== 'playing' || state.paused) return;
    if (state.isLocked && selectedIdx !== -1) {
      showToast('📡 請先完成討論，或點「提前解鎖作答」！', 1400);
      return;
    }
    clearTimers();
    state.phase = 'explain';
    SFX.unlock();

    const team = state.teams[state.currentTeamIdx];
    const q = state.currentQ;
    const isCorrect = selectedIdx === q.answer;

    // 搶答模式答錯時，允許其他組補刀撿尾刀！
    if (state.buzzerMode && !isCorrect && selectedIdx !== -1) {
      team.wrong++;
      if (!state.buzzerTriedIds.includes(team.id)) state.buzzerTriedIds.push(team.id);
      if (btnEl) {
        btnEl.classList.add('wrong');
        btnEl.disabled = true;
      }
      SFX.wrong();
      R.flashScreen('err');
      const remaining = state.teams.filter((t) => !state.buzzerTriedIds.includes(t.id));
      if (remaining.length > 0) {
        state.phase = 'playing';
        state.currentTeamIdx = state.teams.indexOf(remaining[0]);
        renderBuzzerBar();
        renderTeamsGrid();
        renderTurnControls();
        showToast(`❌ ${team.name} 答錯！機會讓出，快選下一組補刀搶答！`, 2400);
        return;
      }
    }

    const allBtns = Array.from(document.querySelectorAll('#options-grid .opt-btn'));
    allBtns.forEach((b, i) => {
      b.disabled = true;
      if (i === q.answer) b.classList.add('correct');
    });
    if (!isCorrect && btnEl) btnEl.classList.add('wrong');

    const cardEl = $(`team-card-${team.id}`);
    let headline = '';

    if (isCorrect) {
      team.correct++;
      team.streak++;
      team.maxStreak = Math.max(team.maxStreak, team.streak);
      const gainEnergy = (state.doubleEnergyBuff || state.buzzerMode) ? 2 : 1;
      const gIdx = GEMS.findIndex((g) => g.id === team.targetGem);
      const ev = grantEnergy(team, team.targetGem, gainEnergy);
      const basePts = state.buzzerMode ? 100 : 40;
      const streakPts = getGemLv(team.gems.g5, currentStep()) >= 1 ? team.streak * 35 : team.streak * 15;
      const buffPts = (state.doubleEnergyBuff ? 60 : 0) + (state.doubleScoreBuff ? 60 : 0);
      team.score += basePts + streakPts + buffPts;

      SFX.correct();
      R.flashScreen(state.buzzerMode ? 'gold' : 'ok');
      const gMeta = GEMS[gIdx] || GEMS[0];
      headline = `${state.buzzerMode ? '🚨 搶答成功！' : '✅ '}${gMeta.name} +${gainEnergy} 能量！戰力 +${basePts + streakPts + buffPts}${ev.leveledUp ? `（升至 Lv.${ev.newLv}！）` : ''}`;
      R.fireBeam(btnEl || cardEl, cardEl, gMeta.color, `+${basePts + streakPts + buffPts}`, () => {
        R.pulseGemBurst($(`team-card-${team.id}`), gIdx);
      }, state.buzzerMode);

      if (state.raid?.active) {
        const dmg = team.streak >= 3 ? 200 : 110;
        damageBoss(team, dmg, cardEl);
      }

      const power = calcTotalPower(team, currentStep());
      if (power.litCount === 5 && !team.awakenedShown) {
        team.awakenedShown = true;
        setTimeout(() => {
          R.playCinema(false, team.armorId, `${team.name}`, '五石覺醒完成・解鎖彈指必殺！', SFX);
        }, 380);
      }
    } else {
      team.wrong++;
      state.mistakes.push({
        question: q.question,
        options: q.options,
        answer: q.answer,
        correct: q.options[q.answer],
        explanation: q.explanation,
        teamName: team.name
      });
      if (team.shields > 0) {
        team.shields--;
        SFX.shield();
        R.fireBeam(cardEl, cardEl, '#38bdf8', '🛡️ 護盾抵擋！');
        headline = '🛡️ 答錯了，但免疫護盾抵擋了衝擊，連擊保留！';
      } else {
        team.streak = 0;
        SFX.wrong();
        R.flashScreen('err');
        headline = selectedIdx === -1 ? '⏱️ 時間到！這題能量未能注入。' : '❌ 差一點點！看解析補充概念，下一題奪回來！';
      }
    }

    if (state.config.mode === 'solo') state.soloAnswered++;

    $('explain-badge').textContent = headline;
    $('explain-badge').className = `explain-badge ${isCorrect ? '' : 'err'}`;
    $('explain-answer').textContent = `正解：${LABELS[q.answer]}. ${q.options[q.answer]}`;
    $('explain-detail').textContent = q.explanation;
    $('btn-next-turn').textContent = state.config.mode === 'solo'
      ? (state.soloAnswered >= state.soloTotal ? '🏆 查看結算戰報 (Enter) ➜' : '繼續下一題 (Enter) ➜')
      : '繼續下一組 (Enter) ➜';
    $('explain-overlay').classList.remove('hidden');

    renderTeamsGrid();
    renderTurnControls();
    saveSnapshot();
  }

  function advanceTurn() {
    if (state.phase !== 'explain') return;

    if (state.config.mode === 'solo') {
      if (state.soloAnswered >= state.soloTotal) {
        finishGame();
        return;
      }
      loadNextTurn();
      return;
    }

    state.currentTeamIdx++;
    if (state.currentTeamIdx >= state.teams.length) {
      state.currentTeamIdx = 0;
      state.currentRound++;
      if (state.config.totalRounds < 999 && state.currentRound > state.config.totalRounds) {
        finishGame();
        return;
      }
      // 中場自動召喚蝕界巨眼討伐戰
      if (state.config.enableRaid && state.currentRound === 3 && !state.raid) {
        summonRaidBoss(false);
      }
      // 隨機生物脈衝事件卡
      if (state.config.randomEvents && state.currentRound >= 2 && Math.random() < 0.4) {
        const ev = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
        ev.apply(state);
        renderTeamsGrid();
        $('event-icon').textContent = ev.icon;
        $('event-title').textContent = ev.title;
        $('event-desc').textContent = ev.desc;
        $('event-modal').classList.remove('hidden');
        SFX.powerUp();
        return;
      }
    }
    loadNextTurn();
  }

  // ---------- 五石覺醒：彈指首領題 + 掌心蓄力條 QTE ----------
  function openSnapModal(teamIdx) {
    const team = state.teams[teamIdx];
    if (!team || team.snapped) return;
    state.snapTeamIdx = teamIdx;
    $('snap-quiz-phase').classList.remove('hidden');
    $('snap-charge-phase').classList.add('hidden');
    $('snap-title').textContent = `${team.name} 派代表上台彈指！`;
    $('snap-feedback').className = 'explain-inline hidden';
    loadSnapQuestion();
    $('snap-modal').classList.remove('hidden');
  }

  function loadSnapQuestion() {
    state.snapQ = drawQuestion();
    $('snap-q-text').textContent = state.snapQ.question;
    const box = $('snap-options');
    box.innerHTML = '';
    state.snapQ.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.innerHTML = `<span class="opt-key">${LABELS[idx]}</span><span>${escapeHtml(opt)}</span>`;
      btn.addEventListener('click', () => {
        Array.from(box.children).forEach((b) => { b.disabled = true; });
        const fb = $('snap-feedback');
        if (idx === state.snapQ.answer) {
          btn.classList.add('correct');
          SFX.correct();
          fb.className = 'explain-inline ok';
          fb.textContent = '✅ 首領題突破！準備進入掌心反應爐蓄力！';
          setTimeout(() => startChargePhase(), 750);
        } else {
          btn.classList.add('wrong');
          box.children[state.snapQ.answer]?.classList.add('correct');
          SFX.wrong();
          fb.className = 'explain-inline err';
          fb.textContent = `❌ 正解是：${state.snapQ.options[state.snapQ.answer]}。請點擊「↻ 換一題」再戰！`;
        }
      });
      box.appendChild(btn);
    });
  }

  function startChargePhase() {
    const team = state.teams[state.snapTeamIdx];
    $('snap-quiz-phase').classList.add('hidden');
    $('snap-charge-phase').classList.remove('hidden');
    $('charge-team-title').textContent = `${team.name}：按住蓄力，金區放開！`;
    $('charge-hand').style.cssText = R.paintVars(team.armorId);
    $('charge-hand').innerHTML = R.buildGauntletHTML(team.armorId, [3, 3, 3, 3, 3]);
    $('charge-needle').style.left = '0%';
    $('btn-charge-hold').disabled = false;
    $('btn-charge-hold').textContent = '✋ 按住蓄力・瞄準金區放開！';

    let holding = false;
    let startTs = 0;
    let pos = 0;
    let rafId = 0;

    const down = (e) => {
      if (holding) return;
      e.preventDefault();
      SFX.unlock();
      holding = true;
      startTs = performance.now();
      $('btn-charge-hold').textContent = '⚡ 瞄準金區放開發動必殺！';
      const loop = () => {
        if (!holding) return;
        const elapsed = performance.now() - startTs;
        pos = 1 - Math.abs(((elapsed / 1050) % 2) - 1);
        $('charge-needle').style.left = `${(pos * 100).toFixed(1)}%`;
        rafId = requestAnimationFrame(loop);
      };
      loop();
    };
    const up = () => {
      if (!holding) return;
      holding = false;
      cancelAnimationFrame(rafId);
      const isPerfect = pos >= 0.66 && pos <= 0.78;
      const isGreat = pos >= 0.53 && pos <= 0.91;
      const bonus = isPerfect ? 250 : isGreat ? 200 : 150;
      const grade = isPerfect ? 'PERFECT' : isGreat ? 'GREAT' : 'GOOD';
      $('snap-modal').classList.add('hidden');

      team.snapped = true;
      team.snappedBonus = bonus;
      team.score += bonus;
      renderTeamsGrid();
      saveSnapshot();

      const sq = R.getSquad(team.armorId);
      R.playCinema(true, team.armorId, `${team.name}`, `${grade}！戰力 +${bonus} · ${sq.ultimate}`, SFX);
    };

    const targets = [$('btn-charge-hold'), $('charge-hand')];
    targets.forEach((el) => {
      el.onpointerdown = down;
      el.onpointerup = up;
      el.onpointercancel = up;
    });
    chargeCancelFn = () => {
      holding = false;
      cancelAnimationFrame(rafId);
      targets.forEach((el) => { el.onpointerdown = null; el.onpointerup = null; el.onpointercancel = null; });
    };
  }

  // ---------- 戰報、快照與結算 ----------
  function buildReport(reason = '進行中', ended = false) {
    const step = currentStep();
    const rows = state.teams.map((t) => {
      const p = calcTotalPower(t, step);
      const totalAns = t.correct + t.wrong;
      return {
        id: t.id,
        name: t.name,
        armorId: t.armorId,
        litCount: p.litCount,
        totalPower: p.total,
        correct: t.correct,
        wrong: t.wrong,
        totalAns,
        accuracy: totalAns ? Math.round((t.correct / totalAns) * 100) : null,
        damage: t.damage,
        maxStreak: t.maxStreak,
        status: t.snapped ? '已彈指覺醒' : (p.litCount === 5 ? '五石就緒' : `點亮 ${p.litCount}/5`)
      };
    }).sort((a, b) => b.totalPower - a.totalPower);

    return {
      id: state.sessionId || `BG_${Date.now()}`,
      updatedAt: Date.now(),
      unitTitle: state.bankName,
      mode: state.config.mode,
      reason,
      ended,
      preview: isTeacherPreview,
      rows,
      mistakes: [...state.mistakes]
    };
  }

  function saveSnapshot() {
    try {
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({
        at: Date.now(),
        unit: state.selectedUnitFile,
        config: state.config,
        teams: state.teams,
        currentRound: state.currentRound,
        currentTeamIdx: state.currentTeamIdx,
        soloAnswered: state.soloAnswered,
        soloTotal: state.soloTotal,
        raid: state.raid,
        mistakes: state.mistakes
      }));
    } catch (_) {}
  }

  function restoreSnapshot() {
    const snap = readJson(SNAPSHOT_KEY, null);
    if (!snap || !snap.teams?.length || Date.now() - snap.at > 60 * 60 * 1000) {
      showToast('本機目前沒有可用的上一局快照。');
      return;
    }
    state.config = normalizeConfig(snap.config);
    state.effectiveStep = resolveEffectiveStep(state.config);
    state.teams = snap.teams;
    state.currentRound = snap.currentRound || 1;
    state.currentTeamIdx = snap.currentTeamIdx || 0;
    state.soloAnswered = snap.soloAnswered || 0;
    state.soloTotal = snap.soloTotal || state.config.soloQCount;
    state.raid = snap.raid || null;
    state.mistakes = snap.mistakes || [];
    $('teacher-settings-modal').classList.add('hidden');
    $('gauntlet-setup-screen').classList.add('hidden');
    $('arena-screen').classList.remove('hidden');
    updateBattleStageLayout();
    renderTeamsGrid();
    renderBossPanel();
    loadNextTurn();
    showToast('💾 已恢復上一局戰局進度！');
  }

  function finishGame() {
    clearTimers();
    state.phase = 'finale';
    const report = buildReport('試煉結算', true);
    state.lastReport = report;
    try {
      const list = readJson(REPORTS_KEY, []);
      list.unshift(report);
      localStorage.setItem(REPORTS_KEY, JSON.stringify(list.slice(0, 12)));
    } catch (_) {}

    SFX.fanfare();
    $('finale-subtitle').textContent = `單元：${report.unitTitle} ｜ ${report.mode === 'solo' ? '個人覺醒特訓' : '全班戰隊爭霸'}`;
    $('finale-podium').innerHTML = report.rows.slice(0, 4).map((r, i) => `
      <div class="podium-item ${i === 0 ? 'rank-1' : ''}">
        <div class="podium-rank">${i === 0 ? '👑 冠軍' : `第 ${i + 1} 名`}</div>
        <div class="podium-name">${escapeHtml(r.name)}</div>
        <div class="podium-score">${r.totalPower}</div>
        <small>寶石 ${r.litCount}/5 · 正確率 ${r.accuracy === null ? '尚未作答' : r.accuracy + '%'}</small>
      </div>
    `).join('');

    const sniper = [...report.rows].filter((r) => r.totalAns >= 2).sort((a, b) => (b.accuracy || 0) - (a.accuracy || 0))[0];
    const slayer = [...report.rows].filter((r) => r.damage > 0).sort((a, b) => b.damage - a.damage)[0];
    const streakKing = [...report.rows].sort((a, b) => b.maxStreak - a.maxStreak)[0];
    const awards = [];
    if (report.rows[0]) awards.push(`👑 至尊元素主宰：${escapeHtml(report.rows[0].name)}`);
    if (sniper) awards.push(`🎯 精準神射手：${escapeHtml(sniper.name)} (${sniper.accuracy}%)`);
    if (slayer) awards.push(`👁️ 巨眼討伐王：${escapeHtml(slayer.name)} (${slayer.damage})`);
    if (streakKing && streakKing.maxStreak >= 2) awards.push(`🔥 連擊之星：${escapeHtml(streakKing.name)} (${streakKing.maxStreak}連)`);
    $('finale-awards').innerHTML = awards.map((a) => `<span class="award-pill">${a}</span>`).join('');

    const dutyEl = $('finale-duty');
    if (state.config.dutyText) {
      dutyEl.textContent = `🧹 本堂收尾小任務：${state.config.dutyText}`;
      dutyEl.classList.remove('hidden');
    } else {
      dutyEl.classList.add('hidden');
    }
    $('finale-modal').classList.remove('hidden');
  }

  function openReportModal(existing = null) {
    const report = existing || buildReport(state.phase === 'finale' ? '試煉結算' : '即時戰況', state.phase === 'finale');
    state.chosenReport = report;
    $('report-meta').textContent = `單元：${report.unitTitle} ｜ 狀態：${report.reason} ｜ 錯題：${report.mistakes.length} 題`;
    $('report-tbody').innerHTML = report.rows.map((r, i) => `
      <tr>
        <td><strong>${i + 1}.</strong> ${escapeHtml(r.name)}</td>
        <td>💎 ${r.litCount} / 5</td>
        <td><strong>${r.totalPower}</strong></td>
        <td>${escapeHtml(r.status)}</td>
        <td>${r.correct} / ${r.wrong}</td>
        <td>${r.accuracy === null ? '尚未作答' : `${r.accuracy}%`}</td>
        <td>${r.damage}</td>
      </tr>
    `).join('');

    const mList = $('report-mistakes-list');
    if (!report.mistakes.length) {
      mList.innerHTML = '<div class="mistake-card" style="border-left-color:#16a34a;">🏆 太強了！本局目前零錯題！</div>';
    } else {
      mList.innerHTML = report.mistakes.slice(0, 6).map((m, i) => `
        <div class="mistake-card">
          <div><strong>[${i + 1}] ${escapeHtml(m.question)}</strong> <small>(${escapeHtml(m.teamName)})</small></div>
          <div>✅ 正解：${escapeHtml(m.correct)}</div>
          <div>💡 解析：${escapeHtml(m.explanation)}</div>
        </div>
      `).join('');
    }

    const sel = $('report-score-team');
    sel.innerHTML = report.rows.map((r) => `<option value="${r.id}">${escapeHtml(r.name)} (${r.totalPower})</option>`).join('');
    $('report-submit-bar').classList.toggle('hidden', !report.rows.length);
    $('report-modal').classList.remove('hidden');
  }

  function downloadFile(content, name, mime) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  function exportCsv(report) {
    if (!report) return;
    const safe = (v) => {
      let s = String(v ?? '');
      if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const rows = [
      ['戰隊', '點亮寶石', '總戰力', '狀態', '答對', '答錯', '正確率', '討伐傷害', '單元'],
      ...report.rows.map((r) => [r.name, `${r.litCount}/5`, r.totalPower, r.status, r.correct, r.wrong, r.accuracy === null ? '尚未作答' : `${r.accuracy}%`, r.damage, report.unitTitle])
    ];
    downloadFile('\uFEFF' + rows.map((row) => row.map(safe).join(',')).join('\r\n'), `生物元素手套戰報_${report.id}.csv`, 'text/csv;charset=utf-8');
  }

  function exportTxt(report) {
    if (!report) return;
    let txt = `🧤 ${GAME_TITLE} 課堂戰報\n單元：${report.unitTitle}\n狀態：${report.reason}\n----------------------------\n`;
    report.rows.forEach((r, i) => {
      txt += `第 ${i + 1} 名：${r.name} | 寶石 ${r.litCount}/5 | 戰力 ${r.totalPower} | 正確率 ${r.accuracy === null ? '尚未作答' : r.accuracy + '%'}\n`;
    });
    txt += '\n【錯題觀念解析】\n';
    if (!report.mistakes.length) txt += '零錯題！\n';
    else report.mistakes.forEach((m, i) => { txt += `[${i + 1}] ${m.question}\n  正解：${m.correct}\n  解析：${m.explanation}\n`; });
    downloadFile(txt, `生物元素手套戰報_${new Date().toISOString().slice(0, 10)}.txt`, 'text/plain;charset=utf-8');
  }

  function printA4(report) {
    if (!report || !report.mistakes.length) { showToast('🏆 本局無錯題，無需列印！'); return; }
    const body = report.mistakes.map((m, i) => `
      <div style="border:1px solid #cbd5e1;border-radius:10px;padding:12px 16px;margin-bottom:12px;page-break-inside:avoid;">
        <div style="font-weight:bold;margin-bottom:6px;">${i + 1}. ${escapeHtml(m.question)}</div>
        <div style="margin-left:14px;line-height:1.6;">${(m.options || []).map((o, idx) => `<div>(${LABELS[idx]}) ${escapeHtml(o)}</div>`).join('')}</div>
        <div style="color:#065f46;font-weight:bold;margin-top:6px;">✅ 正解：${escapeHtml(m.correct)}</div>
        <div style="color:#b45309;margin-top:4px;">💡 解析：${escapeHtml(m.explanation)}</div>
      </div>`).join('');
    const w = window.open('', '_blank');
    if (!w) { showToast('⚠️ 請允許彈出視窗後重試列印。'); return; }
    w.document.write(`<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><title>${GAME_TITLE} 錯題單</title></head><body style="font-family:'Microsoft JhengHei',sans-serif;padding:24px;">
      <div style="text-align:right;"><button onclick="window.print()" style="padding:8px 16px;">🖨️ 列印 / 另存 PDF</button></div>
      <h1 style="text-align:center;color:#92400e;">🧤 ${GAME_TITLE} 錯題覆盤單</h1>
      <p style="text-align:center;color:#475569;">單元：${escapeHtml(report.unitTitle)} ｜ 錯題數：${report.mistakes.length}</p>${body}</body></html>`);
    w.document.close();
  }

  function startRetryMistakes() {
    const src = state.chosenReport?.mistakes || state.mistakes;
    if (!src.length) { showToast('目前沒有錯題可重答！'); return; }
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
      showToast(`🔥 錯題重答完成！成功修正 ${state.retryRecovered} / ${state.retryList.length} 題`);
      return;
    }
    $('retry-progress').textContent = `錯題重答 ${state.retryIndex + 1} / ${state.retryList.length}`;
    $('retry-title').textContent = item.question;
    $('retry-feedback').className = 'explain-inline hidden';
    $('btn-retry-next').classList.add('hidden');
    const box = $('retry-options');
    box.innerHTML = '';
    item.options.forEach((o, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.innerHTML = `<span class="opt-key">${LABELS[i]}</span><span>${escapeHtml(o)}</span>`;
      btn.addEventListener('click', () => {
        Array.from(box.children).forEach((b) => { b.disabled = true; });
        const fb = $('retry-feedback');
        if (i === item.answer) {
          state.retryRecovered++;
          btn.classList.add('correct');
          SFX.correct();
          fb.className = 'explain-inline ok';
          fb.textContent = `✅ 修正成功！${item.explanation}`;
        } else {
          btn.classList.add('wrong');
          box.children[item.answer]?.classList.add('correct');
          SFX.wrong();
          fb.className = 'explain-inline err';
          fb.textContent = `💡 正解：${item.correct}。${item.explanation}`;
        }
        $('btn-retry-next').textContent = state.retryIndex + 1 === state.retryList.length ? '完成重答 ✓' : '下一題 →';
        $('btn-retry-next').classList.remove('hidden');
      });
      box.appendChild(btn);
    });
  }

  function submitScoreRow(row, isGroup) {
    if (!row || typeof window.showScoreSubmitModal !== 'function') return;
    $('report-modal').classList.add('hidden');
    $('finale-modal').classList.add('hidden');
    window.showScoreSubmitModal({
      theme: 'fantasy',
      gameIcon: '🧤',
      gameTitle: GAME_TITLE,
      gameId: GAME_ID,
      score: row.accuracy === null ? 0 : row.accuracy,
      scoreDisplay: `${row.name}｜戰力 ${row.totalPower}（寶石 ${row.litCount}/5）`,
      groupMode: isGroup,
      duration: formatDuration((Date.now() - state.startMs) / 1000),
      accuracy: row.accuracy === null ? '尚未作答' : `${row.accuracy}%`,
      errorCount: row.wrong,
      keywords: `${row.name}；${row.status}；對${row.correct}/錯${row.wrong}`,
      onBonusChallenge: () => launchGame('solo'),
      onRetry: () => launchGame(state.config.mode),
      onViewAnswers: () => openReportModal(state.lastReport)
    });
  }

  // ---------- 教師四分頁設定與 QR Code 派卷 ----------
  function openSettingsWithGate() {
    if (isTeacherPreview) {
      openSettingsModal();
      return;
    }
    $('teacher-pin-input').value = '';
    $('teacher-pin-error').textContent = '';
    $('teacher-pin-modal').classList.remove('hidden');
    setTimeout(() => $('teacher-pin-input').focus(), 100);
  }

  function verifyPinAndOpen() {
    const entered = $('teacher-pin-input').value.trim();
    const validPin = localStorage.getItem('teacher_global_pin') || localStorage.getItem('bio_classroom_teacher_pin') || '8088';
    if (entered === validPin) {
      $('teacher-pin-modal').classList.add('hidden');
      openSettingsModal();
    } else {
      $('teacher-pin-error').textContent = '❌ 密碼不正確，請重新輸入！';
      $('teacher-pin-input').value = '';
      $('teacher-pin-input').focus();
    }
  }

  function openSettingsModal() {
    syncDraftForm(state.config);
    switchTsetTab('teams');
    $('teacher-settings-modal').classList.remove('hidden');
  }

  function switchTsetTab(tab) {
    document.querySelectorAll('.tset-tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tsetTab === tab)));
    document.querySelectorAll('.tset-panel').forEach((p) => p.classList.toggle('hidden', p.dataset.tsetPanel !== tab));
    if (tab === 'dispatch') buildDispatchQR();
  }

  function readDraftConfig() {
    const qSel = $('tset-solo-qcount').value;
    const isAll = qSel === 'ALL';
    const isCustom = qSel === 'CUSTOM';
    const qNum = isCustom ? Number($('tset-solo-qcount-custom').value || 10) : (isAll ? (state.bankQuestions?.length || 25) : Number(qSel));
    return normalizeConfig({
      mode: $('tset-mode').value,
      teamCount: Number($('tset-team-count').value),
      soloQCount: qNum,
      soloAllBank: isAll,
      soloArmorId: Number($('tset-solo-armor').value),
      totalRounds: Number($('tset-rounds').value),
      energyStep: Number($('tset-energy-step').value),
      qTimeSec: Number($('tset-qtime').value),
      lockTimer: $('tset-lock-timer').checked,
      enableRaid: $('tset-raid').checked,
      randomEvents: $('tset-events').checked,
      dutyText: $('tset-duty-text').value,
      names: { ...state.draftNames }
    });
  }

  function syncDraftForm(cfg) {
    $('tset-mode').value = cfg.mode;
    $('tset-team-count').value = String(cfg.teamCount);
    const qSelect = $('tset-solo-qcount');
    const customInput = $('tset-solo-qcount-custom');
    if (cfg.soloAllBank) {
      qSelect.value = 'ALL';
      customInput.classList.add('hidden');
    } else if (Array.from(qSelect.options).some((o) => o.value === String(cfg.soloQCount))) {
      qSelect.value = String(cfg.soloQCount);
      customInput.classList.add('hidden');
    } else {
      qSelect.value = 'CUSTOM';
      customInput.value = String(cfg.soloQCount);
      customInput.classList.remove('hidden');
    }
    $('tset-solo-armor').value = String(cfg.soloArmorId);
    $('tset-rounds').value = String(cfg.totalRounds);
    $('tset-energy-step').value = String(cfg.energyStep);
    $('tset-qtime').value = String(cfg.qTimeSec);
    $('tset-lock-timer').checked = cfg.lockTimer;
    $('tset-raid').checked = cfg.enableRaid;
    $('tset-events').checked = cfg.randomEvents;
    $('tset-duty-text').value = cfg.dutyText;
    state.draftNames = { ...cfg.names };
    toggleSoloFields();
    renderTsetRoster();
  }

  function toggleSoloFields() {
    const isSolo = $('tset-mode').value === 'solo';
    $('tset-team-count-wrap').classList.toggle('hidden', isSolo);
    $('tset-solo-qcount-wrap').classList.toggle('hidden', !isSolo);
    $('tset-solo-armor-wrap').classList.toggle('hidden', !isSolo);
  }

  function renderTsetRoster() {
    const host = $('tset-roster');
    const isSolo = $('tset-mode').value === 'solo';
    const count = isSolo ? 1 : Number($('tset-team-count').value || 4);
    host.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const armorId = isSolo ? Number($('tset-solo-armor').value || 3) : (i + 1);
      const sq = R.getSquad(armorId);
      const pos = `${((armorId - 1) % 3) * 50}% ${armorId - 1 > 2 ? 100 : 0}%`;
      const card = document.createElement('div');
      card.className = 'tset-team-card';
      card.style.setProperty('--team-color', sq.tint);
      card.innerHTML = `<div class="tset-team-swatch" style="--pos:${pos}"></div><input type="text" maxlength="18" value="${escapeHtml(state.draftNames[i] || sq.name)}" aria-label="第 ${i + 1} 組隊名" />`;
      card.querySelector('input').addEventListener('input', (e) => {
        state.draftNames[i] = e.target.value;
        scheduleDispatchRefresh();
      });
      host.appendChild(card);
    }
  }

  function scheduleDispatchRefresh() {
    dispatchReady = false;
    $('btn-tset-copy-url').disabled = true;
    clearTimeout(dispatchTimer);
    dispatchTimer = setTimeout(() => {
      if (!$('teacher-settings-modal').classList.contains('hidden')) buildDispatchQR();
    }, 200);
  }

  function buildDispatchQR() {
    const cfg = readDraftConfig();
    const sel = $('tset-unit-select');
    const unitVal = sel.value || 'FAST_DEFAULT';
    const unitLabel = sel.selectedOptions[0]?.textContent || state.bankName;
    const effStep = resolveEffectiveStep(cfg);
    const stepLabel = cfg.energyStep === 0 ? `智慧自動（${effStep} 能量／階）` : `${effStep} 能量／階`;
    const modeSummary = cfg.mode === 'solo'
      ? (cfg.soloAllBank ? `個人覺醒（題庫全刷 ${state.bankQuestions?.length || 25} 題）` : `個人覺醒 ${cfg.soloQCount} 題`)
      : `${cfg.teamCount} 組 × ${cfg.totalRounds >= 999 ? '無限輪（自由結算）' : `${cfg.totalRounds} 輪`}`;
    $('tset-dispatch-summary').innerHTML = `
      <div><strong>模式：</strong>${modeSummary}｜<strong>升階：</strong>${stepLabel}</div>
      <div><strong>單元：</strong>${escapeHtml(unitLabel)}</div>
    `;

    const url = new URL(location.href);
    url.search = '';
    url.searchParams.set('student', '1');
    url.searchParams.set('mode', cfg.mode);
    if (cfg.mode === 'solo') url.searchParams.set('qcount', String(cfg.soloQCount));
    if (cfg.qTimeSec === 0 && !cfg.lockTimer) url.searchParams.set('timer', 'off');
    if (unitVal && unitVal !== 'FAST_DEFAULT' && unitVal !== 'UPLOADED') url.searchParams.set('unit', unitVal);
    url.hash = `gauntlet=${encodeHashConfig(cfg)}`;
    const fullUrl = url.toString();

    $('tset-dispatch-url').value = fullUrl;
    const prevLink = $('tset-student-preview');
    prevLink.href = fullUrl;
    prevLink.classList.remove('hidden');

    const qrBox = $('tset-qr-code');
    qrBox.innerHTML = '';
    if (typeof window.QRCode === 'function') {
      new window.QRCode(qrBox, { text: fullUrl, width: 210, height: 210, colorDark: '#451a03', colorLight: '#ffffff' });
      dispatchReady = true;
      $('btn-tset-copy-url').disabled = false;
      $('tset-qr-hint').textContent = '學生掃碼後需核對班級、座號、真實姓名並同意數位公約。';
    } else {
      qrBox.innerHTML = '<p>QR 元件未載入，請直接複製下方派卷網址。</p>';
      dispatchReady = true;
      $('btn-tset-copy-url').disabled = false;
    }
  }

  async function applySettingsAndStart() {
    const nextCfg = readDraftConfig();
    state.config = nextCfg;
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(nextCfg)); } catch (_) {}
    await loadUnitBank($('tset-unit-select').value);
    $('teacher-settings-modal').classList.add('hidden');
    launchGame(nextCfg.mode);
  }

  // ---------- 簡報畫面裝甲選擇列 ----------
  function renderHeroLineupAndPicker() {
    const lineup = $('hero-lineup');
    const chips = $('solo-armor-chips');
    lineup.innerHTML = SQUADS.map((sq) => {
      const pos = `${((sq.id - 1) % 3) * 50}% ${sq.id - 1 > 2 ? 100 : 0}%`;
      return `<button type="button" class="lineup-slot" data-vault="${sq.id}" title="預覽 ${sq.name}" style="--tint:${sq.tint};--pos:${pos};"></button>`;
    }).join('');
    lineup.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-vault]');
      if (b) vaultController.open(Number(b.dataset.vault));
    });

    const paintPicker = () => {
      chips.innerHTML = SQUADS.map((sq) => (
        `<button type="button" class="armor-pick-chip ${state.config.soloArmorId === sq.id ? 'active' : ''}" data-armor="${sq.id}" style="--tint:${sq.tint}">${sq.icon} ${sq.shortName}</button>`
      )).join('');
    };
    paintPicker();
    chips.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-armor]');
      if (!b) return;
      state.config.soloArmorId = Number(b.dataset.armor);
      paintPicker();
    });
  }

  function togglePause() {
    if (state.phase === 'idle' || state.phase === 'finale') return;
    state.paused = !state.paused;
    $('teacher-pause-modal').classList.toggle('hidden', !state.paused);
  }

  // ---------- 事件綁定 ----------
  function bindEvents() {
    vaultController = R.initVault(SFX);
    renderHeroLineupAndPicker();

    $('btn-launch-team').addEventListener('click', () => launchGame(state.config.mode === 'group-tablet' ? 'group-tablet' : 'projector'));
    $('btn-launch-solo').addEventListener('click', () => launchGame('solo'));
    $('btn-open-vault').addEventListener('click', () => vaultController.open(state.config.soloArmorId));
    $('btn-setup-settings').addEventListener('click', openSettingsWithGate);
    $('btn-open-settings').addEventListener('click', openSettingsWithGate);
    $('btn-back-setup').addEventListener('click', () => {
      clearTimers();
      state.phase = 'idle';
      $('arena-screen').classList.add('hidden');
      $('gauntlet-setup-screen').classList.remove('hidden');
    });
    $('btn-summon-boss').addEventListener('click', () => summonRaidBoss(true));
    $('btn-buzzer-mode').addEventListener('click', toggleBuzzerMode);
    $('btn-zoom-q').addEventListener('click', () => {
      const on = document.body.classList.toggle('reading');
      $('btn-zoom-q').textContent = on ? '🔙 返回舞台' : '🔍 放大';
    });
    $('btn-toggle-sfx').addEventListener('click', () => {
      SFX.enabled = !SFX.enabled;
      $('btn-toggle-sfx').textContent = SFX.enabled ? '🔊' : '🔇';
    });
    $('btn-pause').addEventListener('click', togglePause);
    $('btn-resume-game').addEventListener('click', togglePause);
    $('btn-unlock-now').addEventListener('click', unlockRadarNow);
    $('btn-next-turn').addEventListener('click', advanceTurn);
    $('btn-event-close').addEventListener('click', () => {
      $('event-modal').classList.add('hidden');
      loadNextTurn();
    });

    // PIN 鎖
    $('btn-pin-cancel').addEventListener('click', () => $('teacher-pin-modal').classList.add('hidden'));
    $('btn-pin-unlock').addEventListener('click', verifyPinAndOpen);
    $('teacher-pin-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') verifyPinAndOpen(); });

    // 四分頁教師設定
    document.querySelectorAll('.tset-tab').forEach((btn) => btn.addEventListener('click', () => switchTsetTab(btn.dataset.tsetTab)));
    ['btn-tset-close-x', 'btn-tset-cancel'].forEach((id) => $(id).addEventListener('click', () => $('teacher-settings-modal').classList.add('hidden')));
    $('btn-tset-to-qr').addEventListener('click', () => switchTsetTab('dispatch'));
    $('btn-tset-apply').addEventListener('click', applySettingsAndStart);
    $('btn-tset-refresh-qr').addEventListener('click', buildDispatchQR);
    $('btn-tset-save-local').addEventListener('click', () => {
      try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(readDraftConfig())); $('tset-notice').textContent = '💾 已儲存設定至本機。'; } catch (_) {}
    });
    $('btn-tset-copy-url').addEventListener('click', async () => {
      if (!dispatchReady) return;
      try { await navigator.clipboard.writeText($('tset-dispatch-url').value); showToast('✅ 已複製學生派卷網址！'); }
      catch (_) { $('tset-dispatch-url').select(); showToast('已選取網址，請手動複製。'); }
    });
    $('btn-tset-element-names').addEventListener('click', () => {
      SQUADS.forEach((sq, i) => { state.draftNames[i] = sq.name; });
      renderTsetRoster();
      scheduleDispatchRefresh();
    });
    $('btn-tset-default-names').addEventListener('click', () => {
      for (let i = 0; i < 6; i++) state.draftNames[i] = `第 ${i + 1} 組`;
      renderTsetRoster();
      scheduleDispatchRefresh();
    });
    ['tset-mode', 'tset-team-count', 'tset-solo-armor'].forEach((id) => $(id).addEventListener('change', () => {
      toggleSoloFields();
      renderTsetRoster();
      scheduleDispatchRefresh();
    }));
    $('tset-solo-qcount').addEventListener('change', () => {
      const isCustom = $('tset-solo-qcount').value === 'CUSTOM';
      $('tset-solo-qcount-custom').classList.toggle('hidden', !isCustom);
      if (isCustom) $('tset-solo-qcount-custom').focus();
      scheduleDispatchRefresh();
    });
    $('tset-solo-qcount-custom').addEventListener('input', scheduleDispatchRefresh);
    ['tset-rounds', 'tset-energy-step', 'tset-qtime', 'tset-lock-timer', 'tset-raid', 'tset-events', 'tset-duty-text', 'tset-unit-select']
      .forEach((id) => $(id).addEventListener('change', scheduleDispatchRefresh));
    $('btn-tset-end-lesson').addEventListener('click', async () => {
      if (!state.teams.length) { showToast('尚未開始對戰。'); return; }
      if (await showConfirm('結束本堂並結算？', '將保留所有戰隊成績與錯題戰報，並進入頒獎台。')) {
        $('teacher-settings-modal').classList.add('hidden');
        finishGame();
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
      if (loaded.length) {
        state.uploadedQuestions = loaded;
        const sel = $('tset-unit-select');
        if (!Array.from(sel.options).some((o) => o.value === 'UPLOADED')) sel.add(new Option(`📂 自訂題庫 (${loaded.length} 題)`, 'UPLOADED'), 0);
        sel.value = 'UPLOADED';
        $('tset-notice').textContent = `✅ 已匯入 ${loaded.length} 題自訂題庫，套用並開新局即可使用。`;
      } else {
        showToast('⚠️ 無法解析 JSON 題庫。');
      }
    });

    // 彈指首領題 Modal
    $('btn-snap-reroll').addEventListener('click', loadSnapQuestion);
    $('btn-snap-close').addEventListener('click', () => {
      if (chargeCancelFn) { chargeCancelFn(); chargeCancelFn = null; }
      $('snap-modal').classList.add('hidden');
    });

    // 戰報與結算 Modal
    ['btn-open-report', 'btn-finale-report'].forEach((id) => $(id).addEventListener('click', () => openReportModal()));
    ['btn-close-report', 'btn-report-close-bottom'].forEach((id) => $(id).addEventListener('click', () => $('report-modal').classList.add('hidden')));
    $('btn-report-save').addEventListener('click', () => { saveSnapshot(); showToast('💾 已保存本機快照！'); });
    $('btn-report-csv').addEventListener('click', () => exportCsv(state.chosenReport || state.lastReport));
    $('btn-report-txt').addEventListener('click', () => exportTxt(state.chosenReport || state.lastReport));
    $('btn-report-a4').addEventListener('click', () => printA4(state.chosenReport || state.lastReport));
    $('btn-report-retry-mistakes').addEventListener('click', startRetryMistakes);
    $('btn-retry-next').addEventListener('click', () => { state.retryIndex++; renderRetryStep(); });
    $('btn-report-submit-selected').addEventListener('click', () => {
      const report = state.chosenReport || state.lastReport;
      const row = report?.rows.find((r) => String(r.id) === String($('report-score-team').value));
      if (row) submitScoreRow(row, report.mode !== 'solo');
    });
    $('btn-report-show-history').addEventListener('click', () => {
      const list = readJson(REPORTS_KEY, []);
      if (!list.length) { showToast('尚無歷史戰報。'); return; }
      const sel = $('report-history-select');
      sel.innerHTML = list.map((r) => `<option value="${r.id}">${new Date(r.updatedAt).toLocaleString('zh-TW')}｜${escapeHtml(r.unitTitle)}</option>`).join('');
      $('report-history-label').classList.remove('hidden');
      sel.onchange = () => {
        const hit = list.find((x) => x.id === sel.value);
        if (hit) openReportModal(hit);
      };
    });
    $('btn-finale-submit').addEventListener('click', () => {
      const report = state.lastReport || buildReport('試煉結算', true);
      if (report.rows[0]) submitScoreRow(report.rows[0], report.mode !== 'solo');
    });
    $('btn-finale-again').addEventListener('click', () => launchGame(state.config.mode));

    // 鍵盤快捷鍵
    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
      if (e.key === 'Escape') {
        document.body.classList.remove('reading');
        $('btn-zoom-q').textContent = '🔍 放大';
        return;
      }
      if (e.code === 'Space' && (state.phase === 'playing' || state.phase === 'explain') && !toolsOpen()) {
        e.preventDefault();
        togglePause();
        return;
      }
      if (e.code === 'Enter' && state.phase === 'explain' && !toolsOpen() && !state.paused) {
        e.preventDefault();
        advanceTurn();
        return;
      }
      if (state.paused || toolsOpen() || state.phase !== 'playing') return;
      const key = e.key.toUpperCase();
      if (/^[A-D1-4]$/.test(key)) {
        const idx = 'ABCD'.includes(key) ? 'ABCD'.indexOf(key) : Number(key) - 1;
        document.querySelectorAll('#options-grid .opt-btn')[idx]?.click();
      }
    });

    document.addEventListener('click', () => {
      document.querySelectorAll('.adjust-pop').forEach((el) => el.remove());
    });
  }

  function applyStudentLocks() {
    if (isTeacherPreview) return;
    $('setup-back-lobby').classList.add('hidden');
    if (urlMode === 'solo') $('btn-launch-team').classList.add('hidden');
    else if (urlMode === 'projector' || urlMode === 'group-tablet') $('btn-launch-solo').classList.add('hidden');
  }

  // ---------- 啟動 ----------
  window.addEventListener('DOMContentLoaded', async () => {
    bindEvents();
    const manifestPromise = loadManifest();

    if (isTeacherPreview) {
      if (window.BioGameSuite && typeof window.BioGameSuite.showLogin === 'function') {
        window.BioGameSuite.showLogin({
          theme: 'fantasy', gameIcon: '🧤', gameTitle: GAME_TITLE, hideUnit: false,
          onStart: () => { updateUnitBadges(); }
        });
      }
      await manifestPromise;
      updateUnitBadges();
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
        theme: 'fantasy', gameIcon: '🧤', gameTitle: GAME_TITLE, hideUnit: false,
        onStart: async (student) => {
          await manifestPromise;
          const clsDisp = String(student.class || '').replace(/^七([甲乙丙])$/, '7$1');
          const badge = $('setup-student-badge');
          badge.textContent = `🎒 ${clsDisp} · ${student.seat} ${student.name}`;
          badge.classList.remove('hidden');
          updateUnitBadges();
        }
      });
    }
    await manifestPromise;
  });
})();

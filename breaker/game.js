/**
 * 生物晶核破壁戰：無限分裂球海 — 核心遊戲邏輯引擎 (game.js)
 * 100% 遵循專案 01（大廳一 bio-games）共用題庫與外殼沙盒隔離標準：
 *  - 動態載入 ../questions/manifest.json（翰林／康軒／南一）＋ 25 題內建精選生物題備援
 *  - 支援 ?unit= / ?file= / ?qcount= / ?mode= / ?timer=off / ?preview=teacher / ?student=1
 *  - 接聽 biogame:start 唯一入口（開局前完全凍結不偷跑），完賽呼叫 showScoreSubmitModal
 *  - 答題子彈時間保護（0.18x + 底部安全網）➔ 答對瞬間 ×3 球海大分裂＋6.5s 狂熱破壁＋連發補球
 *  - Roguelike 超能武裝三選一、空白鍵教師暫停、Top 3 錯題覆盤戰報
 */
(function () {
  'use strict';

  const GAME_TITLE = '💠 生物晶核破壁戰：無限分裂球海';
  const GAME_ID = 'breaker';
  const QUESTION_TIME_SEC = 20;
  const FEVER_DURATION_SEC = 6.5;
  const DEFAULT_Q_COUNT = 10;

  // ==========================================================================
  // 1. 內建精選快問快答生物題庫（25 題，涵蓋七年級核心單元，供 FAST_DEFAULT / 離線備援）
  // ==========================================================================
  const FAST_BIOLOGY_QUESTIONS = [
    { question: '使用複式顯微鏡觀察洋蔥表皮細胞時，若視野太暗，應該優先調整哪一個構造？', options: ['光圈或反光鏡', '粗調節輪', '細調節輪', '旋轉盤'], answer: 0, difficulty: '易', explanation: '光圈與反光鏡負責控制進入視野的光量；調節輪則是用來調整焦距清晰度。' },
    { question: '植物細胞與動物細胞相比，植物細胞通常「多出」哪一組構造？', options: ['細胞壁、葉綠體', '細胞膜、粒線體', '細胞核、液泡', '粒線體、核糖體'], answer: 0, difficulty: '易', explanation: '細胞壁與葉綠體是植物細胞常見的特色構造，動物細胞沒有細胞壁與葉綠體。' },
    { question: '細胞中負責進行呼吸作用、產生能量供給生命活動的胞器是？', options: ['粒線體', '葉綠體', '液泡', '細胞壁'], answer: 0, difficulty: '易', explanation: '粒線體被稱為細胞的「發電廠」，透過呼吸作用分解養分產生能量。' },
    { question: '將紅血球放入清水中，紅血球最終會發生什麼現象？', options: ['吸水膨脹甚至破裂', '失水萎縮皺縮', '完全沒有變化', '長出細胞壁保護'], answer: 0, difficulty: '中', explanation: '清水濃度低於紅血球內部，水會由滲透作用大量進入紅血球，因動物細胞無細胞壁，最終會脹破。' },
    { question: '酵素（酶）的化學成分主要屬於哪一類養分？', options: ['蛋白質', '醣類', '脂質', '維生素'], answer: 0, difficulty: '易', explanation: '絕大多數酵素由蛋白質構成，因此高溫或強酸強鹼會破壞其結構並使其永久失去活性。' },
    { question: '人體口腔中的唾液澱粉酶，最適合在什麼酸鹼環境下發揮作用？', options: ['中性附近', '強酸性', '強鹼性', '沸水中'], answer: 0, difficulty: '易', explanation: '唾液澱粉酶在中性（約 pH 7）與接近人體體溫（37°C）下活性最佳。' },
    { question: '光合作用的第一階段（光反應）主要是利用太陽能做什麼？', options: ['分解水並釋放氧氣', '直接合成澱粉', '吸收土壤中的礦物質', '將葡萄糖轉為脂肪'], answer: 0, difficulty: '中', explanation: '光反應在葉綠體中吸收光能將水分解，釋放氧氣並產生能量供碳反應使用。' },
    { question: '植物體內負責將根部吸收的水分與礦物質向上運輸的構造是？', options: ['木質部', '韌皮部', '氣孔', '葉肉'], answer: 0, difficulty: '易', explanation: '木質部負責「由下往上」運輸水分與礦物質；韌皮部則負責雙向運輸養分。' },
    { question: '人體消化系統中，同時具有「消化」與「吸收養分」主要功能的器官是？', options: ['小腸', '胃', '食道', '大腸'], answer: 0, difficulty: '易', explanation: '小腸內有腸腺並接收胰液與膽汁，且內壁具絨毛大幅增加吸收面積，是消化吸收最主要的場所。' },
    { question: '膽汁由哪一個器官製造，並儲存在哪裡？', options: ['肝臟製造、膽囊儲存', '膽囊製造、肝臟儲存', '胰臟製造、小腸儲存', '胃腺製造、膽囊儲存'], answer: 0, difficulty: '中', explanation: '膽汁由肝臟分泌後送往膽囊濃縮儲存，進食脂質時排入小腸將脂肪乳化成小油滴。' },
    { question: '人體心臟的四個腔室中，肌肉壁最厚、負責將充氧血送往全身的是？', options: ['左心室', '右心室', '左心房', '右心房'], answer: 0, difficulty: '中', explanation: '左心室必須將血液壓送至主動脈並流遍全身，需要最大的推動壓力，因此心室壁最厚。' },
    { question: '下列哪一種血球具有細胞核，並能進行吞噬作用以抵禦病菌？', options: ['白血球', '成熟紅血球', '血小板', '血漿'], answer: 0, difficulty: '易', explanation: '人體白血球具有細胞核且能變形穿透微血管壁，負責吞噬入侵病原體與免疫防衛。' },
    { question: '人體呼吸時，氣體在肺泡與微血管之間進行交換的原理是？', options: ['擴散作用', '滲透作用', '主動運輸', '酵素催化'], answer: 0, difficulty: '易', explanation: '氧氣與二氧化碳皆由高濃度處往低濃度處進行自由擴散，完成肺部氣體交換。' },
    { question: '「手碰到燙杯子立刻縮回」這類不經大腦意識的快速反應，其控制中樞位於？', options: ['脊髓', '大腦', '小腦', '腦幹'], answer: 0, difficulty: '易', explanation: '四肢的反射動作由脊髓直接下令完成，能縮短反應時間、保護身體減少傷害。' },
    { question: '維持人體呼吸、心跳與吞嚥等基本生命現象的中樞，位於腦部的哪個位置？', options: ['腦幹', '大腦', '小腦', '脊髓'], answer: 0, difficulty: '易', explanation: '腦幹被稱為「生命中樞」，控制心跳、呼吸頻率、血壓與反射如打噴嚏等。' },
    { question: '當人體血糖濃度過高時，胰島會分泌哪一種激素來降低血糖？', options: ['胰島素', '升糖素', '腎上腺素', '甲狀腺素'], answer: 0, difficulty: '易', explanation: '胰島素促進細胞吸收葡萄糖並轉存為肝糖，使血糖濃度降回正常範圍。' },
    { question: '下列哪一組生理反應屬於人體「天熱時」的體溫恆定調節？', options: ['流汗增加、皮膚微血管擴張', '顫抖產熱、血管收縮', '停止排汗、食慾大增', '心跳減慢、豎毛肌收縮'], answer: 0, difficulty: '中', explanation: '環境炎熱時，皮膚微血管擴張加速散熱，並透過汗液蒸發帶走大量熱量。' },
    { question: '生物體行減數分裂後，產生的配子染色體數目會變成原來的多少？', options: ['一半（1n）', '維持不變（2n）', '變成兩倍（4n）', '變成四倍（8n）'], answer: 0, difficulty: '中', explanation: '減數分裂經一次複製、兩次連續分裂，使配子染色體減半，受精後才能維持物種染色體數目恆定。' },
    { question: '若人類捲舌（A）對不捲舌（a）為顯性，Aa × Aa 的子代出現不捲舌（aa）的機率是？', options: ['1/4（25%）', '1/2（50%）', '3/4（75%）', '0%'], answer: 0, difficulty: '中', explanation: '依棋盤方格法，Aa × Aa 產生 AA：Aa：aa ＝ 1：2：1，故隱性不捲舌 aa 佔 1/4。' },
    { question: '下列哪一種生殖方式產生的後代，最能保留親代優良性狀且幾乎沒有變異？', options: ['植物的營養器官繁殖（如扦插）', '人類的有性生殖', '開花植物的異花授粉', '兩棲類的體外受精'], answer: 0, difficulty: '易', explanation: '無性生殖不經過配子結合，後代遺傳物質幾乎與親代完全相同。' },
    { question: '生物學家在研究「光線是否影響豆芽生長」時，實驗組與對照組唯一的差異應為？', options: ['是否有光照（操作變因）', '澆水量多寡', '土壤種類', '豆芽的品種'], answer: 0, difficulty: '易', explanation: '科學實驗須維持「控制變因」相同，僅改變欲測試的唯一「操作變因（光照）」。' },
    { question: '接種疫苗後能讓身體產生專一性免疫力，這屬於哪一種防禦機制？', options: ['第三道防線（專一性防禦）', '第一道防線（皮膜屏障）', '發炎反應', '白血球吞噬'], answer: 0, difficulty: '中', explanation: '疫苗讓免疫系統認識病原體抗原並產生抗體與記憶細胞，屬於第三道專一性防禦。' },
    { question: '人體排出體內代謝廢物「尿素」最主要的器官是？', options: ['腎臟', '肝臟', '肺臟', '心臟'], answer: 0, difficulty: '易', explanation: '肝臟將有毒的氨轉變為尿素，再由腎臟過濾形成尿液排出體外。' },
    { question: '植物葉片表皮上的氣孔，是由哪一種細胞控制其張開與關閉？', options: ['保衛細胞', '表皮細胞', '導管細胞', '葉肉細胞'], answer: 0, difficulty: '易', explanation: '一對含葉綠體的腎形保衛細胞透過吸水膨脹與失水萎縮來調節氣孔開閉。' },
    { question: '生態系中能直接利用太陽能或化學能製造養分，提供其他生物能量來源的是？', options: ['生產者', '初級消費者', '次級消費者', '分解者'], answer: 0, difficulty: '易', explanation: '生產者（如綠色植物、藻類）行光合作用將太陽能轉化為化學能，是食物鏈的起點。' }
  ];

  // ==========================================================================
  // 2. Roguelike 超能武裝清單（可疊加 Lv.1 ~ Lv.3）
  // ==========================================================================
  const ARSENAL_CATALOG = [
    { id: 'split', icon: '🔵', name: '無限分裂風暴', tag: '球海流', desc: '每次答對額外多分裂能量球，儲備連發球 +2！', maxLv: 3 },
    { id: 'plasma', icon: '🔥', name: '貫穿電漿', tag: '破壁流', desc: '球體放大並燃燒金焰，撞碎晶磚不反彈直接碾壓貫穿！', maxLv: 3 },
    { id: 'wide', icon: '🧲', name: '超寬磁力盾', tag: '操控流', desc: '懸浮磁力盾大幅加寬，輕鬆接住高速球海與掉落膠囊！', maxLv: 3 },
    { id: 'laser', icon: '⚡', name: '雙管雷射', tag: '火力流', desc: '狂熱期間磁力盾兩翼自動向上連射脈衝光束！', maxLv: 3 },
    { id: 'vortex', icon: '🌀', name: '引力蟲洞漩渦', tag: '連鎖流', desc: '於晶陣核心展開引力場，將飛過的晶球吸回瘋狂連撞！', maxLv: 3 },
    { id: 'net', icon: '🛡️', name: '奈米反彈底網', tag: '防護流', desc: '鋪設底部防護光網自動彈回漏球，並回復 1 顆心核＋護盾！', maxLv: 3 }
  ];

  // ==========================================================================
  // 3. Web Audio 琉璃五聲音階合成器（零外部大檔）
  // ==========================================================================
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.hitStreak = 0;
      this.lastHitAt = 0;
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
    tone(freq, endFreq, dur, type = 'sine', vol = 0.14, delay = 0) {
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
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
    playBrickHit(destroyed) {
      const now = performance.now();
      if (now - this.lastHitAt < 55) return;
      if (now - this.lastHitAt > 900) this.hitStreak = 0;
      this.lastHitAt = now;
      if (destroyed) this.hitStreak = Math.min(this.hitStreak + 1, 10);
      const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];
      const f = scale[this.hitStreak % scale.length];
      this.tone(f, destroyed ? f * 1.15 : f * 0.96, destroyed ? 0.12 : 0.06, destroyed ? 'triangle' : 'sine', destroyed ? 0.09 : 0.04);
    }
    playBurst() {
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
        this.tone(f, f * 1.04, 0.22, 'triangle', 0.14, i * 0.045);
      });
    }
    playPortal() {
      if(performance.now()<(this.portalUntil||0))return;
      this.portalUntil=performance.now()+120;
      this.tone(360, 1120, 0.14, 'sine', 0.08, 0);
    }
    playWrong(blocked) {
      if (blocked) {
        this.tone(660, 880, 0.18, 'sine', 0.14, 0);
      } else {
        this.tone(240, 120, 0.25, 'sawtooth', 0.1, 0);
        this.tone(180, 95, 0.26, 'triangle', 0.09, 0.08);
      }
    }
    playWaveClear() {
      [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
        this.tone(f, f, 0.24, 'triangle', 0.14, i * 0.065);
      });
    }
    playUpgrade() {
      [587.33, 783.99, 1046.5, 1174.66].forEach((f, i) => {
        this.tone(f, f * 1.02, 0.2, 'sine', 0.14, i * 0.055);
      });
    }
    playVictory() {
      [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51].forEach((f, i) => {
        this.tone(f, f, 0.28, 'triangle', 0.15, i * 0.09);
      });
    }
  }

  // ==========================================================================
  // 4. 網址參數解析與核心狀態
  // ==========================================================================
  const urlParams = new URLSearchParams(window.location.search);
  const urlUnit = urlParams.get('unit') || urlParams.get('file') || '';
  const urlQCount = parseInt(urlParams.get('qcount') || '', 10);
  const isTeacherPreview = urlParams.get('preview') === 'teacher' && urlParams.get('student') !== '1';
  const isLockedDispatch = !isTeacherPreview && (!!urlUnit || urlParams.get('student') === '1');
  const timerOff = urlParams.get('timer') === 'off';

  const sfx = new SoundEngine();
  let renderer = null;
  let manifestUnits = [];
  let currentUnitFile = urlUnit || 'FAST_DEFAULT';
  let currentUnitTitle = '精選快問快答';
  let targetQCount = Number.isFinite(urlQCount) && urlQCount >= 3 && urlQCount <= 50 ? urlQCount : DEFAULT_Q_COUNT;
  const cachedUnitPools = new Map();

  const el = (id) => document.getElementById(id);

  let state = {
    started: false,
    finished: false,
    paused: false,
    phase: 'idle', // idle | quiz | fever | explain | draft
    pool: [],
    questions: [],
    qIndex: 0,
    totalQ: DEFAULT_Q_COUNT,
    hearts: 3,
    maxHearts: 4,
    shieldCharges: 0,
    combo: 0,
    maxCombo: 0,
    score: 0,
    firstTryCorrect: 0,
    brokenBricks: 0,
    maxBalls: 1,
    reserveBalls: 0,
    arsenal: {},
    draftsShown: 0,
    correctSinceDraft: 0,
    mistakes: [],
    startTimeMs: 0,
    pausedAccumMs: 0,
    pauseStartMs: 0,
    qTimerLeft: QUESTION_TIME_SEC,
    qTimerInterval: null,
    feverLeft: 0,
    feverInterval: null,
    ackTimer: null,
    hudSyncInterval: null,
    isBonusMode: false
  };

  // ==========================================================================
  // 5. 共用工具函式
  // ==========================================================================
  function clampCount(val) {
    const n = parseInt(val, 10);
    if (!Number.isFinite(n)) return DEFAULT_Q_COUNT;
    return Math.max(3, Math.min(50, n));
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
    return String(raw || '')
      .replace(/^.*\//, '')
      .replace(/\.json$/i, '')
      .replace(/^bio\d+_/i, '')
      .replace(/_/g, ' ')
      .trim();
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/"/g, '&quot;');
  }

  function formatDuration(ms) {
    const totalSec = Math.max(1, Math.round(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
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
          : '請複習本單元的課本核心概念，再次確認正確選項原因！'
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

  // ==========================================================================
  // 6. 共用題庫載入（../questions/manifest.json）
  // ==========================================================================
  async function loadManifestUnits() {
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
      if (el('lockedUnitBadge')) el('lockedUnitBadge').textContent = `🎯 ${currentUnitTitle}`;
      if (el('lockedCountBadge')) el('lockedCountBadge').textContent = `📝 共 ${targetQCount} 題`;
      if (el('briefingLockedText')) {
        el('briefingLockedText').textContent = `🎯 本局指定：${currentUnitTitle}（共 ${targetQCount} 題${timerOff ? ' · 不限時友善模式' : ''}）— 專心答題引爆最高球海！`;
      }
    } else {
      unlocked?.classList.remove('hidden');
      locked?.classList.add('hidden');
      setupBox?.classList.remove('hidden');
      lockedNote?.classList.add('hidden');
      backBtn?.classList.remove('hidden');
    }

    if (timerOff) el('timerWrap')?.classList.add('hidden');
    else el('timerWrap')?.classList.remove('hidden');
  }

  async function fetchUnitPool(file) {
    if (!file || file === 'FAST_DEFAULT') return sanitizeQuestions(FAST_BIOLOGY_QUESTIONS);
    if (cachedUnitPools.has(file)) return cachedUnitPools.get(file);
    try {
      const res = await fetch(`../questions/${file}`);
      if (!res.ok) throw new Error('unit load failed');
      const data = await res.json();
      const rawList = Array.isArray(data) ? data : (data.questions || []);
      const valid = sanitizeQuestions(rawList);
      if (valid.length > 0) {
        cachedUnitPools.set(file, valid);
        return valid;
      }
    } catch (_) {}
    return sanitizeQuestions(FAST_BIOLOGY_QUESTIONS);
  }

  // ==========================================================================
  // 7. 遊戲流程：讀題（子彈時間）⇄ 狂熱破壁（分裂球海）⇄ 三選一強化
  // ==========================================================================
  async function prepareAndStartGame(opts = {}) {
    const isBonus = !!opts.bonus;
    state.isBonusMode = isBonus;
    sfx.unlock();

    const pool = await fetchUnitPool(currentUnitFile);
    state.pool = pool;

    let desiredCount = isBonus ? 10 : targetQCount;
    let sourceList = pool.slice();
    if (isBonus) {
      const hardFirst = sourceList.filter((q) => q.difficulty === '難' || q.difficulty === '中');
      const rest = sourceList.filter((q) => !(q.difficulty === '難' || q.difficulty === '中'));
      sourceList = [...shuffle(hardFirst), ...shuffle(rest)];
    } else {
      sourceList = shuffle(sourceList);
    }

    const finalCount = Math.min(desiredCount, sourceList.length);
    state.questions = sourceList.slice(0, finalCount).map(shuffleQuestionOptions);
    state.totalQ = state.questions.length;
    state.plan = planFor(state.totalQ);
    state.bossCount = state.kills = 0;
    state.boss = false;
    state.pendingAnswer = null;
    state.qIndex = 0;
    state.hearts = 3;
    state.shieldCharges = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.score = 0;
    state.firstTryCorrect = 0;
    state.returns = state.recovered = state.retryIndex = state.endMs = 0;
    state.tier = 1;
    el('returnCount').textContent = '0';
    el('missionEnd').classList.remove('active');
    state.brokenBricks = 0;
    state.maxBalls = 1;
    state.reserveBalls = 0;
    state.arsenal = isBonus ? { split: 1, plasma: 1 } : {};
    state.lab=false;
    state.draftsShown = 0;
    state.correctSinceDraft = 0;
    state.mistakes = [];
    state.started = true;
    state.finished = false;
    state.paused = false;
    state.pausedAccumMs = 0;
    state.startTimeMs = Date.now();

    stopAllTimers();
    renderer.resetAll();
    renderer.syncArsenal(state.arsenal, state.shieldCharges);
    renderer.setPaused(false);

    if (state.hudSyncInterval) clearInterval(state.hudSyncInterval);
    state.hudSyncInterval = setInterval(syncLiveStats, 120);

    showWaveBanner(renderer.getWaveMeta().banner);
    renderArsenalBar();
    updateHUD();
    enterQuizRound();
  }

  function showWaveBanner(text) {
    const banner = el('waveBanner');
    if (!banner || !text) return;
    banner.textContent = text;
    banner.classList.add('show');
    clearTimeout(banner._t);
    banner._t = setTimeout(() => banner.classList.remove('show'), 2100);
  }

  function syncLiveStats() {
    if (!renderer || state.paused || state.finished) return;
    const liveBalls = renderer.getLiveBallCount();
    if (liveBalls > state.maxBalls) state.maxBalls = liveBalls;
    el('ballCountBadge').textContent = `晶球 ×${liveBalls}`;
    el('ballsMaxDisplay').textContent = `${state.maxBalls} 顆`;
    if (state.phase === 'fever') {
      el('feverLiveBalls').textContent = String(liveBalls);
      el('feverBrokenBricks').textContent = String(state.brokenBricks);
      el('feverLeftBricks').textContent = String(renderer.getRemainingBricksCount());
      el('reserveCountText').textContent = String(state.reserveBalls);
      el('btnLaunchReserve').disabled = state.reserveBalls <= 0;
    }
  }

  function updateHUD() {
    const qNum = Math.min(state.qIndex + 1, state.totalQ);
    el('qProgressBadge').textContent = `第 ${qNum} / ${state.totalQ} 題`;
    el('heartsDisplay').textContent = '💎'.repeat(Math.max(0, state.hearts)) + (state.shieldCharges > 0 ? `🛡️×${state.shieldCharges}` : '');
    el('comboDisplay').textContent = `×${state.combo}`;
    el('scoreDisplay').textContent = state.score.toLocaleString();
    el('waveNameBadge').textContent = renderer ? renderer.getWaveMeta().name : '';
    syncLiveStats();
  }

  function renderArsenalBar() {
    const wrap = el('arsenalSlots');
    const owned = ARSENAL_CATALOG.filter((a) => (state.arsenal[a.id] || 0) > 0);
    if (!owned.length) {
      wrap.innerHTML = '<span class="arsenal-empty">每答對 2 題，可選一次強化</span>';
      return;
    }
    wrap.innerHTML = owned.map((a) => `<span class="arsenal-pill">${weaponMark(a.id)} ${a.name.slice(0,4)} <span class="lv">Lv.${state.arsenal[a.id]}</span></span>`).join('');
  }

  function stopAllTimers() {
    if (state.qTimerInterval) { clearInterval(state.qTimerInterval); state.qTimerInterval = null; }
    if (state.feverInterval) { clearInterval(state.feverInterval); state.feverInterval = null; }
    if (state.ackTimer) { clearInterval(state.ackTimer); state.ackTimer = null; }
  }

  function enterQuizRound() {
    if (state.qIndex >= state.totalQ) {
      startDebrief();
      return;
    }
    stopAllTimers();
    state.phase = 'quiz';
    document.querySelector('.fever-badge').textContent='左右滑動接球';
    if(el("lab"))el("lab").disabled=false;
    renderer.setMode({ fever: false, timeScale: 0.18, safeNet: true });

    el('quizPanel').classList.remove('hidden');
    el('feverPanel').classList.add('hidden');
    el('feverOverlayTag').classList.add('hidden');
    el('readingShieldTag').classList.remove('hidden');

    const q = state.questions[state.qIndex];
    const num = state.qIndex + 1;
    el('qNumberBadge').textContent = `第 ${num} / ${state.totalQ} 題`;
    el('qDiffBadge').textContent = q.difficulty || '中';
    el('qPowerHint').textContent = state.combo >= 2
      ? `🔥 連擊 ×${state.combo}　留意題目問的是「正確」還是「錯誤」。`
      : '先找題目關鍵詞，再選答案。';
    if (isBossTurn()) el('qNumberBadge').textContent += '　魔王戰';
    el('questionText').textContent = q.question;
    el('statusFeedback').textContent = '';
    el('statusFeedback').className = 'status-feedback';

    const letters = ['A', 'B', 'C', 'D'];
    const grid = el('optionsGrid');
    grid.innerHTML = '';
    q.options.forEach((optText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.dataset.idx = String(idx);
      btn.innerHTML = `<span class="opt-letter">${letters[idx]}</span><span class="opt-text">${escapeHtml(optText)}</span>`;
      btn.addEventListener('click', () => handleAnswer(idx));
      grid.appendChild(btn);
    });

    updateHUD();
    startQuestionTimer();
  }

  function startQuestionTimer() {
    if (timerOff || state.finished) return;
    state.qTimerLeft = QUESTION_TIME_SEC;
    renderQTimer();
    state.qTimerInterval = setInterval(() => {
      if (state.paused || state.phase !== 'quiz' || state.finished) return;
      state.qTimerLeft = Math.max(0, state.qTimerLeft - 0.25);
      renderQTimer();
      if (state.qTimerLeft <= 0) {
        clearInterval(state.qTimerInterval);
        state.qTimerInterval = null;
        handleAnswer(-1);
      }
    }, 250);
  }

  function renderQTimer() {
    const wrap = el('timerWrap');
    const txt = el('timerText');
    const bar = el('timerBarFill');
    const ceil = Math.ceil(state.qTimerLeft);
    txt.textContent = `${ceil}s`;
    bar.style.width = `${(state.qTimerLeft / QUESTION_TIME_SEC) * 100}%`;
    wrap.classList.toggle('urgent', ceil <= 5);
  }

  function afterFeedback(action) {
    state.phase = 'feedback';
    if(el("lab"))el("lab").disabled=true;
    state.pendingAnswer = action;
    function advance() {
      if (state.pendingAnswer !== action || state.finished || state.phase !== 'feedback') return;
      if (state.paused) { setTimeout(advance,100); return; }
      state.pendingAnswer = null;
      action();
    }
    setTimeout(advance,420);
  }

  function handleAnswer(selectedIdx) {
    if (!state.started || state.finished || state.paused || state.phase !== 'quiz') return;
    if (state.qTimerInterval) { clearInterval(state.qTimerInterval); state.qTimerInterval = null; }
    sfx.unlock();

    const q = state.questions[state.qIndex];
    const isCorrect = selectedIdx === q.answer;
    const buttons = Array.from(el('optionsGrid').querySelectorAll('.opt-btn'));
    buttons.forEach((b, idx) => {
      b.disabled = true;
      if (idx === q.answer) b.classList.add('is-correct');
      else if (idx === selectedIdx && !isCorrect) b.classList.add('is-wrong');
      else b.classList.add('is-dim');
    });

    const fb = el('statusFeedback');
    if (isCorrect) {
      state.firstTryCorrect++;
      state.combo++;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.correctSinceDraft++;
      const speedBonus = timerOff ? 35 : Math.round((state.qTimerLeft / QUESTION_TIME_SEC) * 60);
      state.score += 120 + speedBonus + state.combo * 25;
      fb.textContent = `✅ 答對！啟動晶球分裂（連擊 ×${state.combo}）！`;
      fb.className = 'status-feedback is-good';
      sfx.playBurst();
      updateHUD();

      afterFeedback(enterFeverPhase);
    } else {
      state.combo = 0;
      const letters = ['A', 'B', 'C', 'D'];
      state.mistakes.push({
        qNum: state.qIndex + 1,
        priority: (selectedIdx === -1 ? 4 : 0) + ({'易':3,'基礎':3,'中':2}[q.difficulty] || 1),
        question: q.question,
        correctOption: `${letters[q.answer]}. ${q.options[q.answer]}`,
        explanation: q.explanation
      });

      let blocked = false;
      if (state.shieldCharges > 0) {
        state.shieldCharges--;
        blocked = true;
        fb.textContent = '🛡️ 護盾擋下失誤！先看觀念解析再繼續破壁。';
      } else {
        state.hearts = Math.max(0, state.hearts - 1);
        if (state.hearts === 0) {
          // 備用能量重啟：絕不中斷作答，確保每位學生都完成全卷計分
          state.hearts = 2;
          fb.textContent = '⚡ 備用能量重啟！心核補回 2 顆，快閱讀解析！';
        } else {
          fb.textContent = selectedIdx === -1 ? '⏰ 思考逾時！來看看正確觀念。' : '❌ 答錯了！先閱讀生醫觀念急救站。';
        }
      }
      fb.className = 'status-feedback is-bad';
      sfx.playWrong(blocked);
      updateHUD();

      afterFeedback(() => openExplanationModal(q, blocked));
    }
  }

  function enterFeverPhase(missed = false) {
    state.phase = 'fever';
    state.boss = isBossTurn();
    if (state.boss) {
      state.bossCount++;
      renderer.bossHP = 10 + 3*state.bossCount + Math.min(4,state.plan.stages) + Math.floor(renderer.getLiveBallCount()/5);
      renderer.loadWave(4);
      el('waveBanner').classList.remove('show');
    }
    const bonus = Math.min(3, Math.floor(state.combo/2));
    const splitLv = state.arsenal.split || 0;
    state.reserveBalls += 3 + splitLv * 2 + bonus;
    renderer.setMode({ fever: true, timeScale: 1 + .025*(state.plan.top-3), safeNet: false });
    const nextTier = state.plan.goals.filter(goal => goal <= state.firstTryCorrect).length;
    const evolved = nextTier > state.tier;
    state.tier = nextTier;
    const shield = shieldNames[nextTier];
    if (!missed) renderer.triggerSplitBurst(splitLv, nextTier, evolved);
    else renderer.spawnFanFromPaddle(6);
    if (bonus) {
      renderer.spawnFanFromPaddle(bonus);
      renderer.buffs.wideTimer = Math.max(renderer.buffs.wideTimer || 0, 1.5 + bonus*.5);
      renderer._refreshPaddleWidth();
    }
    const badge = document.querySelector('.fever-badge');
    badge.textContent = state.boss ? '魔王戰 ' + state.bossCount + ' / ' + state.plan.stages + '　擊破晶核' : '答對了！左右滑動接球';
    el('feverPanel').classList.toggle('bossRound',state.boss);
    const count = renderer.getLiveBallCount();
    state.maxBalls = Math.max(state.maxBalls, count);
    el('feverOverlayTag').textContent = (missed ? '支援晶球　' : '分裂瞬間　') + count + ' 顆';
    el('feverOverlayTag').dataset.tier = nextTier;
    el('evoTrack').dataset.tier = nextTier;
    el('evoTrack').textContent = 'Lv.' + nextTier + ' ' + shield + '　' + (nextTier === state.plan.top ? '本局最高階' :
      '再答對 ' + (state.plan.goals[nextTier] - state.firstTryCorrect) + ' 題解鎖' + shieldNames[nextTier+1]) +
      (bonus ? '　連擊 +' + bonus + ' 球 · 短暫寬盾' : '');
    if (evolved) {
      showWaveBanner('累積答對 ' + state.firstTryCorrect + ' 題　' + shield + ' 進化完成！');
      sfx.playUpgrade();
    }
    el('btnNextQuestionNow').textContent = state.qIndex + 1 < state.totalQ ? '下一題 →' :
      state.mistakes.length ? '錯題重挑 →' : '查看成就 →';

    el('quizPanel').classList.add('hidden');
    el('feverPanel').classList.remove('hidden');
    el('feverOverlayTag').classList.remove('hidden');
    el('readingShieldTag').classList.add('hidden');

    state.feverLeft = FEVER_DURATION_SEC;
    renderFeverTimer();
    syncLiveStats();

    if (state.feverInterval) clearInterval(state.feverInterval);
    state.feverInterval = setInterval(() => {
      if (state.paused || state.phase !== 'fever' || state.finished) return;
      state.feverLeft = Math.max(0, state.feverLeft - 0.1);
      renderFeverTimer();
      if (state.feverLeft <= 0) {
        finishFeverAndAdvance();
      }
    }, 100);
  }

  function renderFeverTimer() {
    el('feverTimeText').textContent = `${state.feverLeft.toFixed(1)}s`;
    el('feverBarFill').style.width = `${(state.feverLeft / FEVER_DURATION_SEC) * 100}%`;
  }

  function launchReserveVolley() {
    if (state.phase !== 'fever' || state.reserveBalls <= 0 || state.paused || state.finished) return;
    sfx.unlock();
    const fireCount = Math.min(3, state.reserveBalls);
    state.reserveBalls -= fireCount;
    renderer.spawnFanFromPaddle(fireCount);
    sfx.playBurst();
    syncLiveStats();
  }

  function finishFeverAndAdvance() {
    if (state.phase !== 'fever' || state.paused) return;
    el('feverPanel').classList.add('hidden');
    el('feverOverlayTag').classList.add('hidden');
    if (state.feverInterval) { clearInterval(state.feverInterval); state.feverInterval = null; }
    if(state.lab){
      state.lab=false;
      renderer.balls.length=0;renderer.spawnInitialBall();
      renderer.shieldTier=state.tier||1;
      renderer.loadWave(0);
      enterQuizRound();return;
    }
    if (state.boss) {
      state.boss = false;
      renderer.loadWave(state.bossCount % 4);
    }
    state.qIndex++;
    // 每兩次首答正確獲得一次武裝選擇。
    const canDraft = state.qIndex < state.totalQ && state.draftsShown < state.plan.drafts && state.correctSinceDraft >= 2;
    if (canDraft) {
      state.correctSinceDraft = 0;
      state.draftsShown++;
      openPowerDraftModal();
    } else {
      enterQuizRound();
    }
  }

  function openPowerDraftModal() {
    state.phase = 'draft';
    renderer.setMode({ fever: false, timeScale: 0.12, safeNet: true });
    el('feverOverlayTag').classList.add('hidden');

    const available = ARSENAL_CATALOG.filter((a) => (state.arsenal[a.id] || 0) < a.maxLv);
    const picks = shuffle(available).slice(0,3);
    if(!picks.length){
      enterQuizRound();
      showWaveBanner('全武裝已達 Lv.3');
      return;
    }
    const grid = el('draftGrid');
    grid.dataset.count=picks.length;
    grid.innerHTML = '';

    picks.forEach((item) => {
      const nextLv = Math.min(item.maxLv, (state.arsenal[item.id] || 0) + 1);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'upgrade-card';
      card.dataset.weapon=item.id;
      card.dataset.level=nextLv;
      card.innerHTML = `
        <span class="upgrade-tag">${item.tag}</span>
        <div class="upgrade-icon">${weaponMark(item.id)}</div>
        <div class="upgrade-name">${item.name}</div>
        <div class="upgrade-lv">${nextLv === 1 ? '✨ 全新解鎖 Lv.1' : `⬆️ 升級至 Lv.${nextLv}`}</div>
        <div class="upgrade-desc">${item.desc}</div>
      `;
      card.addEventListener('click', () => {
        sfx.unlock();
        sfx.playUpgrade();
        state.arsenal[item.id] = nextLv;
        if (item.id === 'net') {
          state.hearts = Math.min(state.maxHearts, state.hearts + 1);
          state.shieldCharges++;
        }
        renderer.syncArsenal(state.arsenal, state.shieldCharges);
        renderArsenalBar();
        updateHUD();
        el('powerDraftModal').classList.remove('active');
        enterQuizRound();
        showWaveBanner(item.name+'　Lv.'+nextLv+' 已裝備');
      });
      grid.appendChild(card);
    });

    el('powerDraftModal').classList.add('active');
  }

  function openExplanationModal(q, blocked) {
    state.phase = 'explain';
    const letters = ['A', 'B', 'C', 'D'];
    el('expStatusBadge').textContent = blocked ? '🛡️ 護盾成功格擋！觀念急救站' : '🩹 能量受阻！生醫觀念急救站';
    el('expQuestionRecap').textContent = q.question;
    el('expCorrectAnswer').textContent = `${letters[q.answer]}. ${q.options[q.answer]}`;
    el('expExplanationText').textContent = q.explanation;

    const btn = el('btnAckExplanation');
    let wait = 2;
    btn.disabled = true;
    btn.textContent = `⏳ 請先閱讀解析 (${wait}s)…`;
    el('explanationModal').classList.add('active');

    if (state.ackTimer) clearInterval(state.ackTimer);
    state.ackTimer = setInterval(() => {
      if (state.paused) return;
      wait--;
      if (wait <= 0) {
        clearInterval(state.ackTimer);
        state.ackTimer = null;
        btn.disabled = false;
        btn.textContent = '✅ 我懂了，繼續破壁 ➜';
      } else {
        btn.textContent = `⏳ 請先閱讀解析 (${wait}s)…`;
      }
    }, 1000);
  }

  // ==========================================================================
  // 8. 破壁戰報與外殼結算（ScoreSubmitModal 沙盒隔離對接）
  // ==========================================================================
  function populateReportModal(showReplay) {
    const acc = state.totalQ > 0 ? Math.round((state.firstTryCorrect / state.totalQ) * 100) : 0;
    const elapsedMs = state.endMs || (state.startTimeMs ? Date.now() - state.startTimeMs - state.pausedAccumMs : 1000);
    el('reportSummaryGrid').innerHTML = `
      <div class="report-stat"><div class="rk">答題正確率</div><div class="rv">${acc}%</div></div>
      <div class="report-stat"><div class="rk">最高分裂球海</div><div class="rv">🌀 ${state.maxBalls} 顆</div></div>
      <div class="report-stat"><div class="rk">擊碎琉璃晶磚</div><div class="rv">💠 ${state.brokenBricks} 塊</div></div>
      <div class="report-stat"><div class="rk">挑戰耗時</div><div class="rv">${formatDuration(elapsedMs)}</div></div>
    `;

    const owned = ARSENAL_CATALOG.filter((a) => (state.arsenal[a.id] || 0) > 0);
    el('reportArsenalList').innerHTML = owned.length
      ? owned.map((a) => `<span class="arsenal-pill">${a.icon} ${a.name} <span class="lv">Lv.${state.arsenal[a.id]}</span></span>`).join('')
      : '<span class="arsenal-empty">尚未解鎖超能武裝</span>';

    const mList = el('reportMistakesList');
    if (state.mistakes.length === 0) {
      mList.innerHTML = '<div class="all-clear-note">🎉 全數答對！零失誤完美破壁，生醫晶核大師就是你！</div>';
    } else {
      mList.innerHTML = state.mistakes.slice(0, 3).map((m, i) => `
        <div class="mistake-item">
          <div class="mq">錯題 ${i + 1}（第 ${m.qNum} 題）：${escapeHtml(m.question)}</div>
          <div class="ma">✅ 正確答案：${escapeHtml(m.correctOption)}</div>
          <div class="me">💡 ${escapeHtml(m.explanation)}</div>
        </div>
      `).join('');
    }
    el('btnReplayFromReport').classList.toggle('hidden', !showReplay);
  }

  const shieldNames = ['', '磁力盾', '紫晶盾', '日冕盾', '熾焰盾', '雷霆盾', '極光神盾'];
  function planFor(n) {
    const stages = Math.max(1, Math.floor(n/5));
    const top = Math.min(6, stages+2);
    const goals = Array.from({length:top}, (_,i)=> Math.ceil(i * Math.ceil(n*.8)/(top-1)));
    return {goals, top, stages, drafts:Math.min(8,Math.floor(n*.4)), retries:Math.min(5, stages+1)};
  }
  function isBossTurn() {
    return (state.qIndex+1)%5 === 0 || state.totalQ < 5 && state.qIndex+1 === state.totalQ;
  }

  function startDebrief() {
    stopAllTimers();
    clearInterval(state.hudSyncInterval);
    state.endMs = Date.now() - state.startTimeMs - state.pausedAccumMs;
    state.retryList = [...state.mistakes].sort((a,b)=>b.priority-a.priority).slice(0,state.plan.retries);
    state.phase = 'retry';
    renderer.setPaused(true);
    el('missionEnd').classList.add('active');
    renderRetry();
  }

  function renderRetry() {
    const item = state.retryList[state.retryIndex];
    const grid = el('retryOptions'), next = el('endNext'), feedback = el('endFeedback');
    grid.replaceChildren();
    feedback.replaceChildren();
    next.classList.add('hidden');
    if (!item) {
      state.phase = 'awards';
      const pct = Math.round(100 * state.firstTryCorrect / state.totalQ);
      const knowledge = state.firstTryCorrect === state.totalQ ? '全題精通' : pct >= 80 ? '觀念達人' : '生物探索者';
      const skill = state.returns >= 15 ? '神盾大師' : state.returns >= 5 ? '接球高手' : '磁盾新秀';
      el('endLabel').textContent = 'BIO LAB　/　雙成就戰報';
      el('endTitle').textContent = shieldNames[state.tier] + '　最高連對 ' + state.maxCombo + ' 題';
      feedback.innerHTML = `<div class="medals">
        <article>生物知識<strong>${knowledge}</strong>首答 ${state.firstTryCorrect} / ${state.totalQ} 題 · ${pct}%</article>
        <article>破壁操作<strong>${skill}</strong>狂熱接球 ${state.returns} 次 · 碎磚 ${state.brokenBricks} 塊</article></div>
        <p>${state.retryList.length ? '重挑答對 ' + state.recovered + ' / ' + state.retryList.length + ' 題' : '首答全對，無需重挑'}。成績只採計首答。</p>
        <p>魔王擊破 ${state.kills} / ${state.bossCount}　武裝強化 ${state.draftsShown} 次　首答錯題 ${state.mistakes.length} 題</p>
        <p>下局目標　${state.firstTryCorrect === state.totalQ ? '再拿一次全對' : state.tier < state.plan.top ? '累積答對 ' + state.plan.goals[state.tier] + ' 題解鎖' + shieldNames[state.tier+1] : '挑戰連對 ' + (state.maxCombo+1) + ' 題'}，接球 ${state.returns < 5 ? 5 : state.returns < 15 ? 15 : state.returns + 1} 次。</p>`;
      next.textContent = '前往結算 →';
      next.classList.remove('hidden');
      next.onclick = () => {
        el('missionEnd').classList.remove('active');
        finishGame();
      };
    } else {
      const q = shuffleQuestionOptions(state.questions[item.qNum - 1]);
      el('endLabel').textContent = '錯題重挑　' + (state.retryIndex + 1) + ' / ' + state.retryList.length + '　不限時 · 不改首答分數';
      el('endTitle').textContent = q.question;
      let answered = false;
      q.options.forEach((option,i) => {
        const button = document.createElement('button');
        button.className = 'opt-btn';
        button.innerHTML = '<span class="opt-letter">' + 'ABCD'[i] + '</span><span>' + escapeHtml(option) + '</span>';
        grid.append(button);
        button.onclick = () => {
          if (answered) return;
          answered = true;
          for (const b of grid.children) b.disabled = true;
          grid.children[q.answer].classList.add('is-correct');
          const ok = i === q.answer;
          if (ok) { state.recovered++; sfx.playUpgrade(); }
          else button.classList.add('is-wrong');
          feedback.textContent = (ok ? '答對了！' : '再看一次，正確答案是「' + q.options[q.answer] + '」。') + ' ' + q.explanation;
          next.textContent = state.retryIndex + 1 === state.retryList.length ? '查看雙成就 →' : '下一題 →';
          next.classList.remove('hidden');
          next.focus();
        };
      });
      next.onclick = () => { if (answered) { state.retryIndex++; renderRetry(); } };
    }
    el('endTitle').focus();
    el('endTitle').parentElement.scrollTop = 0;
  }

  function finishGame() {
    if (state.finished) return;
    state.finished = true;
    state.phase = 'finished';
    stopAllTimers();
    if (state.hudSyncInterval) { clearInterval(state.hudSyncInterval); state.hudSyncInterval = null; }
    renderer.setPaused(true);
    sfx.playVictory();

    const accuracyPct = state.totalQ > 0 ? Math.round((state.firstTryCorrect / state.totalQ) * 100) : 0;
    const elapsedMs = state.endMs;
    const durationStr = formatDuration(elapsedMs);
    const errorCount = state.mistakes.length;
    const keywords = errorCount === 0
      ? '全對無錯題'
      : state.mistakes.slice(0, 3).map((m) => `第${m.qNum}題`).join('、');

    populateReportModal(true);

    if (typeof window.showScoreSubmitModal === 'function') {
      window.showScoreSubmitModal({
        theme: 'scifi',
        gameTitle: GAME_TITLE,
        gameId: GAME_ID,
        score: accuracyPct,
        scoreDisplay: `${accuracyPct} 分（🌀 ${state.maxBalls} 球海 · 💠 ${state.brokenBricks} 碎磚）`,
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

  // ==========================================================================
  // 9. 教師暫停、控制項同步與事件綁定
  // ==========================================================================
  function togglePause() {
    if (state.phase === 'retry' || state.phase === 'awards') return;
    if (!state.started || state.finished) return;
    state.paused = !state.paused;
    renderer.setPaused(state.paused);
    const modal = el('teacherPauseModal');
    if (state.paused) {
      state.pauseStartMs = Date.now();
      modal.classList.add('active');
    } else {
      if (state.pauseStartMs) {
        state.pausedAccumMs += Date.now() - state.pauseStartMs;
        state.pauseStartMs = 0;
      }
      modal.classList.remove('active');
    }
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
    const plan = planFor(targetQCount);
    el('briefingScaleHint').textContent = '最高 ' + plan.top + ' 階 · ' + shieldNames[plan.top] + '　武裝最多 ' + plan.drafts + ' 次　魔王 ' + plan.stages + ' 戰　重挑最多 ' + plan.retries + ' 題';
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
      if (el('qProgressBadge')) el('qProgressBadge').textContent = `🎯 第 1 / ${targetQCount} 題`;
      if (el('qNumberBadge')) el('qNumberBadge').textContent = `第 1 / ${targetQCount} 題`;
    }
  }

  const weaponPaths={
    split:'M24 41V24M24 30L9 16M24 30L39 16M24 6l5 6-5 6-5-6ZM4 10l5-5 5 5-5 5ZM34 10l5-5 5 5-5 5Z',
    plasma:'M28 4L9 27H22L19 44L40 19H26ZM5 34L13 34M34 11H43',
    wide:'M5 18L24 12L43 18L37 30L24 36L11 30ZM5 18L24 24L43 18M24 24V36',
    laser:'M12 4V26M36 4V26M8 24H16V38H8ZM32 24H40V38H32ZM16 32H32M24 24V10',
    vortex:'M40 12C17 -7 -6 28 17 40C39 51 55 15 29 13C9 10 10 35 25 32C36 31 30 18 24 24',
    net:'M6 10L24 5L42 10Q42 32 24 43Q6 32 6 10ZM9 17H39M12 28H36M24 6V41M15 9L19 36M33 9L29 36'
  };
  function weaponMark(id){
    return '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="'+weaponPaths[id]+'"/></svg>';
  }

  // Preview-only sandbox. Always return to the current unanswered question.
  function addLab(){
    const menu=document.createElement('select');
    menu.id='lab';menu.ariaLabel='教師試玩場景';
    ['試玩','蜂巢','螺旋','星軌','風洞','魔王','球海','武裝'].forEach(t=>menu.add(new Option(t)));
    document.querySelector('.hud-actions').prepend(menu);
    menu.onchange=()=>{
      const i=menu.selectedIndex;menu.selectedIndex=0;menu.blur();
      if(!i||state.phase!=='quiz'||state.paused||state.finished)return;
      stopAllTimers();
      menu.disabled=true;
      if(i===7){openPowerDraftModal();return}
      if(i===5)renderer.bossHP=18;
      renderer.loadWave((i-1)%5);
      state.lab=true;
      el('waveBanner').classList.remove('show');
      state.reserveBalls=6;
      renderer.shieldTier=i;
      renderer.setMode({fever:true,timeScale:1,safeNet:false});
      renderer.balls.length=0;
      renderer.spawnFanFromPaddle(i===6?19:i===5?15:5);
      renderer.triggerSplitBurst(0,i,true);
      el('quizPanel').classList.add('hidden');
      el('readingShieldTag').classList.add('hidden');
      el('feverPanel').classList.remove('hidden');
      el('feverPanel').classList.toggle('bossRound',i===5);
      document.querySelector('.fever-badge').textContent='教師試玩 · '+menu.options[i].text;
      el('evoTrack').textContent='Lv.'+i+' '+shieldNames[i];
      el('btnNextQuestionNow').textContent='返回題目';
      state.phase='fever';
      state.feverLeft=FEVER_DURATION_SEC;
      renderFeverTimer();syncLiveStats();
      state.feverInterval=setInterval(()=>{
        if(state.paused)return;
        state.feverLeft=Math.max(0,state.feverLeft-.1);renderFeverTimer();
        if(!state.feverLeft)finishFeverAndAdvance();
      },100);
    };
  }


  function bindEvents() {
    el('btnLaunchGame').addEventListener('click', () => {
      sfx.unlock();
      el('briefingModal').classList.remove('active');
      el('btnCloseBriefing').classList.remove('hidden');
      prepareAndStartGame({ bonus: false });
    });
    el('btnCloseBriefing').addEventListener('click', () => {
      el('briefingModal').classList.remove('active');
    });

    el('btnLaunchReserve').addEventListener('click', launchReserveVolley);
    el('btnNextQuestionNow').addEventListener('click', () => {
      if (state.phase === 'fever') finishFeverAndAdvance();
    });

    el('btnAckExplanation').addEventListener('click', () => {
      el('explanationModal').classList.remove('active');
      if (isBossTurn()) { enterFeverPhase(true); return; }
      state.qIndex++;
      enterQuizRound();
    });

    el('briefingUnitSelect').addEventListener('change', (e) => {
      currentUnitFile = e.target.value;
      if (el('unitSelect')) el('unitSelect').value = currentUnitFile;
      const found = manifestUnits.find((u) => u.file === currentUnitFile);
      currentUnitTitle = found ? found.label : cleanTitle(currentUnitFile);
    });
    el('briefingQCountSelect').addEventListener('change', (e) => applyCountSelection(e.target.value, el('briefingCustomQCount')));
    el('briefingCustomQCount').addEventListener('input', (e) => { targetQCount = clampCount(e.target.value); syncCountControlsUI(); });

    el('unitSelect').addEventListener('change', (e) => {
      if (isLockedDispatch) return;
      currentUnitFile = e.target.value;
      if (el('briefingUnitSelect')) el('briefingUnitSelect').value = currentUnitFile;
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
      if (state.phase === 'retry' || state.phase === 'awards') return;
      if (e.code === 'Space' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) {
        if (state.started && !state.finished) {
          e.preventDefault();
          togglePause();
        }
      }
    });
  }

  // 接聽大廳一統一外殼登入完成事件（教師預覽亦由此唯一入口啟動）
  window.addEventListener('biogame:start', async (e) => {
    const detail = (e && e.detail) ? e.detail : {};
    if (detail.isTeacherPreview) {
      if(isTeacherPreview && urlParams.get("lab")==="1" && !el("lab"))addLab();
      el('studentBadge').textContent = '教師預覽 · 不登錄成績';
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
    renderer = new window.PrismBreakerRenderer(el('breakerCanvas'), {
      onReturn: () => { if (state.phase === 'fever') { state.returns++; el('returnCount').textContent = state.returns; } },
      onBrickHit: (br, destroyed) => {
        if (!state.started || state.finished) return;
        if (br.type === 'boss') {
          document.querySelector('.fever-badge').textContent = destroyed ? '魔王擊破！' : (state.lab?'試玩魔王':'魔王戰 ' + state.bossCount) + '　HP ' + br.hp + '/' + br.maxHp;
          if (destroyed) { state.kills++; sfx.playUpgrade(); }
        }
        if (destroyed) {
          state.brokenBricks++;
          state.score += br.type === 'boss' ? 300 : (br.type === 'atp' ? 40 : (br.type === 'catalyst' ? 50 : 20));
          el('scoreDisplay').textContent = state.score.toLocaleString();
        } else {
          state.score += 10;
          el("scoreDisplay").textContent=state.score.toLocaleString();
        }
        sfx.playBrickHit(destroyed);
      },
      onWaveClear: (clearedIdx) => {
        if (!state.started || state.finished) return;
        if (state.boss || state.lab) return;
        const wave = renderer.bricks;
        state.score += 250;
        el('scoreDisplay').textContent = state.score.toLocaleString();
        sfx.playWaveClear();
        setTimeout(() => {
          if (state.finished || state.endMs || wave !== renderer.bricks) return;
          renderer.loadWave((clearedIdx + 1)%4);
          el('waveNameBadge').textContent = renderer.getWaveMeta().name;
          showWaveBanner(`🎉 全清 +250！${renderer.getWaveMeta().banner}`);
        }, 480);
      },
      onCapsuleCatch: (capType) => {
        if (!state.started || state.finished) return;
        state.score += 60;
        el('scoreDisplay').textContent = state.score.toLocaleString();
        sfx.playUpgrade();
        if (capType.id === 'net') {
          state.shieldCharges = Math.min(3, state.shieldCharges + 1);
          updateHUD();
        }
      },
      onPortalWarp: () => {
        if (state.started && !state.finished) sfx.playPortal();
      },
      onOverflowBonus: () => {
        if (!state.started || state.finished) return;
        state.score += 35;
        el('scoreDisplay').textContent = state.score.toLocaleString();
      },
      onCanvasShoot: () => launchReserveVolley(),
      onLaserFire: () => {
        if (state.started && !state.finished) sfx.tone(980, 520, 0.05, 'square', 0.03);
      },
      onWaveLoaded: (meta) => {
        if (el('waveNameBadge')) el('waveNameBadge').textContent = meta.name;
      }
    });


    // Reserve room for long prompts without resizing the playfield mid-volley.
    const deck=document.querySelector('.deck-card');
    const fitQuiz=()=>{
      const fixed=deck.offsetHeight+el('hudHeader').offsetHeight+el('hudHeader').offsetTop+48;
      el('appShell').style.setProperty('--quiz-room', Math.max(142,innerHeight-fixed)+'px');
    };
    const layoutObserver=new ResizeObserver(fitQuiz);
    layoutObserver.observe(deck);
    layoutObserver.observe(el('hudHeader'));
    window.addEventListener('resize',fitQuiz);
    fitQuiz();
    bindEvents();
    await loadManifestUnits();
    syncCountControlsUI();
  });
})();



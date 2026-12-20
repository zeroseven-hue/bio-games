/**
 * 卡皮巴拉 Go：生物戰力遠征隊 — 核心遊戲邏輯引擎 (game.js)
 * 整合：
 *  - 共用題庫動態載入 (../questions/manifest.json) ＋ 25 題內建精選生物題備援
 *  - 支援自訂題數 (5/8/10/12/15/20/25 或 3~50 題)，自動縮放坐騎進化與 Boss 節奏
 *  - 雙機制融合：答題暴漲戰力撞飛怪群 ＋ Roguelike 豚門秘技三選一
 *  - 大廳一 score-submit-modal.js 沙盒隔離對接 (nature 主題首尾一致)
 *  - 空白鍵教師緊急暫停、防偷抄選項洗牌、不倒翁公平作答、Top 3 錯題覆盤戰報
 */
(function () {
  'use strict';

  const GAME_TITLE = '🦫 卡皮巴拉 Go：生物戰力遠征隊';
  const GAME_ID = 'capybara';
  const QUESTION_TIME_SEC = 20;
  const DEFAULT_Q_COUNT = 10;

  // ==========================================================================
  // 1. 內建精選快問快答生物題庫 (25 題，涵蓋七年級核心單元，供 FAST_DEFAULT / 離線備援)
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
  // 2. Roguelike 豚門秘技清單 (可疊加升級 Lv.1 ~ Lv.3)
  // ==========================================================================
  const SKILL_CATALOG = [
    { id: 'dagger', icon: '🗡️', name: '疾風飛刀流', tag: '連射流', powerBonus: 0.25, desc: '每次出擊連射翠綠飛刀，戰力加成 +25%！', maxLv: 3 },
    { id: 'lightning', icon: '⚡', name: '連鎖狂雷術', tag: '全體流', powerBonus: 0.30, desc: '降下金色狂雷轟炸所有怪物，戰力加成 +30%！', maxLv: 3 },
    { id: 'fireball', icon: '🔥', name: '爆裂火球印', tag: '重砲流', powerBonus: 0.35, desc: '召喚隕石火球轟炸敵群，戰力加成 +35%！', maxLv: 3 },
    { id: 'shield', icon: '🛡️', name: '森靈翡翠盾', tag: '生存流', powerBonus: 0.14, desc: '獲得 1 層免扣血護盾（可擋失誤）並回復 1 顆心核！', maxLv: 3 },
    { id: 'tangerine', icon: '🍊', name: '頭頂橘子禪意', tag: '暴擊流', powerBonus: 0.20, desc: '頭頂發光幸運橘子！暴擊率大提升，暴擊戰力 ×1.8！', maxLv: 3 },
    { id: 'frog', icon: '🐸', name: '青蛙王子助陣', tag: '夥伴流', powerBonus: 0.22, desc: '召喚皇冠青蛙夥伴陪跑，每回合吐出泡泡彈助戰！', maxLv: 3 }
  ];

  // ==========================================================================
  // 3. 坐騎進化與怪物陣容設定
  // ==========================================================================
  const MOUNTS = [
    null,
    { level: 1, icon: '🐷', name: '斑點衝鋒小豬', badge: '🐷 斑點衝鋒小豬 Lv.1' },
    { level: 2, icon: '🐊', name: '翡翠重裝鱷', badge: '🐊 翡翠重裝鱷 Lv.2' },
    { level: 3, icon: '🦌✨', name: '森靈聖光幻獸', badge: '🦌✨ 森靈聖光幻獸 Lv.3' }
  ];

  const MONSTER_POOLS = [
    { type: 'golem', name: '晶岩巨像', log: '前方三隻閃亮亮的「晶岩巨像」擋住草地！快答題暴漲戰力撞飛牠們！' },
    { type: 'goblin', name: '叢林哥布林矛兵', log: '樹叢裡跳出一隊「哥布林矛兵」，舉著長矛想搶走你的橘子！' },
    { type: 'shroom', name: '劇毒孢子菇怪', log: '蹦蹦跳跳的「劇毒孢子菇怪」攔路了！答對生物題淨化牠們！' }
  ];

  // ==========================================================================
  // 4. Web Audio 輕量合成音效引擎 (免外部音檔)
  // ==========================================================================
  class SoundEngine {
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
    tone(freq, endFreq, dur, type = 'triangle', vol = 0.16, delay = 0) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
    playCorrect(combo) {
      const base = 523.25 * Math.pow(1.06, Math.min(combo, 6));
      this.tone(base, base * 1.02, 0.14, 'triangle', 0.18, 0);
      this.tone(base * 1.25, base * 1.28, 0.16, 'triangle', 0.17, 0.07);
      this.tone(base * 1.5, base * 1.54, 0.24, 'sine', 0.18, 0.14);
    }
    playSmash() {
      this.tone(180, 62, 0.16, 'square', 0.15, 0);
      this.tone(95, 42, 0.22, 'sawtooth', 0.12, 0.02);
    }
    playWrong(blocked) {
      if (blocked) {
        this.tone(660, 880, 0.18, 'sine', 0.16, 0);
        this.tone(990, 1180, 0.22, 'triangle', 0.14, 0.08);
      } else {
        this.tone(240, 115, 0.26, 'sawtooth', 0.12, 0);
        this.tone(170, 95, 0.28, 'triangle', 0.1, 0.08);
      }
    }
    playSkillPick() {
      [587.33, 783.99, 1046.5].forEach((f, i) => this.tone(f, f * 1.02, 0.18, 'sine', 0.15, i * 0.06));
    }
    playEvolution() {
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => this.tone(f, f * 1.01, 0.28, 'triangle', 0.18, i * 0.075));
    }
    playVictory() {
      [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5].forEach((f, i) => this.tone(f, f, 0.26, 'triangle', 0.16, i * 0.1));
    }
  }

  // ==========================================================================
  // 5. 網址模式解析與狀態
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
  let cachedUnitPools = new Map();

  // 遊戲狀態
  let state = {
    started: false,
    finished: false,
    paused: false,
    busy: false,
    pool: [],
    questions: [],
    qIndex: 0,
    totalQ: DEFAULT_Q_COUNT,
    hearts: 3,
    maxHearts: 4,
    power: 420,
    combo: 0,
    maxCombo: 0,
    score: 0,
    firstTryCorrect: 0,
    mountLevel: 1,
    skills: {},
    shieldCharges: 0,
    draftsShown: 0,
    correctSinceDraft: 0,
    mistakes: [],
    currentWave: [],
    startTimeMs: 0,
    pausedAccumMs: 0,
    pauseStartMs: 0,
    timerLeft: QUESTION_TIME_SEC,
    timerInterval: null,
    ackTimer: null,
    milestones: { evo1: 3, midBoss: 5, evo2: 7, finalBoss: 10 },
    isBonusMode: false
  };

  // DOM 快取
  const el = (id) => document.getElementById(id);

  // ==========================================================================
  // 6. 工具函式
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

  function computeMilestones(n) {
    if (n <= 4) {
      return { evo1: 2, midBoss: -1, evo2: n >= 4 ? 3 : -1, finalBoss: n };
    }
    const evo1 = Math.max(2, Math.floor(n / 3));
    const evo2 = Math.max(evo1 + 1, Math.floor((2 * n) / 3));
    const midBoss = n >= 6 ? Math.floor(n / 2) : -1;
    return {
      evo1,
      midBoss: (midBoss !== evo1 && midBoss !== evo2 && midBoss !== n) ? midBoss : -1,
      evo2: evo2 < n ? evo2 : -1,
      finalBoss: n
    };
  }

  function formatDuration(ms) {
    const totalSec = Math.max(1, Math.round(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function formatScaleHint(n) {
    const ms = computeMilestones(n);
    const parts = [`🗓️ 共 ${n} 天遠征：`];
    if (ms.evo1 > 0) parts.push(`第 ${ms.evo1} 天進化翡翠鱷`);
    if (ms.midBoss > 0) parts.push(`第 ${ms.midBoss} 天中魔王`);
    if (ms.evo2 > 0) parts.push(`第 ${ms.evo2} 天進化聖光幻獸`);
    parts.push(`第 ${ms.finalBoss} 天迎戰極地暴雪魔神！`);
    return parts.join(' ➔ ').replace('： ➔ ', '：');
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
        explanation: (typeof q.explanation === 'string' && q.explanation.trim()) ? q.explanation.trim() : '請複習本單元的課本核心概念，再次確認正確選項原因！'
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
  // 7. 題庫清單與單元載入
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
    } catch (_) {
      // 保留內建精選快問快答備援
    }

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
        el('briefingLockedText').textContent = `🎯 本局指定：${currentUnitTitle}（共 ${targetQCount} 題${timerOff ? ' · 不限時友善模式' : ''}）— 專心闖關衝最高戰力！`;
      }
    } else {
      unlocked?.classList.remove('hidden');
      locked?.classList.add('hidden');
      setupBox?.classList.remove('hidden');
      lockedNote?.classList.add('hidden');
      backBtn?.classList.remove('hidden');
    }

    if (timerOff) {
      el('timerWrap')?.classList.add('hidden');
    } else {
      el('timerWrap')?.classList.remove('hidden');
    }
  }

  async function fetchUnitPool(file) {
    if (!file || file === 'FAST_DEFAULT') {
      return sanitizeQuestions(FAST_BIOLOGY_QUESTIONS);
    }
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

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/"/g, '&quot;');
  }

  // ==========================================================================
  // 8. 遊戲流程與雙機制戰鬥邏輯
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

    // 若單元可用題數不足目標題數，溫和補齊精選備援或上限為現有題數
    const finalCount = Math.min(desiredCount, sourceList.length);
    state.questions = sourceList.slice(0, finalCount).map(shuffleQuestionOptions);
    state.totalQ = state.questions.length;
    state.qIndex = 0;
    state.hearts = 3;
    state.power = 420;
    state.combo = 0;
    state.maxCombo = 0;
    state.score = 0;
    state.firstTryCorrect = 0;
    state.mountLevel = 1;
    state.skills = {};
    state.shieldCharges = 0;
    state.draftsShown = 0;
    state.correctSinceDraft = 0;
    state.mistakes = [];
    state.busy = false;
    state.started = true;
    state.finished = false;
    state.paused = false;
    state.pausedAccumMs = 0;
    state.startTimeMs = Date.now();
    state.milestones = computeMilestones(state.totalQ);

    renderer.setPaused(false);
    renderer.syncSkills(state.skills, state.shieldCharges);
    renderer.setMountLevel(1, false);
    renderer.setHeroPower(state.power, true);

    renderSkillBar();
    renderMilestoneNodes();
    updateHUD();
    showQuestionRound();
  }

  function buildWaveForDay(dayNum) {
    const ms = state.milestones;
    const isFinalBoss = dayNum === ms.finalBoss;
    const isMidBoss = dayNum === ms.midBoss;
    // 敵人戰力維持在玩家當前戰力附近，製造「答對暴漲 → 順利碾壓！」的爽快反差
    const leadRef = Math.max(460, Math.round(state.power * 1.12));

    if (isFinalBoss) {
      return {
        label: '👑 終極魔王戰：極地暴雪魔神降臨！',
        log: '終極魔王「極地暴雪魔神」現身！答對最後一題，讓聖光幻獸轟飛牠！',
        monsters: [
          { type: 'goblin', name: '雪境衛兵', power: Math.round(leadRef * 0.72), isBoss: false },
          { type: 'yeti', name: '極地暴雪魔神', power: Math.round(leadRef * 1.08), isBoss: true },
          { type: 'shroom', name: '霜晶孢子', power: Math.round(leadRef * 0.75), isBoss: false }
        ]
      };
    }

    if (isMidBoss) {
      return {
        label: '⚠️ 中魔王遭遇戰！',
        log: '巨大白熊雪怪擋在草原中央！搭配你的豚門秘技一舉突破吧！',
        monsters: [
          { type: 'golem', name: '晶岩護衛', power: Math.round(leadRef * 0.78), isBoss: false },
          { type: 'yeti', name: '極地冰霜巨怪', power: Math.round(leadRef * 1.02), isBoss: true }
        ]
      };
    }

    const pick = MONSTER_POOLS[(dayNum - 1) % MONSTER_POOLS.length];
    const count = dayNum === 1 ? 3 : (dayNum % 2 === 0 ? 2 : 3);
    const monsters = Array.from({ length: count }, (_, idx) => ({
      type: pick.type,
      name: pick.name,
      power: Math.round((leadRef * (0.86 + idx * 0.08)) / 10) * 10,
      isBoss: false
    }));

    return {
      label: dayNum === 1 ? '🌿 遠征啟程！' : '',
      log: pick.log,
      monsters
    };
  }

  function showWaveBanner(text) {
    const banner = el('waveBanner');
    if (!banner || !text) return;
    banner.textContent = text;
    banner.classList.add('show');
    clearTimeout(banner._t);
    banner._t = setTimeout(() => banner.classList.remove('show'), 1800);
  }

  function showQuestionRound() {
    if (state.qIndex >= state.totalQ) {
      finishExpedition();
      return;
    }

    const q = state.questions[state.qIndex];
    const dayNum = state.qIndex + 1;
    const wave = buildWaveForDay(dayNum);
    state.currentWave = wave.monsters;
    renderer.setEncounter(wave.monsters);
    if (wave.label) showWaveBanner(wave.label);

    el('adventureLogText').textContent = wave.log;
    el('qNumberBadge').textContent = `第 ${dayNum} / ${state.totalQ} 題`;
    el('qDiffBadge').textContent = q.difficulty || '中';
    el('qPowerHint').textContent = dayNum === state.milestones.finalBoss
      ? '👑 終極決戰！答對全體轟飛暴雪魔神！'
      : '答對頭頂戰力飆升並發動坐騎衝鋒！';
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

    state.busy = false;
    updateHUD();
    startQuestionTimer();
  }

  function startQuestionTimer() {
    stopQuestionTimer();
    if (timerOff || state.finished) return;
    state.timerLeft = QUESTION_TIME_SEC;
    renderTimerUI();
    state.timerInterval = setInterval(() => {
      if (state.paused || state.busy || state.finished) return;
      state.timerLeft = Math.max(0, state.timerLeft - 0.25);
      renderTimerUI();
      if (state.timerLeft <= 0) {
        stopQuestionTimer();
        handleAnswer(-1); // 逾時視為未作答錯誤，仍提供解析不卡關
      }
    }, 250);
  }

  function stopQuestionTimer() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
  }

  function renderTimerUI() {
    const wrap = el('timerWrap');
    const txt = el('timerText');
    const bar = el('timerBarFill');
    if (!wrap || !txt || !bar) return;
    const ceil = Math.ceil(state.timerLeft);
    txt.textContent = `${ceil}s`;
    bar.style.width = `${(state.timerLeft / QUESTION_TIME_SEC) * 100}%`;
    wrap.classList.toggle('urgent', ceil <= 5);
  }

  function getSkillBonusMultiplier() {
    let bonus = 0;
    SKILL_CATALOG.forEach((sk) => {
      const lv = state.skills[sk.id] || 0;
      if (lv > 0) bonus += sk.powerBonus * lv;
    });
    return 1 + bonus;
  }

  function handleAnswer(selectedIdx) {
    if (!state.started || state.busy || state.finished || state.paused) return;
    state.busy = true;
    stopQuestionTimer();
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
    const activeSkillIds = Object.keys(state.skills).filter((id) => state.skills[id] > 0);

    if (isCorrect) {
      state.firstTryCorrect++;
      state.combo++;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.correctSinceDraft++;

      const speedBonus = timerOff ? 35 : Math.round((state.timerLeft / QUESTION_TIME_SEC) * 60);
      const tangLv = state.skills.tangerine || 0;
      const critChance = 0.14 + tangLv * 0.18;
      const isCrit = Math.random() < critChance;
      const maxEnemyPower = state.currentWave.reduce((m, e) => Math.max(m, e.power), 480);

      let gain = Math.round((130 + speedBonus + state.combo * 28) * getSkillBonusMultiplier());
      if (isCrit) gain = Math.round(gain * (1.45 + tangLv * 0.18));
      // 保證答對時綠字戰力一定霸氣超越怪群！
      const minNeeded = Math.max(0, maxEnemyPower - state.power + 60);
      gain = Math.max(gain, minNeeded);

      state.power += gain;
      state.score += 100 + speedBonus + state.combo * 20 + (isCrit ? 60 : 0);

      fb.className = 'status-feedback is-good';
      fb.textContent = isCrit
        ? `💥 橘子禪意大暴擊！戰力狂飆 +${gain}，全體撞飛！`
        : `🎉 答對了！戰力暴漲 +${gain}，發動坐騎衝鋒！`;

      sfx.playCorrect(state.combo);
      setTimeout(() => sfx.playSmash(), 360);

      updateHUD(true);

      renderer.playCorrectSequence({
        skillIds: activeSkillIds,
        isCrit,
        powerGain: gain,
        newPower: state.power,
        onComplete: () => afterCorrectAnimation()
      });
    } else {
      state.combo = 0;
      const blockedByShield = state.shieldCharges > 0;
      if (blockedByShield) {
        state.shieldCharges--;
        renderer.syncSkills(state.skills, state.shieldCharges);
        fb.className = 'status-feedback is-good';
        fb.textContent = '🛡️ 森靈翡翠盾發動！幫你擋下這次失誤，未扣除心核！';
      } else {
        state.hearts = Math.max(0, state.hearts - 1);
        if (state.hearts === 0) {
          state.hearts = 1; // 不倒翁公平模式：不踢出測驗，繼續完成全部題目
          fb.className = 'status-feedback is-bad';
          fb.textContent = '🩹 啟動豚門不倒翁模式！別氣餒，補滿 1 顆心核繼續學完所有題目！';
        } else {
          fb.className = 'status-feedback is-bad';
          fb.textContent = selectedIdx === -1
            ? '⏰ 時間到了！來看看這題的生物小知識吧！'
            : '😅 差一點點！撞到怪物盾牌彈回來了，一起看解析補戰力！';
        }
      }

      state.mistakes.push({
        day: state.qIndex + 1,
        question: q.question,
        correctOption: `${['A', 'B', 'C', 'D'][q.answer]}. ${q.options[q.answer]}`,
        explanation: q.explanation
      });

      sfx.playWrong(blockedByShield);
      updateHUD();

      renderer.playWrongSequence({
        blockedByShield,
        onComplete: () => openExplanationModal(q, selectedIdx === -1)
      });
    }
  }

  function afterCorrectAnimation() {
    const completedDay = state.qIndex + 1;
    const isLast = completedDay >= state.totalQ;
    if (isLast) {
      state.qIndex++;
      finishExpedition();
      return;
    }

    // 檢查坐騎進化里程碑
    let evolved = false;
    if (completedDay === state.milestones.evo1 && state.mountLevel < 2) {
      state.mountLevel = 2;
      evolved = true;
    } else if (completedDay === state.milestones.evo2 && state.mountLevel < 3) {
      state.mountLevel = 3;
      evolved = true;
    }

    const proceedAfterEvo = () => {
      // 決定是否觸發 Roguelike 豚門秘技三選一
      const draftGap = state.totalQ <= 14 ? 2 : 3;
      const shouldDraft = state.draftsShown < 6 && (
        state.draftsShown === 0 || state.correctSinceDraft >= draftGap
      );
      if (shouldDraft) {
        state.correctSinceDraft = 0;
        openSkillDraftModal();
      } else {
        advanceToNextDay();
      }
    };

    if (evolved) {
      state.power += state.mountLevel === 2 ? 220 : 380;
      renderer.setHeroPower(state.power, false);
      renderer.setMountLevel(state.mountLevel, true);
      sfx.playEvolution();
      showEvolutionFlash(MOUNTS[state.mountLevel].name);
      updateHUD(true);
      setTimeout(proceedAfterEvo, 1150);
    } else {
      proceedAfterEvo();
    }
  }

  function showEvolutionFlash(mountName) {
    const flash = el('evolutionFlash');
    const txt = el('evoBadgeText');
    if (!flash || !txt) return;
    txt.textContent = `✨ 坐騎進化！${mountName}！`;
    flash.classList.remove('hidden');
    clearTimeout(flash._t);
    flash._t = setTimeout(() => flash.classList.add('hidden'), 1250);
  }

  function openSkillDraftModal() {
    state.draftsShown++;
    const available = SKILL_CATALOG.filter((s) => (state.skills[s.id] || 0) < s.maxLv);
    const pool = available.length >= 3 ? shuffle(available).slice(0, 3) : shuffle(SKILL_CATALOG).slice(0, 3);

    const grid = el('draftGrid');
    grid.innerHTML = '';
    pool.forEach((sk) => {
      const currLv = state.skills[sk.id] || 0;
      const nextLv = Math.min(sk.maxLv, currLv + 1);
      const isNew = currLv === 0;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'skill-choice-card';
      card.innerHTML = `
        <span class="skill-rarity ${isNew ? 'is-new' : ''}">${isNew ? 'NEW! 新秘技' : `升級 Lv.${currLv} ➔ Lv.${nextLv}`}</span>
        <div class="skill-choice-icon">${sk.icon}</div>
        <div class="skill-choice-name">${sk.name}</div>
        <div class="skill-choice-desc">${sk.desc}</div>
        <div class="skill-choice-cta">選擇此秘技 ✨</div>
      `;
      card.addEventListener('click', () => {
        sfx.unlock();
        sfx.playSkillPick();
        state.skills[sk.id] = nextLv;
        if (sk.id === 'shield') {
          state.shieldCharges++;
          state.hearts = Math.min(state.maxHearts, state.hearts + 1);
        }
        state.power += 110;
        renderer.syncSkills(state.skills, state.shieldCharges);
        renderer.setHeroPower(state.power, false);
        renderSkillBar();
        updateHUD(true);
        el('skillDraftModal').classList.remove('active');
        advanceToNextDay();
      });
      grid.appendChild(card);
    });

    el('skillDraftModal').classList.add('active');
  }

  function openExplanationModal(q, timedOut) {
    el('expStatusBadge').textContent = timedOut ? '⏰ 時間到！豚門觀念急救站' : '🩹 戰力受阻！豚門觀念急救站';
    el('expQuestionRecap').textContent = `題目：${q.question}`;
    el('expCorrectAnswer').textContent = `${['A', 'B', 'C', 'D'][q.answer]}. ${q.options[q.answer]}`;
    el('expExplanationText').textContent = q.explanation;

    const btn = el('btnAckExplanation');
    btn.disabled = true;
    let cd = 2;
    btn.textContent = `⏳ 請先閱讀解析 (${cd}s)…`;
    clearInterval(state.ackTimer);
    state.ackTimer = setInterval(() => {
      cd--;
      if (cd <= 0) {
        clearInterval(state.ackTimer);
        btn.disabled = false;
        btn.textContent = '👍 我記住了，繼續遠征！';
      } else {
        btn.textContent = `⏳ 請先閱讀解析 (${cd}s)…`;
      }
    }, 1000);

    el('explanationModal').classList.add('active');
  }

  function advanceToNextDay() {
    state.qIndex++;
    if (state.qIndex >= state.totalQ) {
      finishExpedition();
      return;
    }
    renderer.triggerWaveAdvance(0.55);
    setTimeout(() => showQuestionRound(), 420);
  }

  // ==========================================================================
  // 9. UI 更新
  // ==========================================================================
  function updateHUD(popPower = false) {
    const dayNum = Math.min(state.totalQ, state.qIndex + 1);
    el('dayBadge').textContent = `🗓️ 第 ${dayNum} / ${state.totalQ} 天`;
    el('mountBadge').textContent = MOUNTS[state.mountLevel].badge;
    el('heartsDisplay').textContent = '❤️'.repeat(Math.max(0, state.hearts)) + (state.shieldCharges > 0 ? '🛡️'.repeat(state.shieldCharges) : '');
    el('powerDisplay').textContent = state.power.toLocaleString();
    el('comboDisplay').textContent = `x${state.combo}`;
    el('scoreDisplay').textContent = state.score.toLocaleString();

    if (popPower) {
      const chip = el('powerDisplay').closest('.stat-chip');
      chip.classList.remove('power-pop');
      void chip.offsetWidth;
      chip.classList.add('power-pop');
    }

    const pct = state.totalQ > 0 ? Math.min(100, Math.round((state.qIndex / state.totalQ) * 100)) : 0;
    el('milestoneFill').style.width = `${Math.max(5, pct)}%`;

    // 更新里程碑文字
    const legend = el('milestoneLegend');
    const ms = state.milestones;
    if (state.mountLevel === 1 && ms.evo1 > 0 && dayNum <= ms.evo1) {
      legend.textContent = `距離進化「翡翠重裝鱷」還差 ${ms.evo1 - state.qIndex} 題！`;
    } else if (state.mountLevel === 2 && ms.evo2 > 0 && dayNum <= ms.evo2) {
      legend.textContent = `距離進化「森靈聖光幻獸」還差 ${ms.evo2 - state.qIndex} 題！`;
    } else {
      legend.textContent = `距離「極地暴雪魔神」終極決戰還差 ${Math.max(0, state.totalQ - state.qIndex)} 題！`;
    }

    // 點亮已達成節點
    el('milestoneNodes').querySelectorAll('.m-node').forEach((node) => {
      const d = Number(node.dataset.day);
      node.classList.toggle('reached', state.qIndex >= d);
    });
  }

  function renderMilestoneNodes() {
    const wrap = el('milestoneNodes');
    wrap.innerHTML = '';
    const ms = state.milestones;
    const nodes = [];
    if (ms.evo1 > 0) nodes.push({ day: ms.evo1, icon: '🐊', title: '進化翡翠鱷' });
    if (ms.midBoss > 0) nodes.push({ day: ms.midBoss, icon: '❄️', title: '中魔王' });
    if (ms.evo2 > 0) nodes.push({ day: ms.evo2, icon: '🦌', title: '進化聖光幻獸' });
    nodes.push({ day: ms.finalBoss, icon: '👑', title: '極地暴雪魔神', boss: true });

    nodes.forEach((n) => {
      const div = document.createElement('div');
      div.className = `m-node ${n.boss ? 'boss' : ''}`;
      div.dataset.day = String(n.day);
      div.style.left = `${Math.min(98, Math.max(8, (n.day / state.totalQ) * 100))}%`;
      div.title = `第 ${n.day} 天：${n.title}`;
      div.textContent = n.icon;
      wrap.appendChild(div);
    });
  }

  function renderSkillBar() {
    const wrap = el('skillSlots');
    const entries = SKILL_CATALOG.filter((sk) => (state.skills[sk.id] || 0) > 0);
    if (!entries.length) {
      wrap.innerHTML = '<span class="skill-empty">答對題目即可開啟「秘技三選一」奇遇！</span>';
      return;
    }
    wrap.innerHTML = entries.map((sk) => {
      const lv = state.skills[sk.id];
      return `<span class="skill-pill">${sk.icon} ${sk.name} <span class="lv">Lv.${lv}</span></span>`;
    }).join('');
  }

  // ==========================================================================
  // 10. 戰報、Top 3 錯題覆盤與結算 (ScoreSubmitModal 對接)
  // ==========================================================================
  function populateReportModal(showReplay = false) {
    const accuracyPct = state.totalQ > 0 ? Math.round((state.firstTryCorrect / state.totalQ) * 100) : 0;
    const elapsedMs = Date.now() - state.startTimeMs - state.pausedAccumMs;
    el('reportSummaryGrid').innerHTML = `
      <div class="report-stat"><div class="rk">正確率</div><div class="rv">${accuracyPct}%</div></div>
      <div class="report-stat"><div class="rk">最終戰力</div><div class="rv">⚡ ${state.power.toLocaleString()}</div></div>
      <div class="report-stat"><div class="rk">最高連擊</div><div class="rv">🔥 x${state.maxCombo}</div></div>
      <div class="report-stat"><div class="rk">遠征耗時</div><div class="rv">${formatDuration(state.startTimeMs ? elapsedMs : 1000)}</div></div>
    `;

    const skList = el('reportSkillsList');
    const owned = SKILL_CATALOG.filter((sk) => (state.skills[sk.id] || 0) > 0);
    skList.innerHTML = owned.length
      ? owned.map((sk) => `<span class="skill-pill">${sk.icon} ${sk.name} <span class="lv">Lv.${state.skills[sk.id]}</span></span>`).join('')
      : '<span class="skill-empty">尚未解鎖秘技</span>';

    const mList = el('reportMistakesList');
    if (state.mistakes.length === 0) {
      mList.innerHTML = '<div class="all-clear-note">🎉 全數答對！完美零失誤通關，豚門之神非你莫屬！</div>';
    } else {
      mList.innerHTML = state.mistakes.slice(0, 3).map((m, i) => `
        <div class="mistake-item">
          <div class="mq">錯題 ${i + 1}（第 ${m.day} 天）：${escapeHtml(m.question)}</div>
          <div class="ma">✅ 正確答案：${escapeHtml(m.correctOption)}</div>
          <div class="me">💡 ${escapeHtml(m.explanation)}</div>
        </div>
      `).join('');
    }

    el('btnReplayFromReport').classList.toggle('hidden', !showReplay);
  }

  function finishExpedition() {
    if (state.finished) return;
    state.finished = true;
    state.busy = true;
    stopQuestionTimer();
    renderer.setPaused(true);
    sfx.playVictory();

    const accuracyPct = state.totalQ > 0 ? Math.round((state.firstTryCorrect / state.totalQ) * 100) : 0;
    const elapsedMs = Date.now() - state.startTimeMs - state.pausedAccumMs;
    const durationStr = formatDuration(elapsedMs);
    const errorCount = state.mistakes.length;
    const keywords = errorCount === 0
      ? '全對無錯題'
      : state.mistakes.slice(0, 3).map((m) => `第${m.day}題`).join('、');

    populateReportModal(true);

    if (typeof window.showScoreSubmitModal === 'function') {
      window.showScoreSubmitModal({
        theme: 'nature',
        gameTitle: GAME_TITLE,
        gameId: GAME_ID,
        score: accuracyPct,
        scoreDisplay: `${accuracyPct} 分（⚡ 戰力 ${state.power.toLocaleString()} · ${MOUNTS[state.mountLevel].icon} ${MOUNTS[state.mountLevel].name}）`,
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
  // 11. 教師空白鍵暫停與事件綁定
  // ==========================================================================
  function togglePause() {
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
    el('briefingScaleHint').textContent = formatScaleHint(targetQCount);
  }

  function syncCountControlsUI() {
    const presetValues = ['5', '8', '10', '12', '15', '20', '25'];
    const isPreset = presetValues.includes(String(targetQCount));
    [
      ['qCountSelect', 'customQCountInput'],
      ['briefingQCountSelect', 'briefingCustomQCount']
    ].forEach(([selId, inpId]) => {
      const sel = el(selId);
      const inp = el(inpId);
      if (!sel || !inp) return;
      sel.value = isPreset ? String(targetQCount) : 'custom';
      inp.value = String(targetQCount);
      inp.classList.toggle('hidden', isPreset);
    });
  }

  function bindEvents() {
    // 簡報頁按鈕
    el('btnLaunchExpedition').addEventListener('click', () => {
      sfx.unlock();
      el('briefingModal').classList.remove('active');
      el('btnCloseBriefing').classList.remove('hidden');
      prepareAndStartGame({ bonus: false });
    });
    el('btnCloseBriefing').addEventListener('click', () => {
      el('briefingModal').classList.remove('active');
    });

    // 簡報頁題庫與題數選擇
    el('briefingUnitSelect').addEventListener('change', (e) => {
      currentUnitFile = e.target.value;
      if (el('unitSelect')) el('unitSelect').value = currentUnitFile;
      const found = manifestUnits.find((u) => u.file === currentUnitFile);
      currentUnitTitle = found ? found.label : cleanTitle(currentUnitFile);
    });
    el('briefingQCountSelect').addEventListener('change', (e) => {
      applyCountSelection(e.target.value, el('briefingCustomQCount'));
    });
    el('briefingCustomQCount').addEventListener('input', (e) => {
      targetQCount = clampCount(e.target.value);
      syncCountControlsUI();
      el('briefingScaleHint').textContent = formatScaleHint(targetQCount);
    });

    // HUD 題庫與題數即時切換
    el('unitSelect').addEventListener('change', (e) => {
      if (isLockedDispatch) return;
      currentUnitFile = e.target.value;
      if (el('briefingUnitSelect')) el('briefingUnitSelect').value = currentUnitFile;
      const found = manifestUnits.find((u) => u.file === currentUnitFile);
      currentUnitTitle = found ? found.label : cleanTitle(currentUnitFile);
      if (state.started && !state.finished) {
        prepareAndStartGame({ bonus: false });
      }
    });
    el('qCountSelect').addEventListener('change', (e) => {
      if (isLockedDispatch) return;
      applyCountSelection(e.target.value, el('customQCountInput'));
      if (state.started && !state.finished && e.target.value !== 'custom') {
        prepareAndStartGame({ bonus: false });
      }
    });
    el('customQCountInput').addEventListener('change', (e) => {
      if (isLockedDispatch) return;
      targetQCount = clampCount(e.target.value);
      syncCountControlsUI();
      if (state.started && !state.finished) {
        prepareAndStartGame({ bonus: false });
      }
    });

    // 解析急救站確定鈕
    el('btnAckExplanation').addEventListener('click', () => {
      el('explanationModal').classList.remove('active');
      advanceToNextDay();
    });

    // 工具列按鈕
    el('btnHelp').addEventListener('click', () => {
      el('btnCloseBriefing').classList.toggle('hidden', !state.started);
      el('briefingModal').classList.add('active');
    });
    el('btnReport').addEventListener('click', () => {
      populateReportModal(state.finished);
      el('reportModal').classList.add('active');
    });
    el('btnCloseReport').addEventListener('click', () => {
      el('reportModal').classList.remove('active');
    });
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

    // 空白鍵教師暫停（避免干擾輸入框）
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) {
        if (state.started && !state.finished) {
          e.preventDefault();
          togglePause();
        }
      }
    });
  }

  // 接聽大廳一統一外殼登入完成事件（教師預覽亦由此觸發）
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

    // 若學生在登入彈窗自行選了單元（非 URL 派卷），同步採用該單元
    if (!urlUnit && detail.unit && detail.unit !== currentUnitFile) {
      currentUnitFile = detail.unit;
      syncUnitSelects();
    }

    await loadManifestUnits();
    syncCountControlsUI();
    el('briefingScaleHint').textContent = formatScaleHint(targetQCount);
    el('briefingModal').classList.add('active');
  });

  // 初始化渲染器（登入前畫面安靜待機，不偷跑倒數或音效）
  window.addEventListener('DOMContentLoaded', async () => {
    renderer = new window.CapyRenderer(el('battleCanvas'));
    renderer.setEncounter(MONSTER_POOLS.slice(0, 3).map((m, i) => ({
      type: i === 0 ? 'golem' : (i === 1 ? 'golem' : 'golem'),
      power: 500,
      name: '晶岩巨像',
      isBoss: false
    })));
    bindEvents();
    await loadManifestUnits();
    syncCountControlsUI();
    el('briefingScaleHint').textContent = formatScaleHint(targetQCount);
  });
})();

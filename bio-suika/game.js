/**
 * 合成大生物：微觀演化培養皿 (Bio-Suika) — 核心遊戲主邏輯引擎 (game.js)
 * 遵循專案 01（大廳一 bio-games）共用題庫與外殼沙盒隔離標準：
 *  - 動態載入 ../questions/manifest.json ＋ 25 題國中生物精選快問快答備援
 *  - 支援 ?unit= / ?file= / ?qcount= / ?timer=off / ?preview=teacher / ?student=1
 *  - 接聽 biogame:start 唯一入口（開局前完全凍結），完賽呼叫 showScoreSubmitModal
 *  - 答對跨區飛球噴射 2 顆球、8 秒快答 +1 顆、3 連擊萬能幹細胞球＋超音波充能、5 連擊黃金雙倍潮
 *  - 滿溢自動「離心減壓」不中斷答題、空白鍵教師暫停、Top 3 錯題重練覆盤＋雙成就勳章
 */
(function () {
  'use strict';

  const GAME_TITLE = '🐳 合成大生物：微觀演化培養皿';
  const GAME_ID = 'bio-suika';
  const QUESTION_TIME_NORMAL = 28;
  const QUESTION_TIME_SLOW = 38;
  const FAST_BONUS_BASE_SEC = 8;
  const COMBO_FOR_SKILL = 3;
  const COMBO_FOR_FEVER = 5;
  const GOLDEN_ORB_CHANCE = 0.22;
  const DEFAULT_Q_COUNT = 10;
  const LABELS = ['A', 'B', 'C', 'D'];

  const FAST_BIOLOGY_QUESTIONS = [
    { question: '使用複式顯微鏡觀察洋蔥表皮細胞時，若視野太暗，應優先調整哪一個構造？', options: ['反光鏡與光圈', '細調節輪', '物鏡倍數', '目鏡高度'], answer: 0, difficulty: '易', explanation: '調大光圈或改用凹面反光鏡可增加進光量，使視野更明亮。' },
    { question: '下列哪一種構造是「植物細胞」通常具有，但「動物細胞」沒有的？', options: ['細胞壁', '細胞膜', '細胞核', '粒線體'], answer: 0, difficulty: '易', explanation: '植物細胞外層有纖維素構成的細胞壁，提供支持與保護。' },
    { question: '細胞內負責進行呼吸作用、產生能量（ATP）的主要胞器是？', options: ['粒線體', '葉綠體', '液胞', '細胞核'], answer: 0, difficulty: '易', explanation: '粒線體被稱為細胞的發電廠，分解養分釋放能量。' },
    { question: '將紅血球放入「濃食鹽水」中，一段時間後會發生什麼變化？', options: ['失水萎縮皺縮', '吸水膨脹破裂', '水分進出平衡不變', '長出細胞壁保護'], answer: 0, difficulty: '中', explanation: '濃食鹽水濃度高於細胞內液，水分經滲透作用向外流失使紅血球萎縮。' },
    { question: '酵素（酶）在生物體內扮演催化劑角色，其主要組成成分為何？', options: ['蛋白質', '醣類', '脂質', '礦物質'], answer: 0, difficulty: '易', explanation: '酵素主要成分為蛋白質，因此容易受高溫或極端酸鹼值影響而失活。' },
    { question: '植物進行光合作用時，最主要吸收光能的色素位於哪裡？', options: ['葉綠體', '細胞壁', '粒線體', '細胞核'], answer: 0, difficulty: '易', explanation: '葉綠體內含葉綠素，吸收光能將水和二氧化碳合成葡萄糖與氧氣。' },
    { question: '人體消化道中，同時具有「消化食物」與「吸收大部分養分」功能的器官是？', options: ['小腸', '食道', '胃', '大腸'], answer: 0, difficulty: '易', explanation: '小腸內壁有大量絨毛並接受多種消化液，是主要消化與吸收場所。' },
    { question: '膽汁由哪一個器官製造，並送至哪裡暫存？', options: ['肝臟製造、膽囊儲存', '膽囊製造、肝臟儲存', '胰臟製造、小腸儲存', '胃腺製造、膽囊儲存'], answer: 0, difficulty: '中', explanation: '肝臟製造膽汁送至膽囊儲存，能將脂質乳化成小油滴協助消化。' },
    { question: '植物體內負責將根部吸收的水分與礦物質向上運輸的構造是？', options: ['木質部', '韌皮部', '形成層', '氣孔'], answer: 0, difficulty: '易', explanation: '木質部由下往上運輸水分與礦物質；韌皮部雙向運輸養分。' },
    { question: '人體血液中負責攜帶氧氣的血球是？', options: ['紅血球', '白血球', '血小板', '血漿蛋白'], answer: 0, difficulty: '易', explanation: '紅血球內含血紅素，能與氧氣結合送往全身細胞。' },
    { question: '防止靜脈血液逆流、確保血液單向流回心臟的構造是？', options: ['瓣膜', '絨毛', '氣孔', '纖毛'], answer: 0, difficulty: '易', explanation: '靜脈與心臟內具有瓣膜，可防止血液倒流。' },
    { question: '人體心臟四個腔室中，肌肉壁最厚、負責將充氧血送往全身的是？', options: ['左心室', '右心室', '左心房', '右心房'], answer: 0, difficulty: '中', explanation: '左心室需將血液壓送至主動脈並流遍全身，因此肌肉壁最厚。' },
    { question: '手不小心碰到滾燙茶壺立刻縮回，此反射動作的控制中樞位於？', options: ['脊髓', '大腦', '小腦', '腦幹'], answer: 0, difficulty: '易', explanation: '四肢遇高溫立刻縮回屬脊髓控制的反射作用，能最快保護身體。' },
    { question: '被稱為「生命中樞」、負責控制呼吸與心跳節律的腦部構造是？', options: ['腦幹', '大腦', '小腦', '脊髓'], answer: 0, difficulty: '易', explanation: '腦幹負責維持呼吸、心跳與吞嚥等基本生命機能。' },
    { question: '人體血糖濃度過高時，胰島會分泌哪一種激素促使血糖下降？', options: ['胰島素', '升糖素', '腎上腺素', '甲狀腺素'], answer: 0, difficulty: '易', explanation: '胰島素促進細胞吸收葡萄糖並轉存肝糖，藉此降低血糖。' },
    { question: '下列哪一種動物屬於「內溫動物（恆溫動物）」？', options: ['藍鯨', '樹蛙', '變色龍', '綠蠵龜'], answer: 0, difficulty: '易', explanation: '藍鯨為哺乳類屬內溫動物；兩生類與爬蟲類皆為外溫動物。' },
    { question: '植物莖部朝向有陽光的方向彎曲生長，這種現象稱為？', options: ['向光性', '向地性', '背地性', '觸發運動'], answer: 0, difficulty: '易', explanation: '背光側生長素較多、生長較快，導致莖朝光源方向彎曲。' },
    { question: '人體排除細胞代謝所產生的「尿素」，最主要的排泄器官是？', options: ['腎臟', '肺臟', '胃部', '心臟'], answer: 0, difficulty: '易', explanation: '腎臟過濾血液中的尿素、多餘水分與鹽類形成尿液排出。' },
    { question: '劇烈運動後呼吸加快加深，主要是血液中哪種氣體濃度升高刺激腦幹？', options: ['二氧化碳', '氧氣', '氮氣', '水蒸氣'], answer: 0, difficulty: '易', explanation: '二氧化碳增加會刺激腦幹呼吸中樞，使呼吸運動加快排出。' },
    { question: '動脈、靜脈與微血管中，管壁僅單層細胞、最適合進行物質交換的是？', options: ['微血管', '動脈', '靜脈', '主動脈'], answer: 0, difficulty: '易', explanation: '微血管管壁最薄且流速慢，最利於氣體與養分交換。' },
    { question: '小丑魚與海葵共同生活且彼此皆獲得利益，兩者的關係稱為？', options: ['互利共生', '寄生', '掠食', '競爭'], answer: 0, difficulty: '易', explanation: '雙方皆獲益的互動關係稱為互利共生。' },
    { question: '顯微鏡下看到目標在視野「左上方」，想移至中央應將玻片往哪裡移？', options: ['左上方', '右下方', '正下方', '右上方'], answer: 0, difficulty: '中', explanation: '複式顯微鏡成像上下顛倒、左右相反，目標在哪方玻片就往同一方移。' },
    { question: '生物體行減數分裂後，產生的配子染色體數目會變成原來的多少？', options: ['一半（1n）', '維持不變（2n）', '兩倍（4n）', '四倍（8n）'], answer: 0, difficulty: '中', explanation: '減數分裂經一次複製兩次分裂，使配子染色體減半以維持物種恆定。' },
    { question: '人類捲舌（A）為顯性，Aa × Aa 的子代出現不捲舌（aa）的機率是？', options: ['1/4（25%）', '1/2（50%）', '3/4（75%）', '0%'], answer: 0, difficulty: '中', explanation: 'Aa × Aa 產生 AA：Aa：aa＝1：2：1，故 aa 機率為 1/4。' },
    { question: '人體口腔中的唾液澱粉酶，最適合在什麼酸鹼環境下發揮作用？', options: ['中性附近（pH 7）', '強酸性', '強鹼性', '沸水環境'], answer: 0, difficulty: '易', explanation: '唾液澱粉酶在中性與接近體溫 37°C 環境下活性最佳。' }
  ];

  // 清脆馬林巴木琴 ＋ 氣泡和弦音效引擎
  class SuikaAudio {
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
      if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
    playDrop() { this.tone(440, 260, 0.09, 'sine', 0.10); }
    playMerge(tier, chain = 1) {
      const scale = [329.6, 392.0, 440.0, 523.3, 587.3, 659.3, 784.0, 880.0, 1046.5, 1174.7];
      const base = scale[Math.min(tier, scale.length - 1)] * (1 + Math.min(chain - 1, 4) * 0.06);
      this.tone(base, base * 1.18, 0.14, 'triangle', 0.14);
      this.tone(base * 1.5, base * 1.5, 0.16, 'sine', 0.09, 0.045);
    }
    playCorrect(streak) {
      const shift = Math.min(streak, 6) * 24;
      this.tone(523 + shift, 523 + shift, 0.1, 'triangle', 0.12);
      this.tone(659 + shift, 659 + shift, 0.12, 'triangle', 0.12, 0.06);
      this.tone(784 + shift, 810 + shift, 0.16, 'sine', 0.13, 0.12);
    }
    playWrong() {
      this.tone(240, 170, 0.16, 'sawtooth', 0.07);
      this.tone(180, 130, 0.2, 'triangle', 0.09, 0.08);
    }
    playVortex() {
      this.tone(220, 620, 0.22, 'sine', 0.11);
      this.tone(330, 880, 0.22, 'triangle', 0.08, 0.07);
    }
    playFocus() {
      [784, 1046, 1318].forEach((f, i) => this.tone(f, f * 0.96, 0.18, 'sine', 0.08, i * 0.04));
    }
    playVictory() {
      [523.3, 659.3, 784.0, 1046.5, 1318.5].forEach((f, i) => this.tone(f, f, 0.24, 'triangle', 0.12, i * 0.075));
    }
  }

  // URL 參數解析
  const urlParams = new URLSearchParams(window.location.search);
  const urlUnit = urlParams.get('unit') || urlParams.get('file') || '';
  const urlQCount = parseInt(urlParams.get('qcount') || '', 10);
  const isTeacherPreview = urlParams.get('preview') === 'teacher' && urlParams.get('student') !== '1';
  const isLockedDispatch = !isTeacherPreview && (!!urlUnit || urlParams.get('student') === '1');
  const timerOff = urlParams.get('timer') === 'off';

  const sfx = new SuikaAudio();
  const el = (id) => document.getElementById(id);

  let renderer = null;
  let manifestUnits = [];
  let currentUnitFile = urlUnit || 'FAST_DEFAULT';
  let currentUnitTitle = '精選快問快答';
  let targetQCount = Number.isFinite(urlQCount) && urlQCount >= 3 && urlQCount <= 50 ? urlQCount : DEFAULT_Q_COUNT;
  let selectedSpeed = 'normal';
  let selectedDish = 'seed'; // seed | vortex
  const cachedUnitPools = new Map();

  const state = {
    started: false,
    finished: false,
    paused: false,
    phase: 'idle', // idle | play | explain | alldone | retry | awards | finished
    questions: [],
    qIndex: 0,
    totalQ: DEFAULT_Q_COUNT,
    firstTryCorrect: 0,
    combo: 0,
    maxCombo: 0,
    skillCharge: 0,
    focusCharges: 1,
    feverActive: false,
    mistakes: [],
    retryList: [],
    retryIndex: 0,
    recovered: 0,

    score: 0,
    mergeCount: 0,
    maxTier: 0,
    discovered: new Set([0]),
    orbQueue: [],
    activeOrb: null,
    answeredThisQ: false,
    currentQ: null,

    startTimeMs: 0,
    pausedAccumMs: 0,
    pauseStartMs: 0,
    endMs: 0,
    qTimerLeft: QUESTION_TIME_NORMAL,
    qTimerInterval: null,
    pendingTimer: null,
    discoveryTimer: null,
    focusActiveTimer: null,
    dropAllInterval: null,
    focusSlow: false
  };

  function getCreatures() { return window.BIOSUIKA_CREATURES || []; }
  function getHabitats() { return window.BIOSUIKA_HABITATS || []; }
  function getQuestionDuration() { return selectedSpeed === 'slow' ? QUESTION_TIME_SLOW : QUESTION_TIME_NORMAL; }
  function getFastWindow() { return FAST_BONUS_BASE_SEC + (selectedDish === 'vortex' ? 2 : 0); }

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

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function escapeAttr(str) { return escapeHtml(str).replace(/"/g, '&quot;'); }
  function cleanTitle(raw) {
    return String(raw || '').replace(/^.*\//, '').replace(/\.json$/i, '').replace(/^bio\d+_/i, '').replace(/_/g, ' ').trim();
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
          : '請複習本單元的課本核心概念，再次確認正確原因！'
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
      el('briefingLockedText').textContent = `🎯 本局指定：${currentUnitTitle}（共 ${targetQCount} 題${timerOff ? ' · 不限時友善模式' : ''}）— 答對領球合成藍鯨！`;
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
      if (!res.ok) throw new Error('unit fetch failed');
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

  function stopTimers() {
    clearInterval(state.qTimerInterval);
    clearTimeout(state.pendingTimer);
    clearTimeout(state.focusActiveTimer);
    clearInterval(state.dropAllInterval);
    state.qTimerInterval = null;
    state.pendingTimer = null;
    state.focusActiveTimer = null;
    state.dropAllInterval = null;
  }

  function portrait(tier, size) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.translate(size / 2, size * 0.53);
    window.BioSuikaRenderer.drawCreatureArt(ctx, tier, size * 0.36, { expr: 'happy' });
    return canvas;
  }

  function buildEvolutionStrip() {
    const strip = el('evolutionStrip');
    if (!strip) return;
    strip.innerHTML = '';
    getCreatures().forEach((c) => {
      const node = document.createElement('div');
      node.className = 'evo-node';
      node.dataset.tier = String(c.tier);
      node.title = `${c.name} (Tier ${c.tier + 1})`;
      const icon = portrait(c.tier, 72);
      icon.className = 'evo-dot';
      icon.setAttribute('aria-label', c.name);
      node.appendChild(icon);
      strip.appendChild(node);
    });
    updateEvolutionStrip();
  }

  function updateEvolutionStrip() {
    el('evolutionStrip')?.querySelectorAll('.evo-node').forEach((n) => {
      const t = Number(n.dataset.tier);
      n.classList.toggle('unlocked', state.discovered.has(t));
      n.classList.toggle('is-max', t === state.maxTier);
    });
  }

  function getHabitatForMaxTier(tier) {
    if (tier >= 8) return 3;
    if (tier >= 6) return 2;
    if (tier >= 3) return 1;
    return 0;
  }

  function drawNextOrbPreview() {
    const c = el('nextOrbCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    const orb = state.orbQueue[0] || state.activeOrb;
    if (!orb || !window.BioSuikaRenderer) return;
    ctx.save();
    ctx.translate(c.width / 2, c.height / 2 + 1);
    window.BioSuikaRenderer.drawCreatureArt(ctx, orb.tier, 14, {
      time: performance.now() / 1000,
      isRainbow: orb.isRainbow,
      isGolden: orb.isGolden
    });
    ctx.restore();
  }

  function updateOrbHUD() {
    const creatures = getCreatures();
    const pendingTotal = (state.activeOrb ? 1 : 0) + state.orbQueue.length;
    el('queueDisplay').textContent = String(pendingTotal);
    el('btnAutoDrop').disabled = !state.activeOrb || state.paused || state.finished;

    if (state.activeOrb) {
      if (state.activeOrb.isRainbow) {
        el('activeOrbName').textContent = '🌈 萬能幹細胞';
      } else {
        const cr = creatures[state.activeOrb.tier] || creatures[0];
        el('activeOrbName').textContent = `${state.activeOrb.isGolden ? '✨' : cr.emoji} ${cr.name}`;
      }
      el('aimHint').textContent = '點培養皿投球，瞄準金圈合成！';
      el('aimHint').classList.add('is-aiming');
    } else {
      el('activeOrbName').textContent = state.phase === 'alldone' ? '全部投完' : '答題領球';
      el('aimHint').textContent = state.phase === 'alldone'
        ? '✨ 觀察物理連鎖合成，準備前往結算！'
        : '👉 答對題目就能拿球！';
      el('aimHint').classList.remove('is-aiming');
    }

    if (renderer) {
      renderer.setActiveOrb(state.activeOrb);
      renderer.setPendingQueueCount(state.orbQueue.length);
    }
    drawNextOrbPreview();
  }

  function updateHUD() {
    const creatures = getCreatures();
    const maxC = creatures[state.maxTier] || { emoji: '🦠', name: '草履蟲' };
    const qShown = Math.min(state.qIndex + 1, Math.max(1, state.totalQ));

    el('qProgressBadge').textContent = `🧬 第 ${qShown} / ${state.totalQ} 題`;
    el('qNumberBadge').textContent = `第 ${qShown} / ${state.totalQ} 題`;

    const habIdx = getHabitatForMaxTier(state.maxTier);
    const hab = getHabitats()[habIdx];
    if (hab) el('habitatBadge').textContent = `${hab.icon} ${hab.name.replace(/顯微|潮間帶|生態缸|鯨歌灣/g, '')}`;
    if (renderer) renderer.setHabitat(habIdx);

    el('maxCreatureBadge').textContent = `${maxC.emoji} ${maxC.name}`;
    el('statMaxDisplay').textContent = maxC.emoji;
    el('comboDisplay').textContent = `×${state.combo}`;
    el('scoreDisplay').textContent = state.score.toLocaleString();

    const readyVortex = state.skillCharge >= COMBO_FOR_SKILL;
    el('btnVortexShake').disabled = !readyVortex || state.paused || state.finished;
    el('vortexChargeText').textContent = readyVortex ? 'READY!' : `${state.skillCharge}/${COMBO_FOR_SKILL}`;

    el('focusCountText').textContent = String(state.focusCharges);
    el('btnFocusSlow').disabled = state.phase !== 'play' || state.paused || state.focusCharges <= 0 || state.focusSlow;

    el('feverBadge').classList.toggle('hidden', !state.feverActive);
    el('arenaPanel').classList.toggle('fever-active', state.feverActive);
    el('quizPanel').classList.toggle('fever-active', state.feverActive);

    const goalText = el('evoGoalText');
    const target = Math.min(state.maxTier + 1, creatures.length - 1);
    const slot = el('targetPortrait');
    if (slot.dataset.tier !== String(target)) {
      slot.dataset.tier = target;
      slot.replaceChildren(portrait(target, 120));
    }
    const filled = state.combo && state.answeredThisQ ? (state.combo - 1) % COMBO_FOR_SKILL + 1 : state.combo % COMBO_FOR_SKILL;
    [...el('charge').children].forEach((pip, i) => pip.classList.toggle('lit', i < filled));
    const comboTip = el('evoComboTip');
    if (goalText) {
      if (state.maxTier >= creatures.length - 1) {
        goalText.innerHTML = '🏆 已達成終極演化：<strong>🐳 海洋藍鯨</strong>！';
      } else {
        const nextC = creatures[state.maxTier + 1];
        if (nextC) goalText.innerHTML = `第 ${target + 1} 階目標 <strong>${nextC.name}</strong>`;
      }
    }
    if (comboTip) {
      if (filled === COMBO_FOR_SKILL) comboTip.textContent = "萬能球到手！";
      else {
        const need = COMBO_FOR_SKILL - (state.combo % COMBO_FOR_SKILL);
        comboTip.textContent = `🌈 再連對 ${need} 題送萬能球`;
      }
    }

    updateEvolutionStrip();
    updateOrbHUD();
  }

  function updateTimerUI() {
    if (timerOff) return;
    const total = getQuestionDuration();
    const left = Math.max(0, state.qTimerLeft);
    const elapsed = total - left;
    const fastRemain = Math.max(0, getFastWindow() - elapsed);

    el('timerText').textContent = `${Math.ceil(left)}s`;
    el('timerBarFill').style.width = `${Math.max(0, Math.min(100, (left / total) * 100))}%`;
    el('timerWrap').classList.toggle('is-urgent', left <= 6);

    const fb = el('fastBonusBadge');
    if (state.phase === 'play' && !state.answeredThisQ && fastRemain > 0) {
      fb.classList.remove('expired');
      fb.textContent = `⚡ 快答 +1球 ${fastRemain.toFixed(1)}s`;
    } else {
      fb.classList.add('expired');
      fb.textContent = '⏱️ 穩健答題';
    }
  }

  function spawnFlyingOrbFX(fromEl) {
    const target = el('terrariumFrame');
    if (!fromEl || !target) return;
    const fr = fromEl.getBoundingClientRect();
    const tr = target.getBoundingClientRect();
    const fx = document.createElement('div');
    fx.className = 'flying-orb-fx';
    const startX = fr.left + fr.width * 0.5 - 14;
    const startY = fr.top + fr.height * 0.5 - 14;
    const dx = (tr.left + tr.width * 0.5 - 14) - startX;
    const dy = (tr.top + 36) - startY;
    fx.style.left = `${startX}px`;
    fx.style.top = `${startY}px`;
    document.body.appendChild(fx);
    requestAnimationFrame(() => {
      fx.style.transform = `translate(${dx}px, ${dy}px) scale(0.75)`;
      fx.style.opacity = '0.15';
    });
    setTimeout(() => fx.remove(), 520);
  }

  function showDiscoveryBanner(creature) {
    el('discoveryName').textContent = `${creature.emoji} ${creature.name}`;
    el('discoveryBanner').classList.remove('hidden');
    clearTimeout(state.discoveryTimer);
    state.discoveryTimer = setTimeout(() => {
      el('discoveryBanner').classList.add('hidden');
    }, 1250);
  }

  function pickRewardTier() {
    const r = Math.random();
    if (state.combo >= 5) return r > 0.45 ? 4 : (r > 0.15 ? 3 : 2);
    if (state.combo >= 3) return r > 0.55 ? 3 : (r > 0.2 ? 2 : 1);
    return r > 0.72 ? 3 : (r > 0.42 ? 2 : (r > 0.16 ? 1 : 0));
  }

  function grantOrb({ isRainbow = false, forceGolden = false } = {}) {
    const tier = pickRewardTier();
    const isGolden = !isRainbow && (forceGolden || Math.random() < GOLDEN_ORB_CHANCE);
    const orb = { tier, isRainbow, isGolden };
    if (!state.activeOrb) state.activeOrb = orb;
    else state.orbQueue.push(orb);
    updateOrbHUD();
  }

  function promoteNextOrb() {
    state.activeOrb = state.orbQueue.length > 0 ? state.orbQueue.shift() : null;
    updateOrbHUD();
    if (state.phase === 'alldone' && !state.activeOrb && state.orbQueue.length === 0) {
      el('allDoneSubtext').textContent = '所有生物球已投入培養皿！點擊下方按鈕即可進入錯題覆盤與結算。';
      el('btnDropAllRemaining').classList.add('hidden');
    }
  }

  function dropCurrentOrb(auto = false) {
    if (!state.activeOrb || state.paused || state.finished || !renderer) return false;
    const orb = state.activeOrb;
    const ok = auto ? renderer.autoDropOrb(orb) : renderer.dropOrb(orb);
    if (!ok) return false;
    if (!orb.isRainbow) {
      state.discovered.add(orb.tier);
      if (orb.tier > state.maxTier) state.maxTier = orb.tier;
    }
    sfx.playDrop();
    promoteNextOrb();
    updateHUD();
    return true;
  }

  async function prepareAndStartGame({ bonus = false } = {}) {
    stopTimers();
    const pool = await fetchUnitPool(currentUnitFile);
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
    state.firstTryCorrect = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.skillCharge = selectedDish === 'vortex' ? COMBO_FOR_SKILL : 0;
    state.focusCharges = 1;
    state.focusSlow = false;
    state.feverActive = false;
    state.mistakes = [];
    state.score = 0;
    state.mergeCount = 0;
    state.maxTier = selectedDish === 'seed' ? 2 : 0;
    state.discovered = new Set(selectedDish === 'seed' ? [0, 1, 2] : [0]);
    state.orbQueue = [];
    state.activeOrb = null;
    state.started = true;
    state.finished = false;
    state.paused = false;
    state.startTimeMs = Date.now();
    state.pausedAccumMs = 0;
    state.pauseStartMs = 0;
    state.endMs = 0;

    el('dangerBadge').classList.add('hidden');
    el('discoveryBanner').classList.add('hidden');
    el('quizActiveArea').classList.remove('hidden');
    el('allDoneCard').classList.add('hidden');
    el('inlineFeedback').classList.add('hidden');

    renderer.reset();
    renderer.setPaused(false);
    if (selectedDish === 'seed') {
      renderer.spawnSeedOrbs([1, 2]);
    }
    buildEvolutionStrip();
    updateHUD();
    enterQuestion();
  }

  function enterQuestion() {
    stopTimers();
    if (state.qIndex >= state.totalQ) {
      enterAllDonePhase();
      return;
    }

    const q = shuffleQuestionOptions(state.questions[state.qIndex]);
    state.currentQ = q;
    state.answeredThisQ = false;
    state.phase = 'play';
    state.focusSlow = false;

    el('quizActiveArea').classList.remove('hidden');
    el('allDoneCard').classList.add('hidden');
    el('inlineFeedback').classList.add('hidden');

    el('quizActiveArea').scrollTop = 0;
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
      btn.addEventListener('click', () => {
        sfx.unlock();
        submitAnswer(i, btn);
      });
      grid.appendChild(btn);
    });

    state.qTimerLeft = getQuestionDuration();
    updateHUD();
    updateTimerUI();

    if (!timerOff) {
      state.qTimerInterval = setInterval(() => {
        if (state.paused || state.phase !== 'play' || state.answeredThisQ) return;
        const speed = state.focusSlow ? 0.35 : 1.0;
        state.qTimerLeft = Math.max(0, state.qTimerLeft - 0.1 * speed);
        updateTimerUI();
        if (state.qTimerLeft <= 0) {
          submitAnswer(-1, null);
        }
      }, 100);
    }
  }

  function submitAnswer(selectedIdx, clickedBtn) {
    if (state.phase !== 'play' || state.answeredThisQ || state.paused || state.finished) return;
    state.answeredThisQ = true;
    clearInterval(state.qTimerInterval);
    state.qTimerInterval = null;

    const q = state.currentQ;
    const elapsed = getQuestionDuration() - state.qTimerLeft;
    const isFast = !timerOff && elapsed <= getFastWindow();
    const isCorrect = selectedIdx === q.answer;

    const buttons = Array.from(el('optionsGrid').querySelectorAll('.option-btn, .opt-btn'));
    buttons.forEach((b) => { b.disabled = true; });
    if (buttons[q.answer]) buttons[q.answer].classList.add('is-correct');

    if (isCorrect) {
      state.firstTryCorrect += 1;
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      state.skillCharge = Math.min(COMBO_FOR_SKILL, state.skillCharge + 1);
      if (state.combo >= COMBO_FOR_FEVER) {
        state.feverActive = true;
        renderer.setFever(true);
      }

      const gotRainbow = state.combo % COMBO_FOR_SKILL === 0;
      grantOrb({ isRainbow: gotRainbow });
      grantOrb({ forceGolden: state.feverActive });
      if (isFast) grantOrb();

      state.score += isFast ? 150 : 100;
      if (clickedBtn) spawnFlyingOrbFX(clickedBtn);
      sfx.playCorrect(state.combo);

      const fb = el('inlineFeedback');
      fb.classList.remove('hidden');
      if (gotRainbow && isFast) fb.textContent = '🌈 3連擊＋⚡快答！噴射「萬能幹細胞球」＋額外 2 顆生物球！';
      else if (gotRainbow) fb.textContent = '🌈 3 連擊達成！送「萬能幹細胞球」＋ 1 顆生物球！';
      else if (isFast) fb.textContent = '⚡ 疾風快答成功！一次噴射 3 顆生物球！';
      else fb.textContent = '✅ 答對了！噴射 2 顆生物球入培養皿！';

      updateHUD();
      state.pendingTimer = setTimeout(() => {
        if (!state.paused && !state.finished) {
          state.qIndex += 1;
          enterQuestion();
        }
      }, 950);
    } else {
      if (clickedBtn) clickedBtn.classList.add('is-wrong');
      state.combo = 0;
      state.feverActive = false;
      renderer.setFever(false);
      sfx.playWrong();

      state.mistakes.push({
        qNum: state.qIndex + 1,
        question: q.question,
        chosenText: selectedIdx >= 0 ? q.options[selectedIdx] : '作答超時',
        correctText: q.options[q.answer],
        explanation: q.explanation
      });

      el('expWrongText').textContent = selectedIdx >= 0 ? `${LABELS[selectedIdx]}｜${q.options[selectedIdx]}` : '作答超時';
      el('expCorrectText').textContent = `${LABELS[q.answer]}｜${q.options[q.answer]}`;
      el('expBodyText').textContent = q.explanation;

      state.phase = 'explain';
      updateHUD();
      el('explanationModal').classList.add('active');
    }
  }

  function enterAllDonePhase() {
    state.phase = 'alldone';
    stopTimers();
    el('quizActiveArea').classList.add('hidden');
    el('allDoneCard').classList.remove('hidden');
    const pending = (state.activeOrb ? 1 : 0) + state.orbQueue.length;
    el('btnDropAllRemaining').classList.toggle('hidden', pending === 0);
    el('allDoneSubtext').textContent = pending > 0
      ? `還有 ${pending} 顆生物球等著投入！你可以親自瞄準投放，或按「⚡ 一鍵投完剩餘生物球」衝刺高階物種。`
      : '所有生物球皆已投入培養皿！點擊下方按鈕進入錯題覆盤與結算。';
    updateHUD();
  }

  function dropAllRemainingOrbs() {
    if (state.dropAllInterval) return;
    el('btnDropAllRemaining').disabled = true;
    state.dropAllInterval = setInterval(() => {
      if (state.paused || state.finished) return;
      if (!state.activeOrb) {
        clearInterval(state.dropAllInterval);
        state.dropAllInterval = null;
        el('btnDropAllRemaining').disabled = false;
        el('btnDropAllRemaining').classList.add('hidden');
        return;
      }
      dropCurrentOrb(true);
    }, 260);
  }

  function populateReportModal(isEnd) {
    const creatures = getCreatures();
    const maxC = creatures[state.maxTier] || creatures[0];
    const pct = state.totalQ > 0 ? Math.round((state.firstTryCorrect / state.totalQ) * 100) : 0;

    const rc = el('reportCreatureCanvas');
    if (rc && window.BioSuikaRenderer) {
      const rCtx = rc.getContext('2d');
      rCtx.clearRect(0, 0, rc.width, rc.height);
      rCtx.save();
      rCtx.translate(rc.width / 2, rc.height / 2 + 2);
      window.BioSuikaRenderer.drawCreatureArt(rCtx, state.maxTier, 36, { time: 0, expr: 'happy' });
      rCtx.restore();
    }

    el('reportStatsGrid').innerHTML = `
      <div class="report-stat-box"><small>最高演化</small><strong>${maxC.emoji} ${maxC.name}</strong></div>
      <div class="report-stat-box"><small>首答正確率</small><strong>${pct}% (${state.firstTryCorrect}/${state.totalQ})</strong></div>
      <div class="report-stat-box"><small>演化總分</small><strong>${state.score.toLocaleString()}</strong></div>
      <div class="report-stat-box"><small>成功合成</small><strong>${state.mergeCount} 次 · 連擊 ×${state.maxCombo}</strong></div>
    `;

    const list = el('reportMistakesList');
    if (!state.mistakes.length) {
      list.innerHTML = '<div class="mistake-empty">🌟 太強了！目前全程零錯題，完全掌握生物概念！</div>';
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
      const knowledge = state.firstTryCorrect === state.totalQ ? '全對演化大師' : pct >= 80 ? '生物學霸' : '微觀探索家';
      const maxC = (getCreatures()[state.maxTier]) || { emoji: '🦠', name: '草履蟲' };
      el('endLabel').textContent = 'BIO-SUIKA / 雙成就結算戰報';
      el('endTitle').textContent = `${maxC.emoji} 最高演化：${maxC.name} · 最高連擊 ×${state.maxCombo}`;
      feedback.innerHTML = `
        <div class="medals-grid">
          <div class="medal-box">
            <div>📘 生物觀念演化勳章</div>
            <strong>${knowledge}</strong>
            <span>首答 ${state.firstTryCorrect} / ${state.totalQ} 題（${pct}%）</span>
          </div>
          <div class="medal-box">
            <div>🐳 微觀培養皿霸主勳章</div>
            <strong>${maxC.name}</strong>
            <span>合成 ${state.mergeCount} 次 · 積分 ${state.score.toLocaleString()}</span>
          </div>
        </div>
        <p style="margin:0;text-align:center;">${state.retryList.length ? `錯題重練答對 ${state.recovered} / ${state.retryList.length} 題（不影響首答正式分數）。` : '全程零錯題，完美稱霸陽光生態培養皿！'}</p>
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
    el('endLabel').textContent = `錯題重練 ${state.retryIndex + 1} / ${state.retryList.length} · 不扣首答分數`;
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
        if (ok) { state.recovered += 1; sfx.playCorrect(2); }
        else btn.classList.add('is-wrong');
        feedback.textContent = (ok ? '答對了！觀念完全釐清！ ' : `正確答案是 ${LABELS[q.answer]}「${q.options[q.answer]}」。 `) + q.explanation;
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
    const maxC = (getCreatures()[state.maxTier]) || { emoji: '🦠', name: '草履蟲' };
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
        scoreDisplay: `${accuracyPct} 分（${maxC.emoji} ${maxC.name} · 積分 ${state.score.toLocaleString()}）`,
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

    document.querySelectorAll('#dishGroup .dish-card').forEach((card) => {
      card.addEventListener('click', () => {
        document.querySelectorAll('#dishGroup .dish-card').forEach((c) => c.classList.remove('active'));
        card.classList.add('active');
        selectedDish = card.dataset.dish === 'vortex' ? 'vortex' : 'seed';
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

    el('btnAutoDrop').addEventListener('click', () => {
      sfx.unlock();
      dropCurrentOrb(true);
    });

    el('btnVortexShake').addEventListener('click', () => {
      sfx.unlock();
      if (state.skillCharge < COMBO_FOR_SKILL || state.paused || state.finished) return;
      state.skillCharge = 0;
      sfx.playVortex();
      renderer.triggerVortexShake();
      updateHUD();
    });

    el('btnFocusSlow').addEventListener('click', () => {
      sfx.unlock();
      if (state.phase !== 'play' || state.paused || state.focusCharges <= 0 || state.focusSlow) return;
      state.focusCharges -= 1;
      state.focusSlow = true;
      sfx.playFocus();
      updateHUD();
      clearTimeout(state.focusActiveTimer);
      state.focusActiveTimer = setTimeout(() => { state.focusSlow = false; updateHUD(); }, 5000);
    });

    el('btnDropAllRemaining').addEventListener('click', dropAllRemainingOrbs);
    el('btnFinishNow').addEventListener('click', startDebrief);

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
      if (e.key === 'ArrowLeft') renderer?.moveAimBy(-22);
      else if (e.key === 'ArrowRight') renderer?.moveAimBy(22);
      else if (e.key === 'ArrowDown' || e.key === 'Enter') {
        if (state.activeOrb && (state.phase === 'play' || state.phase === 'alldone')) {
          e.preventDefault();
          dropCurrentOrb(false);
        }
      } else if (state.phase === 'play' && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const btn = el('optionsGrid')?.children[idx];
        if (btn && !btn.disabled) btn.click();
      } else if ((e.key === 'f' || e.key === 'F' || e.key === 'Shift') && state.phase === 'play') {
        el('btnFocusSlow')?.click();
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
    const cast = document.querySelector('.reef-cast');
    [2, 9, 3, 0].forEach(t => cast.appendChild(portrait(t, t === 9 ? 300 : 156)));
    for (let i = 0; i < COMBO_FOR_SKILL; i++) el('charge').appendChild(document.createElement('i'));
    renderer = new window.BioSuikaRenderer(el('terrariumCanvas'), {
      onFirstGesture: () => sfx.unlock(),
      onPointerAimDrop: () => dropCurrentOrb(false),
      onMerge: ({ tier, chain, bonus }) => {
        state.mergeCount += 1;
        state.score += bonus;
        const isNew = !state.discovered.has(tier);
        state.discovered.add(tier);
        if (tier > state.maxTier) state.maxTier = tier;
        sfx.playMerge(tier, chain);
        if (isNew && tier >= 2) {
          const cr = getCreatures()[tier];
          if (cr) showDiscoveryBanner(cr);
        }
        updateHUD();
      },
      onDoubleWhale: () => {
        state.score += 3000;
        sfx.playVictory();
        updateHUD();
      },
      onDangerUpdate: ({ ratio, remainingSec }) => {
        const badge = el('dangerBadge');
        if (!badge) return;
        if (ratio > 0.08) {
          badge.classList.remove('hidden');
          el('dangerSec').textContent = remainingSec.toFixed(1);
        } else {
          badge.classList.add('hidden');
        }
      },
      onCentrifugeRelief: ({ bonus }) => {
        state.score += bonus;
        sfx.playVortex();
        updateHUD();
      }
    });

    buildEvolutionStrip();
    bindEvents();
    await loadManifestUnits();
    syncCountControlsUI();
  });
})();

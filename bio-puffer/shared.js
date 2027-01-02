/**
 * 《貪吃河豚 99：深海九九心理戰》共用核心模組 (bio-puffer/shared.js)
 * -----------------------------------------------------------------
 * 1. Firebase Realtime Database（嚴格隔離於 /puffer99_rooms/{roomCode}）
 *    + BroadcastChannel / localStorage 離線雙模自動降級
 * 2. 大廳一共用題庫（../questions/manifest.json）對接與選項洗牌
 * 3. 大廳一正式 GAS 試算表端點（僅於結算統一送出 1 次，附 8 秒逾時保護）
 * 4. 固定 10 張九九特牌（用完不洗回）+ 選配芥末辣蝦陷阱卡
 * 5. 2～8 組海洋研究戰隊、老師 30 秒開場台詞、8+1 款 0～20 秒爆笑收場任務
 * 6. Web Audio API 內建音效引擎（支援 iOS Safari 首次手勢解鎖）
 */
(function (global) {
  'use strict';

  const CONFIG = {
    FIREBASE_CONFIG: {
      projectId: 'wx-tech-class-115',
      appId: '1:339594050166:web:4cb552300f7cddb3c3bd57',
      databaseURL: 'https://wx-tech-class-115-default-rtdb.asia-southeast1.firebasedatabase.app',
      storageBucket: 'wx-tech-class-115.firebasestorage.app',
      apiKey: 'AIzaSyDOrLpFpKhUTfZTNdwqIZo0zPHRFYFtyLc',
      authDomain: 'wx-tech-class-115.firebaseapp.com',
      messagingSenderId: '339594050166'
    },
    ROOM_ROOT_PATH: 'puffer99_rooms',
    ROOM_TTL_MS: 12 * 60 * 60 * 1000,
    MANIFEST_URL: '../questions/manifest.json',
    QUESTION_BASE_PATH: '../questions/',
    GAS_ENDPOINT: 'https://script.google.com/macros/s/AKfycbzDHUfJKbGtgfYM5a1PHpQzbW2JGZL3zFTh582r95vcOKupGRfZVa0ToHbbfX1MirzbbQ/exec',
    STANDARD_CLASSES: ['701', '702', '703', '704', '705', '706', '707', '708', '709', '710', '7甲', '7乙', '7丙'],
    GAME_ID: 'bio-puffer',
    GAME_TITLE: '貪吃河豚 99：深海九九心理戰',
    DEFAULT_TASK_TEXT: '關窗、關門、關燈、檢查與歸還平板車',
    DEFAULT_WRONG_LOCK_SECONDS: 5,
    DEFAULT_QUESTION_SECONDS: 30,
    ANIM_MS: 1650
  };

  /* -------------------- 8 組海洋研究戰隊 -------------------- */
  const TEAM_PRESETS = [
    { emoji: '🐋', name: '藍鯨隊', color: '#0284c7' },
    { emoji: '🐙', name: '章魚隊', color: '#7c3aed' },
    { emoji: '🦈', name: '狂鯊隊', color: '#0f766e' },
    { emoji: '🐢', name: '海龜隊', color: '#16a34a' },
    { emoji: '🦑', name: '烏賊隊', color: '#dc2626' },
    { emoji: '🐬', name: '海豚隊', color: '#2563eb' },
    { emoji: '🦀', name: '帝王蟹隊', color: '#ea580c' },
    { emoji: '🪼', name: '水母隊', color: '#9333ea' }
  ];

  const AI_RIVALS = [
    { id: 'ai_whale', emoji: '🐋', name: '謹慎藍鯨', style: 'cautious', accuracy: 0.72 },
    { id: 'ai_octopus', emoji: '🐙', name: '心機章魚', style: 'tricky', accuracy: 0.76 },
    { id: 'ai_shark', emoji: '🦈', name: '狂暴大白鯊', style: 'bold', accuracy: 0.70 }
  ];

  /* -------------------- 10 張固定九九特牌（用完不洗回） -------------------- */
  const CARD_ORDER = ['PLUS4', 'MINUS3', 'FLEX2', 'PASS', 'REVERSE', 'TARGET', 'SET99', 'WASABI'];

  const CARD_DEFS = {
    PLUS4: {
      id: 'PLUS4',
      name: '暴食盛宴',
      legacyName: '狂塞加料券',
      shortName: '狂塞',
      icon: '➕',
      color: '#f59e0b',
      baseCount: 1,
      getLabel: (mode) => (mode === '99' ? '+20' : '+4 顆'),
      getDesc: (mode) => (mode === '99'
        ? '一口氣 +20，達 99 時自動鎖定不自爆'
        : '一口氣 +4 顆，達上限前 1 顆自動鎖定不自爆')
    },
    MINUS3: {
      id: 'MINUS3',
      name: '超級打嗝',
      legacyName: '嗝氣消氣券',
      shortName: '消氣',
      icon: '➖',
      color: '#14b8a6',
      baseCount: 2,
      getLabel: (mode) => (mode === '99' ? '-20' : '-3 顆'),
      getDesc: (mode) => (mode === '99'
        ? '河豚打嗝吐氣 -20（最低 0）'
        : '河豚打嗝吐氣 -3 顆（最低 0）')
    },
    FLEX2: {
      id: 'FLEX2',
      name: '冰火雙拼',
      legacyName: '雙面加或減',
      shortName: '雙面',
      icon: '⚖️',
      color: '#38bdf8',
      baseCount: 1,
      getLabel: (mode) => (mode === '99' ? '±10' : '±2 顆'),
      getDesc: (mode) => (mode === '99'
        ? '自由選 +10 或 -10（安全鎖在 0～99）'
        : '自由選 +2 或 -2 顆（安全鎖在 0～上限前 1 顆）')
    },
    PASS: {
      id: 'PASS',
      name: '裝睡逃生',
      legacyName: 'Pass 免餵券',
      shortName: 'Pass',
      icon: '⏭️',
      color: '#34d399',
      baseCount: 1,
      getLabel: () => '免餵跳過',
      getDesc: () => '河豚裝睡拒絕張嘴，安全交給下一組'
    },
    REVERSE: {
      id: 'REVERSE',
      name: '深海漩渦',
      legacyName: '迴轉券',
      shortName: '迴轉',
      icon: '🔄',
      color: '#fbbf24',
      baseCount: 2,
      getLabel: () => '順序反轉',
      getDesc: () => '本回合免餵，立刻甩尾丟回上一組'
    },
    TARGET: {
      id: 'TARGET',
      name: '就決定是你',
      legacyName: '指定券',
      shortName: '指定',
      icon: '👉',
      color: '#fb7185',
      baseCount: 2,
      getLabel: () => '點名接棒',
      getDesc: () => '本回合免餵，點名任一組立刻接手'
    },
    SET99: {
      id: 'SET99',
      name: '壓力爆表',
      legacyName: '99% 極限券',
      shortName: '極限',
      icon: '💥',
      color: '#ef4444',
      baseCount: 1,
      getLabel: (mode, limit) => (mode === '99' ? '直衝 99' : `直衝 ${Math.max(1, (limit || 20) - 1)}`),
      getDesc: (mode, limit) => {
        const cap = mode === '99' ? 99 : Math.max(1, (limit || 20) - 1);
        return `直接灌到 ${cap}！只差最後 1 下就爆，逼瘋下一組`;
      }
    },
    WASABI: {
      id: 'WASABI',
      name: '地獄辣蝦',
      legacyName: '芥末辣蝦陷阱',
      shortName: '芥末陷阱',
      icon: '🌶️',
      color: '#b91c1c',
      baseCount: 0,
      getLabel: (mode) => (mode === '99' ? '強制 +5' : '強制 +1'),
      getDesc: (mode) => (mode === '99'
        ? '抽到立刻噴火 +5（不鎖上限，可能當場自爆！）'
        : '抽到立刻噴火 +1 顆（不鎖上限，可能當場自爆！）')
    }
  };

  function getDeckComposition(wasabiEnabled) {
    const counts = {};
    CARD_ORDER.forEach((id) => { counts[id] = CARD_DEFS[id].baseCount; });
    if (wasabiEnabled) {
      counts.MINUS3 = Math.max(0, counts.MINUS3 - 1);
      counts.WASABI = 1;
    }
    return counts;
  }

  function buildInitialDeck(wasabiEnabled) {
    const comp = getDeckComposition(wasabiEnabled);
    const deck = [];
    Object.keys(comp).forEach((id) => {
      for (let i = 0; i < comp[id]; i++) deck.push(id);
    });
    return shuffle(deck);
  }

  function createEmptyDiscardCounts() {
    const obj = {};
    CARD_ORDER.forEach((id) => { obj[id] = 0; });
    return obj;
  }

  function computeRemainingCounts(wasabiEnabled, discardCounts) {
    const comp = getDeckComposition(wasabiEnabled);
    const remain = {};
    CARD_ORDER.forEach((id) => {
      const used = Number((discardCounts && discardCounts[id]) || 0);
      remain[id] = Math.max(0, comp[id] - used);
    });
    return remain;
  }

  function getLimitByMode(mode) {
    if (mode === '99') return 100;
    if (mode === '30') return 30;
    if (mode === '15') return 15;
    return 20;
  }

  function getDisplayCap(mode, limit) {
    if (mode === '99') return 99;
    return limit || getLimitByMode(mode);
  }

  function getFeedOptions(feedCount, mode, customLimit) {
    const limit = customLimit || getLimitByMode(mode);
    if (mode === '99') {
      if (feedCount <= 89) return [5, 10, 15].map((delta) => ({ delta, isBoom: feedCount + delta >= limit }));
      if (feedCount <= 98) return [1, 2, 3].map((delta) => ({ delta, isBoom: feedCount + delta >= limit }));
      return [{ delta: 1, isBoom: true }];
    }
    return [1, 2, 3].map((delta) => ({ delta, isBoom: feedCount + delta >= limit }));
  }

  function getForcedWrongDelta(feedCount, mode, customLimit) {
    const limit = customLimit || getLimitByMode(mode);
    const remain = limit - feedCount;
    if (remain <= 1) return 1;
    if (mode === '99') return feedCount <= 89 ? 10 : Math.min(2, remain);
    return Math.min(2, remain);
  }

  /* -------------------- 課堂彈性時間推薦配速 -------------------- */
  function recommendSettings(minutes, teamCount) {
    const mins = Number(minutes) || 0;
    const teams = Math.max(2, Math.min(8, Number(teamCount) || 4));
    if (mins > 0 && mins <= 8) {
      return { mode: '15', qSec: 20, label: '閃電快閃（15 顆・每題 20s）' };
    }
    if (mins > 8 && mins <= 14) {
      return { mode: teams >= 6 ? '20' : '20', qSec: 25, label: '緊湊激戰（20 顆・每題 25s）' };
    }
    if (mins > 14 && mins <= 22) {
      return { mode: teams >= 6 ? '30' : '20', qSec: 30, label: teams >= 6 ? '大班均衡（30 顆・每題 30s）' : '標準心理戰（20 顆・每題 30s）' };
    }
    if (mins >= 25) {
      return { mode: '99', qSec: 35, label: '正統 0→99 大數局（每題 35s）' };
    }
    return { mode: teams >= 6 ? '30' : '20', qSec: 30, label: teams >= 6 ? '大班推薦（30 顆）' : '標準推薦（20 顆）' };
  }

  /* -------------------- 老師 30 秒開場台詞生成器 -------------------- */
  function getOpeningScript({ mode = '20', limit = 20, wasabiEnabled = false } = {}) {
    const firstLine = mode === '99'
      ? '「各位看這隻胖河豚——數到 99 還活著，破 100 當場撐爆！」'
      : `「各位看這隻胖河豚——今天我們輪流餵牠，記住：吃到第 ${limit} 顆，牠就會當場撐爆！」`;
    const wasabiLine = wasabiEnabled
      ? ' 但小心裡面混了一張【🌶️ 地獄芥末辣蝦】，抽到直接噴火，有可能當場自爆喔！'
      : '';
    return [
      firstLine,
      `「輪到你們先在平板上答生物題：答對，就能選餵飼料，順便偷偷抽一張『九九暗牌』藏在 iPad 裡！別組完全看不到，你要裝死、偷笑、還是唬爛別組隨便你；要是手牌滿了還想換新牌？抱歉，丟掉的那張舊牌會當場翻開給全班笑！${wasabiLine}」`,
      '「答錯就慘了——不能出牌、不能抽牌，還得強制再塞給河豚！沒輪到的組別也別放空，在平板預測答案集滿 5 點研究能量，就能幫全組消氣！」',
      '「右邊看得到還剩幾張神卡，快爆時趕快甩出迴轉、指定或 Pass 把鍋踢給隔壁組——最後把河豚撐爆的那一組，恭喜獲得今日 VIP 收尾特獎！」',
      '「各組 iPad 掃碼入房，準備開餵！」'
    ];
  }

  /* -------------------- 8+1 款 0～20 秒爆笑收場任務 -------------------- */
  const FINALE_TASKS = [
    {
      id: 'salute',
      title: '加料版「下課敬禮口令」',
      duration: '0 秒',
      desc: '把「起立、立正、敬禮」交給落敗組喊，全班喊完後補一句：「老師再見，我們是本節爆豚苦主！」'
    },
    {
      id: 'puff_pose',
      title: '「河豚鼓腮」定格謝幕',
      duration: '10 秒',
      desc: '全組起立面向全班，雙手叉腰、腮幫子鼓到最大憋 5 秒，齊聲喊：「我們把河豚撐爆了，大家下課快樂！」'
    },
    {
      id: 'honor_guard',
      title: '「恭送生物大神」尊榮通道',
      duration: '10–15 秒',
      desc: '全組站在走道兩側（不擋路），過關組背書包經過時微笑抱拳齊喊：「恭送存活大神慢走！」'
    },
    {
      id: 'podium_cast',
      title: '講台「觸控筆＋板擦」拆彈轉播',
      duration: '15–20 秒',
      desc: '派 1 人把黑板擦乾淨、觸控筆歸位，同組用體育主播腔實況轉播：「漂亮的一記板擦！觸控筆歸位，講台危機解除！」'
    },
    {
      id: 'news_flash',
      title: '「錯題緊急新聞快訊」一句版',
      duration: '15 秒',
      isDynamicWrong: true,
      desc: '全組用新聞主播口氣嚴肅合唸：「緊急插播！{{CONCEPT}}，請大家不要再餵錯啦！」'
    },
    {
      id: 'burp_exit',
      title: '「嗝氣消氣」游水解散',
      duration: '5–10 秒',
      desc: '致敬超級打嗝券——下課後手比小魚鰭，用超低沉氣泡音齊喊一聲：「咕嚕——嗝！」再收拾書包。'
    },
    {
      id: 'minesweeper',
      title: '20 秒「河豚碎片」掃雷小隊',
      duration: '20 秒',
      desc: '全班收書包同時巡視走道撿紙屑、推椅子，大聲回報老師：「報告，教室無殘留河豚碎片！」'
    },
    {
      id: 'cheerleader',
      title: '下節課「5 秒啦啦隊」欠債券',
      duration: '本節 0 秒',
      desc: '本節立刻放行下課！下次上生物課開新局前，由落敗組先喊：「這隻河豚拜託撐久一點，大家加油！」'
    },
    {
      id: 'classic',
      title: '經典班規收尾任務',
      duration: '下課執行',
      desc: '關窗、關門、關燈、檢查與歸還平板車！'
    }
  ];

  function resolveFinaleTaskText(task, wrongLog) {
    if (!task) return FINALE_TASKS[FINALE_TASKS.length - 1].desc;
    if (!task.isDynamicWrong) return task.desc;
    const sample = Array.isArray(wrongLog) && wrongLog.length > 0 ? wrongLog[0] : null;
    const concept = sample
      ? `「${sample.text.slice(0, 26)}${sample.text.length > 26 ? '…' : ''}」正解是【${sample.correctOption}】`
      : '本局全班超強零錯題，生物觀念全部滿分';
    return task.desc.replace('{{CONCEPT}}', concept);
  }

  /* -------------------- 基礎工具 -------------------- */
  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function normalizeArray(val) {
    if (!val) return [];
    if (Array.isArray(val)) return val.filter((v) => v !== undefined && v !== null);
    if (typeof val === 'object') {
      return Object.keys(val)
        .sort((a, b) => Number(a) - Number(b))
        .map((k) => val[k])
        .filter((v) => v !== undefined && v !== null);
    }
    return [];
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function makeId() {
    return Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function deepClone(obj) {
    return obj == null ? obj : JSON.parse(JSON.stringify(obj));
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function normalizeClassForGas(cls) {
    return String(cls || '').trim().replace(/班$/, '').replace(/^7([甲乙丙])$/, '七$1');
  }

  /* -------------------- 離線備援七年級生物題庫（20 題） -------------------- */
  const DEMO_QUESTIONS = [
    { id: 'demo_1', unit: '精選生物', text: '下列哪一種構造是植物細胞有，但動物細胞沒有的？', options: ['細胞壁', '細胞膜', '細胞核', '粒線體'], answerIndex: 0, difficulty: '易', explanation: '植物細胞具有纖維素組成的細胞壁、葉綠體與大液胞，動物細胞沒有細胞壁。' },
    { id: 'demo_2', unit: '精選生物', text: '細胞中負責產生能量的「發電廠」是指下列哪個構造？', options: ['液胞', '粒線體', '葉綠體', '細胞壁'], answerIndex: 1, difficulty: '易', explanation: '粒線體進行呼吸作用，將養分轉換成細胞可用的能量。' },
    { id: 'demo_3', unit: '精選生物', text: '使用複式顯微鏡觀察時，若想讓視野內細胞看起來「更大、數量更少」，應換用什麼？', options: ['低倍物鏡', '高倍物鏡', '平面反光鏡', '較小光圈'], answerIndex: 1, difficulty: '易', explanation: '高倍物鏡放大倍率高，看到的細胞較大，但視野範圍縮小、細胞數目變少。' },
    { id: 'demo_4', unit: '精選生物', text: '將紅血球放進高濃度食鹽水中，細胞會發生什麼變化？', options: ['吸水脹破', '維持不變', '失水萎縮', '開始分裂'], answerIndex: 2, difficulty: '中', explanation: '高濃度食鹽水外環境滲透壓高，紅血球會因滲透作用失水而皺縮。' },
    { id: 'demo_5', unit: '精選生物', text: '植物進行光合作用的主要場所是葉片細胞中的哪個構造？', options: ['細胞核', '粒線體', '葉綠體', '細胞膜'], answerIndex: 2, difficulty: '易', explanation: '葉綠體含有葉綠素，能吸收光能進行光合作用製造葡萄糖。' },
    { id: 'demo_6', unit: '精選生物', text: '澱粉在人體消化道中，最早開始被分解的器官是？', options: ['口腔', '胃', '小腸', '大腸'], answerIndex: 0, difficulty: '易', explanation: '唾液中含有澱粉酶，可以在口腔中將澱粉初步分解為麥芽糖。' },
    { id: 'demo_7', unit: '精選生物', text: '人體內進行氣體交換（氧氣與二氧化碳）的構造主要位於？', options: ['氣管', '支氣管', '肺泡', '橫膈'], answerIndex: 2, difficulty: '易', explanation: '肺泡表面積大且布滿微血管，是氧氣進入血液、二氧化碳排出的主要場所。' },
    { id: 'demo_8', unit: '精選生物', text: '下列哪一種血管管壁最厚、彈性最好，負責將血液送離心臟？', options: ['動脈', '靜脈', '微血管', '淋巴管'], answerIndex: 0, difficulty: '易', explanation: '動脈承受心臟收縮的高壓，因此管壁最厚且富有彈性。' },
    { id: 'demo_9', unit: '精選生物', text: '人體中哪一種血球的主要功能是「吞噬病原體、防禦疾病」？', options: ['紅血球', '白血球', '血小板', '血漿'], answerIndex: 1, difficulty: '易', explanation: '白血球是免疫防禦的主力，可離開血管吞噬入侵的細菌。' },
    { id: 'demo_10', unit: '精選生物', text: '遇到燙手物品時立刻縮手，這個反射動作的「控制中樞」是？', options: ['大腦', '小腦', '腦幹', '脊髓'], answerIndex: 3, difficulty: '易', explanation: '四肢的反射動作由脊髓控制，反應迅速不需先經大腦意識判斷。' },
    { id: 'demo_11', unit: '精選生物', text: '人體負責維持運動平衡與肌肉協調的構造是？', options: ['大腦', '小腦', '腦幹', '脊髓'], answerIndex: 1, difficulty: '易', explanation: '小腦協調全身肌肉運動與身體平衡，如騎腳踏車與走平衡木。' },
    { id: 'demo_12', unit: '精選生物', text: '植物體內負責向上運輸水分與礦物質的構造稱為？', options: ['韌皮部', '木質部', '形成層', '氣孔'], answerIndex: 1, difficulty: '易', explanation: '木質部中的導管負責將根吸收的水分和礦物質由下往上輸送到葉。' },
    { id: 'demo_13', unit: '精選生物', text: '下列哪一種消化液「不含」消化酵素，但可乳化脂質？', options: ['膽汁', '唾液', '胃液', '胰液'], answerIndex: 0, difficulty: '中', explanation: '膽汁由肝臟分泌、膽囊儲存，不含酵素但能將大油滴乳化成細微脂肪球。' },
    { id: 'demo_14', unit: '精選生物', text: '心臟四個腔室中，管壁最厚且負責將充氧血送往全身的是？', options: ['左心房', '右心房', '左心室', '右心室'], answerIndex: 2, difficulty: '中', explanation: '左心室需要把血液打入主動脈流經全身，因此心肌壁最厚。' },
    { id: 'demo_15', unit: '精選生物', text: '吃飽飯後血糖升高，人體會分泌哪一種激素來促使血糖下降？', options: ['升糖素', '胰島素', '腎上腺素', '甲狀腺素'], answerIndex: 1, difficulty: '易', explanation: '胰島素促進細胞吸收葡萄糖，並促使多餘血糖轉變為肝糖儲存。' },
    { id: 'demo_16', unit: '精選生物', text: '將劇毒的氨轉變為毒性較低的尿素的器官是？', options: ['腎臟', '肝臟', '膀胱', '肺臟'], answerIndex: 1, difficulty: '中', explanation: '肝臟負責解毒將氨轉成尿素，再經由腎臟過濾隨尿液排出。' },
    { id: 'demo_17', unit: '精選生物', text: '複式顯微鏡下觀察寫著字母「b」的玻片，視野中會看到什麼？', options: ['b', 'd', 'p', 'q'], answerIndex: 3, difficulty: '中', explanation: '複式顯微鏡成像上下顛倒、左右相反，旋轉 180° 後 b 會變成 q。' },
    { id: 'demo_18', unit: '精選生物', text: '植物葉片上負責控制氣孔開關的細胞稱為？', options: ['表皮細胞', '葉肉細胞', '保衛細胞', '角質層'], answerIndex: 2, difficulty: '易', explanation: '保衛細胞含有葉綠體，吸水膨脹時氣孔打開，失水萎縮時關閉。' },
    { id: 'demo_19', unit: '精選生物', text: '酵素（酶）的主要化學成分大多屬於哪一類物質？', options: ['蛋白質', '醣類', '脂質', '核酸'], answerIndex: 0, difficulty: '易', explanation: '絕大多數酵素由蛋白質構成，高溫容易變性失活。' },
    { id: 'demo_20', unit: '精選生物', text: '人體的呼吸、心跳與吞嚥等基本生命中樞位於？', options: ['大腦', '小腦', '腦幹', '脊髓'], answerIndex: 2, difficulty: '易', explanation: '腦幹負責維持呼吸與心跳等基本生命現象，被稱為生命中樞。' }
  ];

  /* -------------------- 大廳一共用題庫讀取 -------------------- */
  function normalizeQuestion(raw, unitLabel, idx) {
    if (!raw || typeof raw !== 'object') return null;
    const text = String(raw.question || raw.q || raw.text || raw.stem || '').trim();
    if (!text) return null;

    let options = [];
    if (Array.isArray(raw.options)) options = raw.options.map((o) => String(o).trim());
    else if (Array.isArray(raw.choices)) options = raw.choices.map((o) => String(o).trim());
    else options = [raw.A, raw.B, raw.C, raw.D].filter((v) => v != null).map((o) => String(o).trim());
    if (options.length < 2) return null;

    let answerIndex = -1;
    const cand = raw.answerIndex ?? raw.correctIndex ?? raw.ans ?? raw.answer ?? raw.correct;
    if (typeof cand === 'number' && cand >= 0 && cand < options.length) {
      answerIndex = cand;
    } else if (typeof cand === 'string') {
      const t = cand.trim();
      const li = 'ABCD'.indexOf(t.toUpperCase());
      if (t.length === 1 && li >= 0 && li < options.length) answerIndex = li;
      else if (/^[0-3]$/.test(t) && Number(t) < options.length) answerIndex = Number(t);
      else {
        const mi = options.findIndex((opt) => opt === t);
        if (mi >= 0) answerIndex = mi;
      }
    }
    if (answerIndex < 0) return null;

    return {
      id: String(raw.id || `${unitLabel}_${idx}`),
      unit: unitLabel,
      text,
      options: options.slice(0, 4),
      answerIndex,
      difficulty: String(raw.difficulty || '中'),
      explanation: String(raw.explanation || raw.explain || raw.exp || raw.analysis || '（無補充詳解）').trim()
    };
  }

  function shuffleQuestionOptions(q) {
    const tagged = q.options.map((text, idx) => ({ text, isCorrect: idx === q.answerIndex }));
    const shuffled = shuffle(tagged);
    return {
      id: q.id,
      unit: q.unit,
      text: q.text,
      options: shuffled.map((t) => t.text),
      answerIndex: Math.max(0, shuffled.findIndex((t) => t.isCorrect)),
      difficulty: q.difficulty || '中',
      explanation: q.explanation || '（無補充詳解）'
    };
  }

  async function loadManifestUnits() {
    const res = await fetch(`${CONFIG.MANIFEST_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`manifest HTTP ${res.status}`);
    const data = await res.json();
    const groups = [];
    if (Array.isArray(data.publishers)) {
      data.publishers.forEach((pub) => {
        if (pub.status === 'placeholder') return;
        (pub.semesters || []).forEach((sem) => {
          if (!Array.isArray(sem.units) || sem.units.length === 0) return;
          groups.push({
            label: `${pub.name} · ${sem.name}`,
            publisher: pub.name,
            semester: sem.name,
            units: sem.units.filter((u) => u && u.file).map((u) => ({
              id: u.id || u.file,
              title: u.title || u.file,
              file: u.file,
              publisher: pub.name,
              semester: sem.name,
              count: u.count || 0
            }))
          });
        });
      });
    }
    return groups;
  }

  async function loadQuestionBank(unitFiles) {
    const files = Array.isArray(unitFiles) ? unitFiles.filter(Boolean) : [];
    const picked = [];
    const loadedLabels = [];

    for (const file of files) {
      const url = file.startsWith('http') || file.startsWith('..')
        ? file
        : `${CONFIG.QUESTION_BASE_PATH}${file}`;
      try {
        const res = await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) continue;
        const json = await res.json();
        const rawList = Array.isArray(json)
          ? json
          : Array.isArray(json.questions)
          ? json.questions
          : Array.isArray(json.items)
          ? json.items
          : [];
        const unitLabel = json.unitTitle || file.replace(/^.*[\\/]/, '').replace(/\.json$/i, '');
        const parsed = rawList.map((q, i) => normalizeQuestion(q, unitLabel, i)).filter(Boolean);
        if (parsed.length > 0) {
          picked.push(...parsed);
          loadedLabels.push(unitLabel);
        }
      } catch (_err) {
        // 繼續嘗試下一單元
      }
    }

    if (picked.length > 0) {
      return {
        questions: shuffle(picked),
        usedDemo: false,
        loadedLabels
      };
    }
    return {
      questions: shuffle(DEMO_QUESTIONS),
      usedDemo: true,
      loadedLabels: ['精選快問快答（20 題）']
    };
  }

  /* -------------------- GAS 計分表送出（僅於結算送出 1 次） -------------------- */
  function formatScoreText(summary) {
    const cap = summary.mode === '99' ? '0→99' : `0→${summary.limit}`;
    const header = `【貪吃河豚 99】班級 ${summary.className}｜第 ${summary.roundNumber} 隻｜模式 ${cap}｜單元 ${summary.unitLabel || '精選生物'}`;
    const lines = summary.teams.map((t, i) => {
      const tag = t.id === summary.loserTeamId ? '💥爆裂落敗' : '✅安全存活';
      const seats = t.memberSeats ? ` [座號:${t.memberSeats}]` : '';
      return `${t.emoji || ''} G${i + 1} ${t.name}${seats}：答對 ${t.correct || 0}/${t.total || 0}｜預測命中 ${t.hits || 0} 次｜${tag}`;
    });
    return [header, ...lines].join('\n');
  }

  async function submitScoreToGas(summary) {
    const fallbackText = formatScoreText(summary);
    const gasClass = normalizeClassForGas(summary.className);
    const rows = [];

    summary.teams.forEach((team, idx) => {
      const isLoser = team.id === summary.loserTeamId;
      const score = (team.correct || 0) * 10 + (isLoser ? 0 : 20) + (team.hits || 0) * 3;
      const seats = String(team.memberSeats || '')
        .split(/[,，\s]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const targets = seats.length > 0
        ? seats.map((s) => ({ seat: s.replace(/\D/g, '').padStart(2, '0') || String(91 + idx), name: `${team.name}` }))
        : [{ seat: String(91 + idx), name: `${team.name}` }];

      targets.forEach((tgt) => {
        rows.push({
          className: gasClass,
          class: gasClass,
          seat: tgt.seat,
          name: tgt.name,
          score,
          originalScore: score,
          correct: team.correct || 0,
          total: team.total || 0,
          wrongCount: Math.max(0, (team.total || 0) - (team.correct || 0)),
          gameTitle: CONFIG.GAME_TITLE,
          units: `${CONFIG.GAME_TITLE} (${summary.unitLabel || '綜合'})`,
          note: `第${summary.roundNumber}隻｜${isLoser ? '爆裂落敗' : '安全存活'}｜預測${team.hits || 0}次`,
          timestamp: new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })
        });
      });
    });

    if (!CONFIG.GAS_ENDPOINT) {
      return { ok: false, message: '未設定 GAS 端點，請使用「複製組別成績」或匯出 CSV。', fallbackText, rows };
    }

    let okCount = 0;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      for (const row of rows) {
        const res = await fetch(CONFIG.GAS_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(row),
          signal: ctrl.signal
        });
        if (res.ok) okCount++;
      }
      clearTimeout(timer);
      return {
        ok: okCount > 0,
        message: okCount === rows.length
          ? `已同步 ${okCount} 筆結算紀錄至 Google 試算表！`
          : `已同步 ${okCount}/${rows.length} 筆，建議順手匯出 CSV 留存。`,
        fallbackText,
        rows
      };
    } catch (err) {
      clearTimeout(timer);
      return {
        ok: false,
        message: err.name === 'AbortError'
          ? '網路連線逾時（8 秒降級保護），請點「複製組別成績」或匯出 CSV。'
          : `暫無法寫入試算表（${err.message}），請使用複製成績或 CSV 備援。`,
        fallbackText,
        rows
      };
    }
  }

  /* -------------------- 雙模式即時同步層（Firebase RTDB / BroadcastChannel） -------------------- */
  function isFirebaseReady() {
    const c = CONFIG.FIREBASE_CONFIG || {};
    return Boolean(c.apiKey && c.databaseURL && typeof global.firebase !== 'undefined');
  }

  function createFirebaseSync() {
    if (!global.firebase.apps.length) {
      global.firebase.initializeApp(CONFIG.FIREBASE_CONFIG);
    }
    const db = global.firebase.database();
    const root = CONFIG.ROOM_ROOT_PATH;

    return {
      modeName: 'firebase',
      async init() {},
      goOnline() {
        try { db.goOnline(); } catch (_err) {}
      },
      goOffline() {
        try { db.goOffline(); } catch (_err) {}
      },
      async clearOldRooms() {
        try {
          const snap = await db.ref(root).once('value');
          const all = snap.val();
          if (!all) return;
          const cutoff = Date.now() - CONFIG.ROOM_TTL_MS;
          const removals = [];
          Object.keys(all).forEach((code) => {
            const createdAt = all[code] && all[code].meta && all[code].meta.createdAt;
            if (createdAt && createdAt < cutoff) removals.push(db.ref(`${root}/${code}`).remove());
          });
          await Promise.all(removals);
        } catch (_err) {
          // Security Rules 禁止列舉根節點時靜默略過，不印出 console.error
        }
      },
      bindHostPresence(roomCode) {
        this.goOnline();
        const connectedRef = db.ref('.info/connected');
        const hostOnlineRef = db.ref(`${root}/${roomCode}/state/hostOnline`);
        let active = true;
        const onConnected = (snap) => {
          if (!active || snap.val() !== true) return;
          try {
            hostOnlineRef.onDisconnect().set(false).then(() => {
              if (active) hostOnlineRef.set(true).catch(() => {});
            }).catch(() => {});
          } catch (_err) {}
        };
        connectedRef.on('value', onConnected);
        return () => {
          active = false;
          connectedRef.off('value', onConnected);
          try { hostOnlineRef.onDisconnect().cancel().catch(() => {}); } catch (_err) {}
        };
      },
      async roomExists(roomCode) {
        const snap = await db.ref(`${root}/${roomCode}/meta`).once('value');
        return snap.exists();
      },
      async setRoomMeta(roomCode, meta) {
        await db.ref(`${root}/${roomCode}/meta`).set(meta);
      },
      async setState(roomCode, state) {
        await db.ref(`${root}/${roomCode}/state`).set(state);
      },
      async setRoomPhase(roomCode, phase, hostOnline) {
        const updates = {};
        updates[`${root}/${roomCode}/state/phase`] = phase;
        if (typeof hostOnline === 'boolean') updates[`${root}/${roomCode}/state/hostOnline`] = hostOnline;
        await db.ref().update(updates);
      },
      async setPrivateHand(roomCode, teamId, handObj) {
        await db.ref(`${root}/${roomCode}/privateHands/${teamId}`).set(handObj);
      },
      async pushAction(roomCode, actionObj) {
        await db.ref(`${root}/${roomCode}/actions`).push(actionObj);
      },
      async removeAction(roomCode, key) {
        await db.ref(`${root}/${roomCode}/actions/${key}`).remove();
      },
      async deleteRoom(roomCode) {
        try { await db.ref(`${root}/${roomCode}`).remove(); } catch (_err) {}
      },
      subscribeState(roomCode, cb, opts) {
        const ref = db.ref(`${root}/${roomCode}/state`);
        let seenInitial = false;
        const emitNull = Boolean(opts && opts.emitNull);
        const handler = (snap) => {
          const v = snap.val();
          if (v) {
            seenInitial = true;
            cb(v);
          } else if (emitNull && seenInitial) {
            cb(null);
          }
        };
        ref.on('value', handler);
        return () => ref.off('value', handler);
      },
      subscribePrivateHand(roomCode, teamId, cb) {
        const ref = db.ref(`${root}/${roomCode}/privateHands/${teamId}`);
        const handler = (snap) => cb(snap.val() || { cards: [] });
        ref.on('value', handler);
        return () => ref.off('value', handler);
      },
      subscribeActions(roomCode, cb) {
        const ref = db.ref(`${root}/${roomCode}/actions`);
        const handler = (snap) => { const v = snap.val(); if (v) cb(snap.key, v); };
        ref.on('child_added', handler);
        return () => ref.off('child_added', handler);
      }
    };
  }

  function createDemoSync() {
    const ch = typeof global.BroadcastChannel !== 'undefined'
      ? new global.BroadcastChannel('bio_puffer99_demo_v2')
      : null;
    const kMeta = (c) => `bp99_meta_${c}`;
    const kState = (c) => `bp99_state_${c}`;
    const kHand = (c, t) => `bp99_hand_${c}_${t}`;
    const kAct = (c, id) => `bp99_act_${c}_${id}`;
    const safeSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_e) {} };
    const safeGet = (k) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (_e) { return null; } };

    return {
      modeName: 'demo',
      async init() {},
      goOnline() {},
      goOffline() {},
      async clearOldRooms() {},
      bindHostPresence() { return () => {}; },
      async roomExists(code) { return Boolean(safeGet(kMeta(code)) || safeGet(kState(code))); },
      async setRoomMeta(code, meta) { safeSet(kMeta(code), meta); },
      async setState(code, state) {
        safeSet(kState(code), state);
        if (ch) ch.postMessage({ kind: 'state', code, state });
      },
      async setRoomPhase(code, phase, hostOnline) {
        const cur = safeGet(kState(code));
        if (!cur) return;
        cur.phase = phase;
        if (typeof hostOnline === 'boolean') cur.hostOnline = hostOnline;
        safeSet(kState(code), cur);
        if (ch) ch.postMessage({ kind: 'state', code, state: cur });
      },
      async setPrivateHand(code, tid, handObj) {
        safeSet(kHand(code, tid), handObj);
        if (ch) ch.postMessage({ kind: 'hand', code, tid, handObj });
      },
      async pushAction(code, actionObj) {
        const id = actionObj.reqId || makeId();
        safeSet(kAct(code, id), actionObj);
        if (ch) ch.postMessage({ kind: 'action', code, key: id, actionObj });
      },
      async removeAction(code, key) { try { localStorage.removeItem(kAct(code, key)); } catch (_e) {} },
      async deleteRoom(code) {
        try { localStorage.removeItem(kMeta(code)); localStorage.removeItem(kState(code)); } catch (_e) {}
        if (ch) ch.postMessage({ kind: 'state', code, state: null });
      },
      subscribeState(code, cb, opts) {
        const emitNull = Boolean(opts && opts.emitNull);
        let seenInitial = false;
        const init = safeGet(kState(code));
        if (init) { seenInitial = true; setTimeout(() => cb(init), 0); }
        const onMsg = (ev) => {
          const d = ev.data;
          if (!d || d.kind !== 'state' || d.code !== code) return;
          if (d.state) { seenInitial = true; cb(d.state); }
          else if (emitNull && seenInitial) cb(null);
        };
        const onStore = (ev) => {
          if (ev.key !== kState(code)) return;
          if (ev.newValue) { try { seenInitial = true; cb(JSON.parse(ev.newValue)); } catch (_e) {} }
          else if (emitNull && seenInitial) cb(null);
        };
        if (ch) ch.addEventListener('message', onMsg);
        global.addEventListener('storage', onStore);
        return () => { if (ch) ch.removeEventListener('message', onMsg); global.removeEventListener('storage', onStore); };
      },
      subscribePrivateHand(code, tid, cb) {
        const init = safeGet(kHand(code, tid));
        setTimeout(() => cb(init || { cards: [] }), 0);
        const onMsg = (ev) => { const d = ev.data; if (d && d.kind === 'hand' && d.code === code && d.tid === tid) cb(d.handObj || { cards: [] }); };
        const onStore = (ev) => { if (ev.key === kHand(code, tid) && ev.newValue) { try { cb(JSON.parse(ev.newValue)); } catch (_e) {} } };
        if (ch) ch.addEventListener('message', onMsg);
        global.addEventListener('storage', onStore);
        return () => { if (ch) ch.removeEventListener('message', onMsg); global.removeEventListener('storage', onStore); };
      },
      subscribeActions(code, cb) {
        const onMsg = (ev) => { const d = ev.data; if (d && d.kind === 'action' && d.code === code) cb(d.key, d.actionObj); };
        const pfx = `bp99_act_${code}_`;
        const onStore = (ev) => { if (ev.key && ev.key.startsWith(pfx) && ev.newValue) { try { cb(ev.key.slice(pfx.length), JSON.parse(ev.newValue)); } catch (_e) {} } };
        if (ch) ch.addEventListener('message', onMsg);
        global.addEventListener('storage', onStore);
        return () => { if (ch) ch.removeEventListener('message', onMsg); global.removeEventListener('storage', onStore); };
      }
    };
  }

  function createSyncClient() {
    return isFirebaseReady() ? createFirebaseSync() : createDemoSync();
  }

  /* -------------------- Web Audio API 內建音效引擎 -------------------- */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }
    unlock() {
      if (this.muted) return;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
    _ensure() {
      if (this.muted) return null;
      this.unlock();
      return this.ctx;
    }
    toggleMute() { this.muted = !this.muted; return this.muted; }
    setMuted(flag) { this.muted = Boolean(flag); return this.muted; }
    isMuted() { return this.muted; }
    pop(ratio = 0.25) {
      const ctx = this._ensure(); if (!ctx) return;
      const now = ctx.currentTime;
      const f = 250 + Math.min(1, Math.max(0, ratio)) * 440;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f, now); o.frequency.exponentialRampToValueAtTime(f * 2.15, now + 0.085);
      g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      o.connect(g).connect(ctx.destination); o.start(now); o.stop(now + 0.15);
    }
    flip() {
      const ctx = this._ensure(); if (!ctx) return;
      const now = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * 0.09);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const s = ctx.createBufferSource(); s.buffer = buf;
      const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.setValueAtTime(1400, now);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.22, now); g.gain.exponentialRampToValueAtTime(0.01, now + 0.09);
      s.connect(flt).connect(g).connect(ctx.destination); s.start(now);
    }
    burp() {
      const ctx = this._ensure(); if (!ctx) return;
      const now = ctx.currentTime;
      [0, 0.09, 0.18].forEach((off, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(320 - i * 52, now + off); o.frequency.exponentialRampToValueAtTime(135, now + off + 0.09);
        g.gain.setValueAtTime(0.16, now + off); g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.11);
        o.connect(g).connect(ctx.destination); o.start(now + off); o.stop(now + off + 0.12);
      });
    }
    heartbeat() {
      const ctx = this._ensure(); if (!ctx) return;
      const now = ctx.currentTime;
      [0, 0.18].forEach((delay, idx) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(idx === 0 ? 80 : 66, now + delay); o.frequency.exponentialRampToValueAtTime(36, now + delay + 0.12);
        g.gain.setValueAtTime(0.24, now + delay); g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.14);
        o.connect(g).connect(ctx.destination); o.start(now + delay); o.stop(now + delay + 0.15);
      });
    }
    wasabi() {
      const ctx = this._ensure(); if (!ctx) return;
      const now = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(195, now); o.frequency.linearRampToValueAtTime(530, now + 0.16); o.frequency.linearRampToValueAtTime(118, now + 0.34);
      g.gain.setValueAtTime(0.14, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      o.connect(g).connect(ctx.destination); o.start(now); o.stop(now + 0.38);
    }
    boom() {
      const ctx = this._ensure(); if (!ctx) return;
      const now = ctx.currentTime;
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(155, now); o.frequency.exponentialRampToValueAtTime(28, now + 0.56);
      og.gain.setValueAtTime(0.26, now); og.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      o.connect(og).connect(ctx.destination); o.start(now); o.stop(now + 0.6);
      const len = Math.floor(ctx.sampleRate * 0.35);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
      const n = ctx.createBufferSource(); n.buffer = buf;
      const ng = ctx.createGain(); ng.gain.setValueAtTime(0.24, now); ng.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      n.connect(ng).connect(ctx.destination); n.start(now);
    }
    correct() {
      const ctx = this._ensure(); if (!ctx) return;
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(freq, now + i * 0.065);
        g.gain.setValueAtTime(0.14, now + i * 0.065); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.2);
        o.connect(g).connect(ctx.destination); o.start(now + i * 0.065); o.stop(now + i * 0.065 + 0.22);
      });
    }
    wrong() {
      const ctx = this._ensure(); if (!ctx) return;
      const now = ctx.currentTime;
      [250, 195].forEach((freq, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'square'; o.frequency.setValueAtTime(freq, now + i * 0.13);
        g.gain.setValueAtTime(0.085, now + i * 0.13); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.13 + 0.17);
        o.connect(g).connect(ctx.destination); o.start(now + i * 0.13); o.stop(now + i * 0.13 + 0.19);
      });
    }
    chime() {
      const ctx = this._ensure(); if (!ctx) return;
      const now = ctx.currentTime;
      [660, 880].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f, now + i * 0.12);
        g.gain.setValueAtTime(0.15, now + i * 0.12); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.28);
        o.connect(g).connect(ctx.destination); o.start(now + i * 0.12); o.stop(now + i * 0.12 + 0.3);
      });
    }
    pumpStep(ratio = 0.2) {
      const ctx = this._ensure(); if (!ctx) return;
      const now = ctx.currentTime;
      const r = Math.min(1, Math.max(0, ratio));
      const base = 180 + r * 380;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(base * 0.85, now);
      o.frequency.exponentialRampToValueAtTime(base * 1.48, now + 0.11);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      o.connect(g).connect(ctx.destination); o.start(now); o.stop(now + 0.17);
      if (r >= 0.78) this.strainCreak(0.08);
    }
    strainCreak(delay = 0) {
      const ctx = this._ensure(); if (!ctx) return;
      const now = ctx.currentTime + delay;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(760, now);
      o.frequency.linearRampToValueAtTime(980, now + 0.05);
      o.frequency.linearRampToValueAtTime(640, now + 0.1);
      g.gain.setValueAtTime(0.045, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      o.connect(g).connect(ctx.destination); o.start(now); o.stop(now + 0.12);
    }
    pumpSqueal() {
      const ctx = this._ensure(); if (!ctx) return;
      const now = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(340, now);
      o.frequency.exponentialRampToValueAtTime(1180, now + 0.46);
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(900, now);
      flt.frequency.exponentialRampToValueAtTime(2100, now + 0.46);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      o.connect(flt).connect(g).connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.5);
    }
    deflate() {
      const ctx = this._ensure(); if (!ctx) return;
      const now = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(620, now);
      o.frequency.exponentialRampToValueAtTime(140, now + 0.48);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      o.connect(g).connect(ctx.destination); o.start(now); o.stop(now + 0.52);
      const len = Math.floor(ctx.sampleRate * 0.32);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const n = ctx.createBufferSource(); n.buffer = buf;
      const flt = ctx.createBiquadFilter(); flt.type = 'bandpass';
      flt.frequency.setValueAtTime(1900, now);
      flt.frequency.exponentialRampToValueAtTime(480, now + 0.3);
      const ng = ctx.createGain(); ng.gain.setValueAtTime(0.15, now); ng.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      n.connect(flt).connect(ng).connect(ctx.destination); n.start(now);
    }
  }

  function getPufferStage(feedCount, limit, isBoom) {
    if (isBoom || feedCount >= limit) return 4;
    const maxSafe = Math.max(1, limit - 1);
    const ratio = feedCount / maxSafe;
    if (ratio >= 0.78) return 3;
    if (ratio >= 0.42) return 2;
    return 1;
  }

  global.PufferShared = {
    CONFIG,
    TEAM_PRESETS,
    AI_RIVALS,
    CARD_ORDER,
    CARD_DEFS,
    FINALE_TASKS,
    getDeckComposition,
    buildInitialDeck,
    createEmptyDiscardCounts,
    computeRemainingCounts,
    getLimitByMode,
    getDisplayCap,
    getFeedOptions,
    getForcedWrongDelta,
    recommendSettings,
    getOpeningScript,
    resolveFinaleTaskText,
    shuffle,
    normalizeArray,
    escapeHtml,
    generateRoomCode,
    makeId,
    deepClone,
    formatMMSS,
    normalizeClassForGas,
    loadManifestUnits,
    loadQuestionBank,
    shuffleQuestionOptions,
    formatScoreText,
    submitScoreToGas,
    createSyncClient,
    SoundFX: new SoundEngine(),
    getPufferStage
  };
})(window);

/**
 * 現代校園：生物密室逃脫 (Escape-School · school2 質感動態升級版)
 * 保留 100% 原有契約：
 * 1. 16 道標準試題 (6 / 5 / 5 分層遞進) 與全部熱點精準座標 + manifest.json 共用題庫
 * 2. 教師預覽 (?preview=teacher / ?teacher=1) vs 學生實名派發 (?student=1 防繞過)
 * 3. 倒數計時系統 (全場 10 分鐘 / 分關 / 不限時) + 教師加時
 * 4. Stage 2 滲透作用配對機關 + Stage 3 科學探究歷程排序機關
 * 5. score-submit-modal.js 沙盒隔離與三階段結算
 * 動態升級：
 * - 60fps 物理光影 (夕陽斜射/手電筒探照/黑板與實驗桌微光/DNA反應柱電弧) + Web Audio 純合成音效
 * - 冷熱距離感應雷達準星 + 拖尾能量門禁晶片飛入頂部鎖芯 + COMBO 流光橫幅
 * - 答錯非血腥結界裂紋與微震動 + 答對翠綠修復
 * - 駐場活體「校園守護柴犬／實驗室小助手：柴助」點擊口訣互動
 * - 過關「親手刷校園門禁卡」解鎖儀式 + 雙向校園鐵捲門轉場
 */

(() => {
  'use strict';

  const SCENES = [
    'assets/scene0.webp?v=school2',
    'assets/scene1.webp?v=school2',
    'assets/scene2.webp?v=school2',
    'assets/scene3.webp?v=school2'
  ];
  const MASCOT_SRC = 'assets/aywai.webp?v=school2';

  const DEFAULT_STAGES = [
    {
      title: '放學後的異常教室',
      short: '異常教室',
      subtitle: '黑板在講話？窗外那坨東西還在跟我眨眼！',
      quota: { '易': 3, '中': 2, '難': 1 },
      items: [
        [
          '窗外怪影', 8, 27, 21, 40,
          '生物能對光線產生反應，這種現象最能說明哪項生命現象？',
          ['感應並回應環境刺激', '所有生物都會行光合作用', '所有生物都會飛', '生物不需要消耗能量'],
          0,
          '生物能感應外界環境刺激（如光線、溫度、聲音）並做出適當反應，這是維持生存的重要生命現象。',
          '易'
        ],
        [
          '黑板細胞圖', 55, 23, 27, 28,
          '植物細胞和動物細胞通常都具有下列哪個細胞構造？',
          ['細胞壁', '葉綠體', '細胞膜', '大型中央液胞'],
          2,
          '動植物細胞均具有細胞膜、細胞質、細胞核與粒線體；而細胞壁與葉綠體通常為植物細胞所特有。',
          '易'
        ],
        [
          '生物課本', 6, 71, 28, 18,
          '使用複式顯微鏡觀察玻片標本時，初次尋找觀察目標通常應先選用何種物鏡？',
          ['高倍物鏡', '低倍物鏡', '拆掉物鏡', '任意倍率皆相同'],
          1,
          '低倍物鏡視野較廣闊、明亮且景深較深，較容易快速搜尋並找到觀察標本的位置。',
          '易'
        ],
        [
          '書包與課桌', 34, 62, 19, 25,
          '細胞中主要負責進行呼吸作用、分解有機養分以釋放能量的構造是？',
          ['粒線體', '細胞壁', '葉綠體', '液胞'],
          0,
          '粒線體被稱為「細胞的能量工廠」，可進行呼吸作用消耗氧氣分解養分，產生生物活動所需的能量。',
          '中'
        ],
        [
          '水族箱', 86, 72, 13, 26,
          '水族箱內的水草在光照充足時，藉由光合作用會吸收何種氣體並釋放何種氣體？',
          ['吸收二氧化碳，釋放氧氣', '吸收氧氣，釋放二氧化碳', '吸收氮氣，釋放氫氣', '不會吸收任何氣體'],
          0,
          '綠色植物行光合作用時，利用光能將水與吸收的二氧化碳轉化為葡萄糖與氧氣。',
          '中'
        ],
        [
          '教師桌上的筆記', 44, 49, 16, 17,
          '若要探究「光照強弱對綠豆發芽生長的影響」，在實驗設計中最關鍵的原則為何？',
          ['僅改變光照強弱，其餘水分、溫度等變因保持相同', '同時改變水分供給量與光照強度', '實驗組與對照組使用不同品種的植物種子', '隨意擺放且不需設置對照組'],
          0,
          '控制變因法要求實驗時「操作變因」只能有一個（光照），其餘條件（控制變因）必須嚴格保持一致，才能確認實驗結果的歸因。',
          '難'
        ]
      ]
    },
    {
      title: '失控的生物實驗室',
      short: '生物實驗室',
      subtitle: '培養皿在發光，阿歪說它只是「比較有活力」。',
      quota: { '易': 2, '中': 2, '難': 1 },
      items: [
        [
          '顯微鏡', 1, 43, 19, 35,
          '顯微鏡目鏡標示為 10X、物鏡標示為 40X，若將物鏡由 10X 切換至 40X，視野會產生何種變化？',
          ['總放大倍率為 400X，視野變暗且範圍變小', '總放大倍率為 50X，視野變亮且範圍變大', '總放大倍率為 400X，視野變亮且細胞數目變多', '總放大倍率不變，僅顏色加深'],
          0,
          '總放大倍率＝目鏡倍率×物鏡倍率（10×40=400倍）。當換至高倍鏡時，視野明亮度降低、視野範圍變小，看到的細胞數目變少但影像變大。',
          '易'
        ],
        [
          '試管架', 3, 66, 20, 29,
          '將人體紅血球放入純水中，紅血球會膨脹甚至破裂，此現象主要是水分子透過何種作用進出細胞膜？',
          ['滲透作用（水分子擴散）', '主動進食作用', '光合作用', '蒸散作用'],
          0,
          '水分子經由細胞膜自水濃度高處向水濃度低處的擴散稱為滲透作用。動物細胞無細胞壁保護，在低張溶液中吸水過多會脹破。',
          '中'
        ],
        [
          '標本櫃', 57, 20, 25, 43,
          '關於多細胞生物的層次結構，下列哪一項組合「完全正確」且指出了植物與動物體結構的主要差異？',
          ['植物體通常缺乏「器官系統」層次，動物體則有器官系統', '植物體具有器官系統，動物體沒有組織層次', '植物體的葉片屬於「組織」，花屬於「器官系統」', '動植物兩者都具有完全相同之五大結構層次'],
          0,
          '動物組成層次為：細胞→組織→器官→器官系統→個體；植物通常由細胞→組織→器官直接構成個體，不具器官系統層次。',
          '中'
        ],
        [
          '培養皿', 38, 76, 26, 19,
          '在實驗室進行微生物分離培養時，下列哪一項操作最能有效防止雜菌污染？',
          ['培養皿開蓋時角度盡量小且靠近酒精燈火焰無菌區', '用未滅菌的棉花棒直接塗抹於培養基表面', '操作過程中大聲講話以驅趕空氣中的細菌', '培養皿不需蓋蓋子，直接放置於走廊通風處'],
          0,
          '無菌操作技術要求器材滅菌、開啟培養皿時開口傾斜微小，並在酒精燈對流產生的無菌區內進行，避免空氣落菌沉降。',
          '難'
        ],
        [
          '研究紀錄', 23, 66, 20, 28,
          '進行科學實驗時，為什麼必須設置「對照組（對照實驗）」？',
          ['作為基準組別，用以確認實驗組的差異確實是由操作變因所引起', '為了讓實驗數據看起來比較豐富', '確保實驗結果一定符合研究者的主觀假設', '減少實驗記錄所需花費的時間'],
          0,
          '對照組作為對比基準，排除其他干擾因素，以證實觀察到的結果確實是由操作變因所造成的效應。',
          '中'
        ]
      ]
    },
    {
      title: '地下神祕研究中心',
      short: '地下研究中心',
      subtitle: '最終核心正在啟動……等等，阿歪的名字怎麼在上面？',
      quota: { '易': 1, '中': 2, '難': 2 },
      items: [
        [
          '生物核心', 62, 17, 22, 47,
          '地下核心分析槽檢測出細菌與人體細胞，兩者在細胞構造上的最主要根本差異為何？',
          ['細菌為原核生物，遺傳物質無核膜包覆；人體細胞為真核生物，具有完整細胞核', '細菌有細胞核，人體細胞沒有遺傳物質', '細菌具有葉綠體，人體細胞具有細胞壁', '兩者均為多細胞生物，構造完全一樣'],
          0,
          '細菌屬於原核生物，沒有成形的細胞核（缺乏核膜）；動物與植物等屬於真核生物，具有由核膜包圍的完整細胞核。',
          '易'
        ],
        [
          '左側控制台', 25, 43, 25, 29,
          '人體的神經細胞具有細長突起、紅血球呈雙凹圓盤狀，這種細胞形態與特定功能相互配合的現象稱為？',
          ['細胞分化與專化', '突變與細胞消亡', '無性繁殖', '光合作用'],
          0,
          '多細胞生物在發育過程中，細胞經過分化形成具有特定形態、構造與功能的各類專化細胞，分工合作維持個體生命。',
          '中'
        ],
        [
          '右側螢幕', 79, 34, 19, 33,
          '當研究中心的主機運算發現「實驗數據與原本建立的假說產生矛盾」時，科學家最正當客觀的做法是？',
          ['重新檢視實驗步驟、確認數據真實性，並客觀修正假說', '刪除與假說不符的異常數據，只保留符合的部分', '修改原始記錄，讓數據看起來完美支持假設', '停止研究並隱瞞所有實驗成果'],
          0,
          '科學追求求真與實證，當數據真實有效且可重複但否定假說時，應誠實尊重證據，檢視實驗並提出修正後的新假說。',
          '難'
        ],
        [
          '地下通道', 7, 55, 21, 37,
          '在校園生態系統中，綠色植物（如榕樹、杜鵑）在生態系物質循環與能量流動中主要扮演何種角色？',
          ['生產者：利用太陽能將無機物合成有機養分', '消費者：主要掠食其他動物以獲取能量', '分解者：將動植物遺體完全礦化分解', '清道夫：只吞食枯枝落葉'],
          0,
          '綠色植物行光合作用自給自足，將太陽能固定為化學能，是生態系能量流入的起點，扮演「生產者」角色。',
          '中'
        ],
        [
          '阿歪記憶終端', 68, 48, 20, 37,
          '終端機最後一道認證：科學探究的標準核心程序依序應為下列何者？',
          ['觀察現象 → 提出問題 → 形成假說 → 設計並執行實驗 → 分析數據與結論', '形成假說 → 發表結論 → 提出問題 → 觀察', '執行實驗 → 觀察 → 投票表決 → 形成假說', '直接發表結論 → 尋找符合結論的實驗現象'],
          0,
          '科學方法標準歷程為：觀察現象引發好奇 → 提出待解決問題 → 根據現有知識形成假說 → 設計嚴謹實驗檢驗 → 分析數據歸納結論。',
          '難'
        ]
      ]
    }
  ];

  const SHIBA_MNEMONICS = [
    '汪！粒線體是細胞發電廠，葉綠體是植物太陽能板喔！',
    '汪！低倍物鏡先找目標，視野亮又廣，換高倍再細看！',
    '汪！動植物細胞都有細胞膜、細胞質、細胞核與粒線體！',
    '汪！高張濃鹽水紅血球會皺縮，放進純水會脹破喔！',
    '汪！植物少「器官系統」層次，動物五層全部都有！',
    '汪！控制變因一次只能改一個，實驗結論才公正！',
    '汪！觀察→提問→假說→實驗→結論，科學探究五步驟！',
    '汪！找不到線索？快用滑鼠手電筒照照看發光的位置！'
  ];

  const INTROS = {
    1: [
      ['得意', '喂！你終於來了！我等到電路都快長蜘蛛網了！'],
      ['驚嚇', '等等，窗外夕陽底下的黑影是不是在看我？我才沒怕喔！'],
      ['嘴硬', '教室裡有六個異常生物訊號。拿起手電筒雷達，快找線索！']
    ],
    2: [
      ['得意', '實驗室到了！先聲明，培養皿會發光絕對不是我搞的。'],
      ['驚嚇', '哇！柴助你看，它冒出螢光泡泡了！'],
      ['嘴硬', '五項科學調查！收集能量門禁晶片，最後還要刷卡開鐵捲門喔！']
    ],
    3: [
      ['疑惑', '地下三層？學校到底偷偷蓋了多少層啊？'],
      ['驚嚇', '等等……研究中心的管理者名字，為什麼是阿歪？！'],
      ['堅定', '我可能想起了什麼。先破解最後五道生物謎題！']
    ]
  };

  const ENDINGS = {
    1: [
      ['得意', '第一關完成！這當然是因為本天才與柴助指導有方。'],
      ['驚嚇', '走廊的防爆鐵捲門準備啟動了！快刷校園門禁卡解鎖！'],
      ['嘴硬', '走吧！本天才帶路……咳，你們先刷卡，我殿後。']
    ],
    2: [
      ['得意', '五項實驗調查完成！本天才的 CPU 都要鼓掌了。'],
      ['疑惑', '研究紀錄裡有我的主機識別碼……這到底代表什麼？'],
      ['堅定', '地下研究中心鐵捲門就在前面，刷卡查清楚真相吧！']
    ],
    3: [
      ['驚嚇', '等等！原來我就是這所學校的守護生物 AI？！'],
      ['疑惑', '難怪我一直記不得自己的來歷……原來記憶被病毒加密了。'],
      ['得意', '哼！不過……謝謝你們與柴助陪我找回記憶！']
    ]
  };

  const CERTIFICATES = [
    { icon: '🔎', name: '校園異象調查員', quote: '你居然通過了？本天才勉強收你當第一助手！' },
    { icon: '🧪', name: '菁英生物研究員', quote: '等等！你的生物研究能力快超過我了，這不科學！' },
    { icon: '🏆', name: '傳奇生物解謎大師', quote: '好吧！你才是這所學校最強的生物調查員！' }
  ];

  // State variables
  let stages = JSON.parse(JSON.stringify(DEFAULT_STAGES));
  const $ = id => document.getElementById(id);
  const PARAMS = new URLSearchParams(window.location.search);
  const isStudent = PARAMS.get('student') === '1';
  const isTeacher = !isStudent && (
    window.location.protocol === 'file:' ||
    PARAMS.get('preview') === 'teacher' ||
    PARAMS.get('teacher') === '1' ||
    PARAMS.get('preview') === '1' ||
    PARAMS.get('mode') === 'teacher' ||
    PARAMS.get('role') === 'teacher'
  );

  let currentScene = 0;
  let solvedClues = [new Set(), new Set(), new Set()];
  let earnedCertificates = [false, false, false];
  let activeClueIndex = -1;
  let currentQuestionMistakes = 0;
  let questionAnswered = false;
  let remainingHints = 3;
  let gamePaused = false;
  let isPreviewMode = false;
  let gameFinished = false;
  let totalStartTime = 0;
  let lastDurationStr = '0 分 0 秒';
  let comboCount = 0;
  let soundMuted = false;

  // Timer settings
  let timeMode = PARAMS.get('mode') === 'stage' ? 'stage' : 'total';
  let totalMinutes = (() => {
    const n = Number(PARAMS.get('total'));
    return Number.isInteger(n) && n >= 1 && n <= 120 ? n : 10;
  })();
  let stageMinutes = [6, 4, 4];
  let noTimer = PARAMS.get('notime') === '1';
  let secondsRemaining = 600;
  let timerInterval = null;
  let totalDeadline = 0;
  let totalTimerStarted = false;

  // Dialogue queue
  let dialogueLines = [];
  let dialogueIndex = 0;
  let dialogueCallback = null;

  // 60fps FX & Web Audio instances
  let fx = null;
  let sfx = null;

  function initFX() {
    if (!fx && typeof window.CampusEscapeFX === 'function' && $('fxCanvas')) {
      fx = new window.CampusEscapeFX($('fxCanvas'));
    }
    if (!sfx && typeof window.CampusEscapeAudio === 'function') {
      sfx = new window.CampusEscapeAudio();
      sfx.setMuted(soundMuted);
    }
  }

  function ensureFXRunning() {
    initFX();
    if (fx && currentScene >= 1 && currentScene <= 3 && !gameFinished) {
      fx.setStage(currentScene);
      fx.startLoop();
    } else if (fx) {
      fx.setStage(0);
      fx.stopLoop();
    }
  }

  const formatTime = sec => {
    if (noTimer) return '無限制';
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  function broadcastStoryBeat(text, duration = 3800) {
    const banner = $('storyBeatBanner');
    const textEl = $('storyBeatText');
    if (!banner || !textEl) return;
    textEl.textContent = text;
    banner.classList.remove('hidden');
    clearTimeout(banner._timer);
    banner._timer = setTimeout(() => banner.classList.add('hidden'), duration);
  }

  function showComboBanner(combo) {
    const banner = $('comboBanner');
    if (!banner) return;
    if (combo < 2) {
      banner.classList.add('hidden');
      return;
    }
    banner.textContent = `🔥 連對 COMBO ×${combo} · 門禁充能加速！`;
    banner.classList.remove('hidden');
    banner.style.animation = 'none';
    void banner.offsetWidth;
    banner.style.animation = '';
    clearTimeout(banner._t);
    banner._t = setTimeout(() => banner.classList.add('hidden'), 2600);
  }

  function updateAywaiMood(mood) {
    const avatar = $('avatar');
    const dialogueAvatar = $('dialogueAvatar');
    [avatar, dialogueAvatar].forEach(a => {
      if (!a) return;
      a.classList.remove('excited', 'scared', 'proud');
      void a.offsetWidth;
      if (mood === '驚嚇') a.classList.add('scared');
      else if (mood === '得意') a.classList.add('proud');
      else if (mood === '堅定' || mood === '疑惑') a.classList.add('excited');
    });
  }

  function reactShiba(kind, text) {
    const actor = $('stageShibaActor');
    if (actor) {
      actor.classList.remove('hop', 'startled');
      void actor.offsetWidth;
      if (kind === 'hop') actor.classList.add('hop');
      else if (kind === 'startled') actor.classList.add('startled');
    }
    if (text) {
      const bubble = $('shibaBubble');
      if (bubble) {
        bubble.textContent = text;
        bubble.classList.remove('hidden');
        clearTimeout(bubble._t);
        bubble._t = setTimeout(() => bubble.classList.add('hidden'), 4200);
      }
    }
  }

  function setAywaiSpeech(line) {
    const speech = $('aywaiSpeech');
    if (speech) {
      speech.textContent = line;
      speech.classList.remove('collapsed');
    }
  }

  function quip(line, mood = '得意') {
    setAywaiSpeech(line);
    updateAywaiMood(mood);
  }

  function talk(lines, afterCallback = null) {
    if (!lines || !lines.length) {
      if (afterCallback) afterCallback();
      return;
    }
    dialogueLines = lines;
    dialogueIndex = 0;
    dialogueCallback = afterCallback;
    $('dialogue').classList.remove('hidden');
    renderDialogueLine();
  }

  function renderDialogueLine() {
    if (!dialogueLines.length) return;
    const [mood, text] = dialogueLines[dialogueIndex];
    $('bubble').textContent = text;
    $('dialogueCounter').textContent = `${dialogueIndex + 1} / ${dialogueLines.length}`;
    $('dialogueNext').textContent = dialogueIndex === dialogueLines.length - 1 ? '完成 ✓' : '下一句 ▶';
    updateAywaiMood(mood);
    setAywaiSpeech(text);
  }

  function finishDialogue() {
    $('dialogue').classList.add('hidden');
    const cb = dialogueCallback;
    dialogueLines = [];
    dialogueCallback = null;
    if (cb) cb();
    else resumeTimerIfNeeded();
  }

  // Rolling Iron Shutter Door Transition
  function runShutterTransition(nextSceneNum, statusLabel, callback) {
    const doors = $('shutterDoors');
    const secEl = $('sdSectorNum');
    const stEl = $('sdStatusText');
    if (!doors) {
      if (callback) callback();
      return;
    }
    if (secEl) secEl.textContent = nextSceneNum >= 1 && nextSceneNum <= 3 ? `SECTOR 0${nextSceneNum}` : 'CLEAR';
    if (stEl) stEl.textContent = 'ACCESS LOCKED';
    doors.classList.remove('unlocked');
    doors.classList.add('active');
    sfx?.playShutterRoll();
    requestAnimationFrame(() => doors.classList.add('closed'));
    setTimeout(() => {
      if (typeof callback === 'function') callback();
      if (stEl) stEl.textContent = statusLabel || 'ACCESS GRANTED';
      doors.classList.add('unlocked');
      sfx?.playCardSwipe();
    }, 640);
    setTimeout(() => {
      doors.classList.remove('closed');
      sfx?.playShutterRoll();
    }, 1150);
    setTimeout(() => {
      doors.classList.remove('active', 'unlocked');
    }, 1820);
  }

  function updateCampusHub() {
    const hub = $('campusHubAnchor');
    const gems = $('hubGems');
    const cnt = $('hubCountText');
    if (!hub || !gems || !cnt) return;
    if (currentScene < 1 || currentScene > 3) {
      hub.classList.add('hidden');
      return;
    }
    hub.classList.remove('hidden');
    const curStage = stages[currentScene - 1];
    const doneSet = solvedClues[currentScene - 1];
    gems.replaceChildren();
    curStage.items.forEach((_, idx) => {
      const g = document.createElement('span');
      g.className = 'hubGem' + (doneSet.has(idx) ? ' lit' : '');
      gems.appendChild(g);
    });
    cnt.textContent = `${doneSet.size}/${curStage.items.length}`;

    // Sync solved tether lines on FX canvas
    if (fx) {
      const nodes = [];
      curStage.items.forEach((it, idx) => {
        if (doneSet.has(idx)) nodes.push([it[1] + it[3] * 0.5, it[2] + it[4] * 0.5]);
      });
      fx.setSolvedNodes(nodes);
    }

    // Update top HUD sector chips
    for (let i = 0; i < 3; i++) {
      const chip = $('sectorChip' + i);
      if (!chip) continue;
      chip.classList.toggle('active', currentScene === i + 1);
      chip.classList.toggle('cleared', earnedCertificates[i] || solvedClues[i].size === stages[i].items.length);
    }
  }

  function getTimerSecondsForStage(stg = currentScene) {
    if (noTimer) return 999999;
    if (timeMode === 'total') return totalMinutes * 60;
    const idx = (stg >= 1 && stg <= 3) ? stg - 1 : 0;
    return (stageMinutes[idx] || 5) * 60;
  }

  function startTimerLoop() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      if (gameFinished || isPreviewMode || currentScene < 1 || currentScene > 3 || gamePaused || noTimer) return;
      if (timeMode === 'total' && totalTimerStarted) {
        secondsRemaining = Math.max(0, Math.ceil((totalDeadline - Date.now()) / 1000));
        $('timer').textContent = `⏳ ${formatTime(secondsRemaining)}`;
        if (secondsRemaining <= 0) triggerTimeout();
        return;
      }
      if (secondsRemaining > 0) {
        secondsRemaining--;
        $('timer').textContent = `⏳ ${formatTime(secondsRemaining)}`;
        if (secondsRemaining === 0) triggerTimeout();
      }
    }, 1000);
  }

  function resumeTimerIfNeeded() {
    if (timeMode === 'total' && totalTimerStarted && Date.now() >= totalDeadline) {
      triggerTimeout();
      return;
    }
    gamePaused = false;
    updatePauseButton();
  }

  function updatePauseButton() {
    $('pauseBtn').textContent = gamePaused ? '▶ 繼續' : '⏸️ 暫停';
  }

  function addMinutes(mins) {
    const addedSecs = mins * 60;
    if (timeMode === 'total' && totalTimerStarted) {
      totalDeadline += addedSecs * 1000;
      secondsRemaining = Math.max(0, Math.ceil((totalDeadline - Date.now()) / 1000));
    } else {
      secondsRemaining += addedSecs;
    }
    $('timer').textContent = `⏳ ${formatTime(secondsRemaining)}`;
    broadcastStoryBeat(`⏱️ 經教師授權：已成功延長 ${mins} 分鐘！`);
    quip(`太棒了！獲得了額外的 ${mins} 分鐘，抓緊時間調查！`, '得意');
  }

  function triggerTimeout() {
    if (gameFinished) return;
    $('timeoutBadgesArea').textContent = `已獲得認證：${earnedCertificates.filter(Boolean).length} / 3 枚徽章`;
    $('timeoutOverlay').classList.remove('hidden');
    $('modal').classList.add('hidden');
    $('puzzleOverlay').classList.add('hidden');
    sfx?.playWrong();
    quip('糟糕！時間用完了！別慌，可以請老師授權延長時間喔！', '驚嚇');
  }

  function renderScene() {
    document.body.classList.toggle('home', currentScene === 0);
    document.body.classList.toggle('is-student-mode', isStudent);

    const sceneEl = $('scene');
    if (sceneEl) sceneEl.dataset.scene = String(currentScene);

    $('bg').src = SCENES[currentScene === 4 ? 3 : currentScene];
    $('ending').classList.toggle('hidden', currentScene !== 4);

    const totalDone = solvedClues.reduce((sum, set) => sum + set.size, 0);
    $('progressPill').textContent = `🔍 ${totalDone} / 16`;
    $('timer').textContent = `⏳ ${formatTime(secondsRemaining)}`;
    $('hintsLeft').textContent = remainingHints;

    const shiba = $('stageShibaActor');
    const aywai = $('aywaiWidget');
    if (currentScene >= 1 && currentScene <= 3) {
      const curStage = stages[currentScene - 1];
      $('stageInfo').classList.remove('hidden');
      $('stageLabel').textContent = `｜第 ${currentScene} 關：${curStage.short}`;
      $('levelName').textContent = curStage.title;
      $('levelStory').textContent = curStage.subtitle;
      $('progressText').textContent = `第 ${currentScene} 關｜已收集 ${solvedClues[currentScene - 1].size} / ${curStage.items.length} 枚晶片`;
      $('progressFill').style.width = `${(solvedClues[currentScene - 1].size / curStage.items.length) * 100}%`;
      $('mission').textContent = `第 ${currentScene} 關｜已完成 ${solvedClues[currentScene - 1].size} / ${curStage.items.length} 個線索`;
      shiba?.classList.remove('hidden');
      aywai?.classList.remove('hidden');

      const container = $('hotspots');
      container.replaceChildren();
      curStage.items.forEach((it, idx) => {
        const btn = document.createElement('button');
        const isDone = solvedClues[currentScene - 1].has(idx);
        btn.className = 'hot' + (isDone ? ' done' : '');
        btn.style.left = `${it[1]}%`;
        btn.style.top = `${it[2]}%`;
        btn.style.width = `${it[3]}%`;
        btn.style.height = `${it[4]}%`;
        btn.setAttribute('aria-label', `探索線索：${it[0]}`);
        btn.title = `探索線索：${it[0]}`;
        btn.onclick = () => openClueQuestion(idx);
        container.appendChild(btn);
      });
    } else {
      $('stageInfo').classList.add('hidden');
      $('stageLabel').textContent = '';
      $('hotspots').replaceChildren();
      $('mission').textContent = '探索三關，破解 16 道生物謎題';
      shiba?.classList.add('hidden');
      aywai?.classList.add('hidden');
      $('shibaBubble')?.classList.add('hidden');
      $('lens')?.classList.remove('visible', 'warm', 'found');
    }

    updateCampusHub();
    ensureFXRunning();
  }

  function collapseTeacherHome() {
    $('home')?.classList.add('is-collapsed');
    if ($('expandHomeBtn') && isTeacher) $('expandHomeBtn').classList.remove('hidden');
  }

  function expandTeacherHome() {
    $('home')?.classList.remove('is-collapsed');
    $('expandHomeBtn')?.classList.add('hidden');
  }

  function gotoScene(sceneNum, asPreview = false) {
    if (gameFinished && sceneNum >= 1 && sceneNum <= 3 && !asPreview) return;
    const preserveTotal = timeMode === 'total' && totalTimerStarted && !asPreview && sceneNum >= 1 && sceneNum <= 3;

    currentScene = sceneNum;
    isPreviewMode = asPreview;
    gamePaused = false;
    remainingHints = 3;

    if (!preserveTotal) {
      secondsRemaining = getTimerSecondsForStage(sceneNum);
    } else {
      secondsRemaining = Math.max(0, Math.ceil((totalDeadline - Date.now()) / 1000));
    }

    if (!asPreview && sceneNum >= 1 && sceneNum <= 3 && timeMode === 'total' && !totalTimerStarted) {
      totalDeadline = Date.now() + totalMinutes * 60000;
      totalTimerStarted = true;
      totalStartTime = Date.now();
    }

    ['modal', 'puzzleOverlay', 'awardCurtain', 'dialogue', 'timeoutOverlay', 'teacher'].forEach(id => $(id)?.classList.add('hidden'));

    if (sceneNum >= 1) collapseTeacherHome();
    else if (sceneNum === 0 && isTeacher) expandTeacherHome();

    renderScene();

    if (sceneNum >= 1 && sceneNum <= 3 && !asPreview) {
      talk(INTROS[sceneNum], () => {
        resumeTimerIfNeeded();
        renderScene();
      });
    } else if (sceneNum === 4) {
      showEndingReport();
    }
  }

  function openClueQuestion(idx) {
    if (gameFinished || currentScene < 1 || currentScene > 3) return;
    if (solvedClues[currentScene - 1].has(idx)) {
      quip('這枚門禁晶片已經收妥啦！別想刷兩次分數。', '得意');
      return;
    }
    sfx?.playOpen();
    activeClueIndex = idx;
    questionAnswered = false;
    currentQuestionMistakes = 0;

    const it = stages[currentScene - 1].items[idx];
    const diff = it[9] || '中';
    $('modalMeta').textContent = `第 ${currentScene} 關｜線索 ${idx + 1}：${it[0]}`;
    const diffEl = $('modalDiff');
    if (diffEl) {
      diffEl.textContent = diff;
      diffEl.className = 'diffBadge ' + (diff === '難' ? 'diff-hard' : (diff === '易' ? 'diff-easy' : ''));
    }
    $('modalTitle').textContent = it[5];
    $('modalText').textContent = '觀察生物現象，選出最合理的科學答案：';
    $('feedback').classList.add('hidden');
    $('feedback').classList.remove('is-wrong');
    $('next').classList.add('hidden');
    $('back').textContent = '返回探索';
    $('back').classList.remove('hidden');

    const ansContainer = $('answers');
    ansContainer.replaceChildren();
    it[6].forEach((opt, optIdx) => {
      const b = document.createElement('button');
      b.textContent = `${['A', 'B', 'C', 'D'][optIdx]}. ${opt}`;
      b.onclick = () => handleAnswer(optIdx);
      ansContainer.appendChild(b);
    });

    $('modal').classList.remove('hidden');
  }

  function handleAnswer(choiceIdx) {
    if (gameFinished || questionAnswered) return;
    const it = stages[currentScene - 1].items[activeClueIndex];
    const correctIdx = it[7];
    const buttons = [...$('answers').children];

    if (choiceIdx === correctIdx) {
      questionAnswered = true;
      if (currentQuestionMistakes === 0) comboCount++;
      else comboCount = 1;
      fx?.setCombo(comboCount);
      fx?.healWardCracks();
      sfx?.playCorrect(comboCount);
      showComboBanner(comboCount);
      reactShiba('hop', comboCount >= 2 ? `好耶汪！連對 ×${comboCount}，門禁能量爆表！` : '答對了汪！快收下能量門禁晶片！');

      const fb = $('feedback');
      fb.classList.remove('hidden', 'is-wrong');
      fb.textContent = `✅ 答對！${it[8]}\n🤖 阿歪：「這在我的計畫之內……應該吧！」`;
      $('next').textContent = '收下門禁晶片 💳';
      $('next').classList.remove('hidden');
      buttons.forEach((b, i) => {
        b.disabled = true;
        if (i === correctIdx) b.classList.add('opt-correct');
      });
      updateAywaiMood('得意');
    } else {
      currentQuestionMistakes++;
      comboCount = 0;
      fx?.setCombo(0);
      fx?.triggerWardImpact();
      sfx?.playWrong();
      showComboBanner(0);

      const sceneEl = $('scene');
      if (sceneEl) {
        sceneEl.classList.remove('ward-shake');
        void sceneEl.offsetWidth;
        sceneEl.classList.add('ward-shake');
      }
      if (buttons[choiceIdx]) buttons[choiceIdx].classList.add('opt-wrong');
      reactShiba('startled', '哎呀汪！防護罩出現裂紋了，別慌再試一次！');

      const fb = $('feedback');
      fb.classList.remove('hidden');
      fb.classList.add('is-wrong');
      fb.textContent = currentQuestionMistakes === 1
        ? '❌ 再試一次！防護罩裂開了，先找出題目要求的生物概念再作答。'
        : `🔍 阿歪的小提醒：這題在考「${it[5].slice(0, 26)}」。想想哪個選項最符合實驗觀察證據！`;
      updateAywaiMood('驚嚇');
    }
  }

  function collectActiveClue() {
    if (gameFinished || !questionAnswered) return;
    const it = stages[currentScene - 1].items[activeClueIndex];
    const cx = it[1] + it[3] * 0.5;
    const cy = it[2] + it[4] * 0.5;
    solvedClues[currentScene - 1].add(activeClueIndex);
    $('modal').classList.add('hidden');
    renderScene();
    showStarToast();

    if (fx) {
      fx.triggerChipFlight(cx, cy, comboCount, () => {
        sfx?.playChipSnap();
        const hub = $('campusHubAnchor');
        if (hub) {
          hub.classList.remove('pulse');
          void hub.offsetWidth;
          hub.classList.add('pulse');
        }
      });
    }

    const stageItems = stages[currentScene - 1].items;
    if (solvedClues[currentScene - 1].size === stageItems.length) {
      if (currentScene === 2) {
        talk([
          ['驚嚇', '等等！實驗室的大門被生化安全鎖封印了！'],
          ['嘴硬', '必須將四種溶液濃度與紅血球型態正確配對才能解鎖！']
        ], () => openStage2Puzzle());
      } else if (currentScene === 3) {
        talk([
          ['驚嚇', '最後的核心主機……需要重組科學探究的五大歷程！'],
          ['堅定', '把被病毒打亂的探究步驟排回正確順序，就能覺醒全部記憶！']
        ], () => openStage3Puzzle());
      } else {
        const cur = currentScene;
        talk(ENDINGS[cur], () => showStageCertificate(cur));
      }
    } else {
      const encouragements = [
        '居然答對了？！咳，我早就知道你可以的。',
        '能量門禁晶片飛進鎖芯了！你們比我想的還可靠！',
        '柴助都在搖尾巴幫你加油了喔！'
      ];
      quip(encouragements[solvedClues[currentScene - 1].size % encouragements.length], '得意');
    }
  }

  function showStarToast() {
    const el = document.createElement('div');
    el.className = 'starToast';
    el.textContent = '💳 獲得能量門禁晶片！';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 880);
  }

  // Stage 2 & Stage 3 Puzzles — 3D Storybook Atlases & Bespoke Glass Beaker SVGs
  const BEAKER_SVG_MAP = {
    hypertonic: `<svg viewBox="0 0 64 62" width="56" height="54" aria-hidden="true">
      <defs><linearGradient id="bkAmber" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fbbf24" stop-opacity="0.72"/><stop offset="100%" stop-color="#b45309" stop-opacity="0.92"/></linearGradient></defs>
      <path d="M14 8 H50 L48 52 C48 56 44 58 32 58 C20 58 16 56 16 52 Z" fill="#f8fafc" stroke="#334155" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M16.5 22 Q32 25 47.5 22 L46.5 51 C46.5 54 43 56 32 56 C21 56 17.5 54 17.5 51 Z" fill="url(#bkAmber)"/>
      <ellipse cx="32" cy="22" rx="15.5" ry="3.2" fill="#fde68a" opacity="0.9"/>
      <circle cx="24" cy="34" r="2.2" fill="#fffbeb"/><circle cx="38" cy="31" r="2" fill="#fffbeb"/><circle cx="31" cy="40" r="2.5" fill="#fffbeb"/><circle cx="22" cy="47" r="1.8" fill="#fffbeb"/><circle cx="40" cy="45" r="2.3" fill="#fffbeb"/><circle cx="34" cy="50" r="1.7" fill="#fffbeb"/>
      <path d="M12 8 H52" stroke="#475569" stroke-width="3" stroke-linecap="round"/>
      <path d="M20 14 V50" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity="0.75"/>
      <path d="M40 30 H45 M40 38 H45 M40 46 H45" stroke="#475569" stroke-width="1.3" opacity="0.65"/>
    </svg>`,
    isotonic: `<svg viewBox="0 0 64 62" width="56" height="54" aria-hidden="true">
      <defs><linearGradient id="bkTeal" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2dd4bf" stop-opacity="0.58"/><stop offset="100%" stop-color="#0f766e" stop-opacity="0.86"/></linearGradient></defs>
      <path d="M14 8 H50 L48 52 C48 56 44 58 32 58 C20 58 16 56 16 52 Z" fill="#f8fafc" stroke="#334155" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M16.5 22 Q32 25 47.5 22 L46.5 51 C46.5 54 43 56 32 56 C21 56 17.5 54 17.5 51 Z" fill="url(#bkTeal)"/>
      <ellipse cx="32" cy="22" rx="15.5" ry="3.2" fill="#99f6e4" opacity="0.9"/>
      <circle cx="27" cy="37" r="1.7" fill="#ccfbf1"/><circle cx="37" cy="44" r="1.7" fill="#ccfbf1"/><circle cx="32" cy="31" r="1.5" fill="#ccfbf1"/>
      <path d="M12 8 H52" stroke="#475569" stroke-width="3" stroke-linecap="round"/>
      <path d="M20 14 V50" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity="0.75"/>
      <text x="32" y="49" text-anchor="middle" font-size="9" font-weight="900" fill="#f0fdfa">0.9%</text>
    </svg>`,
    hypotonic: `<svg viewBox="0 0 64 62" width="56" height="54" aria-hidden="true">
      <defs><linearGradient id="bkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7dd3fc" stop-opacity="0.48"/><stop offset="100%" stop-color="#0284c7" stop-opacity="0.76"/></linearGradient></defs>
      <path d="M14 8 H50 L48 52 C48 56 44 58 32 58 C20 58 16 56 16 52 Z" fill="#f8fafc" stroke="#334155" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M16.5 22 Q32 25 47.5 22 L46.5 51 C46.5 54 43 56 32 56 C21 56 17.5 54 17.5 51 Z" fill="url(#bkSky)"/>
      <ellipse cx="32" cy="22" rx="15.5" ry="3.2" fill="#e0f2fe" opacity="0.92"/>
      <circle cx="29" cy="40" r="1.5" fill="#ffffff" opacity="0.85"/>
      <path d="M12 8 H52" stroke="#475569" stroke-width="3" stroke-linecap="round"/>
      <path d="M20 14 V50" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity="0.8"/>
      <path d="M40 30 H45 M40 38 H45 M40 46 H45" stroke="#475569" stroke-width="1.3" opacity="0.6"/>
    </svg>`,
    pure: `<svg viewBox="0 0 64 62" width="56" height="54" aria-hidden="true">
      <defs><linearGradient id="bkPure" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.52"/><stop offset="100%" stop-color="#38bdf8" stop-opacity="0.45"/></linearGradient></defs>
      <path d="M14 8 H50 L48 52 C48 56 44 58 32 58 C20 58 16 56 16 52 Z" fill="#ffffff" stroke="#334155" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M16.5 22 Q32 25 47.5 22 L46.5 51 C46.5 54 43 56 32 56 C21 56 17.5 54 17.5 51 Z" fill="url(#bkPure)"/>
      <ellipse cx="32" cy="22" rx="15.5" ry="3.2" fill="#f0f9ff" stroke="#bae6fd" stroke-width="1"/>
      <path d="M26 35 L29 38 L26 41 L23 38 Z" fill="#ffffff" opacity="0.85"/>
      <path d="M38 43 L40 45 L38 47 L36 45 Z" fill="#ffffff" opacity="0.75"/>
      <path d="M12 8 H52" stroke="#475569" stroke-width="3" stroke-linecap="round"/>
      <path d="M20 14 V50" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.9"/>
      <text x="32" y="51" text-anchor="middle" font-size="8.5" font-weight="900" fill="#0369a1">H₂O</text>
    </svg>`
  };

  const PUZZLE_STAGE2_BEAKERS = [
    { slotId: 0, badge: '燒杯 A', svgKey: 'hypertonic', name: '濃食鹽水', sub: '高張（濃度高於細胞質）', targetRbcId: 'shrink' },
    { slotId: 1, badge: '燒杯 B', svgKey: 'isotonic', name: '0.9% 生理食鹽水', sub: '等張（濃度與細胞相當）', targetRbcId: 'normal' },
    { slotId: 2, badge: '燒杯 C', svgKey: 'hypotonic', name: '微淡鹽水', sub: '低張（濃度略低於細胞）', targetRbcId: 'swell' },
    { slotId: 3, badge: '燒杯 D', svgKey: 'pure', name: '純水／蒸餾水', sub: '極低張（外液滲透壓極低）', targetRbcId: 'burst' }
  ];

  const PUZZLE_STAGE2_RBC_CARDS = [
    { id: 'shrink', pos: '0%', title: '細胞萎縮（皺縮）', pill: '水分淨流出', desc: '細胞失水起皺縮小' },
    { id: 'normal', pos: '33.333%', title: '維持原狀', pill: '進出動態平衡', desc: '維持雙凹圓盤狀' },
    { id: 'swell', pos: '66.666%', title: '吸水膨脹', pill: '水分淨滲入', desc: '體積圓鼓脹大' },
    { id: 'burst', pos: '100%', title: '過度膨脹破裂', pill: '無細胞壁脹破', desc: '細胞膜撐破溶血' }
  ];

  let puzzleStage2State = [];
  let puzzleSelectedIdx = -1;
  let puzzleSwappedPair = [];

  function openStage2Puzzle() {
    puzzleStage2State = shuffleArray([...PUZZLE_STAGE2_RBC_CARDS]);
    while (isStage2PuzzleCorrect()) puzzleStage2State = shuffleArray([...PUZZLE_STAGE2_RBC_CARDS]);
    puzzleSelectedIdx = -1;
    puzzleSwappedPair = [];
    $('puzzleContainer').className = '';
    $('puzzleKicker').textContent = '🧫 第 2 關實驗室封印機關';
    $('puzzleTitle').textContent = '滲透作用與紅血球型態匹配';
    $('puzzlePrompt').textContent = '觀察上方四杯不同濃度的溶液，點選兩張 3D 紅血球顯微卡互換位置配對：';
    $('puzzleResetBtn').textContent = '↻ 重新洗牌';
    $('puzzleSubmitBtn').textContent = '✦ 驗證並解鎖';
    renderStage2Puzzle();
    $('puzzleOverlay').classList.remove('hidden');
  }

  function isStage2PuzzleCorrect() {
    return puzzleStage2State.length === 4 &&
      puzzleStage2State[0].id === 'shrink' &&
      puzzleStage2State[1].id === 'normal' &&
      puzzleStage2State[2].id === 'swell' &&
      puzzleStage2State[3].id === 'burst';
  }

  function renderStage2Puzzle() {
    const container = $('puzzleContainer');
    container.replaceChildren();

    const rail = document.createElement('div');
    rail.className = 'mechScaleRail';
    rail.innerHTML = '<span>高張濃溶液</span><span class="mechScaleLine"><i></i></span><span>極低張純水</span>';
    container.appendChild(rail);

    const grid = document.createElement('div');
    grid.className = 'osmosis-container';
    PUZZLE_STAGE2_BEAKERS.forEach((beaker, idx) => {
      const col = document.createElement('div');
      col.className = 'osmosis-column';
      const beakerBox = document.createElement('div');
      beakerBox.className = 'beaker-target';
      beakerBox.innerHTML = `<div class="beaker-badge">${beaker.badge}</div><div class="beakerSvgWrap">${BEAKER_SVG_MAP[beaker.svgKey] || ''}</div><div class="beaker-name">${beaker.name}</div><div class="beaker-sub">${beaker.sub}</div>`;
      col.appendChild(beakerBox);

      const divider = document.createElement('div');
      divider.className = 'osmosis-divider';
      divider.textContent = '▼ 對應紅血球型態 ▼';
      col.appendChild(divider);

      const rbc = puzzleStage2State[idx];
      const rbcCard = document.createElement('button');
      rbcCard.type = 'button';
      const isSelected = puzzleSelectedIdx === idx;
      const isSwapped = puzzleSwappedPair.includes(idx);
      rbcCard.className = 'rbc-card' + (isSelected ? ' selected' : '') + (isSwapped ? ' just-swapped' : '');
      rbcCard.setAttribute('aria-pressed', String(isSelected));
      rbcCard.innerHTML = `
        ${isSelected ? '<span class="swapHintChip">⇄ 再點一張對調</span>' : ''}
        <span class="atlasThumb osmosisThumb" style="background-position:${rbc.pos} 50%" aria-hidden="true"></span>
        <span class="rbc-title">${rbc.title}</span>
        <span class="rbc-pill">${rbc.pill}</span>
        <span class="rbc-desc">${rbc.desc}</span>
      `;
      rbcCard.onclick = () => handlePuzzleClick(idx, 2);
      col.appendChild(rbcCard);
      grid.appendChild(col);
    });
    container.appendChild(grid);
    $('puzzleStatus').textContent = puzzleSelectedIdx >= 0
      ? `已選取「${puzzleStage2State[puzzleSelectedIdx].title}」，請點選另一張卡片對調`
      : '點選任意兩張紅血球卡片即可對調位置，完成後按「✦ 驗證並解鎖」。';
  }

  // Stage 3: 無劇透編號（移除 ①②③④⑤，改由卡片位置動態顯示 STEP 1..5）
  const PUZZLE_STAGE3_DATA = [
    { id: 's1', pos: '0%', code: 'OBS', name: '觀察現象', sub: '工具察覺異象' },
    { id: 's2', pos: '25%', code: 'ASK', name: '提出問題', sub: '確立探究疑問' },
    { id: 's3', pos: '50%', code: 'HYP', name: '形成假說', sub: '提出暫時解釋' },
    { id: 's4', pos: '75%', code: 'EXP', name: '設計執行實驗', sub: '控制變因檢驗' },
    { id: 's5', pos: '100%', code: 'CON', name: '分析結論', sub: '依數據下結論' }
  ];
  let puzzleStage3State = [];

  function openStage3Puzzle() {
    puzzleStage3State = shuffleArray([...PUZZLE_STAGE3_DATA]);
    while (isStage3PuzzleCorrect()) puzzleStage3State = shuffleArray([...PUZZLE_STAGE3_DATA]);
    puzzleSelectedIdx = -1;
    puzzleSwappedPair = [];
    $('puzzleContainer').className = '';
    $('puzzleKicker').textContent = '🤖 第 3 關阿歪核心記憶重組';
    $('puzzleTitle').textContent = '科學探究標準五大歷程排序';
    $('puzzlePrompt').textContent = '病毒打亂了核心紀錄！請依科學探究順序由左至右排列，點選兩張研究卡即可交換位置：';
    $('puzzleResetBtn').textContent = '↻ 重新洗牌';
    $('puzzleSubmitBtn').textContent = '✦ 驗證並解鎖';
    renderStage3Puzzle();
    $('puzzleOverlay').classList.remove('hidden');
  }

  function isStage3PuzzleCorrect() {
    return puzzleStage3State.map(x => x.id).join(',') === 's1,s2,s3,s4,s5';
  }

  function renderStage3Puzzle() {
    const container = $('puzzleContainer');
    container.replaceChildren();

    const rail = document.createElement('div');
    rail.className = 'mechScaleRail';
    rail.innerHTML = '<span>起點：察覺異象</span><span class="mechScaleLine"><i></i></span><span>終點：歸納驗證</span>';
    container.appendChild(rail);

    const grid = document.createElement('div');
    grid.className = 'inquiryGrid';
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:8px 0 10px;';

    puzzleStage3State.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = puzzleSelectedIdx === idx;
      const isSwapped = puzzleSwappedPair.includes(idx);
      btn.className = 'mechanic-item' + (isSelected ? ' selected' : '') + (isSwapped ? ' just-swapped' : '');
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.innerHTML = `
        ${isSelected ? '<span class="swapHintChip">⇄ 再點一張對調</span>' : ''}
        <span class="cardCornerCode tl">◈</span>
        <span class="inquiryInnerFrame">
          <span class="slotBadge">${idx + 1}</span>
          <span class="atlasThumb inquiryThumb" style="background-position:${item.pos} 50%" aria-hidden="true"></span>
          <span class="item-name">
            <span class="item-main">${item.name}</span>
            <span class="item-sub">${item.sub}</span>
          </span>
        </span>
        <span class="cardCornerCode br">◈</span>
      `;
      btn.onclick = () => handlePuzzleClick(idx, 3);
      grid.appendChild(btn);
    });
    container.appendChild(grid);
    $('puzzleStatus').textContent = puzzleSelectedIdx >= 0
      ? `已選取「${puzzleStage3State[puzzleSelectedIdx].name}」，請點選另一張卡片對調`
      : '點選任意兩張研究卡互換位置，依序排好後按「✦ 驗證並解鎖」。';
  }

  function handlePuzzleClick(idx, stageNum) {
    sfx?.playOpen();
    if (puzzleSelectedIdx === -1) {
      puzzleSelectedIdx = idx;
      puzzleSwappedPair = [];
    } else if (puzzleSelectedIdx === idx) {
      puzzleSelectedIdx = -1;
      puzzleSwappedPair = [];
    } else {
      const arr = stageNum === 2 ? puzzleStage2State : puzzleStage3State;
      [arr[puzzleSelectedIdx], arr[idx]] = [arr[idx], arr[puzzleSelectedIdx]];
      puzzleSwappedPair = [puzzleSelectedIdx, idx];
      puzzleSelectedIdx = -1;
    }
    if (stageNum === 2) renderStage2Puzzle();
    else renderStage3Puzzle();
  }

  // Interactive Campus ID Card Swipe Ritual inside #awardCurtain
  function setupSwipeRitual(stageNum) {
    const card = $('accessCardBtn');
    const track = $('swipeTrack');
    const zone = $('swipeReaderZone');
    const icon = $('readerIcon');
    const txt = $('readerText');
    const prompt = $('swipePrompt');
    const contBtn = $('awardContinue');
    if (!card || !track || !zone || !contBtn) return;

    let unlocked = false;
    let dragging = false;
    let startX = 0;
    let baseLeft = 6;

    contBtn.disabled = true;
    card.classList.remove('done', 'dragging');
    card.style.left = '6px';
    zone.classList.remove('unlocked');
    if (icon) icon.textContent = '🔒';
    if (txt) txt.textContent = 'RFID 讀卡區';
    if (prompt) prompt.textContent = '💳 請向右拖曳（或直接點擊）校園門禁卡，感應解鎖鐵捲門！';

    const getMaxLeft = () => {
      const zoneLeft = zone.offsetLeft > 0 ? zone.offsetLeft : (track.clientWidth - zone.offsetWidth - 8);
      return Math.max(6, zoneLeft - card.offsetWidth - 10);
    };

    const completeSwipe = () => {
      if (unlocked) return;
      unlocked = true;
      const maxLeft = getMaxLeft();
      card.style.left = `${maxLeft}px`;
      card.classList.remove('dragging');
      card.classList.add('done');
      zone.classList.add('unlocked');
      if (icon) icon.textContent = '✅';
      if (txt) txt.textContent = 'ACCESS GRANTED';
      if (prompt) prompt.textContent = `🎉 門禁感應成功！SECTOR 0${stageNum} 鐵捲門已解鎖，點擊下方進入下一區！`;
      contBtn.disabled = false;
      sfx?.playCardSwipe();
      reactShiba('hop', '刷卡成功汪！鐵捲門要升起來囉！');
    };

    card.onpointerdown = e => {
      if (unlocked) return;
      dragging = true;
      startX = e.clientX;
      baseLeft = parseFloat(card.style.left) || 6;
      card.classList.add('dragging');
      try { card.setPointerCapture(e.pointerId); } catch (_) {}
    };
    card.onpointermove = e => {
      if (!dragging || unlocked) return;
      const dx = e.clientX - startX;
      const maxLeft = getMaxLeft();
      const nextLeft = Math.max(6, Math.min(maxLeft, baseLeft + dx));
      card.style.left = `${nextLeft}px`;
      if (nextLeft >= maxLeft * 0.72) {
        dragging = false;
        completeSwipe();
      }
    };
    const endDrag = e => {
      if (!dragging) return;
      dragging = false;
      card.classList.remove('dragging');
      try { card.releasePointerCapture(e.pointerId); } catch (_) {}
      const curLeft = parseFloat(card.style.left) || 6;
      const maxLeft = getMaxLeft();
      if (curLeft < maxLeft * 0.72) {
        // Click or short tap also unlocks smoothly (zero frustration)
        completeSwipe();
      }
    };
    card.onpointerup = endDrag;
    card.onpointercancel = endDrag;
  }

  function showStageCertificate(stageNum) {
    earnedCertificates[stageNum - 1] = true;
    const cert = CERTIFICATES[stageNum - 1];
    $('awardMedal').textContent = cert.icon;
    $('awardTitle').textContent = cert.name;
    $('awardDescription').textContent = `恭喜完成第 ${stageNum} 關！成功取得第 ${stageNum} 枚校園生物調查認證徽章。`;
    $('awardAw').textContent = `阿歪 AI：「${cert.quote}」`;
    $('awardContinue').textContent = stageNum === 3
      ? '🚪 升起鐵捲門・揭曉校園結局 ▶'
      : `🚪 升起鐵捲門・進入第 ${stageNum + 1} 關 ▶`;
    setupSwipeRitual(stageNum);
    $('awardCurtain').classList.remove('hidden');
    updateCampusHub();
  }

  function showEndingReport() {
    gameFinished = true;
    if (timerInterval) clearInterval(timerInterval);
    fx?.stopLoop();
    const totalTimeSec = totalStartTime > 0 ? Math.round((Date.now() - totalStartTime) / 1000) : Math.max(0, totalMinutes * 60 - secondsRemaining);
    const mm = Math.floor(Math.max(0, totalTimeSec) / 60);
    const ss = Math.max(0, totalTimeSec) % 60;
    lastDurationStr = `${mm} 分 ${ss} 秒`;

    $('endingStats').textContent = `
🏫 現代校園：生物密室逃脫 - 結算報告
━━━━━━━━━━━━━━━━━━━━
🎯 調查認證：
  ${earnedCertificates[0] ? '🏅 第 1 關：校園異象調查員 (已取得)' : '🔒 第 1 關：未解鎖'}
  ${earnedCertificates[1] ? '🧪 第 2 關：菁英生物研究員 (已取得)' : '🔒 第 2 關：未解鎖'}
  ${earnedCertificates[2] ? '🏆 第 3 關：傳奇生物解謎大師 (已取得)' : '🔒 第 3 關：未解鎖'}
📊 謎題破解：16 / 16 道謎題全數破解
⏱️ 調查總時長：${lastDurationStr}
🤖 阿歪 AI：「你才是這所學校最強的生物調查員！」
    `.trim();

    $('ending').classList.remove('hidden');
    quip('太精彩了！校園危機徹底解除，我把這段記憶永久保存在中央核心！', '得意');
  }

  // Hot/Cold Radar Pointer Tracking on #scene
  function initSceneRadar() {
    const sceneEl = $('scene');
    const lens = $('lens');
    const pill = $('lensRadarPill');
    if (!sceneEl || !lens || !pill) return;

    const handleMove = (clientX, clientY) => {
      if (currentScene < 1 || currentScene > 3) return;
      const rect = sceneEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const px = nx * 100;
      const py = ny * 100;

      lens.style.left = `${px}%`;
      lens.style.top = `${py}%`;
      lens.classList.add('visible');

      const curStage = stages[currentScene - 1];
      const doneSet = solvedClues[currentScene - 1];
      let bestDist = Infinity;
      let bestIdx = -1;
      let bestCenter = null;

      curStage.items.forEach((it, idx) => {
        if (doneSet.has(idx)) return;
        const cx = it[1] + it[3] * 0.5;
        const cy = it[2] + it[4] * 0.5;
        const d = Math.hypot(px - cx, py - cy);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
          bestCenter = [cx, cy];
        }
      });

      const prox = bestDist < Infinity ? Math.max(0, Math.min(1, 1 - bestDist / 42)) : 0;
      const hotButtons = $('hotspots').children;
      for (let i = 0; i < hotButtons.length; i++) {
        hotButtons[i].classList.toggle('nearby', i === bestIdx && prox > 0.62);
      }

      lens.classList.toggle('found', prox > 0.68);
      lens.classList.toggle('warm', prox > 0.36 && prox <= 0.68);
      if (prox > 0.68) {
        pill.textContent = '⚡ 鎖定異象！';
        sfx?.playNear(prox);
      } else if (prox > 0.36) {
        pill.textContent = '📡 訊號接近';
        if (prox > 0.52) sfx?.playNear(prox);
      } else {
        pill.textContent = '🔎 搜尋中';
      }

      fx?.setPointer(nx, ny, true);
      fx?.setProximity(prox);
      fx?.setNearby(prox > 0.65 ? bestCenter : null);
    };

    sceneEl.addEventListener('pointermove', e => handleMove(e.clientX, e.clientY));
    sceneEl.addEventListener('pointerdown', e => handleMove(e.clientX, e.clientY));
    sceneEl.addEventListener('pointerleave', () => {
      lens.classList.remove('visible', 'warm', 'found');
      fx?.setPointer(0.5, 0.5, false);
      fx?.setProximity(0);
      fx?.setNearby(null);
    });
  }

  // Manifest & unit switching (100% preserved)
  async function loadManifestAndPopulateSelect() {
    const select = $('unitSelect');
    if (!select) return;
    try {
      const candidates = ['../questions/manifest.json?t=' + Date.now(), 'questions/manifest.json?t=' + Date.now()];
      let res = null;
      for (const url of candidates) {
        try {
          const r = await fetch(url);
          if (r.ok) { res = r; break; }
        } catch (_) {}
      }
      if (!res) throw new Error('無法連線題庫清單');
      const manifest = await res.json();
      select.innerHTML = '<option value="demo">✨ 現代校園示範題庫 (16 題原生試題)</option>';
      if (Array.isArray(manifest.publishers)) {
        manifest.publishers.forEach(pub => {
          if (pub.status === 'placeholder' || !Array.isArray(pub.semesters)) return;
          pub.semesters.forEach(sem => {
            if (!Array.isArray(sem.units) || sem.units.length === 0) return;
            const grp = document.createElement('optgroup');
            grp.label = `📘 ${pub.name} - ${sem.name}`;
            sem.units.forEach(un => {
              const opt = document.createElement('option');
              opt.value = un.file;
              opt.textContent = `${un.title} (${un.count} 題)`;
              grp.appendChild(opt);
            });
            select.appendChild(grp);
          });
        });
      }
      const targetUnit = PARAMS.get('unit');
      if (targetUnit) {
        select.value = targetUnit;
        await switchQuestionUnit(targetUnit);
      } else {
        $('loadInfo').textContent = '✅ 已連線全平台題庫；當前為「現代校園示範題庫 (16 題)」。';
      }
    } catch (err) {
      console.warn('連線 manifest.json 失敗，保持示範題庫:', err);
      $('loadInfo').textContent = '展示模式：使用內建 16 題現代校園生物試題。';
    }
  }

  async function switchQuestionUnit(unitPath) {
    const badge = $('unitLoadedBadge');
    const info = $('loadInfo');
    if (unitPath === 'demo' || !unitPath) {
      stages = JSON.parse(JSON.stringify(DEFAULT_STAGES));
      if (badge) badge.textContent = '✅ 當前題庫：現代校園示範題庫 (16 題)';
      if (info) info.textContent = '展示模式：使用內建 16 題現代校園生物試題。';
      return;
    }
    try {
      if (info) info.textContent = '正在載入題庫：' + unitPath + '……';
      const urls = ['../questions/' + unitPath, 'questions/' + unitPath];
      let res = null;
      for (const u of urls) {
        try {
          const r = await fetch(u);
          if (r.ok) { res = r; break; }
        } catch (_) {}
      }
      if (!res) throw new Error('找不到題庫檔案');
      const data = await res.json();
      const rawList = data.questions || (Array.isArray(data) ? data : []);
      if (!rawList.length) throw new Error('該單元無可用題目');
      stages = assignQuestionsToStages(rawList);
      const selectedText = $('unitSelect')?.options[$('unitSelect').selectedIndex]?.text || unitPath;
      if (badge) badge.textContent = '✅ 已連線題庫：' + selectedText;
      if (info) info.textContent = `成功套用「${selectedText}」，共 16 題密室線索已備齊！`;
      broadcastStoryBeat(`📚 題庫已切換為：${selectedText}`);
    } catch (err) {
      console.error('載入題庫失敗:', err);
      if (badge) badge.textContent = '⚠️ 載入失敗，維持內建示範題庫';
      stages = JSON.parse(JSON.stringify(DEFAULT_STAGES));
    }
  }

  function normalizeQuestion(q) {
    if (!q || !q.question || !Array.isArray(q.options) || q.options.length < 2) return null;
    let ans = q.answer;
    if (typeof ans === 'string') {
      const idx = ['A', 'B', 'C', 'D'].indexOf(ans.trim().toUpperCase());
      ans = idx >= 0 ? idx : q.options.findIndex(o => o && o.trim() === q.answer.trim());
    }
    if (ans === -1 || ans === undefined || ans === null) ans = 0;
    return {
      question: q.question,
      options: q.options,
      answer: ans,
      explanation: q.explanation || '依據生物學原理與課堂實驗觀察即可得知正確解答。',
      difficulty: q.difficulty || '中'
    };
  }

  function assignQuestionsToStages(pool) {
    const normList = (pool || []).map(normalizeQuestion).filter(Boolean);
    let safePool = normList.length ? normList : [];
    if (safePool.length < 16) {
      const origLen = safePool.length || 1;
      let i = 0;
      while (safePool.length < 16) {
        const base = safePool[i % origLen] || {
          question: '下列何者為生物維持生命現象的基本構造？',
          options: ['細胞', '病毒', '礦物質', '水蒸氣'],
          answer: 0,
          explanation: '細胞是生物體構造與功能的基本單位。',
          difficulty: '易'
        };
        safePool.push({ ...base });
        i++;
      }
    }
    const groups = { '易': [], '中': [], '難': [] };
    shuffleArray([...safePool]).forEach(q => (groups[q.difficulty || '中'] || groups['中']).push(q));
    const newStages = JSON.parse(JSON.stringify(DEFAULT_STAGES));
    newStages.forEach(stg => {
      const picked = [];
      const quota = stg.quota || { '易': 2, '中': 2, '難': 1 };
      for (const diff of ['易', '中', '難']) {
        for (let n = 0; n < quota[diff]; n++) {
          if (groups[diff].length) picked.push(groups[diff].pop());
        }
      }
      while (picked.length < stg.items.length) {
        const rem = ['易', '中', '難'].flatMap(k => groups[k]);
        if (rem.length) picked.push(groups[rem[0].difficulty].pop());
        else picked.push(safePool[Math.floor(Math.random() * safePool.length)]);
      }
      stg.items.forEach((it, i) => {
        const q = picked[i];
        if (q) {
          it[5] = q.question;
          it[6] = q.options;
          it[7] = q.answer;
          it[8] = q.explanation;
          it[9] = q.difficulty || '中';
        }
      });
    });
    return newStages;
  }

  function shuffleArray(arr) {
    const res = [...arr];
    for (let i = res.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [res[i], res[j]] = [res[j], res[i]];
    }
    return res;
  }

  // Draggable Aywai Widget
  function initAywaiDragging() {
    const widget = $('aywaiWidget');
    if (!widget) return;
    let isDragging = false, startX = 0, startY = 0, startLeft = 0, startTop = 0;

    widget.addEventListener('pointerdown', e => {
      if (e.target && (e.target.id === 'aywaiSpeech' || e.target.closest('#aywaiSpeech'))) return;
      if (e.button && e.button !== 0) return;
      isDragging = true;
      widget.classList.add('is-dragging');
      try { widget.setPointerCapture(e.pointerId); } catch (_) {}
      const rect = widget.getBoundingClientRect();
      startX = e.clientX; startY = e.clientY;
      startLeft = rect.left; startTop = rect.top;
      widget.style.position = 'fixed';
      widget.style.bottom = 'auto'; widget.style.right = 'auto';
      widget.style.left = `${startLeft}px`; widget.style.top = `${startTop}px`;
      e.preventDefault();
    });
    widget.addEventListener('pointermove', e => {
      if (!isDragging) return;
      const pad = 8;
      const nextLeft = Math.max(pad, Math.min(window.innerWidth - widget.offsetWidth - pad, startLeft + (e.clientX - startX)));
      const nextTop = Math.max(pad, Math.min(window.innerHeight - widget.offsetHeight - pad, startTop + (e.clientY - startY)));
      widget.style.left = `${nextLeft}px`;
      widget.style.top = `${nextTop}px`;
    });
    const stopDrag = e => {
      if (!isDragging) return;
      isDragging = false;
      widget.classList.remove('is-dragging');
      try { widget.releasePointerCapture(e.pointerId); } catch (_) {}
    };
    widget.addEventListener('pointerup', stopDrag);
    widget.addEventListener('pointercancel', stopDrag);

    const speech = $('aywaiSpeech');
    if (speech) {
      speech.onclick = e => {
        e.stopPropagation();
        speech.classList.toggle('collapsed');
      };
    }
  }

  function getFormattedTimeDescription() {
    if (noTimer) return '⏱️ 本次挑戰時間：無時間限制（自主探索）';
    if (timeMode === 'stage') {
      return `⏱️ 本次挑戰時間：各關獨立倒數（${stageMinutes[0]} / ${stageMinutes[1]} / ${stageMinutes[2]} 分）`;
    }
    return `⏱️ 本次挑戰時間：全場 ${totalMinutes} 分鐘`;
  }

  function updateIntroDurationText() {
    const el = $('introDuration');
    if (el) el.innerHTML = `<b>${getFormattedTimeDescription()}</b>`;
  }

  function showGameInstructionsModal() {
    $('modalMeta').textContent = '🏫 現代校園・生物密室逃脫';
    $('modalDiff').textContent = '說明';
    $('modalTitle').textContent = '校園調查任務指引';
    $('modalText').innerHTML = `
      <div style="background:#fff;border:1.5px solid #d97706;border-radius:12px;padding:12px 14px;margin-bottom:10px;line-height:1.55;color:#291507">
        <div style="font-weight:900;color:#92400e;margin-bottom:4px">📖 冒險故事背景</div>
        放學後的校園突然被神秘生物異象籠罩！跟隨守護 AI「阿歪」與柴犬實驗室小助手「柴助」，解開 16 道生物謎題，收集門禁晶片刷卡解鎖鐵捲門！
      </div>
      <div style="background:#fff;border:1.5px solid #0284c7;border-radius:12px;padding:12px 14px;line-height:1.55;color:#0f172a">
        • <b>${getFormattedTimeDescription()}</b><br>
        • 🔍 移動游標/手指啟動雷達準星，靠近異象時會加速變色並響起共鳴。<br>
        • 🐶 點擊駐場「柴助小助手」可噴出星星肉球與隨機生物口訣！<br>
        • 💳 集齊每關晶片後，親手刷門禁卡升起鐵捲門進入下一關。
      </div>
    `;
    const ansContainer = $('answers');
    ansContainer.replaceChildren();
    $('feedback').classList.add('hidden');
    $('next').classList.add('hidden');
    $('back').textContent = '返回';
    const startBtn = document.createElement('button');
    startBtn.className = 'primary parchmentPrimaryBtn';
    startBtn.textContent = '✦ 立即開始調查 ▶';
    startBtn.onclick = () => {
      $('modal').classList.add('hidden');
      gotoScene(1, false);
    };
    ansContainer.appendChild(startBtn);
    $('modal').classList.remove('hidden');
  }

  function showAwardsModal() {
    $('modalMeta').textContent = '🏆 調查成就認證';
    $('modalDiff').textContent = '認證';
    $('modalTitle').textContent = '生物認證徽章總覽';
    const total = solvedClues.reduce((sum, s) => sum + s.size, 0);
    $('modalText').innerHTML = `
      <div style="margin-bottom:10px;font-size:15px;font-weight:800;color:#0369a1">📊 目前進度：已破解 ${total} / 16 道生物謎題</div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${CERTIFICATES.map((c, i) => `
          <div style="background:#fff;border:1.5px solid ${earnedCertificates[i] ? '#16a34a' : '#cbd5e1'};border-radius:11px;padding:10px 14px;display:flex;align-items:center;gap:12px">
            <span style="font-size:28px">${earnedCertificates[i] ? c.icon : '🔒'}</span>
            <div>
              <div style="font-weight:900;color:${earnedCertificates[i] ? '#166534' : '#64748b'}">第 ${i + 1} 關：${c.name}</div>
              <div style="font-size:12.5px;color:#475569">${earnedCertificates[i] ? '✅ 已取得認證' : '尚未解鎖'}</div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    $('answers').replaceChildren();
    $('feedback').classList.add('hidden');
    $('next').classList.add('hidden');
    $('back').textContent = '知道了';
    $('modal').classList.remove('hidden');
  }

  function generateStudentUrl() {
    const base = window.location.origin + window.location.pathname;
    const p = new URLSearchParams();
    p.set('student', '1');
    const selectedUnit = $('unitSelect')?.value;
    if (selectedUnit && selectedUnit !== 'demo') p.set('unit', selectedUnit);
    const tm = $('timeModeSelect')?.value || 'total';
    p.set('mode', tm);
    if ($('noTimeCheck')?.checked) p.set('notime', '1');
    else if (tm === 'total') p.set('total', String(Number($('totalMinutesInput')?.value) || 10));
    else p.set('times', `${Number($('timeStage0')?.value) || 6},${Number($('timeStage1')?.value) || 4},${Number($('timeStage2')?.value) || 4}`);
    return `${base}?${p.toString()}`;
  }

  function renderStudentQRCode() {
    const url = generateStudentUrl();
    if ($('studentUrlInput')) $('studentUrlInput').value = url;
    if ($('testStudentLaunchLink')) $('testStudentLaunchLink').href = url;
    const qrDiv = $('studentQRCode');
    if (qrDiv) {
      qrDiv.replaceChildren();
      if (window.QRCode) {
        new window.QRCode(qrDiv, { text: url, width: 170, height: 170, colorDark: '#1e143b', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.M });
      }
    }
    $('studentQRArea').classList.remove('hidden');
  }

  function bindUIEvents() {
    $('coverStart').onclick = () => gotoScene(1, false);
    $('coverHow').onclick = showGameInstructionsModal;
    $('coverAwards').onclick = showAwardsModal;
    $('endingAwards').onclick = showAwardsModal;

    $('collapseHomeBtn') && ($('collapseHomeBtn').onclick = collapseTeacherHome);
    $('expandHomeBtn') && ($('expandHomeBtn').onclick = expandTeacherHome);
    $('startBtn') && ($('startBtn').onclick = () => gotoScene(1, false));
    $('storyBtn') && ($('storyBtn').onclick = showGameInstructionsModal);

    // Sound mute toggle
    $('soundBtn').onclick = () => {
      soundMuted = !soundMuted;
      sfx?.setMuted(soundMuted);
      $('soundBtn').textContent = soundMuted ? '🔇' : '🔊';
    };

    // Shiba Helper click interaction
    $('stageShibaActor').onclick = () => {
      sfx?.playShibaBark();
      const posX = currentScene === 1 ? 80 : 94;
      fx?.triggerShibaPaws(posX, 82);
      const msg = SHIBA_MNEMONICS[Math.floor(Math.random() * SHIBA_MNEMONICS.length)];
      reactShiba('hop', msg);
    };

    // Puzzle buttons
    $('puzzleSubmitBtn').onclick = () => {
      if (currentScene === 2) {
        if (isStage2PuzzleCorrect()) {
          $('puzzleOverlay').classList.add('hidden');
          broadcastStoryBeat('🔓 滲透配對成功！生化安全鎖解除！');
          sfx?.playCorrect(3);
          talk(ENDINGS[2], () => showStageCertificate(2));
        } else {
          $('puzzleStatus').textContent = '❌ 配對尚未吻合！提示：純水脹破、微淡鹽水膨脹、生理食鹽水不變、濃鹽水萎縮。';
          sfx?.playWrong();
          reactShiba('startled', '再檢查看看紅血球進出水分的方向汪！');
        }
      } else if (currentScene === 3) {
        if (isStage3PuzzleCorrect()) {
          $('puzzleOverlay').classList.add('hidden');
          broadcastStoryBeat('🎉 核心記憶重組完成！阿歪 AI 完整覺醒！');
          sfx?.playCorrect(4);
          talk(ENDINGS[3], () => showStageCertificate(3));
        } else {
          $('puzzleStatus').textContent = '❌ 順序不正確！標準歷程：觀察 → 提問 → 假說 → 實驗 → 結論。';
          sfx?.playWrong();
          reactShiba('startled', '先「觀察現象」，再「提出問題」喔汪！');
        }
      }
    };
    $('puzzleResetBtn').onclick = () => {
      if (currentScene === 2) openStage2Puzzle();
      else if (currentScene === 3) openStage3Puzzle();
    };

    // Award continue triggers rolling iron shutter transition!
    $('awardContinue').onclick = () => {
      $('awardCurtain').classList.add('hidden');
      const target = currentScene === 3 ? 4 : currentScene + 1;
      runShutterTransition(target, target === 4 ? 'CRISIS CLEARED' : `SECTOR 0${target} OPEN`, () => {
        gotoScene(target, false);
      });
    };

    // Teacher drawer
    $('teacherToggle').onclick = () => $('teacher').classList.toggle('hidden');
    $('coverTeacher') && ($('coverTeacher').onclick = () => $('teacher').classList.remove('hidden'));
    $('closeTeacher') && ($('closeTeacher').onclick = () => $('teacher').classList.add('hidden'));
    $('resumeTimerBtn') && ($('resumeTimerBtn').onclick = () => {
      gamePaused = false;
      updatePauseButton();
      $('teacher').classList.add('hidden');
    });
    document.querySelectorAll('[data-jump]').forEach(btn => {
      btn.onclick = () => {
        gotoScene(Number(btn.dataset.jump), true);
        $('teacher').classList.add('hidden');
      };
    });
    $('testPuzzle2Btn').onclick = () => { currentScene = 2; renderScene(); openStage2Puzzle(); $('teacher').classList.add('hidden'); };
    $('testPuzzle3Btn').onclick = () => { currentScene = 3; renderScene(); openStage3Puzzle(); $('teacher').classList.add('hidden'); };
    $('testRitualBtn') && ($('testRitualBtn').onclick = () => {
      if (currentScene < 1 || currentScene > 3) gotoScene(1, true);
      showStageCertificate(currentScene >= 1 && currentScene <= 3 ? currentScene : 1);
      $('teacher').classList.add('hidden');
    });
    $('resetProgressBtn').onclick = () => {
      solvedClues = [new Set(), new Set(), new Set()];
      earnedCertificates = [false, false, false];
      gameFinished = false;
      totalTimerStarted = false;
      comboCount = 0;
      gotoScene(0, true);
      $('teacher').classList.add('hidden');
    };

    $('unitSelect').onchange = e => switchQuestionUnit(e.target.value);
    $('timeModeSelect').onchange = e => {
      const isStage = e.target.value === 'stage';
      $('stageTimesRow').classList.toggle('hidden', !isStage);
      $('totalMinutesLabel').classList.toggle('hidden', isStage);
      timeMode = isStage ? 'stage' : 'total';
      updateIntroDurationText();
    };
    $('totalMinutesInput').oninput = e => {
      const v = Number(e.target.value);
      if (Number.isInteger(v) && v >= 1 && v <= 120) { totalMinutes = v; updateIntroDurationText(); }
    };
    ['timeStage0', 'timeStage1', 'timeStage2'].forEach((id, idx) => {
      const input = $(id);
      if (input) input.oninput = () => {
        const v = Number(input.value);
        if (Number.isInteger(v) && v >= 1 && v <= 60) { stageMinutes[idx] = v; updateIntroDurationText(); }
      };
    });
    $('noTimeCheck').onchange = e => {
      noTimer = e.target.checked;
      $('timer').textContent = `⏳ ${formatTime(secondsRemaining)}`;
      updateIntroDurationText();
    };

    $('genQRBtn').onclick = renderStudentQRCode;
    $('copyUrlBtn').onclick = async () => {
      const url = $('studentUrlInput').value;
      try {
        await navigator.clipboard.writeText(url);
        $('copyUrlFeedback').textContent = '✅ 已成功複製學生端連結！';
        setTimeout(() => $('copyUrlFeedback').textContent = '', 3000);
      } catch (_) {
        alert('請手動複製網址：' + url);
      }
    };
    $('testStudentLaunchBtn').onclick = () => {
      const url = generateStudentUrl();
      window.open(url, '_blank', 'noopener,noreferrer');
    };

    $('addTimeBtn').onclick = () => addMinutes(3);
    $('hintBtn').onclick = () => {
      if (currentScene < 1 || currentScene > 3 || remainingHints <= 0) return;
      const unsolvedIdx = stages[currentScene - 1].items.findIndex((_, j) => !solvedClues[currentScene - 1].has(j));
      if (unsolvedIdx < 0) return;
      remainingHints--;
      $('hintsLeft').textContent = remainingHints;
      $('hotspots').children[unsolvedIdx]?.classList.add('hint');
      fx?.triggerHintWave();
      sfx?.playNear(0.85);
      reactShiba('hop', '汪！我用雷達波把可疑位置圈起來囉！');
      quip('好啦，我把一個可疑位置圈出來了。別說是我幫你的喔！', '得意');
    };
    $('pauseBtn').onclick = () => {
      if (gameFinished || currentScene < 1 || currentScene > 3) return;
      gamePaused = !gamePaused;
      updatePauseButton();
      if (gamePaused) quip('先喝口水休息一下吧！按「繼續」恢復調查。', '得意');
      else finishDialogue();
    };

    $('dialogueNext').onclick = () => {
      if (dialogueIndex + 1 < dialogueLines.length) {
        dialogueIndex++;
        renderDialogueLine();
      } else finishDialogue();
    };
    $('dialogueSkip').onclick = finishDialogue;

    $('next').onclick = collectActiveClue;
    $('back').onclick = () => {
      $('modal').classList.add('hidden');
      resumeTimerIfNeeded();
    };

    $('extend3MinBtn').onclick = () => { $('timeoutOverlay').classList.add('hidden'); addMinutes(3); };
    $('extend5MinBtn').onclick = () => { $('timeoutOverlay').classList.add('hidden'); addMinutes(5); };
    $('finishNowBtn').onclick = () => { $('timeoutOverlay').classList.add('hidden'); gotoScene(4, false); };

    // Post-Game Freeze & Settlement call (fixed timeStr scope)
    $('submitGasScoreBtn').onclick = () => {
      fx?.stopLoop();
      sfx?.suspendAll();
      if (timerInterval) clearInterval(timerInterval);
      if (typeof showScoreSubmitModal === 'function') {
        showScoreSubmitModal({
          gameTitle: '校園驚魂・密室逃脫',
          score: 100,
          scoreDisplay: '16 / 16 謎題全破',
          duration: lastDurationStr
        });
      }
    };

    $('copyReportBtn').onclick = async () => {
      const text = $('endingStats').textContent;
      try {
        await navigator.clipboard.writeText(text);
        $('copyNoticeOverlay').classList.remove('hidden');
      } catch (_) {
        alert('已複製戰報，請在 Google Classroom 貼上！\n\n' + text);
      }
    };
    $('closeCopyNotice').onclick = () => $('copyNoticeOverlay').classList.add('hidden');

    $('again').onclick = () => {
      solvedClues = [new Set(), new Set(), new Set()];
      earnedCertificates = [false, false, false];
      gameFinished = false;
      totalTimerStarted = false;
      comboCount = 0;
      soundMuted = false;
      sfx?.setMuted(false);
      $('soundBtn').textContent = '🔊';
      gotoScene(0, true);
    };

    document.addEventListener('keydown', e => {
      if (isTeacher && e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        $('teacher').classList.toggle('hidden');
      }
    });
  }

  function init() {
    if ($('mascot')) $('mascot').src = MASCOT_SRC;
    if ($('dialogueMascot')) $('dialogueMascot').src = MASCOT_SRC;

    initFX();
    initAywaiDragging();
    initSceneRadar();
    bindUIEvents();
    updateIntroDurationText();
    loadManifestAndPopulateSelect();
    startTimerLoop();

    // Respect teacher preview banner spacing if already injected
    if (document.getElementById('bgsTeacherPreviewBanner')) {
      document.body.classList.add('has-preview-banner');
    }

    gotoScene(0, true);
  }

  // Expose startGame hook for BioGameSuite
  window.startGame = function () {
    sfx?.unlock();
    $('home')?.classList.add('is-collapsed');
    $('home')?.classList.add('hidden');
    gotoScene(1, false);
  };

  window.addEventListener('biogame:start', e => {
    if (e?.detail?.isTeacherPreview) {
      document.body.classList.add('has-preview-banner');
      setTimeout(() => {
        const banner = document.getElementById('bgsTeacherPreviewBanner');
        if (banner) {
          banner.querySelector('button')?.addEventListener('click', () => {
            document.body.classList.remove('has-preview-banner');
          }, { once: true });
        }
      }, 200);
    }
  });

  window.__ESCAPE_HOOK__ = {
    type: 'school',
    stages: stages
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

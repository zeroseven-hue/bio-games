/**
 * 蜂巢實驗室：生化防爆門密室逃脫 V3.0 (bio-hive) — 全螢幕點選式喪屍密室逃脫引擎
 *  - 真 16:9 點選式實景搜查：點擊房間發光物件 ➔ 彈出【機密檔案解碼視窗】
 *  - 透明立繪喪屍互動（感染研究員 / 防護衣喪屍 / TYRANT-X 暴君）：點擊直接電擊互動＋爆笑台詞、答錯前景撲擊突襲
 *  - 集齊密碼碎片後點擊實景防爆門 / 逃生列車 ➔ 親手操作四大 iPad 觸控機關逃離
 *  - 100% 遵循大廳一 bio-games 標準：manifest.json 題庫、score-submit-modal.js 沙盒隔離與三階段結算
 */
(function () {
  'use strict';

  const GAME_TITLE = '🧪 蜂巢實驗室：生化防爆門密室逃脫';
  const GAME_ID = 'bio-hive';
  const DEFAULT_Q_COUNT = 12;
  const LABELS = ['A', 'B', 'C', 'D'];
  const KEY_TO_IDX = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };

  const SECTOR_ROOMS = [
    {
      code: 'SECTOR 01',
      name: '檢體冷藏庫',
      tag: 'SECTOR 01 // CRYO VAULT',
      bg: 'art/sector1-cryo.webp?v=hive4',
      lockType: 'keypad',
      lockTitle: '冷藏庫防爆門解鎖',
      lockHint: '依序點擊破譯出的 4 位數電子密碼（可點擊或按鍵盤 1–9）',
      frontZombie: { src: 'art/zombie-researcher.webp?v=hive4', name: '感染研究員', isBoss: false },
      backZombie: { src: 'art/zombie-hazmat.webp?v=hive4', name: '防護衣喪屍' },
      door: { left: 73, top: 18, width: 23, height: 63, cx: 84, cy: 50, label: '防爆門' },
      intro: '「NOVA，這裡是 RED-IRIS！點擊冷凍庫裡發光的設備收集密碼碎片，小心左邊被雷射攔住的喪屍！」',
      clues: [
        { left: 34, top: 27, width: 12, height: 35, icon: '🧊', name: '冷凍培養艙', flavor: '液態氮冷凍艙螢幕閃爍著微弱藍光，裡面殘留一組生物密碼！' },
        { left: 47, top: 44, width: 19, height: 24, icon: '💻', name: '低溫控制台', flavor: '研究員匆忙離開前未登出終端機，跳出待解密的實驗紀錄！' },
        { left: 55, top: 21, width: 11, height: 21, icon: '🧪', name: '檢體高壓艙', flavor: '後方高壓培養艙感應器異常，需要解答生物原理以重啟鎖栓！' },
        { left: 49, top: 69, width: 14, height: 14, icon: '🪑', name: '傾倒實驗椅', flavor: '你在翻倒的實驗椅下發現一枚遺落的加密記憶卡！' },
        { left: 65, top: 22, width: 9, height: 28, icon: '📋', name: '管線安全閥', flavor: '防爆門旁的冷卻閥門貼著緊急手寫解密提示！' }
      ]
    },
    {
      code: 'SECTOR 02',
      name: '病毒分析室',
      tag: 'SECTOR 02 // VIROLOGY LAB',
      bg: 'art/sector2-virology.webp?v=hive4',
      lockType: 'lever',
      lockTitle: '氣閘液壓安全栓釋放',
      lockHint: '單指按住紅色拉桿向右拖曳到底（鍵盤可連按 → 釋放壓力）',
      frontZombie: { src: 'art/zombie-hazmat.webp?v=hive4', name: '防護衣感染體', isBoss: false },
      backZombie: { src: 'art/zombie-researcher.webp?v=hive4', name: '感染研究員' },
      door: { left: 74, top: 25, width: 22, height: 55, cx: 85, cy: 52, label: '隔離氣閘' },
      intro: '「進入病毒分析室！隔離玻璃出現裂痕，快點開病毒全息儀和血清架，把門栓充電逃出去！」',
      clues: [
        { left: 45, top: 34, width: 13, height: 26, icon: '🦠', name: '病毒全息儀', flavor: '紫色病毒立體投影正高速旋轉，顯示一題關鍵分析檔案！' },
        { left: 59, top: 27, width: 13, height: 22, icon: '🧪', name: '血清冷藏架', flavor: '藍紫色血清試管整齊排列，標籤背後藏有安全密碼碎片！' },
        { left: 61, top: 53, width: 11, height: 21, icon: '🔬', name: '電子顯微鏡', flavor: '目鏡旁亮著綠色驗證燈，完成這題就能讀取顯微影像密碼！' },
        { left: 46, top: 62, width: 13, height: 15, icon: '💉', name: '隔離培養台', flavor: '分析台螢幕鎖定中，解開觀念題即可解除封鎖！' },
        { left: 37, top: 24, width: 11, height: 19, icon: '📟', name: '隔離對講機', flavor: '對講機傳來沙沙雜訊，是一段加密的生物求救題！' }
      ]
    },
    {
      code: 'SECTOR 03',
      name: '基因定序核心',
      tag: 'SECTOR 03 // GENOME CORE',
      bg: 'art/sector3-genome.webp?v=hive4',
      lockType: 'dial',
      lockTitle: '生化轉盤鎖雷射校準',
      lockHint: '點擊 3 組生化轉盤，讓所有發光缺口朝上對齊綠箭頭',
      frontZombie: { src: 'art/zombie-researcher.webp?v=hive4', name: '異變研究員', isBoss: false },
      backZombie: { src: 'art/zombie-hazmat.webp?v=hive4', name: '防護衣感染體' },
      door: { left: 73, top: 24, width: 24, height: 54, cx: 85, cy: 50, label: '核心圓形閘' },
      intro: '「抵達基因定序核心！巨大 DNA 雙股螺旋反應爐還在運轉，搜查核心設備解開圓形防爆門！」',
      clues: [
        { left: 49, top: 15, width: 15, height: 42, icon: '🧬', name: 'DNA 反應爐', flavor: '發光的雙股螺旋光柱正輸出定序密碼，快完成驗證！' },
        { left: 44, top: 58, width: 17, height: 18, icon: '💻', name: '核心終端台', flavor: '環形主控螢幕閃爍青光，等待你輸入正確生物解答！' },
        { left: 33, top: 28, width: 12, height: 30, icon: '📡', name: '遠端雙螺旋', flavor: '備援反應柱傳來穩定脈衝，點擊即可擷取碎片！' },
        { left: 62, top: 56, width: 13, height: 19, icon: '⚡', name: '感應控制台', flavor: '高能感應板需要確認生物核心觀念才能開啟供電！' },
        { left: 36, top: 15, width: 12, height: 15, icon: '🔐', name: '觀察天橋', flavor: '高處天橋的感測信標正對準核心大門鎖栓！' }
      ]
    },
    {
      code: 'SECTOR 04',
      name: '地下列車逃生氣閘',
      tag: 'SECTOR 04 // EVAC AIRLOCK',
      bg: 'art/sector4-train.webp?v=hive4',
      lockType: 'biometric',
      lockTitle: '最終逃生列車生物辨識',
      lockHint: '長按中央生物辨識區不放（或長按空白鍵 / Enter），直到授權達 100%',
      frontZombie: { src: 'art/zombie-tyrant.webp?v=hive4', name: 'TYRANT-X 暴君', isBoss: true },
      backZombie: { src: 'art/zombie-hazmat.webp?v=hive4', name: '防護衣感染體' },
      door: { left: 63, top: 34, width: 28, height: 42, cx: 77, cy: 55, label: '逃生列車' },
      intro: '「最終站——地下列車月台！警告！TYRANT-X 暴君現身！破譯所有啟動碎片後快點列車登車門！」',
      clues: [
        { left: 49, top: 48, width: 11, height: 22, icon: '🚆', name: '列車控制台', flavor: '啟動逃生磁浮列車的主控制台需要通過最後的生物驗證！' },
        { left: 46, top: 20, width: 13, height: 27, icon: '⚡', name: '高壓動力柱', flavor: '高壓線圈正在為逃生列車充電，快解開安全鎖！' },
        { left: 38, top: 44, width: 10, height: 20, icon: '🪪', name: '遠端登車台', flavor: '副控刷卡機亮起警告黃燈，等待解密授權！' },
        { left: 56, top: 68, width: 18, height: 14, icon: '🚨', name: '月台引導燈', flavor: '月台地板的光導箭頭連著最後一段備援密碼！' },
        { left: 60, top: 13, width: 16, height: 17, icon: '🛰️', name: '天頂供電桁架', flavor: '月台天頂的緊急供電桁架閃爍信標，藏著最後一組備援啟動碼！' }
      ]
    }
  ];

  const SERUM_NEEDED = 2;
  const REPAIR_COOLDOWN_SEC = 3;
  const BREACH_TAPS_NEEDED = 5;



  const TIER_CATALOG = [
    { min: 8, name: '幽靈級首席研究員', icon: '👑' },
    { min: 6, name: '阿爾法鎮壓隊長', icon: '🛡️' },
    { min: 4, name: '蜂巢解碼專家', icon: '🔐' },
    { min: 2, name: '生化偵測特務', icon: '🔬' },
    { min: 0, name: '見習防疫員', icon: '🪪' }
  ];

  const ZOMBIE_QUIPS = [
    '「嗷嗚……粒線體不是發電廠嗎……？！」',
    '「嘶嘶……不要用藍光掃描我，護目鏡會霧掉！」',
    '「好電！！我的細胞膜差點破掉啦！」',
    '「別想拿走密碼碎片……欸我忘記密碼了……」',
    '「嘎啊——考前複習居然這麼刺激！！」',
    '「吼！TYRANT-X 說誰答錯他就撲誰！」'
  ];

  const FALLBACK_BANK = [
    { question: '使用複式顯微鏡觀察玻片標本時，若視野中的影像位於右上方，應將玻片往哪個方向移動才能移至中央？', options: ['右上方', '左下方', '右下方', '左上方'], answer: 0, difficulty: '易', explanation: '複式顯微鏡成像是上下顛倒、左右相反，因此影像偏哪裡，玻片就要往同方向（右上方）移動。' },
    { question: '植物細胞與動物細胞相比，植物細胞通常多出哪一項構造，能提供保護與支持作用？', options: ['細胞膜', '細胞核', '細胞壁', '粒線體'], answer: 2, difficulty: '易', explanation: '植物細胞外層具有由纖維素構成的細胞壁，能保護並維持細胞固定形狀。' },
    { question: '細胞內進行呼吸作用、分解養分並產生能量（ATP）的主要場所，被稱為細胞「發電廠」的是？', options: ['葉綠體', '粒線體', '液胞', '細胞質'], answer: 1, difficulty: '易', explanation: '粒線體是細胞進行呼吸作用產生能量的主要胞器。' },
    { question: '下列哪一種物質最容易直接以擴散作用通過細胞膜？', options: ['澱粉', '蛋白質', '氧氣', '脂肪'], answer: 2, difficulty: '易', explanation: '氧氣與二氧化碳屬於小分子氣體，可直接藉由擴散作用自由進出細胞膜。' },
    { question: '將紅血球放入濃食鹽水中一段時間後，在顯微鏡下最可能觀察到什麼現象？', options: ['細胞膨脹破裂', '細胞萎縮皺縮', '細胞體積完全不變', '細胞開始進行分裂'], answer: 1, difficulty: '中', explanation: '濃食鹽水濃度高於細胞內液，水分會由紅血球滲透流出，導致紅血球失水萎縮。' },
    { question: '人體唾液中的澱粉酶主要能將澱粉初步分解成何種物質？', options: ['胺基酸', '脂肪酸', '麥芽糖', '甘油'], answer: 2, difficulty: '易', explanation: '唾液中的澱粉酶可將大分子澱粉初步分解為較小的麥芽糖。' },
    { question: '關於酵素（酶）的特性，下列敘述何者正確？', options: ['主要成分為醣類', '高溫煮沸後仍可恢復活性', '具有專一性，一種酵素只催化特定反應', '反應完成後酵素會被消耗殆盡'], answer: 2, difficulty: '中', explanation: '酵素主要成分為蛋白質，具有專一性且可重複使用；高溫會破壞其結構導致永久失活。' },
    { question: '植物進行光合作用時，葉綠體吸收光能後，光反應階段會釋放出哪一種氣體？', options: ['二氧化碳', '氧氣', '氮氣', '水蒸氣'], answer: 1, difficulty: '易', explanation: '光合作用光反應階段會分解水分子並釋放出氧氣。' },
    { question: '植物體內負責將根部吸收的水分與礦物質向上運輸至葉片的構造為？', options: ['木質部', '韌皮部', '形成層', '表皮細胞'], answer: 0, difficulty: '易', explanation: '維管束中的木質部負責由下往上單向運輸水分與礦物質。' },
    { question: '人體血液循環中，負責將血液從心臟輸送至全身各處的血管稱為？', options: ['靜脈', '動脈', '微血管', '淋巴管'], answer: 1, difficulty: '易', explanation: '離開心臟的血管皆稱為動脈，管壁較厚且富有彈性以承受較高血壓。' },
    { question: '當手不小心觸碰到滾燙的熱水壺而立刻縮回，此反射動作的控制中樞位於何處？', options: ['大腦', '小腦', '腦幹', '脊髓'], answer: 3, difficulty: '易', explanation: '四肢的縮回反射屬於脊髓控制的反射動作，能在訊號傳到大腦前快速保護身體。' },
    { question: '人體內負責分泌胰島素、協助降低血糖濃度的內分泌腺是？', options: ['甲狀腺', '腎上腺', '胰島', '腦垂腺'], answer: 2, difficulty: '易', explanation: '胰島分泌的胰島素能促進細胞吸收葡萄糖並轉化為肝糖儲存，使血糖下降。' },
    { question: '細胞進行減數分裂產生配子（精子或卵）時，染色體複製與細胞分裂的次數分別為？', options: ['複製 1 次、分裂 1 次', '複製 1 次、分裂 2 次', '複製 2 次、分裂 2 次', '複製 2 次、分裂 1 次'], answer: 1, difficulty: '中', explanation: '減數分裂中染色體只複製 1 次，但連續分裂 2 次，使配子染色體數目減半。' },
    { question: '若某性狀的顯性等位基因為 T、隱性為 t，將 Tt 與 Tt 雜交，子代出現隱性性狀（tt）的機率為？', options: ['0%', '25%', '50%', '75%'], answer: 1, difficulty: '中', explanation: 'Tt × Tt 的子代基因型比例為 TT : Tt : tt = 1 : 2 : 1，故 tt 佔 1/4（25%）。' },
    { question: '下列哪一種生物構造屬於原核生物，不具有核膜包圍的細胞核？', options: ['草履蟲', '酵母菌', '大腸桿菌', '變形蟲'], answer: 2, difficulty: '中', explanation: '大腸桿菌屬於細菌（原核生物），遺傳物質直接散佈於細胞質中，無核膜。' },
    { question: '人體呼吸運動中，「吸氣」時胸腔與橫膈的變化為何？', options: ['肋骨上舉、橫膈下降、胸腔擴大', '肋骨下降、橫膈上升、胸腔縮小', '肋骨上舉、橫膈上升、胸腔擴大', '肋骨下降、橫膈下降、胸腔縮小'], answer: 0, difficulty: '中', explanation: '吸氣時肋骨上舉、橫膈收縮下降，使胸腔體積變大、內部壓力變小，空氣進入肺部。' },
    { question: '血液中負責攜帶氧氣的血球，其主要特徵為何？', options: ['體積最大、具細胞核', '雙凹圓盤狀、成熟時無細胞核', '形狀不規則、負責凝血', '可變形穿出微血管吞噬病菌'], answer: 1, difficulty: '易', explanation: '成熟紅血球呈雙凹圓盤狀且無細胞核，富含血紅素以攜帶氧氣。' },
    { question: '植物葉片下表皮通常分布較多氣孔，控制氣孔開閉的細胞稱為？', options: ['葉肉細胞', '表皮細胞', '保衛細胞', '伴細胞'], answer: 2, difficulty: '易', explanation: '成對半月形的保衛細胞含有葉綠體，藉由吸水膨脹或失水萎縮來控制氣孔開閉。' },
    { question: '生態系中，能將動植物遺體與排泄物分解為無機物回歸環境的角色是？', options: ['生產者', '初級消費者', '次級消費者', '分解者'], answer: 3, difficulty: '易', explanation: '細菌與真菌等分解者負責分解有機物，促進生態系物質循環。' },
    { question: '人類體細胞含有 23 對染色體，正常男性體細胞中的性染色體組合為？', options: ['XX', 'XY', 'YY', 'XO'], answer: 1, difficulty: '易', explanation: '正常女性性染色體為 XX，正常男性性染色體為 XY。' },
    { question: '人體心臟四個腔室中，肌肉壁最厚、負責將充氧血壓送至主動脈的是？', options: ['左心室', '右心室', '左心房', '右心房'], answer: 0, difficulty: '中', explanation: '左心室須將血液壓送流遍全身，因此心肌壁最厚。' },
    { question: '維持人體呼吸、心跳、吞嚥與血壓等基本生命現象的中樞位於？', options: ['大腦', '小腦', '腦幹', '脊髓'], answer: 2, difficulty: '易', explanation: '腦幹被稱為生命中樞，掌控呼吸與心跳等維持生命的重要作用。' },
    { question: '防止靜脈內血液逆流，確保血液單向流回心臟的構造是？', options: ['瓣膜', '絨毛', '氣孔', '纖毛'], answer: 0, difficulty: '易', explanation: '靜脈管壁與心臟內部皆有瓣膜，能有效防止血液倒流。' },
    { question: '人體排出代謝廢物「尿素」最主要的器官是？', options: ['腎臟', '肝臟', '肺臟', '心臟'], answer: 0, difficulty: '易', explanation: '肝臟將有毒的氨轉化為尿素，再由腎臟過濾形成尿液排出體外。' },
    { question: '被稱為「遺傳學之父」，並以豌豆進行遺傳實驗的科學家是？', options: ['孟德爾', '達爾文', '虎克', '巴斯德'], answer: 0, difficulty: '易', explanation: '孟德爾透過豌豆雜交實驗提出顯性、隱性與分離律等遺傳學基礎。' }
  ];

  /* =========================================================================
   * Web Audio API 合成音效引擎（iPad 友善，零外部音檔阻塞）
   * ========================================================================= */
  class BioHiveAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }
    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          this.ctx = new AC();
          this.bus = this.ctx.createGain();
          this.bus.connect(this.ctx.destination);
          this.syncLevel();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    }
    syncLevel() {
      if (this.bus) this.bus.gain.setTargetAtTime(this.muted || state.paused ? 0 : .76, this.ctx.currentTime, .006);
    }
    toggle() { this.muted = !this.muted; this.syncLevel(); return this.muted; }
    tone(freq, dur, type = 'sine', gainVal = 0.12, delay = 0, endFreq = null, output = this.bus) {
      if (this.muted || state.paused || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + dur);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(output);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
    playClick() { this.tone(720, 0.05, 'triangle', 0.09); }
    playZap() {
      this.tone(860, 0.14, 'sawtooth', 0.11, 0, 210);
      this.tone(1320, 0.09, 'square', 0.07, 0.03, 380);
    }
    playZombieGroan() {
      this.tone(138, 0.34, 'sawtooth', 0.16, 0, 74);
      this.tone(92, 0.28, 'triangle', 0.14, 0.05, 58);
    }
    playCorrect(combo = 1) {
      const b = Math.min(1.28, 1 + Math.floor(combo / 2) * 0.05);
      this.tone(587.3 * b, 0.09, 'sine', 0.12, 0);
      this.tone(880 * b, 0.12, 'triangle', 0.12, 0.06);
      this.tone(1174.6 * b, 0.2, 'sine', 0.13, 0.12);
    }
    playHeal() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.18, 'sine', 0.11, i * 0.07)); }
    glassEvent(event,boss) {
      if (event==='stop') {
        if (this.glassBus) {
          this.glassBus.gain.setTargetAtTime(0,this.ctx.currentTime,.006);
          this.glassBus = null;
        }
        return;
      }
      if (!this.ctx || this.muted || state.paused || state.phase!=='room' || document.hidden) return;
      if (!this.glassBus) {
        this.glassBus=this.ctx.createGain();
        this.glassBus.connect(this.bus);
      }
      const play = (...args) => this.tone(...args,this.glassBus);
      if (event==='growl') {
        play(118,.39,'triangle',.096,0,62);
        play(149,.34,'triangle',.056,.045,78);
        play(83,.29,'sine',.09,.075,52);
      } else if (event==='hit') {
        play(175,.22,'sine',.17,0,boss?39:54);
        play(327,.12,'triangle',.085,.005,91);
        play(1160,.17,'sine',.037,.018,994);
        play(1640,.105,'sine',.023,.05,1530);
      } else {
        play(404,.2,'triangle',.046,0,190);
        play(509,.16,'triangle',.029,.055,236);
      }
    }
    playFootfall(depth, back, boss, side) {
      if (!this.ctx || this.muted || state.paused || state.phase!=='room' || document.hidden) return;
      const now = this.ctx.currentTime;
      if (back && now-(this.lastBoot ?? -1)<.16) return;
      this.lastBoot = now;
      const weight = (.035+.105*depth)*(back ? .48:1)*(boss?1.22:1);
      // Low heel impact plus the short, filtered scrape of the sole.
      this.tone((boss?108:149)+side*13,.145,'sine',weight,0,boss?42:65);
      if (!this.sole) {
        const rate = this.ctx.sampleRate;
        this.sole = this.ctx.createBuffer(1,Math.ceil(rate*.16),rate);
        const data = this.sole.getChannelData(0);
        for (let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
      }
      const src=this.ctx.createBufferSource(), eq=this.ctx.createBiquadFilter(), gain=this.ctx.createGain();
      src.buffer=this.sole;
      eq.type='lowpass';
      eq.frequency.value=(boss?930:620)+depth*690+side*120;
      gain.gain.setValueAtTime(.001,now);
      gain.gain.linearRampToValueAtTime(weight*1.4,now+.007);
      gain.gain.exponentialRampToValueAtTime(.001,now+.135);
      src.connect(eq).connect(gain).connect(this.bus);
      src.start(now);
    }
    startPulse() {
      clearTimeout(this.pulseTimer);
      const beat = () => {
        if (state.finished) return;
        const danger = state.ecgLevel;
        const pressure = state.doorIndex + danger * 2;
        const reading = state.phase === 'clue';
        const volume = (.047 + pressure * .012) * (reading ? .38 : 1);
        if (!document.hidden && !state.paused && ['room','clue','breach'].includes(state.phase)) {
          this.tone(122, .19, 'sine', volume, 0, 52);
          this.tone(97, .14, 'triangle', volume * .6, .165, 57);
          if (danger) this.tone(184, .34, 'sine', volume * .26, .035, 84);
          if (!reading && danger === 2) this.tone(121, .15, 'triangle', .034, .32, 70);
        }
        this.pulseTimer = setTimeout(beat, 1280 - pressure * 95);
      };
      beat();
    }
    playInsert(full, promoted, delay) {
      this.tone(325, .115, 'triangle', .17, delay, 82);
      this.tone(145, .22, 'sine', .19, delay, 64);
      if (full) this.tone(190, .24, 'triangle', .13, delay + .08, 530);
      if (promoted) [659,988,1318].forEach((f,i) => this.tone(f,.30,'sine',.085,delay+.12+i*.085));
    }
    playZombieBang() {
      this.tone(118, 0.36, 'triangle', 0.21, 0, 30);
      this.tone(72, 0.38, 'triangle', 0.22, 0.02, 24);
      this.tone(420, 0.16, 'triangle', 0.08, 0.09);
      this.tone(310, 0.22, 'triangle', 0.08, 0.26);
    }
    playWeld() { this.tone(920, 0.1, 'triangle', 0.08, 0, 1480); this.tone(660, 0.16, 'sine', 0.1, 0.08, 880); }
    playScanner() { for (let i = 0; i < 6; i++) this.tone(620 + i * 170, 0.07, 'sine', 0.08, i * 0.052); }
    playDoorUnlock() {
      this.tone(240, 0.12, 'square', 0.11, 0);
      this.tone(520, 0.14, 'triangle', 0.12, 0.1);
      this.tone(980, 0.26, 'sine', 0.13, 0.2);
    }
    playVictory() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.13, i * 0.1)); }
  }

  const urlParams = new URLSearchParams(window.location.search);
  const urlUnit = urlParams.get('unit') || urlParams.get('file') || '';
  const urlQCount = parseInt(urlParams.get('qcount') || '', 10);
  const isTeacherPreview = urlParams.get('preview') === 'teacher' && urlParams.get('student') !== '1';
  const isLockedDispatch = !isTeacherPreview && (!!urlUnit || urlParams.get('student') === '1');

  const sfx = new BioHiveAudio();
  const el = (id) => document.getElementById(id);

  let fx = null;
  let manifestUnits = [];
  let manifestLoadPromise = null;
  const cachedUnitPools = new Map();

  let currentUnitFile = urlUnit || 'FAST_DEFAULT';
  let currentUnitTitle = '精選快問快答';
  let targetQCount = Number.isFinite(urlQCount) && urlQCount >= 3 && urlQCount <= 50 ? urlQCount : DEFAULT_Q_COUNT;

  const state = {
    started: false,
    finished: false,
    paused: false,
    phase: 'idle', // idle | room | clue | repair | unlock | transition | finished
    questions: [],
    doorPlan: [4, 3, 3, 2],
    doorIndex: 0,
    doorStartGlobal: 0,
    activeClueIdx: -1,
    totalTargetCount: DEFAULT_Q_COUNT,
    sourcePool: [],
    backupPool: [],
    firstTryCorrect: 0,
    breachCount: 0,
    correctCount: 0,
    alertCount: 0,
    ecgLevel: 0,
    streak: 0,
    maxStreak: 0,
    serumProgress: 0,
    scannerLeft: 2,
    scannerUsedThisQ: false,
    lockedInput: false,
    fragmentCodes: [],
    wrongRecords: [],
    startTimeMs: 0,
    pausedAccumMs: 0,
    pauseStartMs: 0,
    bannerTimer: null,
    bubbleTimer: null,
    radarTimer: null,
    repairCooldownTimer: null,
    breachTaps: 0,
    breachOnEscaped: null,
    quipIdx: 0,
    activeLockCleanup: null
  };

  function clampCount(val) {
    const n = parseInt(val, 10);
    return Number.isFinite(n) ? Math.max(3, Math.min(50, n)) : DEFAULT_Q_COUNT;
  }
  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  function escapeHtml(str) { return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function escapeAttr(str) { return escapeHtml(str).replace(/"/g, '&quot;'); }
  function cleanTitle(raw) { return String(raw || '').replace(/^.*\//, '').replace(/\.json$/i, '').replace(/^bio\d+_/i, '').replace(/_/g, ' ').trim(); }
  function formatDuration(ms) {
    const totalSec = Math.max(1, Math.round(ms / 1000));
    return `${String(Math.floor(totalSec / 60)).padStart(2, '0')}:${String(totalSec % 60).padStart(2, '0')}`;
  }
  function computeDoorPlan(total) {
    if (total <= 4) return [total];
    const rest = total - 4;
    const plan = [4, ...Array.from({length:3}, (_,i) => Math.floor((rest + 2 - i) / 3))];
    // Leave the longest search for the train when a sixth clue is needed.
    if (total === 20) return [4,5,5,6];
    return plan.filter(Boolean);
  }
  function getClearanceTier(maxStreak) {
    return TIER_CATALOG.find((t) => maxStreak >= t.min) || TIER_CATALOG[TIER_CATALOG.length - 1];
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
          : '請核對正確金鑰並複習本單元課本核心觀念。'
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
    const optsHtml = manifestUnits
      .map((u) => `<option value="${escapeAttr(u.file)}">${escapeHtml(u.title)}</option>`)
      .join('');
    ['unitSelect', 'briefingUnitSelect'].forEach((id) => {
      const sel = el(id);
      if (!sel) return;
      sel.innerHTML = optsHtml;
      if (manifestUnits.some((u) => u.file === currentUnitFile)) sel.value = currentUnitFile;
      else {
        const match = manifestUnits.find((u) => u.file.includes(currentUnitFile));
        if (match) { currentUnitFile = match.file; sel.value = match.file; }
        else sel.value = 'FAST_DEFAULT';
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
      el('briefingLockedText').textContent = `🎯 課堂指定單元：${currentUnitTitle}（共 ${targetQCount} 題 · ${computeDoorPlan(targetQCount).length} 間密室點選逃脫）`;
    } else {
      unlocked?.classList.remove('hidden');
      locked?.classList.add('hidden');
      setupBox?.classList.remove('hidden');
      lockedNote?.classList.add('hidden');
      backBtn?.classList.remove('hidden');
    }
  }

  async function fetchUnitPool(file) {
    if (!file || file === 'FAST_DEFAULT') return sanitizeQuestions(FALLBACK_BANK);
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
    return sanitizeQuestions(FALLBACK_BANK);
  }

  function syncCountControlsUI() {
    const presets = ['5', '8', '10', '12', '15', '20', '25'];
    const isPreset = presets.includes(String(targetQCount));
    const sel = el('qCountSelect');
    const inp = el('customQCountInput');
    if (sel && inp) {
      sel.value = isPreset ? String(targetQCount) : 'custom';
      inp.value = String(targetQCount);
      inp.classList.toggle('hidden', isPreset);
    }
    document.querySelectorAll('#countPills .count-pill').forEach((p) => {
      p.classList.toggle('active', Number(p.dataset.count) === targetQCount);
    });
  }

  function setRadioStory(text) {
    const r = el('radioStoryText');
    if (r) r.textContent = text;
  }

  function showBanner(text, variant = 'normal', dur = 2100) {
    const b = el('sectorBanner');
    if (!b) return;
    b.className = 'sector-banner show';
    if (variant === 'heal') b.classList.add('banner-heal');
    else if (variant === 'alert') b.classList.add('banner-alert');
    b.textContent = text;
    clearTimeout(state.bannerTimer);
    state.bannerTimer = setTimeout(() => b.classList.remove('show'), dur);
  }

  function updateECG() {
    const mod = el('ecgModule');
    const txt = el('ecgStatusText');
    const dot = el('vpLiveDot');
    const dist = el('zombieDistBadge');
    const zLayer = el('zombieStageLayer');
    mod.classList.remove('status-fine', 'status-caution', 'status-danger');
    dot.classList.remove('caution', 'danger');
    dist.classList.remove('dist-fine', 'dist-caution', 'dist-danger');

    const key = state.ecgLevel <= 0 ? 'fine' : (state.ecgLevel === 1 ? 'caution' : 'danger');
    zLayer.dataset.threat = key;
    document.body.classList.toggle('in-danger-pulse', key === 'danger');
    fx?.setECGState(key);

    if (key === 'fine') {
      mod.classList.add('status-fine');
      txt.textContent = 'FINE';
      dist.classList.add('dist-fine');
      dist.textContent = '🧟 18m';
    } else if (key === 'caution') {
      mod.classList.add('status-caution');
      dot.classList.add('caution');
      txt.textContent = 'CAUTION';
      dist.classList.add('dist-caution');
      dist.textContent = '🧟 10m';
    } else {
      mod.classList.add('status-danger');
      dot.classList.add('danger');
      txt.textContent = 'DANGER';
      dist.classList.add('dist-danger');
      dist.textContent = '🧟 3m!';
    }
  }

  function updateScannerUI() {
    el('scannerCountHud').textContent = String(state.scannerLeft);
    el('modalScannerCount').textContent = String(state.scannerLeft);
    el('modalScannerBtn').disabled =
      state.phase !== 'clue' ||
      state.scannerLeft <= 0 ||
      state.scannerUsedThisQ ||
      state.lockedInput;
  }

  function updateClearanceBadge() {
    const tier = getClearanceTier(state.maxStreak);
    const next = TIER_CATALOG[TIER_CATALOG.indexOf(tier)-1];
    const target = next?.min || tier.min;
    const cells = Array.from({length:target},(_,i) => i < state.streak ? '<i class="charged"></i>' : '<i></i>').join('');
    const goal = next ? '再對 ' + (target-state.streak) + ' 題升為' + next.name : '最高權限 · ' + tier.name;
    el('rankTrack').innerHTML = '<span>連對 '+state.streak+'</span><span class="cells">'+cells+'</span><span>'+goal+'</span>';
    el('clearanceTierBadge').textContent = `${tier.icon} ${tier.name}`;
    el('serumBadge').textContent = state.ecgLevel > 0
      ? `🌿 綠草回血 ${state.serumProgress}/${SERUM_NEEDED}`
      : (state.streak >= 2 ? `🔥 連勝 ${state.streak}` : '🛡️ 門鎖穩定');
  }

  function pullBackupQuestion(excludeStems) {
    const blocked = excludeStems instanceof Set ? excludeStems : new Set();
    for (let attempt = 0; attempt < 2; attempt++) {
      while (state.backupPool.length > 0) {
        const candidate = state.backupPool.pop();
        if (!blocked.has(candidate.question)) {
          return shuffleQuestionOptions(candidate);
        }
      }
      state.backupPool = shuffle(state.sourcePool.slice());
    }
    const fallback = state.sourcePool[Math.floor(Math.random() * Math.max(1, state.sourcePool.length))] || FALLBACK_BANK[0];
    return shuffleQuestionOptions(fallback);
  }

  /* =========================================================================
   * 房間渲染、喪屍配置與物件熱點綁定
   * ========================================================================= */
  function setupDoorFragments() {
    const room = SECTOR_ROOMS[state.doorIndex] || SECTOR_ROOMS[0];
    const needed = state.doorPlan[state.doorIndex] || 3;
    const isKeypad = room.lockType === 'keypad';
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

    state.fragmentCodes = Array.from({ length: needed }, (_, idx) => {
      const d = Math.floor(Math.random() * 9) + 1;
      const tail = isKeypad
        ? String(Math.floor(Math.random() * 9) + 1)
        : letters[Math.floor(Math.random() * letters.length)];
      const spec = room.clues[idx % room.clues.length];
      const q = state.questions[state.doorStartGlobal + idx] || pullBackupQuestion(new Set());
      return {
        code: isKeypad ? `${d}` : `${d}${tail}`,
        digit: d,
        status: 'locked',
        attempts: 0,
        firstTryFailed: false,
        everScored: false,
        question: q,
        spec
      };
    });
    renderRoom();
    const stage = el('zombieStageLayer');
    stage.classList.remove('arriving');
    void stage.offsetWidth;
    stage.classList.add('arriving');
    window.HiveActors?.enter((...args) => sfx.playFootfall(...args),
      () => !state.paused && (state.phase==='room' || el('zombieAmbushLayer').classList.contains('active')),
      (event,boss) => sfx.glassEvent(event,boss));
  }

  function renderRoom() {
    const room = SECTOR_ROOMS[state.doorIndex] || SECTOR_ROOMS[0];
    el('roomBgImg').src = room.bg;
    el('sectorBadge').textContent = `🚪 ${room.code} · ${room.name}`;
    el('vpSectorTag').textContent = room.tag;

    // 喪屍角色切換
    const frontBtn = el('zombieFront');
    el('zombieFrontImg').src = room.frontZombie.src;
    el('zombieFrontImg').alt = room.frontZombie.name;
    el('zombieNameTag').textContent = room.frontZombie.name;
    frontBtn.classList.toggle('is-boss', Boolean(room.frontZombie.isBoss));
    el('zombieBackImg').src = room.backZombie.src;
    el('zombieBackImg').alt = room.backZombie.name;
    el('ambushZombieImg').src = room.frontZombie.src;

    // 四門進度
    el('doorsStepper').querySelectorAll('.door-step').forEach((step, idx) => {
      step.style.display = idx < state.doorPlan.length ? '' : 'none';
      step.classList.remove('active', 'cleared');
      if (idx < state.doorIndex) step.classList.add('cleared');
      else if (idx === state.doorIndex) step.classList.add('active');
    });

    const total = state.fragmentCodes.length;
    const done = state.fragmentCodes.filter((f) => f.status !== 'locked').length;
    el('qProgressBadge').textContent = `🔍 線索 ${done} / ${total}`;
    el('fragProgressText').textContent = `${done}/${total}`;

    // 碎片槽
    const slots = el('fragmentSlots');
    slots.innerHTML = '';
    state.fragmentCodes.forEach((f) => {
      const div = document.createElement('div');
      div.className = `frag-slot ${f.status !== 'locked' ? f.status : ''}`;
      div.textContent = f.status === 'locked' ? '??' : f.code;
      slots.appendChild(div);
    });

    // 實景物件點選熱點
    const hsWrap = el('roomHotspots');
    hsWrap.innerHTML = '';
    const conduits = [];
    state.fragmentCodes.forEach((frag, idx) => {
      const s = frag.spec;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `clue-hotspot ${frag.status !== 'locked' ? frag.status : ''}`;
      btn.style.left = `${s.left}%`;
      btn.style.top = `${s.top}%`;
      btn.style.width = `${s.width}%`;
      btn.style.height = `${s.height}%`;
      btn.setAttribute('aria-label', `${s.name}`);

      const badgeText = frag.status === 'unlocked'
        ? `✅ ${frag.code}`
        : (frag.status === 'patched' ? `⚡ ${frag.code}` : `${s.icon} ${s.name}`);
      btn.innerHTML = `<span class="hs-badge">${badgeText}</span>`;

      if (frag.status === 'locked') {
        btn.addEventListener('click', () => openClueModal(idx));
      } else {
        btn.disabled = true;
      }
      // Reuse equipment sequentially in long assignments, with only one live target per location.
      const group = state.fragmentCodes.filter(f => f.spec === s);
      if (group.length > 1) {
        const pending = group.filter(f => f.status === 'locked');
        btn.hidden = frag !== (pending[0] || group[group.length-1]);
        if (btn.hidden) btn.style.display = 'none';
        else if (pending.length) btn.querySelector('.hs-badge').textContent += ' ×' + pending.length;
      }
      hsWrap.appendChild(btn);
      conduits.push({ x: s.left + s.width / 2, y: s.top + s.height / 2, status: frag.status });
    });

    // 防爆門 / 逃生列車出口熱點
    const doorBtn = el('exitDoorHotspot');
    doorBtn.style.left = `${room.door.left}%`;
    doorBtn.style.top = `${room.door.top}%`;
    doorBtn.style.width = `${room.door.width}%`;
    doorBtn.style.height = `${room.door.height}%`;

    const allDone = done >= total;
    const arc = 360 / total;
    const segments = state.fragmentCodes.map((f,i) => {
      const color = {locked:'#36536a', patched:'#ffba56', unlocked:'#52ffca'}[f.status];
      return '<circle r="43" fill="none" stroke="'+color+'" stroke-width="6" pathLength="360" stroke-dasharray="'+(arc-4)+' 360" transform="rotate('+(i*arc-88)+')"/>';
    }).join('');
    const blades = Array.from({length:6},(_,i)=>'<path transform="rotate('+60*i+')" d="M0 -38 A38 38 0 0 1 33 -19 L19 11 0 -22Z" fill="#203d50" stroke="#64849a"/>').join('');
    el('iris').innerHTML = '<svg viewBox="-52 -52 104 104"><circle r="50" fill="#061527" stroke="#89abc2" stroke-width="2"/>'
      + segments + '<g class="blades">'+blades+'</g>'
      + '<path d="M-19 -11 0 -22 19 -11 19 11 0 22 -19 11Z" fill="#081827" stroke="currentColor"/>'
      + '<path d="M-7 0V-5a7 7 0 0 1 14 0v'+(allDone ? -3 : 5)+'" fill="none" stroke="currentColor" stroke-width="3"/>'
      + '<rect x="-11" y="-2" width="22" height="14" rx="2" fill="currentColor"/><path d="M0 2v6" stroke="#081827" stroke-width="3"/></svg>';
    doorBtn.classList.toggle('ready', allDone);
    el('doorHsBadge').textContent = allDone
      ? `🔓 密碼集齊！點擊解鎖${room.door.label}`
      : `🔒 ${room.door.label}（尚缺 ${total - done} 碎片）`;

    fx?.setSector(state.doorIndex, { x: room.door.cx, y: room.door.cy });
    fx?.setConduits(conduits);
  }

  function clickZombieEasterEgg(whichBtn) {
    if (!state.started || state.paused) return;
    sfx.unlock();
    sfx.playZap();
    setTimeout(() => sfx.playZombieGroan(), 110);

    whichBtn.classList.remove('zapped');
    void whichBtn.offsetWidth;
    whichBtn.classList.add('zapped');
    setTimeout(() => whichBtn.classList.remove('zapped'), 450);

    const sceneRect = el('escapeScene').getBoundingClientRect();
    const actorRect = whichBtn.getBoundingClientRect();
    const pctX = sceneRect.width > 0 && actorRect.width > 0
      ? ((actorRect.left + actorRect.width * 0.5 - sceneRect.left) / sceneRect.width) * 100
      : (whichBtn.id === 'zombieBack' ? 14 : 24);
    const pctY = sceneRect.height > 0 && actorRect.height > 0
      ? ((actorRect.top + actorRect.height * 0.45 - sceneRect.top) / sceneRect.height) * 100
      : 58;
    fx?.triggerLightningZap(pctX, pctY, '#38bdf8');

    const bubble = el('zombieBubble');
    bubble.textContent = ZOMBIE_QUIPS[state.quipIdx % ZOMBIE_QUIPS.length];
    state.quipIdx += 1;
    bubble.classList.remove('hidden');
    clearTimeout(state.bubbleTimer);
    state.bubbleTimer = setTimeout(() => bubble.classList.add('hidden'), 2400);
  }

  function triggerHintRadar() {
    if (!state.started || state.phase !== 'room') return;
    sfx.unlock();
    sfx.playScanner();
    const pending = el('roomHotspots').querySelectorAll('.clue-hotspot:not([hidden]):not(.unlocked):not(.patched)');
    if (pending.length === 0) {
      el('exitDoorHotspot').classList.add('radar-ping');
      setRadioStory('「所有線索都在你手上了！直接點擊右側發綠光的防爆門解鎖逃脫！」');
      setTimeout(() => el('exitDoorHotspot').classList.remove('radar-ping'), 3000);
      return;
    }
    pending.forEach((b) => b.classList.add('radar-ping'));
    showBanner('💡 線索雷達啟動！黃色光框處藏有密碼碎片', 'normal', 2600);
    clearTimeout(state.radarTimer);
    state.radarTimer = setTimeout(() => {
      pending.forEach((b) => b.classList.remove('radar-ping'));
    }, 3400);
  }

  /* =========================================================================
   * 開局、點選物件解碼與答題流程
   * ========================================================================= */
  async function startGame(opts = {}) {
    const isBonus = Boolean(opts.bonus);
    sfx.unlock();
    sfx.playClick();

    const rawPool = await fetchUnitPool(currentUnitFile);
    let sourcePool = rawPool;
    let desiredCount = targetQCount;
    if (isBonus) {
      const hardPool = rawPool.filter((q) => q.difficulty === '中' || q.difficulty === '難');
      sourcePool = hardPool.length >= 6 ? hardPool : rawPool;
      desiredCount = Math.min(10, Math.max(8, targetQCount));
    }

    let pool = shuffle(sourcePool);
    state.sourcePool = sourcePool.slice();
    state.totalTargetCount = desiredCount;
    while (pool.length < desiredCount) pool = pool.concat(shuffle(sourcePool));

    state.started = true;
    state.finished = false;
    state.paused = false;
    sfx.syncLevel();
    state.phase = 'room';
    state.questions = pool.slice(0, desiredCount).map(shuffleQuestionOptions);
    state.backupPool = pool.slice(desiredCount);
    state.doorPlan = computeDoorPlan(desiredCount);
    state.doorIndex = 0;
    state.doorStartGlobal = 0;
    state.activeClueIdx = -1;
    state.firstTryCorrect = 0;
    state.breachCount = 0;
    state.correctCount = 0;
    state.alertCount = 0;
    state.ecgLevel = 0;
    state.streak = 0;
    state.maxStreak = 0;
    state.serumProgress = 0;
    state.scannerLeft = 2;
    state.scannerUsedThisQ = false;
    state.lockedInput = false;
    state.wrongRecords = [];
    state.startTimeMs = Date.now();
    state.pausedAccumMs = 0;
    state.pauseStartMs = 0;
    state.breachTaps = 0;
    state.breachOnEscaped = null;
    clearInterval(state.repairCooldownTimer);
    document.body.classList.remove('in-danger-pulse');

    if (state.activeLockCleanup) { state.activeLockCleanup(); state.activeLockCleanup = null; }

    fx?.setPaused(false);
    el('zombieStageLayer').classList.remove('frozen');
    fx?.startLoop();
    sfx.startPulse();

    // 背景預載後面三張場景與喪屍圖
    SECTOR_ROOMS.slice(1).forEach((r) => { const im = new Image(); im.src = r.bg; });

    setupDoorFragments();
    updateECG();
    updateClearanceBadge();
    updateScannerUI();
    setRadioStory(SECTOR_ROOMS[0].intro);
    showBanner(`🚪 進入 ${SECTOR_ROOMS[0].code} · ${SECTOR_ROOMS[0].name}`, 'normal', 2300);
  }

  function openClueModal(idx) {
    if (state.phase !== 'room' || state.paused) return;
    const frag = state.fragmentCodes[idx];
    if (!frag || frag.status !== 'locked') return;

    const q = frag.question;
    if (!q) return;

    sfx.unlock();
    sfx.playClick();
    window.HiveActors?.quiet();
    state.phase = 'clue';
    state.activeClueIdx = idx;
    state.lockedInput = false;
    state.scannerUsedThisQ = false;

    const autoAssist = frag.attempts >= 2;
    el('clueObjBadge').textContent = `${frag.spec.icon} ${frag.spec.name}${frag.attempts > 0 ? `（重考第 ${frag.attempts} 次）` : ''}`;
    el('clueDiffBadge').textContent = q.difficulty || '標準';
    el('clueFlavorText').textContent = autoAssist
      ? '⚡ RED-IRIS 緊急破譯輔助：已自動為你排除 2 個干擾選項！'
      : (frag.attempts === 1 ? '🔁 密碼已重新加密刷新！請解開這題新題目以取得碎片。' : frag.spec.flavor);
    el('clueQuestionText').textContent = q.question;
    el('clueFeedbackBanner').classList.add('hidden');
    el('btnCloseClue').disabled = false;

    const grid = el('clueOptionsGrid');
    grid.innerHTML = '';
    q.options.forEach((optText, oIdx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.dataset.index = String(oIdx);
      btn.innerHTML = `
        <span class="opt-key">${LABELS[oIdx]}</span>
        <span class="opt-text">${escapeHtml(optText)}</span>
        <span class="opt-shortcut">${oIdx + 1}</span>
      `;
      btn.addEventListener('click', () => handleAnswer(oIdx, btn));
      grid.appendChild(btn);
    });

    if (autoAssist) {
      const buttons = Array.from(grid.querySelectorAll('.option-btn'));
      const wrongBtns = buttons.filter((b) => Number(b.dataset.index) !== q.answer);
      shuffle(wrongBtns).slice(0, 2).forEach((btn) => {
        btn.classList.add('eliminated');
        btn.disabled = true;
        const stamp = document.createElement('span');
        stamp.className = 'elim-stamp';
        stamp.textContent = '✗ 輔助排除';
        btn.appendChild(stamp);
      });
      state.scannerUsedThisQ = true;
    }

    updateScannerUI();
    el('clueModal').classList.add('active');
  }

  function handleScanner() {
    if (state.phase !== 'clue' || state.scannerLeft <= 0 || state.scannerUsedThisQ || state.lockedInput) return;
    const frag = state.fragmentCodes[state.activeClueIdx];
    const q = frag?.question;
    if (!q) return;
    const buttons = Array.from(el('clueOptionsGrid').querySelectorAll('.option-btn'));
    const wrongBtns = buttons.filter((b) => Number(b.dataset.index) !== q.answer);
    const toEliminate = shuffle(wrongBtns).slice(0, 2);

    state.scannerLeft -= 1;
    state.scannerUsedThisQ = true;
    sfx.unlock();
    sfx.playScanner();
    fx?.triggerScannerSweep();

    const bar = el('laserScanBar');
    bar.classList.remove('scanning');
    void bar.offsetWidth;
    bar.classList.add('scanning');

    toEliminate.forEach((btn) => {
      btn.classList.add('eliminated');
      btn.disabled = true;
      const stamp = document.createElement('span');
      stamp.className = 'elim-stamp';
      stamp.textContent = '✗ 已排除';
      btn.appendChild(stamp);
    });

    updateScannerUI();
  }

  function openRepairModalWithCooldown(yourAnsText, rightAnsText, explanation) {
    state.phase = 'repair';
    el('repairYourAns').textContent = yourAnsText;
    el('repairRightAns').textContent = rightAnsText;
    el('repairExplanation').textContent = explanation;

    const btn = el('confirmRepairBtn');
    clearInterval(state.repairCooldownTimer);
    let left = REPAIR_COOLDOWN_SEC;
    btn.disabled = true;
    btn.textContent = `⏳ 請閱讀漏洞解析（${left} 秒）…`;

    state.repairCooldownTimer = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(state.repairCooldownTimer);
        state.repairCooldownTimer = null;
        btn.disabled = false;
        btn.textContent = '⚡ 發射電擊震退喪屍・換新題重考';
      } else {
        btn.textContent = `⏳ 請閱讀漏洞解析（${left} 秒）…`;
      }
    }, 1000);

    el('repairModal').classList.add('active');
  }

  function openBreachQteModal(victimFrag, onEscaped) {
    state.phase = 'breach';
    state.breachTaps = 0;
    state.breachOnEscaped = onEscaped;

    const room = SECTOR_ROOMS[state.doorIndex] || SECTOR_ROOMS[0];
    el('breachZombieImg').src = room.frontZombie.src;
    el('breachPenaltyNote').textContent = victimFrag
      ? `💥 猛烈撞擊導致【${victimFrag.spec.icon} ${victimFrag.spec.name}】短路退回未解鎖！`
      : '💥 快連點高壓電擊掙脫喪屍！';
    el('breachChargeFill').style.width = '0%';
    el('breachTapCountText').textContent = `0 / ${BREACH_TAPS_NEEDED}`;
    el('btnBreachZap').textContent = `⚡ 連點發射高壓電擊掙脫！（還需 ${BREACH_TAPS_NEEDED} 次）`;
    el('breachQteModal').classList.add('active');
  }

  function handleBreachZapTap() {
    if (state.phase !== 'breach') return;
    sfx.unlock();
    sfx.playZap();
    state.breachTaps += 1;

    const img = el('breachZombieImg');
    img.classList.remove('qte-hit');
    void img.offsetWidth;
    img.classList.add('qte-hit');
    setTimeout(() => img.classList.remove('qte-hit'), 110);

    const pct = Math.min(100, (state.breachTaps / BREACH_TAPS_NEEDED) * 100);
    el('breachChargeFill').style.width = `${pct}%`;
    el('breachTapCountText').textContent = `${state.breachTaps} / ${BREACH_TAPS_NEEDED}`;

    const remain = BREACH_TAPS_NEEDED - state.breachTaps;
    if (remain > 0) {
      el('btnBreachZap').textContent = `⚡ 繼續連點電擊！（還需 ${remain} 次）`;
    } else {
      el('breachQteModal').classList.remove('active');
      state.ecgLevel = 1; // Regroup to CAUTION after breaking free
      updateECG();
      renderRoom();
      fx?.triggerLightningZap(22, 58, '#38bdf8');
      const cb = state.breachOnEscaped;
      state.breachOnEscaped = null;
      if (typeof cb === 'function') cb();
    }
  }

  function handleAnswer(selectedIdx, btnEl) {
    if (state.phase !== 'clue' || state.lockedInput) return;
    state.lockedInput = true;
    el('btnCloseClue').disabled = true;
    updateScannerUI();

    const frag = state.fragmentCodes[state.activeClueIdx];
    const q = frag.question;
    const buttons = Array.from(el('clueOptionsGrid').querySelectorAll('.option-btn'));
    buttons.forEach((b) => { b.disabled = true; });

    if (selectedIdx === q.answer) {
      btnEl.classList.add('correct');
      state.correctCount += 1;
      if (!frag.firstTryFailed && !frag.everScored) {
        state.firstTryCorrect += 1;
      }
      frag.everScored = true;
      frag.status = 'unlocked';
      const priorTier = getClearanceTier(state.maxStreak);
      state.streak += 1;
      state.maxStreak = Math.max(state.maxStreak, state.streak);

      let healed = false;
      if (state.ecgLevel > 0) {
        state.serumProgress += 1;
        if (state.serumProgress >= SERUM_NEEDED) {
          state.serumProgress = 0;
          state.ecgLevel = Math.max(0, state.ecgLevel - 1);
          healed = true;
        }
      }

      const fb = el('clueFeedbackBanner');
      fb.textContent = healed
        ? `🌿 綠草抗體血清生效！取得 [${frag.code}] 並震退喪屍，警戒下降一級！`
        : `✅ 破譯成功！取得防爆門密碼碎片 [${frag.code}]！`;
      fb.classList.remove('hidden');

      healed ? sfx.playHeal() : sfx.playCorrect(state.streak);
      updateECG();
      updateClearanceBadge();

      setTimeout(() => {
        el('clueModal').classList.remove('active');
        state.phase = 'room';
        renderRoom();

        const s = frag.spec;
        fx?.triggerCorrectBurst(s.left + s.width / 2, s.top + s.height / 2);

        window.HiveActors?.impact(true);
        sfx.tone(215,.26,'triangle',.12,0,49);
        checkAllCluesCollected();
        const promoted = priorTier !== getClearanceTier(state.maxStreak);
        dockFragment(frag, promoted);
        if (promoted) showBanner('權限提升 ▸ '+getClearanceTier(state.maxStreak).name+' ｜ 連對 '+state.streak+' 題', 'heal', 2100);
      }, 640);
    } else {
      btnEl.classList.add('wrong');
      if (buttons[q.answer]) buttons[q.answer].classList.add('correct');

      const missedQuestion = q;
      const yourAnsText = `${LABELS[selectedIdx]}. ${missedQuestion.options[selectedIdx]}`;
      const rightAnsText = `${LABELS[missedQuestion.answer]}. ${missedQuestion.options[missedQuestion.answer]}`;
      const wasDanger = state.ecgLevel >= 2;

      state.alertCount += 1;
      state.streak = 0;
      state.serumProgress = 0;
      frag.firstTryFailed = true;
      frag.attempts += 1;
      frag.status = 'locked'; // 答錯不給碎片！必須換新題答對！

      // 替換成同單元另一題新題目（排除本題與本房間目前使用中的題幹）
      const activeStems = new Set(state.fragmentCodes.map((f) => f.question?.question).filter(Boolean));
      activeStems.add(missedQuestion.question);
      frag.question = pullBackupQuestion(activeStems);

      state.wrongRecords.push({
        question: missedQuestion.question,
        options: missedQuestion.options,
        answer: missedQuestion.answer,
        yourAns: yourAnsText,
        rightAns: rightAnsText,
        explanation: missedQuestion.explanation
      });

      // DANGER 狀態再答錯 → 破防 QTE 並撞掉 1 個已解開的設備！
      let victimFrag = null;
      if (wasDanger) {
        state.breachCount += 1;
        const unlockedSlots = state.fragmentCodes.filter((f) => f.status === 'unlocked');
        if (unlockedSlots.length > 0) {
          victimFrag = unlockedSlots[unlockedSlots.length - 1];
          victimFrag.status = 'locked';
          victimFrag.attempts = 0;
          const excludeForVictim = new Set(state.fragmentCodes.map((f) => f.question?.question).filter(Boolean));
          victimFrag.question = pullBackupQuestion(excludeForVictim);
        }
      } else {
        state.ecgLevel = Math.min(2, state.ecgLevel + 1);
      }

      updateECG();
      updateClearanceBadge();
      sfx.tone(265,.19,'triangle',.075,0,165);

      setTimeout(() => {
        el('clueModal').classList.remove('active');
        renderRoom();

        const ambush = el('zombieAmbushLayer');
        ambush.classList.remove('active');
        void ambush.offsetWidth;
        ambush.classList.add('active');
        window.HiveActors?.impact(false);
        sfx.tone(185, .31, 'triangle', .16, .20, 46);
        sfx.tone(595, .16, 'triangle', .04, .21, 118);
        setTimeout(() => {
          sfx.playZombieBang();
          fx?.triggerZombieCrack();

          const alarm = el('alarmOverlay');
          alarm.classList.remove('flash');
          void alarm.offsetWidth;
          alarm.classList.add('flash');
          document.body.classList.add('shake-screen');
          setTimeout(() => document.body.classList.remove('shake-screen'), 360);
        }, 200);

        setTimeout(() => {
          ambush.classList.remove('active');
          if (wasDanger) {
            openBreachQteModal(victimFrag, () => {
              openRepairModalWithCooldown(yourAnsText, rightAnsText, missedQuestion.explanation);
            });
          } else {
            openRepairModalWithCooldown(yourAnsText, rightAnsText, missedQuestion.explanation);
          }
        }, 600);
      }, 360);
    }
  }

  function dockFragment(frag, promoted) {
    const iris = el('iris');
    const full = el('exitDoorHotspot').classList.contains('ready');
    const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches && iris.animate;
    sfx.playInsert(full, promoted, motion ? .42 : 0);
    if (!motion) return;
    const source = Array.from(el('roomHotspots').children).find((btn,i) =>
      !btn.hidden && state.fragmentCodes[i].spec === frag.spec);
    if (!source) return;
    const from = source.getBoundingClientRect();
    const to = iris.getBoundingClientRect();
    const dx = from.left + from.width/2 - to.left - to.width/2;
    const dy = from.top + from.height/2 - to.top - to.height/2;
    const chip = document.createElement('span');
    chip.className = 'cipher-chip';
    chip.textContent = frag.code;
    iris.append(chip);
    chip.animate([
      {transform:'translate('+dx+'px,'+dy+'px) scale(.65)'},
      {transform:'translate('+dx*.65+'px,'+(dy*.65-35)+'px) scale(1.2)', offset:.48},
      {transform:'scale(.35)'}
    ],420).onfinish = () => chip.remove();
    iris.querySelector('.blades').animate([{transform:'rotate(-60deg)'},{transform:'rotate(0)'}],{delay:420,duration:360,easing:'ease-out'});
    iris.querySelector('svg').animate([{transform:'scale(.84)'},{transform:'scale(1.13)'},{transform:'scale(1)'}],{delay:420,duration:320});
  }

  function checkAllCluesCollected() {
    const allDone = state.fragmentCodes.every((f) => f.status !== 'locked');
    const room = SECTOR_ROOMS[state.doorIndex];
    if (allDone) {
      setRadioStory(`「太棒了！密碼碎片全部集齊！快點擊發綠光的【${room.door.label}】解鎖逃離本區！」`);
      showBanner(`🔓 ${room.door.label} 已解鎖就緒，點擊進入解鎖機關！`, 'heal', 2800);
    } else {
      setRadioStory('「抗體脈衝擊退了喪屍！繼續點擊房間內其他發光設備搜查碎片！」');
    }
  }

  /* =========================================================================
   * 防爆門解鎖機關與雙開門轉場
   * ========================================================================= */
  function handleExitDoorClick() {
    if (state.phase !== 'room' || state.paused) return;
    const missing = state.fragmentCodes.filter((f) => f.status === 'locked').length;
    if (missing > 0) {
      sfx.unlock();
      sfx.playClick();
      showBanner(`🔒 門鎖尚未充電完成，還差 ${missing} 個密碼碎片！`, 'alert', 1900);
      triggerHintRadar();
      return;
    }
    openDoorUnlockGame(state.doorIndex);
  }

  function openDoorUnlockGame(doorIdx) {
    state.phase = 'unlock';
    const room = SECTOR_ROOMS[doorIdx] || SECTOR_ROOMS[0];
    const isFinal = doorIdx >= state.doorPlan.length - 1;

    el('unlockSectorTag').textContent = `${room.code} // UNLOCK READY`;
    el('unlockTitle').textContent = room.lockTitle;
    el('unlockHint').textContent = room.lockType === 'keypad'
      ? `依序點擊破譯出的 ${state.fragmentCodes.length} 位數電子密碼（可點擊或按鍵盤 1–9）`
      : room.lockHint;
    el('unlockStage').innerHTML = '';

    if (state.activeLockCleanup) { state.activeLockCleanup(); state.activeLockCleanup = null; }

    const onUnlocked = () => {
      if (state.activeLockCleanup) { state.activeLockCleanup(); state.activeLockCleanup = null; }
      el('unlockModal').classList.remove('active');
      playDoorTransition(
        isFinal ? 3 : doorIdx + 1,
        () => {
          if (isFinal) finishGame();
          else {
            state.doorStartGlobal += state.doorPlan[state.doorIndex] || 0;
            state.doorIndex += 1;
            setupDoorFragments();
            setRadioStory(SECTOR_ROOMS[state.doorIndex].intro);
          }
        },
        () => {
          if (!isFinal && state.phase === 'transition') {
            state.phase = 'room';
            showBanner(`🚪 進入 ${SECTOR_ROOMS[state.doorIndex].code} · ${SECTOR_ROOMS[state.doorIndex].name}`, 'normal', 2300);
          }
        }
      );
    };

    if (room.lockType === 'keypad') buildKeypadLock(onUnlocked);
    else if (room.lockType === 'lever') buildLeverLock(onUnlocked);
    else if (room.lockType === 'dial') buildDialLock(onUnlocked);
    else buildBiometricLock(onUnlocked);

    el('unlockModal').classList.add('active');
  }

  function playDoorTransition(nextIdx, callback, onOpen) {
    state.phase = 'transition';
    el('doorLeftNum').textContent = String(Math.min(4, nextIdx + 1)).padStart(2, '0');
    el('doorRightStatus').textContent = 'UNLOCKING...';
    const bd = el('blastDoors');
    bd.classList.add('active', 'closed');
    bd.classList.remove('unlocked');
    sfx.playDoorUnlock();

    setTimeout(() => {
      el('doorRightStatus').textContent = 'ACCESS GRANTED';
      bd.classList.add('unlocked');
      if (callback) callback();
    }, 520);
    setTimeout(() => {
      bd.classList.remove('closed');
      if (onOpen) onOpen();
    }, 980);
    setTimeout(() => bd.classList.remove('active', 'unlocked'), 1760);
  }

  function buildKeypadLock(onUnlocked) {
    const baseDigits = state.fragmentCodes.map((f) => f.digit);
    const targetCode = baseDigits;
    let step = 0, done = false;

    const targetRow = document.createElement('div');
    targetRow.className = 'keypad-target';
    const digitEls = targetCode.map((num) => {
      const d = document.createElement('div');
      d.className = 'kp-digit';
      d.textContent = String(num);
      targetRow.appendChild(d);
      return d;
    });

    const grid = document.createElement('div');
    grid.className = 'keypad-grid';
    const btns = [];
    const highlightNext = () => {
      btns.forEach((b) => b.classList.remove('glow-hint'));
      if (step < targetCode.length && btns[targetCode[step] - 1]) btns[targetCode[step] - 1].classList.add('glow-hint');
    };
    const pressDigit = (n) => {
      if (done) return;
      if (n === targetCode[step]) {
        sfx.tone(660 + step * 140, 0.09, 'triangle', 0.13);
        digitEls[step].classList.add('entered');
        step += 1;
        highlightNext();
        if (step === targetCode.length) { done = true; setTimeout(onUnlocked, 260); }
      } else {
        sfx.tone(180, 0.14, 'sawtooth', 0.12);
        digitEls.forEach((d) => { d.classList.remove('entered'); d.classList.add('error'); });
        setTimeout(() => digitEls.forEach((d) => d.classList.remove('error')), 260);
        step = 0;
        highlightNext();
      }
    };
    for (let n = 1; n <= 9; n++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kp-btn';
      btn.textContent = String(n);
      btn.addEventListener('click', () => pressDigit(n));
      btns.push(btn);
      grid.appendChild(btn);
    }
    const onKey = (e) => { if (!state.paused && /^[1-9]$/.test(e.key)) { e.preventDefault(); pressDigit(Number(e.key)); } };
    window.addEventListener('keydown', onKey);
    state.activeLockCleanup = () => window.removeEventListener('keydown', onKey);
    highlightNext();
    el('unlockStage').append(targetRow, grid);
  }

  function buildLeverLock(onUnlocked) {
    const psiEl = document.createElement('div');
    psiEl.className = 'lever-psi';
    psiEl.textContent = 'HYDRAULIC PRESSURE // 0%';
    const track = document.createElement('div');
    track.className = 'lever-track';
    track.innerHTML = `<div class="lever-fill" id="leverFill"></div><div class="lever-label">向右拖曳釋放安全栓 ➔➔➔</div><div class="lever-knob" id="leverKnob">➔</div>`;
    const hint = document.createElement('div');
    hint.className = 'lever-a11y-hint';
    hint.textContent = '提示：iPad 請單指拖曳紅桿到底；電腦亦可連按方向鍵 →';
    el('unlockStage').append(psiEl, track, hint);

    const fill = track.querySelector('#leverFill');
    const knob = track.querySelector('#leverKnob');
    let dragging = false, done = false, startX = 0, currentPct = 0;
    const getMaxX = () => Math.max(10, track.clientWidth - knob.clientWidth - 14);
    const applyPct = (pct) => {
      currentPct = Math.max(0, Math.min(100, pct));
      knob.style.transform = `translateX(${(currentPct / 100) * getMaxX()}px)`;
      fill.style.width = `${Math.min(100, currentPct + 12)}%`;
      psiEl.textContent = `HYDRAULIC PRESSURE // ${Math.round(currentPct)}%`;
      if (currentPct >= 88 && !done) {
        done = true; dragging = false;
        psiEl.textContent = 'AIRLOCK SEAL RELEASED // 100%';
        psiEl.style.color = '#6ee7b7';
        sfx.playCorrect(3);
        setTimeout(onUnlocked, 250);
      }
    };
    knob.addEventListener('pointerdown', (e) => { if (done) return; dragging = true; startX = e.clientX - (currentPct / 100) * getMaxX(); knob.setPointerCapture(e.pointerId); sfx.playClick(); });
    knob.addEventListener('pointermove', (e) => { if (dragging && !done) applyPct(((e.clientX - startX) / getMaxX()) * 100); });
    const reset = () => { if (dragging && !done) { dragging = false; applyPct(0); } };
    knob.addEventListener('pointerup', reset);
    knob.addEventListener('pointercancel', reset);
    const onKey = (e) => { if (!done && !state.paused && e.key === 'ArrowRight') { e.preventDefault(); applyPct(currentPct + 25); } };
    window.addEventListener('keydown', onKey);
    state.activeLockCleanup = () => window.removeEventListener('keydown', onKey);
  }

  function buildDialLock(onUnlocked) {
    const arena = document.createElement('div');
    arena.className = 'dial-arena';
    const picks = [90, 180, 270];
    const angles = [picks[Math.floor(Math.random() * 3)], picks[Math.floor(Math.random() * 3)], picks[Math.floor(Math.random() * 3)]];
    let solved = false;
    angles.forEach((deg, idx) => {
      const unit = document.createElement('div');
      unit.className = 'dial-unit';
      unit.innerHTML = `<div class="dial-pointer">▼</div>`;
      const wheel = document.createElement('button');
      wheel.type = 'button';
      wheel.className = 'dial-wheel';
      wheel.style.transform = `rotate(${deg}deg)`;
      const label = document.createElement('span');
      label.className = 'dial-label';
      label.textContent = `LOCK 0${idx + 1}`;
      wheel.addEventListener('click', () => {
        if (solved) return;
        angles[idx] += 90;
        wheel.style.transform = `rotate(${angles[idx]}deg)`;
        const ok = angles[idx] % 360 === 0;
        wheel.classList.toggle('aligned', ok);
        label.classList.toggle('aligned', ok);
        sfx.tone(ok ? 880 : 420, 0.08, 'triangle', 0.12);
        if (angles.every((a) => a % 360 === 0)) { solved = true; sfx.playCorrect(4); setTimeout(onUnlocked, 300); }
      });
      unit.append(wheel, label);
      arena.appendChild(unit);
    });
    el('unlockStage').appendChild(arena);
  }

  function buildBiometricLock(onUnlocked) {
    const wrap = document.createElement('div');
    wrap.className = 'bio-hold-wrap';
    wrap.innerHTML = `
      <button type="button" class="bio-pad" id="bioPad"><span class="bio-pad-laser"></span>
        <svg class="bio-ring-svg" viewBox="0 0 158 158"><circle class="bio-ring-bg" cx="79" cy="79" r="68"></circle><circle class="bio-ring-fill" id="bioRingFill" cx="79" cy="79" r="68"></circle></svg>
        <span class="bio-finger-icon">🧬</span>
      </button>
      <div class="bio-percent" id="bioPercent">按住辨識：0%</div>
    `;
    el('unlockStage').appendChild(wrap);
    const pad = wrap.querySelector('#bioPad');
    const ring = wrap.querySelector('#bioRingFill');
    const pctEl = wrap.querySelector('#bioPercent');
    const C = 427, dur = 1350;
    let holding = false, done = false, startTime = 0, rafId = null;
    const tick = (now) => {
      if (!holding || done) return;
      const p = Math.min(1, (now - startTime) / dur);
      ring.style.strokeDashoffset = String(C * (1 - p));
      pctEl.textContent = `生物辨識授權中：${Math.round(p * 100)}%`;
      if (p >= 1) { done = true; holding = false; pad.classList.remove('scanning'); pctEl.textContent = 'AUTHORIZATION CONFIRMED // 100%'; pctEl.style.color = '#6ee7b7'; sfx.playCorrect(5); setTimeout(onUnlocked, 280); return; }
      rafId = requestAnimationFrame(tick);
    };
    const startHold = (e) => { if (e?.cancelable) e.preventDefault(); if (done || holding) return; holding = true; startTime = performance.now(); pad.classList.add('scanning'); sfx.tone(360, 0.3, 'sine', 0.1, 0, 720); rafId = requestAnimationFrame(tick); };
    const stopHold = () => { if (done) return; holding = false; pad.classList.remove('scanning'); if (rafId) cancelAnimationFrame(rafId); ring.style.strokeDashoffset = String(C); pctEl.textContent = '按住辨識：0%'; };
    pad.addEventListener('pointerdown', startHold);
    pad.addEventListener('pointerup', stopHold);
    pad.addEventListener('pointerleave', stopHold);
    pad.addEventListener('pointercancel', stopHold);
    const kd = (e) => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !state.paused) startHold(e); };
    const ku = (e) => { if (e.code === 'Space' || e.code === 'Enter') stopHold(); };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    state.activeLockCleanup = () => { if (rafId) cancelAnimationFrame(rafId); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }

  /* =========================================================================
   * 戰報、結算與事件綁定
   * ========================================================================= */
  function populateReportModal(showReplay = false) {
    const total = Math.max(1, state.totalTargetCount || state.questions.length);
    const acc = Math.round((state.firstTryCorrect / total) * 100);
    const tier = getClearanceTier(state.maxStreak);
    let rank = 'B';
    if (acc === 100) rank = 'SS';
    else if (acc >= 85) rank = 'S';
    else if (acc >= 70) rank = 'A';

    el('reportStatsGrid').innerHTML = `
      <div class="rep-stat"><span>任務評級</span><strong>${rank} 級</strong></div>
      <div class="rep-stat"><span>首答準確率</span><strong>${acc}%</strong></div>
      <div class="rep-stat"><span>喪屍撲擊警報</span><strong>${state.alertCount} 次</strong></div>
      <div class="rep-stat"><span>破防掙脫</span><strong>${state.breachCount} 次</strong></div>
      <div class="rep-stat"><span>首答通過 / 題數</span><strong>${state.firstTryCorrect} / ${total}</strong></div>
      <div class="rep-stat"><span>最高連勝</span><strong>${state.maxStreak}</strong></div>
      <div class="rep-stat"><span>最高權限</span><strong>${tier.icon} ${tier.name}</strong></div>
      <div class="rep-stat"><span>通關狀態</span><strong>${state.finished ? '✅ 已逃脫' : '進行中'}</strong></div>
    `;
    const list = el('reportMistakesList');
    if (state.wrongRecords.length === 0) {
      list.innerHTML = `<div class="mistake-empty">🛡️ 本次行動零警報失誤，成功無傷甩開喪屍逃離蜂巢！</div>`;
    } else {
      list.innerHTML = state.wrongRecords.map((m, i) => `
        <div class="mistake-card">
          <strong>${i + 1}. ${escapeHtml(m.question)}</strong>
          <div class="m-ans">✅ 正確金鑰：${escapeHtml(m.rightAns)}（你選：${escapeHtml(m.yourAns)}）</div>
          <div class="m-exp">解析：${escapeHtml(m.explanation)}</div>
        </div>
      `).join('');
    }
    el('btnReplayFromReport').classList.toggle('hidden', !showReplay);
  }

  function finishGame() {
    state.phase = 'finished';
    state.finished = true;
    document.body.classList.remove('in-danger-pulse');
    clearInterval(state.repairCooldownTimer);
    fx?.stopLoop();
    window.HiveActors?.stop();
    clearTimeout(sfx.pulseTimer);
    sfx.playVictory();

    const total = Math.max(1, state.totalTargetCount || state.questions.length);
    const acc = Math.round((state.firstTryCorrect / total) * 100);
    const tier = getClearanceTier(state.maxStreak);
    const durationStr = formatDuration(Date.now() - state.startTimeMs - state.pausedAccumMs);
    const keywords = Array.from(new Set(state.wrongRecords.map((m) => m.options[m.answer]).filter(Boolean))).slice(0, 5);
    populateReportModal(true);

    if (typeof window.showScoreSubmitModal === 'function') {
      window.showScoreSubmitModal({
        theme: 'scifi',
        gameIcon: '🧪',
        gameTitle: GAME_TITLE,
        gameId: GAME_ID,
        score: acc,
        scoreDisplay: `${acc} 分（${tier.icon} ${tier.name} · 警報 ${state.alertCount} 次）`,
        duration: durationStr,
        accuracy: `${state.firstTryCorrect}/${total} (${acc}%)`,
        errorCount: state.wrongRecords.length,
        keywords,
        onBonusChallenge: () => { el('reportModal').classList.remove('active'); startGame({ bonus: true }); },
        onRetry: () => { el('reportModal').classList.remove('active'); startGame({ bonus: false }); }
      });
    } else {
      el('reportModal').classList.add('active');
    }
  }

  function togglePause() {
    if (!state.started || state.finished || state.phase === 'unlock' || state.phase === 'transition') return;
    state.paused = !state.paused;
    sfx.syncLevel();
    fx?.setPaused(state.paused);
    el('zombieStageLayer').classList.toggle('frozen', state.paused);
    if (state.paused) {
      state.pauseStartMs = Date.now();
      el('teacherPauseModal').classList.add('active');
    } else {
      if (state.pauseStartMs) { state.pausedAccumMs += Date.now() - state.pauseStartMs; state.pauseStartMs = 0; }
      el('teacherPauseModal').classList.remove('active');
    }
  }

  function bindEvents() {
    // 指標 UV 手電筒追蹤
    const sceneEl = el('escapeScene');
    sceneEl.addEventListener('pointermove', (e) => {
      const r = sceneEl.getBoundingClientRect();
      fx?.setPointer((e.clientX - r.left) / Math.max(1, r.width), (e.clientY - r.top) / Math.max(1, r.height), true);
    });
    sceneEl.addEventListener('pointerleave', () => fx?.setPointer(0.5, 0.5, false));

    // 喪屍直接點擊互動彩蛋
    el('zombieFront').addEventListener('click', () => clickZombieEasterEgg(el('zombieFront')));
    el('zombieBack').addEventListener('click', () => clickZombieEasterEgg(el('zombieBack')));

    // 防爆門出口點擊
    el('exitDoorHotspot').addEventListener('click', handleExitDoorClick);

    // 提示雷達
    el('btnHintRadar').addEventListener('click', triggerHintRadar);

    // 簡報題數選擇
    document.querySelectorAll('#countPills .count-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        sfx.unlock(); sfx.playClick();
        targetQCount = clampCount(pill.dataset.count);
        syncCountControlsUI();
      });
    });
    el('briefingUnitSelect').addEventListener('change', (e) => {
      currentUnitFile = e.target.value;
      el('unitSelect').value = currentUnitFile;
      const found = manifestUnits.find((u) => u.file === currentUnitFile);
      currentUnitTitle = found ? found.label : cleanTitle(currentUnitFile);
    });
    el('unitSelect').addEventListener('change', (e) => {
      if (isLockedDispatch) return;
      currentUnitFile = e.target.value;
      el('briefingUnitSelect').value = currentUnitFile;
      const found = manifestUnits.find((u) => u.file === currentUnitFile);
      currentUnitTitle = found ? found.label : cleanTitle(currentUnitFile);
      if (state.started && !state.finished) startGame({ bonus: false });
    });
    el('qCountSelect').addEventListener('change', (e) => {
      if (isLockedDispatch) return;
      if (e.target.value === 'custom') { el('customQCountInput').classList.remove('hidden'); targetQCount = clampCount(el('customQCountInput').value); }
      else { targetQCount = clampCount(e.target.value); syncCountControlsUI(); if (state.started && !state.finished) startGame({ bonus: false }); }
    });
    el('customQCountInput').addEventListener('change', (e) => {
      if (isLockedDispatch) return;
      targetQCount = clampCount(e.target.value); syncCountControlsUI();
      if (state.started && !state.finished) startGame({ bonus: false });
    });

    el('btnLaunchGame').addEventListener('click', () => {
      el('briefingModal').classList.remove('active');
      el('btnCloseBriefing').classList.remove('hidden');
      startGame({ bonus: false });
    });
    el('btnCloseBriefing').addEventListener('click', () => el('briefingModal').classList.remove('active'));

    // 暫時關閉線索彈窗回到房間
    el('btnCloseClue').addEventListener('click', () => {
      if (state.lockedInput) return;
      el('clueModal').classList.remove('active');
      state.phase = 'room';
    });

    el('modalScannerBtn').addEventListener('click', handleScanner);

    el('confirmRepairBtn').addEventListener('click', () => {
      if (el('confirmRepairBtn').disabled) return;
      sfx.unlock();
      sfx.playWeld();
      el('repairModal').classList.remove('active');
      state.phase = 'room';
      fx?.triggerLightningZap(20, 62, '#38bdf8');
      window.HiveActors?.impact(true);
      const zf = el('zombieFront');
      zf.classList.add('zapped');
      setTimeout(() => zf.classList.remove('zapped'), 450);
      setRadioStory('「電擊暫時壓制喪屍！剛剛那台設備已重新加密換成新題目，點開再挑戰一次！」');
    });

    el('btnBreachZap').addEventListener('click', handleBreachZapTap);

    el('btnHelp').addEventListener('click', () => {
      el('btnCloseBriefing').classList.toggle('hidden', !state.started);
      el('briefingModal').classList.add('active');
    });
    el('btnReport').addEventListener('click', () => { populateReportModal(state.finished); el('reportModal').classList.add('active'); });
    el('btnCloseReport').addEventListener('click', () => el('reportModal').classList.remove('active'));
    el('btnReplayFromReport').addEventListener('click', () => { el('reportModal').classList.remove('active'); startGame({ bonus: false }); });
    el('btnPause').addEventListener('click', togglePause);
    el('btnResumeGame').addEventListener('click', togglePause);
    el('btnSound').addEventListener('click', () => {
      sfx.unlock(); sfx.toggle();
      el('btnSound').textContent = sfx.muted ? '🔇' : '🔊';
      if (!sfx.muted) sfx.playClick();
    });

    window.addEventListener('keydown', (e) => {
      if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
      if (e.repeat) return;
      if (state.phase === 'breach' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault(); handleBreachZapTap(); return;
      }
      if (e.code === 'Space' && state.started && !state.finished && state.phase !== 'unlock' && state.phase !== 'transition' && state.phase !== 'repair') {
        e.preventDefault(); togglePause(); return;
      }
      if (state.paused || state.phase !== 'clue' || state.lockedInput) return;
      const key = String(e.key || '').toLowerCase();
      if (key === 's') { handleScanner(); return; }
      const idx = KEY_TO_IDX[key];
      if (idx !== undefined) {
        const btn = el('clueOptionsGrid').querySelector(`.option-btn[data-index="${idx}"]`);
        if (btn && !btn.disabled && !btn.classList.contains('eliminated')) btn.click();
      }
    });
  }

  window.addEventListener('biogame:start', async (e) => {
    const detail = (e && e.detail) ? e.detail : {};
    if (detail.isTeacherPreview) {
      el('studentBadge').textContent = '👩‍🏫 教師預覽模式（自由選題・不登錄成績）';
      document.body.classList.add('has-preview-banner');
      setTimeout(() => {
        const banner = document.getElementById('bgsTeacherPreviewBanner');
        if (banner) {
          banner.querySelector('button')?.addEventListener('click', () => document.body.classList.remove('has-preview-banner'), { once: true });
        }
      }, 200);
    } else if (detail.name) {
      const clsDisp = String(detail.class || '').replace(/^七([甲乙丙])$/, '7$1');
      el('studentBadge').textContent = `🎒 ${clsDisp} · ${detail.seat} ${detail.name}`;
    }
    if (!urlUnit && detail.unit && detail.unit !== currentUnitFile) currentUnitFile = detail.unit;
    await loadManifestUnits();
    syncCountControlsUI();
    el('briefingModal').classList.add('active');
  });

  window.addEventListener('DOMContentLoaded', async () => {
    fx = new window.BioHiveFX(el('fxCanvas'));
    bindEvents();
    await loadManifestUnits();
    syncCountControlsUI();
  });
})();

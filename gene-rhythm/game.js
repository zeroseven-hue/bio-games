/**
 * 基因節奏大師：雙股螺旋電音舞台 — 核心遊戲流程引擎 (game.js)
 * 遵循專案 01（大廳一 bio-games）共用題庫與外殼沙盒隔離標準：
 *  - 動態載入 ../questions/manifest.json ＋ 25 題內建遺傳／細胞／生理備援題庫
 *  - 支援 ?unit= / ?file= / ?qcount= / ?timer=off / ?preview=teacher / ?student=1
 *  - 接聽 biogame:start 唯一入口（開局前完全凍結），完賽呼叫 showScoreSubmitModal
 *  - 循環節拍音浪（讀題零逼迫）＋ PERFECT / GREAT / BEAT SNAP 雙模判定
 *  - 四層動態 Web Audio 合成電音 ＋ 連對 3 題狂熱演奏潮 ＋ 基因音場增幅器三選一
 *  - 空白鍵教師一鍵緊急暫停、DNA 修復酶解析鷹架、完賽錯題安可重奏覆盤
 */
(function () {
  'use strict';

  const GAME_TITLE = '🎹 基因節奏大師：雙股螺旋電音舞台';
  const GAME_ID = 'gene-rhythm';
  const QUESTION_TIME_NORMAL = 28;
  const QUESTION_TIME_SLOW = 38;
  const QUICK_SNAP_SEC = 8;
  const FEVER_DURATION_SEC = 4.5;
  const DEFAULT_Q_COUNT = 10;
  const LABELS = ['A', 'B', 'C', 'D'];
  const KEY_HINTS = ['D', 'F', 'J', 'K'];
  const KEY_TO_LANE = { d: 0, f: 1, j: 2, k: 3, '1': 0, '2': 1, '3': 2, '4': 3 };

  function extractOptionKeywords(options) {
    if (!Array.isArray(options) || options.length === 0) return [];
    const cleaned = options.map((o) => String(o || '').replace(/\s+/g, '').trim());
    const MAX_LEN = 8;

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

    const negRe = /(不|無|未|非|缺乏|沒有|唯一|僅|只|減半|增加|減少)/;
    const numRe = /(\d+[條對%℃°nN/×xX]*|DNA|RNA|ATP|XX|XY|AA|Aa|aa|pH)/;

    const smartTrim = (str, maxLen = MAX_LEN) => {
      const s = String(str || '').replace(/^[，。、；：,.;:]+|[，。、；：,.;:]+$/g, '');
      return s.length <= maxLen ? s : s.slice(0, maxLen - 1) + '…';
    };

    const labels = cleaned.map((raw, idx) => {
      if (raw.length <= MAX_LEN) return raw;
      const quoteMatch = raw.match(/[「『]([^」』]{2,7})[」』]/);
      if (quoteMatch && !cleaned.every((o) => o.includes(quoteMatch[0]))) return quoteMatch[1];

      let core = raw;
      if (sharedPre.length >= 3 && !negRe.test(sharedPre.slice(-2))) core = core.slice(sharedPre.length);
      if (sharedSuf.length >= 3 && core.length - sharedSuf.length >= 3) core = core.slice(0, core.length - sharedSuf.length);
      if (core.length < 2) core = raw;

      const clauses = core.split(/[，。；、！？,.;!?]/).map((c) => c.trim()).filter((c) => c.length >= 2);
      if (clauses.length > 1) {
        let best = clauses[0];
        let bestScore = -1;
        for (const cl of clauses) {
          let sc = 0;
          if (negRe.test(cl)) sc += 5;
          if (numRe.test(cl)) sc += 4;
          const dupCount = cleaned.filter((o, j) => j !== idx && o.includes(cl)).length;
          sc += (3 - dupCount) * 3;
          if (cl.length >= 2 && cl.length <= MAX_LEN) sc += 2;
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

  // 25 題國中生物精選核心題庫（FAST_DEFAULT / 離線備援）
  const FAST_BIOLOGY_QUESTIONS = [
    { question: '人類體細胞中共有幾條染色體？', options: ['46 條', '23 條', '44 條', '92 條'], answer: 0, difficulty: '易', explanation: '人類體細胞含有 23 對，共 46 條染色體（44 條體染色體＋2 條性染色體）。' },
    { question: '哪一種細胞分裂會使染色體數目減半，用來產生配子？', options: ['減數分裂', '細胞分裂', '出芽生殖', '斷裂生殖'], answer: 0, difficulty: '易', explanation: '減數分裂經一次複製、兩次分裂，使配子染色體數目減半以維持物種恆定。' },
    { question: '控制生物性狀的基本遺傳單位稱為？', options: ['基因', '細胞質', '核膜', '胺基酸'], answer: 0, difficulty: '易', explanation: '基因位於染色體的 DNA 上，是決定生物特定性狀的基本遺傳單位。' },
    { question: '正常人類男性的性染色體組合為？', options: ['XY', 'XX', 'YY', 'XO'], answer: 0, difficulty: '易', explanation: '男性性染色體為 XY，女性為 XX；生男生女由精子攜帶 X 或 Y 決定。' },
    { question: '若捲舌(R)對不捲舌(r)為顯性，基因型 Rr 的表現型為何？', options: ['捲舌', '不捲舌', '半捲舌', '無法判斷'], answer: 0, difficulty: '易', explanation: '只要含有一個顯性等位基因 R，就會表現出顯性性狀（捲舌）。' },
    { question: '基因型 Aa × Aa 雜交，子代出現隱性性狀(aa)的機率為？', options: ['1/4（25%）', '1/2（50%）', '3/4（75%）', '100%'], answer: 0, difficulty: '中', explanation: 'Aa × Aa 棋盤方格結果為 AA : Aa : aa = 1 : 2 : 1，故 aa 機率為 1/4（25%）。' },
    { question: '父母血型為 A 型(Iᴬi)與 B 型(Iᴮi)，子代可能出現哪種血型？', options: ['四種血型皆有可能', '只有 A 與 B 型', '只有 AB 型', '不可能出現 O 型'], answer: 0, difficulty: '中', explanation: 'Iᴬi × Iᴮi 可產生 IᴬIᴮ(AB)、Iᴬi(A)、Iᴮi(B)、ii(O)，四種血型皆有可能！' },
    { question: '下列哪一項屬於「無性生殖」？', options: ['落地生根葉緣長新芽', '豌豆開花結果', '鮭魚產卵受精', '人類胎生'], answer: 0, difficulty: '易', explanation: '無性生殖不需經過配子結合，落地生根的營養器官繁殖屬於無性生殖。' },
    { question: '關於「突變」的敘述，下列何者正確？', options: ['紫外線或 X 光會提高機率', '突變全部都是有害的', '體細胞突變必遺傳給子代', '突變只會發生在動物身上'], answer: 0, difficulty: '中', explanation: '物理性（紫外線、X光）與化學性因子皆可能誘發突變；僅生殖細胞突變會遺傳。' },
    { question: '將人類製造胰島素的基因轉殖入細菌生產胰島素，是應用何種技術？', options: ['基因轉殖技術', '組織培養', '人工授粉', '單細胞複製'], answer: 0, difficulty: '易', explanation: '將外源基因植入另一生物體內並使其表現特定蛋白質，即為基因轉殖技術。' },
    { question: '被稱為「遺傳學之父」，並以豌豆進行遺傳實驗的科學家是？', options: ['孟德爾', '達爾文', '虎克', '巴斯德'], answer: 0, difficulty: '易', explanation: '孟德爾透過豌豆雜交實驗提出顯性、隱性與遺傳因子分離律。' },
    { question: 'DNA 分子的立體結構呈現什麼形狀？', options: ['雙股螺旋', '單股直線', '環狀球體', '三角錐狀'], answer: 0, difficulty: '易', explanation: 'DNA（去氧核糖核酸）由兩條長鏈纏繞成經典的雙股螺旋結構。' },
    { question: '細胞內進行呼吸作用、產生能量（ATP）的主要胞器是？', options: ['粒線體', '葉綠體', '液泡', '細胞壁'], answer: 0, difficulty: '易', explanation: '粒線體被稱為細胞發電廠，能分解養分釋放能量供生命活動使用。' },
    { question: '植物細胞特有，位於最外層負責支撐與保護的構造是？', options: ['細胞壁', '細胞膜', '細胞核', '核糖體'], answer: 0, difficulty: '易', explanation: '細胞壁主要由纖維素構成，是植物細胞特有且具支撐保護功能的構造。' },
    { question: '將紅血球放入「濃食鹽水」中會發生什麼變化？', options: ['失水萎縮', '吸水破裂', '維持不變', '進行分裂'], answer: 0, difficulty: '中', explanation: '濃食鹽水濃度高於細胞質，水分經滲透作用往外流失導致細胞萎縮。' },
    { question: '複式顯微鏡觀察字母「b」時，視野中看到的影像會是什麼？', options: ['q', 'd', 'p', 'b'], answer: 0, difficulty: '易', explanation: '複式顯微鏡成像上下顛倒、左右相反，旋轉 180° 即為 q。' },
    { question: '酵素（酶）的化學成分主要屬於哪一類養分？', options: ['蛋白質', '醣類', '脂質', '維生素'], answer: 0, difficulty: '易', explanation: '絕大多數酵素由蛋白質構成，高溫會使其變性而失去催化活性。' },
    { question: '人體心臟四個腔室中，肌肉壁最厚、壓送充氧血至全身的是？', options: ['左心室', '右心室', '左心房', '右心房'], answer: 0, difficulty: '中', explanation: '左心室須將血液打入主動脈並流遍全身，因此心肌壁最厚。' },
    { question: '防止靜脈內血液逆流，確保單向流回心臟的構造是？', options: ['瓣膜', '絨毛', '氣孔', '纖毛'], answer: 0, difficulty: '易', explanation: '靜脈與心臟內部皆有瓣膜，能有效防止血液倒流。' },
    { question: '「手碰到熱鍋立刻縮回」的反射動作，控制中樞位於？', options: ['脊髓', '大腦', '小腦', '腦幹'], answer: 0, difficulty: '易', explanation: '四肢反射動作由脊髓直接下令完成，能以最快速度避開危險。' },
    { question: '維持人體呼吸、心跳與吞嚥等基本生命現象的中樞位於？', options: ['腦幹', '大腦', '小腦', '脊髓'], answer: 0, difficulty: '易', explanation: '腦幹被稱為生命中樞，掌控呼吸、心跳與血壓等重要反射。' },
    { question: '當人體血糖過高時，胰島會分泌哪一種激素來降低血糖？', options: ['胰島素', '升糖素', '腎上腺素', '甲狀腺素'], answer: 0, difficulty: '易', explanation: '胰島素促進細胞吸收葡萄糖並轉存肝糖，使血糖降回正常範圍。' },
    { question: '植物體內負責將根部吸收的水分向上運輸的構造是？', options: ['木質部', '韌皮部', '氣孔', '形成層'], answer: 0, difficulty: '易', explanation: '木質部由下往上單向運輸水分與礦物質；韌皮部雙向運輸養分。' },
    { question: '人體呼吸時，氣體在肺泡與微血管間交換的原理是？', options: ['擴散作用', '滲透作用', '主動運輸', '酵素催化'], answer: 0, difficulty: '易', explanation: '氧氣與二氧化碳皆由高濃度往低濃度進行自然擴散。' },
    { question: '人體排出代謝廢物「尿素」最主要的器官是？', options: ['腎臟', '肝臟', '肺臟', '心臟'], answer: 0, difficulty: '易', explanation: '肝臟將氨轉為尿素，再由腎臟過濾形成尿液排出體外。' }
  ];

  const AMP_CATALOG = [
    { id: 'shield', icon: '🛡️', name: '轉錄修復護盾', tag: '防護流', desc: '立即獲得 1 層轉錄修復護盾，抵擋一次誤擊失諧（不重置連擊）！' },
    { id: 'focus', icon: '⏳', name: '髓鞘節拍凝神', tag: '控拍流', desc: '立即補充 2 次慢動作節拍凝神，從容鎖定 PERFECT 水晶縮圈！' },
    { id: 'window', icon: '🎯', name: '共鳴判定擴幅', tag: '準度流', desc: '永久微幅放寬 PERFECT 與 GREAT 判定範圍，連擊手感更絲滑！' },
    { id: 'overtone', icon: '⚡', name: '粒線體超頻倍音', tag: '衝榜流', desc: '所有正確敲擊與狂熱連打積分永久 +20%，加速衝破 SS 級！' }
  ];

  // 四層動態 Web Audio 合成電音引擎（無外部 MP3 阻塞）
  class RhythmSynthAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.bpm = 126;
      this.timerId = null;
      this.step = 0;
      this.phase = 'idle'; // 'idle' | 'play' | 'fever'
      this.combo = 0;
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

    setState(phase, combo = 0) {
      this.phase = phase;
      this.combo = combo;
    }

    startLoop() {
      this.unlock();
      this.stopLoop();
      this.step = 0;
      const stepMs = (60 / this.bpm / 2) * 1000;
      this.timerId = setInterval(() => this.tick(), stepMs);
    }

    stopLoop() {
      if (this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
    }

    tone(freq, endFreq, dur, type = 'sine', vol = 0.08, delay = 0) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    tick() {
      if (this.muted || !this.ctx || this.phase === 'idle') return;
      const s = this.step % 16;

      // Layer 1: Clean soft pulse kick & light hi-hat tick
      if (s % 4 === 0) this.tone(132, 42, 0.11, 'sine', this.phase === 'fever' ? 0.11 : 0.07);
      if (s % 2 === 1) this.tone(4200, 1800, 0.022, 'triangle', 0.018);

      // Layer 2 (Combo >= 2 or Fever): Warm bassline
      if (this.combo >= 2 || this.phase === 'fever') {
        const bass = [110, 110, 130.8, 146.8, 110, 110, 164.8, 146.8];
        if (s % 2 === 0) this.tone(bass[(s / 2) % bass.length], bass[(s / 2) % bass.length] * 0.98, 0.14, 'triangle', 0.055);
      }

      // Layer 3 (Combo >= 4 or Fever): Crystal pentatonic arp
      if (this.combo >= 4 || this.phase === 'fever') {
        const arp = [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 587.33, 659.25];
        if (this.phase === 'fever' || s % 2 === 0) {
          this.tone(arp[s % arp.length], arp[s % arp.length], 0.1, 'sine', this.phase === 'fever' ? 0.05 : 0.032);
        }
      }

      this.step += 1;
    }

    playHit(rank, combo = 1) {
      const pitchBoost = Math.min(1.25, 1 + Math.floor(combo / 3) * 0.04);
      const chord = rank === 'PERFECT'
        ? [587.33, 880, 1174.66]
        : rank === 'GREAT'
          ? [523.25, 783.99]
          : [440, 659.25];
      chord.forEach((f, i) => this.tone(f * pitchBoost, f * pitchBoost * 1.01, 0.18, 'triangle', 0.10, i * 0.028));
    }

    playFeverNote(idx) {
      const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
      const f = scale[idx % scale.length];
      this.tone(f, f * 1.02, 0.14, 'triangle', 0.11);
      this.tone(f * 2, f * 2, 0.08, 'sine', 0.045, 0.02);
    }

    playWrong(shielded) {
      if (shielded) {
        this.tone(540, 880, 0.18, 'sine', 0.11);
      } else {
        this.tone(240, 96, 0.24, 'sawtooth', 0.09);
        this.tone(180, 74, 0.26, 'triangle', 0.10, 0.05);
      }
    }

    playFocus() {
      [783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, f * 0.94, 0.2, 'sine', 0.08, i * 0.04));
    }

    playVictory() {
      [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5].forEach((f, i) => this.tone(f, f, 0.22, 'triangle', 0.11, i * 0.07));
    }
  }

  // URL 參數解析
  const urlParams = new URLSearchParams(window.location.search);
  const urlUnit = urlParams.get('unit') || urlParams.get('file') || '';
  const urlQCount = parseInt(urlParams.get('qcount') || '', 10);
  const isTeacherPreview = urlParams.get('preview') === 'teacher' && urlParams.get('student') !== '1';
  const isLockedDispatch = !isTeacherPreview && (!!urlUnit || urlParams.get('student') === '1');
  const timerOff = urlParams.get('timer') === 'off';

  const sfx = new RhythmSynthAudio();
  const el = (id) => document.getElementById(id);

  let renderer = null;
  const outfits = [
    ['霓虹原聲','初登舞台','art/dj.webp'],
    ['萌芽研究員','首次答對生物題','art/leaf.webp'],
    ['星際巡演','單局答對 3 題','art/orbit.webp'],
    ['烈焰節拍','一次狂熱擊中 3 拍','art/fire.webp'],
    ['金冠大師','單局答對 8 題','art/king.webp']
  ];
  let wardrobeKey, earnedTimer;
  let collection = {owned:[0], selected:-1};
  function saveWardrobe(){
    if (!wardrobeKey) return;
    try { localStorage.setItem(wardrobeKey, JSON.stringify(collection)); }
    catch { wardrobeKey = null; }
  }
  function restoreWardrobe(detail){
    const id = detail.isTeacherPreview ? 'preview' :
      detail.class && detail.seat != null ? JSON.stringify([detail.class,detail.seat]) : null;
    wardrobeKey = id && 'gene-rhythm:closet:v1:' + id;
    collection = {owned:[0], selected:-1};
    try {
      const data = wardrobeKey && JSON.parse(localStorage.getItem(wardrobeKey));
      if (Array.isArray(data?.owned)) {
        collection.owned = outfits.map((_,i)=>i).filter(i => !i || data.owned.includes(i));
        if (collection.owned.includes(data.selected)) collection.selected = data.selected;
      }
    } catch { wardrobeKey = null; }
    wearSuit();
  }
  function wearSuit(){
    const {owned,selected} = collection;
    const index = selected < 0 ? Math.max(...owned) : selected;
    const src = outfits[index][2];
    document.querySelectorAll('.brand-avatar,.briefing-emblem,.enzyme-avatar img').forEach(img=>img.src=src);
    if (renderer) renderer.dj.src = src;
    document.querySelectorAll('.closetOpen').forEach(b=>b.textContent =
      '✦　造型收藏　' + owned.length + '/5　·　' + outfits[index][0] + '　›');
  }
  function unlockSuit(index){
    if(collection.owned.includes(index)) return;
    collection.owned.push(index);
    saveWardrobe();
    wearSuit();
    const notice = el('earned');
    notice.textContent = '★ 解鎖　' + outfits[index][0];
    notice.hidden = false;
    clearTimeout(earnedTimer);
    earnedTimer = setTimeout(()=>notice.hidden=true,2100);
  }
  function drawCloset(){
    const {owned,selected} = collection;
    el('saveNote').textContent = wardrobeKey ? '收藏保存在此瀏覽器，換裝不影響成績。' : '本次遊玩期間可換裝，關閉後不保存。';
    el('suits').replaceChildren();
    outfits.forEach(([name,rule,src],i)=>{
      const card = document.createElement('button');
      card.disabled = !owned.includes(i);
      card.setAttribute('aria-pressed',String(selected===i));
      card.innerHTML = '<img alt=""><strong></strong><span></span><small></small>';
      card.querySelector('img').src=src;
      card.querySelector('strong').textContent=name;
      card.querySelector('span').textContent=rule;
      card.querySelector('small').textContent=card.disabled?'未解鎖':selected===i?'✓ 已穿戴':'★ 穿上';
      card.onclick=()=>chooseSuit(i);
      el('suits').append(card);
    });
    el('autoSuit').setAttribute('aria-pressed',String(selected<0));
    el('suitStatus').textContent = selected<0 ? '自動進化中 · 阿六會穿上已解鎖的最高階造型。' : '已固定穿戴「'+outfits[selected][0]+'」，新造型仍會加入收藏。';
  }
  function chooseSuit(i){
    collection.selected=i;
    saveWardrobe();
    wearSuit();
    drawCloset();
    (i<0 ? el('autoSuit') : el('suits').children[i]).focus();
  }
  let manifestUnits = [];
  let currentUnitFile = urlUnit || 'FAST_DEFAULT';
  let currentUnitTitle = '精選快問快答';
  let targetQCount = Number.isFinite(urlQCount) && urlQCount >= 3 && urlQCount <= 50 ? urlQCount : DEFAULT_Q_COUNT;
  let selectedSpeed = 'normal';
  let selectedDeck = 'helix';
  const cachedUnitPools = new Map();

  const state = {
    started: false,
    finished: false,
    paused: false,
    phase: 'idle', // idle | play | committing | explain | fever | draft | retry | finished
    pool: [],
    questions: [],
    qIndex: 0,
    totalQ: DEFAULT_Q_COUNT,
    shields: 4,
    focusCharges: 1,
    combo: 0,
    maxCombo: 0,
    correctSinceFever: 0,
    atpCount: 0,
    score: 0,
    firstTryCorrect: 0,
    perfectCount: 0,
    greatCount: 0,
    snapCount: 0,
    amps: {},
    mistakes: [],
    retryList: [],
    retryIndex: 0,
    recovered: 0,
    startTimeMs: 0,
    pausedAccumMs: 0,
    pauseStartMs: 0,
    endMs: 0,
    qTimerLeft: QUESTION_TIME_NORMAL,
    qTimerInterval: null,
    feverLeft: 0,
    feverInterval: null,
    feverHitCounter: 0,
    currentQ: null,
    bannerTimer: null,
    pendingTimer: null,
    answeredThisQ: false
  };

  function getQuestionDuration() {
    return selectedSpeed === 'slow' ? QUESTION_TIME_SLOW : QUESTION_TIME_NORMAL;
  }

  function getTierFromCombo(combo) {
    if (combo >= 8) return 5;
    if (combo >= 6) return 4;
    if (combo >= 4) return 3;
    if (combo >= 2) return 2;
    return 1;
  }

  function getTierMeta(tier) {
    return (window.GENERHYTHM_TIERS || {})[tier] || { name: '脈衝原核音匣', icon: '🌱' };
  }

  function getBiomeIdx(idx, total) {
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
          : '請複習本單元的課本核心概念，確認正確的基因音軌配對！'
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
      el('briefingLockedText').textContent = `🎯 本局指定：${currentUnitTitle}（共 ${targetQCount} 題${timerOff ? ' · 不限時友善模式' : ''}）— 抓準節拍擊破正確基因音軌！`;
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
      if (!res.ok) throw new Error('unit load failed');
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

  function showBanner(text, dur = 1800) {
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
    state.qTimerInterval = null;
    state.feverInterval = null;
    state.pendingTimer = null;
  }

  function updateHUD() {
    const qShown = Math.min(state.qIndex + 1, Math.max(1, state.totalQ));
    el('qProgressBadge').textContent = `🎵 第 ${qShown} / ${state.totalQ} 題`;
    el('qNumberBadge').textContent = `第 ${qShown} / ${state.totalQ} 題`;

    const biomeIdx = getBiomeIdx(state.qIndex, state.totalQ);
    const biome = (window.GENERHYTHM_BIOMES || [])[biomeIdx];
    if (biome) el('stageBiomeBadge').textContent = `${biome.icon} ${biome.name}`;

    const tier = getTierFromCombo(state.combo);
    const tMeta = getTierMeta(tier);
    el('maestroTierBadge').textContent = `${tMeta.icon} ${tMeta.name}`;

    el('shieldsDisplay').textContent = state.shields > 0 ? '🛡️'.repeat(Math.min(state.shields, 6)) : '—';
    el('comboDisplay').textContent = `×${state.combo}`;
    el('atpDisplay').textContent = String(state.atpCount);
    el('scoreDisplay').textContent = String(state.score);
    el('focusCountText').textContent = String(state.focusCharges);
    el('btnFocusSlow').disabled = !(state.phase === 'play' && state.focusCharges > 0 && !state.paused);

    const ampEntries = Object.entries(state.amps).filter(([, v]) => v > 0);
    const charge = el('charge');
    el('qActionHint').hidden = state.phase === 'fever';
    const count = Math.min(3, state.correctSinceFever);
    const fever = state.phase === 'fever';
    const ready = count === 3 && qShown < state.totalQ;
    const finale = qShown === state.totalQ || state.totalQ - qShown < 3 - count;
    const message = fever ? '連打黃金音符！' : ready ? '狂熱就緒！' :
      finale ? (qShown === state.totalQ ? '最後一題' : '挑戰最高連擊') :
      '再答對 ' + (3 - count) + ' 題開狂熱';
    if (charge.lastElementChild.textContent !== message) charge.lastElementChild.textContent = message;
    charge.classList.toggle('lit', fever || ready);
    charge.querySelectorAll('i').forEach((bar, i) => {
      bar.hidden = finale && !fever;
      bar.classList.toggle('on', fever || i < count);
    });
    const slots = el('ampSlots');
    slots.parentElement.hidden = ampEntries.length === 0;
    if (ampEntries.length === 0) {
      slots.innerHTML = '<span class="amp-empty">連對 3 題開狂熱演奏潮＋抽增幅器！</span>';
    } else {
      slots.innerHTML = ampEntries.map(([id, cnt]) => {
        const meta = AMP_CATALOG.find((a) => a.id === id);
        return meta ? `<span class="amp-chip">${meta.icon} ${meta.name}${cnt > 1 ? ` ×${cnt}` : ''}</span>` : '';
      }).join('');
    }

    renderer?.setCoreState({ tier, combo: state.combo, hasShield: state.shields > 0 });
    sfx.setState(state.phase === 'fever' ? 'fever' : (state.phase === 'play' || state.phase === 'committing' ? 'play' : 'idle'), state.combo);
  }

  function renderOptionButtons(q) {
    const grid = el('optionsGrid');
    grid.innerHTML = q.options.map((opt, idx) => `
      <button type="button" class="opt-key-btn" data-lane="${idx}">
        <span class="keycap-badge">
          <span class="keycap-letter">${LABELS[idx]}</span>
          <span class="keycap-hint">${KEY_HINTS[idx]}</span>
        </span>
        <span class="opt-key-text">${escapeHtml(opt)}</span>
      </button>
    `).join('');

    Array.from(grid.children).forEach((btn, idx) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sfx.unlock();
        btn.classList.add('is-pressed');
        handleLaneInput(idx);
      });
      const release = () => btn.classList.remove('is-pressed');
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('pointercancel', release);
    });
  }

  async function prepareAndStartGame({ bonus = false } = {}) {
    stopTimers();
    sfx.unlock();
    const rawPool = await fetchUnitPool(currentUnitFile);
    state.pool = rawPool;

    const want = bonus ? Math.min(10, rawPool.length) : Math.min(targetQCount, rawPool.length);
    let picked = bonus
      ? shuffle(rawPool.filter((q) => q.difficulty === '中' || q.difficulty === '難')).slice(0, want)
      : shuffle(rawPool).slice(0, want);
    if (picked.length < want) {
      picked = shuffle(rawPool).slice(0, want);
    }

    state.questions = picked.map(shuffleQuestionOptions);
    state.totalQ = state.questions.length;
    state.qIndex = 0;
    el('earned').hidden = true;
    state.started = true;
    state.finished = false;
    state.paused = false;
    state.shields = selectedDeck === 'helix' ? 4 : 3;
    state.focusCharges = 1;
    state.combo = 0;
    state.maxCombo = 0;
    state.correctSinceFever = 0;
    state.atpCount = selectedDeck === 'synapse' ? 2 : 0;
    state.score = 0;
    state.firstTryCorrect = 0;
    state.perfectCount = 0;
    state.greatCount = 0;
    state.snapCount = 0;
    state.amps = {};
    state.mistakes = [];
    state.retryList = [];
    state.retryIndex = 0;
    state.recovered = 0;
    state.startTimeMs = Date.now();
    state.pausedAccumMs = 0;
    state.pauseStartMs = 0;

    el('btnReplayFromReport').classList.add('hidden');
    el('feverOverlayBar').classList.add('hidden');
    el('arenaFrame').classList.remove('fever-active');
    sfx.startLoop();

    enterQuestion();
  }

  function enterQuestion() {
    stopTimers();
    if (state.qIndex >= state.questions.length) {
      startRetryOrFinish();
      return;
    }

    const q = state.questions[state.qIndex];
    state.currentQ = q;
    state.answeredThisQ = false;
    state.phase = 'play';

    const biomeIdx = getBiomeIdx(state.qIndex, state.totalQ);
    if (state.qIndex === 0 || getBiomeIdx(state.qIndex - 1, state.totalQ) !== biomeIdx) {
      const b = (window.GENERHYTHM_BIOMES || [])[biomeIdx];
      if (b && state.qIndex > 0) showBanner(`${b.icon} 進入「${b.name}」`);
    }

    el('questionText').textContent = q.question;
    el('qDiffBadge').textContent = q.difficulty === '難' ? '挑戰' : (q.difficulty === '易' ? '基礎' : '進階');
    renderOptionButtons(q);

    const kws = extractOptionKeywords(q.options);
    renderer.setWaveSpeed(selectedSpeed === 'slow' ? 0.84 : 1.0);
    renderer.setQuestionWave(kws, biomeIdx);

    const dur = getQuestionDuration();
    state.qTimerLeft = dur;
    updateTimerUI(dur);
    updateHUD();

    if (!timerOff) {
      state.qTimerInterval = setInterval(() => {
        if (state.paused || state.phase !== 'play') return;
        const slowFactor = renderer.isFocusSlow() ? 0.45 : 1.0;
        state.qTimerLeft = Math.max(0, state.qTimerLeft - 0.1 * slowFactor);
        updateTimerUI(dur);
        if (state.qTimerLeft <= 0) {
          clearInterval(state.qTimerInterval);
          handleTimeout();
        }
      }, 100);
    }
  }

  function updateTimerUI(dur) {
    const left = Math.ceil(state.qTimerLeft);
    el('timerText').textContent = `${left}s`;
    el('timerBarFill').style.transform = `scaleX(${Math.max(0, Math.min(1, state.qTimerLeft / dur))})`;
    el('timerWrap').classList.toggle('is-low', state.qTimerLeft <= 7 && !timerOff);
  }

  function getScoreMultiplier() {
    let mul = 1.0;
    if (selectedDeck === 'synapse') mul += 0.2;
    mul += (state.amps.overtone || 0) * 0.2;
    return mul;
  }

  function handleLaneInput(lane) {
    if (state.phase !== 'play' || state.paused || state.answeredThisQ || !state.currentQ) return;
    state.answeredThisQ = true;
    clearInterval(state.qTimerInterval);

    const isCorrect = lane === state.currentQ.answer;
    const z = renderer.getNoteZ();
    const dist = Math.abs(1.0 - z);
    const windowBonus = (state.amps.window || 0) * 0.045 + (selectedDeck === 'helix' ? 0.035 : 0);
    const perfRange = 0.14 + windowBonus;
    const greatRange = 0.30 + windowBonus;

    // Disable option buttons while resolving
    Array.from(el('optionsGrid').children).forEach((b) => { b.disabled = true; });

    if (dist <= perfRange) {
      const rank = 'PERFECT';
      renderer.triggerImmediateHit(lane, rank, isCorrect ? '💎 PERFECT!!' : '⚠️ 節拍失諧', isCorrect);
      resolveOutcome(lane, isCorrect, rank);
    } else if (dist <= greatRange) {
      const rank = 'GREAT';
      renderer.triggerImmediateHit(lane, rank, isCorrect ? '✨ GREAT!' : '⚠️ 節拍失諧', isCorrect);
      resolveOutcome(lane, isCorrect, rank);
    } else {
      // Early tap BEAT SNAP dive
      state.phase = 'committing';
      renderer.commitBeatSnap(lane, isCorrect, (hitLane, ok) => {
        renderer.triggerImmediateHit(hitLane, 'SNAP', ok ? '⚡ BEAT SNAP!' : '⚠️ 節拍失諧', ok);
        resolveOutcome(hitLane, ok, 'SNAP');
      });
    }
  }

  function handleTimeout() {
    if (state.phase !== 'play' || state.answeredThisQ || !state.currentQ) return;
    state.answeredThisQ = true;
    Array.from(el('optionsGrid').children).forEach((b) => { b.disabled = true; });
    resolveOutcome(-1, false, 'TIMEOUT');
  }

  function resolveOutcome(lane, isCorrect, rank) {
    const q = state.currentQ;
    const btns = Array.from(el('optionsGrid').children);
    if (btns[q.answer]) btns[q.answer].classList.add('is-correct');
    if (lane >= 0 && !isCorrect && btns[lane]) btns[lane].classList.add('is-wrong');

    if (isCorrect) {
      const elapsed = getQuestionDuration() - state.qTimerLeft;
      const quickBonus = !timerOff && elapsed <= QUICK_SNAP_SEC ? 60 : 0;
      const basePts = rank === 'PERFECT' ? 300 : (rank === 'GREAT' ? 230 : 190);
      const earned = Math.round((basePts + quickBonus) * getScoreMultiplier());

      state.score += earned;
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.firstTryCorrect += 1;
      if (state.firstTryCorrect === 1) unlockSuit(1);
      if (state.firstTryCorrect === 3) unlockSuit(2);
      if (state.firstTryCorrect === 8) unlockSuit(4);
      state.correctSinceFever += 1;

      if (rank === 'PERFECT') {
        state.perfectCount += 1;
        state.atpCount += 1;
      } else if (rank === 'GREAT') {
        state.greatCount += 1;
      } else {
        state.snapCount += 1;
      }

      sfx.playHit(rank, state.combo);
      updateHUD();

      const triggerFever = state.correctSinceFever >= 3 && state.qIndex + 1 < state.questions.length;
      state.pendingTimer = setTimeout(() => {
        if (state.paused) return;
        if (triggerFever) {
          state.correctSinceFever = 0;
          startFeverEncore();
        } else {
          state.qIndex += 1;
          enterQuestion();
        }
      }, 680);
      return;
    }

    // Wrong or timeout
    state.mistakes.push({
      question: q.question,
      options: q.options,
      answer: q.answer,
      explanation: q.explanation,
      chosenIndex: lane
    });
    state.retryList.push(q);

    const shielded = state.shields > 0 && lane >= 0;
    if (shielded) {
      state.shields -= 1;
      showBanner('🛡️ 轉錄修復護盾抵擋失諧！維持連擊外觀');
    } else {
      state.combo = 0;
      state.correctSinceFever = 0;
      el('arenaFrame').classList.remove('shake');
      void el('arenaFrame').offsetWidth;
      el('arenaFrame').classList.add('shake');
    }

    sfx.playWrong(shielded);
    updateHUD();

    state.pendingTimer = setTimeout(() => {
      openExplanationModal(q, lane, rank === 'TIMEOUT', shielded);
    }, 520);
  }

  function openExplanationModal(q, chosenLane, isTimeout, shielded) {
    state.phase = 'explain';
    el('expSubNote').textContent = q.question;
    el('recall').hidden = false;
    el('recallBox').hidden = true;
    el('explanationModal').classList.remove('testing');
    el('recallFeedback').textContent = '';
    el('recallOptions').replaceChildren();
    el('recall').onclick = () => {
      el('recall').hidden = true;
      el('recallBox').hidden = false;
      el('explanationModal').classList.add('testing');
      el('recallFeedback').textContent = '選出答案，這次不影響分數或連擊。';
      q.options.forEach((text, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = LABELS[i] + '　' + text;
        button.onclick = () => {
          const ok = i === q.answer;
          button.classList.add(ok ? 'got-it' : 'try-again');
          el('recallFeedback').textContent = ok ? '答對了！再看一次關鍵原因。' : '再讀一次題目，換個答案試試。';
          if (ok) {
            el('explanationModal').classList.remove('testing');
            el('recallOptions').replaceChildren();
            el('btnAckExplanation').focus();
          } else button.disabled = true;
        };
        el('recallOptions').append(button);
      });
      el('recallOptions').firstElementChild.focus();
    };
    el('expBadge').textContent = isTimeout
      ? '⏱️ 作答時間到'
      : (shielded ? '🛡️ 護盾保住了連擊' : '一起找出關鍵');
    el('expWrongText').textContent = isTimeout
      ? '逾時未敲擊'
      : `${LABELS[chosenLane]}. ${q.options[chosenLane]}`;
    el('expCorrectText').textContent = `${LABELS[q.answer]}. ${q.options[q.answer]}`;
    el('expBodyText').textContent = q.explanation;
    el('explanationModal').classList.add('active');
    updateHUD();
  }

  function startFeverEncore() {
    stopTimers();
    state.phase = 'fever';
    state.feverLeft = FEVER_DURATION_SEC;
    state.feverHitCounter = 0;
    el('feverBarTag').classList.remove('goal-met');
    el('feverBarTag').textContent = '挑戰擊中 3 拍　0 / 3';
    const grid = el('optionsGrid');
    grid.replaceChildren();
    KEY_HINTS.slice(0,4).forEach((key, lane) => {
      const pad = document.createElement('button');
      pad.className = 'opt-key-btn gold-pad';
      pad.dataset.lane = lane;
      pad.textContent = LABELS[lane] + '　⚡　' + key;
      pad.onclick = () => {
        if (state.phase === 'fever' && !state.paused) {
          sfx.unlock();
          renderer.hitFeverLane(lane);
        }
      };
      grid.append(pad);
    });
    el('feverOverlayBar').classList.remove('hidden');
    el('arenaFrame').classList.add('fever-active');
    el('feverSecText').textContent = `${FEVER_DURATION_SEC.toFixed(1)}s`;
    el('feverProgressFill').style.transform = 'scaleX(1)';
    renderer.setMode('fever');
    showBanner('🎹 連對 3 題！雙股螺旋狂熱演奏潮啟動！');
    updateHUD();

    state.feverInterval = setInterval(() => {
      if (state.paused || state.phase !== 'fever') return;
      state.feverLeft = Math.max(0, state.feverLeft - 0.1);
      el('feverSecText').textContent = `${state.feverLeft.toFixed(1)}s`;
      el('feverProgressFill').style.transform = `scaleX(${state.feverLeft / FEVER_DURATION_SEC})`;
      if (state.feverLeft <= 0) finishFeverAndOpenDraft();
    }, 100);
  }

  function finishFeverAndOpenDraft() {
    clearInterval(state.feverInterval);
    state.feverInterval = null;
    el('feverOverlayBar').classList.add('hidden');
    el('arenaFrame').classList.remove('fever-active');
    renderer.setMode('idle');

    el('encoreSummary').textContent = state.feverHitCounter
      ? (state.feverHitCounter >= 3 ? '★ 三拍挑戰成功　' : '安可舞台　') + '擊中 ' + state.feverHitCounter + ' 拍　⚡ 音晶 +' + state.feverHitCounter
      : '阿六的提示　下一次，等金色音符靠近底座再按！';
    // Open 3-choice harmonic amp draft
    state.phase = 'draft';
    const picks = shuffle(AMP_CATALOG).slice(0, 3);
    const grid = el('draftCardsGrid');
    grid.innerHTML = picks.map((item) => `
      <button type="button" class="draft-option-card" data-amp="${item.id}">
        <span class="draft-icon">${item.icon}</span>
        <span class="draft-tag">${item.tag}</span>
        <h3>${item.name}</h3>
        <p>${item.desc}</p>
      </button>
    `).join('');

    Array.from(grid.children).forEach((card) => {
      card.addEventListener('click', () => {
        sfx.unlock();
        const id = card.dataset.amp;
        state.amps[id] = (state.amps[id] || 0) + 1;
        if (id === 'shield') state.shields = Math.min(6, state.shields + 1);
        if (id === 'focus') state.focusCharges += 2;
        sfx.playHit('PERFECT', state.combo + 1);
        el('draftModal').classList.remove('active');
        state.qIndex += 1;
        enterQuestion();
      });
    });

    el('draftModal').classList.add('active');
    updateHUD();
  }

  function startRetryOrFinish() {
    stopTimers();
    sfx.stopLoop();
    if (state.retryList.length === 0) {
      finishGame();
      return;
    }
    state.phase = 'retry';
    state.retryIndex = 0;
    state.recovered = 0;
    el('missionEnd').classList.add('active');
    showRetryQuestion();
  }

  function showRetryQuestion() {
    const q = state.retryList[state.retryIndex];
    if (!q) {
      el('missionEnd').classList.remove('active');
      finishGame();
      return;
    }
    const shuffled = shuffleQuestionOptions(q);
    el('endLabel').textContent = `GENE RHYTHM / 錯題安可重奏 (${state.retryIndex + 1} / ${state.retryList.length})`;
    el('endTitle').textContent = shuffled.question;
    el('endFeedback').textContent = '再演奏一次答對，修復錯誤鹼基印象！';
    el('endNext').classList.add('hidden');

    const box = el('retryOptions');
    box.innerHTML = shuffled.options.map((opt, idx) => `
      <button type="button" class="opt-key-btn" data-lane="${idx}">
        <span class="keycap-badge"><span class="keycap-letter">${LABELS[idx]}</span></span>
        <span class="opt-key-text">${escapeHtml(opt)}</span>
      </button>
    `).join('');

    Array.from(box.children).forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        sfx.unlock();
        Array.from(box.children).forEach((b) => { b.disabled = true; });
        const ok = idx === shuffled.answer;
        btn.classList.add(ok ? 'is-correct' : 'is-wrong');
        if (!ok) box.children[shuffled.answer]?.classList.add('is-correct');
        if (ok) {
          state.recovered += 1;
          sfx.playHit('GREAT', 2);
          el('endFeedback').textContent = `✅ 安可成功！${shuffled.explanation}`;
        } else {
          sfx.playWrong(false);
          el('endFeedback').textContent = `💡 正解為 ${LABELS[shuffled.answer]}：${shuffled.explanation}`;
        }
        el('endNext').classList.remove('hidden');
      });
    });
  }

  function populateReportModal(showReplay = false) {
    const total = Math.max(1, state.totalQ);
    const acc = Math.round((state.firstTryCorrect / total) * 100);
    let rank = 'B';
    if (acc >= 95 && state.perfectCount >= Math.ceil(total * 0.5)) rank = 'SS';
    else if (acc >= 90) rank = 'S';
    else if (acc >= 75) rank = 'A';

    el('reportStatsGrid').innerHTML = `
      <div class="rep-stat"><span>舞台評級</span><strong>${rank} 級</strong></div>
      <div class="rep-stat"><span>首答正確率</span><strong>${acc}%</strong></div>
      <div class="rep-stat"><span>最高連擊</span><strong>×${state.maxCombo}</strong></div>
      <div class="rep-stat"><span>舞台積分</span><strong>${state.score}</strong></div>
      <div class="rep-stat"><span>💎 PERFECT</span><strong>${state.perfectCount}</strong></div>
      <div class="rep-stat"><span>✨ GREAT</span><strong>${state.greatCount}</strong></div>
      <div class="rep-stat"><span>⚡ BEAT SNAP</span><strong>${state.snapCount}</strong></div>
      <div class="rep-stat"><span>⚡ ATP 音晶</span><strong>${state.atpCount}</strong></div>
    `;

    const list = el('reportMistakesList');
    if (state.mistakes.length === 0) {
      list.innerHTML = '<div class="mistake-empty">🎉 全曲完美通過！沒有任何失諧音軌！</div>';
    } else {
      list.innerHTML = state.mistakes.slice(0, 3).map((m, i) => `
        <div class="mistake-card">
          <strong>${i + 1}. ${escapeHtml(m.question)}</strong>
          <div class="m-ans">✅ 正解：${LABELS[m.answer]}. ${escapeHtml(m.options[m.answer])}</div>
          <div class="m-exp">${escapeHtml(m.explanation)}</div>
        </div>
      `).join('');
    }
    el('btnReplayFromReport').classList.toggle('hidden', !showReplay);
  }

  function finishGame() {
    stopTimers();
    sfx.stopLoop();
    sfx.playVictory();
    state.phase = 'finished';
    state.finished = true;
    state.endMs = Date.now();
    renderer.setMode('idle');

    const acc = Math.round((state.firstTryCorrect / Math.max(1, state.totalQ)) * 100);
    const tier = getTierFromCombo(state.maxCombo);
    const tMeta = getTierMeta(tier);
    const durationStr = formatDuration(state.endMs - state.startTimeMs - state.pausedAccumMs);
    const errorCount = state.mistakes.length;
    const keywords = Array.from(new Set(state.mistakes.map((m) => m.options[m.answer]).filter(Boolean))).slice(0, 5);

    populateReportModal(true);

    if (typeof window.showScoreSubmitModal === 'function') {
      window.showScoreSubmitModal({
        theme: 'scifi',
        gameTitle: GAME_TITLE,
        gameId: GAME_ID,
        score: acc,
        scoreDisplay: `${acc} 分（${tMeta.icon} ${tMeta.name} · 最高 ×${state.maxCombo} 連擊）`,
        duration: durationStr,
        accuracy: `${state.firstTryCorrect}/${state.totalQ} (${acc}%)`,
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

  function activateFocusSlow() {
    if (state.phase !== 'play' || state.paused || state.focusCharges <= 0 || renderer.isFocusSlow()) return;
    state.focusCharges -= 1;
    sfx.playFocus();
    renderer.activateFocusSlow(4.5);
    updateHUD();
  }

  function togglePause() {
    if (!state.started || state.finished || state.phase === 'retry') return;
    state.paused = !state.paused;
    renderer.setPaused(state.paused);
    if (state.paused) {
      state.pauseStartMs = Date.now();
      sfx.stopLoop();
      el('teacherPauseModal').classList.add('active');
    } else {
      if (state.pauseStartMs) {
        state.pausedAccumMs += Date.now() - state.pauseStartMs;
        state.pauseStartMs = 0;
      }
      sfx.startLoop();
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
      el('qProgressBadge').textContent = `🎵 第 1 / ${targetQCount} 題`;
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

    document.querySelectorAll('#deckGroup .chassis-card').forEach((card) => {
      card.addEventListener('click', () => {
        document.querySelectorAll('#deckGroup .chassis-card').forEach((c) => c.classList.remove('active'));
        card.classList.add('active');
        selectedDeck = card.dataset.deck === 'synapse' ? 'synapse' : 'helix';
      });
    });

    // Optional timing rehearsal. Only the visual marker and sound run here.
    const demo = el('soundCheck');
    const rail = demo.querySelector('i');
    const label = demo.querySelector('span');
    let motion;
    function endDemo(message) {
      motion?.cancel();
      motion = null;
      rail.hidden = true;
      label.textContent = message;
    }
    demo.onclick = () => {
      sfx.unlock();
      if (!motion) {
        rail.hidden = false;
        label.textContent = '白點進入金區時按這裡';
        const range = selectedDeck === 'helix' ? .175 : .14;
        rail.style.setProperty('--range', range / 1.21 * 100 + '%');
        motion = rail.firstElementChild.animate([{left:'0%'},{left:'100%'}],
          {duration:1210 / (selectedSpeed === 'slow' ? .84 : 1), iterations:Infinity});
        return;
      }
      const offset = motion.effect.getComputedTiming().progress * 1.21 - .97;
      const hit = Math.abs(offset) <= (selectedDeck === 'helix' ? .175 : .14);
      sfx.playHit(hit ? 'PERFECT' : 'SNAP', 1);
      endDemo(hit ? '★ PERFECT！再試一次' : (offset < 0 ? '早了點，再試一次' : '晚了點，再試一次'));
    };
    el('btnLaunchGame').addEventListener('click', () => {
      endDemo('試拍一次（不計分）');
      demo.hidden = true;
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

    el('btnSkipFever').addEventListener('click', finishFeverAndOpenDraft);

    el('endNext').addEventListener('click', () => {
      state.retryIndex += 1;
      showRetryQuestion();
    });

    el('btnFocusSlow').addEventListener('click', () => {
      sfx.unlock();
      activateFocusSlow();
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
      if (e.repeat || el('closet').open) return;
      if (el('explanationModal').classList.contains('active') || document.activeElement === el('soundCheck')) return;

      if (e.code === 'Space' && state.started && !state.finished && state.phase !== 'retry') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (state.paused) return;

      if (e.key === 'Shift' && state.phase === 'play') {
        activateFocusSlow();
        return;
      }

      const lane = KEY_TO_LANE[String(e.key || '').toLowerCase()];
      if (lane === undefined) return;

      if (state.phase === 'fever') {
        sfx.unlock();
        renderer.hitFeverLane(lane);
      } else if (state.phase === 'play' && !state.answeredThisQ) {
        sfx.unlock();
        const btn = el('optionsGrid').children[lane];
        if (btn) {
          btn.classList.add('is-pressed');
          setTimeout(() => btn.classList.remove('is-pressed'), 120);
        }
        handleLaneInput(lane);
      }
    });
  }

  // 接聽大廳一統一外殼登入完成事件（開局前完全凍結）
  window.addEventListener('biogame:start', async (e) => {
    const detail = (e && e.detail) ? e.detail : {};
    restoreWardrobe(detail);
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
    renderer = new window.GeneRhythmRenderer(el('rhythmCanvas'), {
      onFirstGesture: () => sfx.unlock(),
      onHoverLane: (idx) => {
        Array.from(el('optionsGrid').children).forEach((b, i) => {
          b.classList.toggle('is-aimed', i === idx);
        });
      },
      onLaneTap: (lane) => handleLaneInput(lane),
      onFeverHit: ({ perfect }) => {
        state.feverHitCounter += 1;
        const hits = state.feverHitCounter;
        if (hits === 3) unlockSuit(3);
        el('feverBarTag').classList.toggle('goal-met', hits >= 3);
        el('feverBarTag').textContent = hits >= 3
          ? '★ 挑戰成功　' + hits + ' HIT'
          : '挑戰擊中 3 拍　' + hits + ' / 3';
        state.atpCount += 1;
        state.score += Math.round((perfect ? 45 : 30) * getScoreMultiplier());
        sfx.playFeverNote(state.feverHitCounter);
        updateHUD();
      }
    });

    bindEvents();
    wearSuit();
    document.querySelectorAll('.closetOpen').forEach(btn=>btn.onclick=()=>{
      drawCloset();
      el('closet').showModal();
    });
    el('autoSuit').onclick=()=>chooseSuit(-1);
    await loadManifestUnits();
    syncCountControlsUI();
  });
})();

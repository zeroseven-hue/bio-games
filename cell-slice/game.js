/**
 * 細胞流光斬：微觀酵素狂熱 — 核心遊戲邏輯引擎 (game.js)
 * 遵循專案 01（大廳一 bio-games）共用題庫與外殼沙盒隔離標準：
 *  - 動態載入 ../questions/manifest.json ＋ 25 題內建精選生物題庫備援
 *  - 支援 ?unit= / ?file= / ?qcount= / ?mode= / ?timer=off / ?preview=teacher / ?student=1
 *  - 接聽 biogame:start 唯一入口（開局前完全凍結），完賽呼叫 showScoreSubmitModal
 *  - 5 段光刃進化、狂熱噴泉連斬、酵素秘技三選一、巨型變異魔王細胞核戰
 *  - 居合追光斬（點下方標本卡無障礙飛斬）、空白鍵教師暫停、Top 3 錯題覆盤戰報
 */
(function () {
  'use strict';

  const GAME_TITLE = '⚔️ 細胞流光斬：微觀酵素狂熱';
  const GAME_ID = 'cell-slice';
  const QUESTION_TIME_NORMAL = 28;
  const QUESTION_TIME_SLOW = 38;
  const QUICK_DRAW_SEC = 8;
  const FEVER_DURATION_SEC = 4.5;
  const BOSS_DURATION_SEC = 7.5;
  const DEFAULT_Q_COUNT = 10;
  const LABELS = ['A', 'B', 'C', 'D'];

  function getQuestionDuration() {
    return selectedSpeed === 'slow' ? QUESTION_TIME_SLOW : QUESTION_TIME_NORMAL;
  }

  /**
   * 純本機 0 延遲「四選項差異關鍵字自動濃縮」(< 0.2ms / 題，零額外網路請求)
   * 規則：短詞保留原文、倍率數字濃縮(10×＋40×)、保留人名與「」概念詞、
   *      剝除四選項共用前後綴並優先保留否定詞與數字，最後保證四顆飛球不撞字。
   */
  function extractOptionKeywords(options) {
    if (!Array.isArray(options) || options.length === 0) return [];
    const cleaned = options.map((o) => String(o || '').replace(/\s+/g, '').trim());
    const MAX_LEN = 10;

    // 1. 偵測倍率/雙數值配對（例：目鏡：10×；物鏡40× -> 10×＋40×）
    const pairRegex = /[\d.]+\s*[×xX%℃°]/g;
    const pairs = cleaned.map((s) => (s.match(pairRegex) || []));
    if (pairs.every((m) => m.length >= 2)) {
      const joined = pairs.map((m) => m.slice(0, 2).join('＋'));
      if (new Set(joined).size === joined.length) return joined;
    }

    // 2. 計算全體共用前綴與後綴（若 >= 2 字）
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

    const negRe = /(不|無|未|非|缺乏|沒有|永遠|絕對|唯一|僅|只|減半|增加|減少|擴張|收縮)/;
    const numRe = /(\d+[×xX%℃°nN/]*|ATP|DNA|RNA|CO2|O2|pH|AA|Aa|aa)/;

    const smartTrim = (str, maxLen = MAX_LEN) => {
      const s = String(str || '').replace(/^[，。、；：,.;:]+|[，。、；：,.;:]+$/g, '');
      if (s.length <= maxLen) return s;
      return s.slice(0, maxLen - 1) + '…';
    };

    const labels = cleaned.map((raw, idx) => {
      if (raw.length <= MAX_LEN) return raw;

      // 優先抓唯一引號概念詞（如「設計並進行實驗」）
      const quoteMatch = raw.match(/[「『]([^」』]{2,9})[」』]/);
      if (quoteMatch && !cleaned.every((o) => o.includes(quoteMatch[0]))) {
        return quoteMatch[1];
      }

      // 保留對話人名前綴（如 阿虎：…）
      const speakerMatch = raw.match(/^([\u4e00-\u9fa5]{1,3})[：:](.+)$/);
      let speaker = '';
      let body = raw;
      if (speakerMatch) {
        speaker = speakerMatch[1] + '：';
        body = speakerMatch[2];
      }

      // 剝除共用前綴／後綴（保護否定與數字）
      let core = body;
      if (!speaker && sharedPre.length >= 3 && !negRe.test(sharedPre.slice(-2))) {
        core = core.slice(sharedPre.length);
      }
      if (sharedSuf.length >= 3 && core.length - sharedSuf.length >= 3) {
        core = core.slice(0, core.length - sharedSuf.length);
      }
      if (core.length < 2) core = body;

      // 剝除同組中與任一兄弟選項重複的長開頭（例：在相同的環境條件下…）
      if (!speaker && core.length > MAX_LEN) {
        let maxCommon = 0;
        for (let j = 0; j < cleaned.length; j++) {
          if (j === idx) continue;
          let k = 0;
          while (k < core.length && k < cleaned[j].length && core[k] === cleaned[j][k]) k++;
          if (k >= 5 && k > maxCommon && k < core.length - 3) maxCommon = k;
        }
        if (maxCommon >= 5) core = core.slice(maxCommon);
      }

      // 按子句切分並評分（否定詞、數字、差異度）
      const clauses = core.split(/[，。；、！？,.;!?]/).map((c) => c.trim()).filter((c) => c.length >= 2);
      if (clauses.length > 1) {
        let best = clauses[0];
        let bestScore = -1;
        for (const cl of clauses) {
          let sc = 0;
          if (negRe.test(cl)) sc += 5;
          if (numRe.test(cl)) sc += 4;
          // 獨特子句加分
          const dupCount = cleaned.filter((o, j) => j !== idx && o.includes(cl)).length;
          sc += (3 - dupCount) * 3;
          if (cl.length >= 3 && cl.length <= MAX_LEN) sc += 2;
          if (sc > bestScore) { bestScore = sc; best = cl; }
        }
        core = best;
      }

      if (speaker) {
        const remain = Math.max(4, MAX_LEN - speaker.length);
        return speaker + smartTrim(core, remain);
      }
      return smartTrim(core, MAX_LEN);
    });

    // 3. 防撞字保底：若仍有重複標籤，取各自第一個分岔差異段
    const seenMap = new Map();
    labels.forEach((lbl, idx) => {
      if (!seenMap.has(lbl)) seenMap.set(lbl, []);
      seenMap.get(lbl).push(idx);
    });
    for (const [, idxs] of seenMap.entries()) {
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
        const diffChunk = cleaned[i].slice(start, start + MAX_LEN - 1);
        labels[i] = diffChunk.length >= 2 ? (start > 0 ? '…' + diffChunk : smartTrim(diffChunk, MAX_LEN)) : labels[i];
      }
    }

    return labels;
  }

  // 25 題精選國中生物核心試題（FAST_DEFAULT / 離線備援）
  const FAST_BIOLOGY_QUESTIONS = [
    { question: '使用複式顯微鏡觀察洋蔥表皮細胞時，若視野太暗，應該優先調整哪一個構造？', options: ['光圈或反光鏡', '粗調節輪', '細調節輪', '旋轉盤'], answer: 0, difficulty: '易', explanation: '光圈與反光鏡負責控制進入視野的光量；調節輪則用來調整焦距清晰度。' },
    { question: '植物細胞與動物細胞相比，植物細胞通常「多出」哪一組構造？', options: ['細胞壁、葉綠體', '細胞膜、粒線體', '細胞核、液泡', '粒線體、核糖體'], answer: 0, difficulty: '易', explanation: '細胞壁與葉綠體是植物細胞常見的特色構造，動物細胞沒有細胞壁與葉綠體。' },
    { question: '細胞中負責進行呼吸作用、產生能量供給生命活動的胞器是？', options: ['粒線體', '葉綠體', '液泡', '細胞壁'], answer: 0, difficulty: '易', explanation: '粒線體被稱為細胞的「發電廠」，透過呼吸作用分解養分產生能量（ATP）。' },
    { question: '將紅血球放入清水中，紅血球最終會發生什麼現象？', options: ['吸水膨脹甚至破裂', '失水萎縮皺縮', '完全沒有變化', '長出細胞壁保護'], answer: 0, difficulty: '中', explanation: '清水濃度低於紅血球內部，水會由滲透作用大量進入紅血球，因動物細胞無細胞壁而脹破。' },
    { question: '酵素（酶）的化學成分主要屬於哪一類養分？', options: ['蛋白質', '醣類', '脂質', '維生素'], answer: 0, difficulty: '易', explanation: '絕大多數酵素由蛋白質構成，高溫或強酸強鹼會破壞其結構並使其永久失去活性。' },
    { question: '人體口腔中的唾液澱粉酶，最適合在什麼酸鹼環境下發揮作用？', options: ['中性附近', '強酸性', '強鹼性', '沸水中'], answer: 0, difficulty: '易', explanation: '唾液澱粉酶在中性（約 pH 7）與接近人體體溫（37°C）下活性最佳。' },
    { question: '光合作用的第一階段（光反應）主要是利用太陽能做什麼？', options: ['分解水並釋放氧氣', '直接合成澱粉', '吸收土壤中的礦物質', '將葡萄糖轉為脂肪'], answer: 0, difficulty: '中', explanation: '光反應在葉綠體中吸收光能將水分解，釋放氧氣並產生能量供碳反應使用。' },
    { question: '植物體內負責將根部吸收的水分與礦物質向上運輸的構造是？', options: ['木質部', '韌皮部', '氣孔', '葉肉'], answer: 0, difficulty: '易', explanation: '木質部負責「由下往上」運輸水分與礦物質；韌皮部則負責雙向運輸養分。' },
    { question: '人體消化系統中，同時具有「消化」與「吸收養分」主要功能的器官是？', options: ['小腸', '胃', '食道', '大腸'], answer: 0, difficulty: '易', explanation: '小腸內有腸腺並接收胰液與膽汁，且內壁具絨毛大幅增加吸收面積。' },
    { question: '膽汁由哪一個器官製造，並儲存在哪裡？', options: ['肝臟製造、膽囊儲存', '膽囊製造、肝臟儲存', '胰臟製造、小腸儲存', '胃腺製造、膽囊儲存'], answer: 0, difficulty: '中', explanation: '膽汁由肝臟分泌後送往膽囊濃縮儲存，進食脂質時排入小腸將脂肪乳化成小油滴。' },
    { question: '人體心臟的四個腔室中，肌肉壁最厚、負責將充氧血送往全身的是？', options: ['左心室', '右心室', '左心房', '右心房'], answer: 0, difficulty: '中', explanation: '左心室必須將血液壓送至主動脈並流遍全身，需要最大的推動壓力。' },
    { question: '下列哪一種血球具有細胞核，並能進行吞噬作用以抵禦病菌？', options: ['白血球', '成熟紅血球', '血小板', '血漿'], answer: 0, difficulty: '易', explanation: '白血球具有細胞核且能變形穿透微血管壁，負責吞噬入侵病原體。' },
    { question: '人體呼吸時，氣體在肺泡與微血管之間進行交換的原理是？', options: ['擴散作用', '滲透作用', '主動運輸', '酵素催化'], answer: 0, difficulty: '易', explanation: '氧氣與二氧化碳皆由高濃度處往低濃度處進行自由擴散。' },
    { question: '「手碰到燙杯子立刻縮回」這類不經大腦意識的快速反應，其控制中樞位於？', options: ['脊髓', '大腦', '小腦', '腦幹'], answer: 0, difficulty: '易', explanation: '四肢的反射動作由脊髓直接下令完成，能縮短反應時間、保護身體。' },
    { question: '維持人體呼吸、心跳與吞嚥等基本生命現象的中樞，位於腦部的哪個位置？', options: ['腦幹', '大腦', '小腦', '脊髓'], answer: 0, difficulty: '易', explanation: '腦幹被稱為「生命中樞」，控制心跳、呼吸頻率、血壓等重要反射。' },
    { question: '當人體血糖濃度過高時，胰島會分泌哪一種激素來降低血糖？', options: ['胰島素', '升糖素', '腎上腺素', '甲狀腺素'], answer: 0, difficulty: '易', explanation: '胰島素促進細胞吸收葡萄糖並轉存為肝糖，使血糖濃度降回正常範圍。' },
    { question: '下列哪一組生理反應屬於人體「天熱時」的體溫恆定調節？', options: ['流汗增加、微血管擴張', '顫抖產熱、血管收縮', '停止排汗、食慾大增', '心跳減慢、豎毛肌收縮'], answer: 0, difficulty: '中', explanation: '環境炎熱時，皮膚微血管擴張加速散熱，並透過汗液蒸發帶走熱量。' },
    { question: '生物體行減數分裂後，產生的配子染色體數目會變成原來的多少？', options: ['一半（1n）', '維持不變（2n）', '變成兩倍（4n）', '變成四倍（8n）'], answer: 0, difficulty: '中', explanation: '減數分裂經一次複製、兩次連續分裂，使配子染色體減半以維持物種恆定。' },
    { question: '若人類捲舌（A）對不捲舌（a）為顯性，Aa × Aa 的子代出現不捲舌（aa）的機率是？', options: ['1/4（25%）', '1/2（50%）', '3/4（75%）', '0%'], answer: 0, difficulty: '中', explanation: '依棋盤方格法，Aa × Aa 產生 AA：Aa：aa ＝ 1：2：1，故 aa 佔 1/4。' },
    { question: '下列哪一種生殖方式產生的後代，最能保留親代優良性狀且幾乎沒有變異？', options: ['營養器官繁殖（扦插）', '人類的有性生殖', '開花植物異花授粉', '兩棲類的體外受精'], answer: 0, difficulty: '易', explanation: '無性生殖不經過配子結合，後代遺傳物質幾乎與親代完全相同。' },
    { question: '生物學家在研究「光線是否影響豆芽生長」時，實驗組與對照組唯一的差異應為？', options: ['是否有光照（操作變因）', '澆水量多寡', '土壤種類', '豆芽的品種'], answer: 0, difficulty: '易', explanation: '科學實驗須維持控制變因相同，僅改變唯一的「操作變因（光照）」。' },
    { question: '接種疫苗後能讓身體產生專一性免疫力，這屬於哪一種防禦機制？', options: ['第三道專一性防禦', '第一道皮膜屏障', '發炎反應', '白血球吞噬'], answer: 0, difficulty: '中', explanation: '疫苗讓免疫系統產生抗體與記憶細胞，屬於第三道專一性防禦。' },
    { question: '人體排出體內代謝廢物「尿素」最主要的器官是？', options: ['腎臟', '肝臟', '肺臟', '心臟'], answer: 0, difficulty: '易', explanation: '肝臟將氨轉變為尿素，再由腎臟過濾形成尿液排出體外。' },
    { question: '植物葉片表皮上的氣孔，是由哪一種細胞控制其張開與關閉？', options: ['保衛細胞', '表皮細胞', '導管細胞', '葉肉細胞'], answer: 0, difficulty: '易', explanation: '一對含葉綠體的腎形保衛細胞透過吸水膨脹與失水萎縮調節氣孔開閉。' },
    { question: '生態系中能直接利用太陽能或化學能製造養分，提供其他生物能量來源的是？', options: ['生產者', '初級消費者', '次級消費者', '分解者'], answer: 0, difficulty: '易', explanation: '生產者（綠色植物、藻類）行光合作用將太陽能轉化為化學能，是食物鏈起點。' }
  ];

  // Roguelike 酵素秘技清單
  const SKILL_CATALOG = [
    { id: 'cryo', icon: '❄️', name: '冷凍緩速酶', tag: '對焦流', desc: '立即補充 2 次凝滯對焦慢動作次數，更容易精準斬開正解！', maxLv: 3 },
    { id: 'wide', icon: '🌊', name: '真空寬幅刃', tag: '斬擊流', desc: '大幅擴大光刃揮擊感應範圍，連斬手感倍增！', maxLv: 3 },
    { id: 'shield', icon: '🛡️', name: '細胞壁護盾', tag: '防護流', desc: '立即獲得 1 層細胞壁護盾（抵擋斬錯或病毒傷害）並回復 1 顆心核！', maxLv: 3 },
    { id: 'atp', icon: '⚡', name: 'ATP 催化增幅', tag: '爆發流', desc: '提升所有連斬與答題的技巧積分倍率，並增加黃金 ATP 出現率！', maxLv: 3 },
    { id: 'fever', icon: '🔥', name: '酵素狂熱延長', tag: '狂熱流', desc: '每次狂熱噴泉持續時間 +1.2 秒，盡情收割連斬分數！', maxLv: 3 }
  ];

  // Web Audio 生物流光合成音效引擎
  // Original score. Render mono loops once, then crossfade on the Web Audio clock.
  class BattleMusic {
    constructor() {
      this.enabled = true;
      this.buffers = new Map();
      this.scene = '';
      this.current = null;
      this.offset = 0;
      document.addEventListener('visibilitychange', () => this.sync());
    }
    attach(ctx, output) {
      this.ctx = ctx;
      this.output = output;
      this.sync();
    }
    async render(scene) {
      const calm = scene === 'wave', boss = scene === 'boss';
      const beat = 60 / (calm ? 94 : boss ? 132 : 148);
      const roots = calm ? [50,46,53,48,50,43,46,48] : boss ? [38,38,39,45] : [50,53,46,48];
      const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const rate = 24000;
      const mix = new Offline(1, Math.round(roots.length * beat * 4 * rate), rate);
      const noise = mix.createBuffer(1, rate / 4, rate);
      const samples = noise.getChannelData(0);
      for (let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
      const note = (at, key, length, level, type='sine', attack=.006) => {
        const t = at*beat, end = Math.min(t+length*beat, mix.length/rate-.001);
        const gain = mix.createGain();
        gain.gain.setValueAtTime(0,t);
        gain.gain.linearRampToValueAtTime(level,t+attack);
        gain.gain.exponentialRampToValueAtTime(.0001,end);
        gain.connect(mix.destination);
        let source;
        if (type === 'hat') {
          source = mix.createBufferSource();
          source.buffer = noise;
          const filter = mix.createBiquadFilter();
          filter.type = 'highpass';
          filter.frequency.value = 4300;
          source.connect(filter).connect(gain);
        } else {
          source = mix.createOscillator();
          source.type = type === 'kick' ? 'sine' : type;
          source.frequency.value = 440 * 2**((key-69)/12);
          if (type === 'kick') {
            source.frequency.setValueAtTime(168,t);
            source.frequency.exponentialRampToValueAtTime(55,t+.085);
          }
          source.connect(gain);
        }
        source.start(t);
        source.stop(end);
      };
      const motifs = [
        [76,81,74,77], [72,77,74,69], [81,79,76,72], [74,67,72,76],
        [77,74,81,84], [82,79,74,69], [77,72,74,65], [67,76,79,74]
      ];
      roots.forEach((root,bar)=>{
        const t=bar*4;
        const third = [50,43].includes(root) ? 3 : 4;
        if (calm) {
          [root,root+third,root+7,root+14].forEach(k=>note(t,k,4,.035,'sine',.24));
          note(t,root-12,3,.105,'triangle',.04);
          note(t+2.5,root-5,1.5,.062,'triangle');
          motifs[bar].forEach((k,i)=>{
            const a=t+[0,1.5,2,3.25][i];
            note(a,k,1.25,.075,'sine',.014);
            note(a,k+12,.44,.014);
            note(a+.375,k,.6,.018);
          });
          note(t+2,0,.21,.022,'hat');
        } else {
          const bass = boss ? root : root-12;
          const pattern = boss ? [0,0,12,0,7,0,12,1] : [0,7,12,19,12,7,12,14];
          pattern.forEach((interval,i)=>{
            const a=t+i*.5;
            note(a,bass+interval+(boss?0:12),.49,boss?.115:.065,'triangle');
            note(a+.25,0,.12,i%2?.022:.04,'hat');
          });
          for (const pos of (boss?[0,1.5,2,2.75,3.5]:[0,1,2,3])) note(t+pos,0,.6,.17,'kick');
          if (boss) {
            [0,1.5,3].forEach(pos=>{
              note(t+pos,root+19,.74,.053,'triangle');
              note(t+pos,root+12,.86,.065,'triangle');
            });
            note(t+2,0,.4,.085,'hat');
          } else {
            motifs[bar].forEach((k,i)=>{
              note(t+i+.5,k,.8,.099);
              note(t+i+.75,k+12,.25,.024);
            });
          }
        }
      });
      return mix.startRendering();
    }
    change(scene) {
      this.scene = scene;
      this.sync();
    }
    sync() {
      const ctx = this.ctx;
      if (!ctx) return;
      const target = this.enabled && !this.paused && !document.hidden ? this.scene : '';
      if (this.current?.scene === target) return;
      const now = ctx.currentTime;
      if (this.current) {
        const {source,gain,start,scene} = this.current;
        if (scene === 'wave') this.offset = (now-start)%source.buffer.duration;
        const fade = target ? .23 : .055;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value,now);
        gain.gain.linearRampToValueAtTime(0,now+fade);
        source.stop(now+fade+.01);
        this.current = null;
      }
      if (!target) return;
      if (!this.buffers.has(target)) {
        this.buffers.set(target,null);
        this.render(target).then(buffer=>{
          this.buffers.set(target,buffer);
          this.sync();
        }).catch(()=>this.buffers.delete(target));
      }
      const buffer = this.buffers.get(target);
      if (!buffer) return;
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain).connect(this.output);
      gain.gain.setValueAtTime(0,now);
      gain.gain.linearRampToValueAtTime(target==='wave'?.62:.47,now+.19);
      source.onended = () => { source.disconnect(); gain.disconnect(); };
      const offset = target==='wave' ? this.offset : 0;
      source.start(now,offset);
      this.current = {source,gain,start:now-offset,scene:target};
    }
  }
  const music = new BattleMusic();
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this._muted = false;
      this.voices = new Set();
      this.lastOrb = -1;
      this.lastStrike = -1;
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.stop();
        else if (this.ctx && (!this.muted || music.enabled)) this.unlock();
      });
    }
    get muted() { return this._muted; }
    set muted(value) {
      this._muted = value;
      if (value) this.stop();
      else this.unlock();
    }
    stop() {
      for (const voice of this.voices) {
        voice.stop();
        voice.disconnect();
      }
      this.voices.clear();
    }
    unlock() {
      if (this.muted && !music.enabled) return;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        try {
          const ctx = new AC();
          const bus = ctx.createGain();
          bus.gain.value = .68;
          const limiter = ctx.createDynamicsCompressor();
          limiter.threshold.value = -13;
          limiter.ratio.value = 8;
          limiter.attack.value = .003;
          limiter.release.value = .11;
          bus.connect(limiter).connect(ctx.destination);
          // One reusable mono air burst for blade, membrane and shell textures.
          this.air = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .42), ctx.sampleRate);
          const data = this.air.getChannelData(0);
          for (let i=0;i<data.length;i++) data[i] = Math.random()*2-1;
          this.bus = bus;
          this.ctx = ctx;
          music.attach(ctx, limiter);
        } catch { return; }
      }
      if (this.ctx.state !== 'running' && !this.resuming) {
        this.resuming = this.ctx.resume().catch(() => {}).finally(() => { this.resuming = null; });
      }
    }
    tone(freq, endFreq, dur, type = 'sine', vol = .14, delay = 0) {
      if (!this.ctx || this.muted || document.hidden || this.ctx.state !== 'running' || this.voices.size >= 16) return;
      const ctx = this.ctx, now = ctx.currentTime + delay;
      const noise = type === 'air';
      const source = noise ? ctx.createBufferSource() : ctx.createOscillator();
      const gain = ctx.createGain();
      let pitch;
      if (noise) {
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = .85;
        source.buffer = this.air;
        source.connect(filter).connect(gain);
        pitch = filter.frequency;
      } else {
        source.type = type;
        source.connect(gain);
        pitch = source.frequency;
      }
      pitch.setValueAtTime(freq, now);
      pitch.exponentialRampToValueAtTime(endFreq, now+dur);
      const peak = now + (noise ? Math.min(.025,dur*.18) : .004);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(vol, peak);
      gain.gain.exponentialRampToValueAtTime(.0001,now+dur);
      gain.connect(this.bus);
      this.voices.add(source);
      source.onended = () => {
        this.voices.delete(source);
        source.disconnect();
        gain.disconnect();
      };
      source.start(now);
      source.stop(now+dur);
    }
    playWhoosh(tier) {
      if (!this.ctx || this.ctx.currentTime-this.lastStrike < .085) return;
      this.tone(2600+tier*280,370,.145,'air',.23);
      this.tone(620+tier*53,145,.105,'triangle',.055);
    }
    playCorrect(combo) {
      this.lastStrike = this.ctx?.currentTime ?? -1;
      this.tone(3800,690,.098,'air',.28);
      this.tone(310,83,.14,'sine',.25);
      this.tone(580,1250,.077,'sine',.12,.022);
      const f = 640 * Math.pow(1.08, Math.min(combo,8));
      this.tone(f,f*1.015,.26,'sine',.13,.065);
      if (combo >= 2) this.tone(f*1.5,f*1.52,.25,'sine',.09,.125);
      if (combo >= 3) this.tone(f*2,f*2,.29,'sine',.06,.18);
    }
    playFeverStart() {
      this.tone(270,3400,.4,'air',.38);
      this.tone(110,460,.32,'triangle',.16);
      for (let i=0;i<5;i++) this.tone(450+i*165,840+i*245,.12,'sine',.11,.06+i*.052);
    }
    playFeverOrb(multi) {
      if (!this.ctx || this.ctx.currentTime-this.lastOrb < .048) return;
      this.lastOrb = this.lastStrike = this.ctx.currentTime;
      const f = 450 + Math.min(10,multi)*79;
      this.tone(f,f*1.65,.115,'sine',.16);
      this.tone(1600,420,.065,'air',.19);
      if (multi >= 3) this.tone(f*1.6,f*1.66,.13,'sine',.065,.025);
    }
    playAtp() {
      [880, 1174.66, 1318.51].forEach((f, i) => this.tone(f, f * 1.04, 0.22, 'triangle', 0.13, i * 0.05));
    }
    playCryo() {
      [1046.5, 1318.51, 1567.98].forEach((f, i) => this.tone(f, f * 0.92, 0.26, 'sine', 0.11, i * 0.045));
    }
    playBossStart() {
      this.tone(260,66,.56,'triangle',.24);
      this.tone(1500,180,.4,'air',.4);
      this.tone(175,85,.35,'sine',.21,.17);
    }
    playBossHit(hp) {
      this.lastStrike = this.ctx?.currentTime ?? -1;
      this.tone(215,78,.12,'triangle',.28);
      this.tone(4200,630,.105,'air',.32);
      const f = 720 + (8-hp)*86;
      this.tone(f,f*.82,.145,'sine',.12,.012);
      if (hp <= 2) this.tone(f*1.55,f*1.4,.17,'sine',.075,.035);
    }
    playBossClear() {
      this.stop();
      this.tone(225,57,.4,'sine',.34);
      this.tone(4600,230,.41,'air',.46);
      this.tone(750,2650,.24,'air',.2,.09);
      [523.25,659.25,783.99,1046.5,1318.51,1567.98].forEach((f,i) =>
        this.tone(f,f,.29,'sine',.14,.065+i*.056));
    }
    playWrong(shielded) {
      if (shielded) {
        this.tone(660, 880, 0.18, 'sine', 0.13);
      } else {
        this.tone(185, 68, 0.26, 'triangle', 0.15);
      }
    }
    playVictory() {
      [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51].forEach((f, i) => this.tone(f, f, 0.28, 'triangle', 0.14, i * 0.08));
    }
  }

  // URL 參數解析
  const urlParams = new URLSearchParams(window.location.search);
  const urlUnit = urlParams.get('unit') || urlParams.get('file') || '';
  const urlQCount = parseInt(urlParams.get('qcount') || '', 10);
  const isTeacherPreview = urlParams.get('preview') === 'teacher' && urlParams.get('student') !== '1';
  const isLockedDispatch = !isTeacherPreview && (!!urlUnit || urlParams.get('student') === '1');
  const timerOff = urlParams.get('timer') === 'off';

  const sfx = new SoundEngine();
  const el = (id) => document.getElementById(id);

  let renderer = null;
  let manifestUnits = [];
  let currentUnitFile = urlUnit || 'FAST_DEFAULT';
  let currentUnitTitle = '精選快問快答';
  let targetQCount = Number.isFinite(urlQCount) && urlQCount >= 3 && urlQCount <= 50 ? urlQCount : DEFAULT_Q_COUNT;
  let selectedSpeed = 'normal';
  const cachedUnitPools = new Map();

  const state = {
    started: false,
    finished: false,
    paused: false,
    phase: 'idle', // idle | wave | explain | fever | boss | draft | retry | awards | finished
    pool: [],
    questions: [],
    qIndex: 0,
    totalQ: DEFAULT_Q_COUNT,
    hearts: 3,
    maxHearts: 4,
    shieldCharges: 0,
    cryoCharges: 1,
    combo: 0,
    maxCombo: 0,
    slashStreak: 0,
    maxSlashBurst: 0,
    bladeTier: 1,
    score: 0,
    firstTryCorrect: 0,
    correctSinceSpecial: 0,
    bossKills: 0,
    skills: {},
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
    quickDraws: 0,
    subModeLeft: 0,
    subModeTotal: 0,
    subModeInterval: null,
    pendingTimer: null,
    isBonusMode: false
  };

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

  // 共用題庫載入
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
      el('briefingLockedText').textContent = `🎯 本局指定：${currentUnitTitle}（共 ${targetQCount} 題${timerOff ? ' · 不限時友善模式' : ''}）— 專心揮刀斬開正解！`;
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

  // 光刃進化判定
  function computeBladeTier(combo, correct) {
    if (combo >= 8 || correct >= 12) return 5;
    if (combo >= 6 || correct >= 8) return 4;
    if (combo >= 4 || correct >= 5) return 3;
    if (combo >= 2 || correct >= 2) return 2;
    return 1;
  }

  function getBladeMeta(tier) {
    const tiers = window.BIO_BLADE_TIERS || [{ tier: 1, name: '玻片微米刀', icon: '🔬' }];
    return tiers[Math.max(0, Math.min(tiers.length - 1, tier - 1))];
  }

  function showWaveBanner(text) {
    const banner = el('waveBanner');
    if (!banner || !text) return;
    banner.textContent = text;
    banner.classList.add('show');
    clearTimeout(banner._t);
    banner._t = setTimeout(() => banner.classList.remove('show'), 2100);
  }

  function updateHUD() {
    const qNum = Math.min(state.qIndex + 1, Math.max(1, state.totalQ));
    el('qProgressBadge').textContent = `🎯 第 ${qNum} / ${state.totalQ} 題`;
    const meta = getBladeMeta(state.bladeTier);
    el('bladeTierBadge').textContent = `${meta.icon} ${meta.name}`;
    el('slashStreakBadge').textContent = `⚔️ 連斬 ×${state.slashStreak}`;
    el('heartsDisplay').textContent = '💎'.repeat(Math.max(0, state.hearts)) + (state.shieldCharges > 0 ? `🛡️×${state.shieldCharges}` : '');
    el('maxSlashDisplay').textContent = String(state.maxSlashBurst);
    el('comboDisplay').textContent = `×${state.combo}`;
    el('scoreDisplay').textContent = state.score.toLocaleString();
    el('cryoCountText').textContent = String(state.cryoCharges);
    el('btnCryoFocus').disabled = state.cryoCharges <= 0 || state.phase !== 'wave' || state.paused;
    el('btnCryoFocus').classList.toggle('is-active', !!(renderer && renderer.isCryoActive()));
    renderSkillBar();
  }

  function renderSkillBar() {
    const wrap = el('arsenalSlots');
    const owned = SKILL_CATALOG.filter((s) => (state.skills[s.id] || 0) > 0);
    if (!owned.length) {
      wrap.innerHTML = '<span class="arsenal-empty">連對 3 題觸發狂熱噴泉，並解鎖酵素秘技三選一！</span>';
      return;
    }
    wrap.innerHTML = owned.map((s) => `<span class="arsenal-pill">${s.icon} ${s.name} <span class="lv">Lv.${state.skills[s.id]}</span></span>`).join('');
  }

  function stopTimers() {
    if (state.qTimerInterval) { clearInterval(state.qTimerInterval); state.qTimerInterval = null; }
    if (state.subModeInterval) { clearInterval(state.subModeInterval); state.subModeInterval = null; }
    if (state.pendingTimer) { clearTimeout(state.pendingTimer); state.pendingTimer = null; }
  }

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

    state.questions = sourceList.slice(0, Math.min(desiredCount, sourceList.length)).map(shuffleQuestionOptions);
    state.totalQ = state.questions.length;
    state.qIndex = 0;
    state.hearts = 3;
    state.shieldCharges = isBonus ? 1 : 0;
    state.cryoCharges = isBonus ? 2 : 1;
    state.combo = 0;
    state.maxCombo = 0;
    state.slashStreak = 0;
    state.maxSlashBurst = 0;
    state.bladeTier = isBonus ? 2 : 1;
    state.score = 0;
    state.firstTryCorrect = 0;
    state.quickDraws = 0;
    state.correctSinceSpecial = 0;
    state.bossKills = 0;
    state.skills = {};
    state.mistakes = [];
    state.retryList = [];
    state.retryIndex = 0;
    state.recovered = 0;
    state.started = true;
    state.finished = false;
    state.paused = false;
    music.paused = false;
    state.pausedAccumMs = 0;
    state.pauseStartMs = 0;
    state.startTimeMs = Date.now();

    stopTimers();
    el('missionEnd').classList.remove('active');
    el('explanationModal').classList.remove('active');
    el('draftModal').classList.remove('active');
    el('feverOverlayBar').classList.add('hidden');
    el('reportModal').classList.remove('active');

    renderer.resetAll();
    renderer.setSpeedScale(selectedSpeed === 'slow' ? 0.72 : 1.0);
    renderer.setBladeTier(state.bladeTier);
    renderer.setWideBladeLevel(0);
    renderer.setPaused(false);

    updateHUD();
    enterQuestionWave();
  }

  function enterQuestionWave() {
    stopTimers();
    el('feverOverlayBar').classList.add('hidden');
    el('sliceHintTag').classList.remove('hidden');

    if (state.qIndex >= state.totalQ) {
      startDebrief();
      return;
    }

    state.phase = 'wave';
    music.change('wave');
    const q = state.questions[state.qIndex];
    const num = state.qIndex + 1;
    const isBossUpcoming = (num % 5 === 0) || (state.totalQ < 5 && num === state.totalQ);

    el('qNumberBadge').textContent = isBossUpcoming ? `第 ${num} / ${state.totalQ} 題 · 魔王前哨` : `第 ${num} / ${state.totalQ} 題`;
    el('qDiffBadge').textContent = q.difficulty || '中';
    el('qActionHint').textContent = isBossUpcoming
      ? '👑 答對本題將召喚「巨型變異魔王細胞核」連斬戰！'
      : '滑動揮刀切開正解細胞，或點下方標本卡發動「居合追光斬」！';
    el('questionText').textContent = q.question;

    // 渲染四色標本參照卡（完整顯示文字，點擊觸發居合追光斬）
    const grid = el('optionsGrid');
    grid.innerHTML = '';
    q.options.forEach((optText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'specimen-btn';
      btn.dataset.idx = String(idx);
      btn.innerHTML = `<span class="opt-letter">${LABELS[idx]}</span><span class="opt-text">${escapeHtml(optText)}</span><span class="opt-slash-tag">⚡ 追光斬</span>`;
      btn.addEventListener('click', () => {
        sfx.unlock();
        if (state.phase !== 'wave' || state.paused) return;
        const ok = renderer.triggerGuidedSlash(idx);
        if (!ok) handleCellResult(idx, idx === q.answer);
      });
      grid.appendChild(btn);
    });

    fitLandscapeQuestion();
    const pattern = renderer.spawnQuestionWave(q.options, q.answer, {
      pillLabels: extractOptionKeywords(q.options),
      includeExtraBomb: state.qIndex >= 3 && Math.random() < 0.45,
      spawnAtp: (state.hearts < 3 && Math.random() < 0.42) || (state.skills.atp > 0 && Math.random() < 0.4)
    });
    if (pattern && state.qIndex > 0) showWaveBanner(`✨ ${pattern.name}`);

    updateHUD();
    startQuestionTimer();
  }

  function fitLandscapeQuestion() {
    const shell = el('appShell');
    shell.classList.remove('dense-question');
    if (!matchMedia('(orientation:landscape) and (min-width:721px) and (max-width:1440px)').matches) return;
    const bottom = el('specimenDock').getBoundingClientRect().bottom;
    shell.classList.toggle('dense-question', bottom > shell.getBoundingClientRect().bottom - 5);
  }
  window.addEventListener('resize', fitLandscapeQuestion);

  function startQuestionTimer() {
    if (timerOff || state.finished) return;
    state.qTimerLeft = getQuestionDuration();
    renderQTimer();
    state.qTimerInterval = setInterval(() => {
      if (state.paused || state.phase !== 'wave' || state.finished) return;
      state.qTimerLeft = Math.max(0, state.qTimerLeft - 0.25);
      renderQTimer();
      if (state.qTimerLeft <= 0) {
        clearInterval(state.qTimerInterval);
        state.qTimerInterval = null;
        handleMistakeOrHazard('timeout');
      }
    }, 250);
  }

  function renderQTimer() {
    const wrap = el('timerWrap');
    const txt = el('timerText');
    const bar = el('timerBarFill');
    const total = getQuestionDuration();
    const elapsed = total - state.qTimerLeft;
    const ceil = Math.ceil(state.qTimerLeft);
    const inSpeedZone = elapsed <= QUICK_DRAW_SEC && state.qTimerLeft > 0;
    txt.textContent = inSpeedZone ? `⚡ ${ceil}s` : `${ceil}s`;
    bar.style.width = `${(state.qTimerLeft / total) * 100}%`;
    wrap.classList.toggle('speed-zone', inSpeedZone);
    wrap.classList.toggle('urgent', ceil <= 6);
  }

  function lockSpecimenButtons(correctIdx, pickedIdx) {
    const grid = el('optionsGrid');
    Array.from(grid.children).forEach((btn, i) => {
      btn.disabled = true;
      if (i === correctIdx) btn.classList.add('is-correct');
      else if (i === pickedIdx) btn.classList.add('is-wrong');
    });
  }

  function handleCellResult(optIdx, isCorrect) {
    if (state.phase !== 'wave' || state.finished) return;
    stopTimers();
    const q = state.questions[state.qIndex];
    lockSpecimenButtons(q.answer, optIdx);

    if (isCorrect) {
      state.firstTryCorrect += 1;
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.slashStreak += 1;
      state.maxSlashBurst = Math.max(state.maxSlashBurst, state.slashStreak);
      state.correctSinceSpecial += 1;

      const elapsedSec = timerOff ? 99 : (getQuestionDuration() - state.qTimerLeft);
      const isQuickDraw = !timerOff && elapsedSec <= QUICK_DRAW_SEC;
      if (isQuickDraw) state.quickDraws += 1;
      const basePts = isQuickDraw ? 150 : 100;
      const mult = 1 + (state.skills.atp || 0) * 0.25 + (state.combo >= 3 ? 0.5 : 0);
      const pts = Math.round(basePts * mult);
      state.score += pts;

      const newTier = computeBladeTier(state.combo, state.firstTryCorrect);
      if (newTier > state.bladeTier) {
        state.bladeTier = newTier;
        renderer.setBladeTier(newTier);
        const bm = getBladeMeta(newTier);
        showWaveBanner(`⬆️ 光刃進化！${bm.icon} ${bm.name}`);
      } else if (isQuickDraw) {
        showWaveBanner(`⚡ 疾風一閃！+${pts} 技巧分`);
      }

      sfx.playCorrect(state.combo);
      updateHUD();

      const num = state.qIndex + 1;
      const triggerBoss = (num % 5 === 0) || (state.totalQ < 5 && num === state.totalQ);
      state.pendingTimer = setTimeout(() => {
        if (state.finished) return;
        if (triggerBoss) startBossEncounter();
        else if (state.correctSinceSpecial >= 3) {
          state.correctSinceSpecial = 0;
          startFeverEncounter();
        } else {
          state.qIndex += 1;
          enterQuestionWave();
        }
      }, 650);
    } else {
      handleMistakeOrHazard('wrong', optIdx);
    }
  }

  function handleMistakeOrHazard(reason, pickedIdx = -1) {
    if (state.phase !== 'wave' || state.finished) return;
    stopTimers();
    state.phase = 'explain';
    music.change('');
    const q = state.questions[state.qIndex];
    lockSpecimenButtons(q.answer, pickedIdx);
    renderer.clearRound();

    let shielded = false;
    if (state.shieldCharges > 0) {
      state.shieldCharges -= 1;
      shielded = true;
    } else {
      state.combo = 0;
      state.slashStreak = 0;
      state.hearts -= 1;
      if (state.hearts <= 0) {
        // 課堂公平原則：確保每位學生完成全部老師指派題數
        state.hearts = 2;
        state.score = Math.max(0, state.score - 50);
        showWaveBanner('💔 心核緊急重啟 (-50 積分) · 繼續完成全部題目');
      }
    }

    sfx.playWrong(shielded);
    state.mistakes.push({
      original: pickedIdx >= 0 ? '首答選了「' + q.options[pickedIdx] + '」' : reason === 'bomb' ? '碰到病毒' : '超過作答時間',
      qNum: state.qIndex + 1,
      question: q.question,
      correctOption: `${LABELS[q.answer]} ${q.options[q.answer]}`,
      explanation: q.explanation,
      priority: reason === 'bomb' ? 3 : 2
    });

    const badge = el('expBadge');
    badge.className = `exp-badge ${shielded ? 'shielded' : ''}`;
    if (shielded) badge.textContent = '🛡️ 細胞壁護盾抵擋傷害！';
    else if (reason === 'bomb') badge.textContent = '💥 斬到刺突病毒炸彈！';
    else if (reason === 'timeout') badge.textContent = '⏱️ 時間到！來複習一下';
    else badge.textContent = '❌ 斬錯細胞標本了';

    el('expTitle').textContent = reason === 'bomb' ? '小心帶刺病毒！快速校準觀念' : '快速校準一次觀念，下一題再斬！';
    el('expCorrectText').textContent = `${LABELS[q.answer]}：${q.options[q.answer]}`;
    el('expBodyText').textContent = q.explanation;
    el('explanationModal').classList.add('active');
    updateHUD();
  }

  function startFeverEncounter() {
    stopTimers();
    state.phase = 'fever';
    music.change('fever');
    const dur = FEVER_DURATION_SEC + (state.skills.fever || 0) * 1.2;
    state.subModeLeft = dur;
    state.subModeTotal = dur;
    el('sliceHintTag').classList.add('hidden');
    el('feverOverlayBar').classList.remove('hidden');
    state.feverStartScore = state.score;
    state.feverHits = 0;
    el('feverOverlayBar').dataset.battle = 'fever';
    el('feverSecText').textContent = dur.toFixed(1) + 's';
    el('feverProgressFill').style.width = '100%';
    el('feverBarTag').textContent = state.combo >= 3 ? '✦ 連對 ' + state.combo + ' 題！' : '✦ 狂熱噴泉';
    el('feverBarSub').textContent = '沒有病毒，盡情揮刀！';
    el('btnSkipFever').textContent = '跳過 →';
    sfx.playFeverStart();
    renderer.startFeverStorm(state.combo);

    state.subModeInterval = setInterval(() => {
      if (state.paused || state.phase !== 'fever') return;
      state.subModeLeft = Math.max(0, state.subModeLeft - 0.1);
      el('feverSecText').textContent = `${state.subModeLeft.toFixed(1)}s`;
      el('feverProgressFill').style.width = `${(state.subModeLeft / state.subModeTotal) * 100}%`;
      if (state.subModeLeft <= 0) {
        finishFeverAndOpenDraft();
      }
    }, 100);
  }

  function finishFeverAndOpenDraft() {
    stopTimers();
    el('feverOverlayBar').classList.add('hidden');
    renderer.clearRound();
    openSkillDraft();
  }

  function openSkillDraft() {
    const candidates = SKILL_CATALOG.filter((s) => (state.skills[s.id] || 0) < s.maxLv);
    if (!candidates.length) {
      state.qIndex += 1;
      enterQuestionWave();
      return;
    }
    state.phase = 'draft';
    music.change('');
    el('feverOverlayBar').classList.remove('surge');
    el('feverResult').textContent = state.feverHits
      ? '狂熱噴泉　斬開 ' + state.feverHits + ' 顆　+' + (state.score - state.feverStartScore) + ' 分'
      : '狂熱噴泉完成　秘技已解鎖';
    const picks = shuffle(candidates).slice(0, 3);
    const grid = el('draftCardsGrid');
    grid.innerHTML = '';
    picks.forEach((sk) => {
      const nextLv = (state.skills[sk.id] || 0) + 1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'draft-option';
      btn.dataset.skill = sk.id;
      btn.innerHTML = `
        <span class="draft-icon" aria-hidden="true"></span>
        <span class="draft-tag">${sk.tag} · Lv.${nextLv}</span>
        <strong class="draft-name">${sk.name}</strong>
        <span class="draft-desc">${sk.desc}</span>
        <span class="draft-pick">${nextLv > 1 ? "升級" : "覺醒"}這項秘技</span>
      `;
      btn.addEventListener('click', () => {
        sfx.playAtp();
        state.skills[sk.id] = nextLv;
        if (sk.id === 'cryo') state.cryoCharges += 2;
        if (sk.id === 'wide') renderer.setWideBladeLevel(nextLv);
        if (sk.id === 'shield') {
          state.shieldCharges += 1;
          state.hearts = Math.min(state.maxHearts, state.hearts + 1);
        }
        el('draftModal').classList.remove('active');
        updateHUD();
        state.qIndex += 1;
        enterQuestionWave();
        showWaveBanner(`${sk.icon} 覺醒：${sk.name} Lv.${nextLv}`);
      });
      grid.appendChild(btn);
    });
    el('draftModal').classList.add('active');
  }

  function startBossEncounter() {
    stopTimers();
    state.phase = 'boss';
    music.change('boss');
    state.subModeLeft = BOSS_DURATION_SEC;
    state.subModeTotal = BOSS_DURATION_SEC;
    el('sliceHintTag').classList.add('hidden');
    el('feverOverlayBar').classList.remove('hidden');
    el('feverOverlayBar').dataset.battle = 'boss';
    el('feverSecText').textContent = BOSS_DURATION_SEC.toFixed(1) + 's';
    el('feverProgressFill').style.width = '100%';
    el('feverBarTag').textContent = '👑 魔王核降臨';
    el('feverBarSub').textContent = '來回劃過魔王核，擊碎 8 層護盾！';
    el('btnSkipFever').textContent = '下一題 →';
    sfx.playBossStart();
    renderer.startBossBattle(8);

    state.subModeInterval = setInterval(() => {
      if (state.paused || state.phase !== 'boss') return;
      state.subModeLeft = Math.max(0, state.subModeLeft - 0.1);
      el('feverSecText').textContent = `${state.subModeLeft.toFixed(1)}s`;
      el('feverProgressFill').style.width = `${(state.subModeLeft / state.subModeTotal) * 100}%`;
      if (state.subModeLeft <= 0) {
        finishBossAndAdvance();
      }
    }, 100);
  }

  function finishBossAndAdvance() {
    stopTimers();
    el('feverOverlayBar').classList.add('hidden');
    renderer.clearRound();
    state.qIndex += 1;
    enterQuestionWave();
  }

  // Top 3 錯題戰報
  function populateReportModal(showReplay) {
    const acc = state.totalQ > 0 ? Math.round((state.firstTryCorrect / state.totalQ) * 100) : 0;
    const bm = getBladeMeta(state.bladeTier);
    el('reportStatsGrid').innerHTML = `
      <div class="report-stat"><span class="k">首答正確率</span><span class="v">${acc}%</span></div>
      <div class="report-stat"><span class="k">最終光刃</span><span class="v">${bm.icon} Lv.${state.bladeTier}</span></div>
      <div class="report-stat"><span class="k">最高連斬</span><span class="v">${state.maxSlashBurst}</span></div>
      <div class="report-stat"><span class="k">技巧積分</span><span class="v">${state.score}</span></div>
    `;
    const mList = el('reportMistakesList');
    mList.innerHTML = state.mistakes.map((m,i) =>
      '<details class="mistake-item"' + (i===0?' open':'') + '><summary class="mq">第 ' + m.qNum + ' 題　' + escapeHtml(m.question) +
      '</summary><div class="me">' + escapeHtml(m.original) + '</div><div class="ma">正解　' + escapeHtml(m.correctOption) +
      '</div><div class="me">' + escapeHtml(m.explanation) + '</div></details>'
    ).join('') || '<div class="all-clear-note">' + (state.finished ? '全題答對！下一局挑戰更高連斬。' : '目前沒有錯題，繼續保持！') + '</div>';
    el('btnReplayFromReport').classList.toggle('hidden', !showReplay);
  }

  // 完賽錯題重斬覆盤 ＋ 雙成就
  function startDebrief() {
    stopTimers();
    state.endMs = Date.now() - state.startTimeMs - state.pausedAccumMs;
    state.retryList = [...state.mistakes].sort((a, b) => b.priority - a.priority).slice(0, 3);
    state.retryIndex = 0;
    state.recovered = 0;
    state.phase = 'retry';
    music.change('');
    renderer.setPaused(true);
    el('missionEnd').classList.add('active');
    renderDebriefStep();
  }

  function renderDebriefStep() {
    const item = state.retryList[state.retryIndex];
    el('missionEnd').dataset.stage = item ? 'retry' : 'awards';
    el('missionEnd').querySelector('.end-card').scrollTop = 0;
    const grid = el('retryOptions');
    const feedback = el('endFeedback');
    const next = el('endNext');
    grid.innerHTML = '';
    feedback.innerHTML = '';
    next.classList.add('hidden');

    if (!item) {
      state.phase = 'awards';
      const pct = state.totalQ > 0 ? Math.round((state.firstTryCorrect / state.totalQ) * 100) : 0;
      const knowledge = state.firstTryCorrect === state.totalQ ? '全題精通' : pct >= 80 ? '觀念達人' : '微觀見習生';
      const bm = getBladeMeta(state.bladeTier);
      const perfect = state.firstTryCorrect === state.totalQ;
      el('endLabel').textContent = '✦　細胞流光斬　／　本局勳章　✦';
      el('endTitle').textContent = perfect ? '全題精通，完美通關！' : state.recovered ? '重斬成功，找回 ' + state.recovered + ' 題！' : '挑戰完成，收下你的勳章！';
      feedback.innerHTML = `
        <div class="medals-grid">
          <div class="medal-box">生物知識<strong>${knowledge}</strong><span>首答 ${state.firstTryCorrect} / ${state.totalQ} 題 · ${pct}%</span></div>
          <div class="medal-box">酵素刀法<strong>${bm.name}</strong><span>光刃 Lv.${state.bladeTier} · 最高連斬 ×${state.maxSlashBurst}</span></div>
        </div>
        <div>技巧積分 <b>${state.score}</b>　魔王擊破 <b>${state.bossKills}</b> 次　用時 ${formatDuration(state.endMs)}</div>
        <div class="goal">下局目標　${perfect ? '保持全對，挑戰 ' + (state.maxSlashBurst+1) + ' 連斬' : '首答答對 ' + (state.firstTryCorrect+1) + ' 題，比這次多一題'}</div>
        ${state.retryList.length ? '重斬答對 ' + state.recovered + ' / ' + state.retryList.length + ' 題，不影響首答成績。' : ''}
      `;
      next.textContent = '查看成績與再挑戰選項 →';
      next.classList.remove('hidden');
      next.onclick = () => {
        el('missionEnd').classList.remove('active');
        finishGame();
      };
      return;
    }

    const q = shuffleQuestionOptions(state.questions[item.qNum - 1]);
    el('endLabel').textContent = `重斬 ${state.retryIndex + 1} / ${state.retryList.length}　·　原第 ${item.qNum} 題　·　不影響首答成績`;
    el('endTitle').textContent = q.question;
    let answered = false;
    q.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.innerHTML = `<span class="opt-letter">${LABELS[i]}</span><span class="opt-text">${escapeHtml(opt)}</span>`;
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        Array.from(grid.children).forEach((b) => { b.disabled = true; });
        grid.children[q.answer].classList.add('is-correct');
        const ok = i === q.answer;
        if (ok) { state.recovered += 1; sfx.playCorrect(2); }
        else btn.classList.add('is-wrong');
        feedback.innerHTML = '<div class="recap"><strong>' + (ok ? '重斬成功！' : '再看一次關鍵觀念') +
          '</strong>　' + escapeHtml(item.original) + '<div>正解　' + escapeHtml(q.options[q.answer]) +
          '</div>' + escapeHtml(q.explanation) + '</div>';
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

  // Student identity confirmation can delay creation of the shared result card.
  function watchBladeResult(accuracyPct) {
    const observer = new MutationObserver(() => {
      const card = document.querySelector('#resultModal #bgsResultCard');
      if (!card) return;
      observer.disconnect();
      const tag = card.querySelector('.bgs-theme-tag');
      const title = card.querySelector('.bgs-title');
      const subtitle = card.querySelector('.bgs-subtitle');
      if (tag) tag.textContent = '細胞流光斬　／　挑戰戰報';
      if (title) title.textContent = '顯微戰場挑戰完成！';
      if (subtitle) subtitle.textContent = '首答答對 ' + state.firstTryCorrect + ' / ' + state.totalQ + ' 題　·　魔王擊破 ' + state.bossKills + ' 次';
      const summary = subtitle?.nextElementSibling;
      if (!summary) return;
      summary.classList.add('blade-summary');
      const value = summary.children[1];
      if (!value) return;
      const detail = document.createElement('span');
      detail.textContent = getBladeMeta(state.bladeTier).name + '　·　最高連斬 ×' + state.maxSlashBurst;
      value.textContent = accuracyPct + ' 分';
      value.appendChild(detail);
    });
    observer.observe(document.body, {childList:true});
  }

  function finishGame() {
    if (state.finished) return;
    state.finished = true;
    state.phase = 'finished';
    music.change('');
    stopTimers();
    renderer.setPaused(true);
    sfx.playVictory();

    const accuracyPct = state.totalQ > 0 ? Math.round((state.firstTryCorrect / state.totalQ) * 100) : 0;
    const durationStr = formatDuration(state.endMs || (Date.now() - state.startTimeMs));
    const bm = getBladeMeta(state.bladeTier);
    const errorCount = state.mistakes.length;
    const keywords = errorCount === 0
      ? '全對無錯題'
      : state.mistakes.slice(0, 3).map((m) => `第${m.qNum}題`).join('、');

    populateReportModal(true);

    if (typeof window.showScoreSubmitModal === 'function') {
      watchBladeResult(accuracyPct);
      window.showScoreSubmitModal({
        theme: 'scifi',
        gameTitle: GAME_TITLE,
        gameId: GAME_ID,
        score: accuracyPct,
        scoreDisplay: `${accuracyPct} 分（${bm.icon} ${bm.name} · 最高 ${state.maxSlashBurst} 連斬）`,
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

  function activateCryoFocus() {
    if (state.phase !== 'wave' || state.paused || state.cryoCharges <= 0) return;
    if (renderer.isCryoActive()) return;
    state.cryoCharges -= 1;
    sfx.playCryo();
    renderer.activateCryo(4.2);
    updateHUD();
  }

  function togglePause() {
    if (!state.started || state.finished || state.phase === 'retry' || state.phase === 'awards') return;
    state.paused = !state.paused;
    music.paused = state.paused;
    music.sync();
    if (state.paused) sfx.stop();
    else sfx.unlock();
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

  // An explicit custom choice survives matching a preset, even mid-edit.
  let customMode = false;
  function applyCountSelection(val, customInputEl) {
    customMode = val === 'custom';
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
    const isPreset = !customMode && presets.includes(String(targetQCount));
    [['qCountSelect', 'customQCountInput'], ['briefingQCountSelect', 'briefingCustomQCount']].forEach(([selId, inpId]) => {
      const sel = el(selId);
      const inp = el(inpId);
      if (!sel || !inp) return;
      sel.value = isPreset ? String(targetQCount) : 'custom';
      inp.value = String(targetQCount);
      inp.classList.toggle('hidden', isPreset);
    });
    if (!state.started) {
      el('qProgressBadge').textContent = `🎯 第 1 / ${targetQCount} 題`;
      el('qNumberBadge').textContent = `第 1 / ${targetQCount} 題`;
    }
  }

  function bindEvents() {
    document.querySelectorAll('#speedGroup .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#speedGroup .seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedSpeed = btn.dataset.speed === 'slow' ? 'slow' : 'normal';
        renderer?.setSpeedScale(selectedSpeed === 'slow' ? 0.72 : 1.0);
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
      enterQuestionWave();
    });

    el('btnSkipFever').addEventListener('click', () => {
      if (state.phase === 'fever') finishFeverAndOpenDraft();
      else if (state.phase === 'boss') finishBossAndAdvance();
    });

    el('btnCryoFocus').addEventListener('click', () => {
      sfx.unlock();
      activateCryoFocus();
    });

    el('briefingUnitSelect').addEventListener('change', (e) => {
      currentUnitFile = e.target.value;
      el('unitSelect').value = currentUnitFile;
      const found = manifestUnits.find((u) => u.file === currentUnitFile);
      currentUnitTitle = found ? found.label : cleanTitle(currentUnitFile);
    });
    el('briefingQCountSelect').addEventListener('change', (e) => applyCountSelection(e.target.value, el('briefingCustomQCount')));
    el('briefingCustomQCount').addEventListener('input', (e) => {
      if (isLockedDispatch) return;
      targetQCount = clampCount(e.target.value);
      el('customQCountInput').value = String(targetQCount);
      if (!state.started) {
        el('qProgressBadge').textContent = '🎯 第 1 / ' + targetQCount + ' 題';
        el('qNumberBadge').textContent = '第 1 / ' + targetQCount + ' 題';
      }
    });
    el('briefingCustomQCount').addEventListener('blur', () => syncCountControlsUI());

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
    el('btnMusic').addEventListener('click', () => {
      music.enabled = !music.enabled;
      if (music.enabled) sfx.unlock();
      music.sync();
      el('btnMusic').setAttribute('aria-pressed', String(music.enabled));
      el('btnMusic').title = music.enabled ? '關閉背景音樂' : '開啟背景音樂';
    });
    el('btnSound').addEventListener('click', () => {
      sfx.unlock();
      sfx.muted = !sfx.muted;
      el('btnSound').setAttribute('aria-pressed', String(!sfx.muted));
      el('btnSound').textContent = sfx.muted ? '🔇' : '🔊';
    });

    window.addEventListener('keydown', (e) => {
      if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
      if (e.code === 'Space' && state.started && !state.finished && state.phase !== 'retry' && state.phase !== 'awards') {
        e.preventDefault();
        togglePause();
      } else if ((e.key === 'f' || e.key === 'F' || e.key === 'Shift') && state.phase === 'wave') {
        activateCryoFocus();
      }
    });
  }

  // 接聽大廳一統一外殼登入完成事件（教師預覽亦由此唯一入口啟動）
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
    renderer = new window.BioBladeRenderer(el('sliceCanvas'), {
      onFirstGesture: () => sfx.unlock(),
      onWhoosh: (tier) => sfx.playWhoosh(tier),
      onCellSlice: (optIdx, isCorrect) => handleCellResult(optIdx, isCorrect),
      onBombSlice: () => handleMistakeOrHazard('bomb'),
      onAtpSlice: () => {
        sfx.playAtp();
        state.score += 60;
        if (state.hearts < state.maxHearts) state.hearts += 1;
        updateHUD();
      },
      onCryoSlice: () => {
        sfx.playCryo();
        state.score += 30;
        updateHUD();
      },
      onFeverSlice: (multi) => {
        sfx.playFeverOrb(multi);
        state.score += 35 + (multi >= 2 ? multi * 10 : 0);
        state.feverHits++;
        el('feverBarSub').textContent = '斬開 ' + state.feverHits + ' 顆　+' + (state.score - state.feverStartScore) + ' 分';
        el('feverOverlayBar').classList.toggle('surge', multi >= 3);
        state.slashStreak += 1;
        state.maxSlashBurst = Math.max(state.maxSlashBurst, state.slashStreak);
        updateHUD();
      },
      onBossHit: (hp, maxHp) => {
        if (hp > 0) sfx.playBossHit(hp);
        state.score += 25;
        state.slashStreak += 1;
        state.maxSlashBurst = Math.max(state.maxSlashBurst, state.slashStreak);
        el('feverBarSub').textContent = hp <= 2 ? '最後衝刺！還差 ' + hp + ' 斬' : '已擊碎 ' + (maxHp - hp) + ' / ' + maxHp + '　繼續來回劃！';
        updateHUD();
      },
      onBossDefeated: () => {
        el('feverOverlayBar').dataset.battle = 'won';
        el('feverBarTag').textContent = '★ 挑戰成功';
        el('feverBarSub').textContent = '護盾全破！魔王核已擊敗';
        music.change('');
        sfx.playBossClear();
        state.score += 300;
        state.bossKills += 1;
        updateHUD();
        stopTimers();
        state.pendingTimer = setTimeout(() => {
          finishBossAndAdvance();
        }, 720);
      },
      onWaveMissed: () => {
        if (state.phase === 'wave' && !state.paused) {
          const q = state.questions[state.qIndex];
          if (q) renderer.spawnQuestionWave(q.options, q.answer, { pillLabels: extractOptionKeywords(q.options), spawnAtp: false });
        }
      }
    });

    bindEvents();
    await loadManifestUnits();
    syncCountControlsUI();
  });
})();

// Only decorate the shared dialogs mounted in this game. Keep controls and validation intact.
(() => {
  const panels = new Map([
    ['bgsLoginOverlay', ['學生登入','細胞流光斬','確認班級、座號，輸入你的真實姓名。']],
    ['bgsConfirmOverlay', ['身分確認','這是你的挑戰資料嗎？','核對資料並閱讀載具公約，再進入顯微戰場。']],
    ['bgsPromptIdOverlay', ['成績登記','挑戰完成，請核對資料','確認班級、座號與真實全名後再交卷。']],
    ['identityVerifyModal', ['平板身分覆核']],
    ['identityConfirmModal', ['交卷確認']]
  ]);
  function decorate(panel) {
    const copy = panels.get(panel.id);
    if (!copy || panel.classList.contains('blade-entry')) return;
    const card = panel.querySelector('.bgs-card');
    const title = card?.querySelector('.bgs-title');
    const subtitle = card?.querySelector('.bgs-subtitle');
    if (!title || !subtitle) return;
    panel.classList.add('blade-entry');
    const hero = document.createElement('header');
    hero.className = 'entry-hero';
    const tag = card.querySelector('.bgs-theme-tag');
    if (tag) tag.parentElement.remove();
    const label = document.createElement('div');
    label.className = 'modal-eyebrow';
    label.textContent = '細胞流光斬　／　' + copy[0];
    hero.append(label, title);
    if (copy[1]) {
      title.textContent = copy[1];
      subtitle.textContent = copy[2];
      hero.append(subtitle);
    }
    card.prepend(hero);
    const start = card.querySelector('#bgsBtnStart');
    if (start) start.textContent = '我已核對身分並同意遵守公約，進入戰場 →';
    card.querySelectorAll('.bgs-form-group').forEach(group => {
      const select = group.querySelector('select');
      const fieldLabel = group.querySelector('label');
      if (fieldLabel && select?.id) fieldLabel.htmlFor = select.id;
    });
  }
  const observer = new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (node.nodeType === 1) decorate(node);
    }
  });
  observer.observe(document.body, {childList:true});
  for (const id of panels.keys()) {
    const panel = document.getElementById(id);
    if (panel) decorate(panel);
  }
})();

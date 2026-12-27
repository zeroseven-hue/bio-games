/**
 * 極速生物超跑：生態環島大獎賽 BIO-GT — v3.0 商業街機核心與動態音響引擎 (game.js)
 *  - 多層次 Web Audio：防破音壓縮器 + 五階車款動態雙振盪器引擎 + 換檔渦輪洩壓聲 + Horizon Synthwave 輕快 BGM
 *  - 教室友善三段音訊模式：🔊 全開（音樂+引擎+音效） / 🎵 純音效（無音樂） / 🔇 靜音
 *  - 進化進度提示、三格黃金狂熱充能燈、新車進化光環動畫、尾流超車爆發與改裝晶片嵌入動畫
 */
(function () {
  'use strict';

  const GAME_TITLE = '🏎️ 極速生物超跑：生態環島大獎賽';
  const GAME_ID = 'bio-gt';
  const QUESTION_TIME_NORMAL = 28;
  const QUESTION_TIME_SLOW = 38;
  const QUICK_BOOST_SEC_BASE = 8;
  const FEVER_DURATION_SEC = 4.5;
  const DEFAULT_Q_COUNT = 10;
  const LABELS = ['A', 'B', 'C', 'D'];
  const TIER_THRESHOLDS = [
    { tier: 1, minCombo: 0, name: '溪谷巡航吉普', icon: '🚙' },
    { tier: 2, minCombo: 2, name: '疾風敞篷跑車', icon: '🏎️' },
    { tier: 3, minCombo: 4, name: '獵豹碳纖超跑', icon: '⚡' },
    { tier: 4, minCombo: 6, name: '電漿渦輪概念車', icon: '🔥' },
    { tier: 5, minCombo: 8, name: '黃金聖光磁浮車', icon: '👑' }
  ];

  // 智慧選項差異關鍵字濃縮（給賽道龍門看板顯示，免上下眼跳）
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

    const negRe = /(不|無|未|非|缺乏|沒有|永遠|絕對|唯一|僅|只|減半|增加|減少|擴張|收縮)/;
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
      if (sharedSuf.length >= 3 && core.length - sharedSuf.length >= 2) core = core.slice(0, core.length - sharedSuf.length);
      if (core.length < 2) core = raw;

      const clauses = core.split(/[，。；、！？,.;!?]/).map((c) => c.trim()).filter((c) => c.length >= 2);
      if (clauses.length > 1) {
        let best = clauses[0];
        let bestScore = -1;
        for (const cl of clauses) {
          let sc = 0;
          if (negRe.test(cl)) sc += 5;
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

  // 25 題精選國中生物核心試題（FAST_DEFAULT / 離線備援）
  const FAST_BIOLOGY_QUESTIONS = [
    { question: '植物細胞具有，而動物細胞通常缺乏的支撐保護構造是？', options: ['細胞壁', '細胞膜', '細胞質', '細胞核'], answer: 0, difficulty: '易', explanation: '植物細胞外層有纖維素構成的細胞壁，能保護並維持細胞形狀。' },
    { question: '細胞內負責進行呼吸作用、產生能量（ATP）的「發電廠」是？', options: ['粒線體', '葉綠體', '液胞', '核糖體'], answer: 0, difficulty: '易', explanation: '粒線體能分解養分釋放能量供生命活動使用。' },
    { question: '使用複式顯微鏡觀察時，若視野太暗，應該優先調整哪個構造？', options: ['光圈或反光鏡', '細調節輪', '目鏡倍率', '載玻片位置'], answer: 0, difficulty: '易', explanation: '調大光圈或使用凹面反光鏡可讓更多光線進入視野。' },
    { question: '在複式顯微鏡下觀察字母「b」，看到的影像會是什麼？', options: ['q', 'd', 'p', 'b'], answer: 0, difficulty: '易', explanation: '複式顯微鏡成像上下顛倒、左右相反，旋轉 180° 即為 q。' },
    { question: '將紅血球放入「濃食鹽水」中會發生什麼現象？', options: ['失水萎縮', '吸水膨脹破裂', '體積不變', '分裂增殖'], answer: 0, difficulty: '中', explanation: '水分會由低濃度（細胞內）往高濃度（濃食鹽水）滲透出去導致萎縮。' },
    { question: '酵素（酶）的主要化學成分屬於哪一類物質？', options: ['蛋白質', '醣類', '脂質', '纖維素'], answer: 0, difficulty: '易', explanation: '絕大多數酵素由蛋白質構成，高溫容易使其變性失活。' },
    { question: '人體消化系統中，同時負責消化與吸收大部分養分的器官是？', options: ['小腸', '胃', '大腸', '食道'], answer: 0, difficulty: '易', explanation: '小腸內壁有大量絨毛可大大增加吸收表面積。' },
    { question: '膽汁由哪一個器官製造，並儲存在哪裡？', options: ['肝臟製造、膽囊儲存', '膽囊製造、肝臟儲存', '胰臟製造、小腸儲存', '胃製造、膽囊儲存'], answer: 0, difficulty: '中', explanation: '肝臟製造膽汁送至膽囊濃縮儲存，可將脂質乳化成小油滴。' },
    { question: '植物體內負責將根部吸收的水分向上輸送至葉片的組織是？', options: ['木質部', '韌皮部', '形成層', '表皮組織'], answer: 0, difficulty: '易', explanation: '木質部單向向上運輸水分與礦物質；韌皮部運輸養分。' },
    { question: '葉片行光合作用時，氣體主要經由表皮上的哪個構造進出？', options: ['氣孔', '角質層', '葉脈', '根毛'], answer: 0, difficulty: '易', explanation: '氣孔由一對保衛細胞圍成，負責氣體進出與蒸散作用。' },
    { question: '人體血液中負責攜帶氧氣的血球是？', options: ['紅血球', '白血球', '血小板', '淋巴球'], answer: 0, difficulty: '易', explanation: '紅血球內含血紅素，能與氧氣結合送往全身細胞。' },
    { question: '人體心臟四個腔室中，肌肉壁最厚、壓血至全身的是？', options: ['左心室', '右心室', '左心房', '右心房'], answer: 0, difficulty: '中', explanation: '左心室須將充氧血泵送至主動脈並流遍全身，因此心肌壁最厚。' },
    { question: '防止靜脈血液逆流、確保單向流回心臟的構造是？', options: ['瓣膜', '絨毛', '纖毛', '微血管'], answer: 0, difficulty: '易', explanation: '心臟與靜脈內皆有瓣膜，可避免血液倒流。' },
    { question: '受傷流血時，主要協助血液凝固止血的血液成分是？', options: ['血小板', '紅血球', '白血球', '血漿'], answer: 0, difficulty: '易', explanation: '血小板在傷口破裂釋放凝血物質，形成血塊防止持續失血。' },
    { question: '人體呼吸時，氧氣在肺泡與微血管之間交換的原理是？', options: ['擴散作用', '滲透作用', '主動運輸', '酵素催化'], answer: 0, difficulty: '易', explanation: '氣體皆由高濃度往低濃度自然擴散交換。' },
    { question: '「手碰到熱鍋立刻縮回」的反射動作，其控制中樞位於？', options: ['脊髓', '大腦', '小腦', '腦幹'], answer: 0, difficulty: '易', explanation: '四肢反射動作由脊髓直接下令，爭取最短避險時間。' },
    { question: '人體控制呼吸與心跳等基本生命現象的「生命中樞」是？', options: ['腦幹', '大腦', '小腦', '脊髓'], answer: 0, difficulty: '易', explanation: '腦幹負責維持呼吸、心跳、體溫與吞嚥等基本生命機能。' },
    { question: '當人體血糖濃度過高時，胰島會分泌哪一種激素來降低血糖？', options: ['胰島素', '升糖素', '腎上腺素', '甲狀腺素'], answer: 0, difficulty: '易', explanation: '胰島素促進細胞吸收葡萄糖並轉存為肝糖，以降低血糖。' },
    { question: '天氣炎熱時，人體維持體溫恆定的正常生理反應是？', options: ['流汗增加、微血管擴張', '顫抖產熱、血管收縮', '停止排汗', '豎毛肌收縮'], answer: 0, difficulty: '中', explanation: '皮膚微血管擴張可加速散熱，汗液蒸發更能帶走大量熱能。' },
    { question: '人體排出代謝廢物「尿素」最主要的器官是？', options: ['腎臟', '肝臟', '肺臟', '心臟'], answer: 0, difficulty: '易', explanation: '肝臟將氨轉為毒性較低的尿素，再由腎臟過濾成尿液排出。' },
    { question: '下列何者屬於植物的「無性生殖」？', options: ['落地生根葉緣長新芽', '種子播種繁殖', '花粉傳播受精', '開花結果'], answer: 0, difficulty: '易', explanation: '利用營養器官繁殖不經配子結合，屬於無性生殖。' },
    { question: '減數分裂產生配子後，染色體數目會變成體細胞的多少？', options: ['一半（1n）', '維持不變（2n）', '兩倍（4n）', '四倍（8n）'], answer: 0, difficulty: '中', explanation: '減數分裂經一次複製與兩次分裂，讓染色體減半以維持世代恆定。' },
    { question: '人類捲舌（A）為顯性，Aa × Aa 的子代出現不捲舌（aa）機率為？', options: ['1/4（25%）', '1/2（50%）', '3/4（75%）', '0%'], answer: 0, difficulty: '中', explanation: 'Aa × Aa 產生 AA：Aa：aa = 1：2：1，故 aa 佔 1/4。' },
    { question: '將葉片煮沸後放入酒精隔水加熱，酒精的主要目的是？', options: ['溶解葉綠素', '軟化細胞壁', '檢驗澱粉', '補充水分'], answer: 0, difficulty: '易', explanation: '酒精可溶去綠色葉綠素，方便後續碘液變色觀察。' },
    { question: '在生態系中，能將動植物遺體分解回無機物的角色是？', options: ['分解者', '生產者', '初級消費者', '次級消費者'], answer: 0, difficulty: '易', explanation: '分解者（如細菌、真菌）負責將有機物分解歸還自然循環。' }
  ];

  const SKILL_CATALOG = [
    { id: 'shield', icon: '🛡️', name: '碳纖防撞保險桿', tag: '防護改裝', desc: '立即補充 1 層碳纖防撞護盾，抵擋誤撞閉鎖龍門震盪！' },
    { id: 'focus', icon: '⏳', name: 'ABS 煞車子彈時間', tag: '操控改裝', desc: '立即補充 2 次煞車凝神，從容看清關鍵字不慌亂！' },
    { id: 'magnet', icon: '🧲', name: '渦流進氣磁場', tag: '收集改裝', desc: '擴大磁場吸取鄰近車道 ⚡ 晶球，每次收集額外加分！' },
    { id: 'engine', icon: '🔥', name: '雙渦輪增壓器', tag: '極速改裝', desc: '疾風破門加分窗口延長 3 秒，氮氣衝破爆發更高分！' }
  ];

  // ---------- 商業街機級多層次 Web Audio 引擎 ----------
  class GTAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.mode = 'all'; // 'all' | 'sfx' | 'mute'
      this.engineOsc1 = null;
      this.engineOsc2 = null;
      this.engineFilter = null;
      this.engineGain = null;
      this.bgmTimer = null;
      this.bgmStep = 0;
      this.bgmActive = false;
      this.bgmFever = false;
      this.lastGear = 1;
    }

    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        // 防破音 DynamicsCompressor 總匯流排
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 8;
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.85;
        this.master.connect(comp).connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    }

    cycleMode() {
      if (this.mode === 'all') this.mode = 'sfx';
      else if (this.mode === 'sfx') this.mode = 'mute';
      else this.mode = 'all';

      if (this.mode === 'mute') {
        this.silenceContinuous();
      } else if (this.mode === 'sfx') {
        this.stopBgm();
      } else if (this.bgmActive) {
        this.startBgm(this.bgmFever);
      }
      return this.mode;
    }

    ensureEngine() {
      this.unlock();
      if (!this.ctx || !this.master || this.engineOsc1) return;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.value = 65;
      osc2.frequency.value = 130;
      filter.type = 'lowpass';
      filter.frequency.value = 220;
      gain.gain.value = 0.0001;
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain).connect(this.master);
      osc1.start();
      osc2.start();
      this.engineOsc1 = osc1;
      this.engineOsc2 = osc2;
      this.engineFilter = filter;
      this.engineGain = gain;
    }

    updateEngine({ speed, tier, gear, nitro, active }) {
      if (!this.ctx || !this.engineGain) return;
      const now = this.ctx.currentTime;
      const audible = active && this.mode !== 'mute';
      if (!audible) {
        this.engineGain.gain.setTargetAtTime(0.0001, now, 0.06);
        return;
      }

      // Five distinct engine voices by vehicle tier
      const tierSpecs = {
        1: { base: 52, ratio: 1.5, type: 'sawtooth', filt: 210, gain: 0.022 }, // Jeep low rumble
        2: { base: 68, ratio: 2.0, type: 'sawtooth', filt: 290, gain: 0.024 }, // Roadster crisp
        3: { base: 82, ratio: 2.02, type: 'sawtooth', filt: 360, gain: 0.026 }, // Carbon GT growl
        4: { base: 98, ratio: 2.5, type: 'square', filt: 420, gain: 0.021 },   // Plasma turbine
        5: { base: 118, ratio: 1.498, type: 'triangle', filt: 520, gain: 0.026 } // Maglev fifth chord
      };
      const spec = tierSpecs[tier] || tierSpecs[1];
      if (this.engineOsc1.type !== spec.type) this.engineOsc1.type = spec.type;

      const rpmNorm = Math.max(0, Math.min(1.4, (speed - 80) / 220));
      const freq = spec.base + rpmNorm * (nitro ? 96 : 64);
      this.engineOsc1.frequency.setTargetAtTime(freq, now, 0.07);
      this.engineOsc2.frequency.setTargetAtTime(freq * spec.ratio, now, 0.07);
      this.engineFilter.frequency.setTargetAtTime(nitro ? spec.filt * 1.9 : spec.filt, now, 0.08);
      this.engineGain.gain.setTargetAtTime(nitro ? spec.gain * 1.5 : spec.gain, now, 0.09);

      // Subtle turbo flutter when upshifting gear
      if (gear > this.lastGear && active && speed > 140) {
        this.playTurboFlutter();
      }
      this.lastGear = gear;
    }

    startBgm(isFever = false) {
      this.bgmActive = true;
      this.bgmFever = isFever;
      if (this.mode !== 'all') return;
      this.unlock();
      if (!this.ctx || !this.master) return;
      clearInterval(this.bgmTimer);
      const stepMs = isFever ? 128 : 162; // Crisp upbeat Horizon-style groove
      const bassPattern = isFever
        ? [110, 110, 146.83, 130.81, 164.81, 164.81, 196.0, 146.83]
        : [110, 110, 87.31, 98.0, 110, 110, 130.81, 98.0];
      const arpNotes = isFever
        ? [440, 523.25, 659.25, 880, 783.99, 659.25, 587.33, 659.25]
        : [220, 261.63, 329.63, 392.0, 329.63, 261.63, 293.66, 329.63];

      this.bgmTimer = setInterval(() => {
        if (!this.bgmActive || this.mode !== 'all' || !this.ctx || this.ctx.state !== 'running') return;
        const idx = this.bgmStep % 8;
        const now = this.ctx.currentTime;

        // Warm low-pass synthwave bass (never masks reading)
        const bOsc = this.ctx.createOscillator();
        const bFilt = this.ctx.createBiquadFilter();
        const bGain = this.ctx.createGain();
        bOsc.type = 'sawtooth';
        bOsc.frequency.setValueAtTime(bassPattern[idx], now);
        bFilt.type = 'lowpass';
        bFilt.frequency.setValueAtTime(isFever ? 640 : 320, now);
        bGain.gain.setValueAtTime(0.001, now);
        bGain.gain.linearRampToValueAtTime(isFever ? 0.048 : 0.028, now + 0.015);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + stepMs / 1000 * 0.9);
        bOsc.connect(bFilt).connect(bGain).connect(this.master);
        bOsc.start(now);
        bOsc.stop(now + stepMs / 1000);

        // Light sunny arpeggio shimmer on alternating beats
        if (isFever || idx % 2 === 0) {
          const aOsc = this.ctx.createOscillator();
          const aGain = this.ctx.createGain();
          aOsc.type = isFever ? 'triangle' : 'sine';
          aOsc.frequency.setValueAtTime(arpNotes[idx], now);
          aGain.gain.setValueAtTime(0.001, now);
          aGain.gain.linearRampToValueAtTime(isFever ? 0.032 : 0.016, now + 0.012);
          aGain.gain.exponentialRampToValueAtTime(0.001, now + stepMs / 1000 * 0.85);
          aOsc.connect(aGain).connect(this.master);
          aOsc.start(now);
          aOsc.stop(now + stepMs / 1000);
        }

        this.bgmStep += 1;
      }, stepMs);
    }

    stopBgm() {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }

    silenceContinuous() {
      this.stopBgm();
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
      }
    }

    tone(freq, endFreq, dur, type = 'sine', vol = 0.1, delay = 0) {
      if (this.mode === 'mute') return;
      this.unlock();
      if (!this.ctx || !this.master) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(35, endFreq), now + dur);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain).connect(this.master);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    playNoiseBurst(dur = 0.09, freq = 1400, vol = 0.06) {
      if (this.mode === 'mute') return;
      this.unlock();
      if (!this.ctx || !this.master) return;
      const bufSize = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = freq;
      filt.Q.value = 1.6;
      const gain = this.ctx.createGain();
      gain.gain.value = vol;
      src.connect(filt).connect(gain).connect(this.master);
      src.start();
    }

    playTurboFlutter() {
      this.playNoiseBurst(0.075, 2200, 0.032);
    }

    playLaneSwitch() {
      this.tone(360, 620, 0.055, 'triangle', 0.075);
      this.playNoiseBurst(0.055, 1600, 0.038);
    }

    playBoost() {
      this.tone(140, 760, 0.25, 'sawtooth', 0.075);
      this.playNoiseBurst(0.18, 950, 0.055);
    }

    playPickup(isFever) {
      this.tone(720, 1120, 0.08, 'sine', 0.085);
      if (isFever) this.tone(1120, 1540, 0.1, 'triangle', 0.07, 0.04);
    }

    playOvertake() {
      this.tone(420, 960, 0.16, 'triangle', 0.08);
      this.playNoiseBurst(0.14, 1800, 0.045);
    }

    playGood(combo) {
      const baseScale = combo >= 5 ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
      baseScale.forEach((f, i) => this.tone(f, f * 1.015, 0.19, 'triangle', 0.105, i * 0.042));
      this.playNoiseBurst(0.08, 3200, 0.028); // subtle crystal shimmer
    }

    playUpgrade() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, f, 0.2, 'triangle', 0.115, i * 0.055));
    }

    playWrong(shielded) {
      if (shielded) {
        this.tone(480, 760, 0.16, 'sine', 0.095);
        this.tone(240, 140, 0.16, 'triangle', 0.07, 0.03);
      } else {
        // Gentle muffled thud (never harsh for classroom)
        this.tone(165, 62, 0.24, 'triangle', 0.13);
        this.playNoiseBurst(0.1, 480, 0.05);
      }
    }

    playFocus() {
      [783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, f * 0.92, 0.19, 'sine', 0.08, i * 0.04));
    }

    playVictory() {
      this.silenceContinuous();
      [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5].forEach((f, i) => this.tone(f, f, 0.24, 'triangle', 0.12, i * 0.075));
    }
  }

  // URL 參數解析
  const urlParams = new URLSearchParams(window.location.search);
  const urlUnit = urlParams.get('unit') || urlParams.get('file') || '';
  const urlQCount = parseInt(urlParams.get('qcount') || '', 10);
  const isTeacherPreview = urlParams.get('preview') === 'teacher' && urlParams.get('student') !== '1';
  const isLockedDispatch = !isTeacherPreview && (!!urlUnit || urlParams.get('student') === '1');
  const timerOff = urlParams.get('timer') === 'off';

  const sfx = new GTAudio();
  const el = (id) => document.getElementById(id);

  let renderer = null;
  let manifestUnits = [];
  let currentUnitFile = urlUnit || 'FAST_DEFAULT';
  let currentUnitTitle = '精選快問快答';
  let targetQCount = Number.isFinite(urlQCount) && urlQCount >= 3 && urlQCount <= 50 ? urlQCount : DEFAULT_Q_COUNT;
  let selectedSpeed = 'normal';
  let selectedChassis = 'aero';
  const cachedUnitPools = new Map();

  const state = {
    started: false,
    finished: false,
    paused: false,
    phase: 'idle', // idle | play | committing | explain | fever | draft | retry | awards | finished
    pool: [],
    questions: [],
    qIndex: 0,
    totalQ: DEFAULT_Q_COUNT,
    shields: 4,
    focusCharges: 1,
    combo: 0,
    maxCombo: 0,
    correctSinceFever: 0,
    orbsCount: 0,
    overtakesCount: 0,
    score: 0,
    firstTryCorrect: 0,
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
    telemetryInterval: null,
    feverLeft: 0,
    feverInterval: null,
    currentQ: null,
    bannerTimer: null,
    pendingTimer: null,
    answeredThisQ: false,
    lastTier: 1
  };

  function getQuestionDuration() {
    return selectedSpeed === 'slow' ? QUESTION_TIME_SLOW : QUESTION_TIME_NORMAL;
  }

  function getQuickThreshold() {
    return QUICK_BOOST_SEC_BASE + (state.skills.engine || 0) * 3;
  }

  function getCarTierFromCombo(combo) {
    if (combo >= 8) return 5;
    if (combo >= 6) return 4;
    if (combo >= 4) return 3;
    if (combo >= 2) return 2;
    return 1;
  }

  function getTierMeta(tier) {
    const map = window.BIOGT_CAR_TIERS || {};
    return map[tier] || { name: '溪谷巡航吉普', icon: '🚙', topKmh: 165 };
  }

  function getBiomeIdxForQuestion(idx, total) {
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
          : '請複習本單元的課本核心概念，確認正確龍門原因！'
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
      el('briefingLockedText').textContent = `🎯 本場指定：${currentUnitTitle}（共 ${targetQCount} 題${timerOff ? ' · 不限時友善模式' : ''}）— 衝破正確龍門！`;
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

  function showBanner(text, dur = 1900) {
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

  function startTelemetryLoop() {
    clearInterval(state.telemetryInterval);
    state.telemetryInterval = setInterval(() => {
      if (!renderer || !state.started) return;
      const spd = renderer.getSpeed();
      const gear = Math.max(1, Math.min(7, Math.floor(spd / 45)));
      el('teleSpeedNum').textContent = spd;
      el('speedHudDisplay').textContent = `${spd} km/h`;
      el('teleGear').textContent = `D${gear}`;
      el('teleNitroFill').style.width = `${renderer.getNitroEnergy()}%`;
      el('teleDist').textContent = `${renderer.getDistance()} m`;
      el('teleCamTag').textContent = renderer.cameraMode === 'cockpit' ? '座艙視角' : '追尾視角';

      // Real-time engine synth update synced to active gameplay only
      const racingNow = !state.paused && !state.finished && (state.phase === 'play' || state.phase === 'committing' || state.phase === 'fever');
      sfx.updateEngine({
        speed: spd,
        tier: getCarTierFromCombo(state.combo),
        gear,
        nitro: renderer.isNitroActive(),
        active: racingNow
      });
    }, 100);
  }

  function updateHUD() {
    const qShown = Math.min(state.qIndex + 1, Math.max(1, state.totalQ));
    el('qProgressBadge').textContent = `🏁 第 ${qShown} / ${state.totalQ} 題`;
    el('qNumberBadge').textContent = `第 ${qShown} / ${state.totalQ} 題`;

    const biomeIdx = getBiomeIdxForQuestion(state.qIndex, state.totalQ);
    const biome = (window.BIOGT_BIOMES || [])[biomeIdx];
    if (biome) {
      el('zoneBadge').textContent = `${biome.icon} ${biome.name}`;
      renderer?.setBiome(biomeIdx);
    }

    const tier = getCarTierFromCombo(state.combo);
    const tMeta = getTierMeta(tier);
    el('carTierBadge').textContent = `${tMeta.icon} ${tMeta.name}`;
    el('shieldsDisplay').textContent = state.shields > 0 ? String(state.shields) : '0';
    el('comboDisplay').textContent = `×${state.combo}`;
    el('orbDisplay').textContent = state.orbsCount;
    el('scoreDisplay').textContent = state.score.toLocaleString();
    el('focusCountText').textContent = state.focusCharges;
    el('btnFocusSlow').disabled = state.phase !== 'play' || state.focusCharges <= 0 || state.paused;
    el('btnNitroCommit').disabled = state.phase !== 'play' || state.paused;

    // Next-car evolution progress & 3-slot Fever charge indicator
    const nextTier = TIER_THRESHOLDS.find((t) => t.minCombo > state.combo);
    const nextEl = el('nextEvoText');
    if (nextEl) {
      nextEl.textContent = nextTier
        ? `再連對 ${nextTier.minCombo - state.combo} 題進化「${nextTier.icon} ${nextTier.name}」`
        : '👑 已達最高階黃金磁浮神車 MAX！';
    }
    const feverDots = el('feverChargeDots');
    if (feverDots) {
      feverDots.innerHTML = [0, 1, 2].map((i) => `<span class="fv-dot${i < state.correctSinceFever ? ' is-lit' : ''}"></span>`).join('');
    }

    const slots = el('arsenalSlots');
    const entries = Object.entries(state.skills).filter(([, c]) => c > 0);
    if (!entries.length) {
      slots.innerHTML = '<span class="arsenal-empty">連對 3 題開黃金尾流狂熱賽＋抽改裝！</span>';
    } else {
      slots.innerHTML = entries.map(([id, cnt]) => {
        const meta = SKILL_CATALOG.find((s) => s.id === id);
        return meta ? `<span class="arsenal-chip">${meta.icon} ${meta.name}${cnt > 1 ? ` ×${cnt}` : ''}</span>` : '';
      }).join('');
    }
  }

  async function prepareAndStartGame({ bonus = false } = {}) {
    stopTimers();
    const rawPool = await fetchUnitPool(currentUnitFile);
    state.pool = rawPool;

    let selected;
    if (bonus) {
      const hardPool = rawPool.filter((q) => q.difficulty === '難' || q.difficulty === '中');
      const source = hardPool.length >= 6 ? hardPool : rawPool;
      selected = shuffle(source).slice(0, Math.min(10, source.length));
    } else {
      const mixed = shuffle(rawPool);
      selected = [];
      while (selected.length < targetQCount) {
        selected.push(mixed[selected.length % mixed.length]);
      }
    }

    state.questions = selected.map(shuffleQuestionOptions);
    state.totalQ = state.questions.length;
    state.qIndex = 0;
    state.shields = selectedChassis === 'safari' ? 5 : 4;
    state.focusCharges = 1;
    state.combo = 0;
    state.maxCombo = 0;
    state.lastTier = 1;
    state.correctSinceFever = 0;
    state.orbsCount = 0;
    state.overtakesCount = 0;
    state.score = 0;
    state.firstTryCorrect = 0;
    state.skills = {};
    state.mistakes = [];
    state.retryList = [];
    state.retryIndex = 0;
    state.recovered = 0;
    state.started = true;
    state.finished = false;
    state.paused = false;
    state.startTimeMs = Date.now();
    state.pausedAccumMs = 0;
    state.pauseStartMs = 0;
    state.endMs = 0;

    renderer?.setCarState({
      tier: 1,
      chassis: selectedChassis,
      hasShield: state.shields > 0,
      hasMagnet: selectedChassis === 'aero',
      turboLevel: 0
    });
    renderer?.setPaused(false);
    sfx.ensureEngine();
    sfx.startBgm(false);
    startTelemetryLoop();
    showBanner(bonus ? '🔥 菁英加碼挑戰 10 題・全速衝刺！' : '🏎️ 綠燈起跑・生態環島大獎賽！', 1800);
    enterQuestion();
  }

  function enterQuestion() {
    if (state.qIndex >= state.totalQ) {
      startDebrief();
      return;
    }

    const q = state.questions[state.qIndex];
    state.currentQ = q;
    state.answeredThisQ = false;
    state.phase = 'play';

    const biomeIdx = getBiomeIdxForQuestion(state.qIndex, state.totalQ);
    const prevBiomeIdx = state.qIndex > 0 ? getBiomeIdxForQuestion(state.qIndex - 1, state.totalQ) : biomeIdx;
    if (biomeIdx !== prevBiomeIdx) {
      const b = (window.BIOGT_BIOMES || [])[biomeIdx];
      if (b) showBanner(`🛣️ 進入賽段：${b.icon} ${b.name}`, 2100);
    }

    el('qDiffBadge').textContent = q.difficulty === '難' ? '挑戰' : (q.difficulty === '易' ? '基礎' : '進階');
    el('questionText').textContent = q.question;

    const keywords = extractOptionKeywords(q.options);
    renderer?.prepareQuestion(keywords);

    const grid = el('optionsGrid');
    grid.innerHTML = '';
    q.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.dataset.index = String(i);
      btn.innerHTML = `<span class="opt-letter">${LABELS[i]}</span><span class="opt-text">${escapeHtml(opt)}</span>`;
      btn.addEventListener('pointerenter', () => {
        if (state.phase === 'play' && !state.paused) renderer?.setLane(i, false);
      });
      btn.addEventListener('click', () => {
        if (state.phase === 'play' && !state.paused) {
          sfx.unlock();
          submitAnswer(i);
        }
      });
      grid.appendChild(btn);
    });

    sfx.startBgm(false);
    startQuestionTimer();
    updateHUD();
  }

  function startQuestionTimer() {
    clearInterval(state.qTimerInterval);
    if (timerOff) return;
    const totalDur = getQuestionDuration();
    state.qTimerLeft = totalDur;
    updateTimerUI(totalDur);

    state.qTimerInterval = setInterval(() => {
      if (state.paused || state.phase !== 'play') return;
      state.qTimerLeft = Math.max(0, state.qTimerLeft - 0.1);
      updateTimerUI(totalDur);
      if (state.qTimerLeft <= 0) {
        clearInterval(state.qTimerInterval);
        const curLane = renderer ? renderer.getLane() : 0;
        submitAnswer(curLane, true);
      }
    }, 100);
  }

  function updateTimerUI(totalDur) {
    const pct = Math.max(0, Math.min(100, (state.qTimerLeft / totalDur) * 100));
    el('timerText').textContent = `${Math.ceil(state.qTimerLeft)}s`;
    el('timerBarFill').style.width = `${pct}%`;
    el('timerWrap').classList.toggle('is-urgent', state.qTimerLeft <= 6);
  }

  function submitAnswer(laneIdx, isTimeout = false) {
    if (state.phase !== 'play' || state.answeredThisQ || !state.currentQ) return;
    state.answeredThisQ = true;
    state.phase = 'committing';
    clearInterval(state.qTimerInterval);

    const q = state.currentQ;
    const isCorrect = !isTimeout && laneIdx === q.answer;
    Array.from(el('optionsGrid').children).forEach((b) => { b.disabled = true; });
    el('btnFocusSlow').disabled = true;
    el('btnNitroCommit').disabled = true;

    renderer?.commitLane(laneIdx, isCorrect);
  }

  function handleCommitImpact(chosenIdx, isCorrect) {
    const q = state.currentQ;
    if (!q) return;

    const opts = Array.from(el('optionsGrid').children);
    opts[q.answer]?.classList.add('is-correct');
    if (!isCorrect) opts[chosenIdx]?.classList.add('is-wrong');

    if (isCorrect) {
      state.firstTryCorrect += 1;
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.correctSinceFever += 1;

      const elapsed = getQuestionDuration() - state.qTimerLeft;
      const isQuick = !timerOff && elapsed <= getQuickThreshold();
      const chassisBonus = selectedChassis === 'aero' ? 1.15 : 1.0;
      const gained = Math.round((120 + Math.min(state.combo * 20, 140) + (isQuick ? 60 : 0)) * chassisBonus);
      state.score += gained;

      const newTier = getCarTierFromCombo(state.combo);
      renderer?.setCarState({ tier: newTier, hasShield: state.shields > 0, turboLevel: state.skills.engine || 0 });
      if (newTier > state.lastTier) {
        state.lastTier = newTier;
        const meta = getTierMeta(newTier);
        sfx.playUpgrade();
        renderer?.triggerEvolutionBurst();
        el('carTierBadge')?.classList.remove('tier-up-pulse');
        void el('carTierBadge')?.offsetWidth;
        el('carTierBadge')?.classList.add('tier-up-pulse');
        showBanner(`👑 座駕進化！解鎖「${meta.icon} ${meta.name}」`, 2300);
      } else {
        sfx.playGood(state.combo);
        if (isQuick) showBanner(`⚡ 極速甩尾破門 +${gained}`, 1200);
      }

      updateHUD();

      if (state.correctSinceFever >= 3 && state.qIndex + 1 < state.totalQ) {
        state.correctSinceFever = 0;
        state.pendingTimer = setTimeout(startFeverPhase, 420);
      } else {
        state.pendingTimer = setTimeout(() => {
          state.qIndex += 1;
          enterQuestion();
        }, 560);
      }
    } else {
      state.mistakes.push({
        qNum: state.qIndex + 1,
        question: q.question,
        chosenText: `${LABELS[chosenIdx]}. ${q.options[chosenIdx]}`,
        correctText: `${LABELS[q.answer]}. ${q.options[q.answer]}`,
        explanation: q.explanation
      });

      let shieldBlocked = false;
      if (state.shields > 0) {
        state.shields -= 1;
        shieldBlocked = true;
      }
      const hitTier = state.lastTier || 1;
      state.combo = 0;
      state.lastTier = 1;
      state.correctSinceFever = 0;
      renderer?.setCarState({ tier: 1, hasShield: state.shields > 0 });
      sfx.silenceContinuous();
      sfx.playWrong(shieldBlocked);
      updateHUD();
      openExplanationModal(q, chosenIdx, shieldBlocked, hitTier);
    }
  }

  function openExplanationModal(q, chosenIdx, shieldBlocked, hitTier = 1) {
    state.phase = 'explain';
    const banner = el('expPitBanner');
    if (banner) {
      banner.classList.toggle('is-damaged', !shieldBlocked);
      banner.classList.toggle('is-shielded', shieldBlocked);
    }
    const carImg = el('expCarImg');
    if (carImg) carImg.src = `art/car-tier${Math.max(1, Math.min(5, hitTier))}.webp?v=gt5`;
    el('expBadge').textContent = shieldBlocked ? '🛡️ 碳纖護盾擋下撞擊！' : '⚠️ 撞到閉鎖賽道龍門';
    el('expTitle').textContent = shieldBlocked ? '護盾吸收震盪，快確認正確答案！' : '維修站緊急檢修！';
    el('expSubNote').textContent = shieldBlocked
      ? `剩餘防撞護盾 ${state.shields} 層，下一座龍門繼續全速突破！`
      : '快速記下正確生物觀念，下一座龍門一舉奪回連擊！';
    el('expWrongText').textContent = `${LABELS[chosenIdx]}. ${q.options[chosenIdx]}`;
    el('expCorrectText').textContent = `${LABELS[q.answer]}. ${q.options[q.answer]}`;
    el('expBodyText').textContent = q.explanation;
    el('explanationModal').classList.add('active');
  }

  function startFeverPhase() {
    state.phase = 'fever';
    state.feverLeft = FEVER_DURATION_SEC;
    el('feverOverlayBar').classList.remove('hidden');
    el('feverSecText').textContent = `${FEVER_DURATION_SEC.toFixed(1)}s`;
    el('feverProgressFill').style.width = '100%';
    renderer?.startFeverMode();
    sfx.startBgm(true);
    sfx.playUpgrade();

    clearInterval(state.feverInterval);
    state.feverInterval = setInterval(() => {
      if (state.paused || state.phase !== 'fever') return;
      state.feverLeft = Math.max(0, state.feverLeft - 0.1);
      el('feverSecText').textContent = `${state.feverLeft.toFixed(1)}s`;
      el('feverProgressFill').style.width = `${(state.feverLeft / FEVER_DURATION_SEC) * 100}%`;
      if (state.feverLeft <= 0) finishFeverAndOpenDraft();
    }, 100);
  }

  function finishFeverAndOpenDraft() {
    clearInterval(state.feverInterval);
    state.feverInterval = null;
    el('feverOverlayBar').classList.add('hidden');
    renderer?.stopFeverMode();
    sfx.silenceContinuous();
    openSkillDraft();
  }

  function openSkillDraft() {
    state.phase = 'draft';
    const choices = shuffle(SKILL_CATALOG).slice(0, 3);
    const grid = el('draftCardsGrid');
    grid.innerHTML = '';
    choices.forEach((sk) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skill-card';
      btn.innerHTML = `
        <span class="chip-medallion">${sk.icon}</span>
        <span class="skill-card-tag">${sk.tag}</span>
        <h3>${sk.name}</h3>
        <p>${sk.desc}</p>
      `;
      btn.addEventListener('click', () => {
        sfx.unlock();
        sfx.playUpgrade();
        state.skills[sk.id] = (state.skills[sk.id] || 0) + 1;
        if (sk.id === 'shield') state.shields = Math.min(6, state.shields + 1);
        if (sk.id === 'focus') state.focusCharges += 2;
        if (sk.id === 'magnet') renderer?.setCarState({ hasMagnet: true });
        if (sk.id === 'engine') renderer?.setCarState({ turboLevel: state.skills.engine });
        el('draftModal').classList.remove('active');
        updateHUD();
        state.qIndex += 1;
        enterQuestion();
      });
      grid.appendChild(btn);
    });
    el('draftModal').classList.add('active');
  }

  function populateReportModal(isEnd) {
    const pct = state.totalQ > 0 ? Math.round((state.firstTryCorrect / state.totalQ) * 100) : 0;
    const bestTier = getCarTierFromCombo(state.maxCombo);
    el('reportStatsGrid').innerHTML = `
      <div class="report-stat-box"><small>首答正確率</small><strong>${pct}%</strong></div>
      <div class="report-stat-box"><small>最高連擊</small><strong>×${state.maxCombo}</strong></div>
      <div class="report-stat-box"><small>收集晶球</small><strong>${state.orbsCount}</strong></div>
      <div class="report-stat-box"><small>最高座駕</small><img src="art/car-tier${bestTier}.webp?v=gt5" class="report-car-img" alt="" /></div>
    `;
    const list = el('reportMistakesList');
    if (!state.mistakes.length) {
      list.innerHTML = '<div class="mistake-empty">🏆 目前零誤撞！表現超神，繼續保持滿血飆速！</div>';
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
    sfx.silenceContinuous();
    state.endMs = Math.max(1000, Date.now() - state.startTimeMs - state.pausedAccumMs);
    renderer?.setPaused(true);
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
      const knowledge = state.firstTryCorrect === state.totalQ ? '全對極速神' : pct >= 80 ? '環島王牌車手' : '潛力領航員';
      const bestTier = getCarTierFromCombo(state.maxCombo);
      const tMeta = getTierMeta(bestTier);
      el('endLabel').textContent = 'BIO-GT / 雙成就結算戰報';
      el('endTitle').textContent = `${tMeta.name} · 最高連擊 ×${state.maxCombo}`;
      feedback.innerHTML = `
        <div class="medals-grid">
          <div class="medal-box">
            <div>📘 生物知識勳章</div>
            <strong>${knowledge}</strong>
            <span>首答 ${state.firstTryCorrect} / ${state.totalQ} 題（${pct}%）</span>
          </div>
          <div class="medal-box">
            <div>🏆 傳說超跑勳章</div>
            <img src="art/car-tier${bestTier}.webp?v=gt5" class="medal-car-img" alt="${tMeta.name}" />
            <strong>${tMeta.name}</strong>
            <span>晶球 ${state.orbsCount} · 超車 ${state.overtakesCount} 次</span>
          </div>
        </div>
        <p style="margin:0;">${state.retryList.length ? `錯題重飆答對 ${state.recovered} / ${state.retryList.length} 題（不影響首答正式分數）。` : '全程零失誤，完美制霸生態環島大獎賽！'}</p>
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
    el('endLabel').textContent = `誤撞錯題重飆 ${state.retryIndex + 1} / ${state.retryList.length} · 不扣首答分數`;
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
        if (ok) { state.recovered += 1; sfx.playGood(2); }
        else btn.classList.add('is-wrong');
        feedback.textContent = (ok ? '衝破成功！' : `正確龍門是 ${LABELS[q.answer]}「${q.options[q.answer]}」。`) + ' ' + q.explanation;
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
    clearInterval(state.telemetryInterval);
    renderer?.setPaused(true);
    sfx.playVictory();

    const accuracyPct = state.totalQ > 0 ? Math.round((state.firstTryCorrect / state.totalQ) * 100) : 0;
    const durationStr = formatDuration(state.endMs || (Date.now() - state.startTimeMs));
    const tMeta = getTierMeta(getCarTierFromCombo(state.maxCombo));
    const errorCount = state.mistakes.length;
    const keywords = errorCount === 0
      ? '全對無錯題'
      : state.mistakes.slice(0, 3).map((m) => `第${m.qNum}題`).join('、');

    populateReportModal(true);

    if (typeof window.showScoreSubmitModal === 'function') {
      window.showScoreSubmitModal({
        theme: 'scifi',
        gameIcon: '🏎️',
        gameTitle: GAME_TITLE,
        gameId: GAME_ID,
        score: accuracyPct,
        scoreDisplay: `${accuracyPct} 分（${tMeta.icon} ${tMeta.name} · 最高 ×${state.maxCombo} 連擊）`,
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

  function activateFocusSlow() {
    if (state.phase !== 'play' || state.paused || state.focusCharges <= 0 || renderer?.isFocusSlow()) return;
    state.focusCharges -= 1;
    sfx.playFocus();
    renderer?.activateFocusSlow(4.5);
    updateHUD();
  }

  function toggleCamera() {
    if (!renderer) return;
    const mode = renderer.toggleCameraMode();
    el('btnCamMode').textContent = mode === 'cockpit' ? '🛞' : '🎥';
    el('teleCamTag').textContent = mode === 'cockpit' ? '座艙視角' : '追尾視角';
    showBanner(mode === 'cockpit' ? '🛞 切換至：透明座艙方向盤視角' : '🎥 切換至：追尾超跑視角', 1100);
    sfx.playLaneSwitch();
  }

  function togglePause() {
    if (!state.started || state.finished || state.phase === 'retry' || state.phase === 'awards') return;
    state.paused = !state.paused;
    renderer?.setPaused(state.paused);
    if (state.paused) {
      state.pauseStartMs = Date.now();
      sfx.silenceContinuous();
      el('teacherPauseModal').classList.add('active');
    } else {
      if (state.pauseStartMs) {
        state.pausedAccumMs += Date.now() - state.pauseStartMs;
        state.pauseStartMs = 0;
      }
      el('teacherPauseModal').classList.remove('active');
      if (state.phase === 'play' || state.phase === 'fever') sfx.startBgm(state.phase === 'fever');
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
      el('qProgressBadge').textContent = `🏁 第 1 / ${targetQCount} 題`;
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

    document.querySelectorAll('#chassisGroup .chassis-card').forEach((card) => {
      card.addEventListener('click', () => {
        document.querySelectorAll('#chassisGroup .chassis-card').forEach((c) => c.classList.remove('active'));
        card.classList.add('active');
        selectedChassis = card.dataset.chassis === 'safari' ? 'safari' : 'aero';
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

    el('btnSkipFever').addEventListener('click', finishFeverAndOpenDraft);
    el('btnCamMode').addEventListener('click', () => { sfx.unlock(); toggleCamera(); });

    el('btnSteerLeft').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      sfx.unlock();
      if (!state.paused && renderer) renderer.setLane(renderer.getLane() - 1, true);
    });
    el('btnSteerRight').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      sfx.unlock();
      if (!state.paused && renderer) renderer.setLane(renderer.getLane() + 1, true);
    });

    el('btnFocusSlow').addEventListener('click', () => { sfx.unlock(); activateFocusSlow(); });
    el('btnNitroCommit').addEventListener('click', () => {
      sfx.unlock();
      if (state.phase === 'play' && !state.paused && renderer) submitAnswer(renderer.getLane());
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

    // 教室友善三段音訊切換（全開 → 純音效 → 靜音）
    el('btnSound').addEventListener('click', () => {
      sfx.unlock();
      const mode = sfx.cycleMode();
      if (mode === 'all') {
        el('btnSound').textContent = '🔊';
        el('btnSound').title = '音訊模式：全開（音樂＋引擎＋音效）';
        showBanner('🔊 音訊：全開（競速音樂＋引擎音效）', 1200);
      } else if (mode === 'sfx') {
        el('btnSound').textContent = '🎵';
        el('btnSound').title = '音訊模式：純音效（關閉背景音樂）';
        showBanner('🎵 音訊：純音效模式（安靜讀題）', 1200);
      } else {
        el('btnSound').textContent = '🔇';
        el('btnSound').title = '音訊模式：完全靜音';
        showBanner('🔇 音訊：已完全靜音', 1100);
      }
    });

    // 切換瀏覽器分頁立即靜音防干擾
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) sfx.silenceContinuous();
      else if (state.started && !state.paused && !state.finished && (state.phase === 'play' || state.phase === 'fever')) {
        sfx.startBgm(state.phase === 'fever');
      }
    });

    window.addEventListener('keydown', (e) => {
      if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
      if (e.key === 'v' || e.key === 'V') {
        sfx.unlock();
        toggleCamera();
        return;
      }
      if (e.code === 'Space' && state.started && !state.finished && state.phase !== 'retry' && state.phase !== 'awards') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (state.paused) return;
      if (state.phase === 'play' || state.phase === 'fever') {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') renderer?.setLane(renderer.getLane() - 1, true);
        else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') renderer?.setLane(renderer.getLane() + 1, true);
        else if (['1', '2', '3', '4'].includes(e.key)) renderer?.setLane(Number(e.key) - 1, true);
      }
      if (state.phase === 'play') {
        if (e.key === 'Enter' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
          e.preventDefault();
          sfx.unlock();
          if (renderer) submitAnswer(renderer.getLane());
        } else if (e.key === 'f' || e.key === 'F' || e.key === 'Shift') {
          activateFocusSlow();
        }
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
    renderer = new window.BioGTRenderer(el('highwayCanvas'), {
      onFirstGesture: () => sfx.unlock(),
      onLaneSwitch: () => sfx.playLaneSwitch(),
      onBoostStart: () => sfx.playBoost(),
      onCommitLane: (idx) => submitAnswer(idx),
      onCommitImpact: (idx, isCorrect) => handleCommitImpact(idx, isCorrect),
      onHoverLane: (idx) => {
        Array.from(el('optionsGrid').children).forEach((b, i) => {
          b.classList.toggle('is-aimed', i === idx);
        });
      },
      onPickup: ({ type, isFever }) => {
        sfx.playPickup(isFever);
        if (type === 'shield') {
          state.shields = Math.min(6, state.shields + 1);
          renderer?.setCarState({ hasShield: state.shields > 0 });
        } else {
          state.orbsCount += 1;
          state.score += isFever ? 30 : 35 + (state.skills.magnet || 0) * 15;
        }
        updateHUD();
      },
      onSlipstreamOvertake: (_name, isFever) => {
        sfx.playOvertake();
        state.overtakesCount += 1;
        state.score += isFever ? 60 : 45;
        updateHUD();
      }
    });

    bindEvents();
    await loadManifestUnits();
    syncCountControlsUI();
  });
})();

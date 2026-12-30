/* =========================================================
   UFO 綁架大逃亡 — 核心遊戲邏輯 (零外部素材)
   ========================================================= */

// 1. 內建 24 題七年級生物題庫
const DEFAULT_QUESTIONS = [
  { question: "使用複式顯微鏡觀察細胞時，若影像過暗，應該調整哪個構造？", options: ["光圈與反光鏡", "粗調節輪", "細調節輪", "旋轉盤"], answer: 0, explanation: "光圈大小與反光鏡角度（平面／凹面）負責控制進光量。" },
  { question: "植物細胞與動物細胞相比，植物細胞通常多出哪兩項構造？", options: ["細胞核與粒線體", "細胞壁與葉綠體", "細胞膜與細胞質", "液泡與細胞核"], answer: 1, explanation: "植物細胞具有支持保護的細胞壁，以及行光合作用的葉綠體（綠色部位）。" },
  { question: "細胞中負責行呼吸作用、產生能量的「發電廠」是哪個胞器？", options: ["葉綠體", "液泡", "粒線體", "細胞核"], answer: 2, explanation: "粒線體分解養分釋放能量，供應細胞生命活動所需。" },
  { question: "物質從高濃度區域自然移動到低濃度區域的現象稱為什麼？", options: ["滲透作用", "擴散作用", "主動運輸", "光合作用"], answer: 1, explanation: "擴散作用不需消耗能量，粒子由高濃度向低濃度移動直到均勻分布。" },
  { question: "將紅血球放入清水中，紅血球會發生什麼變化？", options: ["萎縮皺掉", "維持原狀", "膨脹甚至破裂", "分裂成兩個"], answer: 2, explanation: "清水濃度低於細胞內，水分會透過滲透作用大量進入紅血球導致膨脹破裂。" },
  { question: "下列哪一個生物體的組成層次排列順序由小到大是正確的？", options: ["細胞→組織→器官→器官系統→個體", "細胞→器官→組織→器官系統→個體", "組織→細胞→器官→個體", "細胞→器官系統→器官→組織"], answer: 0, explanation: "動物體的組成層次為：細胞 → 組織 → 器官 → 器官系統 → 個體。" },
  { question: "植物體的組成層次中，缺少下列哪一個層次？", options: ["組織", "器官", "器官系統", "細胞"], answer: 2, explanation: "植物沒有「器官系統」，由根、莖、葉、花、果實、種子等器官直接組成個體。" },
  { question: "人體消化道中，負責吸收絕大部分養分的主要器官是？", options: ["食道", "胃", "小腸", "大腸"], answer: 2, explanation: "小腸內壁有大量絨毛，可大幅增加吸收面積，是吸收養分的主要場所。" },
  { question: "唾液中含有的酵素主要能初步分解哪一種養分？", options: ["蛋白質", "脂質", "澱粉", "纖維素"], answer: 2, explanation: "唾液澱粉酶可將澱粉初步分解為麥芽糖。" },
  { question: "膽汁是由哪一個器官製造，並儲存在膽囊中協助乳化脂質？", options: ["胃", "肝臟", "胰臟", "小腸"], answer: 1, explanation: "肝臟製造膽汁、膽囊儲存膽汁，膽汁不含酵素但能將大脂肪球乳化成小油滴。" },
  { question: "植物行光合作用時，光反應階段主要在哪裡進行，並釋放何種氣體？", options: ["葉綠體；氧氣", "粒線體；二氧化碳", "葉綠體；二氧化碳", "細胞質；氧氣"], answer: 0, explanation: "光合作用在葉綠體進行，分解水分子並釋放出氧氣。" },
  { question: "植物莖中負責將水分由根部向上運輸到葉片的構造是？", options: ["韌皮部", "木質部", "形成層", "表皮細胞"], answer: 1, explanation: "木質部負責單向由下往上運輸水分與礦物質。" },
  { question: "葉片上負責控制氣體進出與水分蒸散的構造是由何者圍成的？", options: ["表皮細胞", "葉肉細胞", "保衛細胞", "角質層"], answer: 2, explanation: "兩兩成對的保衛細胞圍成氣孔，並內含葉綠體可調節氣孔開閉。" },
  { question: "人體血液中，負責運送氧氣且成熟後沒有細胞核的血球是？", options: ["白血球", "紅血球", "血小板", "淋巴球"], answer: 1, explanation: "成熟哺乳類紅血球呈雙凹圓盤狀且無細胞核，內含血紅素可攜帶氧氣。" },
  { question: "心臟的四個腔室中，將充氧血打向全身（體循環起點）的是？", options: ["左心房", "右心房", "左心室", "右心室"], answer: 2, explanation: "左心室肌肉最厚實，負責將充氧血經主動脈送往全身。" },
  { question: "人體內管壁最薄、僅由單層細胞構成，負責物質交換的血管是？", options: ["動脈", "靜脈", "微血管", "淋巴管"], answer: 2, explanation: "微血管管壁僅一層細胞厚且血流最慢，最適合氣體與養分交換。" },
  { question: "手碰到滾燙的熱水立刻縮回，這個反射動作的控制中樞位於？", options: ["大腦", "小腦", "腦幹", "脊髓"], answer: 3, explanation: "四肢與軀幹的縮回反射由脊髓直接控制，反應速度比經過大腦快。" },
  { question: "維持身體平衡、協調肌肉運動的主要腦部構造是？", options: ["大腦", "小腦", "腦幹", "脊髓"], answer: 1, explanation: "小腦負責平衡感與精細動作的協調。" },
  { question: "有「生命中樞」之稱，負責控制呼吸與心跳節律的構造是？", options: ["大腦", "小腦", "腦幹", "脊髓"], answer: 2, explanation: "腦幹控制心跳、呼吸、吞嚥與血壓等維持生命的基本功能。" },
  { question: "進食後血糖升高，胰島會分泌哪一種激素來促使血糖降低？", options: ["升糖素", "胰島素", "腎上腺素", "甲狀腺素"], answer: 1, explanation: "胰島素促使細胞吸收利用葡萄糖，並將多餘葡萄糖轉為肝糖儲存。" },
  { question: "遇到緊急危險時，體內大量分泌、使心跳加快與血壓升高的激素是？", options: ["生長激素", "胰島素", "腎上腺素", "副甲狀腺素"], answer: 2, explanation: "腎上腺素能讓人體迅速進入「戰鬥或逃跑」的備戰狀態。" },
  { question: "植物向著光源彎曲生長的「向光性」，主要與哪種植物激素分布不均有關？", options: ["生長素", "乙烯", "葉綠素", "胰島素"], answer: 0, explanation: "生長素會往背光側移動，使背光側細胞伸長較快，造成莖向光彎曲。" },
  { question: "人體泌尿系統中，負責過濾血液並形成尿液的器官是？", options: ["膀胱", "輸尿管", "腎臟", "尿道"], answer: 2, explanation: "腎臟過濾血液中的含氮廢物（尿素）與多餘水分形成尿液。" },
  { question: "人體呼吸運動中，吸氣時橫膈與肋骨的變化為何？", options: ["橫膈下降、肋骨上升", "橫膈上升、肋骨下降", "橫膈下降、肋骨下降", "橫膈上升、肋骨上升"], answer: 0, explanation: "吸氣時橫膈收縮下降、肋骨上舉，使胸腔體積變大、壓力變小而吸入空氣。" }
];

// 2. 五組動物角色設定（高對比隊徽與獨特剪影 SVG）
const TEAM_PRESETS = [
  { id: 0, name: "第 1 組 乳牛", short: "第 1 組", color: "#38BDF8", svg: `<img class="racer-svg" alt="" src="pilot0.webp">` },
  { id: 1, name: "第 2 組 綿羊", short: "第 2 組", color: "#F472B6", svg: `<img class="racer-svg" alt="" src="pilot1.webp">` },
  { id: 2, name: "第 3 組 小豬", short: "第 3 組", color: "#FB923C", svg: `<img class="racer-svg" alt="" src="pilot2.webp">` },
  { id: 3, name: "第 4 組 羊駝", short: "第 4 組", color: "#A78BFA", svg: `<img class="racer-svg" alt="" src="pilot3.webp">` },
  { id: 4, name: "第 5 組 牧羊犬", short: "第 5 組", color: "#4ADE80", svg: `<img class="racer-svg" alt="" src="pilot4.webp">` }
];

// 3. 隨機外星事件卡
const ALIEN_EVENTS = [
  { icon: "🪨", title: "飛碟吸錯大石頭！", desc: "外星人瞄準失誤，吸進一顆牧場大石頭卡住艙門！本回合所有隊伍自動前進 +0.5 格。", apply: (st) => st.teams.forEach(t => t.score += 0.5) },
  { icon: "⚡", title: "神秘麥田圈捷徑", desc: "目前落後的組別發現隱藏的發光麥田圈，一口氣往前衝刺 +1 格！", apply: (st) => getTrailingTeams(st.teams).forEach(t => t.score += 1) },
  { icon: "🛸", title: "低重力氣流", desc: "飛碟引擎掀起強風，領先的第一名被吹退 0.5 格，大家距離拉近了！", apply: (st) => getLeadingTeams(st.teams).forEach(t => t.score = Math.max(0, t.score - 0.5)) },
  { icon: "🥤", title: "外星能量飲料", desc: "天上掉下一箱發光飲料，目前輪到的小組喝下後士氣大振，直接 +0.5 格！", apply: (st) => { st.teams[st.currentTeamIdx].score += 0.5; } },
  { icon: "🌀", title: "時空小錯亂", desc: "光束閃爍了一下，但什麼事都沒發生……全班虛驚一場！", apply: () => {} },
  { icon: "🌟", title: "幸運流星雨", desc: "流星劃過夜空，全場步數最少的組別獲得星光庇佑 +0.5 格！", apply: (st) => getTrailingTeams(st.teams).forEach(t => t.score += 0.5) }
];

// 4. Web Audio API 復古科幻合成音效
const SoundFX = {
  ctx: null,
  enabled: true,
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  },
  playTone(freq, type = "sine", duration = 0.2, gainVal = 0.14, slideTo = null) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, this.ctx.currentTime + duration);
    }
    gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  },
  correct() {
    this.playTone(523.25, "triangle", 0.14, 0.16);
    setTimeout(() => this.playTone(659.25, "triangle", 0.14, 0.16), 90);
    setTimeout(() => this.playTone(783.99, "triangle", 0.24, 0.18), 180);
  },
  wrong() {
    this.playTone(300, "sawtooth", 0.35, 0.12, 110);
  },
  unlock() {
    this.playTone(880, "sine", 0.1, 0.12, 1120);
  },
  alarm() {
    this.playTone(440, "square", 0.18, 0.08, 620);
    setTimeout(() => this.playTone(440, "square", 0.18, 0.08, 620), 220);
  },
  abduct() {
    this.playTone(220, "sine", 1.3, 0.16, 980);
  }
};

// 5. 遊戲全域狀態
const state = {
  config: {
    teamCount: 4,
    totalRounds: 4,
    tieMode: "turn", // "turn" | "buzz"
    lockTimer: true,
    randomEvents: true
  },
  bankName: "內建七年級生物題庫",
  rawBank: [...DEFAULT_QUESTIONS],
  deck: [],
  teams: [],
  currentRound: 1,
  currentTeamIdx: 0,
  currentQuestion: null,
  phase: "idle", // idle | playing | explain | emp | sudden_death | finale
  lockInterval: null,
  isLocked: false,
  empUsedTeams: new Set(),
  // 驟死賽狀態
  sdTeams: [], // array of team indices
  sdTurnPtr: 0,
  sdRoundResults: {}, // teamIdx -> true/false
  activeAdjustTeam: null
};

// DOM 快取
const $ = (id) => document.getElementById(id);

// 初始化星空
function initStars() {
  const layer = $("starsLayer");
  layer.innerHTML = "";
  for (let i = 0; i < 65; i++) {
    const s = document.createElement("div");
    s.className = "star";
    const size = Math.random() * 2.6 + 1;
    s.style.width = `${size}px`;
    s.style.height = `${size}px`;
    s.style.left = `${Math.random() * 100}%`;
    s.style.top = `${Math.random() * 100}%`;
    s.style.setProperty("--dur", `${(Math.random() * 3 + 1.5).toFixed(1)}s`);
    layer.appendChild(s);
  }
}

// 工具函式
function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getTrailingTeams(teams) {
  const minScore = Math.min(...teams.map(t => t.score));
  return teams.filter(t => t.score === minScore);
}

function getLeadingTeams(teams) {
  const maxScore = Math.max(...teams.map(t => t.score));
  return teams.filter(t => t.score === maxScore);
}

function isFeverTime() {
  return state.phase === "playing" && state.currentRound >= Math.max(2, state.config.totalRounds - 1);
}

function drawQuestion() {
  if (state.deck.length === 0) {
    state.deck = shuffle(state.rawBank);
  }
  return state.deck.pop();
}

// 題庫 JSON 標準化解析
function parseQuestionBank(data, label = "自訂 JSON 題庫") {
  const arr = Array.isArray(data) ? data : (data.questions || data.items || []);
  const parsed = arr.map((item) => {
    const q = item.question || item.q || item.title || "";
    const opts = item.options || item.choices || [item.A, item.B, item.C, item.D].filter(Boolean);
    let ans = item.answer ?? item.ans ?? NaN;
    if (typeof ans === "string") {
      const idxMap = { A: 0, B: 1, C: 2, D: 3, a: 0, b: 1, c: 2, d: 3 };
      if (ans in idxMap) ans = idxMap[ans];
      else {
        const found = opts.indexOf(ans);
        ans = found >= 0 ? found : Number(ans);
      }
    }
    const exp = item.explanation || item.exp || item.note || "答題完成！";
    return { question: String(q), options: opts.map(String), answer: Number(ans), explanation: String(exp) };
  }).filter(x => x.question && x.options.length >= 2 && x.options.length <= 4 && Number.isInteger(x.answer) && x.answer >= 0 && x.answer < x.options.length);

  if (parsed.length === 0) {
    alert("JSON 格式無法辨識或沒有有效題目，請確認欄位包含 question / options / answer。");
    return false;
  }
  state.rawBank = parsed;
  state.bankName = `${label} (${parsed.length} 題)`;
  $("bankStatusText").textContent = `已載入：${state.bankName}`;
  $("unitTitle").textContent = state.bankName;
  return true;
}

// 開始新遊戲
function startNewGame() {
  clearInterval(state.lockInterval);
  state.teams = TEAM_PRESETS.slice(0, state.config.teamCount).map(t => ({
    ...t,
    score: 0, streak: 0,
    safe: false
  }));
  state.deck = shuffle(state.rawBank);
  state.currentRound = 1;
  state.currentTeamIdx = 0;
  state.phase = "playing";
  state.empUsedTeams = new Set();
  state.sdTeams = [];
  state.activeAdjustTeam = null;

  $("settingsModal").classList.add("hidden");
  $("finaleModal").classList.add("hidden");
  $("explainOverlay").classList.add("hidden");
  $("buzzControls").classList.add("hidden");
  $("radarBox").classList.remove("hidden");
  $("unitTitle").textContent = state.bankName;

  renderLanes();
  updateTopStatus();
  loadNextTurn();
}

// 渲染賽道與動物
function renderLanes() {
  const container = $("lanesContainer");
  const old=Array.from(container.querySelectorAll(".racer-unit"),el=>el.style.left);
  container.innerHTML = "";
  const maxGoal = Math.max(state.config.totalRounds * 2, 6, ...state.teams.map(t=>t.score));

  const trailingIds = state.phase === "sudden_death"
    ? new Set(state.sdTeams)
    : new Set(getTrailingTeams(state.teams).map(t => t.id));

  state.teams.forEach((team, idx) => {
    const row = document.createElement("div");
    row.className = "lane-row";
    if (state.phase === "playing" && idx === state.currentTeamIdx) row.classList.add("active-turn");
    if (state.phase === "sudden_death" && !state.sdTeams.includes(idx)) row.classList.add("safe-out");
    if (state.phase === "sudden_death" && state.config.tieMode === "turn" && state.sdTeams[state.sdTurnPtr] === idx) {
      row.classList.add("active-turn");
    }

    const unit = document.createElement("div");
    unit.className = "racer-unit";
    unit.id = `racer-${team.id}`;
    if (trailingIds.has(team.id) && state.phase !== "idle") {
      unit.classList.add("targeted");
    }

    const pct = state.phase === "sudden_death"
      ? (state.sdTeams.includes(idx) ? 18 : 92)
      : Math.min(88, (team.score / maxGoal) * 84 + 4);
    unit.style.left = `${pct}%`;

    unit.innerHTML = `
      <div class="racer-avatar-wrap">
        ${team.svg}
        <span class="sweat-drop">💦</span>
      </div>
      <div class="team-pill" style="--team-color: ${team.color}">
        <span class="team-pill-name">${team.name}</span>
        <span class="team-pill-score">${team.score.toFixed(1).replace(/\.0$/, "")} 步</span>
      </div>
    `;

    // 點擊動物開啟教師微調 +1 / -1
    unit.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleTeacherAdjust(team.id, unit);
    });


    row.style.setProperty("--color",team.color);
    row.append(unit.querySelector(".team-pill"));
    row.querySelector(".team-pill-name").textContent=(idx+1)+" 組";
    if(team.streak && state.phase!=="sudden_death")row.querySelector(".team-pill").classList.add("charged");
    row.appendChild(unit);
    if(old[idx] && old[idx]!==unit.style.left && !reduced.matches){
      unit.animate([{left:old[idx]},{left:unit.style.left}],{duration:610,easing:"ease-out"});
      setTimeout(drawTractorBeam,630);
    }
    container.appendChild(row);
  });

  requestAnimationFrame(drawTractorBeam);
}

// 繪製飛碟動態牽引光束
function drawTractorBeam() {
  const svg = $("beamOverlay");
  const stage = $("stageArea").getBoundingClientRect();
  const ufo = $("ufoWrapper").getBoundingClientRect();
  svg.innerHTML = "";

  if (state.phase === "idle") return;

  const targetIds = state.phase === "sudden_death"
    ? state.sdTeams
    : getTrailingTeams(state.teams).map(t => t.id);

  const isRed = document.body.classList.contains("danger");
  const beamColor = isRed ? "#FF3366" : "#39FF14";

  const ufoX = ufo.left - stage.left + ufo.width * 0.5;
  const ufoY = ufo.top - stage.top + ufo.height * 0.91;

  // 定義漸層
  const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  defs.innerHTML = `
    <linearGradient id="beamGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${beamColor}" stop-opacity="0.65" />
      <stop offset="100%" stop-color="${beamColor}" stop-opacity="0.12" />
    </linearGradient>
  `;
  svg.appendChild(defs);

  targetIds.forEach((id) => {
    const el = $(`racer-${id}`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const tx = r.left - stage.left + r.width/2;
    const ty = r.top - stage.top + r.height/2;

    const poly = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    poly.setAttribute("class", "beam-cone");
    poly.setAttribute("points", `${ufoX - 18},${ufoY} ${ufoX + 18},${ufoY} ${tx + 38},${ty + 18} ${tx - 38},${ty + 18}`);
    poly.setAttribute("fill", "url(#beamGrad)");
    svg.appendChild(poly);
  });
}

// 教師秩序微調 +1 / -1
function toggleTeacherAdjust(teamId, unitEl) {
  document.querySelectorAll(".teacher-adjust-pop").forEach(el => el.remove());
  if (state.activeAdjustTeam === teamId) {
    state.activeAdjustTeam = null;
    return;
  }
  state.activeAdjustTeam = teamId;
  const pop = document.createElement("div");
  pop.className = "teacher-adjust-pop";
  pop.innerHTML = `<button data-d="-1">-1</button><button data-d="1">+1</button>`;
  pop.querySelectorAll("button").forEach(btn => {
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const delta = Number(btn.dataset.d);
      const t = state.teams[teamId];
      t.score = Math.max(0, t.score + delta);
      spawnFloatText(teamId, delta > 0 ? "+1 教師加分" : "-1 秩序扣分", delta > 0 ? "#4ADE80" : "#FB7185");
      state.activeAdjustTeam = null;
      renderLanes();
    });
  });
  unitEl.appendChild(pop);
}

// 浮動加分特效字
function spawnFloatText(teamId, text, color = "#4ADE80") {
  const el = $(`racer-${teamId}`);
  const stage = $("stageArea").getBoundingClientRect();
  if (!el) return;
  const r = el.getBoundingClientRect();
  const div = document.createElement("div");
  div.className = "float-text";
  div.textContent = text;
  div.style.color = color;
  div.style.left = `${Math.min(stage.width-210,r.left - stage.left + 50)}px`;
  div.style.top = `${Math.max(58,r.top - stage.top - 10)}px`;
  $("fxLayer").appendChild(div);
  setTimeout(() => div.remove(), 1150);
}

// 更新頂部狀態與警報條
function updateTopStatus() {
  const strip = $("alertStrip");
  strip.classList.remove("fever", "sudden-death");

  if (state.phase === "sudden_death") {
    $("roundIndicator").textContent = "🚨 驟死賽";
    strip.classList.add("sudden-death");
    $("alertText").textContent = "🛸 雙重光束鎖定：平手驟死賽 — 一題定生死！";
    return;
  }

  $("roundIndicator").textContent = `第 ${state.currentRound} / ${state.config.totalRounds} 輪`;
  if (isFeverTime()) {
    strip.classList.add("fever");
    $("alertText").textContent = "🔥 FEVER TIME 雙倍衝刺！墊底組答對解鎖電磁干擾砲！";
  } else {
    $("alertText").textContent = "🛸 外星飛碟巡航中 — 逃往右側安全穀倉！";
  }
}

// 載入下一題與輪次
function loadNextTurn() {
  $("explainOverlay").classList.add("hidden");
  state.currentQuestion = drawQuestion();
  document.body.classList.toggle("danger",isFeverTime()||state.phase==="sudden_death");

  const teamIdx = state.phase === "sudden_death"
    ? state.sdTeams[state.sdTurnPtr]
    : state.currentTeamIdx;
  const team = state.teams[teamIdx];

  const turnCard = $("turnCard");
  turnCard.classList.remove("targeted-glow", "sudden-glow");

  if (state.phase === "sudden_death") {
    turnCard.classList.add("sudden-glow");
    $("boostPill").classList.add("hidden");
    if (state.config.tieMode === "buzz") {
      $("turnTag").textContent = "搶答驟死賽";
      $("activeTeamDisplay").textContent = "平手組別搶答中！";
      $("radarBox").classList.add("hidden");
      $("buzzControls").classList.remove("hidden");
      renderBuzzButtons();
    } else {
      $("turnTag").textContent = "輪流生存驟死賽";
      $("activeTeamDisplay").textContent = team.name;
      $("activeTeamDisplay").style.color = team.color;
    }
  } else {
    const trailingIds = getTrailingTeams(state.teams).map(t => t.id);
    const isTargeted = trailingIds.includes(team.id) && state.currentRound >= 2;
    $("turnTag").textContent = `第 ${state.currentRound} 輪作答`;
    $("activeTeamDisplay").textContent = team.name;
    $("activeTeamDisplay").style.color = team.color;
    $("boostPill").classList.toggle("hidden", !isTargeted);
    if (isTargeted) turnCard.classList.add("targeted-glow");
  }


  const buzz=state.phase==="sudden_death" && state.config.tieMode==="buzz";
  if(!buzz)$("activeTeamDisplay").insertAdjacentHTML("afterbegin",team.svg);
  if(state.phase==="playing"){
    $("boostPill").classList.remove("hidden");
    $("boostPill").textContent=team.streak?"⚡ 再答對多 1 步":isFeverTime()?"雙倍衝刺":(state.currentRound>=2 && getTrailingTeams(state.teams).includes(team))?"追趕 ×1.5":"連對兩題 +1";
  }
  renderQuestionUI();
  renderLanes();
  updateTopStatus();

  // 啟動 5 秒討論鎖定（搶答模式不鎖）
  if (state.config.lockTimer && !(state.phase === "sudden_death" && state.config.tieMode === "buzz")) {
    startRadarLock();
  } else {
    unlockOptions(false);
  }
}

function renderQuestionUI() {
  document.querySelector(".question-card").scrollTop=0;
  $("explainOverlay").scrollTop=0;
  const q = state.currentQuestion;
  $("questionText").textContent = q.question;
  const grid = $("optionsGrid");
  grid.innerHTML = "";
  const keys = ["A", "B", "C", "D"];

  q.options.forEach((optText, i) => {
    const btn = document.createElement("button");
    btn.className = "opt-btn";
    btn.innerHTML = `<span class="opt-key">${keys[i] || i + 1}</span><span></span>`;
    btn.lastChild.textContent = optText;
    btn.addEventListener("click", () => handleAnswer(i, btn));
    grid.appendChild(btn);
  });
}

function startRadarLock() {
  clearInterval(state.lockInterval);
  state.isLocked = true;
  document.querySelectorAll(".opt-btn").forEach(b => (b.disabled = true));
  $("unlockNowBtn").classList.remove("hidden");

  let remain = 50; // 5.0 秒 (每 100ms 減 1)
  $("radarLabel").textContent = "📡 小組討論鎖定中...";
  $("radarTimer").textContent = "5.0s";
  $("radarBarFill").style.width = "100%";

  state.lockInterval = setInterval(() => {
    remain--;
    $("radarTimer").textContent = `${(remain / 10).toFixed(1)}s`;
    $("radarBarFill").style.width = `${(remain / 50) * 100}%`;
    if (remain <= 0) {
      unlockOptions(true);
    }
  }, 100);
}

function unlockOptions(playSound = true) {
  clearInterval(state.lockInterval);
  state.isLocked = false;
  document.querySelectorAll(".opt-btn").forEach(b => (b.disabled = false));
  $("radarLabel").textContent = "✅ 已解鎖，請作答！";
  $("radarTimer").textContent = "GO!";
  $("radarBarFill").style.width = "100%";
  $("unlockNowBtn").classList.add("hidden");
  if (playSound) SoundFX.unlock();
}

// 處理作答結果
function handleAnswer(selectedIdx, btnEl) {
  if (state.isLocked || btnEl?.disabled) return;
  const q = state.currentQuestion;
  const isCorrect = selectedIdx === q.answer;
  const allBtns = document.querySelectorAll(".opt-btn");
  allBtns.forEach(b => (b.disabled = true));

  if (allBtns[q.answer]) allBtns[q.answer].classList.add("correct");
  if (!isCorrect && btnEl) btnEl.classList.add("wrong");

  // 搶答驟死賽：僅顯示正解，由老師點擊逃脫組別
  if (state.phase === "sudden_death" && state.config.tieMode === "buzz") {
    isCorrect ? SoundFX.correct() : SoundFX.wrong();
    return;
  }

  const teamIdx = state.phase === "sudden_death"
    ? state.sdTeams[state.sdTurnPtr]
    : state.currentTeamIdx;
  const team = state.teams[teamIdx];
  const racerEl = $(`racer-${team.id}`);

  if (state.phase === "sudden_death") {
    state.sdRoundResults[teamIdx] = isCorrect;
    if (isCorrect) {
      SoundFX.correct();

      spawnFloatText(team.id, "✅ 存活！", "#4ADE80");
    } else {
      SoundFX.wrong();
      racerEl?.classList.add("anim-slip");
      spawnFloatText(team.id, "💥 危險！", "#FB7185");
    }
    setTimeout(() => showExplainCard(isCorrect, q), 650);
    return;
  }

  // 一般回合計算步數
  const trailingIds = getTrailingTeams(state.teams).map(t => t.id);
  const wasTrailing = trailingIds.includes(team.id);

  if (isCorrect) {
    SoundFX.correct();
    let step = isFeverTime() ? 2 : 1;
    if (wasTrailing && state.currentRound >= 2 && !isFeverTime()) {
      step = 1.5;
    }
    const combo=team.streak===1;
    team.streak=combo?0:1;
    if(combo)step++;
    team.score += step;
    racerEl?.classList.add("anim-jump");
    spawnFloatText(team.id, `${combo?"連擊！":""}+${step} 步！`, "#4ADE80");
    renderLanes();
    $("racer-"+team.id)?.classList.add("anim-jump");

    // Fever Time 墊底組首次答對觸發電磁干擾砲
    if (isFeverTime() && wasTrailing && !state.empUsedTeams.has(team.id)) {
      state.empUsedTeams.add(team.id);
      setTimeout(() => openEmpModal(team), 650);
      return;
    }
  } else {
    SoundFX.wrong();
    team.streak=0;
    racerEl?.parentElement.querySelector(".team-pill").classList.remove("charged");
    racerEl?.classList.add("anim-slip");
    spawnFloatText(team.id, "💫 滑倒停頓", "#FB7185");
  }

  setTimeout(() => showExplainCard(isCorrect, q), 650);
}

function showExplainCard(isCorrect, q) {
  const keys = ["A", "B", "C", "D"];
  const badge = $("explainBadge");
  badge.className = `explain-badge ${isCorrect ? "is-correct" : "is-wrong"}`;
  badge.textContent = isCorrect ? "✅ 答對了！逃亡加速" : "❌ 答錯了！星際檔案訂正";
  $("explainAnswer").textContent = `正確答案：(${keys[q.answer]}) ${q.options[q.answer]}`;
  $("explainDetail").textContent = q.explanation;
  $("explainOverlay").classList.remove("hidden");
  state.phase = state.phase === "sudden_death" ? "sudden_death" : "explain";
}

// 電磁干擾砲
function openEmpModal(team) {
  state.phase = "emp";
  const leaders = getLeadingTeams(state.teams).filter(t => t.id !== team.id);
  const leaderName = leaders.length ? leaders[0].name : "領先組";
  $("empAttackBtn").disabled=!leaders.length;
  $("empAttackBtn").classList.toggle("hidden",!leaders.length);
  $("empDesc").textContent = `${team.name} 在 Fever Time 逆轉答對！請選擇戰術：`;
  $("empTargetText").textContent = `讓 ${leaderName} 倒退 -1 格`;
  $("empModal").classList.remove("hidden");
}

function applyEmpChoice(mode) {
  $("empModal").classList.add("hidden");
  const team = state.teams[state.currentTeamIdx];
  if (mode === "self") {
    team.score += 1;
    spawnFloatText(team.id, "🚀 渦輪 +1", "#38BDF8");
  } else {
    const leaders = getLeadingTeams(state.teams).filter(t => t.id !== team.id);
    if (leaders.length > 0) {
      leaders[0].score = Math.max(0, leaders[0].score - 1);
      spawnFloatText(leaders[0].id, "📡 電磁干擾 -1", "#FF3366");
    }
  }
  SoundFX.unlock();
  state.phase = "playing";
  renderLanes();
  showExplainCard(true,state.currentQuestion);
}

// 前進到下一組或下一輪
function advanceTurn() {
  $("explainOverlay").classList.add("hidden");

  if (state.phase === "sudden_death") {
    advanceSuddenDeathTurn();
    return;
  }

  state.phase = "playing";
  state.currentTeamIdx++;

  if (state.currentTeamIdx >= state.teams.length) {
    state.currentTeamIdx = 0;
    state.currentRound++;
    if (state.currentRound > state.config.totalRounds) {
      evaluateEndOfGame();
      return;
    }
    if (isFeverTime()) SoundFX.alarm();
  }

  // 約 22% 機率在一般回合中觸發隨機外星事件（第 2 輪起）
  if (state.config.randomEvents && state.currentRound >= 2 && Math.random() < 0.22) {
    triggerRandomEvent();
  } else {
    loadNextTurn();
  }
}

function triggerRandomEvent() {
  const ev = ALIEN_EVENTS[Math.floor(Math.random() * ALIEN_EVENTS.length)];
  ev.apply(state);
  renderLanes();
  SoundFX.alarm();
  $("eventIcon").textContent = ev.icon;
  $("eventTitle").textContent = ev.title;
  $("eventDesc").textContent = ev.desc;
  $("eventModal").classList.remove("hidden");
}

// 結算判定（檢查是否平手墊底）
function evaluateEndOfGame() {
  const trailers = getTrailingTeams(state.teams);
  if (trailers.length === 1) {
    triggerAbductionFinale(trailers[0]);
  } else {
    // 進入平手驟死賽
    state.phase = "sudden_death";
    state.sdTeams = trailers.map(t => t.id);
    state.sdTurnPtr = 0;
    state.sdRoundResults = {};
    SoundFX.alarm();
    loadNextTurn();
  }
}

// 輪流驟死賽推進
function advanceSuddenDeathTurn() {
  state.sdTurnPtr++;
  if (state.sdTurnPtr >= state.sdTeams.length) {
    // 本輪驟死結束，檢查存活與淘汰
    const survived = state.sdTeams.filter(id => state.sdRoundResults[id] === true);
    const failed = state.sdTeams.filter(id => state.sdRoundResults[id] === false);

    if (failed.length === 1) {
      triggerAbductionFinale(state.teams[failed[0]]);
      return;
    }
    if (failed.length > 1 && survived.length > 0) {
      // 答對的逃脫，答錯的繼續驟死
      state.sdTeams = failed;
    }
    // 全對或全錯則原班人馬再戰一輪
    state.sdTurnPtr = 0;
    state.sdRoundResults = {};
    SoundFX.alarm();
  }
  loadNextTurn();
}

// 搶答驟死賽按鈕
function renderBuzzButtons() {
  const box = $("buzzBtnGroup");
  box.innerHTML = "";
  state.sdTeams.forEach((id) => {
    const team = state.teams[id];
    const btn = document.createElement("button");
    btn.className = "buzz-escape-btn";
    btn.textContent = `🏃 ${team.short} 逃脫`;
    btn.addEventListener("click", () => {
      SoundFX.correct();
      state.sdTeams = state.sdTeams.filter(x => x !== id);
      if (state.sdTeams.length === 1) {
        triggerAbductionFinale(state.teams[state.sdTeams[0]]);
      } else {
        loadNextTurn();
      }
    });
    box.appendChild(btn);
  });
}

// 終局飛碟吸走動畫與結算海報
function triggerAbductionFinale(loserTeam) {
  state.phase = "finale";
  $("buzzControls").classList.add("hidden");
  document.querySelectorAll(".opt-btn").forEach(b=>b.disabled=true);
  clearInterval(state.lockInterval);
  captureTeam(loserTeam,()=>{
    $("finaleAvatar").innerHTML = loserTeam.svg;
    $("finaleTitle").textContent = `${loserTeam.name} 已被外星人帶走！`;

    const sorted = [...state.teams].sort((a, b) => b.score - a.score || Number(a.id===loserTeam.id)-Number(b.id===loserTeam.id));
    const list = $("rankingList");
    list.innerHTML = "";
    sorted.forEach((t, idx) => {
      const isLoser = t.id === loserTeam.id;
      const div = document.createElement("div");
      div.className = `rank-item ${isLoser ? "is-loser" : ""}`;
      div.innerHTML = `
        <span>${isLoser ? "🛸 墊底值日生" : `🏆 第 ${1+sorted.findIndex(other=>other.score===t.score)} 名`} — ${t.name}</span>
        <span>${t.score.toFixed(1).replace(/\.0$/, "")} 步</span>
      `;
      list.appendChild(div);
    });
    $("finaleModal").classList.remove("hidden");
  });
}

// ===== 綁定介面事件 =====
function bindEvents() {
  // 分段按鈕
  const bindSeg = (containerId, key, isNum = true) => {
    const el = $(containerId);
    el.querySelectorAll(".seg-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        el.querySelectorAll(".seg-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        state.config[key] = isNum ? Number(btn.dataset.val) : btn.dataset.val;
      });
    });
  };
  bindSeg("teamCountSeg", "teamCount", true);
  bindSeg("roundsSeg", "totalRounds", true);
  bindSeg("tieModeSeg", "tieMode", false);

  $("lockTimerChk").addEventListener("change", (e) => (state.config.lockTimer = e.target.checked));
  $("randomEventChk").addEventListener("change", (e) => (state.config.randomEvents = e.target.checked));

  // JSON 題庫載入：上傳檔案
  $("jsonFileInput").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        parseQuestionBank(JSON.parse(reader.result), file.name.replace(/\.json$/i, ""));
      } catch {
        alert("檔案不是有效的 JSON 格式。");
      }
    };
    reader.readAsText(file, "UTF-8");
  });

  // JSON 題庫載入：貼上文字
  $("applyPasteBtn").addEventListener("click", () => {
    const raw = $("jsonPasteInput").value.trim();
    if (!raw) return;
    try {
      parseQuestionBank(JSON.parse(raw), "貼上題庫");
    } catch {
      alert("貼上的內容不是有效的 JSON 格式。");
    }
  });

  // JSON 題庫載入：同站網址
  $("loadUrlBtn").addEventListener("click", async () => {
    const url = $("jsonUrlInput").value.trim();
    if (!url) return;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      parseQuestionBank(data, url.split("/").pop());
    } catch (err) {
      alert("載入失敗，請確認路徑正確且無跨網域限制：" + err.message);
    }
  });

  $("startGameBtn").addEventListener("click", startNewGame);
  $("playAgainBtn").addEventListener("click", () => {
    state.phase="idle";
    $("finaleModal").classList.add("hidden");
    $("settingsModal").classList.remove("hidden");
  });

  $("openSettingsBtn").addEventListener("click", () => { if(confirm("進入設定將結束本局，確定重新設定？")) location.reload(); });
  $("closeSettingsBtn").addEventListener("click", () => {
    if (state.phase !== "idle") $("settingsModal").classList.add("hidden");
  });

  $("soundToggleBtn").addEventListener("click", () => {
    SoundFX.enabled = !SoundFX.enabled;
    $("soundToggleBtn").textContent = SoundFX.enabled ? "🔊 音效" : "🔇 靜音";
  });

  $("finishEarlyBtn").addEventListener("click", () => {
    if (state.phase === "playing" && (state.isLocked || document.querySelector(".opt-btn:enabled")) && confirm("現在結算？若有並列末位，將進入驟死賽。")) {
      clearInterval(state.lockInterval);
      evaluateEndOfGame();
    }
  });

  $("unlockNowBtn").addEventListener("click", () => unlockOptions(true));
  $("nextTurnBtn").addEventListener("click", advanceTurn);
  $("empSelfBtn").addEventListener("click", () => applyEmpChoice("self"));
  $("empAttackBtn").addEventListener("click", () => applyEmpChoice("attack"));
  $("closeEventBtn").addEventListener("click", () => {
    $("eventModal").classList.add("hidden");
    loadNextTurn();
  });

  // 鍵盤空白鍵快速接下一組
  window.addEventListener("keydown", (e) => {
    if (!e.repeat && e.code === "Space" && !$("explainOverlay").classList.contains("hidden")) {
      e.preventDefault();
      advanceTurn();
    }
  });

  // 視窗縮放時重繪光束
  window.addEventListener("resize", () => requestAnimationFrame(drawTractorBeam));
  document.addEventListener("click", () => {
    document.querySelectorAll(".teacher-adjust-pop").forEach(el => el.remove());
    state.activeAdjustTeam = null;
  });
}

// 啟動初始化
initStars();
bindEvents();const params=new URLSearchParams(location.search);
const bank=$("bank");
if(params.get("timer")==="off") state.config.lockTimer=$("lockTimerChk").checked=false;
async function loadUnit(){
  const file=bank.value;
  $("startGameBtn").disabled=bank.disabled=true;
  $("status").textContent="載入中…";
  try{
    const data=file?await (await fetch("../questions/"+file)).json():DEFAULT_QUESTIONS;
    if(!parseQuestionBank(data,bank.selectedOptions[0].textContent)) throw Error();
    $("status").textContent="";
  }catch{
    bank.value="";
    parseQuestionBank(DEFAULT_QUESTIONS,bank.options[0].text);
    $("status").textContent="單元讀取失敗，已切回內建題庫。";
  }finally{ $("startGameBtn").disabled=bank.disabled=false; }
}
bank.onchange=loadUnit;
(async()=>{
  $("startGameBtn").disabled=bank.disabled=true;
  try{
    const manifest=await (await fetch("../questions/manifest.json")).json();
    for(const p of manifest.publishers) for(const t of p.semesters||[]){
      const group=document.createElement("optgroup");
      group.label=p.name+" · "+t.name;
      for(const u of t.units||[]) if(u.file) group.append(new Option(p.name+" "+u.title,u.file));
      bank.append(group);
    }
    const unit=params.get("unit");
    if(unit){
      bank.value=unit.replace(/^(\.\.\/)?questions\//,"");
      if(bank.value) await loadUnit();
      else {bank.value="";$("status").textContent="找不到指定單元，請重新選擇。";}
    }
  }catch{$("status").textContent="無法連線至共用題庫，可使用內建題或匯入。";}
  finally{ $("startGameBtn").disabled=bank.disabled=false; }
})();

const reduced=matchMedia("(prefers-reduced-motion: reduce)");
$("lineup").innerHTML=TEAM_PRESETS.map(t=>t.svg).join("")+'<img src="pilot5.webp" alt="">';
function captureTeam(team,done){
  const scene=$("capture"),signal=$("signal"),timers=[];
  $("finaleModal").classList.add("hidden");
  $("app").inert=true;
  scene.querySelector(".victim").src="pilot"+team.id+".webp";
  signal.textContent=team.name+"　鎖定！";
  scene.classList.remove("hidden");
  $("skip").focus({preventScroll:true});
  const cue=(ms,fn)=>timers.push(setTimeout(fn,ms));
  function finish(){
    timers.forEach(clearTimeout);
    scene.classList.add("hidden");
    $("app").inert=false;
    done();
    $("replay").onclick=()=>captureTeam(team,()=>$("finaleModal").classList.remove("hidden"));
  }
  $("skip").onclick=finish;
  if(reduced.matches){cue(1300,finish);return}
  for(let i=0;i<3;i++)cue(700+i*550,()=>{
    signal.textContent=team.name+"　"+(3-i);
    SoundFX.playTone(420+120*i,"triangle",.28,.19,240);
  });
  cue(2350,()=>{signal.textContent="牽引光束啟動";SoundFX.abduct()});
  cue(3950,()=>{signal.textContent="捕捉成功！";SoundFX.playTone(850,"sine",.75,.13,65)});
  cue(4950,finish);
}
for(let i=0;i<36;i++){
  const light=document.createElement("i");
  light.className=i<3?"pulse":"spark";
  light.style.setProperty("--x",(35+Math.random()*30)+"%");
  light.style.setProperty("--delay",(i<3?1+i*.25:1.45+Math.random()*.75)+"s");
  $("capture").append(light);
}
window.addEventListener("keydown",e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||document.querySelector(".modal-backdrop:not(.hidden),#capture:not(.hidden),#explainOverlay:not(.hidden)"))return;
  const key=e.key.toUpperCase();
  if(/^[A-D1-4]$/.test(key)){
    const idx="ABCD".includes(key)?"ABCD".indexOf(key):Number(key)-1;
    document.querySelectorAll(".opt-btn")[idx]?.click();
  }
});

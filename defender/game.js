/* ========================================================
   生物小蜜蜂：星際防衛隊 (Bio Defender) V7.0 遊戲核心引擎
   - 清透護眼冰川 UI × 深空生醫星雲舞台
   - 戰機連擊進化 (Cyan Interceptor → Twin-Ion Striker → Golden Ace FEVER)
   - 四大生物發光外星入侵者 ＋ 尾題 Boss 波
   - Smart-Lock 追蹤電漿彈 ＋ 點選項鎖定航道 ＋ 孢子攔截獎勵
   - 強化觀念鷹架解析卡 ＋ 教師預覽即時換單元 ＋ ?timer=off 不限時支援
   ======================================================== */

const DEFAULT_QUESTION_BANK = [
  {
    q: "下列哪一種構造，在常見的『水稻葉肉細胞』中存在，但在『口腔皮膜細胞』中找不到？",
    options: { A: "細胞核", B: "粒線體", C: "細胞壁", D: "細胞膜" },
    ans: "C",
    hint: "植物細胞具有細胞壁與葉綠體，動物細胞則沒有！"
  },
  {
    q: "被稱為細胞的『能量工廠』，主要負責進行呼吸作用產生能量 (ATP) 的構造是？",
    options: { A: "核糖體", B: "葉綠體", C: "高基氏體", D: "粒線體" },
    ans: "D",
    hint: "粒線體是動植物細胞呼吸作用的主要場所。"
  },
  {
    q: "下列關於原核生物（如大腸桿菌、乳酸菌）的敘述，何者正確？",
    options: { A: "缺乏遺傳物質 DNA", B: "沒有成形的細胞核", C: "細胞內含有葉綠體", D: "構造複雜屬於多細胞" },
    ans: "B",
    hint: "原核生物具有遺傳物質，但沒有由核膜包覆的成形細胞核。"
  },
  {
    q: "紅血球置入哪一種液體中時，會因為水分大量滲入而導致『膨脹破裂』？",
    options: { A: "濃食鹽水", B: "生理食鹽水", C: "純水", D: "高濃度糖水" },
    ans: "C",
    hint: "純水濃度低於細胞內液，水分子大量滲透進入導致細胞脹破。"
  },
  {
    q: "植物進行光合作用時，『光反應』分解水分子後，釋放出的氣體是？",
    options: { A: "二氧化碳", B: "氧氣", C: "氮氣", D: "水蒸氣" },
    ans: "B",
    hint: "光反應藉由光能將水裂解，釋放出氧氣。"
  },
  {
    q: "使用碘液檢驗煮熟的米飯時，若含有澱粉，顏色會轉變成？",
    options: { A: "藍黑色", B: "黃褐色", C: "磚紅色", D: "鮮綠色" },
    ans: "A",
    hint: "碘液原本是黃褐色，遇到澱粉會呈現藍黑色反應。"
  },
  {
    q: "向日葵莖內負責由下往上運送『水分與無機鹽』的組織是？",
    options: { A: "形成層", B: "木質部", C: "韌皮部", D: "表皮組織" },
    ans: "B",
    hint: "木質部運送水分（單向向上）；韌皮部運送養分。"
  },
  {
    q: "人體血液成分中，當體內遭受病原體入侵時，數量會明顯增加以吞噬病菌的是？",
    options: { A: "紅血球", B: "白血球", C: "血小板", D: "血漿蛋白" },
    ans: "B",
    hint: "白血球具備防禦免疫功能，能吞噬外來病原體。"
  },
  {
    q: "被稱為『內分泌總指揮』，能分泌多種激素調節其他腺體的是？",
    options: { A: "甲狀腺", B: "腦垂腺", C: "腎上腺", D: "胰島" },
    ans: "B",
    hint: "腦垂腺位於腦部下方，控制人體生長及多數腺體分泌。"
  },
  {
    q: "人體激烈運動後呼吸加速，主要是血液中哪種物質濃度上升，刺激了腦幹呼吸中樞？",
    options: { A: "氧氣", B: "二氧化碳", C: "葡萄糖", D: "尿素" },
    ans: "B",
    hint: "血液中二氧化碳濃度上升是刺激腦幹加速呼吸的主要訊號。"
  }
];

const RANK_TIERS = [
  { min: 0, label: "🌱 實習領航員" },
  { min: 45, label: "🚀 突擊飛官" },
  { min: 105, label: "⚡ 基因王牌" },
  { min: 170, label: "👑 達爾文星艦艦長" }
];

const MONSTER_TYPES = [
  { letter: "A", theme: "#f87171", core: "#dc2626", glow: "rgba(248,113,113,0.65)", name: "octopus" },
  { letter: "B", theme: "#38bdf8", core: "#0284c7", glow: "rgba(56,189,248,0.65)", name: "jellyfish" },
  { letter: "C", theme: "#fbbf24", core: "#d97706", glow: "rgba(251,191,36,0.65)", name: "cyclops" },
  { letter: "D", theme: "#34d399", core: "#059669", glow: "rgba(52,211,153,0.65)", name: "slime" }
];

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getRankLabel(points) {
  let current = RANK_TIERS[0].label;
  for (const tier of RANK_TIERS) {
    if (points >= tier.min) current = tier.label;
  }
  return current;
}

function isTeacherPreviewMode() {
  if (window.BioGameSuite && typeof window.BioGameSuite.isTeacherPreview === "function") {
    return window.BioGameSuite.isTeacherPreview();
  }
  const p = new URLSearchParams(window.location.search);
  return p.get("preview") === "teacher" && p.get("student") !== "1";
}

function isUnlimitedTimerMode() {
  const p = new URLSearchParams(window.location.search);
  return p.get("timer") === "off" || p.get("notimer") === "1";
}

/* ========================================================
   1. 進階 Web Audio API 音效合成器
   ======================================================== */
let audioCtx = null;
let isSoundOn = true;

function initAudio() {
  try {
    if (!audioCtx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) audioCtx = new AudioCtor();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  } catch (_) {}
}

function toggleSound() {
  isSoundOn = !isSoundOn;
  const btn = document.getElementById("sound-btn");
  if (btn) btn.textContent = isSoundOn ? "🔊" : "🔇";
}

function playTone(freq, type, duration, startVol = 0.12, endFreq = null) {
  if (!isSoundOn) return;
  initAudio();
  if (!audioCtx) return;
  try {
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(startVol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch (_) {}
}

function soundLaser(isFever = false) {
  playTone(isFever ? 1120 : 880, isFever ? "triangle" : "sine", 0.1, 0.12, isFever ? 320 : 240);
}
function soundLockOn() {
  playTone(620, "sine", 0.05, 0.07, 940);
}
function soundIntercept() {
  playTone(784, "sine", 0.09, 0.11, 1320);
  setTimeout(() => playTone(1174, "triangle", 0.12, 0.09), 50);
}
function soundSpore() {
  playTone(300, "sine", 0.12, 0.06, 190);
}
function soundPlayerHit() {
  playTone(170, "sawtooth", 0.16, 0.12, 95);
  setTimeout(() => playTone(110, "sawtooth", 0.2, 0.1, 65), 60);
}
function soundHitCorrect(currentCombo = 1) {
  const pentatonic = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  const base = pentatonic[Math.min(Math.max(0, currentCombo - 1), pentatonic.length - 1)];
  playTone(base, "triangle", 0.11, 0.14);
  setTimeout(() => playTone(base * 1.25, "triangle", 0.15, 0.13), 65);
  if (currentCombo >= 3) {
    setTimeout(() => playTone(base * 1.5, "sine", 0.22, 0.12), 130);
  }
}
function soundFever() {
  [587.33, 783.99, 1174.66].forEach((f, idx) => {
    setTimeout(() => playTone(f, "triangle", 0.22, 0.13), idx * 75);
  });
}
function soundExplode() {
  playTone(185, "sawtooth", 0.24, 0.14, 65);
}
function soundVictory() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
    setTimeout(() => playTone(f, "triangle", 0.26, 0.16), idx * 105);
  });
}
function soundGameOver() {
  [392, 349.23, 311.13, 261.63].forEach((f, idx) => {
    setTimeout(() => playTone(f, "sine", 0.24, 0.13), idx * 115);
  });
}

/* ========================================================
   2. 全域狀態與題庫載入
   ======================================================== */
const canvas = document.getElementById("gameCanvas");
const ctx = canvas ? canvas.getContext("2d") : null;
let cw = 640;
let ch = 360;

const GAME_TITLE = "生物星際防衛隊 (Bio Defender)";
const QUESTION_TIME_LIMIT = 25;
const HINT_DURATION_MS = 4500;
const OVERHEAT_DURATION_MS = 1200;

let manifestData = null;
let flatUnits = [];
let currentUnitId = "";
let dispatchedUnit = "";
let loadedBankMap = {};
let isStarting = false;
let isUnlimitedTime = isUnlimitedTimerMode();

let gameQuestions = [];
let currentQIndex = 0;
let score = 0;
let lives = 3;
let combo = 0;
let maxCombo = 0;
let sporesIntercepted = 0;
let currentRankLabel = RANK_TIERS[0].label;
let isBossWave = false;
let aimedLane = "B";

let enemyBullets = [];
let nextSporeTime = 0;
let playerInvulnerableUntil = 0;
let isOverheated = false;
let qTimeRemaining = QUESTION_TIME_LIMIT;
let questionSettled = true;
let questionVersion = 0;
let isRunning = false;
let isPaused = false;
let isZoomed = false;
let emergencyRepairs = 0;
let logs = [];
let playerProfile = { cls: "", seat: "", name: "" };

// 計時器與動畫控制柄（防止重開殘留幽靈計時器）
let rafId = null;
let qTimer = null;
let hintTimer = null;
let nextQuestionTimer = null;
let overheatTimer = null;
let feedbackTimer = null;
let damageFlashTimer = null;

// 20 分鐘課堂累計狀態
let sessionElapsedSeconds = 0;
let sessionTimer = null;
let sessionRounds = 1;
let hasFinishedAtLeastOneRound = false;
let sessionTotalScore = 0;
let sessionTotalCorrect = 0;
let sessionAnsweredQuestions = new Set();
let sessionWarned18m = false;

// 戰機與特效狀態
let player = { x: 320, y: 295, targetX: null, w: 50, h: 44, speed: 9.5, tilt: 0, recoil: 0 };
let bullets = [];
let enemies = [];
let particles = [];
let shockwaves = [];
let floatingTexts = [];
let stars = [];
let nebulae = [];
let keys = {};
let gameTick = 0;
let muzzleFlash = 0;
let screenShake = 0;
let lastPointerId = null;
let isDragging = false;
let isAimingMonster = false;
const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false;

/* ========================================================
   3. 計時器清理與錯誤處理
   ======================================================== */
function clearRoundTimers() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  clearInterval(qTimer);
  qTimer = null;
  clearTimeout(hintTimer);
  hintTimer = null;
  clearTimeout(nextQuestionTimer);
  nextQuestionTimer = null;
  clearTimeout(overheatTimer);
  overheatTimer = null;
  clearTimeout(damageFlashTimer);
  damageFlashTimer = null;
}

function showLoadError(error) {
  console.error("[BioDefender]", error);
  const startModal = document.getElementById("start-modal");
  const endModal = document.getElementById("end-modal");
  const qText = document.getElementById("q-text");
  const errEl = document.getElementById("load-error");
  const retryEl = document.getElementById("load-retry");
  if (startModal) startModal.style.display = "flex";
  if (endModal) endModal.style.display = "none";
  if (qText) qText.textContent = "無法開始：" + error.message;
  if (errEl) errEl.textContent = error.message;
  if (retryEl) retryEl.style.display = "inline-flex";
}

async function readQuestionJSON(relativePath, bustCache = false) {
  const url = new URL(relativePath, window.location.href);
  if (url.protocol === "file:") {
    throw new Error("目前以 file:// 開啟，請透過 HTTP/HTTPS 連結開啟遊戲。");
  }
  if (bustCache) url.searchParams.set("t", Date.now());
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url.href, { signal: controller.signal, cache: "no-store" });
    if (!response.ok) throw new Error("HTTP " + response.status);
    return await response.json();
  } catch (error) {
    throw new Error(url.pathname.split("/").pop() + "：" + (error.name === "AbortError" ? "請求逾時" : error.message));
  } finally {
    clearTimeout(timeout);
  }
}

function flattenManifestUnits(data) {
  const list = [];
  if (data && Array.isArray(data.publishers)) {
    data.publishers.forEach(pub => {
      if (pub.status === "placeholder" || !Array.isArray(pub.semesters)) return;
      pub.semesters.forEach(sem => {
        if (!Array.isArray(sem.units)) return;
        sem.units.forEach(u => {
          if (u && u.file && u.title) {
            list.push({ ...u, publisher: u.publisher || pub.name, semester: u.semester || sem.name });
          }
        });
      });
    });
  }
  if (!list.length && data && Array.isArray(data.units)) {
    data.units.forEach(u => {
      if (u && u.file && u.title) list.push(u);
    });
  }
  return list;
}

function resolveUnit(value) {
  if (!value || value === "FAST_DEFAULT") return null;
  const exact = flatUnits.find(u => u.file === value);
  if (exact) return exact;
  const matches = flatUnits.filter(u => u.id === value);
  if (matches.length === 1) return matches[0];
  throw new Error(matches.length > 1 ? "單元代碼不唯一，請教師使用含完整題庫檔名的 QR Code。" : "指定單元不在題庫清單中。");
}

function populateUnitSelects(data) {
  const selects = [document.getElementById("unit-select"), document.getElementById("modal-unit-select")];
  selects.forEach(sel => {
    if (!sel) return;
    sel.innerHTML = "";

    const fastOpt = document.createElement("option");
    fastOpt.value = "FAST_DEFAULT";
    fastOpt.textContent = "🎯 內建精選生物快問快答";
    sel.appendChild(fastOpt);

    let grouped = false;
    if (data && Array.isArray(data.publishers)) {
      data.publishers.forEach(pub => {
        if (pub.status === "placeholder" || !Array.isArray(pub.semesters)) return;
        pub.semesters.forEach(sem => {
          if (!Array.isArray(sem.units) || !sem.units.length) return;
          grouped = true;
          const og = document.createElement("optgroup");
          og.label = `${pub.name} · ${sem.name}`;
          sem.units.forEach(u => {
            if (!u.file || !u.title) return;
            const opt = document.createElement("option");
            opt.value = u.file;
            opt.textContent = u.title;
            og.appendChild(opt);
          });
          sel.appendChild(og);
        });
      });
    }

    if (!grouped && flatUnits.length) {
      flatUnits.forEach(u => {
        const opt = document.createElement("option");
        opt.value = u.file || u.id;
        opt.textContent = u.title;
        sel.appendChild(opt);
      });
    }
  });
}

async function initManifestAndUnits() {
  manifestData = null;
  flatUnits = [];
  const data = await readQuestionJSON("../questions/manifest.json", true);
  flatUnits = flattenManifestUnits(data);
  if (!flatUnits.length) {
    throw new Error("manifest 題庫清單格式錯誤或為空。");
  }
  manifestData = data;
  const params = new URLSearchParams(window.location.search);
  const requested = params.get("unit") || params.get("file");
  dispatchedUnit = requested ? (resolveUnit(requested)?.file || "") : "";
  populateUnitSelects(data);
  applyUnitSelection(dispatchedUnit || "FAST_DEFAULT");
}

function applyUnitSelection(val) {
  currentUnitId = dispatchedUnit && !isTeacherPreviewMode() ? dispatchedUnit : (val || "FAST_DEFAULT");
  const selTop = document.getElementById("unit-select");
  const selModal = document.getElementById("modal-unit-select");
  const teacherPreview = isTeacherPreviewMode();

  if (selTop) {
    if (Array.from(selTop.options).some(o => o.value === currentUnitId)) {
      selTop.value = currentUnitId;
    }
    selTop.disabled = !teacherPreview && (!!dispatchedUnit || isRunning);
  }
  if (selModal) {
    if (Array.from(selModal.options).some(o => o.value === currentUnitId)) {
      selModal.value = currentUnitId;
    }
    selModal.disabled = !teacherPreview && !!dispatchedUnit;
  }
  updateUnitDisplayTitle();
}

function onUnitChange(val) {
  const teacherPreview = isTeacherPreviewMode();
  if (!teacherPreview && dispatchedUnit) return;
  applyUnitSelection(val);

  // 教師預覽模式允許於遊戲途中即時切換單元並重啟新一輪
  if (teacherPreview && isRunning) {
    stopActiveRoundForSwitch();
    combatFeedback("📚 已切換題庫單元，重新部署星際波次！");
    startMission(0, false);
  }
}
window.onUnitChange = onUnitChange;

function stopActiveRoundForSwitch() {
  isRunning = false;
  isPaused = false;
  questionSettled = true;
  clearRoundTimers();
  bullets = [];
  enemyBullets = [];
  particles = [];
  shockwaves = [];
  floatingTexts = [];
  const pauseOverlay = document.getElementById("pauseOverlay");
  if (pauseOverlay) pauseOverlay.style.display = "none";
  const hint = document.getElementById("hint-banner");
  if (hint) hint.style.display = "none";
}

function updateUnitDisplayTitle() {
  const disp = document.getElementById("unit-display-name");
  if (!disp) return;
  if (!currentUnitId || currentUnitId === "FAST_DEFAULT") {
    disp.textContent = "🎯 精選快問快答";
    return;
  }
  const found = flatUnits.find(item => item.file === currentUnitId || item.id === currentUnitId);
  disp.textContent = found ? `📚 ${found.title}` : "📚 生物單元測驗";
}

async function fetchQuestionsForCurrentUnit() {
  if (!currentUnitId || currentUnitId === "FAST_DEFAULT") {
    return DEFAULT_QUESTION_BANK;
  }
  try {
    if (!manifestData) await initManifestAndUnits();
    const resolved = resolveUnit(currentUnitId);
    if (!resolved || !resolved.file) return DEFAULT_QUESTION_BANK;
    return await loadSingleUnitFile(resolved.file);
  } catch (err) {
    console.warn("無法取得指定題庫，降級使用內建題庫:", err);
    return DEFAULT_QUESTION_BANK;
  }
}

async function loadSingleUnitFile(file) {
  if (loadedBankMap[file]) return loadedBankMap[file];
  const data = await readQuestionJSON("../questions/" + file, false);
  const raw = data.questions || (Array.isArray(data) ? data : []);
  if (!raw.length) throw new Error("指定題庫沒有題目：" + file);
  const formatted = raw.map((item, index) => {
    const values = Array.isArray(item.options)
      ? item.options
      : [item.options?.A, item.options?.B, item.options?.C, item.options?.D];
    const answer = item.answer ?? item.ans;
    const ans = typeof answer === "number" ? "ABCD"[answer] : String(answer || "").toUpperCase();
    const q = item.question || item.q;
    if (!q || values.length !== 4 || values.some(v => typeof v !== "string" || !v.trim()) || !/^[ABCD]$/.test(ans)) {
      throw new Error("題庫第 " + (index + 1) + " 題格式錯誤");
    }
    return {
      q,
      options: { A: values[0], B: values[1], C: values[2], D: values[3] },
      ans,
      hint: item.explanation || item.hint || "請仔細觀察題幹關鍵字與生物構造功能！"
    };
  });
  loadedBankMap[file] = formatted;
  return formatted;
}

/* ========================================================
   4. UI 輔助（暫停 / 字體放大 / 狀態列 / 提示）
   ======================================================== */
function togglePause(forceState) {
  if (!isRunning && !isPaused) return;
  isPaused = typeof forceState === "boolean" ? forceState : !isPaused;
  const overlay = document.getElementById("pauseOverlay");
  if (overlay) overlay.style.display = isPaused ? "flex" : "none";
  const btn = document.getElementById("btn-freeze");
  if (btn) btn.textContent = isPaused ? "▶️ 繼續" : "⏸️ 暫停";

  if (audioCtx) {
    if (isPaused && audioCtx.state === "running") audioCtx.suspend().catch(() => {});
    else if (!isPaused && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  }
}
window.togglePause = togglePause;

function toggleZoom() {
  isZoomed = !isZoomed;
  const panel = document.getElementById("question-panel");
  const container = document.getElementById("game-container");
  if (panel) panel.classList.toggle("font-zoomed", isZoomed);
  if (container) container.classList.toggle("is-zoomed", isZoomed);
  const btn = document.getElementById("btn-zoom");
  if (btn) btn.textContent = isZoomed ? "🔍 標準" : "🔍 放大";
  setTimeout(resizeCanvas, 50);
}
window.toggleZoom = toggleZoom;
window.toggleSound = toggleSound;

document.addEventListener("visibilitychange", () => {
  if (document.hidden && isRunning && !isPaused) togglePause(true);
});

function formatSessionTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function startSessionClock() {
  if (sessionTimer) return;
  sessionTimer = setInterval(() => {
    if (!isRunning || isPaused) return;
    sessionElapsedSeconds++;
    const el = document.getElementById("session-time-val");
    if (el) el.textContent = formatSessionTime(sessionElapsedSeconds);
    if (sessionElapsedSeconds >= 18 * 60 && !sessionWarned18m) {
      sessionWarned18m = true;
      combatFeedback("🔔 課堂剩餘約 2 分鐘，請把握時間完成本輪！");
    }
  }, 1000);
}

function updateHUD() {
  const livesVal = document.getElementById("lives-val");
  const shieldsVisual = document.getElementById("shields-visual");
  const scoreVal = document.getElementById("score-val");
  const comboVal = document.getElementById("combo-val");
  const comboBox = document.getElementById("hud-combo");
  const feverBadge = document.getElementById("fever-badge");
  const rankVal = document.getElementById("rank-val");
  const wrap = document.getElementById("canvas-wrap");

  if (livesVal) livesVal.textContent = lives;
  if (shieldsVisual) {
    const safeLives = Math.max(0, Math.min(3, lives));
    shieldsVisual.textContent = "🛡️".repeat(safeLives) + "▫️".repeat(3 - safeLives);
  }
  if (scoreVal) scoreVal.textContent = score;
  if (comboVal) comboVal.textContent = combo;

  const isFever = combo >= 3;
  if (comboBox) comboBox.classList.toggle("is-fever", isFever);
  if (feverBadge) feverBadge.textContent = combo >= 4 ? "ACE!" : (isFever ? "FEVER" : "");
  if (wrap) {
    wrap.classList.toggle("is-fever", isFever && !isBossWave);
    wrap.classList.toggle("is-boss", isBossWave);
  }

  const nextRank = getRankLabel(score);
  if (rankVal) rankVal.textContent = nextRank;
  if (isRunning && nextRank !== currentRankLabel) {
    currentRankLabel = nextRank;
    addFloatingText(cw / 2, ch * 0.42, `🎉 晉升：${nextRank}`, "#fde68a", 18);
    combatFeedback(`🎖️ 艦隊階級晉升：${nextRank}！`);
  }
  updateMissionUI();
}

function updateMissionUI() {
  const progress = document.getElementById("question-progress");
  if (progress) {
    progress.textContent = isRunning
      ? (isBossWave
          ? `BOSS WAVE · ${gameQuestions.length}/${gameQuestions.length}`
          : `MISSION ${Math.min(currentQIndex + 1, gameQuestions.length)} / ${gameQuestions.length}`)
      : "任務待命";
  }
  const roundEl = document.getElementById("round-val");
  if (roundEl) roundEl.textContent = sessionRounds;
  const statTag = document.getElementById("session-stats-tag");
  if (statTag) statTag.textContent = `第 ${sessionRounds} 輪 · 累計答對 ${sessionTotalCorrect} 題`;
  const fill = document.getElementById("mission-fill");
  if (fill) {
    fill.style.width = (gameQuestions.length ? (logs.length / gameQuestions.length) * 100 : 0) + "%";
  }
  for (const letter of "ABCD") {
    const card = document.getElementById("opt-" + letter);
    if (card) card.disabled = !isRunning || questionSettled;
  }
  const arenaLabel = document.getElementById("arena-label");
  if (arenaLabel) {
    arenaLabel.textContent = isBossWave
      ? "⚠ 最終決戰"
      : (combo >= 3 ? "⚡ 能量全開" : (combo === 2 ? "再答對 1 題 ⚡ 火力全開" : "再答對 " + (2 - combo) + " 題解鎖雙發"));
    arenaLabel.classList.toggle("is-boss-label", isBossWave);
  }
}

function updateAimedLane(forceLetter = null) {
  let letter = forceLetter;
  if (!letter) {
    const span = cw / 4;
    const idx = Math.max(0, Math.min(3, Math.floor(player.x / span)));
    letter = "ABCD"[idx];
  }
  if (letter === aimedLane && !forceLetter) return;
  aimedLane = letter;
  for (const l of "ABCD") {
    const card = document.getElementById("opt-" + l);
    if (card) card.classList.toggle("is-aimed", l === aimedLane && isRunning && !questionSettled);
  }
}

function combatFeedback(text) {
  const el = document.getElementById("combat-feedback");
  if (!el) return;
  clearTimeout(feedbackTimer);
  el.textContent = text;
  el.className = "";
  void el.offsetWidth;
  el.className = "show";
  feedbackTimer = setTimeout(() => { el.className = ""; }, 1400);
}

function revealAnswer(wrongLetter) {
  const q = gameQuestions[currentQIndex];
  if (!q) return;
  for (const letter of "ABCD") {
    const el = document.getElementById("opt-" + letter);
    if (!el) continue;
    el.classList.remove("is-aimed", "is-correct", "is-wrong");
    if (letter === q.ans) el.classList.add("is-correct");
    else if (letter === wrongLetter) el.classList.add("is-wrong");
  }
}

function flashDamage() {
  patrolFX.fracture();
  const wrap = document.getElementById("canvas-wrap");
  const shields = document.getElementById("hud-shields");
  if (wrap) {
    wrap.classList.add("is-damage");
    clearTimeout(damageFlashTimer);
    damageFlashTimer = setTimeout(() => wrap.classList.remove("is-damage"), 320);
  }
  if (shields) {
    shields.classList.remove("is-hit");
    void shields.offsetWidth;
    shields.classList.add("is-hit");
  }
}

function shuffleArray(arr) {
  const pool = [...arr];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

/* ========================================================
   5. 畫布尺寸與深空背景物件
   ======================================================== */
function resizeCanvas() {
  if (!canvas || !ctx) return;
  const wrap = document.getElementById("canvas-wrap");
  if (!wrap) return;
  const oldW = cw || 640;
  const oldH = ch || 360;
  cw = Math.max(260, wrap.clientWidth || 640);
  ch = Math.max(200, wrap.clientHeight || 360);
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(cw * ratio);
  canvas.height = Math.round(ch * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  player.y = Math.max(150, ch - 68);
  player.x = Math.max(player.w / 2, Math.min(cw - player.w / 2, (player.x / oldW) * cw));
  if (player.targetX !== null) {
    player.targetX = Math.max(player.w / 2, Math.min(cw - player.w / 2, (player.targetX / oldW) * cw));
  }

  const span = cw / 4;
  const enemyY = Math.max(66, Math.min(92, ch * 0.27));
  enemies.forEach((e, i) => {
    e.baseX = span * i + span / 2;
    e.baseY = enemyY + (i % 2) * 10;
    e.x = e.baseX;
    e.y = e.baseY;
    e.scale = Math.max(0.72, Math.min(1.18, span / 150));
  });
  bullets.forEach(b => {
    b.x = (b.x / oldW) * cw;
    b.y = (b.y / oldH) * ch;
  });
  stars.forEach(s => {
    s.x = (s.x / oldW) * cw;
    s.y = (s.y / oldH) * ch;
  });
  nebulae.forEach(n => {
    n.x = (n.x / oldW) * cw;
    n.y = (n.y / oldH) * ch;
  });

  if (!isRunning) {
    ctx.clearRect(0, 0, cw, ch);
    drawArena();
    drawPlayer(player.x, player.y);
  }
}
window.addEventListener("resize", resizeCanvas);

function initStars() {
  stars = [];
  for (let i = 0; i < 72; i++) {
    const layer = i < 36 ? 0 : (i < 58 ? 1 : 2);
    stars.push({
      x: Math.random() * cw,
      y: Math.random() * ch,
      r: layer === 0 ? 0.9 : (layer === 1 ? 1.4 : 2.1),
      vy: layer === 0 ? 0.35 : (layer === 1 ? 0.85 : 1.75),
      alpha: layer === 0 ? 0.35 : (layer === 1 ? 0.65 : 0.92),
      twinkle: Math.random() * Math.PI * 2,
      tint: layer === 2 && Math.random() > 0.6 ? "#7dd3fc" : "#ffffff"
    });
  }
  nebulae = [
    { x: cw * 0.2, y: ch * 0.32, r: Math.max(120, cw * 0.22), color: "rgba(14, 165, 233, 0.14)", drift: 0.12 },
    { x: cw * 0.78, y: ch * 0.28, r: Math.max(110, cw * 0.2), color: "rgba(16, 185, 129, 0.11)", drift: -0.1 },
    { x: cw * 0.5, y: ch * 0.75, r: Math.max(140, cw * 0.25), color: "rgba(56, 189, 248, 0.09)", drift: 0.08 }
  ];
}

/* ========================================================
   6. 啟動與載入題目
   ======================================================== */
async function startMission(bonusCount, isNewRound) {
  if (isStarting || isRunning) return;
  isStarting = true;
  const launch = document.getElementById("launch-button");
  if (launch) {
    launch.disabled = true;
    launch.textContent = "正在連接指定題庫…";
  }

  try {
    const student = (window.BioGameSuite && typeof window.BioGameSuite.getStudent === "function")
      ? window.BioGameSuite.getStudent()
      : {};
    const cEl = document.getElementById("user-class");
    const sEl = document.getElementById("user-seat");
    const nEl = document.getElementById("user-name");

    const c = student.class || (cEl ? cEl.value.trim() : "") || "701";
    let s = student.seat || (sEl ? sEl.value.trim() : "") || "01";
    const n = student.name || (nEl ? nEl.value.trim() : "") || "防衛隊員";
    if (s.length === 1 && !isNaN(s)) s = "0" + s;
    playerProfile = { cls: c, seat: s, name: n };

    if (!isTeacherPreviewMode()) initAudio();
    startSessionClock();

    if (bonusCount || isNewRound || hasFinishedAtLeastOneRound) {
      sessionRounds++;
    }

    if (student.unit && student.unit !== "FAST_DEFAULT") {
      currentUnitId = student.unit;
    } else if (!currentUnitId) {
      currentUnitId = dispatchedUnit || "FAST_DEFAULT";
    }
    updateUnitDisplayTitle();

    isUnlimitedTime = isUnlimitedTimerMode();

    const urlParams = new URLSearchParams(window.location.search);
    const targetQCount = bonusCount === 10
      ? 10
      : Math.max(1, parseInt(urlParams.get("qcount") || urlParams.get("count"), 10) || 10);

    const pool = await fetchQuestionsForCurrentUnit();
    let unusedPool = pool.filter(q => !sessionAnsweredQuestions.has(q.q));
    if (unusedPool.length < targetQCount) {
      sessionAnsweredQuestions.clear();
      unusedPool = [...pool];
    }
    gameQuestions = shuffleArray(unusedPool).slice(0, targetQCount);
    gameQuestions.forEach(q => sessionAnsweredQuestions.add(q.q));

    const endModal = document.getElementById("end-modal");
    const startModal = document.getElementById("start-modal");
    const retryEl = document.getElementById("load-retry");
    if (endModal) endModal.style.display = "none";
    if (startModal) startModal.style.display = "none";
    if (retryEl) retryEl.style.display = "none";

    const unitSel = document.getElementById("unit-select");
    if (unitSel) unitSel.disabled = !isTeacherPreviewMode();

    clearRoundTimers();
    resizeCanvas();
    initStars();

    score = 0;
    lives = 3;
    combo = 0;
    maxCombo = 0;
    sporesIntercepted = 0;
    currentRankLabel = RANK_TIERS[0].label;
    isBossWave = false;
    emergencyRepairs = 0;
    isPaused = false;
    isOverheated = false;
    currentQIndex = 0;
    logs = [];
    particles = [];
    shockwaves = [];
    floatingTexts = [];
    bullets = [];
    enemyBullets = [];
    player.targetX = null;
    player.tilt = 0;
    player.recoil = 0;
    player.x = cw / 2;
    screenShake = 0;
    muzzleFlash = 0;
    nextSporeTime = performance.now() + 4600;
    playerInvulnerableUntil = 0;
    isRunning = true;

    updateHUD();
    loadQuestion(0);
    rafId = requestAnimationFrame(gameLoop);
  } catch (error) {
    showLoadError(error);
  } finally {
    isStarting = false;
    if (launch) {
      launch.disabled = false;
      launch.textContent = "啟動戰機 · 進入任務 →";
    }
  }
}

function loadQuestion(idx) {
  questionVersion++;
  questionSettled = true;
  clearInterval(qTimer);
  qTimer = null;
  clearTimeout(hintTimer);
  hintTimer = null;
  clearTimeout(nextQuestionTimer);
  nextQuestionTimer = null;

  const hintBanner = document.getElementById("hint-banner");
  if (hintBanner) hintBanner.style.display = "none";
  bullets = [];
  enemyBullets = [];
  floatingTexts = [];
  nextSporeTime = performance.now() + 4500;

  if (idx >= gameQuestions.length) {
    endMission();
    return;
  }

  isBossWave = gameQuestions.length >= 2 && idx === gameQuestions.length - 1;
  patrolFX.start(idx, gameQuestions.length);
  if (isBossWave) {
    combatFeedback("⚠ 母艦降臨！瞄準正解怪獸");

  }

  const q = gameQuestions[idx];
  if (!q.shuffled) {
    const origCorrectText = q.options[q.ans];
    const shuffledTexts = shuffleArray([q.options.A, q.options.B, q.options.C, q.options.D]);
    q.options = {
      A: shuffledTexts[0],
      B: shuffledTexts[1],
      C: shuffledTexts[2],
      D: shuffledTexts[3]
    };
    const newKey = "ABCD".split("").find(k => q.options[k] === origCorrectText);
    if (newKey) q.ans = newKey;
    q.shuffled = true;
  }

  const qText = document.getElementById("q-text");
  if (qText) qText.textContent = `Q${idx + 1}. ${q.q}`;

  for (const letter of "ABCD") {
    const card = document.getElementById("opt-" + letter);
    if (!card) continue;
    card.className = "opt-card " + letter;
    const body = card.querySelector(".opt-body");
    if (body) body.textContent = q.options[letter];
    else card.textContent = `${letter}. ${q.options[letter]}`;
  }
  document.querySelector("#question-panel .options-grid")?.classList.toggle("lane-row",
    [..."ABCD"].every(key => String(q.options[key]).length <= 12));

  const span = cw / 4;
  const enemyY = Math.max(66, Math.min(92, ch * 0.27));
  const scale = Math.max(0.72, Math.min(1.18, span / 150));
  enemies = MONSTER_TYPES.map((m, i) => ({
    ...m,
    x: span * i + span / 2,
    y: enemyY + (i % 2) * 10,
    baseX: span * i + span / 2,
    baseY: enemyY + (i % 2) * 10,
    scale,
    pulse: 0
  }));

  qTimeRemaining = QUESTION_TIME_LIMIT;
  questionSettled = false;

  const fill = document.getElementById("time-fill");
  const label = document.getElementById("timer-label");
  if (isUnlimitedTime) {
    if (fill) {
      fill.style.width = "100%";
      fill.className = "time-bar-fill unlimited";
    }
    if (label) {
      label.textContent = "♾️ 不限時";
      label.classList.add("is-unlimited");
    }
  } else {
    if (fill) {
      fill.style.width = "100%";
      fill.className = "time-bar-fill";
    }
    if (label) {
      label.textContent = `${QUESTION_TIME_LIMIT} 秒`;
      label.classList.remove("is-unlimited");
    }
    startTimer();
  }

  updateHUD();
  updateAimedLane(aimedLane);
}

function startTimer() {
  clearInterval(qTimer);
  if (isUnlimitedTime) return;
  const version = questionVersion;
  qTimer = setInterval(() => {
    if (!isRunning || isPaused || questionSettled || version !== questionVersion) return;
    qTimeRemaining -= 0.1;
    const label = document.getElementById("timer-label");
    const fill = document.getElementById("time-fill");
    if (label) label.textContent = Math.max(0, Math.ceil(qTimeRemaining)) + " 秒";
    if (fill) {
      fill.className = "time-bar-fill" + (qTimeRemaining <= 5 ? " urgent" : "");
      fill.style.width = Math.max(0, (qTimeRemaining / QUESTION_TIME_LIMIT) * 100) + "%";
    }
    if (qTimeRemaining <= 0) {
      clearInterval(qTimer);
      qTimer = null;
      handleTimeout();
    }
  }, 100);
}

function settleQuestion() {
  if (!isRunning || questionSettled) return false;
  questionSettled = true;
  clearInterval(qTimer);
  qTimer = null;
  bullets = [];
  enemyBullets = [];
  updateMissionUI();
  return true;
}

function handleTimeout() {
  if (!settleQuestion()) return;
  lives--;
  combo = 0;
  flashDamage();
  if (!reducedMotion) screenShake = 7;
  if (lives <= 0) {
    lives = 1;
    emergencyRepairs++;
    combatFeedback("🚨 護盾歸零！緊急充能完成，堅持完成挑戰！");
  }
  updateHUD();
  soundExplode();
  revealAnswer();
  const current = gameQuestions[currentQIndex];
  logs.push({ q: current.q, correct: false, ans: current.ans, reason: "思考逾時", hint: current.hint });
  showHint("⏰ 時間到！", current);
}

/* ========================================================
   7. 操控、鎖定航道與追蹤電漿彈
   ======================================================== */
function lockOptionLane(letter) {
  if (!isRunning || isPaused || questionSettled) return;
  const target = enemies.find(e => e.letter === letter);
  if (!target) return;
  player.targetX = target.baseX;
  target.pulse = 1;
  updateAimedLane(letter);
  soundLockOn();
  combatFeedback(`🎯 已鎖定 [${letter}] 航道！再點怪獸或按空白鍵開火！`);
}
window.lockOptionLane = lockOptionLane;

window.addEventListener("keydown", (e) => {
  if (!isRunning || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName || "") || e.target?.isContentEditable) return;
  if (e.code === "KeyP" || (e.code === "Space" && e.ctrlKey)) {
    e.preventDefault();
    togglePause();
    return;
  }
  if (isPaused) return;
  if (e.code === "Enter" && hintTimer) {
    e.preventDefault();
    advanceFromHint();
    return;
  }
  if (e.code === "Space" && e.target?.tagName === "BUTTON") return;
  if (["Space", "ArrowLeft", "ArrowRight", "KeyA", "KeyB", "KeyC", "KeyD", "Digit1", "Digit2", "Digit3", "Digit4"].includes(e.code)) {
    e.preventDefault();
  }
  keys[e.code] = true;
  if (e.code === "Space") fireBullet(null);
  else if (e.code === "KeyA" || e.code === "Digit1") directShoot("A");
  else if (e.code === "KeyB" || e.code === "Digit2") directShoot("B");
  else if (e.code === "KeyC" || e.code === "Digit3") directShoot("C");
  else if (e.code === "KeyD" || e.code === "Digit4") directShoot("D");
});

window.addEventListener("keyup", (e) => { keys[e.code] = false; });
window.addEventListener("blur", () => { keys = {}; });

function positionPointer(clientX) {
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  player.targetX = null;
  const nextX = Math.max(player.w / 2, Math.min(cw - player.w / 2, ((clientX - rect.left) * cw) / rect.width));
  player.tilt = Math.max(-0.35, Math.min(0.35, (nextX - player.x) * 0.04));
  player.x = nextX;
  updateAimedLane();
}

if (canvas) {
  canvas.addEventListener("pointerdown", (e) => {
    if (!isRunning || isPaused || questionSettled || lastPointerId !== null || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    lastPointerId = e.pointerId;
    canvas.setPointerCapture?.(e.pointerId);

    const rect = canvas.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) * cw) / rect.width;
    const clickY = ((e.clientY - rect.top) * ch) / rect.height;

    const clickedEnemy = enemies.find(m => Math.hypot(clickX - m.x, clickY - m.y) < 64 * (m.scale || 1));
    if (clickedEnemy) {
      isAimingMonster = true;
      isDragging = false;
      player.x = Math.max(player.w / 2, Math.min(cw - player.w / 2, clickedEnemy.baseX));
      player.targetX = null;
      clickedEnemy.pulse = 1;
      updateAimedLane(clickedEnemy.letter);
      fireBullet(clickedEnemy.letter);
      return;
    }

    isAimingMonster = false;
    isDragging = true;
    positionPointer(e.clientX);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (lastPointerId === e.pointerId && isDragging) {
      positionPointer(e.clientX);
    }
  });

  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(type, (e) => {
      if (lastPointerId === e.pointerId) {
        if (isDragging && !isAimingMonster && isRunning && !isPaused && !questionSettled) {
          fireBullet(null);
        }
        isDragging = false;
        isAimingMonster = false;
        lastPointerId = null;
      }
    });
  }
}

function directShoot(letter) {
  if (isPaused || isOverheated || !isRunning || questionSettled) return;
  const target = enemies.find(e => e.letter === letter);
  if (!target) return;
  player.x = Math.max(player.w / 2, Math.min(cw - player.w / 2, target.baseX));
  player.targetX = null;
  target.pulse = 1;
  updateAimedLane(letter);
  fireBullet(letter);
}

function fireBullet(targetLetter = null) {
  if (isPaused || isOverheated || !isRunning || questionSettled) return;
  const isFever = combo >= 3;
  const isTwin = combo >= 2;
  player.recoil = 8;
  muzzleFlash = 1;
  const speed = isFever ? -14.5 : -12;
  const color = combo >= 4 ? "#fbbf24" : (isFever ? "#f59e0b" : "#38bdf8");

  if (isTwin) {
    bullets.push({ x: player.x - 10, y: player.y - 20, vx: 0, vy: speed, r: 5.5, targetLetter, color });
    bullets.push({ x: player.x + 10, y: player.y - 20, vx: 0, vy: speed, r: 5.5, targetLetter, color });
  } else {
    bullets.push({ x: player.x, y: player.y - 22, vx: 0, vy: speed, r: 6, targetLetter, color });
  }
  soundLaser(isFever);
}

function addFloatingText(x, y, text, color = "#ffffff", size = 16) {
  floatingTexts.push({ x, y, text, color, size, alpha: 1, vy: -1.15, life: 56 });
}

function addShockwave(x, y, color, maxRadius = 64) {
  shockwaves.push({ x, y, r: 10, maxRadius, color, alpha: 0.9 });
}

function createBurstParticles(x, y, color, count = 24) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 5.2 + 1.5;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: Math.random() * 3.8 + 1.8,
      color: i % 4 === 0 ? "#ffffff" : color,
      alpha: 1,
      decay: Math.random() * 0.028 + 0.018
    });
  }
}

function hitTarget(enemy) {
  if (!enemies.includes(enemy) || !settleQuestion()) return;
  const q = gameQuestions[currentQIndex];
  createBurstParticles(enemy.x, enemy.y, enemy.theme, enemy.letter === q.ans ? 30 : 20);
  addShockwave(enemy.x, enemy.y, enemy.letter === q.ans ? "#34d399" : "#f87171", 72);

  if (enemy.letter === q.ans) {
    combo++;
    patrolFX.burst(enemy);
    if (combo > maxCombo) maxCombo = combo;
    sessionTotalCorrect++;

    const speedBonus = isUnlimitedTime ? 4 : Math.min(8, Math.floor(qTimeRemaining * 0.35));
    const roundGain = 15 + Math.min(15, combo * 3) + speedBonus;
    score += roundGain;

    if (combo === 3) {
      soundFever();

    } else {
      soundHitCorrect(combo);
    }
    addFloatingText(enemy.x, enemy.y - 4, `+${roundGain}`, "#6ee7b7", 20);
    const upgrade = ["", "命中正解", "雙發解鎖", "火力全開", "王牌展翼"][combo];
    const milestone = (currentQIndex + 1) % 5 === 0;
    const headline = isBossWave ? "母艦擊破" : milestone ? "穿越星域" : upgrade || "精準命中";
    combatFeedback(headline + " +" + roundGain + (combo > 1 ? "  ·  " + combo + " COMBO" : ""));
    logs.push({ q: q.q, correct: true, ans: q.ans, hint: q.hint });
    updateHUD();

    const version = questionVersion;
    clearTimeout(nextQuestionTimer);
    nextQuestionTimer = setTimeout(() => {
      if (isRunning && version === questionVersion) {
        currentQIndex++;
        loadQuestion(currentQIndex);
      }
    }, 620);
  } else {
    soundExplode();
    lives--;
    combo = 0;
    flashDamage();
    if (!reducedMotion) screenShake = 8;
    if (lives <= 0) {
      lives = 1;
      emergencyRepairs++;
      combatFeedback("🚨 護盾歸零！緊急充能完成，繼續挑戰！");
    }
    addFloatingText(enemy.x, enemy.y - 4, "✗ 答錯", "#fda4af", 18);
    updateHUD();
    logs.push({ q: q.q, correct: false, ans: q.ans, myAns: enemy.letter, hint: q.hint });
    revealAnswer(enemy.letter);
    triggerOverheat();
    showHint(`護盾受損，看看正解再出發！`, q);
  }
}

function triggerOverheat() {
  isOverheated = true;
  clearTimeout(overheatTimer);
  overheatTimer = setTimeout(() => { isOverheated = false; }, OVERHEAT_DURATION_MS);
}

function advanceFromHint() {
  if (!isRunning || !questionSettled || !hintTimer) return;
  clearTimeout(hintTimer);
  hintTimer = null;
  const banner = document.getElementById("hint-banner");
  if (banner) banner.style.display = "none";
  currentQIndex++;
  loadQuestion(currentQIndex);
}
window.advanceFromHint = advanceFromHint;

function showHint(titleText, questionObj) {
  clearInterval(qTimer);
  qTimer = null;
  const banner = document.getElementById("hint-banner");
  if (!banner) return;

  const ansKey = questionObj.ans;
  const ansText = questionObj.options?.[ansKey] || "";
  banner.innerHTML = `
    <div class="hint-head">
      <span class="hint-title">${escapeHtml(titleText)}</span>
      <span class="hint-answer-pill">✅ 正解：${escapeHtml(ansKey)} · ${escapeHtml(ansText)}</span>
    </div>
    <div class="hint-explain">💡 <b>觀念解析：</b>${escapeHtml(questionObj.hint || "請仔細觀察題幹關鍵字與生物構造功能！")}</div>
    <div class="hint-footer">
      <div class="hint-progress-track"><div class="hint-progress-fill"></div></div>
      <button type="button" class="hint-next-btn" onclick="advanceFromHint()">➡️ 我看懂了，下一題</button>
    </div>
  `;
  banner.style.display = "block";

  const version = questionVersion;
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => {
    if (!isRunning || !questionSettled || version !== questionVersion) return;
    hintTimer = null;
    banner.style.display = "none";
    currentQIndex++;
    loadQuestion(currentQIndex);
  }, HINT_DURATION_MS);
}

/* ========================================================
   8. 進階深空生醫繪製引擎 (Canvas 2D)
   ======================================================== */
function drawArena() {
  if (!ctx) return;
  ctx.save();

  // 柔和星雲光暈
  nebulae.forEach(n => {
    const grad = ctx.createRadialGradient(n.x, n.y, 4, n.x, n.y, n.r);
    grad.addColorStop(0, n.color);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  });

  // 四條航道光走廊與鎖定高亮
  const span = cw / 4;
  for (let i = 0; i < 4; i++) {
    const letter = "ABCD"[i];
    if (isRunning && !questionSettled && letter === aimedLane) {
      const m = MONSTER_TYPES[i];
      const beam = ctx.createLinearGradient(0, 32, 0, ch - 30);
      beam.addColorStop(0, m.glow.replace("0.65", "0.14"));
      beam.addColorStop(1, m.glow.replace("0.65", "0.02"));
      ctx.fillStyle = beam;
      ctx.fillRect(span * i, 0, span, ch);
    }
    if (i > 0) {
      ctx.strokeStyle = "rgba(125, 211, 252, 0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.setLineDash([3, 8]);
      ctx.moveTo(span * i, 30);
      ctx.lineTo(span * i, ch - 30);
      ctx.stroke();
    }
  }

  ctx.setLineDash([]);
  // 行星防禦護盾弧線
  const horizonGrad = ctx.createLinearGradient(0, ch - 60, 0, ch);
  horizonGrad.addColorStop(0, "rgba(56, 189, 248, 0)");
  horizonGrad.addColorStop(1, combo >= 3 ? "rgba(251, 191, 36, 0.2)" : "rgba(56, 189, 248, 0.18)");
  ctx.fillStyle = horizonGrad;
  ctx.beginPath();
  ctx.ellipse(cw / 2, ch + 38, cw * 0.62, 82, 0, Math.PI, 0, false);
  ctx.fill();

  ctx.strokeStyle = combo >= 3 ? "rgba(251, 191, 36, 0.35)" : "rgba(125, 211, 252, 0.28)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(cw / 2, ch + 38, cw * 0.62, 82, 0, Math.PI, 0, false);
  ctx.stroke();

  ctx.restore();
}

function drawPlayer(x, y) {
  if (!ctx) return;
  const isInv = performance.now() < playerInvulnerableUntil;
  if (isInv && Math.floor(gameTick / 4) % 2 === 0) return;

  const isFever = combo >= 3;
  const isAce = combo >= 4;
  const isTwin = combo >= 2;
  const drawY = y + player.recoil;

  ctx.save();
  ctx.translate(x, drawY);
  ctx.rotate(player.tilt);
  patrolFX.ship();

  // 能量護盾泡 (無敵或滿護盾時若連擊高呈現微光)
  if (isInv || isAce) {
    ctx.strokeStyle = isInv ? "rgba(244, 63, 94, 0.75)" : "rgba(251, 191, 36, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -2, 31, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 雙離子推進尾焰
  const flameH = 12 + Math.sin(gameTick * 0.55) * 4 + (isFever ? 6 : 0);
  const flameColor = isOverheated ? "#64748b" : (isAce ? "#fde047" : (isFever ? "#fb923c" : "#38bdf8"));
  ctx.shadowColor = flameColor;
  ctx.shadowBlur = isOverheated ? 0 : 14;
  [-10, 10].forEach(ox => {
    ctx.fillStyle = flameColor;
    ctx.beginPath();
    ctx.moveTo(ox - 4, 13);
    ctx.lineTo(ox, 13 + flameH);
    ctx.lineTo(ox + 4, 13);
    ctx.closePath();
    ctx.fill();
  });

  // 黃金王牌擴展翼（Combo >= 4 進化外觀）
  if (isAce && !isOverheated) {
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.moveTo(-28, 11);
    ctx.lineTo(-14, -4);
    ctx.lineTo(-14, 14);
    ctx.closePath();
    ctx.moveTo(28, 11);
    ctx.lineTo(14, -4);
    ctx.lineTo(14, 14);
    ctx.closePath();
    ctx.fill();
  }

  // 機翼主體 (後掠三角翼)
  const wingGrad = ctx.createLinearGradient(-24, 0, 24, 12);
  if (isOverheated) {
    wingGrad.addColorStop(0, "#475569");
    wingGrad.addColorStop(1, "#64748b");
  } else if (isAce) {
    wingGrad.addColorStop(0, "#d97706");
    wingGrad.addColorStop(0.5, "#fef08a");
    wingGrad.addColorStop(1, "#d97706");
  } else if (isTwin) {
    wingGrad.addColorStop(0, "#0284c7");
    wingGrad.addColorStop(0.5, "#fde68a");
    wingGrad.addColorStop(1, "#0284c7");
  } else {
    wingGrad.addColorStop(0, "#0369a1");
    wingGrad.addColorStop(0.5, "#38bdf8");
    wingGrad.addColorStop(1, "#0369a1");
  }
  ctx.shadowColor = isAce ? "#fbbf24" : "#38bdf8";
  ctx.shadowBlur = isOverheated ? 0 : 12;
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(24, 12);
  ctx.lineTo(10, 10);
  ctx.lineTo(0, 16);
  ctx.lineTo(-10, 10);
  ctx.lineTo(-24, 12);
  ctx.closePath();
  ctx.fill();

  // 機身中軸金屬稜線
  ctx.fillStyle = isOverheated ? "#94a3b8" : "#f8fafc";
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(7, 8);
  ctx.lineTo(0, 13);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();

  // 翼尖導航燈
  ctx.fillStyle = isOverheated ? "#475569" : "#f43f5e";
  ctx.beginPath();
  ctx.arc(-22, 11, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isOverheated ? "#475569" : "#34d399";
  ctx.beginPath();
  ctx.arc(22, 11, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // 駕駛艙高光玻璃罩
  const glassGrad = ctx.createLinearGradient(0, -12, 0, 4);
  glassGrad.addColorStop(0, "#bae6fd");
  glassGrad.addColorStop(1, "#0284c7");
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.ellipse(0, -3, 4.5, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 砲口閃光
  if (muzzleFlash > 0.05) {
    ctx.fillStyle = `rgba(255, 255, 255, ${muzzleFlash})`;
    ctx.beginPath();
    ctx.arc(0, -26, 7 * muzzleFlash, 0, Math.PI * 2);
    ctx.fill();
  }

  // 過熱冷卻提示
  if (isOverheated) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fda4af";
    ctx.font = "800 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("💨 冷卻中...", 0, -32);
  }

  ctx.restore();
}

function drawMonster(e) {
  if (!ctx) return;
  const s = e.scale || 1;
  const isAimed = isRunning && !questionSettled && e.letter === aimedLane;
  const pulseBoost = 1 + e.pulse * 0.16;

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(s * pulseBoost, s * pulseBoost);

  // Boss 波能量光環與皇冠
  if (isBossWave) {
    ctx.save();
    ctx.strokeStyle = "rgba(251, 191, 36, 0.72)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    ctx.rotate(gameTick * 0.03);
    ctx.beginPath();
    ctx.arc(0, 0, 31, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 鎖定十字準星
  if (isAimed) {
    ctx.save();
    ctx.strokeStyle = e.theme;
    ctx.lineWidth = 2;
    ctx.rotate(-gameTick * 0.035);
    const r = 30;
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.arc(0, 0, r, -0.35, 0.35);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 航道信標
  ctx.save();
  ctx.strokeStyle = e.theme;
  ctx.lineWidth = isAimed ? 2.6 : 1.3;
  ctx.globalAlpha = isAimed ? .95 : .52;
  ctx.beginPath();
  ctx.ellipse(0, 28, isAimed ? 30 : 21, 4, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (isAimed) {
    ctx.fillStyle = e.theme;
    for (const side of [-1,1]) {
      ctx.save();
      ctx.scale(side,1);
      ctx.beginPath();
      ctx.moveTo(34,0); ctx.lineTo(42,-6); ctx.lineTo(42,6);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();

  // 生物怪獸本體
  ctx.shadowColor = e.theme;
  ctx.shadowBlur = isAimed ? 22 : 13;

  const lookDx = Math.max(-2.5, Math.min(2.5, (player.x - e.x) * 0.015));

  if (e.name === "octopus") {
    const grad = ctx.createRadialGradient(-5, -8, 3, 0, 2, 24);
    grad.addColorStop(0, "#fecaca");
    grad.addColorStop(0.45, e.theme);
    grad.addColorStop(1, e.core);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -2, 18, Math.PI, 0);
    ctx.lineTo(18, 9);
    const wave = Math.sin(gameTick * 0.16) * 3.5;
    ctx.quadraticCurveTo(10, 20 + wave, 0, 10);
    ctx.quadraticCurveTo(-10, 20 - wave, -18, 9);
    ctx.closePath();
    ctx.fill();
    drawTrackingEyes(-6, -2, 6, -2, lookDx);
  } else if (e.name === "jellyfish") {
    const grad = ctx.createRadialGradient(0, -10, 3, 0, 0, 24);
    grad.addColorStop(0, "#e0f2fe");
    grad.addColorStop(0.5, e.theme);
    grad.addColorStop(1, e.core);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -3, 19, Math.PI, 0);
    ctx.quadraticCurveTo(0, 11, -19, -3);
    ctx.fill();
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    [-9, 0, 9].forEach((tx, idx) => {
      ctx.beginPath();
      ctx.moveTo(tx, 6);
      ctx.quadraticCurveTo(tx + Math.sin(gameTick * 0.18 + idx) * 4, 14, tx, 21 + Math.cos(gameTick * 0.18 + idx) * 3);
      ctx.stroke();
    });
    drawTrackingEyes(-6, -4, 6, -4, lookDx);
  } else if (e.name === "cyclops") {
    // 外環胞器軌道
    ctx.save();
    ctx.strokeStyle = "rgba(254, 240, 138, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 25, 9, gameTick * 0.03, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const grad = ctx.createRadialGradient(-4, -6, 3, 0, 0, 20);
    grad.addColorStop(0, "#fef9c3");
    grad.addColorStop(0.5, e.theme);
    grad.addColorStop(1, e.core);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, -1, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(lookDx * 1.4, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(lookDx * 1.4 - 1.5, -1.6, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Chloro-Slime 葉綠素果凍史萊姆
    const squash = 1 + Math.sin(gameTick * 0.12) * 0.06;
    ctx.save();
    ctx.scale(squash, 1 / squash);
    const grad = ctx.createRadialGradient(-5, -10, 3, 0, 2, 23);
    grad.addColorStop(0, "#d1fae5");
    grad.addColorStop(0.5, e.theme);
    grad.addColorStop(1, e.core);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.bezierCurveTo(21, -12, 22, 16, 0, 16);
    ctx.bezierCurveTo(-22, 16, -21, -12, 0, -20);
    ctx.fill();
    // 體內葉綠體顆粒
    ctx.fillStyle = "#047857";
    ctx.beginPath();
    ctx.ellipse(-9, 8, 3.2, 2, 0.3, 0, Math.PI * 2);
    ctx.ellipse(9, 9, 3, 1.8, -0.3, 0, Math.PI * 2);
    ctx.fill();
    drawTrackingEyes(-6.5, -1, 6.5, -1, lookDx);
    ctx.restore();
  }

  // Boss 皇冠
  if (isBossWave) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.moveTo(-11, -18);
    ctx.lineTo(-13, -27);
    ctx.lineTo(-5, -22);
    ctx.lineTo(0, -30);
    ctx.lineTo(5, -22);
    ctx.lineTo(13, -27);
    ctx.lineTo(11, -18);
    ctx.closePath();
    ctx.fill();
  }

  // 醒目 A/B/C/D 目標膠囊徽章
  const badgeY = isBossWave ? -42 : -32 + Math.sin(gameTick * 0.1) * 1.8;
  ctx.shadowBlur = 8;
  ctx.shadowColor = e.theme;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, badgeY, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = e.core;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#0f172a";
  ctx.font = "900 14.5px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(e.letter, 0, badgeY + 0.5);

  ctx.restore();
}

function drawTrackingEyes(x1, y1, x2, y2, lookDx) {
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(x1, y1, 5, 0, Math.PI * 2);
  ctx.moveTo(x2 + 5, y2);
  ctx.arc(x2, y2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  for (const x of [x1, x2]) {
    const px = x + lookDx * .54;
    ctx.fillStyle = "#121735";
    ctx.beginPath();
    ctx.arc(px, y1 + .5, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(px - 1, y1 - .7, 1.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#222046";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, y1 + 5, 2.7, .25, Math.PI - .25);
  ctx.stroke();
}

/* ========================================================
   9. 主遊戲迴圈
   ======================================================== */
let lastPatrolFrame = 0;
function gameLoop(stamp = performance.now()) {
  if (!isRunning || !ctx) return;

  if (!isPaused) {
    gameTick++;
    patrolFX.tick(Math.max(0,Math.min(50, stamp-lastPatrolFrame)));
    lastPatrolFrame=stamp;
    const isFever = combo >= 3;

    // 星空視差流動
    stars.forEach(s => {
      const mult = reducedMotion ? 0 : (isFever ? 2.4 : 1);
      s.y += s.vy * mult;
      s.twinkle += 0.05;
      if (s.y > ch) {
        s.y = -4;
        s.x = Math.random() * cw;
      }
    });
    nebulae.forEach(n => {
      if (!reducedMotion) {
        n.x += n.drift;
        if (n.x < -n.r) n.x = cw + n.r;
        if (n.x > cw + n.r) n.x = -n.r;
      }
    });

    // 鍵盤與選項鎖定平滑移動
    let moveDir = 0;
    if (keys["ArrowLeft"]) {
      player.targetX = null;
      player.x -= player.speed;
      moveDir = -1;
    } else if (keys["ArrowRight"]) {
      player.targetX = null;
      player.x += player.speed;
      moveDir = 1;
    } else if (player.targetX !== null) {
      const diff = player.targetX - player.x;
      if (Math.abs(diff) < 2) {
        player.x = player.targetX;
        player.targetX = null;
      } else {
        player.x += diff * 0.24;
        moveDir = Math.sign(diff);
      }
    }
    player.x = Math.max(player.w / 2, Math.min(cw - player.w / 2, player.x));
    player.tilt += (moveDir * 0.22 - player.tilt) * 0.16;
    player.recoil *= 0.72;
    muzzleFlash *= 0.7;
    screenShake *= 0.82;
    updateAimedLane();

    // 推進子彈（支援 Smart-Lock 追蹤）
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      if (b.targetLetter) {
        const target = enemies.find(e => e.letter === b.targetLetter);
        if (target) {
          b.vx = (target.x - b.x) * 0.22;
          b.x += b.vx;
        }
      }
      b.y += b.vy;

      let hit = false;
      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j];
        const hitRadius = 30 * (e.scale || 1);
        const matchOk = !b.targetLetter || b.targetLetter === e.letter;
        if (matchOk && Math.hypot(b.x - e.x, b.y - e.y) < hitRadius) {
          hit = true;
          hitTarget(e);
          break;
        }
      }
      if (hit) break;
      if (b.y < -12) bullets.splice(i, 1);
    }

    // 粒子 / 衝擊波 / 漂浮文字
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;
      if (p.alpha <= 0) particles.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.r += (sw.maxRadius - sw.r) * 0.18 + 1.2;
      sw.alpha -= 0.045;
      if (sw.alpha <= 0) shockwaves.splice(i, 1);
    }
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y += ft.vy;
      ft.life--;
      ft.alpha = Math.min(1, ft.life / 22);
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    // 敵人生物孢子反擊
    const nowTime = performance.now();
    if (!questionSettled && enemies.length > 0 && nowTime > nextSporeTime) {
      const shooter = enemies[Math.floor(Math.random() * enemies.length)];
      if (shooter) {
        enemyBullets.push({
          x: shooter.x,
          y: shooter.y + 18,
          vx: (Math.random() - 0.5) * 0.55,
          vy: isBossWave ? 2.6 : 2.1,
          r: 8,
          color: shooter.theme
        });
        soundSpore();
      }
      nextSporeTime = nowTime + (isBossWave ? 3600 : 4800) + Math.random() * 1800;
    }

    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const eb = enemyBullets[i];
      eb.x += eb.vx;
      eb.y += eb.vy;

      // 玩家雷射攔截孢子獎勵 +5 分
      let intercepted = false;
      for (let j = bullets.length - 1; j >= 0; j--) {
        const pb = bullets[j];
        if (Math.hypot(pb.x - eb.x, pb.y - eb.y) < eb.r + pb.r + 6) {
          createBurstParticles(eb.x, eb.y, eb.color, 14);
          addShockwave(eb.x, eb.y, "#38bdf8", 38);
          addFloatingText(eb.x, eb.y, "🛡️ +5", "#7dd3fc", 15);
          score += 5;
          sporesIntercepted++;
          soundIntercept();
          updateHUD();
          bullets.splice(j, 1);
          enemyBullets.splice(i, 1);
          intercepted = true;
          break;
        }
      }
      if (intercepted) continue;

      if (nowTime > playerInvulnerableUntil && Math.hypot(eb.x - player.x, eb.y - player.y) < 22) {
        createBurstParticles(player.x, player.y, "#f43f5e", 18);
        addShockwave(player.x, player.y, "#f43f5e", 46);
        enemyBullets.splice(i, 1);
        playerInvulnerableUntil = nowTime + 1400;
        soundPlayerHit();
        flashDamage();
        if (!reducedMotion) screenShake = 6;
        lives = Math.max(1, lives - 1);
        combo = Math.max(0, combo - 1);
        updateHUD();
        combatFeedback("⚡ 護盾受到孢子衝擊！啟動短暫防護罩！");
        continue;
      }

      if (eb.y > ch + 20) enemyBullets.splice(i, 1);
    }

    // 怪獸安全振幅巡航
    const span = cw / 4;
    const sway = Math.min(18, span * 0.12);
    enemies.forEach((e, idx) => {
      e.x = e.baseX + Math.sin(gameTick * 0.036 + idx * 0.9) * sway;
      e.y = e.baseY + Math.cos(gameTick * 0.055 + idx * 0.7) * 5;
      e.pulse *= 0.88;
    });
  }

  // 繪製場景（含微震動回饋）
  ctx.save();
  if (!reducedMotion && screenShake > 0.3) {
    ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
  }
  ctx.clearRect(-20, -20, cw + 40, ch + 40);
  drawArena();

  patrolFX.backdrop();
  // 繪製視差星群（FEVER 拉伸躍遷線）
  const isFever = combo >= 3;
  stars.forEach(s => {
    const twinkleAlpha = s.alpha * (0.75 + Math.sin(s.twinkle) * 0.25);
    ctx.fillStyle = s.tint;
    ctx.globalAlpha = twinkleAlpha;
    if (isFever && !reducedMotion) {
      ctx.fillRect(s.x - s.r * 0.5, s.y - s.vy * 4, s.r, s.vy * 6 + s.r);
    } else {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.globalAlpha = 1;

  // 瞄準雷射導引線
  if (isRunning && !questionSettled && !isPaused) {
    ctx.save();
    ctx.setLineDash([5, 7]);
    ctx.strokeStyle = isFever ? "rgba(251, 191, 36, 0.42)" : "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = isDragging ? 2 : 1.3;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - 24);
    ctx.lineTo(player.x, 42);
    ctx.stroke();
    ctx.restore();
  }

  // 生物孢子彈
  enemyBullets.forEach(eb => {
    ctx.save();
    ctx.shadowColor = eb.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = eb.color;
    ctx.beginPath();
    ctx.arc(eb.x, eb.y, eb.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.arc(eb.x - 2.2, eb.y - 2.2, eb.r * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  drawPlayer(player.x, player.y);
  enemies.forEach(e => { if (!patrolFX.hidden(e)) drawMonster(e); });
  patrolFX.sparks();

  // 玩家電漿彈
  bullets.forEach(b => {
    ctx.save();
    ctx.fillStyle = b.color;
    ctx.shadowColor = b.color;
    ctx.shadowBlur = 14;
    const length = combo >= 3 ? 64 : combo >= 2 ? 38 : 16;
    const tail = ctx.createLinearGradient(0,b.y,0,b.y+length);
    tail.addColorStop(0,combo>=3?"#ffcc42":b.color);
    tail.addColorStop(1,"transparent");
    ctx.fillStyle=tail;
    ctx.fillRect(b.x - 3,b.y,6,length);
    ctx.fillStyle="#fff";
    ctx.fillRect(b.x-1,b.y,2,length*.62);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 衝擊波環
  shockwaves.forEach(sw => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, sw.alpha);
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  // 爆炸粒子
  particles.forEach(p => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 漂浮得分文字
  floatingTexts.forEach(ft => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.alpha);
    ctx.font = `900 ${ft.size}px sans-serif`;
    ctx.textAlign = "center";
    ctx.strokeStyle = "rgba(15, 23, 42, 0.85)";
    ctx.lineWidth = 4;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  });

  ctx.restore();
  rafId = requestAnimationFrame(gameLoop);
}

/* ========================================================
   10. 結算、防偽戰報與 GAS 串接
   ======================================================== */
function endMission() {
  isRunning = false;
  isPaused = false;
  questionSettled = true;
  questionVersion++;
  hasFinishedAtLeastOneRound = true;
  clearRoundTimers();
  bullets = [];
  enemyBullets = [];
  sessionTotalScore += score;

  updateMissionUI();

  const correctCount = logs.filter(l => l.correct).length;
  const totalQ = gameQuestions.length || 1;
  const accuracyPct = Math.round((correctCount / totalQ) * 100);
  let rank = "🌱 微生物小實習生";
  let starsText = "⭐☆☆";
  if (accuracyPct >= 90 || (score >= 200 && correctCount >= 9)) {
    rank = "👑 傳奇達爾文星艦艦長";
    starsText = "⭐⭐⭐";
    soundVictory();
  } else if (accuracyPct >= 70 || score >= 140) {
    rank = "🧬 細胞防衛隊長";
    starsText = "⭐⭐☆";
    soundVictory();
  } else {
    soundGameOver();
  }

  const endModal = document.getElementById("end-modal");
  if (endModal) endModal.style.display = "flex";
  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  patrolFX.awards(starsText);
  setText("end-rank", `評級：${rank}`);
  setText("end-accuracy", `${accuracyPct}%`);
  setText("end-max-combo", `${maxCombo}`);
  setText("end-intercepts", `${sporesIntercepted}`);

  const now = new Date();
  const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ` +
    `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;

  const rawCode = `${playerProfile.seat}_${score}_${now.getSeconds()}`;
  let hash = 0;
  for (let i = 0; i < rawCode.length; i++) {
    hash = ((hash << 5) - hash) + rawCode.charCodeAt(i);
    hash |= 0;
  }
  const certHash = "DEFENDER-" + Math.abs(hash).toString(16).toUpperCase().padStart(6, "0");
  const userTag = `${playerProfile.cls} 班 ${playerProfile.seat} 號 ${playerProfile.name}`;

  setText("cert-user", userTag);
  setText("cert-watermark", userTag);
  setText("cert-score", score);
  setText("cert-stats", `${correctCount} / ${gameQuestions.length}`);
  setText("cert-time", timeStr);
  setText("cert-hash", certHash);

  const listEl = document.getElementById("review-list");
  if (listEl) {
    listEl.innerHTML = "";
    logs.forEach((l, idx) => {
      const div = document.createElement("div");
      div.className = `review-item ${l.correct ? "correct" : "wrong"}`;
      div.innerHTML = `<strong>第 ${idx + 1} 題：</strong>${escapeHtml(l.q)}<br>` +
        (l.correct
          ? `✅ <b>答對！</b>正解: [${escapeHtml(l.ans)}]`
          : `❌ <b>答錯！</b>你的選擇: [${escapeHtml(l.myAns || l.reason || "超時")}] ｜ <b>正確答案: [${escapeHtml(l.ans)}]</b><br><span style="color:#0369a1; font-size:12px; display:inline-block; margin-top:2px;">💡 <b>觀念解析：</b>${escapeHtml(l.hint || "請複習本單元重點觀念。")}</span>`);
      listEl.appendChild(div);
    });
  }

  triggerDefenderGasSubmit();
}

function copyCertText() {
  const get = id => document.getElementById(id)?.textContent || "";
  const wrongNotes = logs
    .filter(l => !l.correct)
    .map((l, i) => `${i + 1}. 題目：${l.q}\n   ❌ 選擇：[${l.myAns || l.reason || "超時"}] ｜ ✅ 正解：[${l.ans}]\n   💡 解析：${l.hint || "無"}`)
    .join("\n");

  const textToCopy = `【生物星際防衛隊 V7.0 課堂學習戰報】\n` +
    `👤 隊員身分：${get("cert-user")}\n` +
    `🎖️ 任務評級：${get("end-rank")}\n` +
    `🏆 最終戰分：${get("cert-score")} 分\n` +
    `🎯 答對題數：${get("cert-stats")} (${get("end-accuracy")})\n` +
    `🔥 最高連擊：${get("end-max-combo")} ｜ 🛡️ 攔截孢子：${get("end-intercepts")}\n` +
    `📅 完成時間：${get("cert-time")}\n` +
    `🔒 防偽序號：${get("cert-hash")}\n\n` +
    `📝【錯題觀念自我檢討】\n` +
    (wrongNotes || "🎉 本次挑戰全員全對，觀念精熟！");

  const statusEl = document.getElementById("copyStatus");
  const copyRes = document.getElementById("copyResult");
  if (copyRes) {
    copyRes.value = textToCopy;
    copyRes.style.display = "block";
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(textToCopy)
      .then(() => { if (statusEl) statusEl.textContent = "✅ 已成功複製學習戰報至剪貼簿！"; })
      .catch(() => fallbackCopy(textToCopy));
  } else {
    fallbackCopy(textToCopy);
  }
}
window.copyCertText = copyCertText;

function fallbackCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  const statusEl = document.getElementById("copyStatus");
  try {
    document.execCommand("copy");
    if (statusEl) statusEl.textContent = "✅ 已成功複製學習戰報至剪貼簿！";
  } catch (_) {
    if (statusEl) statusEl.textContent = "⚠️ 請手動複製下方文字框或截圖保存。";
  }
  document.body.removeChild(ta);
}

function triggerDefenderGasSubmit() {
  if (typeof showScoreSubmitModal !== "function") return;
  const student = (window.BioGameSuite && typeof window.BioGameSuite.getStudent === "function")
    ? window.BioGameSuite.getStudent()
    : {};
  const correctCount = logs.filter(l => l.correct).length;
  const errorCount = logs.length - correctCount;
  const totalQ = gameQuestions.length || 1;
  const accuracyPct = `${Math.round((correctCount / totalQ) * 100)}%`;
  const wrongKeywords = logs
    .filter(l => !l.correct)
    .slice(0, 4)
    .map(l => (l.q || "").slice(0, 14))
    .join(" / ");

  showScoreSubmitModal({
    gameTitle: GAME_TITLE,
    gameId: "defender",
    score,
    accuracy: accuracyPct,
    errorCount,
    keywords: wrongKeywords || "全對無錯題",
    scoreDisplay: `${score} 分 (第 ${sessionRounds} 輪 答對 ${correctCount}/${gameQuestions.length} · 最高連擊 ${maxCombo})`,
    duration: `課堂歷時 ${formatSessionTime(sessionElapsedSeconds)} (累計 ${sessionRounds} 輪)`,
    initialClass: student.class || playerProfile.cls || "701",
    initialSeat: student.seat || playerProfile.seat || "01",
    initialName: student.name || playerProfile.name || "防衛隊員",
    onBonusChallenge: () => startMission(10, true),
    onRetry: () => startMission(0, true)
  });
}
window.triggerDefenderGasSubmit = triggerDefenderGasSubmit;

async function initializeDefender() {
  resizeCanvas();
  initStars();
  try {
    await initManifestAndUnits();
    const errEl = document.getElementById("load-error");
    if (errEl) errEl.textContent = "";
    const retryEl = document.getElementById("load-retry");
    if (retryEl) retryEl.style.display = "none";

    // 若學生已完成身分驗證且帶著派卷參數，交由中介層處理；教師預覽模式下直接依 BioGameSuite 啟動
    const raw = sessionStorage.getItem("bgs_authed_student");
    let student = null;
    try { student = raw ? JSON.parse(raw) : null; } catch (_) {}
    if (student?.name && student.class && student.seat && dispatchedUnit && !isTeacherPreviewMode()) {
      for (const [id, value] of [["user-class", student.class], ["user-seat", student.seat], ["user-name", student.name]]) {
        const el = document.getElementById(id);
        if (el) el.value = value;
      }
      if (window.BioGameSuite) Object.assign(window.BioGameSuite.getStudent(), student);
      await startMission(0, false);
    }
  } catch (error) {
    showLoadError(error);
  }
}
window.initializeDefender = initializeDefender;

window.addEventListener("DOMContentLoaded", () => {
  initializeDefender();
  const wrap = document.getElementById("canvas-wrap");
  if (wrap && typeof ResizeObserver !== "undefined") {
    new ResizeObserver(resizeCanvas).observe(wrap);
  }
});

window.startGame = startMission;
window.startMission = startMission;

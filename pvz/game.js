
const introGuideModal = document.getElementById("introGuideModal");
const btnStartFirstQuiz = document.getElementById("btnStartFirstQuiz");
const btnEnterLawnDirect = document.getElementById("btnEnterLawnDirect");

function showIntroGuideModal() {
  if (introGuideModal) {
    openModal(introGuideModal);
  }
}


// 🥔 馬鈴薯穿防護衣升級邏輯
function upgradePotatoWithArmor(laneIdx, colIdx, plantObj) {
  const armorCost = 40;
  if (sunEnergy < armorCost) {
    showToast(`🛡️ 為馬鈴薯加裝【細胞膜高科技防護衣】需要 ${armorCost} 陽光，當前僅 ${sunEnergy} 陽光！請先答題賺陽光！`, "warning", 3000);
    highlightQuizButton();
    return;
  }

  const plantEl = document.getElementById(`plant-${laneIdx}-${colIdx}`);
  if (!plantEl) return;
  sunEnergy -= armorCost;
  updateUI();

  plantObj.hasArmor = true;
  plantObj.hp = 850; // 生命值暴增至 850
  plantObj.maxHp = 850;

  const slotEl = document.getElementById(`slot-${laneIdx}-${colIdx}`);

  if (plantEl) {
    plantEl.dataset.unit = "armor";
    plantEl.classList.add("plant-armored-pop");
    setTimeout(() => plantEl.classList.remove("plant-armored-pop"), 600);
  }

  playFanfare();
  showToast(`🛡️ 成功為第 ${laneIdx + 1} 排第 ${colIdx + 1} 格馬鈴薯穿上【合金防護衣】！生命值暴增至 850，能阻擋飛天怪！`, "success", 3000);
}


// 🍒 櫻桃果實爆彈：實體落地、膨脹倒數與 3x3 九宮格烈焰巨爆
function executeCherryBomb(laneIdx, colIdx) {
  const pData = PLANT_TYPES.cherry;
  if (sunEnergy < pData.cost) {
    showToast(`☀️ 陽光不足！櫻桃果實爆彈需要 ${pData.cost} 陽光，當前僅 ${sunEnergy} 陽光。請點擊「❓ 答題賺陽光」！`, "warning", 3000);
    highlightQuizButton();
    return;
  }

  const slotEl = document.getElementById(`slot-${laneIdx}-${colIdx}`);
  if (!slotEl) return;
  const round = roundId;
  const cherryEl = document.createElement("div");
  cherryEl.className = "plant-sprite cherry-countdown";
  cherryEl.dataset.unit = "cherry";
  slotEl.appendChild(cherryEl);
  sunEnergy -= pData.cost;
  updateUI();

  showToast("🍒 櫻桃果實引信已點燃！0.8 秒後大爆炸！", "warning", 1000);

  // 2. 引信倒數 0.8 秒後巨爆
  setTimeout(() => {
    if (round !== roundId || phase !== "playing") return;
    cherryEl.remove();
    playExplosionSound();

    // 觸發全螢幕微幅震動
    const container = document.getElementById("lawnContainer");
    if (container) {
      container.classList.add("screen-shake");
      setTimeout(() => container.classList.remove("screen-shake"), 500);
    }

    // 3. 範圍判定：目標列 ±1 列，且水平前後 1.8 格內的所有殭屍全部瞬殺！
    const colWidth = (lawnContainer?.getBoundingClientRect().width || 800) / 10;
    const centerPosX = (colIdx + 0.5) * colWidth;

    activeZombies.forEach((z) => {
      const isNeighborLane = Math.abs(z.lane - laneIdx) <= 1;
      const isNeighborCol = Math.abs(z.posX - centerPosX) <= colWidth * 1.8;
      if (isNeighborLane && isNeighborCol) {
        z.hp = 0;
        const zEl = document.getElementById(z.id);
        if (zEl) {
          forestImpact(z, true);
          zEl.classList.add("zombie-ash");
          setTimeout(() => zEl.remove(), 400);
        }
      }
    });
    activeZombies = activeZombies.filter(z => z.hp > 0);

    // 4. 生成 3x3 巨型火焰衝擊波 SVG 特效
    const blastEl = document.createElement("div");
    blastEl.className = "cherry-blast-wave";
    blastEl.innerHTML = "💥🔥 BOOM! 🔥💥";
    blastEl.style.left = `${colIdx * 10}%`;
    blastEl.style.top = `${laneIdx * 20}%`;
    lawnGrid.appendChild(blastEl);
    setTimeout(() => blastEl.remove(), 700);

    showToast("💥 櫻桃果實大爆炸！清空周圍 3x3 區域所有病原體！", "danger", 2000);
  }, 800);
}


// 專屬精美植物向量圖形庫 (豌豆、馬鈴薯、防護衣馬鈴薯、櫻桃果實)
const SVG_ASSETS = {
  pea: '<svg viewBox="0 0 100 100" width="100%" height="100%" style="display:block;"><ellipse cx="50" cy="88" rx="28" ry="8" fill="#15803d" opacity="0.4"/><path d="M46 55 Q42 75 48 88" stroke="#16a34a" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M44 76 Q30 70 24 78 Q36 84 46 80" fill="#22c55e"/><path d="M50 78 Q66 74 72 82 Q58 86 48 82" fill="#16a34a"/><path d="M35 40 Q20 32 16 42 Q25 48 36 46" fill="#22c55e"/><circle cx="48" cy="45" r="25" fill="#4ade80" stroke="#15803d" stroke-width="3"/><ellipse cx="72" cy="44" rx="16" ry="12" fill="#22c55e" stroke="#15803d" stroke-width="3"/><ellipse cx="75" cy="44" rx="9" ry="8" fill="#0f172a"/><circle cx="46" cy="36" r="6" fill="#ffffff"/><circle cx="48" cy="36" r="3.5" fill="#0f172a"/><circle cx="50" cy="34" r="1.5" fill="#ffffff"/><ellipse cx="38" cy="48" rx="5" ry="3" fill="#86efac" opacity="0.7"/></svg>',
  potato: '<svg viewBox="0 0 100 100" width="100%" height="100%" style="display:block;"><ellipse cx="50" cy="55" rx="36" ry="40" fill="#b45309" opacity="0.25"/><path d="M50 15 C75 15, 88 32, 88 58 C88 84, 72 94, 50 94 C28 94, 12 84, 12 58 C12 32, 25 15, 50 15 Z" fill="#d97706" stroke="#92400e" stroke-width="3.5"/><ellipse cx="32" cy="40" rx="3" ry="1.5" fill="#92400e" opacity="0.4"/><ellipse cx="68" cy="45" rx="4" ry="2" fill="#92400e" opacity="0.4"/><ellipse cx="40" cy="72" rx="3.5" ry="1.5" fill="#92400e" opacity="0.4"/><ellipse cx="62" cy="75" rx="3" ry="1.5" fill="#92400e" opacity="0.4"/><ellipse cx="38" cy="48" rx="8" ry="12" fill="#ffffff" stroke="#78350f" stroke-width="2"/><ellipse cx="62" cy="48" rx="8" ry="12" fill="#ffffff" stroke="#78350f" stroke-width="2"/><ellipse cx="41" cy="48" rx="4.5" ry="7" fill="#1e293b"/><ellipse cx="65" cy="48" rx="4.5" ry="7" fill="#1e293b"/><circle cx="43" cy="45" r="2" fill="#ffffff"/><circle cx="67" cy="45" r="2" fill="#ffffff"/><path d="M44 68 Q50 73 56 68" stroke="#78350f" stroke-width="2.5" stroke-linecap="round" fill="none"/><ellipse cx="28" cy="58" rx="4" ry="2" fill="#f87171" opacity="0.5"/><ellipse cx="72" cy="58" rx="4" ry="2" fill="#f87171" opacity="0.5"/></svg>',
  potatoArmor: '<svg viewBox="0 0 100 100" width="100%" height="100%" style="display:block;"><circle cx="50" cy="52" r="46" fill="rgba(56, 189, 248, 0.22)" stroke="#38bdf8" stroke-width="2.5" stroke-dasharray="6,4"/><path d="M50 15 C75 15, 88 32, 88 58 C88 84, 72 94, 50 94 C28 94, 12 84, 12 58 C12 32, 25 15, 50 15 Z" fill="#d97706" stroke="#92400e" stroke-width="3"/><ellipse cx="38" cy="45" rx="7" ry="10" fill="#ffffff"/><ellipse cx="62" cy="45" rx="7" ry="10" fill="#ffffff"/><ellipse cx="40" cy="45" rx="4" ry="6" fill="#0f172a"/><ellipse cx="64" cy="45" rx="4" ry="6" fill="#0f172a"/><circle cx="42" cy="43" r="1.8" fill="#ffffff"/><circle cx="66" cy="43" r="1.8" fill="#ffffff"/><path d="M22 28 Q50 6 78 28 Q50 20 22 28 Z" fill="#94a3b8" stroke="#0284c7" stroke-width="2.5"/><ellipse cx="50" cy="18" rx="6" ry="3" fill="#38bdf8"/><path d="M20 54 L32 86 L68 86 L80 54 Q50 62 20 54 Z" fill="#64748b" stroke="#38bdf8" stroke-width="3"/><circle cx="50" cy="72" r="7" fill="#0284c7" stroke="#38bdf8" stroke-width="2"/><circle cx="50" cy="72" r="4" fill="#38bdf8"/><text x="50" y="38" font-size="12" text-anchor="middle" fill="#38bdf8" font-weight="900">🛡️</text></svg>',
  cherry: '<svg viewBox="0 0 100 100" width="100%" height="100%" style="display:block;"><path d="M32 40 Q45 10 52 8 Q56 22 68 44" stroke="#15803d" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M50 8 Q65 4 72 12 Q58 18 50 8" fill="#22c55e" stroke="#15803d" stroke-width="1.5"/><circle cx="32" cy="58" r="22" fill="#dc2626" stroke="#991b1b" stroke-width="3"/><ellipse cx="26" cy="50" rx="6" ry="4" fill="#fca5a5" opacity="0.75"/><circle cx="28" cy="56" r="3.5" fill="#ffffff"/><circle cx="29" cy="56" r="2" fill="#000000"/><circle cx="38" cy="56" r="3.5" fill="#ffffff"/><circle cx="39" cy="56" r="2" fill="#000000"/><circle cx="68" cy="62" r="23" fill="#b91c1c" stroke="#7f1d1d" stroke-width="3"/><ellipse cx="62" cy="54" rx="7" ry="4.5" fill="#fca5a5" opacity="0.75"/><circle cx="63" cy="60" r="3.5" fill="#ffffff"/><circle cx="64" cy="60" r="2" fill="#000000"/><circle cx="73" cy="60" r="3.5" fill="#ffffff"/><circle cx="74" cy="60" r="2" fill="#000000"/></svg>'
};


function triggerBreachWarning(laneIdx) {
  const laneEl = document.getElementById("lane-" + laneIdx);
  if (laneEl) {
    laneEl.classList.add("lane-breach-flash");
    setTimeout(() => laneEl.classList.remove("lane-breach-flash"), 1200);
  }
}


// 浮動防擾通知系統 (取代原生 alert 視窗，提供絕佳遊戲與觸控體驗)
function showToast(message, type = "info", duration = 2500) {
  let toastContainer = document.getElementById("gameToastContainer");
  if (!toastContainer) {
    toastContainer = document.createElement("div");
    toastContainer.id = "gameToastContainer";
    toastContainer.className = "game-toast-container";
    document.body.appendChild(toastContainer);
  }

  const toast = document.createElement("div");
  toast.className = `game-toast toast-${type}`;
  toast.innerHTML = message;
  toastContainer.appendChild(toast);

  // 漸出並自動銷毀
  setTimeout(() => {
    toast.classList.add("toast-fade-out");
    setTimeout(() => toast.remove(), 400);
  }, duration);
}


function spawnZombie() {
  if (isTeacherFrozen) return;
  const containerRect = lawnContainer.getBoundingClientRect();
  const lane = Math.floor(Math.random() * 5);
  const zType = ZOMBIE_TYPES[Math.min(currentWave - 1 + (Math.random() < 0.35 ? 1 : 0), ZOMBIE_TYPES.length - 1)];

  const zId = `zombie-${Date.now()}-${Math.floor(Math.random()*1000)}`;
  const zEl = document.createElement("div");
  zEl.className = "zombie-sprite";
  zEl.id = zId;
  zEl.innerHTML = `
    <span class="forest-unit" data-unit="${["walker","virus","wing","boss"][ZOMBIE_TYPES.indexOf(zType)]}" role="img" aria-label="${zType.name}"></span>
    <div class="zombie-hp-bar"><div class="zombie-hp-fill" id="hp-${zId}" style="width:100%;"></div></div>
  `;
  const startX = (containerRect.width > 100) ? (containerRect.width - 50) : 600;
  zEl.style.left = `min(${startX}px, 100% - 65px)`;

  const laneEl = document.getElementById(`lane-${lane}`);
  if (laneEl) laneEl.appendChild(zEl);

  activeZombies.push({
    id: zId,
    name: zType.name,
    hp: zType.hp,
    maxHp: zType.hp,
    baseSpeed: zType.speed * 1.5,
    atk: zType.atk,
    isVaulting: zType.isVaulting,
    hasVaulted: false,
    lane,
    posX: startX
  });
}


function cleanUnitTitle(raw) {
  if (!raw) return '精選題庫';
  let str = decodeURIComponent(String(raw)).trim();
  str = str.replace(/[\(（]\s*派卷鎖定\s*[\)）]/g, '').trim();
  str = str.replace(/^課堂指定單元\s*[:：]?\s*/, '').trim();
  if (str.startsWith('(') && str.endsWith(')')) str = str.slice(1, -1).trim();
  if (str.startsWith('（') && str.endsWith('）')) str = str.slice(1, -1).trim();
  if (str.includes(' - ')) {
    const parts = str.split(' - ');
    str = parts[parts.length - 1].trim();
  }
  str = str.replace(/^.*[\\\/]/, '');
  str = str.replace(/\.json$/i, '').trim();
  str = str.replace(/^[\(（]/, '').replace(/[\)）]$/, '').trim();
  str = str.replace(/^(翰林版|康軒版|南一版|翰林|康軒|南一)[_\s-]*/i, '');
  str = str.replace(/^[a-zA-Z]+[0-9]*[_\s-]+/, '');
  return str || raw;
}

/**
 * 植物大戰殭屍：細胞防衛戰 (PVZ Cell Defense) - 遊戲引擎 V2.3 旗艦極致版
 * 1. 5 排草地戰場 (5 行 x 10 列)，縮窄植物間距、呈現精緻傳統 PVZ 戰場體驗。
 * 2. 豌豆射手火力與射速平衡：發射頻率調整為 ~1.25 秒/發 (傷害 20)，單一射手不再能秒殺殭屍！
 * 3. 飛天噬菌體殭屍 (🪰) 跳躍推進 2.2 個格子，直撲後排葵花與豌豆射手！
 * 4. 嚴格 4 重答錯鎖定與防套利機制：
 *    - isQuizAnsweredCorrectly 布林值狀態雙重驗證，未答對絕不發放陽光。
 *    - 答錯觸發「❓ 答題賺陽光」主按鈕 10 秒強烈冷卻懲罰 (⏳ 10s)，防止盲猜刷新題庫！
 *    - 答錯一字鎖死所有選項與答對按鈕，顯示 💡 觀念解析與第 1 排植物 3 秒萎蔫卡彈。
 * 5. 太陽花平衡化：答題成為最主要陽光來源 (+60 ☀️)，自然與葵花產幣適度平衡，防止無腦掛機通關。
 * 6. 🍒 櫻桃胞器爆彈 (100 ☀️)：一擊清空整條路線病原體！
 * 7. 反向陣列迴圈修正子彈軌跡，防止綠色子彈積累卡死。
 */

// 植物性狀與成本
const PLANT_TYPES = {
  pea: { id: "pea", name: "葉片豌豆射手 (營養器官)", icon: "🟢", cost: 50, maxHp: 120, atk: 22 },
  nut: { id: "nut", name: "馬鈴薯細胞壁 (塊莖器官)", icon: "🥔", cost: 50, maxHp: 380, atk: 0 },
  sun: { id: "sun", name: "向日葵 (生殖器官)", icon: "🌻", cost: 40, maxHp: 80, atk: 0 },
  cherry: { id: "cherry", name: "櫻桃果實爆彈 (生殖器官)", icon: "🍒", cost: 100, maxHp: 1, atk: 999 }
};

// 4 大殭屍波次資料 (包含飛天跳躍殭屍)
const ZOMBIE_TYPES = [
  { name: "病原體殭屍 🧟", avatar: "🧟", hp: 110, maxHp: 110, speed: 0.28, atk: 18, isVaulting: false },
  { name: "病毒路障殭屍 🧫", avatar: "🧫", hp: 200, maxHp: 200, speed: 0.22, atk: 28, isVaulting: false },
  { name: "飛天噬菌體殭屍 🪰", avatar: "🪰", hp: 150, maxHp: 150, speed: 0.36, atk: 22, isVaulting: true },
  { name: "巨型噬菌體魔王 🦠", avatar: "🦠", hp: 700, maxHp: 700, speed: 0.16, atk: 45, isVaulting: false }
];

// 遊戲全域狀態
let sunEnergy = 150;
let selectedPlantKey = "pea";
let waveTimerSeconds = 720;
let isFlashMode = false;
let currentWave = 1;
let totalWaves = 3;

// 答題防套利狀態驗證
let isQuizAnsweredCorrectly = false;
let isQuizCooldown = false;
let quizCooldownTimer = null;
let quizCooldownSecondsLeft = 0;

// 5 行 x 10 列戰場陣列
let lawnState = [
  [null, null, null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null, null, null]
];

let activeZombies = [];
let activeBullets = [];
let wiltedLanes = [false, false, false, false, false];

let gameMode = "group"; // "group" | "solo"
let currentTurnMember = 1;
let soundEnabled = true;
let isTeacherFrozen = false;
let isTextZoomed = false;
let isQuizOpen = false;

let gameLoopTimer = null;
let waveCountdownTimer = null;
let sunGenTimer = null;

let allManifestUnits = [];
let rawQuestionsByUnit = {};
let questionPoolByUnit = {};
let currentActiveQuestion = null;
let quizCountdownTimer = null;
let audioCtx = null;

// DOM 元素引用
const modeTag = document.getElementById("modeTag");
const sunDisplay = document.getElementById("sunDisplay");
const waveTimerText = document.getElementById("waveTimerText");
const waveText = document.getElementById("waveText");
const unitInfoText = document.getElementById("unitInfoText");
const selectUnit = document.getElementById("selectUnit");
const lawnGrid = document.getElementById("lawnGrid");
const lawnContainer = document.getElementById("lawnContainer");

const cardPea = document.getElementById("cardPea");
const cardNut = document.getElementById("cardNut");
const cardSun = document.getElementById("cardSun");
const cardCherry = document.getElementById("cardCherry");
const btnStartQuiz = document.getElementById("btnStartQuiz");

const btnZoomText = document.getElementById("btnZoomText");
const btnRules = document.getElementById("btnRules");
const btnFlashMode = document.getElementById("btnFlashMode");
const btnFreeze = document.getElementById("btnFreeze");
const btnSound = document.getElementById("btnSound");

// Modals
const quizModal = document.getElementById("quizModal");
const quizBox = document.getElementById("quizBox");
const quizUnitBadge = document.getElementById("quizUnitBadge");
const poolLeftBadge = document.getElementById("poolLeftBadge");
const quizTimerBanner = document.getElementById("quizTimerBanner");
const summonerBadge = document.getElementById("summonerBadge");
const quizStem = document.getElementById("quizStem");
const quizOptions = document.getElementById("quizOptions");
const quizExplanation = document.getElementById("quizExplanation");
const explanationText = document.getElementById("explanationText");
const btnConfirmQuiz = document.getElementById("btnConfirmQuiz");
const btnCloseWrong = document.getElementById("btnCloseWrong");

const victoryModal = document.getElementById("victoryModal");
const inputSeatNo = document.getElementById("inputSeatNo");
const inputStudentName = document.getElementById("inputStudentName");
const inputReflection = document.getElementById("inputReflection");
const certCodeValue = document.getElementById("certCodeValue");
const btnCopyCert = document.getElementById("btnCopyCert");
const btnRestartGame = document.getElementById("btnRestartGame");

const rulesModal = document.getElementById("rulesModal");
const btnCloseRules = document.getElementById("btnCloseRules");
const teacherFreezeModal = document.getElementById("teacherFreezeModal");
const btnUnfreeze = document.getElementById("btnUnfreeze");

let phase = "loading", prepSeconds = 0, prepTimer, roundId = 0;
const plantHint = document.getElementById("plantHint");
const prepLabel = document.getElementById("prepLabel");
const loading = document.getElementById("loadStatus");
const board = document.querySelector(".game-wrapper");

window.addEventListener("DOMContentLoaded", () => {
  initLawnGrid();
  initEventListeners();
  resetGameState();
  prepareBanks();
});

async function prepareBanks() {
  phase = "loading";
  btnEnterLawnDirect.disabled = btnStartFirstQuiz.disabled = true;
  loading.textContent = "正在讀取題庫清單…";
  try {
    await loadManifestAndUnits();
    loading.textContent = "準備完成 · 開始後有 15 秒可先種植物";
    btnStartFirstQuiz.disabled = false;
    readyRound();
  } catch (err) {
    console.warn(err);
    phase = "error";
    loading.textContent = "題庫載入失敗，請檢查網路後重試。";
    btnStartFirstQuiz.disabled = false;
    btnStartFirstQuiz.textContent = "重新載入題庫";
  }
}
function readyRound() {
  phase = "ready";
  updateUI();
  showIntroGuideModal();
  btnEnterLawnDirect.disabled = btnStartFirstQuiz.disabled = false;
  btnStartFirstQuiz.textContent = "開始保衛戰　→";
}
// Shared login may signal before the banks are ready. Only a player's choice starts time.
window.startGame = () => { if (phase === "ready") showIntroGuideModal(); };
window.addEventListener("biogame:start", window.startGame);
function beginRound(quiz) {
  if (phase === "error") return prepareBanks();
  if (phase !== "ready") return;
  closeModal(introGuideModal);
  board.inert = false;
  phase = "playing";
  startTimers();
  if (quiz) openQuizModal();
}

function initEventListeners() {

  btnStartFirstQuiz.addEventListener("click", () => beginRound(false));
  btnEnterLawnDirect.addEventListener("click", () => beginRound(true));
  selectUnit.addEventListener("change", updateUI);
  if (cardPea) cardPea.addEventListener("click", () => selectPlantType("pea"));
  if (cardNut) cardNut.addEventListener("click", () => selectPlantType("nut"));
  if (cardSun) cardSun.addEventListener("click", () => selectPlantType("sun"));
  if (cardCherry) cardCherry.addEventListener("click", () => selectPlantType("cherry"));
  document.addEventListener("click", unlockAudioContext, { once: true });
  document.addEventListener("touchstart", unlockAudioContext, { once: true });

  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" && !["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) {
      e.preventDefault();
      toggleTeacherFreeze();
    }
  });

  btnZoomText.addEventListener("click", () => {
    isTextZoomed = !isTextZoomed;
    btnZoomText.classList.toggle("active-zoom", isTextZoomed);
    btnZoomText.textContent = isTextZoomed ? "🔍 題目已放大" : "🔍 放大題目";
    quizBox.classList.toggle("zoomed-text", isTextZoomed);
  });

  btnRules.addEventListener("click", () => openModal(rulesModal));
  btnCloseRules.addEventListener("click", () => closeModal(rulesModal));
  btnFreeze.addEventListener("click", toggleTeacherFreeze);
  btnUnfreeze.addEventListener("click", toggleTeacherFreeze);
  btnSound.addEventListener("click", toggleSound);

  btnFlashMode.addEventListener("click", toggleFlashMode);
  btnStartQuiz.addEventListener("click", openQuizModal);

  // 答對確認按鈕：點擊關閉視窗返回草地種植
  btnConfirmQuiz.addEventListener("click", () => {
    if (isQuizAnsweredCorrectly) forestReward();
    closeModal(quizModal);
    isQuizOpen = false;
    updateUI();
  });

  // 答錯關卡
  btnCloseWrong.addEventListener("click", () => {
    clearInterval(quizCountdownTimer);
    closeModal(quizModal);
    isQuizOpen = false;
    isQuizAnsweredCorrectly = false;
    updateUI();
  });

  
  document.getElementById("btnSubmitScoreGas")?.addEventListener("click", () => {
    if (typeof showScoreSubmitModal === "function") {
      const student = (window.BioGameSuite && typeof window.BioGameSuite.getStudent === "function") 
        ? window.BioGameSuite.getStudent() 
        : { class: "701", seat: inputSeatNo?.value || "01", name: inputStudentName?.value || "召喚師" };
      const calculatedScore = sunEnergy + (currentWave * 100);
      showScoreSubmitModal({
        gameTitle: "植物大戰殭屍：生物防衛戰",
        gameId: "pvz",
        score: calculatedScore,
        scoreDisplay: `${calculatedScore} 分 (波次：第 ${currentWave} 波 · 剩餘陽光：${sunEnergy})`,
        duration: "生存守護",
        initialClass: student.class || "701",
        initialSeat: student.seat || "01",
        initialName: student.name || "植物召喚師"
      });
    }
  });
  btnCopyCert.addEventListener("click", copyCertificationData);
  btnRestartGame.addEventListener("click", () => {
    closeModal(victoryModal);
    resetGameState();
    readyRound();
  });

  [inputSeatNo, inputStudentName].forEach(el => el.addEventListener("input", updateCertCode));
}

// 音效系統 (Web Audio 8-bit Synth)
function unlockAudioContext() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
}

function playTone(freq, type, duration, delay = 0, vol = 0.1) {
  if (!soundEnabled || isTeacherFrozen) return;
  unlockAudioContext();
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime + delay);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(audioCtx.currentTime + delay);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + delay + duration);
    osc.stop(audioCtx.currentTime + delay + duration);
  } catch (e) {}
}

function playPeaPop() { playTone(600, "sine", 0.06); playTone(800, "sine", 0.08, 0.03); }
function playSunSound() { playTone(987, "sine", 0.1, 0, 0.12); playTone(1318, "sine", 0.2, 0.08, 0.12); }
function playZombieHit() { playTone(160, "square", 0.1, 0, 0.15); }
function playExplosionSound() { playTone(100, "sawtooth", 0.3, 0, 0.25); playTone(50, "square", 0.4, 0.1, 0.3); }
function playFanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => playTone(f, "square", 0.12, i * 0.1, 0.15)); }

function toggleSound() {
  soundEnabled = !soundEnabled;
  btnSound.textContent = soundEnabled ? "🔊" : "🔇";
}

function toggleFlashMode() {
  isFlashMode = !isFlashMode;
  waveTimerSeconds = isFlashMode ? 300 : 720;
  btnFlashMode.textContent = isFlashMode ? "⚡ 12分鐘完整" : "⚡ 5分鐘快閃";
  updateUI();
}

// 載入題庫
async function fetchBankJSON(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(url, {signal:controller.signal});
    if (!response.ok) throw Error(response.status);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}
async function loadManifestAndUnits() {
    allManifestUnits = (await fetchBankJSON("../questions/manifest.json")).units || [];
    selectUnit.disabled = false;
    selectUnit.innerHTML = "";
    const allOpt = document.createElement("option");
    allOpt.value = "ALL";
    allOpt.textContent = "📚 全單元綜合大亂鬥 (1~10單元混合)";
    selectUnit.appendChild(allOpt);

    allManifestUnits.forEach((u) => {
      const opt = document.createElement("option");
      opt.value = u.file;
      opt.textContent = u.title;
      selectUnit.appendChild(opt);
    });

    const urlParams = new URLSearchParams(window.location.search);
    const unitParam = urlParams.get("unit") || urlParams.get("file");

    if (unitParam) {
      const decoded = decodeURIComponent(unitParam).trim();
      const match = allManifestUnits.find(u => u.file === decoded || u.id === decoded);
      if (match) {
        selectUnit.value = match.file;
      } else {
        const customOpt = document.createElement("option");
        customOpt.value = decoded;
        customOpt.textContent = (typeof cleanUnitTitle === "function" ? cleanUnitTitle(decoded) : decoded);
        selectUnit.appendChild(customOpt);
        selectUnit.value = decoded;
      }
      // 課堂派卷鎖定：禁止學生擅自切換題庫單元
      selectUnit.disabled = true;
      selectUnit.title = "🎯 教師派卷鎖定，無法變更單元";
    }
    // Only fetch the assigned unit when locked. Keep mixed draws over the full bank.
    const files = selectUnit.disabled ? [selectUnit.value] : allManifestUnits.map(u => u.file);
    let next = 0, done = 0;
    const failed = [];
    async function worker() {
      while (next < files.length) {
        const file = files[next++];
        if (!rawQuestionsByUnit[file]?.length) {
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              const path = file.endsWith(".json") ? file : file + ".json";
              const list = (await fetchBankJSON("../questions/"+path)).questions;
              if (!Array.isArray(list) || !list.length) throw Error("empty");
              rawQuestionsByUnit[file] = list;
              break;
            } catch (err) { if (attempt) failed.push(file); }
          }
        }
        loading.textContent = `題庫準備中　${++done} / ${files.length}`;
      }
    }
    await Promise.all(Array.from({length:Math.min(10, files.length)},worker));
    if (!files.length || failed.length) throw Error("Unavailable: "+failed.join(", "));
}

function getNextQuestionFromPool(unitFile) {
  if (unitFile === "ALL") {
    let combined = [];
    Object.values(rawQuestionsByUnit).forEach(list => combined.push(...list));
    if (combined.length === 0) combined = getFallbackQuestions();
    if (!questionPoolByUnit["ALL"] || questionPoolByUnit["ALL"].length === 0) {
      questionPoolByUnit["ALL"] = shuffleArray([...combined]);
    }
    return questionPoolByUnit["ALL"].pop();
  }

  if (!questionPoolByUnit[unitFile] || questionPoolByUnit[unitFile].length === 0) {
    const rawList = rawQuestionsByUnit[unitFile] || getFallbackQuestions();
    questionPoolByUnit[unitFile] = shuffleArray([...rawList]);
  }
  return questionPoolByUnit[unitFile].pop();
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getFallbackQuestions() {
  return [
    { id: 1, question: "下列何者為植物細胞行光合作用產生養分的主要胞器？", options: ["粒線體", "葉綠體", "液胞", "核糖體"], answer: 1, explanation: "葉綠體內含葉綠素，能吸收光能進行光合作用製造葡萄糖。" },
    { id: 2, question: "植物細胞具有而動物細胞通常缺乏的硬質結構為何？", options: ["細胞膜", "細胞核", "細胞壁", "細胞質"], answer: 2, explanation: "細胞壁主要成分為纖維素，能維持植物細胞形狀並提供保護。" }
  ];
}

// 初始化 5 排 x 10 列密集草地戰場 (支援平板與滑鼠點擊任意空格精準種植)
function initLawnGrid() {
  lawnGrid.innerHTML = "";
  for (let r = 0; r < 5; r++) {
    const laneEl = document.createElement("div");
    laneEl.className = "lawn-lane";
    laneEl.dataset.row = String(r+1);
    const key = document.getElementById("btnDeployLane"+r);
    for (const e of ["pointerenter","focus","pointerdown"]) key.addEventListener(e,()=>laneEl.classList.add("aim"));
    for (const e of ["pointerleave","blur","pointercancel","pointerup"]) key.addEventListener(e,()=>laneEl.classList.remove("aim"));
    laneEl.id = `lane-${r}`;

    for (let c = 0; c < 10; c++) {
      const slotEl = document.createElement("div");
      slotEl.className = "cell-slot";
      slotEl.id = `slot-${r}-${c}`;
      slotEl.title = `第 ${r + 1} 排第 ${c + 1} 格 (點擊直接種植)`;
      
      // 支援觸控平板與點選直接種植
      slotEl.addEventListener("click", () => {
        deployPlantToCell(r, c);
      });

      laneEl.appendChild(slotEl);
    }
    lawnGrid.appendChild(laneEl);
  }
}

// 精準點擊草地格子種植函式 (平板/電腦兩用)
window.deployPlantToCell = deployPlantToCell;
function deployPlantToCell(laneIdx, colIdx) {
  if (phase !== "playing" || isTeacherFrozen || isQuizOpen) return;

  if (wiltedLanes[laneIdx]) {
    showToast(`⚠️ 第 ${laneIdx + 1} 排植物正在萎蔫卡彈中，請稍候種植！`, "warning");
    return;
  }

  const slotEl = document.getElementById(`slot-${laneIdx}-${colIdx}`);
  if (!slotEl) return showToast("草地尚未準備好，請稍後再試。","warning");
  const pData = PLANT_TYPES[selectedPlantKey];
  if (slotEl.querySelector(".cherry-countdown")) return showToast("櫻桃即將引爆，請稍候。","warning");
  if (selectedPlantKey !== "cherry" && lawnState[laneIdx][colIdx]?.key === "nut" && !lawnState[laneIdx][colIdx].hasArmor)
    return upgradePotatoWithArmor(laneIdx, colIdx, lawnState[laneIdx][colIdx]);
  if (sunEnergy < pData.cost) return needSun(pData.cost);
  // 限制每排只能種植 1 棵葵花
  if (selectedPlantKey === "sun") {
    const hasSunInLane = lawnState[laneIdx].some(p => p && p.key === "sun");
    if (hasSunInLane) {
      showToast(`🌻 第 ${laneIdx + 1} 排已有向日葵！每排限 1 棵葵花，請選擇其他排或種植射手！`, "warning");
      return;
    }
  }

  // 🍒 櫻桃果實爆彈大招 (精準 3x3 延遲膨脹轟炸)
  if (selectedPlantKey === "cherry") {
    executeCherryBomb(laneIdx, colIdx);
    return;
  }

  if (lawnState[laneIdx][colIdx]) return showToast("這格已有植物，請選空格。","warning");
  const pEl = document.createElement("div");
  pEl.className = "plant-sprite";
  pEl.id = `plant-${laneIdx}-${colIdx}`;
  pEl.dataset.unit = pData.id;
  slotEl.appendChild(pEl);
  sunEnergy -= pData.cost;
  updateUI();
  const plantObj = {
    key: selectedPlantKey,
    hp: pData.maxHp,
    maxHp: pData.maxHp,
    lane: laneIdx,
    col: colIdx,
    lastActionTime: Date.now()
  };

  lawnState[laneIdx][colIdx] = plantObj;
  slotEl.closest(".lawn-lane").classList.remove("aim");
  playSunSound();
  showToast(`✅ 成功在第 ${laneIdx + 1} 排第 ${colIdx + 1} 格種植 ${pData.name}！`, "success", 1500);
}

function highlightQuizButton() {
  if (!btnStartQuiz) return;
  btnStartQuiz.classList.add("pulse-guide");
  setTimeout(() => btnStartQuiz.classList.remove("pulse-guide"), 2000);
}


// 重置遊戲狀態
function resetGameState() {
  roundId++;
  board.inert = true;
  clearInterval(prepTimer);
  clearInterval(gameLoopTimer);
  clearInterval(waveCountdownTimer);
  clearInterval(sunGenTimer);
  clearInterval(quizCountdownTimer);
  isQuizOpen = false;
  currentTurnMember = 1;
  closeModal(quizModal);
  document.querySelectorAll(".threat,.aim").forEach(el => el.classList.remove("threat","aim"));
  document.querySelectorAll(".game-toast,.forest-reward").forEach(el => el.remove());
  sunEnergy = 150;
  selectPlantType("pea");
  waveTimerSeconds = isFlashMode ? 300 : 720;
  currentWave = 1;
  activeZombies = [];
  activeBullets = [];
  wiltedLanes = [false, false, false, false, false];
  isQuizAnsweredCorrectly = false;
  isQuizCooldown = false;
  clearInterval(quizCooldownTimer);

  btnStartQuiz.disabled = false;
  btnStartQuiz.style.opacity = "1.0";
  btnStartQuiz.style.cursor = "pointer";
  btnStartQuiz.textContent = "答題賺陽光 +60";

  lawnState = [
    [null, null, null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null, null, null]
  ];

  document.querySelectorAll(".zombie-sprite, .pea-bullet, .plant-sprite").forEach(el => el.remove());

  updateUI();
}

function updateUI() {
  sunDisplay.textContent = sunEnergy;
  const m = Math.floor(waveTimerSeconds / 60).toString().padStart(2, "0");
  const s = (waveTimerSeconds % 60).toString().padStart(2, "0");
  waveTimerText.textContent = `${m}:${s}`;
  waveText.textContent = `第 ${currentWave} / ${totalWaves} 波`;

  modeTag.textContent = gameMode === "group" ? `👥 小組競賽 (第 ${currentTurnMember} 棒植物召喚師)` : `👤 個人單機模式`;
  summonerBadge.textContent = gameMode === "group" ? `🎯 本回合植物召喚師：第 ${currentTurnMember} 棒組員` : `🎯 植物召喚師：自主`;

  const selUnit = selectUnit.value || "ALL";
  const selectedText = (selectUnit.options && selectUnit.selectedIndex >= 0 && selectUnit.options[selectUnit.selectedIndex]) 
    ? selectUnit.options[selectUnit.selectedIndex].text 
    : "生物單元";
  unitInfoText.textContent = selUnit === "ALL" ? "🌱 關卡：全單元綜合大亂鬥 (1~10單元混合)" : `🌱 關卡：${selectedText}`;
}

function selectPlantType(key) {
  selectedPlantKey = key;
  const name = {pea:"豌豆射手",sun:"向日葵",nut:"馬鈴薯",cherry:"櫻桃爆彈"}[key];
  plantHint.textContent = `已選：${name} · ${PLANT_TYPES[key].cost} 陽光　${key==="cherry"?"點格炸 3×3，按排鍵炸整排":"點空格，或按下方排鍵種在第一個空位"}`;
  document.querySelectorAll(".btn-giant-lane").forEach((btn,i)=>{
    btn.innerHTML = `<span aria-hidden="true" class="forest-unit" data-unit="${key}"></span>${key==="cherry"?"引爆":"種在"}第 ${i+1} 排`;
    btn.setAttribute("aria-label", name+"，"+btn.textContent);
  });
  if (cardPea) cardPea.classList.toggle("active", key === "pea");
  if (cardNut) cardNut.classList.toggle("active", key === "nut");
  if (cardSun) cardSun.classList.toggle("active", key === "sun");
  if (cardCherry) cardCherry.classList.toggle("active", key === "cherry");
}
window.selectPlantType = selectPlantType;

// 巨型觸控按鈕：一鍵種植植物至指定路 (10列密集草地)
window.deploySelectedPlantToLane = deploySelectedPlantToLane;
function deploySelectedPlantToLane(laneIdx) {
  if (phase !== "playing" || isTeacherFrozen || isQuizOpen) return;
  if (selectedPlantKey !== "cherry") {
    const col = lawnState[laneIdx].findIndex(p => !p);
    if (col < 0) return showToast("這一排已種滿，請選其他排。","warning");
    return deployPlantToCell(laneIdx, col);
  }
  if (wiltedLanes[laneIdx]) return showToast("這排正在恢復，請稍候。","warning");
  if (!document.getElementById("lane-"+laneIdx)) return;
  const pData = PLANT_TYPES.cherry;
  if (sunEnergy < pData.cost) return needSun(pData.cost);
  // 🍒 櫻桃爆彈清空整排
  if (selectedPlantKey === "cherry") {
    sunEnergy -= pData.cost;
    updateUI();
    playExplosionSound();

    activeZombies.forEach((z) => {
      if (z.lane === laneIdx) {
        forestImpact(z, true);
        const zEl = document.getElementById(z.id);
        if (zEl) zEl.remove();
      }
    });
    activeZombies = activeZombies.filter(z => z.lane !== laneIdx);

    const laneEl = document.getElementById(`lane-${laneIdx}`);
    if (laneEl) {
      const boomEl = document.createElement("div");
      boomEl.style.cssText = "position:absolute;left:50%;top:20%;font-size:3.5rem;z-index:30;animation:enemyHit 0.6s ease;";
      boomEl.textContent = "💥 櫻桃大爆炸！";
      laneEl.appendChild(boomEl);
      setTimeout(() => boomEl.remove(), 600);
    }
    return;
  }

}

function needSun(cost) {
  const gap = cost - sunEnergy;
  showToast(`還差 ${gap} 陽光，答對 ${Math.ceil(gap/60)} 題即可補足！`, "warning", 2200);
  highlightQuizButton();
}

function startTimers() {
  prepSeconds = 15;
  prepLabel.textContent = "安全準備 15 秒";
  prepTimer = setInterval(() => {
    if (isTeacherFrozen || isQuizOpen) return;
    if (--prepSeconds > 0) {
      prepLabel.textContent = `安全準備 ${prepSeconds} 秒`;
      return;
    }
    clearInterval(prepTimer);
    prepLabel.textContent = "防守中";
    spawnZombie();
    startCombat();
  }, 1000);
}
function startCombat() {
  gameLoopTimer = setInterval(gameLoop, 100);
  waveCountdownTimer = setInterval(() => {
    if (isTeacherFrozen) return;
    if (waveTimerSeconds > 0) {
      waveTimerSeconds--;
      if (waveTimerSeconds === 480) triggerNextWave(2);
      if (waveTimerSeconds === 240) triggerNextWave(3);
      updateUI();
    } else {
      openVictoryModal();
    }
  }, 1000);

  sunGenTimer = setInterval(() => {
    if (isTeacherFrozen) return;
    sunEnergy += 5;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 10; c++) {
        if (lawnState[r][c] && lawnState[r][c].key === "sun") {
          sunEnergy += 8;
        }
      }
    }
    updateUI();
  }, 8000);
}

function triggerNextWave(waveNum) {
  currentWave = waveNum;
  playFanfare();
  showToast(`🚨 大波病原體即將到來！當前第 ${currentWave} 波！`, "danger", 3500);
  updateUI();
}

// 遊戲主迴圈 (10列精準碰撞、1.25秒/發射速降頻與飛天跳躍)
function gameLoop() {
  if (isTeacherFrozen) return;

  const containerRect = lawnContainer.getBoundingClientRect();
  const speedFactor = isQuizOpen ? 0.1 : 1.0;
  const colWidth = containerRect.width / 10; // 10 列精準寬度

  // 1. 動態升級波次隨機生成殭屍
  const spawnRate = isQuizOpen ? 0.01 : (0.05 + currentWave * 0.035);
  if (Math.random() < spawnRate) {
    spawnZombie();
  }

  // 2. 移動殭屍與啃食 / 飛天跳躍越過堅果
  for (let zIdx = activeZombies.length - 1; zIdx >= 0; zIdx--) {
    const z = activeZombies[zIdx];
    let isEating = false;

    // 精準計算 10 列當前格子
    const targetCol = Math.floor(z.posX / colWidth);
    if (targetCol >= 0 && targetCol < 10 && lawnState[z.lane][targetCol]) {
      const plant = lawnState[z.lane][targetCol];

      // 飛天噬菌體殭屍 (🪰) 嘗試飛越，若遇到【防護衣馬鈴薯】則會被防護罩震落攔截！
      if (z.isVaulting && !z.hasVaulted) {
        if (plant.hasArmor) {
          z.hasVaulted = true; // 被防護衣阻擋，落地啃咬
          showToast("🛡️ 合金防護罩成功攔截飛天噬菌體！", "info", 1500);
          isEating = true;
        } else {
          z.hasVaulted = true;
          z.posX -= colWidth * 2.2; // 飛越一般堅果直撲後排
        }
      } else {
        isEating = true;
        plant.hp -= z.atk * 0.1;
        // 防護衣破損降級特效
        if (plant.hasArmor && plant.hp <= 380) {
          plant.hasArmor = false;
          const pEl = document.getElementById(`plant-${z.lane}-${targetCol}`);
          if (pEl) {
            pEl.dataset.unit = "nut";
            showToast("⚠️ 第 " + (z.lane + 1) + " 排馬鈴薯防護衣已碎裂！請適時加固！", "warning", 1500);
          }
        }
        if (plant.hp <= 0) {
          lawnState[z.lane][targetCol] = null;
          const pEl = document.getElementById(`plant-${z.lane}-${targetCol}`);
          if (pEl) pEl.remove();
        }
      }
    }

    if (!isEating) {
      const currentSpeed = (z.baseSpeed || z.speed || 0.3) * speedFactor;
      z.posX -= currentSpeed * 10;
    }

    const zEl = document.getElementById(z.id);
    if (zEl) zEl.style.left = `min(${z.posX}px, 100% - 65px)`;

    if (z.posX <= 10) {
      if (zEl) zEl.remove();
      activeZombies.splice(zIdx, 1);
      showToast(`🚨 病原體攻破第 ${z.lane + 1} 排細胞防線！`, "danger", 2000);
      triggerBreachWarning(z.lane);
    }
  }

  // 3. 10列 豌豆射手發射子彈 (射速下調為 0.08 ≈ 1.25秒/發，傷害 20)
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 10; c++) {
      const p = lawnState[r][c];
      if (p && p.key === "pea" && !wiltedLanes[r]) {
        const hasZombieInLane = activeZombies.some(z => z.lane === r && z.posX > (c * colWidth));
        if (hasZombieInLane && Math.random() < 0.08) { // 機率下調為 0.08
          firePeaBullet(r, c, colWidth);
        }
      }
    }
  }

  const threats = new Set(activeZombies.filter(z => z.posX < colWidth * 2).map(z => z.lane));
  for (let i=0; i<5; i++) {
    document.getElementById("lane-"+i)?.classList.toggle("threat", threats.has(i));
    document.getElementById("btnDeployLane"+i)?.classList.toggle("threat", threats.has(i));
  }

  // 4. 反向陣列迴圈修正子彈軌跡與碰撞
  for (let bIdx = activeBullets.length - 1; bIdx >= 0; bIdx--) {
    const b = activeBullets[bIdx];
    b.posX += 18;

    const bEl = document.getElementById(b.id);
    if (bEl) bEl.style.left = `${b.posX}px`;

    let hit = false;
    for (let zIdx = activeZombies.length - 1; zIdx >= 0; zIdx--) {
      const z = activeZombies[zIdx];
      if (z.lane === b.lane && Math.abs(z.posX - b.posX) < 35) {
        z.hp -= 20;
        forestImpact(z, z.hp <= 0); // 傷害調整為 20
        playZombieHit();
        hit = true;

        const zHpFill = document.getElementById(`hp-${z.id}`);
        if (zHpFill) zHpFill.style.width = `${Math.max(0, (z.hp / z.maxHp) * 100)}%`;

        if (z.hp <= 0) {
          const zEl = document.getElementById(z.id);
          if (zEl) zEl.remove();
          activeZombies.splice(zIdx, 1);
        }
        break;
      }
    }

    if (hit || b.posX > containerRect.width - 20) {
      if (bEl) bEl.remove();
      activeBullets.splice(bIdx, 1);
    }
  }
}

function firePeaBullet(lane, col, colWidth) {
  const bId = `bullet-${Date.now()}-${Math.floor(Math.random()*1000)}`;
  const bEl = document.createElement("div");
  bEl.className = "pea-bullet";
  bEl.id = bId;
  bEl.setAttribute("aria-hidden","true");
  bEl.style.left = `${col * colWidth + 20}px`;

  const laneEl = document.getElementById(`lane-${lane}`);
  if (laneEl) {
    laneEl.appendChild(bEl);
    activeBullets.push({ id: bId, lane, posX: col * colWidth + 20 });
    playPeaPop();
  }
}

// 題目彈窗開啟 (含答題冷卻判斷與狀態重置)
function openQuizModal() {
  if (phase !== "playing" || isQuizOpen || isTeacherFrozen) return;
  if (isQuizCooldown) {
    showToast(`⏳ 答錯冷卻中！請稍候 ${quizCooldownSecondsLeft} 秒再點答題！`, "warning");
    return;
  }

  isQuizAnsweredCorrectly = false;
  isQuizOpen = true;

  const unitFile = selectUnit.value || "ALL";
  quizUnitBadge.textContent = unitFile === "ALL" ? "全單元綜合大亂鬥" : "生物單元複習";

  currentActiveQuestion = getNextQuestionFromPool(unitFile);
  const pool = questionPoolByUnit[unitFile] || [];
  poolLeftBadge.textContent = `題庫佇列剩餘: ${pool.length} 題`;

  quizStem.textContent = currentActiveQuestion.question;
  quizOptions.innerHTML = "";
  quizExplanation.classList.add("hidden");
  btnConfirmQuiz.classList.add("hidden");
  btnCloseWrong.classList.add("hidden");

  currentActiveQuestion.options.forEach((optText, idx) => {
    const btn = document.createElement("button");
    btn.className = "btn-option";
    btn.disabled = false;
    btn.innerHTML = `<b>${String.fromCharCode(65 + idx)}.</b> ${optText}`;
    btn.addEventListener("click", () => handleQuizSelect(idx, btn));
    quizOptions.appendChild(btn);
  });

  quizBox.classList.toggle("zoomed-text", isTextZoomed);
  startQuizCountdownTimer();
  openModal(quizModal);
}

function startQuizCountdownTimer() {
  let timeLeft = 30;
  quizTimerBanner.style.setProperty("--remaining", (timeLeft/30*100)+"%");
    quizTimerBanner.classList.toggle("urgent", timeLeft <= 5);
    quizTimerBanner.textContent = `剩餘 ${timeLeft} 秒　·　敵人已減速`;
  clearInterval(quizCountdownTimer);

  quizCountdownTimer = setInterval(() => {
    if (isTeacherFrozen) return;
    timeLeft--;
    quizTimerBanner.style.setProperty("--remaining", (timeLeft/30*100)+"%");
    quizTimerBanner.classList.toggle("urgent", timeLeft <= 5);
    quizTimerBanner.textContent = `剩餘 ${timeLeft} 秒　·　敵人已減速`;
    if (timeLeft <= 0) {
      clearInterval(quizCountdownTimer);
      quizTimerBanner.textContent = "🚨 時間到！超過 30 秒自動判定答錯並發動冷卻懲罰！";
      handleQuizSelect(-1, null);
    }
  }, 1000);
}

// 答題點選與嚴格答錯 10 秒冷卻懲罰
function handleQuizSelect(selectedIndex, btnEl) {
  clearInterval(quizCountdownTimer);

  const allOptBtns = quizOptions.querySelectorAll(".btn-option");
  allOptBtns.forEach(b => {
    b.disabled = true;
    b.onclick = null;
    b.style.pointerEvents = "none";
    b.style.cursor = "default";
    b.style.opacity = "0.7";
  });

  const isCorrect = (selectedIndex === currentActiveQuestion.answer);
  isQuizAnsweredCorrectly = isCorrect;

  if (isCorrect) {
    if (btnEl) {
      btnEl.classList.add("correct");
      btnEl.style.opacity = "1.0";
    }
    playFanfare();
    // ✅ 答對當下立即發放 +60 陽光並更新 UI 與音效，消除二次點擊攔截
    sunEnergy += 60;
    playSunSound();
    updateUI();
    explanationText.innerHTML = `<b>✅ 答對了！已獲得 +60 ☀️ 陽光能量！</b><br><br>💡 生物觀念解析：${currentActiveQuestion.explanation || "恭喜答對！"}`;
    quizExplanation.classList.remove("hidden");
    requestAnimationFrame(() => quizExplanation.scrollIntoView({block:"nearest"}));
    btnConfirmQuiz.classList.remove("hidden");
    btnCloseWrong.classList.add("hidden");

  } else {
    if (btnEl) {
      btnEl.classList.add("incorrect");
      btnEl.style.opacity = "1.0";
    }
    playZombieHit();

    const correctBtn = allOptBtns[currentActiveQuestion.answer];
    if (correctBtn) {
      correctBtn.classList.add("correct");
    }

    explanationText.innerHTML = `<b style="color:#dc2626;">❌ 答錯囉！無獲得陽光，且觸發 10 秒答題冷卻懲罰與第 1 排植物 3 秒萎蔫！</b><br><br>💡 正確觀念解析：${currentActiveQuestion.explanation || "請仔細查看觀念筆記！"}`;
    quizExplanation.classList.remove("hidden");
    requestAnimationFrame(() => quizExplanation.scrollIntoView({block:"nearest"}));
    btnConfirmQuiz.classList.add("hidden");
    btnCloseWrong.classList.remove("hidden");

    wiltedLanes[0] = true;
    const round = roundId;
    setTimeout(() => { if (round === roundId) wiltedLanes[0] = false; }, 3000);

    startQuizCooldownPenalty(10);
  }

  if (gameMode === "group") {
    currentTurnMember = (currentTurnMember % 4) + 1;
    updateUI();
  }
}

function startQuizCooldownPenalty(seconds = 10) {
  isQuizCooldown = true;
  quizCooldownSecondsLeft = seconds;
  btnStartQuiz.disabled = true;
  btnStartQuiz.style.opacity = "0.6";
  btnStartQuiz.style.cursor = "not-allowed";
  btnStartQuiz.textContent = `⏳ 答錯冷卻中 (${quizCooldownSecondsLeft}s)`;

  clearInterval(quizCooldownTimer);
  quizCooldownTimer = setInterval(() => {
    quizCooldownSecondsLeft--;
    if (quizCooldownSecondsLeft > 0) {
      btnStartQuiz.textContent = `⏳ 答錯冷卻中 (${quizCooldownSecondsLeft}s)`;
    } else {
      clearInterval(quizCooldownTimer);
      isQuizCooldown = false;
      btnStartQuiz.disabled = false;
      btnStartQuiz.style.opacity = "1.0";
      btnStartQuiz.style.cursor = "pointer";
      btnStartQuiz.textContent = "答題賺陽光 +60";
    }
  }, 1000);
}

function openVictoryModal() {
  phase = "finished";
  closeModal(quizModal);
  board.inert = true;
  // 終局完全凍結：停止戰鬥主迴圈、波次計時與陽光生成
  clearInterval(gameLoopTimer);
  clearInterval(waveCountdownTimer);
  clearInterval(sunGenTimer);
  clearInterval(quizCountdownTimer);

  updateCertCode();
  openModal(victoryModal);
}

function updateCertCode() {
  const seat = inputSeatNo.value.trim() || "05";
  const name = inputStudentName.value.trim() || "召喚師同學";
  const str = `${seat}-${name}-${sunEnergy}-${currentWave}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = (hash << 5) - hash + str.charCodeAt(i);
  const code = Math.abs(hash).toString(16).toUpperCase().padStart(4, "0");
  certCodeValue.textContent = `PVZ-${code}-${seat}`;
}

function copyCertificationData() {
  const text = `【植物大戰殭屍：細胞防衛戰 - 課堂通關證書】\n` +
    `👤 學生/小組：${inputSeatNo.value} ${inputStudentName.value}\n` +
    `☀️ 剩餘陽光能量：${sunEnergy}\n` +
    `🌊 擊退殭屍波次：${currentWave} / ${totalWaves}\n` +
    `📝 課堂心得：${inputReflection.value}\n` +
    `🌱 防偽認證碼：${certCodeValue.textContent}`;

  navigator.clipboard.writeText(text).then(() => {
    alert("✅ 防偽認證證書與心得文字已成功複製！可直接上傳繳交至 Google Classroom！");
  }).catch(() => {
    alert("複製失敗，請手動複製以下內容：\n\n" + text);
  });
}

function toggleTeacherFreeze() {
  if (phase !== "playing") return;
  isTeacherFrozen = !isTeacherFrozen;
  if (isTeacherFrozen) openModal(teacherFreezeModal);
  else closeModal(teacherFreezeModal);
}

function openModal(el) { el.classList.remove("hidden"); }
function closeModal(el) { el.classList.add("hidden"); }
if (new URLSearchParams(location.search).get("preview")==="teacher") document.querySelector(".game-wrapper").classList.add("ranger-preview");

// Presentation only. Use the existing hit, defeat and confirmation events.
function forestImpact(enemy, defeated) {
  const host = document.getElementById("lane-" + enemy.lane);
  if (!host || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const burst = document.createElement("i");
  burst.className = defeated ? "forest-burst finish" : "forest-burst";
  burst.style.left = (enemy.posX + 16) + "px";
  host.appendChild(burst);
  setTimeout(() => burst.remove(), 490);
}
function forestReward() {
  const target = document.getElementById("sunDisplay");
  if (!target || !target.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const from = btnConfirmQuiz.getBoundingClientRect(), to = target.getBoundingClientRect();
  const x = from.left + from.width/2, y = from.top + from.height/2;
  const dx = to.left + to.width/2 - x, dy = to.top + to.height/2 - y;
  const orb = document.createElement("div");
  orb.className = "forest-reward";
  orb.textContent = "+60";
  orb.setAttribute("aria-hidden","true");
  orb.style.left = x + "px";
  orb.style.top = y + "px";
  document.body.appendChild(orb);
  orb.animate([
    {transform:"scale(.6)"},
    {transform:"translate(0,-40px) scale(1.1)",offset:.25},
    {transform:`translate(${dx*.55+52}px,${dy*.68}px)`,offset:.72},
    {transform:`translate(${dx}px,${dy}px) scale(.3)`}
  ],{duration:850,easing:"ease-in",fill:"forwards"});
  target.animate([{color:"#fff",textShadow:"0 0 15px gold"},{color:"#ffdd69"}],{duration:500,delay:820});
  setTimeout(()=>orb.remove(),860);
}


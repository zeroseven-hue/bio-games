/**
 * 動物方城市生物大富翁 (Zootopia Bio-Monopoly) — Eco-City V5.0
 * 單一純淨核心引擎：
 * 1. 按需載入單一單元題庫（含 10s AbortController 逾時與併發請求去重快取）
 * 2. 與 score-submit-modal.js 外殼生命週期解耦（教師預覽零污染、登入前凍結、結算自動暫停）
 * 3. 全主題內建彈窗（零原生 alert / confirm），消除所有卡片與回合死鎖漏洞
 * 4. 5 大自然生態區棋盤、同格棋子智慧排位、領地高對比白字徽章
 */

function cleanUnitTitle(raw) {
  if (!raw) return "精選題庫";
  let str = decodeURIComponent(String(raw)).trim();
  str = str.replace(/[\(（]\s*派卷鎖定\s*[\)）]/g, "").trim();
  str = str.replace(/^課堂指定單元\s*[:：]?\s*/, "").trim();
  if (str.startsWith("(") && str.endsWith(")")) str = str.slice(1, -1).trim();
  if (str.startsWith("（") && str.endsWith("）")) str = str.slice(1, -1).trim();
  if (str.includes(" - ")) {
    const parts = str.split(" - ");
    str = parts[parts.length - 1].trim();
  }
  str = str.replace(/^.*[\\\/]/, "");
  str = str.replace(/\.json$/i, "").trim();
  str = str.replace(/^[\(（]/, "").replace(/[\)）]$/, "").trim();
  str = str.replace(/^(翰林版|康軒版|南一版|翰林|康軒|南一)[_\s-]*/i, "");
  str = str.replace(/^[a-zA-Z]+[0-9]*[_\s-]+/, "");
  return str || raw;
}

const DEFAULT_FAST_UNIT_FILE = "翰林版/快問快答/bio01_7上_一段50題快問快答(第1~2章).json";
const SNAPSHOT_KEY = "monopoly_snapshot_v3.9";
const BOARD_SIZE = 32; // 10x8 棋盤外圍共 32 格 (四角為 0, 9, 16, 25)
const CORNER_START = 0;
const CORNER_CHANCE = 16;
const CORNER_DESTINY = [9, 25];
const BUILD_COST = 100;
const TAKEOVER_COST = 150;
const WRONG_PENALTY = 10;

// 8 大 Zootopia 競賽隊伍
const ALL_TEAMS = [
  { id: 0, name: "茱蒂兔兔隊", icon: "🐰", color: "#0284c7" },
  { id: 1, name: "尼克狐狸隊", icon: "🦊", color: "#ea580c" },
  { id: 2, name: "快快樹懶隊", icon: "🦥", color: "#b58405" },
  { id: 3, name: "蠻牛局長隊", icon: "🦬", color: "#16a34a" },
  { id: 4, name: "獅丁市長隊", icon: "🦁", color: "#dc2626" },
  { id: 5, name: "洪金豹警官隊", icon: "🐆", color: "#c26d04" },
  { id: 6, name: "狼群警衛隊", icon: "🐺", color: "#475569" },
  { id: 7, name: "羊駝探險隊", icon: "🦙", color: "#7e22ce" }
];

// 5 大自然生態區樣式輪替（與 Eco-City 視覺一致）
const BIOME_STYLES = [
  { cls: "biome-forest",  icon: "🌿", label: "森林區" },
  { cls: "biome-wetland", icon: "💧", label: "濕地區" },
  { cls: "biome-meadow",  icon: "🌱", label: "草澤區" },
  { cls: "biome-savanna", icon: "☀️", label: "莽原區" },
  { cls: "biome-alpine",  icon: "🌳", label: "林地保護" }
];

// 18 張閃亮機會卡
const CHANCE_CARDS = [
  "✨ 【有利突變】個體基因優化！獲得 +20 金幣與【免費開工證】乙張！",
  "🤝 【互利共生】與其他隊伍共同繁榮，雙方各得 +20 金幣！",
  "⚡ 【酵素催化】光合作用加速！獲得【免答開工證】下次空地免費直接蓋房！",
  "🏃 【天擇優勢】高度適應環境，向前飛躍 3 格！",
  "🛡️ 【群體防禦】獲得【生物免疫護盾】一次，抵擋下次命運處罰！",
  "☀️ 【光合作用】吸收太陽能精華，全隊積分 +20 金幣！",
  "⚖️ 【生態平衡】受大自然守護，從第一名隊伍吸取 30 金幣生態基金！",
  "🧬 【基因重組】獲得 +20 金幣與自由切換題庫單元的權利！（派卷鎖定時改贈 +30 金幣）",
  "🌳 【物種繁衍】領地生態大擴張，全隊積分 +15 金幣！",
  "🔋 【細胞分裂】獲得【雙倍得分卡】一張，下次答對獎金翻倍為 +100 金幣！",
  "🕊️ 【生態系穩定】獲得大自然賜福，+15 金幣並額外擲骰一次！",
  "🏞️ 【保護區設立】成立國家自然保護區，獲得 +20 金幣與【免費開工證】乙張！",
  "🔬 【高倍顯微鏡】視野超清晰！下題自動獲得【50/50 救生圈】劃掉兩個干擾選項！",
  "🦔 【擬態偽裝】獲得【擬態偽裝】一次！免疫敵隊下一次強行佔領貴隊領地！",
  "🐝 【蜜蜂授粉】跨隊互助授粉！全班所有隊伍一同普發 +10 金幣生態紅利！",
  "🦎 【斷尾求生】獲得【生物免疫護盾】一次並補充 +15 金幣！",
  "🌱 【種子萌發】春天降臨生命力旺盛，全隊金幣 +25 金幣！",
  "🦖 【化石重現】古生物大復活！獲得遠古生物賜福，金幣 +30 金幣！"
];

// 18 張驚奇命運卡
const DESTINY_CARDS = [
  "❄️ 【極端氣候】遭遇突發暴風雪侵襲，全隊暫停一輪！",
  "🐚 【外來種入侵】遭遇福壽螺入侵，領地維護費扣除 10 金幣！",
  "🌵 【氣候乾旱】水源短缺！請全隊向全班大聲朗讀課本重點段落！",
  "🗣️ 【天擇考驗】限制下一題答題手只能用三個字以內回答！",
  "🪓 【棲地破壞】過度砍伐林地，全隊退後 2 格！",
  "🌧️ 【酸雨打擊】植被受損，支付 10 金幣植被修復費！",
  "🌡️ 【溫室效應】全球暖化加速，請全隊補充一項減碳方法再出發！",
  "🌊 【優養化打擊】池塘水質缺氧，扣除 15 金幣水質淨化費！",
  "🧬 【基因突變考驗】由敵隊挑選下一題的答題組員！",
  "🦠 【病原體蔓延】全隊進入防護隔離狀態，暫停一輪！",
  "🐺 【生態失衡】狼群遷徙，全隊與最後一名隊伍互換位置！",
  "🗑️ 【廢棄物污染】遭遇微塑膠污染，請全隊大聲喊出生物保護宣言！",
  "🦟 【病媒蚊叮咬】遭遇登革熱病媒蚊叮咬，體力下降退後 1 格！",
  "🌫️ 【顯微鏡光圈失靈】光線太暗對焦失誤！全隊答題手深呼吸 5 秒再看題！",
  "🦅 【天敵突襲】猛禽俯衝捕食！全隊起立擺出【老鷹展翅】動作才能繼續！",
  "🍂 【落葉分解】生態循環加速！支付 10 金幣當作大地堆肥維護費！",
  "🥀 【酵素失活】環境溫度過高！本隊下次答錯扣分加倍（-20 金幣）！",
  "🪸 【珊瑚白化】海水升溫危機！請全隊說出一項節能減碳的日常具體作法！"
];

// 10 項總站課堂互動任務
const NOVELTY_TASKS = [
  "👏 與隔壁隊伍擊掌齊喊：我們是生物大富翁霸主！",
  "💨 做一次光合作用深深吸氣與吐氣動作！",
  "🔬 用肢體動作模仿顯微鏡觀察細胞的樣子！",
  "🗣️ 全隊齊聲念出：自然科學是世界第一有趣！",
  "🦖 擺出霸王龍咆哮的姿勢給老師與全班看！",
  "🫡 向老師敬禮並說出今天學到的一個生物名詞！",
  "🤝 與隊友擊掌三次並喊：合作無間，必拿第一！",
  "🌿 表演植物向光性彎曲的肢體動作！",
  "❤️ 全隊做一次心臟幫浦血液循環的手勢！",
  "🏆 大聲說出：我們隊伍今天一定能獲得最高分！"
];

// 20 項生態建築推薦名稱
const RECOMMEND_BUILDINGS = [
  "🚓 動物城警局總部", "🌳 雨林巨木樹屋", "❄️ 冰川鎮雪景別墅", "🌵 撒哈拉度假村",
  "🏰 薩瓦納中心城堡", "⚡ 葉綠體綠能發電廠", "🧪 酵素發酵工坊", "🔬 微鏡光學觀測站",
  "🏞️ 生態金字塔高樓", "🌊 深海生物觀測站", "🧬 基因重組研究中心", "🌿 苔蘚保濕生態園",
  "🦅 猛禽飛行觀察塔", "🐝 蜜蜂授粉花園", "🪸 珊瑚礁保育基地", "🌲 森林炭吸存林場",
  "🐊 沼澤濕地保護區", "🏔️ 高山凍原實驗室", "🌱 地底根系觀測站", "⚡ 胞器能量發電廠"
];

const HIGHLIGHT_KEYWORDS = ["不屬於", "錯誤的是", "錯誤", "缺乏", "最小", "最大", "不包含", "最不可能", "無法"];

// 網址與外殼模式判斷
const urlParams = new URLSearchParams(window.location.search);
const hasDispatchUnit = !!(urlParams.get("unit") || urlParams.get("file"));
let isTeacherPreview = urlParams.get("preview") === "teacher" && urlParams.get("student") !== "1";
let isUnitDispatchLocked = !isTeacherPreview && hasDispatchUnit;
let isShellReady = isTeacherPreview;

// 全域遊戲狀態
let gameMode = "group"; // "group" | "solo"
let activeTeamCount = 4;
let teams = [];
let currentTurnIndex = 0;
let isDrawing = false;
let soundEnabled = true;
let timerEnabled = true;
let isTeacherFrozen = false;
let isTextZoomed = false;

let allManifestUnits = [];
let rawQuestionsByUnit = {};
const pendingUnitLoads = new Map();
let isUnitLoading = false;
let isManifestLoading = false;
let questionPoolByUnit = {};
let currentActiveQuestion = null;
let currentPendingBuildCellId = null;
let usedBuildingNames = new Set();
let gameHistory = [];
let countdownTimer = null;
let cellCoordinates = [];
let audioCtx = null;

let cellOwners = {};
let isTakeoverMode = false;
let isFreeBuildTurn = false;
let isNoBuildMoveTurn = false;
let isCurrentQuizAnsweredCorrectly = false;
let grantExtraTurn = false;
let highlightUnitAfterChance = false;
let studentRoster = [];
let pendingDialogResolver = null;
let snapshotCheckedAfterStart = false;

// DOM 引用
const board = document.getElementById("board");
const turnIndicator = document.getElementById("turnIndicator");
const currentTurnIcon = document.getElementById("currentTurnIcon");
const currentTurnName = document.getElementById("currentTurnName");
const unitSelectorBar = document.getElementById("unitSelectorBar");
const selectUnit = document.getElementById("selectUnit");
const teamScoreBar = document.getElementById("teamScoreBar");
const btnRollDice = document.getElementById("btnRollDice");
const btnQuickRoll = document.getElementById("btnQuickRoll");
const btnShuffle = document.getElementById("btnShuffle");
const diceResultBanner = document.getElementById("diceResultBanner");

const btnZoomText = document.getElementById("btnZoomText");
const btnRules = document.getElementById("btnRules");
const btnFreeze = document.getElementById("btnFreeze");
const btnSound = document.getElementById("btnSound");
const btnTimer = document.getElementById("btnTimer");
const btnHistory = document.getElementById("btnHistory");
const btnSubmitScore = document.getElementById("btnSubmitScore");
const btnSubmitFromHistory = document.getElementById("btnSubmitFromHistory");
const btnSettings = document.getElementById("btnSettings");

// Modals
const rulesModal = document.getElementById("rulesModal");
const btnCloseRules = document.getElementById("btnCloseRules");

const quizModal = document.getElementById("quizModal");
const quizBox = document.getElementById("quizBox");
const quizUnitBadge = document.getElementById("quizUnitBadge");
const poolLeftBadge = document.getElementById("poolLeftBadge");
const btnQuizZoom = document.getElementById("btnQuizZoom");
const quizTimerBanner = document.getElementById("quizTimerBanner");
const quizStem = document.getElementById("quizStem");
const quizOptions = document.getElementById("quizOptions");
const quizExplanation = document.getElementById("quizExplanation");
const explanationText = document.getElementById("explanationText");
const btnConfirmAnswer = document.getElementById("btnConfirmAnswer");
const btnCloseWrong = document.getElementById("btnCloseWrong");

const chanceModal = document.getElementById("chanceModal");
const chanceDesc = document.getElementById("chanceDesc");
const btnCloseChance = document.getElementById("btnCloseChance");

const destinyModal = document.getElementById("destinyModal");
const destinyDesc = document.getElementById("destinyDesc");
const btnCloseDestiny = document.getElementById("btnCloseDestiny");

const noveltyModal = document.getElementById("noveltyModal");
const noveltyTask = document.getElementById("noveltyTask");
const btnCloseNovelty = document.getElementById("btnCloseNovelty");

const buildModal = document.getElementById("buildModal");
const buildTeamIcon = document.getElementById("buildTeamIcon");
const buildModalTitle = document.getElementById("buildModalTitle");
const buildModalSubtitle = document.getElementById("buildModalSubtitle");
const recommendBuildList = document.getElementById("recommendBuildList");
const inputBuildName = document.getElementById("inputBuildName");
const buildErrorMsg = document.getElementById("buildErrorMsg");
const btnConfirmBuild = document.getElementById("btnConfirmBuild");
const btnCancelBuild = document.getElementById("btnCancelBuild");

const settingsModal = document.getElementById("settingsModal");
const selectGameMode = document.getElementById("selectGameMode");
const selectTeamCount = document.getElementById("selectTeamCount");
const fileInput = document.getElementById("fileInput");
const settingsErrorMsg = document.getElementById("settingsErrorMsg");
const inputStudents = document.getElementById("inputStudents");
const btnCloseSettings = document.getElementById("btnCloseSettings");
const btnSaveSettings = document.getElementById("btnSaveSettings");

const historyModal = document.getElementById("historyModal");
const historyTable = document.getElementById("historyTable");
const historyNoticeMsg = document.getElementById("historyNoticeMsg");
const btnExportCSV = document.getElementById("btnExportCSV");
const btnCloseHistory = document.getElementById("btnCloseHistory");

const teacherFreezeModal = document.getElementById("teacherFreezeModal");
const btnUnfreeze = document.getElementById("btnUnfreeze");
const snapshotModal = document.getElementById("snapshotModal");
const btnRestoreSnapshot = document.getElementById("btnRestoreSnapshot");
const btnDiscardSnapshot = document.getElementById("btnDiscardSnapshot");

const dialogModal = document.getElementById("dialogModal");
const dialogIcon = document.getElementById("dialogIcon");
const dialogTitle = document.getElementById("dialogTitle");
const dialogDesc = document.getElementById("dialogDesc");
const btnDialogCancel = document.getElementById("btnDialogCancel");
const btnDialogConfirm = document.getElementById("btnDialogConfirm");

// 供 score-submit-modal.js 登入完成後呼叫
window.startGame = async function () {
  isShellReady = true;
  if (typeof window.BioGameSuite?.isTeacherPreview === "function") {
    isTeacherPreview = window.BioGameSuite.isTeacherPreview();
    isUnitDispatchLocked = !isTeacherPreview && hasDispatchUnit;
  }
  const student = window.BioGameSuite?.getStudent?.();
  if (student?.unit && student.unit !== "FAST_DEFAULT") {
    applySelectUnitValue(student.unit);
  }
  if (isUnitDispatchLocked) {
    selectUnit.disabled = true;
  }
  await prepareSelectedUnit();
  setTimeout(updateCoordinates, 80);
  if (!isTeacherPreview && !snapshotCheckedAfterStart) {
    snapshotCheckedAfterStart = true;
    checkSnapshotOnLoad();
  }
};

// 頁面初始化
window.addEventListener("DOMContentLoaded", async () => {
  if (typeof window.BioGameSuite?.isTeacherPreview === "function") {
    isTeacherPreview = window.BioGameSuite.isTeacherPreview();
    isUnitDispatchLocked = !isTeacherPreview && hasDispatchUnit;
    if (isTeacherPreview) isShellReady = true;
  }

  initEventListeners();

  const isAdmin = urlParams.get("admin") === "1" || urlParams.get("teacher") === "1";
  if (isAdmin) {
    document.querySelectorAll(".teacher-only").forEach(el => el.classList.remove("hidden"));
  }

  initTeamsAndBoard();
  await loadManifestAndUnits();

  // 教師預覽模式不彈出學生快照；學生模式需等待 window.startGame() 完成登入後才檢查
  if (isTeacherPreview) {
    setTimeout(updateCoordinates, 120);
  }
});

// Eco-City 主題通用通知 / 確認彈窗（取代原生 alert / confirm）
function openThemeDialog({ icon = "🌿", title = "系統提示", message = "", confirmText = "確定", cancelText = "", showCancel = false }) {
  return new Promise((resolve) => {
    // 若前一個 dialog 尚未關閉，先安全結束
    if (pendingDialogResolver) {
      pendingDialogResolver(false);
      pendingDialogResolver = null;
    }
    dialogIcon.textContent = icon;
    dialogTitle.textContent = title;
    dialogDesc.textContent = message;
    btnDialogConfirm.textContent = confirmText;
    if (showCancel) {
      btnDialogCancel.textContent = cancelText || "取消";
      btnDialogCancel.classList.remove("hidden");
    } else {
      btnDialogCancel.classList.add("hidden");
    }
    pendingDialogResolver = resolve;
    openModal(dialogModal);
  });
}

function showGameNotice(message, title = "生態城通知", icon = "🌿", confirmText = "知道了") {
  return openThemeDialog({ icon, title, message, confirmText, showCancel: false });
}

function showGameConfirm(message, title = "請確認行動", icon = "⚔️", confirmText = "確定", cancelText = "取消") {
  return openThemeDialog({ icon, title, message, confirmText, cancelText, showCancel: true });
}

function closeThemeDialog(result) {
  closeModal(dialogModal);
  if (pendingDialogResolver) {
    const r = pendingDialogResolver;
    pendingDialogResolver = null;
    r(result);
  }
}

function closeAllGameModals() {
  [
    rulesModal, quizModal, chanceModal, destinyModal, noveltyModal,
    buildModal, settingsModal, historyModal, teacherFreezeModal, snapshotModal
  ].forEach(m => { if (m) closeModal(m); });
  closeThemeDialog(false);
}

// 1. 初始化事件監聽
function initEventListeners() {
  document.addEventListener("click", unlockAudioContext, { once: true });
  document.addEventListener("touchstart", unlockAudioContext, { once: true });

  window.addEventListener("keydown", (e) => {
    if (!isShellReady) return;
    if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA") return;
    if (e.key === "t" || e.key === "T") {
      document.querySelectorAll(".teacher-only").forEach(el => el.classList.toggle("hidden"));
    } else if (e.code === "Space") {
      e.preventDefault();
      toggleTeacherFreeze();
    }
  });

  window.addEventListener("resize", () => {
    setTimeout(updateCoordinates, 150);
  });

  btnRollDice.addEventListener("click", () => startDraw(false));
  btnQuickRoll.addEventListener("click", () => startDraw(true));
  btnShuffle.addEventListener("click", shuffleTeams);
  selectUnit.addEventListener("change", () => {
    unitSelectorBar?.classList.remove("unit-highlight");
    prepareSelectedUnit();
  });

  const toggleTextZoom = () => {
    isTextZoomed = !isTextZoomed;
    btnZoomText.classList.toggle("active-zoom", isTextZoomed);
    btnZoomText.textContent = isTextZoomed ? "🔍 題目已放大" : "🔍 放大題目";
    if (btnQuizZoom) {
      btnQuizZoom.classList.toggle("active-zoom", isTextZoomed);
      btnQuizZoom.textContent = isTextZoomed ? "🔍 已放大" : "🔍 放大";
    }
    quizBox.classList.toggle("zoomed-text", isTextZoomed);
  };
  btnZoomText.addEventListener("click", toggleTextZoom);
  btnQuizZoom?.addEventListener("click", toggleTextZoom);

  btnRules.addEventListener("click", () => openModal(rulesModal));
  btnCloseRules.addEventListener("click", () => closeModal(rulesModal));

  btnFreeze.addEventListener("click", toggleTeacherFreeze);
  btnUnfreeze.addEventListener("click", toggleTeacherFreeze);

  btnSound.addEventListener("click", toggleSound);
  btnTimer.addEventListener("click", toggleTimer);
  if (btnHistory) btnHistory.addEventListener("click", openHistory);
  if (btnSubmitScore) btnSubmitScore.addEventListener("click", triggerMonopolyScoreSubmit);
  if (btnSubmitFromHistory) btnSubmitFromHistory.addEventListener("click", triggerMonopolyScoreSubmit);
  if (btnSettings) btnSettings.addEventListener("click", openSettings);

  btnCloseSettings.addEventListener("click", () => closeModal(settingsModal));
  btnSaveSettings.addEventListener("click", saveSettings);
  fileInput.addEventListener("change", handleFileUpload);

  btnDialogConfirm.addEventListener("click", () => closeThemeDialog(true));
  btnDialogCancel.addEventListener("click", () => closeThemeDialog(false));

  btnCloseChance.addEventListener("click", () => {
    closeModal(chanceModal);
    const txt = chanceDesc.textContent || "";
    const curTeam = teams[currentTurnIndex];
    if (txt.includes("向前飛躍 3 格")) {
      startJumping(3, true, true);
    } else if (grantExtraTurn) {
      grantExtraTurn = false;
      isDrawing = false;
      setControlButtonsDisabled(false);
      syncUnitSelectDisabled();
      if (curTeam) {
        diceResultBanner.textContent = `🕊️ 大自然賜福！【${curTeam.name}】獲得額外擲骰一次，請再擲骰前進！`;
        addHistoryLog(curTeam.name, "🕊️ 觸發額外擲骰一次！");
      }
      renderScoreBar();
      saveSnapshot();
    } else {
      if (highlightUnitAfterChance) {
        highlightUnitAfterChance = false;
        if (!isUnitDispatchLocked && unitSelectorBar) {
          unitSelectorBar.classList.remove("unit-highlight");
          void unitSelectorBar.offsetWidth;
          unitSelectorBar.classList.add("unit-highlight");
          diceResultBanner.textContent = "🧬 基因重組生效！老師／隊伍可在上方下拉選單切換下一題單元！";
        }
      }
      endTurn();
    }
  });

  btnCloseDestiny.addEventListener("click", () => {
    closeModal(destinyModal);
    const txt = destinyDesc.textContent || "";
    if (txt.includes("退後 2 格")) {
      startBackwardJumping(2, true);
    } else if (txt.includes("退後 1 格")) {
      startBackwardJumping(1, true);
    } else {
      endTurn();
    }
  });

  btnCloseNovelty.addEventListener("click", () => {
    closeModal(noveltyModal);
    const curTeam = teams[currentTurnIndex];
    if (curTeam) {
      curTeam.score += 30;
      playWinSound();
      addHistoryLog(curTeam.name, "💡 完成 Zootopia 總站互動任務，獲得 +30 金幣活力獎！");
      diceResultBanner.textContent = `💡 【${curTeam.name}】完成總站互動任務，獲得 +30 金幣！`;
      renderScoreBar();
    }
    endTurn();
  });

  btnConfirmAnswer.addEventListener("click", async () => {
    if (!isCurrentQuizAnsweredCorrectly) {
      await showGameNotice("作答未完成或答錯題目，嚴格禁止建立或強佔領地！", "無法建立領地", "⚠️");
      return;
    }
    closeModal(quizModal);
    const curTeam = teams[currentTurnIndex];
    const requiredCost = isTakeoverMode ? TAKEOVER_COST : BUILD_COST;

    if (curTeam.score < requiredCost) {
      addHistoryLog(curTeam.name, `💰 答對獲得獎金，因金幣不足 ${requiredCost} 放棄建立領地。`);
      diceResultBanner.textContent = `💰 【${curTeam.name}】金幣不足 ${requiredCost}，保留答對獎金並結束本輪。`;
      endTurn();
      return;
    }

    if (isTakeoverMode) {
      executeTakeoverOptionA();
    } else {
      isFreeBuildTurn = false;
      openBuildModal();
    }
  });

  btnCloseWrong.addEventListener("click", () => {
    closeModal(quizModal);
    endTurn();
  });

  if (btnCancelBuild) {
    btnCancelBuild.addEventListener("click", () => {
      closeModal(buildModal);
      const curTeam = teams[currentTurnIndex];
      const msg = isFreeBuildTurn
        ? "放棄本次免費開工機會。"
        : "保留答對資金，暫不建立領地。";
      if (curTeam) addHistoryLog(curTeam.name, `🏠 ${msg}`);
      isFreeBuildTurn = false;
      endTurn();
    });
  }

  btnConfirmBuild.addEventListener("click", confirmBuildHouse);
  inputBuildName.addEventListener("input", () => buildErrorMsg?.classList.add("hidden"));

  btnCloseHistory.addEventListener("click", () => closeModal(historyModal));
  btnExportCSV.addEventListener("click", exportHistoryCSV);

  btnRestoreSnapshot.addEventListener("click", restoreSnapshot);
  btnDiscardSnapshot.addEventListener("click", () => {
    closeModal(snapshotModal);
    if (!isTeacherPreview) {
      localStorage.removeItem(SNAPSHOT_KEY);
    }
  });
}

// 2. 音效系統 (Web Audio Synth)
function unlockAudioContext() {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  } catch (e) {}
}

function playTone(freq, type, duration, delay = 0, vol = 0.09) {
  if (!soundEnabled || isTeacherFrozen) return;
  unlockAudioContext();
  if (!audioCtx) return;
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

function playTickSound() { playTone(620, "sine", 0.07, 0, 0.09); }
function playWinSound() { [440, 554, 659, 880].forEach((f, i) => playTone(f, "triangle", 0.12, i * 0.075, 0.11)); }
function playWrongSound() { playTone(220, "sawtooth", 0.12, 0, 0.12); playTone(175, "sawtooth", 0.2, 0.1, 0.12); }
function playFanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => playTone(f, "triangle", 0.12, i * 0.09, 0.12)); }

function toggleSound() {
  soundEnabled = !soundEnabled;
  btnSound.textContent = soundEnabled ? "🔊" : "🔇";
}

function toggleTimer() {
  timerEnabled = !timerEnabled;
  btnTimer.textContent = timerEnabled ? "⏱️" : "⏳";
}

function setControlButtonsDisabled(disabled) {
  btnRollDice.disabled = disabled;
  btnQuickRoll.disabled = disabled;
  btnShuffle.disabled = disabled;
}

function syncUnitSelectDisabled() {
  selectUnit.disabled = isDrawing || isUnitLoading || isManifestLoading || isUnitDispatchLocked;
}

// 3. 載入題庫與 manifest.json（按需單一單元載入 + 併發去重 + 10秒逾時保護）
async function fetchQuestionJSON(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`題庫讀取失敗 (${res.status})`);
    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}

async function loadSelectedUnit(unitFile) {
  if (rawQuestionsByUnit[unitFile]?.length) return;
  if (!pendingUnitLoads.has(unitFile)) {
    const file = unitFile.endsWith(".json") ? unitFile : `${unitFile}.json`;
    const loading = fetchQuestionJSON(`../questions/${file}`).then(data => {
      if (!Array.isArray(data.questions) || !data.questions.length) {
        throw new Error("此單元沒有可用題目");
      }
      rawQuestionsByUnit[unitFile] = data.questions;
    }).finally(() => pendingUnitLoads.delete(unitFile));
    pendingUnitLoads.set(unitFile, loading);
  }
  await pendingUnitLoads.get(unitFile);
}

async function prepareSelectedUnit() {
  if (isUnitLoading) return false;
  if (!selectUnit.value) return false;
  isUnitLoading = true;
  syncUnitSelectDisabled();
  setControlButtonsDisabled(true);
  diceResultBanner.textContent = "📚 正在載入目前單元題庫，請稍候…";
  try {
    if (!selectUnit.value) throw new Error("請重新整理以載入單元清單");
    await loadSelectedUnit(selectUnit.value);
    diceResultBanner.textContent = "準備就緒！請點擊擲骰子開始挑戰！";
    return true;
  } catch (err) {
    console.warn("大富翁題庫載入警告:", err);
    diceResultBanner.textContent = "⚠️ 題庫載入失敗，請檢查網路，再點擲骰子重試或更換單元。";
    return false;
  } finally {
    isUnitLoading = false;
    setControlButtonsDisabled(isDrawing);
    syncUnitSelectDisabled();
  }
}

function applySelectUnitValue(rawValue) {
  const decoded = decodeURIComponent(String(rawValue || "")).trim();
  if (!decoded || decoded === "FAST_DEFAULT") {
    const fastMatch = allManifestUnits.find(u => u.file === DEFAULT_FAST_UNIT_FILE) || allManifestUnits[0];
    if (fastMatch) selectUnit.value = fastMatch.file;
    return;
  }
  const match = allManifestUnits.find(u => u.file === decoded || u.id === decoded || u.file.includes(decoded));
  if (match) {
    selectUnit.value = match.file;
  } else {
    const existingOpt = Array.from(selectUnit.options).find(o => o.value === decoded);
    if (!existingOpt) {
      const customOpt = document.createElement("option");
      customOpt.value = decoded;
      customOpt.textContent = cleanUnitTitle(decoded);
      selectUnit.appendChild(customOpt);
    }
    selectUnit.value = decoded;
  }
}

async function loadManifestAndUnits() {
  if (isManifestLoading) return;
  isManifestLoading = true;
  syncUnitSelectDisabled();
  setControlButtonsDisabled(true);
  diceResultBanner.textContent = "📚 正在載入單元清單，請稍候…";
  try {
    const manifest = await fetchQuestionJSON(`../questions/manifest.json?t=${Date.now()}`);
    allManifestUnits = manifest.units || [];

    selectUnit.innerHTML = "";
    const groupMap = new Map();
    allManifestUnits.forEach((u) => {
      const groupLabel = `${u.publisher || "生物題庫"} ‧ ${u.semester || "綜合"}`;
      if (!groupMap.has(groupLabel)) {
        const grp = document.createElement("optgroup");
        grp.label = groupLabel;
        groupMap.set(groupLabel, grp);
        selectUnit.appendChild(grp);
      }
      const opt = document.createElement("option");
      opt.value = u.file;
      opt.textContent = u.title;
      groupMap.get(groupLabel).appendChild(opt);
    });

    const unitParam = urlParams.get("unit") || urlParams.get("file");
    if (unitParam) {
      applySelectUnitValue(unitParam);
    } else {
      applySelectUnitValue(DEFAULT_FAST_UNIT_FILE);
    }

    await prepareSelectedUnit();
  } catch (err) {
    console.warn("大富翁題庫載入警告:", err);
    diceResultBanner.textContent = "⚠️ 單元清單載入失敗，請檢查網路，再點擲骰子重試。";
  } finally {
    isManifestLoading = false;
    setControlButtonsDisabled(isDrawing);
    syncUnitSelectDisabled();
  }
}

// Fisher-Yates 100% 不重複題庫洗牌佇列
function getNextQuestionFromPool(unitFile) {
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
    { id: 1, question: "下列何者為生物體行光合作用的主要器官？", options: ["根", "莖", "葉", "花"], answer: 2, explanation: "葉肉細胞內含有大量葉綠體，為光合作用之主場所。" },
    { id: 2, question: "下列哪一種變因是在實驗中刻意改變的唯一因素？", options: ["控制變因", "操作變因", "應變變因", "環境變因"], answer: 1, explanation: "實驗組與對照組之間刻意改變的單一因素稱為操作變因。" }
  ];
}

// 4. 初始化競賽隊伍與 10x8 棋盤 (共 32 格)
function parseStudentRoster() {
  const txt = (inputStudents && inputStudents.value) ? inputStudents.value.trim() : "";
  if (!txt) return [];
  const lines = txt.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  return lines.map((line, idx) => {
    const parts = line.split(/[,，\t\s]+/);
    if (parts.length >= 2) {
      return { seat: parts[0].trim(), name: parts[1].trim() };
    }
    return { seat: String(idx + 1).padStart(2, "0"), name: line };
  });
}

function createTeamState(base) {
  return {
    ...base,
    score: 600,
    pos: 0,
    buildingsCount: 0,
    consecutiveWrongCount: 0,
    shields: 0,
    takeoverShield: false,
    doubleScore: false,
    doublePenalty: false,
    skipTurns: 0,
    freeBuild: false
  };
}

function initTeamsAndBoard() {
  studentRoster = parseStudentRoster();

  if (gameMode === "solo" && studentRoster.length > 0) {
    const count = Math.min(activeTeamCount, studentRoster.length);
    teams = studentRoster.slice(0, count).map((st, idx) => {
      const template = ALL_TEAMS[idx % ALL_TEAMS.length];
      return createTeamState({
        id: idx,
        name: `${st.seat}號 ${st.name}`,
        icon: template.icon,
        color: template.color
      });
    });
  } else {
    teams = ALL_TEAMS.slice(0, activeTeamCount).map(t => createTeamState(t));
  }

  currentTurnIndex = 0;
  usedBuildingNames = new Set();
  cellOwners = {};
  grantExtraTurn = false;
  highlightUnitAfterChance = false;
  isFreeBuildTurn = false;

  renderScoreBar();
  generateBoardGrid();
}

function renderScoreBar() {
  teamScoreBar.innerHTML = "";
  teams.forEach((t, idx) => {
    const card = document.createElement("div");
    card.className = `score-card ${idx === currentTurnIndex ? "active-turn" : ""}`;
    card.style.setProperty("--team-color", t.color);

    const pills = [];
    if (t.shields > 0) pills.push(`<span class="status-pill shield" title="持有生物免疫護盾">🛡️x${t.shields}</span>`);
    if (t.takeoverShield) pills.push(`<span class="status-pill camo" title="擬態偽裝：免疫一次強佔">🦔偽裝</span>`);
    if (t.doubleScore) pills.push(`<span class="status-pill double" title="下題答對得分翻倍">⚡x2</span>`);
    if (t.freeBuild) pills.push(`<span class="status-pill free" title="持有免答免費開工證">🏗️免答</span>`);
    if (t.doublePenalty) pills.push(`<span class="status-pill penalty" title="酵素失活：下次答錯扣20">🥀-20</span>`);
    if (t.skipTurns > 0) pills.push(`<span class="status-pill skip" title="暫停回合數">❄️停${t.skipTurns}</span>`);
    if (t.consecutiveWrongCount >= 2) pills.push(`<span class="status-pill assist" title="已觸發答錯扶助鷹架">🆘扶助</span>`);

    card.innerHTML = `
      <div class="team-title-row"><span>${t.icon} ${t.name}</span>${pills.join("")}</div>
      <span class="team-coins">💰 <b>${t.score}</b></span>
      <span class="b-count">🏠 ${t.buildingsCount} 棟</span>
    `;
    teamScoreBar.appendChild(card);
  });

  const curTeam = teams[currentTurnIndex];
  if (curTeam) {
    currentTurnIcon.textContent = curTeam.icon;
    currentTurnName.textContent = `${curTeam.name} 回合`;
    turnIndicator?.style.setProperty("--team-color", curTeam.color);
  }
}

function applyCellOwnerVisual(cellId, owner) {
  const cellEl = document.getElementById(`cell-${cellId}`);
  const buildArea = document.getElementById(`build-${cellId}`);
  if (cellEl && owner) {
    cellEl.classList.add("is-owned");
    cellEl.style.setProperty("--owner-color", owner.color || "#0284c7");
  }
  if (buildArea && owner) {
    buildArea.innerHTML = "";
    const badge = document.createElement("div");
    badge.className = "building-badge";
    badge.style.setProperty("--owner-color", owner.color || "#0284c7");
    badge.textContent = `${owner.teamIcon || "🏠"} ${owner.buildingName}`;
    badge.title = `${owner.teamName}：${owner.buildingName}`;
    buildArea.appendChild(badge);
  }
}

// 生成 10x8 棋盤格 (32 個邊界格子)
function generateBoardGrid() {
  document.querySelectorAll(".cell").forEach(e => e.remove());

  const coords = [];
  for (let i = 1; i <= 10; i++) coords.push({ c: i, r: 1 });
  for (let i = 2; i <= 7; i++) coords.push({ c: 10, r: i });
  for (let i = 10; i >= 1; i--) coords.push({ c: i, r: 8 });
  for (let i = 7; i >= 2; i--) coords.push({ c: 1, r: i });

  coords.forEach((pos, idx) => {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.id = `cell-${idx}`;
    cell.style.gridColumn = pos.c;
    cell.style.gridRow = pos.r;

    let icon = "🌿";
    let title = `生態領地 ${idx + 1}`;
    if (idx === CORNER_START) {
      icon = "🚩";
      title = "Zootopia 總站";
      cell.classList.add("corner", "start");
    } else if (idx === CORNER_CHANCE) {
      icon = "✨";
      title = "閃亮機會";
      cell.classList.add("corner", "chance");
    } else if (CORNER_DESTINY.includes(idx)) {
      icon = "💢";
      title = "驚奇命運";
      cell.classList.add("corner", "destiny");
    } else {
      const biome = BIOME_STYLES[idx % BIOME_STYLES.length];
      cell.classList.add(biome.cls);
      icon = biome.icon;
      title = `${biome.label} ${idx + 1}`;
    }

    cell.innerHTML = `
      <div class="cell-icon">${icon}</div>
      <div class="cell-text">${title}</div>
      <div class="building-area" id="build-${idx}"></div>
      <div class="cell-highlight" id="box-${idx}"></div>
    `;
    board.appendChild(cell);
  });

  for (let i = 0; i < 8; i++) {
    const tok = document.getElementById(`token-${i}`);
    if (tok) {
      const teamObj = teams.find(t => t.id === i);
      tok.style.display = teamObj ? "flex" : "none";
      if (teamObj) {
        tok.textContent = teamObj.icon;
        tok.title = teamObj.name;
        tok.style.borderColor = teamObj.color;
        tok.style.boxShadow = `0 4px 10px ${teamObj.color}50, 0 0 0 2px ${teamObj.color}`;
      }
    }
  }

  Object.keys(cellOwners).forEach(cellId => {
    applyCellOwnerVisual(cellId, cellOwners[cellId]);
  });

  setTimeout(updateCoordinates, 200);
}

// 依同格實際停留棋子數動態對稱排列（單人精準置中）
function computeTokenOffset(indexInCell, totalInCell) {
  if (totalInCell <= 1) return { x: 0, y: 0 };
  const cols = totalInCell <= 4 ? 2 : 3;
  const rows = Math.ceil(totalInCell / cols);
  const col = indexInCell % cols;
  const row = Math.floor(indexInCell / cols);
  const spreadX = totalInCell <= 2 ? 32 : 30;
  const spreadY = totalInCell <= 2 ? 0 : 28;
  return {
    x: (col - (cols - 1) / 2) * spreadX,
    y: (row - (rows - 1) / 2) * spreadY
  };
}

function updateCoordinates() {
  cellCoordinates = [];
  const bRect = board.getBoundingClientRect();
  if (!bRect.width || !bRect.height) return;

  for (let idx = 0; idx < BOARD_SIZE; idx++) {
    const cell = document.getElementById(`cell-${idx}`);
    if (cell) {
      const r = cell.getBoundingClientRect();
      const cx = r.left - bRect.left + r.width / 2;
      const cy = Math.min(bRect.height - 22, Math.max(22, r.top - bRect.top + r.height / 2));
      cellCoordinates.push({ x: cx, y: cy });
    }
  }

  const groups = new Map();
  teams.forEach(t => {
    const safePos = ((t.pos || 0) % BOARD_SIZE + BOARD_SIZE) % BOARD_SIZE;
    t.pos = safePos;
    if (!groups.has(safePos)) groups.set(safePos, []);
    groups.get(safePos).push(t);
  });

  groups.forEach((groupTeams, pos) => {
    const coord = cellCoordinates[pos];
    if (!coord) return;
    const isStacked = groupTeams.length >= 2;
    const ownedLift = cellOwners[pos] ? -8 : 0;
    groupTeams.forEach((t, idxInCell) => {
      const tok = document.getElementById(`token-${t.id}`);
      if (!tok) return;
      tok.classList.toggle("is-stacked", isStacked);
      const off = computeTokenOffset(idxInCell, groupTeams.length);
      const half = isStacked ? 15 : 20;
      const lx = Math.min(bRect.width - half, Math.max(half, coord.x + off.x));
      const ly = Math.min(bRect.height - half, Math.max(half, coord.y + off.y + ownedLift));
      tok.style.left = `${lx}px`;
      tok.style.top = `${ly}px`;
    });
  });
}

// 5. 擲骰子與動態彈跳位移
async function startDraw(isQuick = false) {
  if (isDrawing || isTeacherFrozen || isUnitLoading || isManifestLoading) return;
  if (!selectUnit.value) {
    await loadManifestAndUnits();
    return;
  }
  if (!rawQuestionsByUnit[selectUnit.value]?.length) {
    if (!await prepareSelectedUnit()) return;
    if (isTeacherFrozen || isDrawing) return;
  }
  const curTeam = teams[currentTurnIndex];
  if (!curTeam) return;

  unitSelectorBar?.classList.remove("unit-highlight");

  if (curTeam.skipTurns && curTeam.skipTurns > 0) {
    curTeam.skipTurns--;
    renderScoreBar();
    await showGameNotice(
      `【${curTeam.name}】目前處於生態休眠／暫停狀態，跳過本輪擲骰！`,
      "暫停一輪",
      "❄️",
      "換下一隊"
    );
    addHistoryLog(curTeam.name, "❄️ 處於暫停狀態，跳過本輪行動。");
    endTurn();
    return;
  }

  unlockAudioContext();
  isDrawing = true;
  setControlButtonsDisabled(true);
  syncUnitSelectDisabled();
  isNoBuildMoveTurn = false;
  isFreeBuildTurn = false;

  const diceVal = Math.floor(Math.random() * 6) + 1;
  const diceCube = document.getElementById("diceCube");

  const diceRotations = {
    1: "rotateX(0deg) rotateY(0deg)",
    2: "rotateX(0deg) rotateY(90deg)",
    3: "rotateX(-90deg) rotateY(0deg)",
    4: "rotateX(90deg) rotateY(0deg)",
    5: "rotateX(0deg) rotateY(-90deg)",
    6: "rotateX(0deg) rotateY(180deg)"
  };

  playWinSound();

  if (diceCube && !isQuick) {
    diceCube.classList.remove("is-rolling");
    void diceCube.offsetWidth;
    diceCube.style.setProperty("--dice-final-transform", diceRotations[diceVal]);
    diceCube.classList.add("is-rolling");
    diceResultBanner.textContent = `🎲 ${curTeam.name} 正在擲骰子...`;

    setTimeout(() => {
      diceResultBanner.textContent = `🎲 ${curTeam.name} 擲出了 ${diceVal} 點！前進 ${diceVal} 格！`;
      startJumping(diceVal, isQuick);
    }, 550);
  } else {
    if (diceCube) {
      diceCube.style.transform = diceRotations[diceVal];
    }
    diceResultBanner.textContent = `🎲 ${curTeam.name} 擲出了 ${diceVal} 點！前進 ${diceVal} 格！`;
    startJumping(diceVal, isQuick);
  }
}

function highlightCell(pos, teamColor) {
  document.querySelectorAll(".cell-highlight").forEach(el => {
    el.style.display = "none";
  });
  const boxEl = document.getElementById(`box-${pos}`);
  if (boxEl) {
    boxEl.style.display = "block";
    boxEl.style.borderColor = teamColor;
    boxEl.style.backgroundColor = teamColor + "28";
    boxEl.style.boxShadow = `0 0 12px ${teamColor}66 inset, 0 0 8px ${teamColor}44`;
  }
}

function hopToken(team) {
  const tok = document.getElementById(`token-${team.id}`);
  updateCoordinates();
  if (tok) {
    tok.classList.remove("is-hopping");
    void tok.offsetWidth;
    tok.classList.add("is-hopping");
  }
}

function startJumping(steps, isQuick, isNoBuildMove = false) {
  let speed = isQuick ? 75 : 120;
  const curTeam = teams[currentTurnIndex];
  if (isNoBuildMove) isNoBuildMoveTurn = true;

  const stepRun = () => {
    curTeam.pos = (curTeam.pos + 1) % BOARD_SIZE;
    highlightCell(curTeam.pos, curTeam.color);
    playTickSound();

    if (curTeam.pos === CORNER_START) {
      curTeam.score += 200;
      playFanfare();
      addHistoryLog(curTeam.name, "🚩 經過/到達 Zootopia 總站起點！發放【+200 金幣】獎勵！");
      renderScoreBar();
    }

    hopToken(curTeam);

    steps--;
    if (steps > 0) {
      if (steps < 6 && !isQuick) speed += 30;
      setTimeout(stepRun, speed);
    } else {
      setTimeout(() => {
        if (isNoBuildMoveTurn) {
          endTurn();
        } else {
          handleTileLanding();
        }
      }, 380);
    }
  };
  stepRun();
}

function startBackwardJumping(steps, isQuick = true) {
  const speed = isQuick ? 85 : 120;
  const curTeam = teams[currentTurnIndex];
  isNoBuildMoveTurn = true;

  const stepBackRun = () => {
    curTeam.pos = (curTeam.pos - 1 + BOARD_SIZE) % BOARD_SIZE;
    highlightCell(curTeam.pos, curTeam.color);
    playTickSound();
    hopToken(curTeam);

    steps--;
    if (steps > 0) {
      setTimeout(stepBackRun, speed);
    } else {
      setTimeout(() => {
        addHistoryLog(curTeam.name, `🔙 倒退就定位，抵達第 ${curTeam.pos + 1} 格 (不領起點獎勵)`);
        endTurn();
      }, 350);
    }
  };
  stepBackRun();
}

// 6. 機會／命運卡效果與踩格事件
function applyChanceCardEffect(cardText, curTeam) {
  if (cardText.includes("光合作用加速") || cardText.includes("免答開工證")) {
    curTeam.freeBuild = true;
  } else if (cardText.includes("向前飛躍 3 格")) {
    // 關閉彈窗後移動
  } else if (cardText.includes("生物免疫護盾") && cardText.includes("斷尾求生")) {
    curTeam.shields = (curTeam.shields || 0) + 1;
    curTeam.score += 15;
  } else if (cardText.includes("生物免疫護盾")) {
    curTeam.shields = (curTeam.shields || 0) + 1;
  } else if (cardText.includes("擬態偽裝")) {
    curTeam.takeoverShield = true;
    addHistoryLog(curTeam.name, "🦔 獲得【擬態偽裝】一次，免疫敵方下次強行佔領！");
  } else if (cardText.includes("高倍顯微鏡")) {
    curTeam.consecutiveWrongCount = Math.max(curTeam.consecutiveWrongCount || 0, 3);
    addHistoryLog(curTeam.name, "🔬【高倍顯微鏡啟動】下題自動解鎖雙重選項刪除！");
  } else if (cardText.includes("蜜蜂授粉")) {
    teams.forEach(t => { t.score += 10; });
    addHistoryLog(curTeam.name, "🐝【跨隊授粉】全班所有隊伍各得 +10 金幣生態紅利！");
  } else if (cardText.includes("生態平衡") && cardText.includes("第一名隊伍")) {
    const sorted = [...teams].sort((a, b) => b.score - a.score);
    const topTeam = sorted[0];
    if (topTeam && topTeam.id !== curTeam.id) {
      const tax = Math.min(topTeam.score, 30);
      topTeam.score -= tax;
      curTeam.score += tax;
      addHistoryLog(curTeam.name, `⚖️【生態平衡】從領先的【${topTeam.name}】徵收 ${tax} 金幣！`);
    } else {
      curTeam.score += 20;
    }
  } else if (cardText.includes("雙倍得分卡")) {
    curTeam.doubleScore = true;
  } else if (cardText.includes("生態系穩定")) {
    curTeam.score += 15;
    grantExtraTurn = true;
  } else if (cardText.includes("基因重組")) {
    curTeam.score += isUnitDispatchLocked ? 50 : 20;
    highlightUnitAfterChance = !isUnitDispatchLocked;
  } else if (cardText.includes("互利共生")) {
    const others = teams.filter(t => t.id !== curTeam.id);
    const partner = others.length ? others[Math.floor(Math.random() * others.length)] : null;
    if (partner) {
      partner.score += 20;
      addHistoryLog(curTeam.name, `🤝【互利共生】與【${partner.name}】共同獲得 +20 金幣！`);
    }
    curTeam.score += 20;
  } else if (cardText.includes("化石重現")) {
    curTeam.score += 30;
  } else if (cardText.includes("種子萌發")) {
    curTeam.score += 25;
  } else if (cardText.includes("物種繁衍")) {
    curTeam.score += 15;
  } else if (cardText.includes("有利突變") || cardText.includes("保護區設立")) {
    curTeam.score += 20;
    curTeam.freeBuild = true;
  } else {
    curTeam.score += 20;
  }
  renderScoreBar();
}

async function applyDestinyCardEffect(cardText, curTeam) {
  if (curTeam.shields && curTeam.shields > 0) {
    curTeam.shields--;
    renderScoreBar();
    addHistoryLog(curTeam.name, `🛡️ 生物免疫護盾抵擋了：${cardText}`);
    return true; // 已被護盾抵擋
  }

  if (cardText.includes("暫停一輪") || cardText.includes("停留原格一輪")) {
    curTeam.skipTurns = (curTeam.skipTurns || 0) + 1;
  } else if (cardText.includes("外來種入侵") || cardText.includes("落葉分解") || cardText.includes("酸雨打擊")) {
    curTeam.score = Math.max(0, curTeam.score - 10);
  } else if (cardText.includes("優養化打擊")) {
    curTeam.score = Math.max(0, curTeam.score - 15);
  } else if (cardText.includes("酵素失活")) {
    curTeam.doublePenalty = true;
  } else if (cardText.includes("互換位置")) {
    const sorted = [...teams].sort((a, b) => a.score - b.score);
    const lastTeam = sorted[0];
    if (lastTeam && lastTeam.id !== curTeam.id) {
      const tempPos = curTeam.pos;
      curTeam.pos = lastTeam.pos;
      lastTeam.pos = tempPos;
      updateCoordinates();
      addHistoryLog(curTeam.name, `🐺 與【${lastTeam.name}】互換了棋盤位置！`);
    }
  }
  renderScoreBar();
  return false;
}

async function handleTileLanding() {
  const curTeam = teams[currentTurnIndex];
  const pos = curTeam.pos;

  // 1. 起點總站（禁止蓋房，觸發互動任務）
  if (pos === CORNER_START) {
    playWinSound();
    const task = NOVELTY_TASKS[Math.floor(Math.random() * NOVELTY_TASKS.length)];
    noveltyTask.textContent = task;
    addHistoryLog(curTeam.name, `🚩 停留 Zootopia 總站，抽到互動任務：${task}`);
    openModal(noveltyModal);
    return;
  }

  // 2. 閃亮機會
  if (pos === CORNER_CHANCE) {
    playWinSound();
    const cardText = CHANCE_CARDS[Math.floor(Math.random() * CHANCE_CARDS.length)];
    grantExtraTurn = false;
    highlightUnitAfterChance = false;
    chanceDesc.textContent = cardText;
    applyChanceCardEffect(cardText, curTeam);
    addHistoryLog(curTeam.name, `✨ 踩中【閃亮機會】：${cardText}`);
    openModal(chanceModal);
    return;
  }

  // 3. 驚奇命運
  if (CORNER_DESTINY.includes(pos)) {
    playWrongSound();
    const cardText = DESTINY_CARDS[Math.floor(Math.random() * DESTINY_CARDS.length)];
    const blocked = await applyDestinyCardEffect(cardText, curTeam);
    destinyDesc.textContent = blocked
      ? `🛡️【生物免疫護盾啟動！】\n已成功抵擋本次考驗：\n${cardText}`
      : cardText;
    addHistoryLog(curTeam.name, `💢 踩中【驚奇命運】：${cardText}`);
    openModal(destinyModal);
    return;
  }

  // 4. 生態領地（檢查業主）
  const owner = cellOwners[pos];

  // 自家領地巡禮紅利
  if (owner && owner.teamId === curTeam.id) {
    curTeam.score += 40;
    playWinSound();
    renderScoreBar();
    addHistoryLog(curTeam.name, `🌿 巡禮自家領地【${owner.buildingName}】，獲得 +40 金幣生態繁榮紅利！`);
    await showGameNotice(
      `歡迎回到貴隊的生態領地【${owner.buildingName}】！\n生態運作良好，獲得 +40 金幣繁榮紅利！`,
      "自家領地巡禮",
      "🌿",
      "收下紅利 ➡️"
    );
    endTurn();
    return;
  }

  // 敵方領地（擬態偽裝防護 / 150 金幣強行佔領）
  if (owner && owner.teamId !== curTeam.id) {
    const ownerTeam = teams.find(t => t.id === owner.teamId);
    if (ownerTeam && ownerTeam.takeoverShield) {
      ownerTeam.takeoverShield = false;
      renderScoreBar();
      addHistoryLog(curTeam.name, `🦔【擬態偽裝生效】未能強佔【${owner.teamName}】的領地【${owner.buildingName}】！`);
      await showGameNotice(
        `【${owner.teamName}】的領地【${owner.buildingName}】啟動了【🦔 擬態偽裝】！\n完美融入環境，本次免疫強行佔領！`,
        "擬態偽裝發動",
        "🦔",
        "平安離開 ➡️"
      );
      endTurn();
      return;
    }

    if (curTeam.score >= TAKEOVER_COST) {
      const confirmTakeover = await showGameConfirm(
        `此領地「${owner.buildingName}」目前由【${owner.teamName}】擁有。\n\n貴隊【${curTeam.name}】現有 ${curTeam.score} 金幣，是否支付 ${TAKEOVER_COST} 金幣並挑戰生物題目進行強行佔領？`,
        "敵方生態領地",
        "⚔️",
        "⚔️ 挑戰強佔",
        "和平路過"
      );
      if (confirmTakeover) {
        triggerQuizEvent(true);
      } else {
        addHistoryLog(curTeam.name, `🏳️ 踩中敵方【${owner.teamName}】領地，選擇和平路過。`);
        endTurn();
      }
    } else {
      await showGameNotice(
        `此處為【${owner.teamName}】的領地「${owner.buildingName}」！\n貴隊金幣不足 ${TAKEOVER_COST} 金幣，無法發動強行佔領。`,
        "無法強行佔領",
        "⚠️",
        "結束本輪"
      );
      endTurn();
    }
    return;
  }

  // 無人佔領之可建設空地：若有免答免費開工證，直接免費建立地標！
  if (curTeam.freeBuild) {
    curTeam.freeBuild = false;
    isTakeoverMode = false;
    isFreeBuildTurn = true;
    isCurrentQuizAnsweredCorrectly = true;
    renderScoreBar();
    await showGameNotice(
      `【${curTeam.name}】發動【免答免費開工證】！\n本回合免答題、免金幣，直接免費建立生態地標！`,
      "免答免費開工證",
      "⚡",
      "前往蓋房 🏰"
    );
    openBuildModal();
    return;
  }

  triggerQuizEvent(false);
}

// 7. 觸發生物題目問答
function triggerQuizEvent(isTakeover = false) {
  isTakeoverMode = isTakeover;
  isFreeBuildTurn = false;
  isCurrentQuizAnsweredCorrectly = false;

  const unitFile = selectUnit.value || DEFAULT_FAST_UNIT_FILE;
  const unitObj = allManifestUnits.find(u => u.file === unitFile);
  quizUnitBadge.textContent = unitObj ? `${unitObj.publisher || ""} ${unitObj.title}`.trim() : cleanUnitTitle(unitFile);

  currentActiveQuestion = getNextQuestionFromPool(unitFile);
  const pool = questionPoolByUnit[unitFile] || [];
  poolLeftBadge.textContent = `題庫佇列剩餘: ${pool.length} 題`;

  let htmlStem = currentActiveQuestion.question;
  HIGHLIGHT_KEYWORDS.forEach(kw => {
    if (htmlStem.includes(kw)) {
      htmlStem = htmlStem.replaceAll(kw, `<span class="kw-highlight">${kw}</span>`);
    }
  });

  quizStem.innerHTML = isTakeoverMode ? `⚔️【強行佔領攻防戰】${htmlStem}` : htmlStem;
  quizOptions.innerHTML = "";
  quizExplanation.classList.add("hidden");

  btnConfirmAnswer.classList.add("hidden");
  btnConfirmAnswer.setAttribute("disabled", "true");
  btnCloseWrong.classList.add("hidden");

  // 鷹架扶助：連錯 2 次刪 1 選項，3 次以上刪 2 選項
  const curTeam = teams[currentTurnIndex];
  const wrongStreak = curTeam ? (curTeam.consecutiveWrongCount || 0) : 0;
  const eliminatedIndices = new Set();

  if (wrongStreak >= 2 && Array.isArray(currentActiveQuestion.options) && currentActiveQuestion.options.length > 2) {
    const wrongIndices = [];
    currentActiveQuestion.options.forEach((_, idx) => {
      if (idx !== currentActiveQuestion.answer) wrongIndices.push(idx);
    });
    shuffleArray(wrongIndices);
    const toEliminateCount = Math.min(wrongIndices.length - 1, wrongStreak >= 3 ? 2 : 1);
    for (let i = 0; i < toEliminateCount; i++) {
      eliminatedIndices.add(wrongIndices[i]);
    }
  }

  (currentActiveQuestion.options || []).forEach((optText, idx) => {
    const btn = document.createElement("button");
    btn.className = "btn-option";
    btn.type = "button";

    if (eliminatedIndices.has(idx)) {
      btn.classList.add("eliminated");
      btn.innerHTML = `<del><b>${String.fromCharCode(65 + idx)}.</b> ${optText}</del> <span style="font-size:12px;color:#b91c1c;">(智慧刪去)</span>`;
      btn.disabled = true;
    } else {
      btn.innerHTML = `<b>${String.fromCharCode(65 + idx)}.</b> ${optText}`;
      btn.addEventListener("click", () => handleQuizSelect(idx, btn));
    }
    quizOptions.appendChild(btn);
  });

  if (eliminatedIndices.size > 0) {
    const aidBadge = document.createElement("div");
    aidBadge.className = "aid-badge-banner";
    aidBadge.textContent = `🆘【生態守護扶助啟動】已為貴隊智慧刪除 ${eliminatedIndices.size} 個干擾選項，並補貼 +10 秒思考時間！`;
    quizOptions.prepend(aidBadge);
  }

  quizBox.classList.toggle("zoomed-text", isTextZoomed);
  startCountdownTimer();
  openModal(quizModal);
}

function startCountdownTimer() {
  clearInterval(countdownTimer);
  if (!timerEnabled) {
    quizTimerBanner.textContent = "⏱️ 計時器：無限制時間";
    return;
  }
  const curTeam = teams[currentTurnIndex];
  const extraTime = (curTeam && curTeam.consecutiveWrongCount >= 2) ? 10 : 0;
  let timeLeft = 30 + extraTime;
  quizTimerBanner.textContent = `⏱️ 倒數計時：${timeLeft} 秒${extraTime > 0 ? " (已補貼10秒援助)" : ""}`;

  countdownTimer = setInterval(() => {
    if (isTeacherFrozen) return;
    timeLeft--;
    quizTimerBanner.textContent = `⏱️ 倒數計時：${timeLeft} 秒${extraTime > 0 ? " (已補貼10秒援助)" : ""}`;
    if (timeLeft <= 0) {
      clearInterval(countdownTimer);
      handleQuizTimeout();
    }
  }, 1000);
}

function applyWrongPenalty(curTeam) {
  let penalty = WRONG_PENALTY;
  if (curTeam && curTeam.doublePenalty) {
    penalty = WRONG_PENALTY * 2;
    curTeam.doublePenalty = false;
  }
  if (curTeam) {
    curTeam.score = Math.max(0, curTeam.score - penalty);
    curTeam.consecutiveWrongCount = (curTeam.consecutiveWrongCount || 0) + 1;
  }
  return penalty;
}

function handleQuizTimeout() {
  quizTimerBanner.textContent = "🚨 時間到！作答逾時！";
  const curTeam = teams[currentTurnIndex];
  isCurrentQuizAnsweredCorrectly = false;

  quizOptions.querySelectorAll(".btn-option").forEach(btn => {
    btn.disabled = true;
    btn.style.pointerEvents = "none";
  });

  const allBtns = quizOptions.querySelectorAll(".btn-option");
  if (allBtns[currentActiveQuestion.answer]) {
    allBtns[currentActiveQuestion.answer].classList.add("correct");
  }

  playWrongSound();
  explanationText.textContent = "作答時間已截止！觀念提示：" + (currentActiveQuestion.explanation || "平時多複習生物核心觀念，下次加快速度！");
  quizExplanation.classList.remove("hidden");

  const penalty = applyWrongPenalty(curTeam);

  btnConfirmAnswer.classList.add("hidden");
  btnConfirmAnswer.setAttribute("disabled", "true");
  btnCloseWrong.textContent = `⌛ 作答逾時扣 ${penalty} 金幣！關閉結束本輪 ➡️`;
  btnCloseWrong.classList.remove("hidden");

  addHistoryLog(curTeam ? curTeam.name : "隊伍", `⌛ 作答逾時 (-${penalty}金幣)：【${currentActiveQuestion.question.slice(0, 15)}...】`);
  renderScoreBar();
}

// 8. 答題結算（首次點選即鎖定全部選項，防連點改答）
function handleQuizSelect(selectedIndex, btnEl) {
  clearInterval(countdownTimer);

  quizOptions.querySelectorAll(".btn-option").forEach(btn => {
    btn.disabled = true;
    btn.style.pointerEvents = "none";
  });

  const isCorrect = (selectedIndex === currentActiveQuestion.answer);
  const curTeam = teams[currentTurnIndex];

  if (isCorrect) {
    isCurrentQuizAnsweredCorrectly = true;
    btnEl.classList.add("correct");
    playFanfare();
    explanationText.textContent = currentActiveQuestion.explanation || "恭喜答對！獲得建置生態領地的資格！";
    quizExplanation.classList.remove("hidden");

    let rewardCoins = 50;
    if (curTeam.doubleScore) {
      rewardCoins = 100;
      curTeam.doubleScore = false;
      addHistoryLog(curTeam.name, "⚡【雙倍得分卡生效】本題答對獎金翻倍為 +100 金幣！");
    }

    curTeam.score += rewardCoins;
    curTeam.consecutiveWrongCount = 0;

    addHistoryLog(curTeam.name, `✅ 答對題目：【${currentActiveQuestion.question.slice(0, 15)}...】(+${rewardCoins}金幣)`);
    renderScoreBar();

    const requiredCost = isTakeoverMode ? TAKEOVER_COST : BUILD_COST;
    if (curTeam.score < requiredCost) {
      btnConfirmAnswer.textContent = `💰 答對領取 +${rewardCoins} 金幣！（金幣不足 ${requiredCost} 結束本輪 ➡️）`;
    } else if (isTakeoverMode) {
      btnConfirmAnswer.textContent = `⚔️ 答對成功！支付 ${TAKEOVER_COST} 金幣強行佔領領地 🏰`;
    } else {
      btnConfirmAnswer.textContent = `✅ 答對成功！支付 ${BUILD_COST} 金幣前往建立領地 🏰`;
    }

    btnConfirmAnswer.classList.remove("hidden");
    btnConfirmAnswer.removeAttribute("disabled");
    btnCloseWrong.classList.add("hidden");
  } else {
    isCurrentQuizAnsweredCorrectly = false;
    btnEl.classList.add("incorrect");

    const allBtns = quizOptions.querySelectorAll(".btn-option");
    if (allBtns[currentActiveQuestion.answer]) {
      allBtns[currentActiveQuestion.answer].classList.add("correct");
    }

    playWrongSound();
    explanationText.textContent = currentActiveQuestion.explanation || "答錯囉，請詳閱觀念解析再接再厲！";
    quizExplanation.classList.remove("hidden");

    const penalty = applyWrongPenalty(curTeam);

    btnConfirmAnswer.classList.add("hidden");
    btnConfirmAnswer.setAttribute("disabled", "true");
    btnCloseWrong.textContent = `❌ 答錯扣 ${penalty} 金幣！關閉結束本輪 ➡️`;
    btnCloseWrong.classList.remove("hidden");

    addHistoryLog(curTeam.name, `❌ 答錯題目 (-${penalty}金幣)：【${currentActiveQuestion.question.slice(0, 15)}...】(累計答錯 ${curTeam.consecutiveWrongCount} 次)`);
    renderScoreBar();
  }
}

// 9. 建立或強行佔領生態領地
async function executeTakeoverOptionA() {
  const curTeam = teams[currentTurnIndex];
  const cellId = curTeam.pos;
  const owner = cellOwners[cellId];

  if (!owner) {
    isFreeBuildTurn = false;
    openBuildModal();
    return;
  }

  if (curTeam.score < TAKEOVER_COST) {
    await showGameNotice(`貴隊金幣不足 (${curTeam.score} < ${TAKEOVER_COST})，無法強行佔領！`, "金幣不足", "⚠️");
    endTurn();
    return;
  }

  const bName = owner.buildingName;
  curTeam.score -= TAKEOVER_COST;

  const prevOwnerTeam = teams.find(t => t.id === owner.teamId);
  if (prevOwnerTeam && prevOwnerTeam.buildingsCount > 0) {
    prevOwnerTeam.buildingsCount -= 1;
  }

  cellOwners[cellId] = {
    teamId: curTeam.id,
    teamName: curTeam.name,
    teamIcon: curTeam.icon,
    color: curTeam.color,
    buildingName: bName,
    cost: TAKEOVER_COST
  };

  applyCellOwnerVisual(cellId, cellOwners[cellId]);
  curTeam.buildingsCount += 1;
  updateCoordinates();
  addHistoryLog(curTeam.name, `⚔️ 成功強行佔領【${owner.teamName}】的領地：【${curTeam.icon} ${bName}】(-${TAKEOVER_COST}金幣)`);
  diceResultBanner.textContent = `⚔️ 【${curTeam.name}】成功強行佔領了「${bName}」！`;
  renderScoreBar();
  endTurn();
}

function openBuildModal() {
  const curTeam = teams[currentTurnIndex];
  currentPendingBuildCellId = curTeam.pos;

  buildTeamIcon.textContent = curTeam.icon;
  if (isFreeBuildTurn) {
    buildModalTitle.textContent = `⚡ ${curTeam.name} 免費建立生態地標！`;
    buildModalSubtitle.textContent = "免答開工證生效中：本次建置完全免費（0 金幣）！";
    btnConfirmBuild.textContent = "🏰 免費竣工建立地標！";
  } else {
    buildModalTitle.textContent = `🎉 ${curTeam.name} 建立專屬生態領地！`;
    buildModalSubtitle.textContent = `建置費用 ${BUILD_COST} 金幣，請選擇或輸入獨一無二的建築名稱：`;
    btnConfirmBuild.textContent = `🏰 竣工建立地標！(-${BUILD_COST} 金幣)`;
  }

  buildErrorMsg?.classList.add("hidden");
  recommendBuildList.innerHTML = "";

  let defaultUnusedName = "";
  RECOMMEND_BUILDINGS.forEach(bName => {
    const isUsed = usedBuildingNames.has(bName);
    const chip = document.createElement("span");
    chip.className = `build-chip ${isUsed ? "used-chip" : ""}`;

    if (isUsed) {
      chip.textContent = `🔒 ${bName} (已建立)`;
    } else {
      chip.textContent = bName;
      chip.addEventListener("click", () => {
        inputBuildName.value = bName;
        buildErrorMsg?.classList.add("hidden");
      });
      if (!defaultUnusedName) defaultUnusedName = bName;
    }
    recommendBuildList.appendChild(chip);
  });

  inputBuildName.value = defaultUnusedName || `${curTeam.name}生態站 ${Object.keys(cellOwners).length + 1}`;
  openModal(buildModal);
}

async function confirmBuildHouse() {
  const curTeam = teams[currentTurnIndex];
  const bName = inputBuildName.value.trim() || `${curTeam.name}生態站 ${Object.keys(cellOwners).length + 1}`;
  const cost = isFreeBuildTurn ? 0 : (isTakeoverMode ? TAKEOVER_COST : BUILD_COST);

  if (curTeam.score < cost) {
    closeModal(buildModal);
    isFreeBuildTurn = false;
    await showGameNotice(`貴隊金幣不足 (${curTeam.score} < ${cost})，無法建置，已保留答對獎勵！`, "金幣不足", "⚠️");
    endTurn();
    return;
  }

  if (usedBuildingNames.has(bName)) {
    buildErrorMsg.textContent = `⚠️ 建築名稱「${bName}」已被建立過了，請選擇其他名稱或自行輸入獨特名稱！`;
    buildErrorMsg.classList.remove("hidden");
    inputBuildName.focus();
    inputBuildName.select();
    return;
  }

  curTeam.score -= cost;
  usedBuildingNames.add(bName);

  const cellId = currentPendingBuildCellId;
  const prevCellOwner = cellOwners[cellId];
  if (prevCellOwner && prevCellOwner.teamId !== curTeam.id) {
    const prevOwnerTeam = teams.find(t => t.id === prevCellOwner.teamId);
    if (prevOwnerTeam && prevOwnerTeam.buildingsCount > 0) {
      prevOwnerTeam.buildingsCount -= 1;
    }
  }

  cellOwners[cellId] = {
    teamId: curTeam.id,
    teamName: curTeam.name,
    teamIcon: curTeam.icon,
    color: curTeam.color,
    buildingName: bName,
    cost
  };

  applyCellOwnerVisual(cellId, cellOwners[cellId]);
  curTeam.buildingsCount += 1;
  updateCoordinates();

  const costLabel = cost === 0 ? "免費開工證" : `-${cost}金幣`;
  addHistoryLog(curTeam.name, `🏰 成功建立領地：【${curTeam.icon} ${bName}】(${costLabel})`);
  diceResultBanner.textContent = `🏰 【${curTeam.name}】在 ${cellId + 1} 號格建立了「${bName}」！`;

  isFreeBuildTurn = false;
  closeModal(buildModal);
  renderScoreBar();
  endTurn();
}

function endTurn() {
  if (teams.length > 0) {
    currentTurnIndex = (currentTurnIndex + 1) % teams.length;
  }
  isFreeBuildTurn = false;
  isTakeoverMode = false;
  isDrawing = false;
  renderScoreBar();
  setControlButtonsDisabled(false);
  syncUnitSelectDisabled();
  saveSnapshot();
}

function shuffleTeams() {
  if (isDrawing || isTeacherFrozen || isUnitLoading || isManifestLoading) return;
  shuffleArray(teams);
  currentTurnIndex = 0;
  diceResultBanner.textContent = "🔀 行動順序已重新隨機打散！";
  renderScoreBar();
  updateCoordinates();
  saveSnapshot();
}

// 10. 戰報紀錄與 CSV 下載
function addHistoryLog(target, detail) {
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;
  gameHistory.push({ time: timeStr, target, detail });
}

function openHistory() {
  historyNoticeMsg?.classList.add("hidden");
  const tbody = historyTable.querySelector("tbody");
  tbody.innerHTML = gameHistory
    .map(h => `<tr><td>${escapeHtml(h.time)}</td><td><b>${escapeHtml(h.target)}</b></td><td>${escapeHtml(h.detail)}</td></tr>`)
    .join("") || '<tr><td colspan="3" style="text-align:center;">尚無戰報紀錄</td></tr>';
  openModal(historyModal);
}

function escapeHtml(text) {
  return String(text || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function exportHistoryCSV() {
  if (gameHistory.length === 0) {
    historyNoticeMsg.textContent = "ℹ️ 目前尚無戰報紀錄可供下載。";
    historyNoticeMsg.classList.remove("hidden");
    return;
  }
  historyNoticeMsg?.classList.add("hidden");
  let csv = "\uFEFF時間,行動隊伍/對象,詳細戰報內容\n";
  gameHistory.forEach(h => {
    csv += `${h.time},"${String(h.target).replace(/"/g, '""')}","${String(h.detail).replace(/"/g, '""')}"\n`;
  });
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `動物城大富翁戰報_${Date.now()}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}

// 11. 教師一鍵凍結與設定
function toggleTeacherFreeze() {
  isTeacherFrozen = !isTeacherFrozen;
  if (isTeacherFrozen) {
    openModal(teacherFreezeModal);
  } else {
    closeModal(teacherFreezeModal);
  }
}

function openSettings() {
  settingsErrorMsg?.classList.add("hidden");
  selectGameMode.value = gameMode;
  selectTeamCount.value = String(activeTeamCount);
  openModal(settingsModal);
}

function saveSettings() {
  gameMode = selectGameMode.value;
  activeTeamCount = parseInt(selectTeamCount.value, 10) || 4;
  closeModal(settingsModal);
  initTeamsAndBoard();
  diceResultBanner.textContent = "⚙️ 已套用新設定，開始全新戰局！";
}

function showSettingsNotice(msg, isError = false) {
  if (!settingsErrorMsg) return;
  settingsErrorMsg.textContent = msg;
  settingsErrorMsg.style.background = isError ? "#fef2f2" : "#f0fdf4";
  settingsErrorMsg.style.borderColor = isError ? "#fca5a5" : "#86efac";
  settingsErrorMsg.style.color = isError ? "#991b1b" : "#166534";
  settingsErrorMsg.classList.remove("hidden");
}

function handleFileUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const lower = file.name.toLowerCase();

  if (lower.endsWith(".csv") || lower.endsWith(".txt")) {
    const reader = new FileReader();
    reader.onload = (evt) => {
      inputStudents.value = String(evt.target.result || "").trim();
      showSettingsNotice(`✅ 已成功匯入文字名單：${file.name}`);
    };
    reader.readAsText(file, "UTF-8");
    return;
  }

  if (typeof XLSX === "undefined") {
    showSettingsNotice("⚠️ Excel 解析元件尚未載入，請改匯入 CSV / TXT 名單或稍後再試。", true);
    return;
  }

  const reader = new FileReader();
  reader.onload = (evt) => {
    try {
      const workbook = XLSX.read(evt.target.result, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json(sheet, { header: 1 });
      const list = json.filter(row => row && row.length > 0).map(row => row.join(",")).join("\n");
      inputStudents.value = list;
      showSettingsNotice(`✅ 已成功匯入 Excel 名單：${file.name}`);
    } catch (err) {
      showSettingsNotice("⚠️ 匯入失敗，請確認檔案格式為正確的 .xlsx / .xls！", true);
    }
  };
  reader.readAsArrayBuffer(file);
}

// 12. LocalStorage 快照機制（教師預覽模式嚴禁讀寫）
function saveSnapshot() {
  if (isTeacherPreview) return;
  try {
    const snapshot = {
      gameMode,
      activeTeamCount,
      currentTurnIndex,
      selectedUnit: selectUnit.value || "",
      teams,
      cellOwners,
      usedBuildingNames: Array.from(usedBuildingNames),
      gameHistory,
      time: Date.now()
    };
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch (e) {}
}

function checkSnapshotOnLoad() {
  if (isTeacherPreview) return;
  const raw = localStorage.getItem(SNAPSHOT_KEY);
  if (!raw) return;
  try {
    const snap = JSON.parse(raw);
    if (snap && Array.isArray(snap.teams) && snap.teams.length > 0) {
      openModal(snapshotModal);
    }
  } catch (e) {}
}

async function restoreSnapshot() {
  closeModal(snapshotModal);
  const raw = localStorage.getItem(SNAPSHOT_KEY);
  if (!raw) return;
  try {
    const snap = JSON.parse(raw);
    gameMode = snap.gameMode || "group";
    activeTeamCount = snap.activeTeamCount || 4;
    currentTurnIndex = Math.min(snap.currentTurnIndex || 0, Math.max(0, (snap.teams || []).length - 1));
    teams = (snap.teams || []).map(t => ({
      consecutiveWrongCount: 0,
      shields: 0,
      takeoverShield: false,
      doubleScore: false,
      doublePenalty: false,
      skipTurns: 0,
      freeBuild: false,
      ...t
    }));
    cellOwners = snap.cellOwners || {};
    usedBuildingNames = new Set(snap.usedBuildingNames || []);
    gameHistory = snap.gameHistory || [];

    if (!isUnitDispatchLocked && snap.selectedUnit) {
      applySelectUnitValue(snap.selectedUnit);
      await prepareSelectedUnit();
    }

    renderScoreBar();
    generateBoardGrid();
    addHistoryLog("系統", "🔄 已成功恢復上一局進度與所有生態領地！");
    diceResultBanner.textContent = "🔄 已恢復上一局戰局，請繼續挑戰！";
  } catch (err) {
    console.warn("快照恢復失敗:", err);
  }
}

function openModal(el) { if (el) el.classList.remove("hidden"); }
function closeModal(el) { if (el) el.classList.add("hidden"); }

function triggerMonopolyScoreSubmit() {
  clearInterval(countdownTimer);
  closeAllGameModals();

  if (typeof showScoreSubmitModal === "function") {
    const sorted = [...teams].sort(
      (a, b) => ((b.score || 0) + (b.buildingsCount || 0) * 200) - ((a.score || 0) + (a.buildingsCount || 0) * 200)
    );
    const top = sorted[0] || teams[0];
    const topVal = top ? ((top.score || 0) + (top.buildingsCount || 0) * 200) : 600;
    showScoreSubmitModal({
      gameTitle: "動物城生物大富翁",
      score: topVal,
      scoreDisplay: `${top ? top.name : "隊伍"}：${topVal} 分 (${top ? (top.buildingsCount || 0) : 0} 棟生態建築)`,
      groupMode: gameMode === "group",
      duration: "小組競賽領地戰"
    });
  }
}

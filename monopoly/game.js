/**
 * 動物方城市生物大富翁 (Zootopia Bio-Monopoly) — Eco-City V6.0
 * 1. 按需載入單一單元題庫（10s AbortController 逾時 + 併發去重快取）
 * 2. 完整四分頁教師後台：16 款動物自由配 / 機會命運自訂與刺激翻盤包 / 題目匯總匯入 / 一鍵含設定 #cfg QR 派卷
 * 3. 智慧關鍵字命運引擎：地產稅、龍捲風瞬移、遣返總站、碳費賠償、50/50 輪盤、生死突擊考、互換位置、加減金幣
 * 4. 教師預覽直接顯示後台按鈕；學生端預設隱藏並以 **** 密碼鎖保護
 * 5. 與 score-submit-modal.js 外殼生命週期解耦，零原生 alert / confirm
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
const TEACHER_CFG_KEY = "monopoly_teacher_cfg_v6";
const PROD_BASE_URL = "https://zeroseven-hue.github.io/bio-games/monopoly/index.html";
const BOARD_SIZE = 32; // 10x8 棋盤外圍共 32 格 (四角為 0, 9, 16, 25)
const CORNER_START = 0;
const CORNER_CHANCE = 16;
const CORNER_DESTINY = [9, 25];
const BUILD_COST = 100;
const TAKEOVER_COST = 150;
const WRONG_PENALTY = 10;

// 16 款動物角色池（可自由指派給任意隊伍）
const ANIMAL_POOL = [
  { key: "rabbit",   icon: "🐰", defaultName: "茱蒂兔兔隊",     color: "#0284c7" },
  { key: "fox",      icon: "🦊", defaultName: "尼克狐狸隊",     color: "#ea580c" },
  { key: "sloth",    icon: "🦥", defaultName: "快快樹懶隊",     color: "#b58405" },
  { key: "bison",    icon: "🦬", defaultName: "蠻牛局長隊",     color: "#16a34a" },
  { key: "lion",     icon: "🦁", defaultName: "獅丁市長隊",     color: "#dc2626" },
  { key: "leopard",  icon: "🐆", defaultName: "洪金豹警官隊",   color: "#c26d04" },
  { key: "wolf",     icon: "🐺", defaultName: "狼群警衛隊",     color: "#475569" },
  { key: "alpaca",   icon: "🦙", defaultName: "羊駝探險隊",     color: "#7e22ce" },
  { key: "panda",    icon: "🐼", defaultName: "功夫貓熊隊",     color: "#0f766e" },
  { key: "koala",    icon: "🐨", defaultName: "尤加利無尾熊隊", color: "#4f46e5" },
  { key: "tiger",    icon: "🐯", defaultName: "叢林猛虎隊",     color: "#d97706" },
  { key: "frog",     icon: "🐸", defaultName: "雨林樹蛙隊",     color: "#15803d" },
  { key: "owl",      icon: "🦉", defaultName: "博學貓頭鷹隊",   color: "#6d28d9" },
  { key: "penguin",  icon: "🐧", defaultName: "極地企鵝隊",     color: "#0369a1" },
  { key: "otter",    icon: "🦦", defaultName: "海獺水手隊",     color: "#0891b2" },
  { key: "trex",     icon: "🦖", defaultName: "遠古暴龍隊",     color: "#be123c" }
];

// 5 大自然生態區樣式輪替
const BIOME_STYLES = [
  { cls: "biome-forest",  icon: "🌿", label: "森林區" },
  { cls: "biome-wetland", icon: "💧", label: "濕地區" },
  { cls: "biome-meadow",  icon: "🌱", label: "草澤區" },
  { cls: "biome-savanna", icon: "☀️", label: "莽原區" },
  { cls: "biome-alpine",  icon: "🌳", label: "林地保護" }
];

// 預設閃亮機會卡（18 張）
const DEFAULT_CHANCE_CARDS = [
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

// 預設驚奇命運卡（18 張）
const DEFAULT_DESTINY_CARDS = [
  "🏛️ 【生態地產維護稅】每擁有 1 棟領地需繳交 25 金幣維護費！（無房免繳）",
  "🌪️ 【龍捲風突襲】遭遇強烈龍捲風，棋子將隨機降落到其他生態區！",
  "🚑 【遣返動物城總站】實驗室緊急召回，直接送回 Zootopia 總站！（不領起點獎金）",
  "🎁 【劫富濟貧紅包】生態共好基金啟動，撥出 30 金幣贈送給目前分數最低的隊伍！",
  "💸 【碳費賠償各隊】碳排超標！向每一支其他隊伍各賠償 10 金幣！",
  "🐺 【棲地位置大風吹】狼群遷徙，全隊與最後一名隊伍互換棋盤位置！",
  "🎰 【突變命運輪盤】50% 良性突變（+40 金幣）／50% 惡性突變（-30 金幣），立刻開獎！",
  "🔥 【天擇生死突擊考】立刻挑戰高倍賭注題：答對 +80 金幣，答錯扣 30 金幣！",
  "🐛 【有房除蟲／無房補助】已建立領地隊伍扣 35 金幣除蟲費；尚無領地者獲補助 +20 金幣！",
  "🦖 【暴龍追擊】快逃啊！全隊驚險倒退 3 格！",
  "❄️ 【極端氣候】遭遇突發暴風雪侵襲，全隊暫停一輪！",
  "🐚 【外來種入侵】遭遇福壽螺入侵，領地維護費扣除 10 金幣！",
  "🌧️ 【酸雨打擊】植被受損，支付 10 金幣植被修復費！",
  "🌊 【優養化打擊】池塘水質缺氧，扣除 15 金幣水質淨化費！",
  "🦠 【病原體蔓延】全隊進入防護隔離狀態，暫停一輪！",
  "🦟 【病媒蚊叮咬】遭遇登革熱病媒蚊叮咬，體力下降退後 1 格！",
  "🥀 【酵素失活】環境溫度過高！本隊下次答錯扣分加倍（-20 金幣）！",
  "🪸 【珊瑚白化】海水升溫危機！請全隊說出一項節能減碳的日常具體作法！"
];

// 推薦包 1：大富翁刺激翻盤命運包
const DRAMATIC_DESTINY_PACK = [
  "🏛️ 【生態地產維護稅】領先者小心！每擁有 1 棟領地需繳交 25 金幣維護費！",
  "🏛️ 【生態保育累進稅】建築越多責任越大，每棟領地繳交 30 金幣保育費！",
  "🌪️ 【龍捲風突襲】全城警報！棋子將被吹起並隨機降落到任一格子！",
  "🚑 【遣返動物城總站】突發停班！立刻送回 Zootopia 總站（不領起點獎金）！",
  "🎁 【劫富濟貧公益紅包】強制撥出 30 金幣贊助目前分數最低的弱勢隊伍！",
  "💸 【碳費賠償各隊】碳足跡超標！向每一支其他隊伍各賠償 10 金幣！",
  "🐺 【棲地位置大風吹】大地震移位！與最後一名隊伍互換棋盤位置！",
  "🎰 【突變命運輪盤】50% 良性突變（+40 金幣）／50% 惡性突變（-30 金幣），立刻開獎！",
  "🔥 【天擇生死突擊考】加碼突擊考！答對狂賺 +80 金幣，答錯重扣 30 金幣！",
  "🐛 【有房除蟲／無房補助】已建立領地隊伍扣 35 金幣除蟲；尚無領地者領補助 +20 金幣！",
  "🦖 【暴龍追擊】後方出現暴龍！全隊火速倒退 3 格！",
  "🥀 【酵素失活】高溫警戒！本隊下次答錯扣分加倍（-20 金幣）！"
];

// 推薦包 2：課堂爆笑破冰互動卡
const ICEBREAKER_CARDS_PACK = [
  "🦥 【樹懶慢動作】下一題必須用樹懶超慢動作唸出選項再作答！",
  "🤝 【神隊友救援】可以指名全班任一位同學當神隊友給你一個關鍵字提示！",
  "🎙️ 【浮誇新聞主播】派一位組員用新聞主播語氣播報一句生物名詞！",
  "🦅 【老鷹展翅】全隊起立擺出老鷹展翅動作 3 秒才能繼續前進！",
  "🎭 【比手畫腳】由組員比出一種生物的動作，全班猜中就能過關！"
];

// 內建／推薦包卡牌總表（派卷 #cfg 編碼時自動以短整數索引取代長中文字串，大幅縮短 QR 網址）
const BUILTIN_CARD_CATALOG = Array.from(new Set([
  ...DEFAULT_CHANCE_CARDS,
  ...DEFAULT_DESTINY_CARDS,
  ...DRAMATIC_DESTINY_PACK,
  ...ICEBREAKER_CARDS_PACK
]));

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
const isAdminParam = urlParams.get("admin") === "1" || urlParams.get("teacher") === "1";
const hasHashConfig = (window.location.hash || "").includes("cfg=");
let isTeacherPreview = urlParams.get("preview") === "teacher" && urlParams.get("student") !== "1";
let isUnitDispatchLocked = !isTeacherPreview && (hasDispatchUnit || hasHashConfig);
let isShellReady = isTeacherPreview;
let isTeacherUnlocked = isTeacherPreview || isAdminParam;

// 教師自訂設定（即時狀態）
let chanceCards = [...DEFAULT_CHANCE_CARDS];
let destinyCards = [...DEFAULT_DESTINY_CARDS];
let customQMode = "shared"; // "shared" | "merge" | "custom"
let customQuestions = [];
let customQuestionsRaw = "";
let timerSeconds = 30; // 0 代表不限時
let selectedTeamConfigs = ANIMAL_POOL.slice(0, 4).map(a => ({ animalKey: a.key, name: a.defaultName }));
let activeCfgSignature = "";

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
let questionPoolByKey = {};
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
let isHighStakesQuiz = false;
let isNoBuildMoveTurn = false;
let isCurrentQuizAnsweredCorrectly = false;
let grantExtraTurn = false;
let highlightUnitAfterChance = false;
let pendingDestinyAction = null; // { type: 'back' | 'teleport' | 'home' | 'highStakesQuiz', steps?: number }
let studentRoster = [];
let pendingDialogResolver = null;
let snapshotCheckedAfterStart = false;
let settingsDraftTeamSlots = [];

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
const btnSettings = document.getElementById("btnSettings");
const btnDispatch = document.getElementById("btnDispatch");
const btnSubmitScore = document.getElementById("btnSubmitScore");
const btnSubmitFromHistory = document.getElementById("btnSubmitFromHistory");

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
const destinyIcon = document.getElementById("destinyIcon");
const destinyTitle = document.getElementById("destinyTitle");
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

// 4-Tab Settings Modal DOM
const settingsModal = document.getElementById("settingsModal");
const btnSettingsCloseX = document.getElementById("btnSettingsCloseX");
const selectGameMode = document.getElementById("selectGameMode");
const selectTimerSeconds = document.getElementById("selectTimerSeconds");
const selectTeamCount = document.getElementById("selectTeamCount");
const btnRandomizeAnimals = document.getElementById("btnRandomizeAnimals");
const teamSlotsGrid = document.getElementById("teamSlotsGrid");
const soloRosterSection = document.getElementById("soloRosterSection");
const fileInput = document.getElementById("fileInput");
const settingsErrorMsg = document.getElementById("settingsErrorMsg");
const inputStudents = document.getElementById("inputStudents");

const btnApplyDramaticPack = document.getElementById("btnApplyDramaticPack");
const btnAppendIcebreakerPack = document.getElementById("btnAppendIcebreakerPack");
const btnResetDefaultDecks = document.getElementById("btnResetDefaultDecks");
const inputChanceCards = document.getElementById("inputChanceCards");
const inputDestinyCards = document.getElementById("inputDestinyCards");
const chanceCountBadge = document.getElementById("chanceCountBadge");
const destinyCountBadge = document.getElementById("destinyCountBadge");

const selectCustomQMode = document.getElementById("selectCustomQMode");
const customQuizFileInput = document.getElementById("customQuizFileInput");
const customQuizFileMsg = document.getElementById("customQuizFileMsg");
const btnDownloadQuizTemplate = document.getElementById("btnDownloadQuizTemplate");
const inputCustomQuestions = document.getElementById("inputCustomQuestions");
const customQuizParseStatus = document.getElementById("customQuizParseStatus");

const dispatchSummaryBox = document.getElementById("dispatchSummaryBox");
const dispatchQrcode = document.getElementById("dispatchQrcode");
const dispatchQrHint = document.getElementById("dispatchQrHint");
const dispatchUrlInput = document.getElementById("dispatchUrlInput");
const btnCopyDispatchUrl = document.getElementById("btnCopyDispatchUrl");
const dispatchNoticeMsg = document.getElementById("dispatchNoticeMsg");
const btnRefreshDispatchQR = document.getElementById("btnRefreshDispatchQR");
const btnOpenStudentPreview = document.getElementById("btnOpenStudentPreview");

const btnCloseSettings = document.getElementById("btnCloseSettings");
const btnSaveAndDispatch = document.getElementById("btnSaveAndDispatch");
const btnSaveSettings = document.getElementById("btnSaveSettings");

// History / Freeze / Snapshot / Dialog / PIN DOM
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

const teacherPinModal = document.getElementById("teacherPinModal");
const teacherPinInput = document.getElementById("teacherPinInput");
const teacherPinError = document.getElementById("teacherPinError");
const btnPinCancel = document.getElementById("btnPinCancel");
const btnPinSubmit = document.getElementById("btnPinSubmit");

// ========== 輔助工具：動物查找 / 編碼壓縮 / 題目解析 ==========

function getAnimalByKey(key) {
  return ANIMAL_POOL.find(a => a.key === key) || ANIMAL_POOL[0];
}

function bytesToBase64Url(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function base64UrlToBytes(str) {
  const b64 = str.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function encodeTeacherConfigToHash(cfgObj) {
  const jsonStr = JSON.stringify(cfgObj);
  const utf8 = new TextEncoder().encode(jsonStr);
  if (typeof CompressionStream === "function") {
    try {
      const cs = new CompressionStream("deflate-raw");
      const writer = cs.writable.getWriter();
      writer.write(utf8);
      writer.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      return "z." + bytesToBase64Url(new Uint8Array(buf));
    } catch (_) {}
  }
  return "u." + bytesToBase64Url(utf8);
}

async function decodeTeacherConfigFromHash(hashStr) {
  const rawHash = String(hashStr || "");
  const m = rawHash.match(/cfg=([^&]+)/);
  if (!m) return null;
  const payload = decodeURIComponent(m[1]);
  try {
    let bytes;
    if (payload.startsWith("z.")) {
      if (typeof DecompressionStream !== "function") return null;
      const compressed = base64UrlToBytes(payload.slice(2));
      const ds = new DecompressionStream("deflate-raw");
      const writer = ds.writable.getWriter();
      writer.write(compressed);
      writer.close();
      const buf = await new Response(ds.readable).arrayBuffer();
      bytes = new Uint8Array(buf);
    } else if (payload.startsWith("u.")) {
      bytes = base64UrlToBytes(payload.slice(2));
    } else {
      return null;
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch (err) {
    console.warn("派卷設定解碼失敗:", err);
    return null;
  }
}

function arraysEqual(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function parseAnswerIndex(rawAns) {
  const s = String(rawAns ?? "").trim().toUpperCase().replace(/[()（）.\s]/g, "");
  const map = {
    A: 0, B: 1, C: 2, D: 3,
    "1": 0, "2": 1, "3": 2, "4": 3,
    "①": 0, "②": 1, "③": 2, "④": 3,
    "甲": 0, "乙": 1, "丙": 2, "丁": 3
  };
  return Object.prototype.hasOwnProperty.call(map, s) ? map[s] : -1;
}

function splitDelimitedRow(line, delimiter) {
  if (delimiter !== ",") return line.split(delimiter).map(s => s.trim());
  const out = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function parseCustomQuestionsText(rawText) {
  const text = String(rawText || "").trim();
  if (!text) return { questions: [], errors: [] };

  // 支援直接貼上 JSON 陣列
  if (text.startsWith("[") || text.startsWith("{")) {
    try {
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : (parsed.questions || []);
      const questions = [];
      const errors = [];
      list.forEach((item, idx) => {
        const q = String(item.question || "").trim();
        const opts = Array.isArray(item.options) ? item.options.map(o => String(o).trim()) : [];
        const ans = typeof item.answer === "number" ? item.answer : parseAnswerIndex(item.answer);
        if (q && opts.length >= 2 && ans >= 0 && ans < opts.length) {
          questions.push({
            id: `custom_${idx + 1}`,
            question: q,
            options: opts,
            answer: ans,
            explanation: String(item.explanation || "").trim()
          });
        } else {
          errors.push(idx + 1);
        }
      });
      return { questions, errors };
    } catch (_) {
      return { questions: [], errors: ["JSON格式錯誤"] };
    }
  }

  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const questions = [];
  const errors = [];

  lines.forEach((line, idx) => {
    // 略過 CSV 標題列
    if (idx === 0 && /^(題目|題幹|question)/i.test(line)) return;
    const delim = line.includes("\t") ? "\t" : (line.includes("|") ? "|" : (line.includes("｜") ? "｜" : ","));
    const cols = splitDelimitedRow(line, delim);
    if (cols.length < 6) {
      errors.push(idx + 1);
      return;
    }
    const q = cols[0];
    const opts = cols.slice(1, 5).filter(o => o !== "");
    const ans = parseAnswerIndex(cols[5]);
    const exp = cols.slice(6).join(" ").trim();
    if (!q || opts.length < 2 || ans < 0 || ans >= opts.length) {
      errors.push(idx + 1);
      return;
    }
    questions.push({
      id: `custom_${questions.length + 1}`,
      question: q,
      options: opts,
      answer: ans,
      explanation: exp
    });
  });

  return { questions, errors };
}

function serializeQuestionsToText(qList) {
  return (qList || []).map(q => {
    const ansLetter = ["A", "B", "C", "D"][q.answer] || "A";
    const opts = [0, 1, 2, 3].map(i => q.options[i] || "");
    const parts = [q.question, ...opts, ansLetter];
    if (q.explanation) parts.push(q.explanation);
    return parts.join(" | ");
  }).join("\n");
}

function normalizeConfigObject(raw) {
  const mode = raw.m === "solo" || raw.gameMode === "solo" ? "solo" : "group";
  const count = Math.min(8, Math.max(2, parseInt(raw.n ?? raw.activeTeamCount ?? 4, 10) || 4));
  const tSec = [0, 30, 45, 60].includes(Number(raw.ts ?? raw.timerSeconds))
    ? Number(raw.ts ?? raw.timerSeconds)
    : 30;
  const rawTeams = raw.t || raw.teamConfigs || [];
  const teamConfigs = [];
  for (let i = 0; i < count; i++) {
    const item = rawTeams[i];
    if (item) {
      const key = item.k || item.animalKey || ANIMAL_POOL[i % ANIMAL_POOL.length].key;
      const animal = getAnimalByKey(key);
      const name = String(item.n || item.name || animal.defaultName).trim() || animal.defaultName;
      teamConfigs.push({ animalKey: animal.key, name });
    } else {
      const animal = ANIMAL_POOL[i % ANIMAL_POOL.length];
      teamConfigs.push({ animalKey: animal.key, name: animal.defaultName });
    }
  }

  const decodeCardItem = (item) => {
    if (typeof item === "number" && Number.isInteger(item) && BUILTIN_CARD_CATALOG[item]) {
      return BUILTIN_CARD_CATALOG[item];
    }
    return String(item).trim();
  };
  const cCards = Array.isArray(raw.c) && raw.c.length > 0
    ? raw.c.map(decodeCardItem).filter(Boolean)
    : (Array.isArray(raw.chanceCards) && raw.chanceCards.length > 0 ? raw.chanceCards : [...DEFAULT_CHANCE_CARDS]);
  const dCards = Array.isArray(raw.d) && raw.d.length > 0
    ? raw.d.map(decodeCardItem).filter(Boolean)
    : (Array.isArray(raw.destinyCards) && raw.destinyCards.length > 0 ? raw.destinyCards : [...DEFAULT_DESTINY_CARDS]);

  const qm = ["shared", "merge", "custom"].includes(raw.qm || raw.customQMode) ? (raw.qm || raw.customQMode) : "shared";
  const rawQs = Array.isArray(raw.q) ? raw.q : (Array.isArray(raw.customQuestions) ? raw.customQuestions : []);
  const cq = rawQs.map((item, idx) => {
    if (Array.isArray(item)) {
      return {
        id: `custom_${idx + 1}`,
        question: String(item[0] || ""),
        options: Array.isArray(item[1]) ? item[1].map(String) : [],
        answer: Number(item[2]) || 0,
        explanation: String(item[3] || "")
      };
    }
    return {
      id: `custom_${idx + 1}`,
      question: String(item.question || ""),
      options: Array.isArray(item.options) ? item.options.map(String) : [],
      answer: Number(item.answer) || 0,
      explanation: String(item.explanation || "")
    };
  }).filter(q => q.question && q.options.length >= 2);

  const fallbackUnit = typeof urlParams !== "undefined" ? (urlParams.get("unit") || urlParams.get("file") || "") : "";
  return {
    gameMode: mode,
    activeTeamCount: count,
    timerSeconds: tSec,
    unit: String(raw.u || raw.unit || fallbackUnit),
    teamConfigs,
    chanceCards: cCards,
    destinyCards: dCards,
    customQMode: (qm !== "shared" && cq.length === 0) ? "shared" : qm,
    customQuestions: cq,
    rosterText: String(raw.rosterText || "")
  };
}

function encodeCardsCompact(cards) {
  return cards.map(text => {
    const idx = BUILTIN_CARD_CATALOG.indexOf(text);
    return idx >= 0 ? idx : text;
  });
}

function buildCompactShareConfig(cfg, omitUnit = false) {
  const compact = {
    v: 7,
    m: cfg.gameMode,
    n: cfg.activeTeamCount,
    ts: cfg.timerSeconds,
    t: cfg.teamConfigs.map(tc => ({ k: tc.animalKey, n: tc.name }))
  };
  if (!omitUnit && cfg.unit) compact.u = cfg.unit;
  if (!arraysEqual(cfg.chanceCards, DEFAULT_CHANCE_CARDS)) compact.c = encodeCardsCompact(cfg.chanceCards);
  if (!arraysEqual(cfg.destinyCards, DEFAULT_DESTINY_CARDS)) compact.d = encodeCardsCompact(cfg.destinyCards);
  if (cfg.customQMode !== "shared" && cfg.customQuestions.length > 0) {
    compact.qm = cfg.customQMode;
    compact.q = cfg.customQuestions.map(q => [q.question, q.options, q.answer, q.explanation || ""]);
  }
  return compact;
}

function applyNormalizedConfig(cfg) {
  gameMode = cfg.gameMode;
  activeTeamCount = cfg.activeTeamCount;
  timerSeconds = cfg.timerSeconds;
  timerEnabled = timerSeconds > 0;
  btnTimer.textContent = timerEnabled ? "⏱️" : "⏳";
  selectedTeamConfigs = cfg.teamConfigs.map(tc => ({ ...tc }));
  chanceCards = [...cfg.chanceCards];
  destinyCards = [...cfg.destinyCards];
  customQMode = cfg.customQMode;
  customQuestions = cfg.customQuestions.map(q => ({ ...q }));
  customQuestionsRaw = serializeQuestionsToText(customQuestions);
  if (cfg.rosterText && inputStudents) inputStudents.value = cfg.rosterText;
  activeCfgSignature = JSON.stringify(buildCompactShareConfig(cfg));
  questionPoolByKey = {};
}

function getCurrentConfigSnapshot() {
  const unitVal = customQMode === "custom" ? "CUSTOM_ONLY" : (selectUnit.value || DEFAULT_FAST_UNIT_FILE);
  return {
    gameMode,
    activeTeamCount,
    timerSeconds,
    unit: unitVal,
    teamConfigs: selectedTeamConfigs.slice(0, activeTeamCount).map(tc => ({ ...tc })),
    chanceCards: [...chanceCards],
    destinyCards: [...destinyCards],
    customQMode,
    customQuestions: customQuestions.map(q => ({ ...q })),
    rosterText: inputStudents ? inputStudents.value : ""
  };
}

function saveTeacherConfigLocal(cfg) {
  try {
    localStorage.setItem(TEACHER_CFG_KEY, JSON.stringify(cfg));
  } catch (_) {}
}

function loadTeacherConfigLocal() {
  try {
    const raw = localStorage.getItem(TEACHER_CFG_KEY);
    if (!raw) return null;
    return normalizeConfigObject(JSON.parse(raw));
  } catch (_) {
    return null;
  }
}

function setTeacherButtonsVisible(visible) {
  document.querySelectorAll(".teacher-only").forEach(el => {
    el.classList.toggle("hidden", !visible);
  });
}

// 供 score-submit-modal.js 登入完成後呼叫
window.startGame = async function () {
  isShellReady = true;
  if (typeof window.BioGameSuite?.isTeacherPreview === "function") {
    isTeacherPreview = window.BioGameSuite.isTeacherPreview();
    isUnitDispatchLocked = !isTeacherPreview && (hasDispatchUnit || hasHashConfig);
    if (isTeacherPreview) {
      isTeacherUnlocked = true;
      setTeacherButtonsVisible(true);
    }
  }
  const student = window.BioGameSuite?.getStudent?.();
  if (!hasHashConfig && student?.unit && student.unit !== "FAST_DEFAULT" && customQMode !== "custom") {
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
    isUnitDispatchLocked = !isTeacherPreview && (hasDispatchUnit || hasHashConfig);
    if (isTeacherPreview) {
      isShellReady = true;
      isTeacherUnlocked = true;
    }
  }

  // 1. 優先讀取網址 #cfg=（學生掃碼跨平板接收老師設定）；否則在教師端載入本機記憶設定
  let appliedUnitOverride = "";
  if (hasHashConfig) {
    const rawHashCfg = await decodeTeacherConfigFromHash(window.location.hash);
    if (rawHashCfg) {
      const normalized = normalizeConfigObject(rawHashCfg);
      applyNormalizedConfig(normalized);
      appliedUnitOverride = normalized.unit || "";
    }
  } else if (isTeacherUnlocked) {
    const localCfg = loadTeacherConfigLocal();
    if (localCfg) {
      applyNormalizedConfig(localCfg);
      appliedUnitOverride = localCfg.unit || "";
    }
  }

  setTeacherButtonsVisible(isTeacherUnlocked);
  initEventListeners();
  initTeamsAndBoard();
  await loadManifestAndUnits(appliedUnitOverride);

  if (isTeacherPreview) {
    setTimeout(updateCoordinates, 120);
  }
});

// Eco-City 主題通用通知 / 確認彈窗
function openThemeDialog({ icon = "🌿", title = "系統提示", message = "", confirmText = "確定", cancelText = "", showCancel = false }) {
  return new Promise((resolve) => {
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
    buildModal, settingsModal, historyModal, teacherFreezeModal, snapshotModal, teacherPinModal
  ].forEach(m => { if (m) closeModal(m); });
  closeThemeDialog(false);
}

// ========== 1. 事件監聽 ==========
function initEventListeners() {
  document.addEventListener("click", unlockAudioContext, { once: true });
  document.addEventListener("touchstart", unlockAudioContext, { once: true });

  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA") {
      if (e.key === "Enter" && e.target === teacherPinInput) submitTeacherPin();
      return;
    }
    if (!isShellReady) return;
    if (e.key === "t" || e.key === "T") {
      if (isTeacherUnlocked) {
        const isCurrentlyHidden = btnSettings?.classList.contains("hidden");
        setTeacherButtonsVisible(isCurrentlyHidden);
      } else {
        openTeacherPinModal();
      }
    } else if (e.code === "Space") {
      e.preventDefault();
      toggleTeacherFreeze();
    }
  });

  window.addEventListener("resize", () => setTimeout(updateCoordinates, 150));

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

  btnHistory?.addEventListener("click", openHistory);
  btnSettings?.addEventListener("click", () => openSettings("teams"));
  btnDispatch?.addEventListener("click", () => {
    openSettings("dispatch");
    refreshDispatchPreviewFromForm();
  });
  btnSubmitScore?.addEventListener("click", triggerMonopolyScoreSubmit);
  btnSubmitFromHistory?.addEventListener("click", triggerMonopolyScoreSubmit);

  // Settings Modal Controls
  btnSettingsCloseX?.addEventListener("click", () => closeModal(settingsModal));
  btnCloseSettings?.addEventListener("click", () => closeModal(settingsModal));
  btnSaveSettings?.addEventListener("click", () => saveSettings(false));
  btnSaveAndDispatch?.addEventListener("click", () => saveSettings(true));
  btnRefreshDispatchQR?.addEventListener("click", () => saveSettings(true));

  document.querySelectorAll(".settings-tab-btn").forEach(btn => {
    btn.addEventListener("click", () => switchSettingsTab(btn.dataset.tab));
  });

  selectGameMode?.addEventListener("change", () => {
    soloRosterSection?.classList.toggle("hidden", selectGameMode.value !== "solo");
  });

  selectTeamCount?.addEventListener("change", () => {
    const target = parseInt(selectTeamCount.value, 10) || 4;
    ensureDraftTeamSlots(target);
    renderTeamSlotEditors();
  });

  btnRandomizeAnimals?.addEventListener("click", randomizeDraftAnimals);
  fileInput?.addEventListener("change", handleRosterFileUpload);

  // Cards Tab Controls
  btnApplyDramaticPack?.addEventListener("click", () => {
    inputDestinyCards.value = DRAMATIC_DESTINY_PACK.join("\n");
    updateDeckCountBadges();
  });
  btnAppendIcebreakerPack?.addEventListener("click", () => {
    const existing = inputDestinyCards.value.trim().split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const merged = [...existing];
    ICEBREAKER_CARDS_PACK.forEach(c => { if (!merged.includes(c)) merged.push(c); });
    inputDestinyCards.value = merged.join("\n");
    updateDeckCountBadges();
  });
  btnResetDefaultDecks?.addEventListener("click", () => {
    inputChanceCards.value = DEFAULT_CHANCE_CARDS.join("\n");
    inputDestinyCards.value = DEFAULT_DESTINY_CARDS.join("\n");
    updateDeckCountBadges();
  });
  inputChanceCards?.addEventListener("input", updateDeckCountBadges);
  inputDestinyCards?.addEventListener("input", updateDeckCountBadges);

  // Custom Quiz Tab Controls
  inputCustomQuestions?.addEventListener("input", updateCustomQuizParseStatus);
  customQuizFileInput?.addEventListener("change", handleCustomQuizFileUpload);
  btnDownloadQuizTemplate?.addEventListener("click", downloadCustomQuizTemplate);

  // Dispatch Tab Controls
  btnCopyDispatchUrl?.addEventListener("click", copyDispatchUrl);

  // PIN Lock Modal Controls
  btnPinCancel?.addEventListener("click", () => closeModal(teacherPinModal));
  btnPinSubmit?.addEventListener("click", submitTeacherPin);

  // Dialog Modal
  btnDialogConfirm.addEventListener("click", () => closeThemeDialog(true));
  btnDialogCancel.addEventListener("click", () => closeThemeDialog(false));

  // Chance Close
  btnCloseChance.addEventListener("click", () => {
    closeModal(chanceModal);
    const txt = chanceDesc.textContent || "";
    const curTeam = teams[currentTurnIndex];
    const fwdMatch = txt.match(/(?:向前|前進)[^\d]*(\d+)\s*格/);
    if (fwdMatch) {
      const steps = Math.min(8, Math.max(1, parseInt(fwdMatch[1], 10)));
      startJumping(steps, true, true);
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

  // Destiny Close (支援倒退 N 格、龍捲風隨機瞬移、遣返總站、生死突擊考)
  btnCloseDestiny.addEventListener("click", () => {
    closeModal(destinyModal);
    const action = pendingDestinyAction;
    pendingDestinyAction = null;
    const curTeam = teams[currentTurnIndex];

    if (action?.type === "back") {
      startBackwardJumping(action.steps || 1, true);
    } else if (action?.type === "teleport" && curTeam) {
      const targetPos = Math.floor(Math.random() * (BOARD_SIZE - 1)) + 1;
      curTeam.pos = targetPos;
      highlightCell(targetPos, curTeam.color);
      hopToken(curTeam);
      addHistoryLog(curTeam.name, `🌪️ 龍捲風吹送！瞬移降落至第 ${targetPos + 1} 格！`);
      diceResultBanner.textContent = `🌪️ 【${curTeam.name}】被龍捲風吹到第 ${targetPos + 1} 格！`;
      endTurn();
    } else if (action?.type === "home" && curTeam) {
      curTeam.pos = CORNER_START;
      highlightCell(CORNER_START, curTeam.color);
      hopToken(curTeam);
      addHistoryLog(curTeam.name, "🚑 緊急召回 Zootopia 總站（不領起點獎金）");
      diceResultBanner.textContent = `🚑 【${curTeam.name}】被送回 Zootopia 總站！`;
      endTurn();
    } else if (action?.type === "highStakesQuiz") {
      triggerQuizEvent(false, true);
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
    if (isHighStakesQuiz) {
      isHighStakesQuiz = false;
      closeModal(quizModal);
      endTurn();
      return;
    }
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
    isHighStakesQuiz = false;
    closeModal(quizModal);
    endTurn();
  });

  btnCancelBuild?.addEventListener("click", () => {
    closeModal(buildModal);
    const curTeam = teams[currentTurnIndex];
    const msg = isFreeBuildTurn ? "放棄本次免費開工機會。" : "保留答對資金，暫不建立領地。";
    if (curTeam) addHistoryLog(curTeam.name, `🏠 ${msg}`);
    isFreeBuildTurn = false;
    endTurn();
  });

  btnConfirmBuild.addEventListener("click", confirmBuildHouse);
  inputBuildName.addEventListener("input", () => buildErrorMsg?.classList.add("hidden"));

  btnCloseHistory.addEventListener("click", () => closeModal(historyModal));
  btnExportCSV.addEventListener("click", exportHistoryCSV);

  btnRestoreSnapshot.addEventListener("click", restoreSnapshot);
  btnDiscardSnapshot.addEventListener("click", () => {
    closeModal(snapshotModal);
    if (!isTeacherPreview) localStorage.removeItem(SNAPSHOT_KEY);
  });
}

// 教師 PIN 密碼驗證
function openTeacherPinModal() {
  teacherPinInput.value = "";
  teacherPinError.classList.add("hidden");
  openModal(teacherPinModal);
  setTimeout(() => teacherPinInput.focus(), 60);
}

function submitTeacherPin() {
  const expected = localStorage.getItem("teacher_global_pin") || "8088";
  if (teacherPinInput.value.trim() === expected) {
    isTeacherUnlocked = true;
    closeModal(teacherPinModal);
    setTeacherButtonsVisible(true);
    diceResultBanner.textContent = "🔓 教師管理功能已解鎖！（右上角可開啟設定、派卷與戰報）";
  } else {
    teacherPinError.textContent = "❌ 密碼不正確，請重新輸入！";
    teacherPinError.classList.remove("hidden");
    teacherPinInput.value = "";
    teacherPinInput.focus();
  }
}

// ========== 2. 音效系統 ==========
function unlockAudioContext() {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  } catch (_) {}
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
  } catch (_) {}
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

// ========== 3. 按需載入題庫 ==========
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
  if (unitFile === "CUSTOM_ONLY") return;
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
  if (customQMode === "custom" && customQuestions.length > 0) {
    diceResultBanner.textContent = `✨ 老師自訂專屬題庫就緒（共 ${customQuestions.length} 題），點擊擲骰子開始挑戰！`;
    setControlButtonsDisabled(isDrawing);
    syncUnitSelectDisabled();
    return true;
  }
  if (!selectUnit.value) return false;
  if (selectUnit.value === "CUSTOM_ONLY" && customQuestions.length > 0) {
    diceResultBanner.textContent = `✨ 老師自訂專屬題庫就緒（共 ${customQuestions.length} 題）！`;
    return true;
  }
  isUnitLoading = true;
  syncUnitSelectDisabled();
  setControlButtonsDisabled(true);
  diceResultBanner.textContent = "📚 正在載入目前單元題庫，請稍候…";
  try {
    await loadSelectedUnit(selectUnit.value);
    const mergeNote = (customQMode === "merge" && customQuestions.length > 0)
      ? `（已匯總合併 ${customQuestions.length} 題老師自訂題！）`
      : "";
    diceResultBanner.textContent = `準備就緒！${mergeNote}請點擊擲骰子開始挑戰！`;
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
  if (decoded === "CUSTOM_ONLY") {
    ensureCustomOnlyOption();
    selectUnit.value = "CUSTOM_ONLY";
    return;
  }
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

function ensureCustomOnlyOption() {
  let opt = Array.from(selectUnit.options).find(o => o.value === "CUSTOM_ONLY");
  if (!opt) {
    opt = document.createElement("option");
    opt.value = "CUSTOM_ONLY";
    selectUnit.prepend(opt);
  }
  opt.textContent = `✨ 老師自訂專屬題庫 (${customQuestions.length} 題)`;
}

async function loadManifestAndUnits(preferredUnit = "") {
  if (isManifestLoading) return;
  isManifestLoading = true;
  syncUnitSelectDisabled();
  setControlButtonsDisabled(true);
  diceResultBanner.textContent = "📚 正在載入單元清單，請稍候…";
  try {
    const manifest = await fetchQuestionJSON(`../questions/manifest.json?t=${Date.now()}`);
    allManifestUnits = manifest.units || [];

    selectUnit.innerHTML = "";
    if (customQMode === "custom" && customQuestions.length > 0) {
      ensureCustomOnlyOption();
    }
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
    if (customQMode === "custom" && customQuestions.length > 0) {
      selectUnit.value = "CUSTOM_ONLY";
    } else if (preferredUnit) {
      applySelectUnitValue(preferredUnit);
    } else if (unitParam) {
      applySelectUnitValue(unitParam);
    } else {
      applySelectUnitValue(DEFAULT_FAST_UNIT_FILE);
    }

    await prepareSelectedUnit();
  } catch (err) {
    console.warn("大富翁題庫載入警告:", err);
    if (customQMode === "custom" && customQuestions.length > 0) {
      ensureCustomOnlyOption();
      selectUnit.value = "CUSTOM_ONLY";
      diceResultBanner.textContent = `✨ 老師自訂專屬題庫就緒（共 ${customQuestions.length} 題）！`;
    } else {
      diceResultBanner.textContent = "⚠️ 單元清單載入失敗，請檢查網路，再點擲骰子重試。";
    }
  } finally {
    isManifestLoading = false;
    setControlButtonsDisabled(isDrawing);
    syncUnitSelectDisabled();
  }
}

// Fisher-Yates 100% 不重複題庫洗牌佇列（支援 shared / merge / custom 三模式）
function getActivePoolKey(unitFile) {
  return `${customQMode}::${unitFile}::${customQuestions.length}`;
}

function getNextQuestionFromPool(unitFile) {
  const poolKey = getActivePoolKey(unitFile);
  if (!questionPoolByKey[poolKey] || questionPoolByKey[poolKey].length === 0) {
    let rawList = [];
    if (customQMode === "custom" && customQuestions.length > 0) {
      rawList = [...customQuestions];
    } else if (customQMode === "merge" && customQuestions.length > 0) {
      const base = rawQuestionsByUnit[unitFile] || getFallbackQuestions();
      rawList = [...base, ...customQuestions];
    } else {
      rawList = rawQuestionsByUnit[unitFile] || getFallbackQuestions();
    }
    questionPoolByKey[poolKey] = shuffleArray([...rawList]);
  }
  return questionPoolByKey[poolKey].pop();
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

// ========== 4. 隊伍與 32 格棋盤初始化 ==========
function parseStudentRoster() {
  const txt = (inputStudents && inputStudents.value) ? inputStudents.value.trim() : "";
  if (!txt) return [];
  const lines = txt.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  return lines.map((line, idx) => {
    const parts = line.split(/[,，\t\s]+/);
    if (parts.length >= 2) return { seat: parts[0].trim(), name: parts[1].trim() };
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
  while (selectedTeamConfigs.length < activeTeamCount) {
    const fallback = ANIMAL_POOL[selectedTeamConfigs.length % ANIMAL_POOL.length];
    selectedTeamConfigs.push({ animalKey: fallback.key, name: fallback.defaultName });
  }

  if (gameMode === "solo" && studentRoster.length > 0) {
    const count = Math.min(activeTeamCount, studentRoster.length);
    teams = studentRoster.slice(0, count).map((st, idx) => {
      const slotCfg = selectedTeamConfigs[idx];
      const animal = getAnimalByKey(slotCfg ? slotCfg.animalKey : ANIMAL_POOL[idx % ANIMAL_POOL.length].key);
      return createTeamState({
        id: idx,
        animalKey: animal.key,
        name: `${st.seat}號 ${st.name}`,
        icon: animal.icon,
        color: animal.color
      });
    });
  } else {
    teams = selectedTeamConfigs.slice(0, activeTeamCount).map((slotCfg, idx) => {
      const animal = getAnimalByKey(slotCfg.animalKey);
      return createTeamState({
        id: idx,
        animalKey: animal.key,
        name: slotCfg.name || animal.defaultName,
        icon: animal.icon,
        color: animal.color
      });
    });
  }

  currentTurnIndex = 0;
  usedBuildingNames = new Set();
  cellOwners = {};
  grantExtraTurn = false;
  highlightUnitAfterChance = false;
  pendingDestinyAction = null;
  isFreeBuildTurn = false;
  isHighStakesQuiz = false;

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
      <div class="team-title-row"><span>${t.icon} ${escapeHtml(t.name)}</span>${pills.join("")}</div>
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

// 生成 10x8 棋盤格 (32 個邊界格子，四角為 0, 9, 16, 25)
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

  Object.keys(cellOwners).forEach(cellId => applyCellOwnerVisual(cellId, cellOwners[cellId]));
  setTimeout(updateCoordinates, 200);
}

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

// ========== 5. 擲骰子與動態彈跳 ==========
async function startDraw(isQuick = false) {
  if (isDrawing || isTeacherFrozen || isUnitLoading || isManifestLoading) return;
  if (customQMode === "custom" && customQuestions.length > 0) {
    // 直接使用老師自訂題庫，免抓遠端 JSON
  } else if (!selectUnit.value) {
    await loadManifestAndUnits();
    return;
  } else if (!rawQuestionsByUnit[selectUnit.value]?.length) {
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
    if (diceCube) diceCube.style.transform = diceRotations[diceVal];
    diceResultBanner.textContent = `🎲 ${curTeam.name} 擲出了 ${diceVal} 點！前進 ${diceVal} 格！`;
    startJumping(diceVal, isQuick);
  }
}

function highlightCell(pos, teamColor) {
  document.querySelectorAll(".cell-highlight").forEach(el => { el.style.display = "none"; });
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
        if (isNoBuildMoveTurn) endTurn();
        else handleTileLanding();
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

// ========== 6. 智慧關鍵字機會／命運卡效果引擎 ==========
function applyChanceCardEffect(cardText, curTeam) {
  if (cardText.includes("光合作用加速") || cardText.includes("免答開工證")) {
    curTeam.freeBuild = true;
  } else if (/(?:向前|前進)[^\d]*(\d+)\s*格/.test(cardText)) {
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
  } else if (cardText.includes("有利突變") || cardText.includes("保護區設立")) {
    curTeam.score += 20;
    curTeam.freeBuild = true;
  } else {
    const plusMatch = cardText.match(/\+\s*(\d+)\s*(?:金幣|分)?/);
    if (plusMatch) {
      curTeam.score += parseInt(plusMatch[1], 10);
    }
  }
  renderScoreBar();
}

function applyDestinyCardEffect(cardText, curTeam) {
  pendingDestinyAction = null;

  if (curTeam.shields && curTeam.shields > 0) {
    curTeam.shields--;
    renderScoreBar();
    addHistoryLog(curTeam.name, `🛡️ 生物免疫護盾抵擋了：${cardText}`);
    return {
      icon: "🛡️",
      title: "生物免疫護盾發動！",
      displayText: `已成功抵擋本次考驗：\n${cardText}`,
      btnText: "感謝護盾 ➡️"
    };
  }

  let displayText = cardText;
  let icon = "💢";
  let title = "驚奇命運考驗！";
  let btnText = "接受考驗 💪";

  // 1. 房屋地產維護稅（每擁有 1 棟 / 每棟）
  if (cardText.includes("每擁有 1 棟") || cardText.includes("每棟")) {
    const rateMatch = cardText.match(/(\d+)\s*金幣/);
    const rate = rateMatch ? parseInt(rateMatch[1], 10) : 25;
    const tax = (curTeam.buildingsCount || 0) * rate;
    curTeam.score = Math.max(0, curTeam.score - tax);
    icon = "🏛️";
    title = "生態地產維護稅";
    displayText = tax > 0
      ? `${cardText}\n\n📊 結算：【${curTeam.name}】目前 ${curTeam.buildingsCount} 棟領地 × ${rate} = 扣除 ${tax} 金幣！`
      : `${cardText}\n\n🎉【${curTeam.name}】目前無領地，本次免繳維護費！`;
    addHistoryLog(curTeam.name, `🏛️ 地產稅結算：${curTeam.buildingsCount} 棟，扣除 ${tax} 金幣。`);
  }
  // 2. 突變命運輪盤 (50% 好 / 50% 壞)
  else if (cardText.includes("50%") || cardText.includes("命運輪盤")) {
    const lucky = Math.random() < 0.5;
    icon = "🎰";
    title = "突變命運輪盤開獎！";
    if (lucky) {
      curTeam.score += 40;
      displayText = `${cardText}\n\n🌟 開獎結果：【良性突變】獲得 +40 金幣！`;
      addHistoryLog(curTeam.name, "🎰 命運輪盤開出良性突變！+40 金幣");
    } else {
      curTeam.score = Math.max(0, curTeam.score - 30);
      displayText = `${cardText}\n\n⚡ 開獎結果：【惡性突變】扣除 30 金幣！`;
      addHistoryLog(curTeam.name, "🎰 命運輪盤開出惡性突變！-30 金幣");
    }
    btnText = lucky ? "收下好運 🎁" : "認賠前進 ➡️";
  }
  // 3. 龍捲風隨機瞬移
  else if (cardText.includes("隨機降落") || cardText.includes("龍捲風")) {
    pendingDestinyAction = { type: "teleport" };
    icon = "🌪️";
    title = "龍捲風突襲！";
    btnText = "起飛瞬移 🌪️";
  }
  // 4. 遣返動物城總站
  else if (cardText.includes("送回") && cardText.includes("總站")) {
    pendingDestinyAction = { type: "home" };
    icon = "🚑";
    title = "緊急遣返總站";
    btnText = "返回總站 🚩";
  }
  // 5. 天擇生死突擊考
  else if (cardText.includes("突擊考") || cardText.includes("生死")) {
    pendingDestinyAction = { type: "highStakesQuiz" };
    icon = "🔥";
    title = "天擇生死突擊考！";
    btnText = "立刻應戰 🔥";
  }
  // 6. 碳費賠償各隊
  else if (cardText.includes("每一支其他隊伍") || cardText.includes("各賠償")) {
    const others = teams.filter(t => t.id !== curTeam.id);
    const feeMatch = cardText.match(/(\d+)\s*金幣/);
    const fee = feeMatch ? parseInt(feeMatch[1], 10) : 10;
    let totalPaid = 0;
    others.forEach(o => {
      const actual = Math.min(curTeam.score, fee);
      curTeam.score -= actual;
      o.score += actual;
      totalPaid += actual;
    });
    icon = "💸";
    title = "碳費賠償各隊";
    displayText = `${cardText}\n\n共向 ${others.length} 支隊伍賠償了 ${totalPaid} 金幣！`;
    addHistoryLog(curTeam.name, `💸 碳費賠償各隊共 ${totalPaid} 金幣`);
  }
  // 7. 劫富濟貧紅包
  else if (cardText.includes("分數最低") || cardText.includes("弱勢隊伍")) {
    const others = teams.filter(t => t.id !== curTeam.id).sort((a, b) => a.score - b.score);
    const poorest = others[0];
    if (poorest) {
      const gift = Math.min(curTeam.score, 30);
      curTeam.score -= gift;
      poorest.score += gift;
      displayText = `${cardText}\n\n已將 ${gift} 金幣轉贈給【${poorest.icon} ${poorest.name}】！`;
      addHistoryLog(curTeam.name, `🎁 公益紅包贈送 ${gift} 金幣給【${poorest.name}】`);
    }
    icon = "🎁";
    title = "生態公益紅包";
  }
  // 8. 有房除蟲 / 無房補助
  else if (cardText.includes("已建立領地") && cardText.includes("尚無領地")) {
    if ((curTeam.buildingsCount || 0) > 0) {
      curTeam.score = Math.max(0, curTeam.score - 35);
      displayText = `${cardText}\n\n🐛 貴隊已有領地，扣除 35 金幣除蟲費！`;
      addHistoryLog(curTeam.name, "🐛 有房除蟲扣除 35 金幣");
    } else {
      curTeam.score += 20;
      displayText = `${cardText}\n\n🌱 貴隊尚無領地，獲得 +20 金幣生態補助！`;
      addHistoryLog(curTeam.name, "🌱 無房補助獲得 +20 金幣");
    }
    icon = "🐛";
  }
  // 9. 互換位置
  else if (cardText.includes("互換") && cardText.includes("位置")) {
    const others = teams.filter(t => t.id !== curTeam.id).sort((a, b) => a.score - b.score);
    const targetTeam = others[0];
    if (targetTeam) {
      const tempPos = curTeam.pos;
      curTeam.pos = targetTeam.pos;
      targetTeam.pos = tempPos;
      updateCoordinates();
      displayText = `${cardText}\n\n🔄 已與【${targetTeam.icon} ${targetTeam.name}】互換棋盤位置！`;
      addHistoryLog(curTeam.name, `🐺 與【${targetTeam.name}】互換了棋盤位置！`);
    }
  }
  // 10. 暫停回合
  else if (cardText.includes("暫停一輪") || cardText.includes("停留原格一輪")) {
    curTeam.skipTurns = (curTeam.skipTurns || 0) + 1;
  }
  // 11. 酵素失活
  else if (cardText.includes("酵素失活")) {
    curTeam.doublePenalty = true;
  }
  // 12. 動態倒退 N 格
  else if (/(?:退後|倒退)\s*(\d+)\s*格/.test(cardText)) {
    const m = cardText.match(/(?:退後|倒退)\s*(\d+)\s*格/);
    const steps = Math.min(6, Math.max(1, parseInt(m[1], 10)));
    pendingDestinyAction = { type: "back", steps };
    btnText = `倒退 ${steps} 格 🔙`;
  }
  // 13. 通用加減金幣識別（方便老師自訂卡片）
  else {
    const minusMatch = cardText.match(/(?:扣除|扣|支付|-)\s*(\d+)\s*(?:金幣|分)?/);
    const plusMatch = cardText.match(/\+\s*(\d+)\s*(?:金幣|分)?/);
    if (minusMatch) {
      const amt = parseInt(minusMatch[1], 10);
      curTeam.score = Math.max(0, curTeam.score - amt);
    } else if (plusMatch) {
      curTeam.score += parseInt(plusMatch[1], 10);
    }
  }

  renderScoreBar();
  return { icon, title, displayText, btnText };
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
    const deck = chanceCards.length > 0 ? chanceCards : DEFAULT_CHANCE_CARDS;
    const cardText = deck[Math.floor(Math.random() * deck.length)];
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
    const deck = destinyCards.length > 0 ? destinyCards : DEFAULT_DESTINY_CARDS;
    const cardText = deck[Math.floor(Math.random() * deck.length)];
    const res = applyDestinyCardEffect(cardText, curTeam);
    destinyIcon.textContent = res.icon;
    destinyTitle.textContent = res.title;
    destinyDesc.textContent = res.displayText;
    btnCloseDestiny.textContent = res.btnText;
    addHistoryLog(curTeam.name, `💢 踩中【驚奇命運】：${cardText}`);
    openModal(destinyModal);
    return;
  }

  // 4. 生態領地
  const owner = cellOwners[pos];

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
      if (confirmTakeover) triggerQuizEvent(true, false);
      else {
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

  triggerQuizEvent(false, false);
}

// ========== 7. 生物題目問答 ==========
function triggerQuizEvent(isTakeover = false, isHighStakes = false) {
  isTakeoverMode = isTakeover;
  isHighStakesQuiz = isHighStakes;
  isFreeBuildTurn = false;
  isCurrentQuizAnsweredCorrectly = false;

  const unitFile = customQMode === "custom" ? "CUSTOM_ONLY" : (selectUnit.value || DEFAULT_FAST_UNIT_FILE);
  const unitObj = allManifestUnits.find(u => u.file === unitFile);

  if (customQMode === "custom" && customQuestions.length > 0) {
    quizUnitBadge.textContent = `✨ 老師自訂專屬題庫 (${customQuestions.length} 題)`;
  } else if (customQMode === "merge" && customQuestions.length > 0) {
    const uTitle = unitObj ? unitObj.title : cleanUnitTitle(unitFile);
    quizUnitBadge.textContent = `🔀 匯總題庫 ‧ ${uTitle} (+${customQuestions.length}題自訂)`;
  } else {
    quizUnitBadge.textContent = unitObj ? `${unitObj.publisher || ""} ${unitObj.title}`.trim() : cleanUnitTitle(unitFile);
  }

  currentActiveQuestion = getNextQuestionFromPool(unitFile);
  const poolKey = getActivePoolKey(unitFile);
  const pool = questionPoolByKey[poolKey] || [];
  poolLeftBadge.textContent = `題庫佇列剩餘: ${pool.length} 題`;

  let htmlStem = currentActiveQuestion.question;
  HIGHLIGHT_KEYWORDS.forEach(kw => {
    if (htmlStem.includes(kw)) htmlStem = htmlStem.replaceAll(kw, `<span class="kw-highlight">${kw}</span>`);
  });

  if (isHighStakesQuiz) {
    quizStem.innerHTML = `🔥【天擇生死突擊考：答對+80／答錯-30】${htmlStem}`;
  } else if (isTakeoverMode) {
    quizStem.innerHTML = `⚔️【強行佔領攻防戰】${htmlStem}`;
  } else {
    quizStem.innerHTML = htmlStem;
  }

  quizOptions.innerHTML = "";
  quizExplanation.classList.add("hidden");
  btnConfirmAnswer.classList.add("hidden");
  btnConfirmAnswer.setAttribute("disabled", "true");
  btnCloseWrong.classList.add("hidden");

  const curTeam = teams[currentTurnIndex];
  const wrongStreak = curTeam ? (curTeam.consecutiveWrongCount || 0) : 0;
  const eliminatedIndices = new Set();

  if (!isHighStakesQuiz && wrongStreak >= 2 && Array.isArray(currentActiveQuestion.options) && currentActiveQuestion.options.length > 2) {
    const wrongIndices = [];
    currentActiveQuestion.options.forEach((_, idx) => {
      if (idx !== currentActiveQuestion.answer) wrongIndices.push(idx);
    });
    shuffleArray(wrongIndices);
    const toEliminateCount = Math.min(wrongIndices.length - 1, wrongStreak >= 3 ? 2 : 1);
    for (let i = 0; i < toEliminateCount; i++) eliminatedIndices.add(wrongIndices[i]);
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
  if (!timerEnabled || timerSeconds <= 0) {
    quizTimerBanner.textContent = "⏱️ 計時器：無限制時間";
    return;
  }
  const curTeam = teams[currentTurnIndex];
  const extraTime = (!isHighStakesQuiz && curTeam && curTeam.consecutiveWrongCount >= 2) ? 10 : 0;
  let timeLeft = timerSeconds + extraTime;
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
  let penalty = isHighStakesQuiz ? 30 : WRONG_PENALTY;
  if (!isHighStakesQuiz && curTeam && curTeam.doublePenalty) {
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

  const allBtns = quizOptions.querySelectorAll(".btn-option");
  allBtns.forEach(btn => { btn.disabled = true; btn.style.pointerEvents = "none"; });
  if (allBtns[currentActiveQuestion.answer]) allBtns[currentActiveQuestion.answer].classList.add("correct");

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

function handleQuizSelect(selectedIndex, btnEl) {
  clearInterval(countdownTimer);
  const allBtns = quizOptions.querySelectorAll(".btn-option");
  allBtns.forEach(btn => { btn.disabled = true; btn.style.pointerEvents = "none"; });

  const isCorrect = selectedIndex === currentActiveQuestion.answer;
  const curTeam = teams[currentTurnIndex];

  if (isCorrect) {
    isCurrentQuizAnsweredCorrectly = true;
    btnEl.classList.add("correct");
    playFanfare();
    explanationText.textContent = currentActiveQuestion.explanation || "恭喜答對！";
    quizExplanation.classList.remove("hidden");

    let rewardCoins = isHighStakesQuiz ? 80 : 50;
    if (!isHighStakesQuiz && curTeam.doubleScore) {
      rewardCoins = 100;
      curTeam.doubleScore = false;
      addHistoryLog(curTeam.name, "⚡【雙倍得分卡生效】本題答對獎金翻倍為 +100 金幣！");
    }

    curTeam.score += rewardCoins;
    curTeam.consecutiveWrongCount = 0;

    addHistoryLog(curTeam.name, `✅ 答對題目：【${currentActiveQuestion.question.slice(0, 15)}...】(+${rewardCoins}金幣)`);
    renderScoreBar();

    if (isHighStakesQuiz) {
      btnConfirmAnswer.textContent = `🔥 生死突擊成功！領取 +${rewardCoins} 金幣結束本輪 ➡️`;
    } else {
      const requiredCost = isTakeoverMode ? TAKEOVER_COST : BUILD_COST;
      if (curTeam.score < requiredCost) {
        btnConfirmAnswer.textContent = `💰 答對領取 +${rewardCoins} 金幣！（金幣不足 ${requiredCost} 結束本輪 ➡️）`;
      } else if (isTakeoverMode) {
        btnConfirmAnswer.textContent = `⚔️ 答對成功！支付 ${TAKEOVER_COST} 金幣強行佔領領地 🏰`;
      } else {
        btnConfirmAnswer.textContent = `✅ 答對成功！支付 ${BUILD_COST} 金幣前往建立領地 🏰`;
      }
    }

    btnConfirmAnswer.classList.remove("hidden");
    btnConfirmAnswer.removeAttribute("disabled");
    btnCloseWrong.classList.add("hidden");
  } else {
    isCurrentQuizAnsweredCorrectly = false;
    btnEl.classList.add("incorrect");
    if (allBtns[currentActiveQuestion.answer]) allBtns[currentActiveQuestion.answer].classList.add("correct");

    playWrongSound();
    explanationText.textContent = currentActiveQuestion.explanation || "答錯囉，請詳閱觀念解析再接再厲！";
    quizExplanation.classList.remove("hidden");

    const penalty = applyWrongPenalty(curTeam);
    btnConfirmAnswer.classList.add("hidden");
    btnConfirmAnswer.setAttribute("disabled", "true");
    btnCloseWrong.textContent = `❌ 答錯扣 ${penalty} 金幣！關閉結束本輪 ➡️`;
    btnCloseWrong.classList.remove("hidden");

    addHistoryLog(curTeam.name, `❌ 答錯題目 (-${penalty}金幣)：【${currentActiveQuestion.question.slice(0, 15)}...】`);
    renderScoreBar();
  }
}

// ========== 8. 建立與強行佔領領地 ==========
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
  if (prevOwnerTeam && prevOwnerTeam.buildingsCount > 0) prevOwnerTeam.buildingsCount -= 1;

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
    if (prevOwnerTeam && prevOwnerTeam.buildingsCount > 0) prevOwnerTeam.buildingsCount -= 1;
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
  if (teams.length > 0) currentTurnIndex = (currentTurnIndex + 1) % teams.length;
  isFreeBuildTurn = false;
  isTakeoverMode = false;
  isHighStakesQuiz = false;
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

// ========== 9. 完整四分頁教師後台與一鍵派卷 ==========
function switchSettingsTab(tabName) {
  document.querySelectorAll(".settings-tab-btn").forEach(btn => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
  });
  document.querySelectorAll(".settings-tab-panel").forEach(panel => {
    panel.classList.toggle("hidden", panel.dataset.panel !== tabName);
  });
  if (tabName === "dispatch") {
    refreshDispatchPreviewFromForm();
  }
}

function ensureDraftTeamSlots(count) {
  while (settingsDraftTeamSlots.length < count) {
    const usedKeys = new Set(settingsDraftTeamSlots.map(s => s.animalKey));
    const pick = ANIMAL_POOL.find(a => !usedKeys.has(a.key)) || ANIMAL_POOL[settingsDraftTeamSlots.length % ANIMAL_POOL.length];
    settingsDraftTeamSlots.push({ animalKey: pick.key, name: pick.defaultName });
  }
}

function renderTeamSlotEditors() {
  const count = parseInt(selectTeamCount.value, 10) || 4;
  ensureDraftTeamSlots(count);
  teamSlotsGrid.innerHTML = "";

  for (let i = 0; i < count; i++) {
    const slot = settingsDraftTeamSlots[i];
    const animal = getAnimalByKey(slot.animalKey);

    const card = document.createElement("div");
    card.className = "team-slot-card";
    card.style.setProperty("--slot-color", animal.color);

    const idxLabel = document.createElement("span");
    idxLabel.className = "team-slot-index";
    idxLabel.textContent = `#${i + 1}`;

    const animalSel = document.createElement("select");
    animalSel.className = "team-slot-animal";
    ANIMAL_POOL.forEach(a => {
      const opt = document.createElement("option");
      opt.value = a.key;
      opt.textContent = `${a.icon} ${a.defaultName.replace(/隊$/, "")}`;
      if (a.key === slot.animalKey) opt.selected = true;
      animalSel.appendChild(opt);
    });

    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.className = "team-slot-name";
    nameInput.maxLength = 14;
    nameInput.value = slot.name;
    nameInput.placeholder = "自訂隊名";

    animalSel.addEventListener("change", () => {
      const prevAnimal = getAnimalByKey(slot.animalKey);
      const nextAnimal = getAnimalByKey(animalSel.value);
      slot.animalKey = nextAnimal.key;
      card.style.setProperty("--slot-color", nextAnimal.color);
      // 若老師未手動改名（仍為舊動物預設名），自動更新為新動物隊名
      if (!nameInput.value.trim() || nameInput.value.trim() === prevAnimal.defaultName) {
        nameInput.value = nextAnimal.defaultName;
        slot.name = nextAnimal.defaultName;
      }
    });

    nameInput.addEventListener("input", () => {
      slot.name = nameInput.value;
    });

    card.appendChild(idxLabel);
    card.appendChild(animalSel);
    card.appendChild(nameInput);
    teamSlotsGrid.appendChild(card);
  }
}

function randomizeDraftAnimals() {
  const count = parseInt(selectTeamCount.value, 10) || 4;
  const pool = shuffleArray([...ANIMAL_POOL]);
  settingsDraftTeamSlots = [];
  for (let i = 0; i < count; i++) {
    const a = pool[i % pool.length];
    settingsDraftTeamSlots.push({ animalKey: a.key, name: a.defaultName });
  }
  renderTeamSlotEditors();
}

function updateDeckCountBadges() {
  const cCount = inputChanceCards.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean).length;
  const dCount = inputDestinyCards.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean).length;
  if (chanceCountBadge) chanceCountBadge.textContent = `${cCount} 張`;
  if (destinyCountBadge) destinyCountBadge.textContent = `${dCount} 張`;
}

function updateCustomQuizParseStatus() {
  const { questions, errors } = parseCustomQuestionsText(inputCustomQuestions.value);
  if (!inputCustomQuestions.value.trim()) {
    customQuizParseStatus.className = "quiz-parse-status";
    customQuizParseStatus.textContent = "ℹ️ 尚未輸入自訂題目（格式：題目 | A | B | C | D | 答案A~D或1~4 | 解析選填）";
    return;
  }
  if (errors.length > 0) {
    customQuizParseStatus.className = "quiz-parse-status has-warn";
    customQuizParseStatus.textContent = `⚠️ 已解析 ${questions.length} 道有效題目；第 ${errors.join("、")} 行格式不完整，請確認選項與答案欄位。`;
  } else {
    customQuizParseStatus.className = "quiz-parse-status";
    customQuizParseStatus.textContent = `✅ 目前已解析 ${questions.length} 道有效自訂題目！`;
  }
}

function openSettings(defaultTab = "teams") {
  settingsErrorMsg?.classList.add("hidden");
  customQuizFileMsg?.classList.add("hidden");
  dispatchNoticeMsg?.classList.add("hidden");

  selectGameMode.value = gameMode;
  selectTimerSeconds.value = String(timerSeconds);
  selectTeamCount.value = String(activeTeamCount);
  soloRosterSection?.classList.toggle("hidden", gameMode !== "solo");

  settingsDraftTeamSlots = selectedTeamConfigs.slice(0, activeTeamCount).map(tc => ({ ...tc }));
  renderTeamSlotEditors();

  inputChanceCards.value = chanceCards.join("\n");
  inputDestinyCards.value = destinyCards.join("\n");
  updateDeckCountBadges();

  selectCustomQMode.value = customQMode;
  inputCustomQuestions.value = customQuestionsRaw;
  updateCustomQuizParseStatus();

  switchSettingsTab(defaultTab);
  openModal(settingsModal);
}

function collectConfigFromSettingsForm() {
  const mode = selectGameMode.value === "solo" ? "solo" : "group";
  const count = Math.min(8, Math.max(2, parseInt(selectTeamCount.value, 10) || 4));
  const tSec = parseInt(selectTimerSeconds.value, 10);
  ensureDraftTeamSlots(count);
  const teamConfigs = settingsDraftTeamSlots.slice(0, count).map(s => {
    const a = getAnimalByKey(s.animalKey);
    return { animalKey: a.key, name: (s.name || "").trim() || a.defaultName };
  });

  const cLines = inputChanceCards.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const dLines = inputDestinyCards.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);

  const parsedQ = parseCustomQuestionsText(inputCustomQuestions.value);
  let qm = selectCustomQMode.value;
  if (qm !== "shared" && parsedQ.questions.length === 0) {
    qm = "shared";
  }

  const unitVal = qm === "custom" ? "CUSTOM_ONLY" : (selectUnit.value || DEFAULT_FAST_UNIT_FILE);

  return {
    gameMode: mode,
    activeTeamCount: count,
    timerSeconds: Number.isNaN(tSec) ? 30 : tSec,
    unit: unitVal,
    teamConfigs,
    chanceCards: cLines.length > 0 ? cLines : [...DEFAULT_CHANCE_CARDS],
    destinyCards: dLines.length > 0 ? dLines : [...DEFAULT_DESTINY_CARDS],
    customQMode: qm,
    customQuestions: parsedQ.questions,
    rosterText: inputStudents ? inputStudents.value : ""
  };
}

async function saveSettings(openDispatchAfter = false) {
  const cfg = collectConfigFromSettingsForm();
  applyNormalizedConfig(cfg);
  saveTeacherConfigLocal(cfg);

  if (customQMode === "custom" && customQuestions.length > 0) {
    ensureCustomOnlyOption();
    selectUnit.value = "CUSTOM_ONLY";
  } else {
    const customOpt = Array.from(selectUnit.options).find(o => o.value === "CUSTOM_ONLY");
    if (customOpt) customOpt.remove();
    if (!selectUnit.value && allManifestUnits.length > 0) {
      applySelectUnitValue(DEFAULT_FAST_UNIT_FILE);
    }
  }

  if (openDispatchAfter) {
    initTeamsAndBoard();
    await prepareSelectedUnit();
    switchSettingsTab("dispatch");
    await refreshDispatchPreviewFromForm();
    return;
  }

  closeModal(settingsModal);
  initTeamsAndBoard();
  await prepareSelectedUnit();
  diceResultBanner.textContent = "⚙️ 已套用教師設定，開始全新生態戰局！";
}

async function buildDispatchUrlFromConfig(cfg) {
  const compact = buildCompactShareConfig(cfg, true);
  const encodedHash = await encodeTeacherConfigToHash(compact);
  const isLocal = location.hostname === "127.0.0.1" || location.hostname === "localhost";
  const baseStr = isLocal ? `${location.origin}${location.pathname}` : PROD_BASE_URL;
  const u = new URL(baseStr);
  u.searchParams.set("student", "1");
  u.searchParams.set("unit", cfg.unit || DEFAULT_FAST_UNIT_FILE);
  u.searchParams.set("v", "20261220_v7");
  u.hash = `cfg=${encodedHash}`;
  return u.toString();
}

function renderDispatchSummary(cfg) {
  const animalPreview = cfg.teamConfigs.map(tc => `${getAnimalByKey(tc.animalKey).icon}${escapeHtml(tc.name)}`).join("、");
  const modeLabel = cfg.gameMode === "solo" ? "個人模式" : "小組競賽";
  const qLabel = cfg.customQMode === "custom"
    ? `✨ 僅老師自訂題（${cfg.customQuestions.length} 題）`
    : cfg.customQMode === "merge"
      ? `🔀 單元＋自訂匯總（+${cfg.customQuestions.length} 題自訂）`
      : `📚 生物單元題庫（${escapeHtml(cleanUnitTitle(cfg.unit))}）`;
  const timerLabel = cfg.timerSeconds === 0 ? "不限時" : `${cfg.timerSeconds} 秒`;

  dispatchSummaryBox.innerHTML = `
    <div><strong>模式與計時：</strong>${modeLabel} ｜ 每題 ${timerLabel} ｜ ${cfg.activeTeamCount} 隊</div>
    <div><strong>隊伍動物：</strong>${animalPreview}</div>
    <div><strong>機會／命運：</strong>✨ 機會 ${cfg.chanceCards.length} 張 ｜ 💢 命運 ${cfg.destinyCards.length} 張</div>
    <div><strong>出題來源：</strong>${qLabel}</div>
  `;
}

async function refreshDispatchPreviewFromForm() {
  const cfg = settingsModal.classList.contains("hidden")
    ? getCurrentConfigSnapshot()
    : collectConfigFromSettingsForm();
  renderDispatchSummary(cfg);

  const url = await buildDispatchUrlFromConfig(cfg);
  dispatchUrlInput.value = url;
  btnOpenStudentPreview.href = url;
  dispatchNoticeMsg?.classList.add("hidden");

  dispatchQrcode.innerHTML = "";
  if (url.length > 2100) {
    dispatchQrcode.innerHTML = `<div style="padding:18px; color:#9a3412; font-weight:800; text-align:center; line-height:1.6;">💡 因本次自訂題目較多<br>請直接點擊「📋 複製派發網址」貼到 Google Classroom 派發給同學，<br>學生點開即可完整載入所有自訂題目與設定！</div>`;
    dispatchQrHint.textContent = "Google Classroom / LINE 連結長度無上限，所有設定與自訂題目都會完整保留。";
    return;
  }

  let rendered = false;
  try {
    if (window.QRCode) {
      const level = (window.QRCode.CorrectLevel && window.QRCode.CorrectLevel.L !== undefined)
        ? window.QRCode.CorrectLevel.L
        : 1;
      new window.QRCode(dispatchQrcode, {
        text: url,
        width: 240,
        height: 240,
        colorDark: "#14532d",
        colorLight: "#ffffff",
        correctLevel: level
      });
      if (dispatchQrcode.querySelector("canvas, img")) rendered = true;
    }
  } catch (err) {
    console.warn("QRCode.js 產生失敗，改用備用圖檔:", err);
  }

  if (!rendered) {
    const img = document.createElement("img");
    img.src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(url)}`;
    img.alt = "大富翁學生派卷 QR Code";
    img.width = 240;
    img.height = 240;
    img.onerror = () => {
      dispatchQrcode.innerHTML = `<div style="color:#15803d;font-weight:700;padding:12px;">📲 請點擊下方「複製派發網址」貼至班級群組或 Classroom！</div>`;
    };
    dispatchQrcode.appendChild(img);
  }

  dispatchQrHint.textContent = "學生掃描 QR Code 即直接套用本次設定進入實名作答！";
}

async function copyDispatchUrl() {
  const val = dispatchUrlInput.value;
  if (!val) return;
  try {
    await navigator.clipboard.writeText(val);
    dispatchNoticeMsg.textContent = "✅ 已複製派發網址！可直接貼到 Google Classroom 或班級群組給學生！";
    dispatchNoticeMsg.classList.remove("hidden");
  } catch (_) {
    dispatchUrlInput.select();
    document.execCommand("copy");
    dispatchNoticeMsg.textContent = "✅ 已選取並複製派發網址！";
    dispatchNoticeMsg.classList.remove("hidden");
  }
}

// 範本下載 & 自訂題目匯入
function downloadCustomQuizTemplate() {
  const csv = "\uFEFF題目,選項A,選項B,選項C,選項D,答案,解析\n" +
    "光合作用主要在哪一個胞器進行？,粒線體,葉綠體,細胞核,液胞,B,葉綠體含葉綠素可吸收光能進行光合作用。\n" +
    "下列何者屬於單細胞生物？,榕樹,草履蟲,青蛙,菇類,B,草履蟲僅由單一細胞構成。";
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "動物城大富翁_自訂題目範本.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}

function showInlineMsg(el, msg, isError = false) {
  if (!el) return;
  el.textContent = msg;
  el.style.background = isError ? "#fef2f2" : "#f0fdf4";
  el.style.borderColor = isError ? "#fca5a5" : "#86efac";
  el.style.color = isError ? "#991b1b" : "#166534";
  el.classList.remove("hidden");
}

function handleCustomQuizFileUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const lower = file.name.toLowerCase();

  if (lower.endsWith(".csv") || lower.endsWith(".txt") || lower.endsWith(".json")) {
    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = String(evt.target.result || "").trim();
      const parsed = parseCustomQuestionsText(content);
      if (parsed.questions.length > 0) {
        const prev = inputCustomQuestions.value.trim();
        const added = serializeQuestionsToText(parsed.questions);
        inputCustomQuestions.value = prev ? `${prev}\n${added}` : added;
        if (selectCustomQMode.value === "shared") selectCustomQMode.value = "merge";
        updateCustomQuizParseStatus();
        showInlineMsg(customQuizFileMsg, `✅ 已成功匯入並匯總 ${parsed.questions.length} 道題目！`);
      } else {
        showInlineMsg(customQuizFileMsg, "⚠️ 未解析到有效題目，請確認欄位符合範本格式！", true);
      }
    };
    reader.readAsText(file, "UTF-8");
    return;
  }

  if (typeof XLSX === "undefined") {
    showInlineMsg(customQuizFileMsg, "⚠️ Excel 解析元件尚未載入，請改上傳 CSV / TXT / JSON 檔案。", true);
    return;
  }

  const reader = new FileReader();
  reader.onload = (evt) => {
    try {
      const wb = XLSX.read(evt.target.result, { type: "array" });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
      const lines = rows.filter(r => r && r.length >= 6).map(r => r.join("\t")).join("\n");
      const parsed = parseCustomQuestionsText(lines);
      if (parsed.questions.length > 0) {
        const prev = inputCustomQuestions.value.trim();
        const added = serializeQuestionsToText(parsed.questions);
        inputCustomQuestions.value = prev ? `${prev}\n${added}` : added;
        if (selectCustomQMode.value === "shared") selectCustomQMode.value = "merge";
        updateCustomQuizParseStatus();
        showInlineMsg(customQuizFileMsg, `✅ 已從 Excel 成功匯入並匯總 ${parsed.questions.length} 道題目！`);
      } else {
        showInlineMsg(customQuizFileMsg, "⚠️ Excel 內容未符合題目範本格式，請下載 CSV 範本對照。", true);
      }
    } catch (_) {
      showInlineMsg(customQuizFileMsg, "⚠️ Excel 匯入失敗，請確認檔案未損毀。", true);
    }
  };
  reader.readAsArrayBuffer(file);
}

function handleRosterFileUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const lower = file.name.toLowerCase();

  if (lower.endsWith(".csv") || lower.endsWith(".txt")) {
    const reader = new FileReader();
    reader.onload = (evt) => {
      inputStudents.value = String(evt.target.result || "").trim();
      showInlineMsg(settingsErrorMsg, `✅ 已成功匯入文字名單：${file.name}`);
    };
    reader.readAsText(file, "UTF-8");
    return;
  }

  if (typeof XLSX === "undefined") {
    showInlineMsg(settingsErrorMsg, "⚠️ Excel 解析元件尚未載入，請改匯入 CSV / TXT 名單。", true);
    return;
  }

  const reader = new FileReader();
  reader.onload = (evt) => {
    try {
      const workbook = XLSX.read(evt.target.result, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json(sheet, { header: 1 });
      inputStudents.value = json.filter(row => row && row.length > 0).map(row => row.join(",")).join("\n");
      showInlineMsg(settingsErrorMsg, `✅ 已成功匯入 Excel 名單：${file.name}`);
    } catch (_) {
      showInlineMsg(settingsErrorMsg, "⚠️ 匯入失敗，請確認檔案格式為 .xlsx / .xls！", true);
    }
  };
  reader.readAsArrayBuffer(file);
}

// ========== 10. 戰報紀錄與教師凍結 ==========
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

function toggleTeacherFreeze() {
  isTeacherFrozen = !isTeacherFrozen;
  if (isTeacherFrozen) openModal(teacherFreezeModal);
  else closeModal(teacherFreezeModal);
}

// ========== 11. LocalStorage 快照（教師預覽不讀寫；設定變更自動區隔） ==========
function saveSnapshot() {
  if (isTeacherPreview) return;
  try {
    const snapshot = {
      cfgSignature: activeCfgSignature,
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
  } catch (_) {}
}

function checkSnapshotOnLoad() {
  if (isTeacherPreview) return;
  const raw = localStorage.getItem(SNAPSHOT_KEY);
  if (!raw) return;
  try {
    const snap = JSON.parse(raw);
    if (!snap || !Array.isArray(snap.teams) || snap.teams.length === 0) return;
    // 若學生掃了新的 #cfg 派卷網址，不拿舊戰局覆蓋新設定
    if (hasHashConfig && snap.cfgSignature && snap.cfgSignature !== activeCfgSignature) return;
    openModal(snapshotModal);
  } catch (_) {}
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

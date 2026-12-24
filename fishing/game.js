/**
 * 生物大釣手：黃金深海大捕撈 - 核心引擎
 * 支援 1~10 單元讀取、Fisher-Yates 抽過即移出、黃金礦工擺盪機械爪、磁吸寬容判定、方案 B 刪去法、防盲猜冷卻與 Classroom 防偽證書
 */

// 1~10 單元離線保底題庫 (備援防止校園網路斷線)
const FISHING_FALLBACK_QUESTIONS = [
  { id: 1, unit: "unit01", question: "在設計科學實驗時，實驗組與對照組之間最多能有幾個「操縱變因」？", options: ["只能有 1 個", "可以有 2 個", "可以有 3 個", "沒有限制數量"], answer: 0, explanation: "對照實驗中，為了確認因果關係，操縱變因只能有 1 個。" },
  { id: 2, unit: "unit02", question: "使用複式顯微鏡觀察洋蔥表皮細胞，若影像偏向右下方，玻片標本應往哪移？", options: ["往左上方移動", "往右下方移動", "往左下方移動", "往正上方移動"], answer: 1, explanation: "複式顯微鏡成倒立放大像，物體偏哪裡就往哪裡移。" },
  { id: 3, unit: "unit03", question: "下列何者「不屬於」生物體所表現出的生命現象？", options: ["綠豆萌芽生長", "含羞草葉片閉合", "鐘乳石沉積長大", "酵母菌出芽生殖"], answer: 2, explanation: "鐘乳石是無生物礦物累積，不具細胞代謝生長，不屬於生命現象。" },
  { id: 4, unit: "unit04", question: "虎克最早利用自製顯微鏡在軟木塞切片中所觀察到的蜂窩狀小格子是？", options: ["活的細胞核", "大型液胞", "葉綠體顆粒", "死去的細胞壁"], answer: 3, explanation: "軟木塞為植物死細胞，虎克觀察到的是殘留的植物細胞壁。" },
  { id: 5, unit: "unit05", question: "植物細胞能夠維持固定且對稱的外形，主要依賴下列哪一構造？", options: ["堅硬的細胞壁", "具選擇性的細胞膜", "粒線體發電機", "大型葉綠體"], answer: 0, explanation: "細胞壁主要由纖維素構成，具保護並支持植物細胞形狀的功能。" },
  { id: 6, unit: "unit06", question: "將人類紅血球置入高濃度的濃食鹽水中，紅血球細胞將會發生什麼變化？", options: ["吸水膨脹破裂", "失水萎縮", "形狀維持不變", "外層細胞壁加厚"], answer: 1, explanation: "高濃度溶液使水分子滲透出細胞，動物細胞無細胞壁保護會失水萎縮。" },
  { id: 7, unit: "unit07", question: "人體的「心臟」由肌肉組織、神經組織等聯合構成，在生物層次上屬於？", options: ["細胞層級", "組織層級", "器官層級", "器官系統層級"], answer: 2, explanation: "由多種不同組織共同構成具有特定功能的構造稱為器官。" },
  { id: 8, unit: "unit08", question: "在微觀尺度大小比較中，下列何者的長度或體積最小？", options: ["紅血球細胞", "口腔皮膜細胞", "草履蟲單細胞", "水分子結構"], answer: 3, explanation: "水分子是奈米級 (nm) 的分子，遠小於微米級 (μm) 的細胞構造。" },
  { id: 9, unit: "unit09", question: "1 公克的脂質在生物體內完全氧化燃燒，約可釋出多少千卡的熱量？", options: ["9 千卡熱量", "4 千卡熱量", "0 千卡熱量", "100 千卡熱量"], answer: 0, explanation: "醣類與蛋白質每公克產生 4 千卡，脂質每公克產生 9 千卡。" },
  { id: 10, unit: "unit10", question: "人體消化系統中的酵素發揮最大催化活性的最適溫度大約是？", options: ["攝氏 80 度高溫", "攝氏 37 度左右", "攝氏 0 度低溫", "攝氏 100 度沸騰"], answer: 1, explanation: "人體酵素大多屬於蛋白質，在體溫約 37°C 時活性最高，高溫會變性失活。" }
];

// 物理與遊戲常數
const ANGLE_MIN = -Math.PI * 0.36; // -65度
const ANGLE_MAX = Math.PI * 0.36;  // +65度
const SWING_SPEED = 0.022;
const EXTEND_SPEED = 7.6;
const RETRACT_SPEED_EMPTY = 9.2;
const RETRACT_SPEED_FISH = 5.6;

// 遊戲狀態
let playMode = "group"; // "group" | "solo"
let groupTurn = 1;
let gameMinutes = 5;
let remainingSeconds = 300;
let timerInterval = null;

let score = 0;
let streak = 0;
let maxStreak = 0;
let isPaused = false;
let isOver = false;
let answeredCount = 0;
let targetQCount = 10;
let questionAttempts = 0; // 本題嘗試抓錯次數 (上限 3 次，防止無腦盲猜與空抓卡關)
let isQuestionFailed = false; // 是否已達 3 次上限判定未通過

// 防盲猜冷卻狀態與出題靜止讀題
let isCoolingDown = false;
let cooldownTimer = null;
let isFreezingRead = false;

let selectedUnits = ["unit01", "unit02", "unit03", "unit04", "unit05", "unit06", "unit07", "unit08", "unit09", "unit10"];
let questionPool = [];
let currentQuestion = null;

// 機械吊爪狀態 (黃金礦工模型)
const claw = {
  originX: 200,
  originY: 20,
  angle: 0,
  angleDir: 1,
  length: 30,
  state: "swinging", // "swinging" | "extending" | "retracting"
  caughtItem: null
};

// 海中游動的選項魚群 (方案 B：抓錯逃跑)
let oceanFishes = [];

// 畫布與尺寸
const canvas = document.getElementById("fishingCanvas");
const ctx = canvas.getContext("2d");
let viewW = 400;
let viewH = 500;

// DOM 引用
const scoreDisplay = document.getElementById("scoreDisplay");
const timerDisplay = document.getElementById("timerDisplay");
const streakBadge = document.getElementById("streakBadge");
const unitTag = document.getElementById("unitTag");
const groupTurnTag = document.getElementById("groupTurnTag");
const questionStem = document.getElementById("questionStem");
const freezeReadBar = document.getElementById("freezeReadBar");
const freezeProgress = document.getElementById("freezeProgress");
const touchLaunchZone = document.getElementById("touchLaunchZone");

const cooldownOverlay = document.getElementById("cooldownOverlay");
const cooldownSec = document.getElementById("cooldownSec");

const drawerPanel = document.getElementById("drawerPanel");
const btnDrawer = document.getElementById("btnDrawer");
const btnCloseDrawer = document.getElementById("btnCloseDrawer");
const btnCheckAll = document.getElementById("btnCheckAll");
const btnClearAll = document.getElementById("btnClearAll");
const unitsGrid = document.getElementById("unitsGrid");
const selectPlayMode = document.getElementById("selectPlayMode");
const selectGameTime = document.getElementById("selectGameTime");
const btnApplyDrawer = document.getElementById("btnApplyDrawer");

const btnAudio = document.getElementById("btnAudio");
const btnPause = document.getElementById("btnPause");
const pauseModal = document.getElementById("pauseModal");
const btnResumeGame = document.getElementById("btnResumeGame");

const noteModal = document.getElementById("noteModal");
const noteBadge = document.getElementById("noteBadge");
const noteTitle = document.getElementById("noteTitle");
const noteContent = document.getElementById("noteContent");
const btnCloseNote = document.getElementById("btnCloseNote");

const idModal = document.getElementById("idModal");
const classInput = document.getElementById("classInput");
const seatInput = document.getElementById("seatInput");
const btnCreateCert = document.getElementById("btnCreateCert");

const certModal = document.getElementById("certModal");
const certHeroText = document.getElementById("certHeroText");
const certVerifyCode = document.getElementById("certVerifyCode");
const certScoreText = document.getElementById("certScoreText");
const certStreakText = document.getElementById("certStreakText");
const certTimeText = document.getElementById("certTimeText");
const btnRestartFishing = document.getElementById("btnRestartFishing");

// Web Audio API
let audioCtx = null;
let isAudioMuted = false;

function initAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
}

function toggleAudio() {
  initAudio();
  isAudioMuted = !isAudioMuted;
  if (btnAudio) {
    btnAudio.textContent = isAudioMuted ? "🔇" : "🔊";
    btnAudio.title = isAudioMuted ? "已靜音 (點擊開啟音效)" : "音效切換";
  }
}

function playTone(freq, type, dur, delay = 0, vol = 0.1) {
  if (isAudioMuted || !audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime + delay);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delay + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(audioCtx.currentTime + delay);
    osc.stop(audioCtx.currentTime + delay + dur);
  } catch (e) {}
}

function playClawLaunchSound() { playTone(280, "triangle", 0.18, 0, 0.15); }
function playCatchFishSound() { playTone(520, "sine", 0.12, 0, 0.15); playTone(880, "sine", 0.25, 0.08, 0.2); }
function playFishEscapeSound() { playTone(220, "sawtooth", 0.25, 0, 0.2); }
function playSonarBeep() { playTone(650, "sine", 0.15, 0, 0.1); }

// ==========================================================================
// 1. 初始化與 iPad 視口調校
// ==========================================================================

let isGameReady = false;
let pendingStartGame = false;

window.addEventListener("DOMContentLoaded", async () => {
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => { resizeCanvas(); renderScene(); }).observe(canvas.parentElement);
  }
  initFishingPresentation();
  buildUnitsChecklist();
  initControls();

  await prepareQuestionPool();
  // ⭐ 安全凍結守門員：先建立釣場畫面
  startNewFishingSession();
  isGameReady = true;

  if (pendingStartGame) {
    pendingStartGame = false;
    isPaused = false;
    const isTimerOff = new URLSearchParams(window.location.search).get("timer") === "off";
    if (!isTimerOff) startTimer();
  } else {
    isPaused = true;
  }

  requestAnimationFrame(gameMainLoop);
});

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  viewW = rect.width;
  viewH = rect.height;

  const dpr = window.devicePixelRatio || 1;
  canvas.width = viewW * dpr;
  canvas.height = viewH * dpr;
  ctx.scale(dpr, dpr);

  claw.originX = viewW / 2;
  claw.originY = 16;
}

function initControls() {
  // 點擊螢幕任意處發射釣爪 (若點擊海中魚群則高亮對應選項卡片)
  touchLaunchZone.addEventListener("pointerdown", (e) => {
    initAudio();
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;

      const tappedFish = oceanFishes.find(f => {
        const dx = clickX - f.x;
        const dy = clickY - f.y;
        return Math.sqrt(dx * dx + dy * dy) < (f.radius * 1.5);
      });

      if (tappedFish) {
        highlightOptionCard(tappedFish.optIndex);
      }
    }
    triggerClawLaunch();
  });

  // 底部四選一選項卡片點擊監聽 (點擊高亮卡片)
  for (let i = 0; i < 4; i++) {
    const card = document.getElementById(`optCard${i}`);
    if (card) {
      card.addEventListener("click", () => {
        highlightOptionCard(i);
      });
    }
  }

  // 鍵盤空白鍵 / 向下箭頭發射
  window.addEventListener("keydown", (e) => {
    initAudio();
    if (e.code === "Space" || e.key === "ArrowDown") {
      e.preventDefault();
      triggerClawLaunch();
    }
  });

  // 抽屜與彈窗按鈕
  btnDrawer.onclick = () => drawerPanel.classList.remove("hidden");
  btnCloseDrawer.onclick = () => drawerPanel.classList.add("hidden");
  btnCheckAll.onclick = () => unitsGrid.querySelectorAll("input").forEach(cb => cb.checked = true);
  btnClearAll.onclick = () => unitsGrid.querySelectorAll("input").forEach(cb => cb.checked = false);
  btnApplyDrawer.onclick = handleApplyTeacherSettings;

  const selectDrawerPub = document.getElementById("selectDrawerPublisher");
  if (selectDrawerPub) {
    selectDrawerPub.onchange = renderDrawerUnitsGrid;
  }

  btnAudio.onclick = () => toggleAudio();
  btnPause.onclick = togglePause;
  btnResumeGame.onclick = togglePause;

  btnCloseNote.onclick = handleCloseNoteModal;
  btnCreateCert.onclick = handleGenerateCert;
  btnRestartFishing.onclick = () => { certModal.classList.add("hidden"); startNewFishingSession(); };
}

let isTeacherDrawerOverridden = false;
let allManifestUnits = [];

async function buildUnitsChecklist() {
  unitsGrid.innerHTML = '<div style="color:#94a3b8; font-size:0.85rem; padding:8px;">載入課堂題庫單元中...</div>';
  try {
    const res = await fetch("../questions/manifest.json");
    if (!res.ok) throw new Error("Manifest 載入失敗");
    const data = await res.json();

    allManifestUnits = [];
    if (data.publishers && Array.isArray(data.publishers)) {
      data.publishers.forEach(pub => {
        if (pub.status === "placeholder") return;
        pub.semesters.forEach(sem => {
          if (!sem.units) return;
          sem.units.forEach(u => {
            allManifestUnits.push({
              publisher: pub.name,
              semester: sem.name,
              title: u.title,
              file: u.file,
              id: u.id
            });
          });
        });
      });
    } else if (data.units) {
      allManifestUnits = data.units.map(u => ({
        publisher: "生物核心",
        semester: "7年級",
        title: u.title,
        file: u.file,
        id: u.id
      }));
    }

    renderDrawerUnitsGrid();
  } catch (err) {
    console.warn("載入題庫索引清單失敗:", err);
    unitsGrid.innerHTML = '<div style="color:#ef4444; font-size:0.85rem; padding:8px;">題庫清單讀取異常，請使用大廳派卷</div>';
  }
}

function renderDrawerUnitsGrid() {
  const selectPub = document.getElementById("selectDrawerPublisher");
  const currentPub = selectPub ? selectPub.value : "all";
  const urlParams = new URLSearchParams(window.location.search);
  const activeUnitFromUrl = urlParams.get("unit") || urlParams.get("file");

  unitsGrid.innerHTML = "";

  const filtered = allManifestUnits.filter(u => {
    if (currentPub === "all") return true;
    return u.publisher.includes(currentPub);
  });

  filtered.forEach(u => {
    const lbl = document.createElement("label");
    lbl.className = "unit-item";

    let isChecked = false;
    if (isTeacherDrawerOverridden && selectedUnits && selectedUnits.length > 0) {
      isChecked = selectedUnits.includes(u.file);
    } else if (activeUnitFromUrl) {
      const decoded = decodeURIComponent(activeUnitFromUrl).trim();
      isChecked = (u.file === decoded || u.id === decoded || u.file.includes(decoded));
    } else {
      isChecked = true;
    }

    lbl.innerHTML = `
      <input type="checkbox" value="${u.file}" ${isChecked ? "checked" : ""}>
      <span title="${u.title}" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">📖 ${u.title}</span>
    `;
    unitsGrid.appendChild(lbl);
  });
}

async function handleApplyTeacherSettings() {
  const checked = Array.from(unitsGrid.querySelectorAll("input:checked")).map(cb => cb.value);
  if (checked.length === 0) {
    alert("請至少選擇 1 個出題單元！");
    return;
  }
  selectedUnits = checked;
  isTeacherDrawerOverridden = true;
  playMode = selectPlayMode.value;
  gameMinutes = parseInt(selectGameTime.value, 10);
  remainingSeconds = gameMinutes * 60;

  groupTurnTag.classList.toggle("hidden", playMode === "solo");
  drawerPanel.classList.add("hidden");

  await prepareQuestionPool();
  alert(`✅ 已套用設定！成功載入 ${questionPool.length} 題指定單元試題，重新起錨出海！`);
  startNewFishingSession();
}

// ==========================================================================
// 2. 題庫洗牌與海中四選一魚群部署 (Fisher-Yates 抽過即拔除，絕不重複)
// ==========================================================================

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 嚴格審題過濾器：確保每題 100% 具備合法正解與至少 2 個有效選項，缺答案自動剔除
function sanitizeQuestions(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(q => {
    if (!q || !q.question || !Array.isArray(q.options) || q.options.length < 2) return false;
    // 檢查是否有有效正確答案
    if (typeof q.answer === "number") {
      return q.answer >= 0 && q.answer < q.options.length && Boolean(q.options[q.answer]);
    }
    if (typeof q.answer === "string") {
      const ansUpper = q.answer.trim().toUpperCase();
      const idx = ["A", "B", "C", "D"].indexOf(ansUpper);
      if (idx >= 0 && idx < q.options.length) return Boolean(q.options[idx]);
      return q.options.includes(q.answer.trim());
    }
    return false;
  });
}

async function prepareQuestionPool() {
  let loaded = [];
  const urlParams = new URLSearchParams(window.location.search);
  const unitParam = urlParams.get("unit") || urlParams.get("file");

  // 1. 若老師未在抽屜自選，且網址帶有指定派卷單元，優先載入網址單元
  if (!isTeacherDrawerOverridden && unitParam) {
    try {
      const decodedUnit = decodeURIComponent(unitParam).trim();
      const fetchPath = decodedUnit.endsWith('.json') ? `../questions/${decodedUnit}` : `../questions/${decodedUnit}.json`;
      const res = await fetch(fetchPath);
      if (res.ok) {
        const d = await res.json();
        const list = d.questions || (Array.isArray(d) ? d : []);
        loaded = sanitizeQuestions(list);
        if (d.unitTitle) {
          unitTag.textContent = `當前單元：${d.unitTitle}`;
        } else {
          unitTag.textContent = `當前單元：${decodedUnit.split('/').pop().replace('.json', '')}`;
        }
      }
    } catch (err) {
      console.warn("URL 指定題庫載入失敗，切換備用清單", err);
    }
  }

  // 2. 老師在抽屜勾選自訂單元（或網址無單元）：精準載入勾選的所有真實單元檔案
  if (loaded.length === 0 && selectedUnits && selectedUnits.length > 0) {
    try {
      for (const u of selectedUnits) {
        const fetchPath = u.endsWith('.json') ? `../questions/${u}` : `../questions/${u}.json`;
        const res = await fetch(fetchPath);
        if (res.ok) {
          const d = await res.json();
          const list = d.questions || (Array.isArray(d) ? d : []);
          loaded.push(...sanitizeQuestions(list));
        }
      }
      if (selectedUnits.length === 1) {
        const singleName = selectedUnits[0].split('/').pop().replace('.json', '');
        unitTag.textContent = `當前單元：${singleName}`;
      } else if (selectedUnits.length > 1) {
        unitTag.textContent = `自選 ${selectedUnits.length} 個單元混合出題`;
      }
    } catch (err) {
      console.warn("自選題庫載入失敗，啟動備用保底題庫", err);
    }
  }

  // 3. 備用保底題庫
  if (loaded.length === 0) {
    loaded = sanitizeQuestions(FISHING_FALLBACK_QUESTIONS);
    unitTag.textContent = "當前單元：生物核心精選題";
  }

  // 4. 自動去重 (避免重複題目出現)
  const seenStems = new Set();
  const deduped = [];
  for (const q of loaded) {
    const key = q.question.trim();
    if (!seenStems.has(key)) {
      seenStems.add(key);
      deduped.push(q);
    }
  }

  // 5. Fisher-Yates 真正隨機洗牌打亂
  questionPool = shuffleArray([...deduped]);
}

let markerTimeout;
function highlightOptionCard(idx) {
  clearTimeout(markerTimeout);
  for (let i = 0; i < 4; i++) {
    const c = document.getElementById(`optCard${i}`);
    if (c) c.classList.remove("highlight");
  }
  const target = document.getElementById(`optCard${idx}`);
  if (target) {
    target.classList.add("highlight");
    markerTimeout = setTimeout(() => target.classList.remove("highlight"), 4500);
  }
}

function renderBottomOptionCards(options) {
  const letters = ["a", "b", "c", "d"];
  for (let i = 0; i < 4; i++) {
    const card = document.getElementById(`optCard${i}`);
    const textElem = document.getElementById(`optText${i}`);
    if (card && textElem) {
      if (options[i]) {
        card.style.display = "flex";
        card.className = `opt-card opt-card-${letters[i]}`;
        textElem.textContent = options[i];
      } else {
        card.style.display = "none";
      }
    }
  }
}

async function presentNextQuestion() {
  questionAttempts = 0;
  isQuestionFailed = false;
  if (questionPool.length === 0) {
    await prepareQuestionPool();
  }
  currentQuestion = questionPool.pop(); // Fisher-Yates 抽過即移除
  if (!currentQuestion) {
    // 題庫無可用試題，自動優雅結算
    endFishingSession();
    return;
  }

  // 棒次輪流提示
  if (playMode === "group" || playMode === "group-tablet") {
    groupTurnTag.textContent = `🎣 本回合神釣手：第 ${groupTurn} 棒組員`;
    groupTurn = (groupTurn % 4) + 1;
  }

  if (currentQuestion.unitTitle) {
    unitTag.textContent = `當前單元：${currentQuestion.unitTitle}`;
  } else {
    unitTag.textContent = `當前單元：${currentQuestion.unit || "生物核心"}`;
  }

  // 關鍵字高亮
  let stemText = currentQuestion.question;
  ["不屬於", "最多能有幾個", "何者錯誤", "不是", "無關"].forEach(kw => {
    if (stemText.includes(kw)) {
      stemText = stemText.replace(new RegExp(kw, "g"), `<span class="keyword-highlight">${kw}</span>`);
    }
  });
  questionStem.innerHTML = stemText;
  syncMissionProgress();
  updateChallenge();

  // 渲染底部四選一選項卡片 (完全不縮寫截斷，全字顯示)
  renderBottomOptionCards(currentQuestion.options || []);

  // 部署 4 隻選項魚群並啟動「2.5 秒全場靜止讀題期」
  currentShoal=rollShoal(Math.min(4,(currentQuestion.options || []).length));
  spawnOceanFishesForCurrentQuestion();
  triggerFreezeReadingPhase();
}

function triggerFreezeReadingPhase() {
  isFreezingRead = true;
  freezeReadBar.classList.remove("hidden");
  freezeProgress.style.transition = "none";
  freezeProgress.style.width = "100%";
  playSonarBeep();

  setTimeout(() => {
    freezeProgress.style.transition = "width 2.5s linear";
    freezeProgress.style.width = "0%";
  }, 50);

  setTimeout(() => {
    isFreezingRead = false;
    freezeReadBar.classList.add("hidden");
  }, 2550);
}

function spawnOceanFishesForCurrentQuestion() {
  oceanFishes = [];
  if (!currentQuestion) return;
  const rawOptions = currentQuestion.options || [];

  let correctIdx = -1;
  if (typeof currentQuestion.answer === "number") {
    correctIdx = currentQuestion.answer;
  } else if (typeof currentQuestion.answer === "string") {
    const ansKey = currentQuestion.answer.trim().toUpperCase();
    const idx = ["A", "B", "C", "D"].indexOf(ansKey);
    if (idx >= 0 && idx < rawOptions.length) {
      correctIdx = idx;
    } else {
      correctIdx = rawOptions.findIndex(opt => opt && opt.trim() === currentQuestion.answer.trim());
    }
  }
  if (correctIdx < 0 || correctIdx >= rawOptions.length) correctIdx = 0;

  const count = Math.min(4, rawOptions.length);
  const minLayer = Math.max(65, viewH * 0.20);
  // 保證最深泳層落在機械爪有效抓取範圍內 (距離底部至少 75px，避免極限角度無法碰觸)
  const maxLayer = Math.min(viewH - 75, viewH * 0.70);
  const step = count > 1 ? (maxLayer - minLayer) / (count - 1) : 0;

  // 隨機分佈海中泳層深度，但每條魚的 A/B/C/D 字母徽章與底部選項完全鎖定對齊
  const layerIndices = shuffleArray([...Array(count).keys()]);
  const letters = ["A", "B", "C", "D"];

  for (let i = 0; i < count; i++) {
    const layerIdx = layerIndices[i];
    const yPos = minLayer + layerIdx * step + (Math.random() * 10 - 5);
    const dir = (i % 2 === 0) ? 1 : -1;
    const startX = (dir === 1) ? -40 - (i * 60) : viewW + 40 + (i * 60);

    oceanFishes.push({
      id: i,
      optIndex: i,
      letter: letters[i],
      text: rawOptions[i],
      isCorrect: (i === correctIdx),
      x: startX,
      y: yPos,
      radius: 34,
      dir: dir,
      speed: 1.1 + Math.random() * 0.35,
      color: getFishColor(i),
      kind: currentShoal[i]
    });
  }
}

function getFishColor(idx) {
  const colors = ["#0284c7", "#10b981", "#d97706", "#8b5cf6"];
  return colors[idx % colors.length];
}

// ==========================================================================
// 3. 機械爪物理、磁吸寬容判定與防盲猜冷卻
// ==========================================================================

function triggerClawLaunch() {
  if (album.open || isPaused || isOver || isCoolingDown || isFreezingRead) return;
  if (claw.state === "swinging") {
    rig.flight=rig.aim;
    if(rig.aim){rig.slow--;rig.aim=false;paintRig();}
    claw.state = "extending";
    playClawLaunchSound();
  }
}

function updateFishingPhysics() {
  // 1. 吊爪擺盪 (靜止讀題時暫停)
  if (claw.state === "swinging" && !isFreezingRead) {
    claw.angle += SWING_SPEED * claw.angleDir * (rig.aim ? 0.48 : 1);
    if (claw.angle > ANGLE_MAX) { claw.angle = ANGLE_MAX; claw.angleDir = -1; }
    if (claw.angle < ANGLE_MIN) { claw.angle = ANGLE_MIN; claw.angleDir = 1; }
  }

  // 2. 吊爪延伸出擊
  if (claw.state === "extending") {
    claw.length += EXTEND_SPEED * (rig.level===3?1.3:1);
    let tipX = claw.originX + Math.sin(claw.angle) * claw.length;
    let tipY = claw.originY + Math.cos(claw.angle) * claw.length;

    // 觸碰邊界：空手收回 (允許延伸至接近畫布底端)
    if (tipX < 0 || tipX > viewW || tipY > viewH - 10) {
      claw.state = "retracting";
    }

    // 磁吸寬容判定 (Aim Assist: 距離容錯擴大至 44px)
    for (let i = oceanFishes.length - 1; i >= 0; i--) {
      const f = oceanFishes[i];
      const dist = Math.hypot(tipX - f.x, tipY - f.y);
      if (dist < f.radius + 18) {
        // 磁吸鎖定目標
        claw.caughtItem = f;
        ripple={x:tipX,y:tipY,time:performance.now()};
        claw.state = "retracting";
        oceanFishes.splice(i, 1); // 脫離群體
        break;
      }
    }
  }

  // 3. 吊爪收回
  if (claw.state === "retracting") {
    const spd = claw.caughtItem ? RETRACT_SPEED_FISH : RETRACT_SPEED_EMPTY;
    claw.length -= spd * (rig.level>=2?1.25:1);

    if (claw.length <= 30) {
      claw.length = 30;
      claw.state = "swinging";
      rig.flight=false;
      if (claw.caughtItem) {
        handleFishPulledAboard(claw.caughtItem);
        claw.caughtItem = null;
      }
    }
  }

  // 4. 水中魚群水平巡游 (讀題靜止時原地輕微浮動)
  if (!isFreezingRead) {
    oceanFishes.forEach(f => {
      f.x += f.speed * f.dir * (fury()?1.15:1) * (rig.aim||rig.flight ? 0.48 : 1);
      // 循環巡游
      if (f.dir === 1 && f.x > viewW + 60) f.x = -60;
      if (f.dir === -1 && f.x < -60) f.x = viewW + 60;
    });
  }
}

function handleFishPulledAboard(fish) {
  const cardElem = document.getElementById(`optCard${fish.optIndex}`);

  if (fish.isCorrect) {
    // 🎯 抓中正確答案！
    if (cardElem) {
      cardElem.classList.add("correct-flash");
      setTimeout(() => cardElem.classList.remove("correct-flash"), 1800);
    }
    playCatchFishSound();
        // 🎯 統一課堂分制 (100 ~ 300 分區間)：每題 15 分 + 連擊 +3 分 (10 題通關約 180~250 分)
    const gain = 15 + Math.min(15, streak * 3);
    score += gain;
    streak++;
    answeredCount++;
    if (streak > maxStreak) maxStreak = streak;

    streakBadge.classList.remove("hidden");
    streakBadge.textContent = `🔥 連對 x${streak}`;
    scoreDisplay.textContent = score;
    syncMissionProgress();
    celebrateDive(gain);
    explore();
    upgradeRig();
    enterCatch(fish);

    if (answeredCount >= targetQCount) {
      setTimeout(() => {
        endFishingSession();
      }, 500);
      return;
    }

    // 短暫慶祝後自動換下一題
    setTimeout(() => {
      presentNextQuestion();
    }, 450);

  } else {
    // ❌ 抓錯魚處理（3次機會防盲猜機制）
    questionAttempts++;
    if (cardElem) {
      cardElem.classList.add("wrong-flash");
      setTimeout(() => cardElem.classList.remove("wrong-flash"), 2500);
    }
    playFishEscapeSound();
    streak = 0;
    updateChallenge();
    streakBadge.classList.add("hidden");

    // 取得本題正確解答資訊
    let correctLetter = "A";
    let correctText = "";
    const rawOptions = currentQuestion.options || [];
    if (typeof currentQuestion.answer === "number" && rawOptions[currentQuestion.answer]) {
      correctLetter = ["A", "B", "C", "D"][currentQuestion.answer] || "A";
      correctText = rawOptions[currentQuestion.answer];
    } else if (typeof currentQuestion.answer === "string") {
      const u = currentQuestion.answer.trim().toUpperCase();
      const idx = ["A", "B", "C", "D"].indexOf(u);
      if (idx >= 0 && rawOptions[idx]) {
        correctLetter = u;
        correctText = rawOptions[idx];
      } else {
        const foundIdx = rawOptions.findIndex(o => o && o.trim() === currentQuestion.answer.trim());
        if (foundIdx >= 0) {
          correctLetter = ["A", "B", "C", "D"][foundIdx];
          correctText = rawOptions[foundIdx];
        }
      }
    }

    if (questionAttempts >= 3) {
      // 🚫 第 3 次抓錯：直接判定本題未通過，結束盲猜並強制前進
      isQuestionFailed = true;
      showCatchFeedback("本題嘗試上限 · 自動前進下一題", "retry");
      if (noteBadge) noteBadge.textContent = "❌ 3次機會已用盡！本題判定未通過";
      if (noteTitle) noteTitle.textContent = `正確答案為 (${correctLetter})「${correctText}」`;
      noteContent.textContent = `您剛才抓到的是選項 (${fish.letter})「${fish.text}」。\n\n💡 觀念解析：\n${currentQuestion.explanation || "請仔細記住此題概念，進入下一題挑戰！"}`;
      if (btnCloseNote) btnCloseNote.textContent = "已吸收觀念，前進下一題 ⏩";
      noteModal.classList.remove("hidden");
    } else {
      // ⚠️ 第 1、2 次抓錯：彈出筆記提示，吸收觀念後再嘗試海中剩餘選項
      showCatchFeedback(`抓錯提示 (剩 ${3 - questionAttempts} 次機會)`, "retry");
      if (noteBadge) noteBadge.textContent = `⚠️ 抓錯提示 (剩 ${3 - questionAttempts} 次機會)`;
      if (noteTitle) noteTitle.textContent = "這不是正確答案，先吸收觀念：";
      noteContent.textContent = `您剛才抓到的是選項 (${fish.letter})「${fish.text}」。\n\n💡 觀念解析：\n${currentQuestion.explanation || "觀念不符，請先吸收解析後再鎖定海中正確的字母大魚！"}`;
      if (btnCloseNote) btnCloseNote.textContent = "我吸收了，繼續鎖定剩下的魚 🎯";
      noteModal.classList.remove("hidden");
    }
  }
}

function handleCloseNoteModal() {
  noteModal.classList.add("hidden");
  if (isQuestionFailed) {
    // 達到 3 次上限，直接推進下一題，徹底杜絕空抓與死角卡關！
    isQuestionFailed = false;
    presentNextQuestion();
    return;
  }
  // 🌟 正常未滿 3 次：檢查海域中是否仍有正確答案魚，若無魚或正解被意外抓光，自動補滿選項避免卡死
  const hasCorrectFish = oceanFishes.some(f => f.isCorrect);
  if (oceanFishes.length === 0 || !hasCorrectFish) {
    spawnOceanFishesForCurrentQuestion();
  }
  // 啟動防盲猜過熱冷卻 2.5 秒
  triggerCooldownPenalty(2.5);
}

function triggerCooldownPenalty(seconds) {
  isCoolingDown = true;
  cooldownOverlay.classList.remove("hidden");
  let left = seconds;
  cooldownSec.textContent = left;

  clearInterval(cooldownTimer);
  cooldownTimer = setInterval(() => {
    left--;
    cooldownSec.textContent = left;
    if (left <= 0) {
      clearInterval(cooldownTimer);
      isCoolingDown = false;
      cooldownOverlay.classList.add("hidden");
    }
  }, 1000);
}

// ==========================================================================
// 4. 繪圖渲染 (手繪研究船與深海發光魚群)
// ==========================================================================

function renderScene() {
  ctx.clearRect(0, 0, viewW, viewH);

  // 1. 繪製深海背景微光
  drawOceanBackground();
  drawCatchEffects();

  // 2. 繪製水中魚群與選項氣泡
  oceanFishes.forEach(f => { drawFish(f); });

  // 3. 繪製被抓取的魚 (跟隨爪尖)
  if (claw.caughtItem) {
    const tipX = claw.originX + Math.sin(claw.angle) * claw.length;
    const tipY = claw.originY + Math.cos(claw.angle) * claw.length;
    claw.caughtItem.x = tipX;
    claw.caughtItem.y = tipY;
    drawFish(claw.caughtItem);
  }

  // 4. 繪製機械釣線與吊爪 (黃金礦工鋼爪)
  drawMechanicalClaw();

  // 5. 繪製水面研究船甲板
  drawResearchBoat();
}

const calmSea = matchMedia("(prefers-reduced-motion: reduce)");
let reef, reefKey;
function paintReef(w,h) {
  const plate=document.createElement("canvas"), p=plate.getContext("2d");
  plate.width=canvas.width; plate.height=canvas.height;
  p.scale(plate.width/w,plate.height/h);
  let seed=178;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const water=p.createLinearGradient(0,0,0,h);
  waters[sector].colors.forEach((c,i)=>water.addColorStop(i/4,c));
  p.fillStyle=water;p.fillRect(0,0,w,h);
  const light=p.createLinearGradient(0,0,0,h*.85);
  light.addColorStop(0,"#bcfff633");light.addColorStop(1,"#59ffef00");
  p.fillStyle=light;
  for(let i=0;i<(sector?6:20);i++){
    let x=rand()*w;
    p.beginPath();p.moveTo(x,0);p.lineTo(x+rand()*w*.085,0);
    p.lineTo(x-w*.18,h);p.lineTo(x-w*.35,h);p.fill();
  }
  for(let i=0;i<(sector?0:420);i++){
    const y=rand()**3*h*.095;
    p.fillStyle="rgba(200,255,246,"+rand()*.28+")";
    p.beginPath();p.ellipse(rand()*w,y,rand()*28,rand()*1.8,-.05,0,7);p.fill();
  }
  for(let i=0;i<300;i++){
    p.fillStyle="rgba(181,255,255,"+rand()*.39+")";
    p.beginPath();p.arc(rand()*w,rand()*h,rand()*1.6,0,7);p.fill();
  }
  if(sector){biome(p,w,h,rand);return plate;}
  for(let layer=0;layer<3;layer++){
    p.fillStyle=["#07365c66","#052849aa","#041b36"][layer];
    p.beginPath();p.moveTo(0,h);
    for(let x=0;x<w+22;x+=20){
      const edge=Math.pow(Math.abs(2*x/w-1),3);
      p.lineTo(x,h*(.81+.068*layer-edge*(.34-.11*layer)-rand()*.064));
    }
    p.lineTo(w,h);p.fill();
  }
  function branch(len,n){
    p.lineWidth=n*1.5;p.beginPath();p.moveTo(0,0);p.quadraticCurveTo(4,-len*.5,0,-len);p.stroke();
    if(n>1) for(const sign of [-1,1]){
      p.save();p.translate(0,-len*(.66+rand()*.34));p.rotate(sign*(rand()*.65+.15));
      branch(len*(.64+rand()*.25),n-1);p.restore();
    }
  }
  p.lineCap="round";
  for(const side of [0,1]){
    p.save();p.translate(side*w,h);p.scale(side?-1:1,1);
    const size=Math.min(w/760,h/510,1.4);p.scale(size,size);
    for(let i=0;i<38;i++){
      p.save();p.translate(rand()*205,-rand()*22);p.rotate(rand()-.5);
      const l=45+rand()*145;
      p.fillStyle=["#055776","#077488","#0a4666"][i%3];
      p.beginPath();p.moveTo(0,0);p.bezierCurveTo(-39,-l*.5,21,-l*.6,4,-l);
      p.bezierCurveTo(50,-l*.52,-12,-l*.48,18,0);p.fill();p.restore();
    }
    for(let i=0;i<5;i++){
      p.save();p.translate(18+i*43,-18);p.rotate(rand()*.6);
      p.strokeStyle=["#119d9d","#ed7180","#ff9a79","#0b899d","#17afad"][i];branch(43-i*5,5);p.restore();
    }
    for(let i=0;i<48;i++){
      p.fillStyle=["#071933","#092742","#0c3754"][i%3];
      p.beginPath();p.ellipse(rand()*275,rand()*36-15,20+rand()*36,rand()*28+10,-.3,0,7);p.fill();
    }
    p.restore();
  }
  return plate;
}
const rig={level:1,slow:0,cell:0,aim:false,flight:false,charged:false};
const slowBtn=document.getElementById("slowSkill"),cellBtn=document.getElementById("pierceCell");
function resetRig(){
  Object.assign(rig,{level:1,slow:0,cell:0,aim:false,flight:false,charged:false});
  paintRig();
}
function paintRig(){
  const rack=document.getElementById("rig");
  rack.dataset.level=rig.level;
  document.getElementById("rigLevel").textContent="Lv."+rig.level+" "+["","機械爪","疾收爪","雷霆爪"][rig.level];
  slowBtn.disabled=!rig.slow;
  cellBtn.disabled=!rig.cell||sector!==2||shields<2;
  slowBtn.setAttribute("aria-pressed",String(rig.aim));
  cellBtn.setAttribute("aria-pressed",String(rig.charged));
  slowBtn.textContent=rig.aim?"取消緩速":"緩速 ×"+rig.slow;
  cellBtn.textContent=rig.charged?"取消充能":"破盾 ×"+rig.cell;
  const hint=rig.aim?"緩速中 · 出爪耗 1 次":rig.slow?"緩速可放慢擺動和魚群":"每連對 2 題獲得緩速";
  document.getElementById("rigHint").textContent=rig.charged?(rig.aim?"緩速中 · ":"")+"已充能，答對破兩層":sector===2&&shields>1&&rig.cell?"點破盾充能，下次答對破兩層":hint;
}
function upgradeRig(){
  const before=rig.level;
  rig.level=Math.max(before,streak>=4?3:streak>=2?2:1);
  if(streak%2===0)rig.slow=Math.min(3,rig.slow+1);
  if(streak%3===0 && shields>1)rig.cell=Math.min(2,rig.cell+1);
  if(shields<=1){rig.cell=0;rig.charged=false;}
  paintRig();
  if(before!==rig.level){
    const tip=document.createElement("div");tip.className="upgradeTip";
    tip.textContent=rig.level===2?"Lv.2 疾收爪 · 收爪加快 25%":"Lv.3 雷霆爪 · 出爪加快 30%";
    document.getElementById("catchFeedback").append(tip);
  }
}
function useRig(key){
  if(!isGameReady||album.open||isPaused||isOver||isCoolingDown||claw.state!=="swinging")return;
  rig[key]=!rig[key];paintRig();
  touchLaunchZone.focus({preventScroll:true});
}
slowBtn.onclick=()=>useRig("aim");
cellBtn.onclick=()=>useRig("charged");
document.getElementById("rig").addEventListener("keydown",e=>e.stopPropagation());
function fury(){return sector===2 && shields>0 && shields<=3;}
function shieldCount(){return rig.charged?2:1;}

const waters=[
  {name:"珊瑚礁",depth:150,colors:["#28bcbd","#087b9b","#085680","#073359","#031833"]},
  {name:"月光水母灣",depth:450,colors:["#8763c8","#553ea8","#382782","#152664","#100f3d"]},
  {name:"星淵海溝",depth:1800,colors:["#144571","#102958","#10153d","#180e30","#090923"]}
];
let sector=0, shields=5, impact=-5000;
function renderRoute(){
  const sea=waters[sector];
  document.getElementById("depthDisplay").textContent=sea.depth+"m";
  document.getElementById("seaTag").textContent=sea.name;
  document.getElementById("routeInfo").textContent=sector===0?"連對 2 題前往月光水母灣":sector===1?"連對 4 題前往星淵海溝":shields?(fury()?"狂暴巨魟 · 魚速 +15%　":"BOSS 星環巨魟　")+"◆".repeat(shields)+"◇".repeat(5-shields):"★ 星環巨魟已收服";
  document.getElementById("routeMap").replaceChildren(...waters.map((w,i)=>{
    const item=document.createElement("div");
    item.className=i===sector?"here":i<sector?"visited":"";
    item.textContent=w.name+" · "+(i===sector?"目前海域":i<sector?"已探索":i*2+" 連對");
    return item;
  }));
}
function explore(){
  let msg="",id=-1;
  if(sector===2 && shields>0){
    const damage=shieldCount();
    if(rig.charged){rig.cell--;rig.charged=false;}
    shields=Math.max(0,shields-damage);impact=performance.now();
    if(!shields){id=9;msg="擊破最後一層護盾！收服星環巨魟";}
    else msg=(damage===2?"雙重破盾！":"破盾成功！")+(fury()&&shields+damage>3?"巨魟狂暴，魚群加速":"還有 "+shields+" 層");
  }else if(sector<2 && streak>=(sector+1)*2){
    sector++;id=6+sector;msg="抵達"+waters[sector].name+" · 發現"+reefBook[id][0];
  }
  if(id>=0)catches[id]=1;
  if(msg){
    const banner=document.createElement("div");
    banner.className="seaReward";banner.textContent=msg;
    document.getElementById("catchFeedback").append(banner);
    renderRoute();
  }
}
function biome(p,w,h,rand){
  if(sector===1){
    for(const [x,y,s] of [[.09,.31,.86],[.91,.54,1],[.76,.2,.44],[.21,.63,.48],[.49,.35,.26]]){
      p.save();p.translate(x*w,y*h);p.scale(s*Math.min(w,h)/540,s*Math.min(w,h)/540);
      p.rotate((x-.5)*.55);p.globalAlpha=.57;
      const glow=p.createRadialGradient(0,0,0,0,0,90);
      glow.addColorStop(0,"#ffb5ffb0");glow.addColorStop(1,"#9b74ff00");p.fillStyle=glow;p.fillRect(-90,-90,180,180);
      p.strokeStyle="#eab7ff";p.lineWidth=1.6;
      for(let a=-3;a<=3;a++){
        p.beginPath();p.moveTo(a*11,0);p.bezierCurveTo(a*13+21,48,a*8-37,67,a*12,100+rand()*65);p.stroke();
      }
      const bell=p.createLinearGradient(0,-46,0,10);bell.addColorStop(0,"#fff9ff");bell.addColorStop(1,"#ec74fc77");p.fillStyle=bell;
      const shell=new Path2D("M-48 2 C-44 -64 44 -64 48 2 Q37 16 24 3 Q12 15 0 4 Q-12 15 -24 3 Q-37 16 -48 2Z");
      p.fill(shell);p.stroke(shell);p.restore();
    }
  }else{
    for(const side of [0,1]){
      p.save();p.translate(side*w,0);p.scale(side?-1:1,1);
      for(let i=0;i<34;i++){
        const x=rand()*w*.31, y=h*(.53+rand()*.3+x/w*.8);
        p.fillStyle=i%2?"#281950":"#182450";p.strokeStyle="#493c8177";p.lineWidth=1;
        p.beginPath();p.moveTo(x-18,h);p.lineTo(x-13,y+39);p.lineTo(x,y);p.lineTo(x+16,y+27);p.lineTo(x+34,h);p.fill();p.stroke();
        p.fillStyle=i%2?"#ff75b9":"#5bf6ff";p.fillRect(x,y,2,9+rand()*28);
      }
      p.restore();
    }
  }
}
function giantRay(c,x,y,size,t){
  c.save();c.translate(x,y);c.scale(size,size);
  const wing=c.createLinearGradient(0,-46,0,49);
  wing.addColorStop(0,"#8affff");wing.addColorStop(.32,"#3872ad");wing.addColorStop(.63,"#311f65");wing.addColorStop(1,"#e064cf");
  function path(d,fill,line,width=2){
    const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p);}
    if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(p);}
  }
  path("M0 10Q48 36 5 46T-63 51",null,"#88a8ff",3);
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);
    const tip=-38+12*Math.sin(t);
    path("M-2 -13 Q38 -21 63 -15 Q105 -12 151 "+tip+" Q120 25 66 32 L75 40 Q42 39 -2 21Z",wing,"#81e7ff");
    path("M38 0 Q93 1 134 "+(tip+11)+" Q99 14 54 20Z","#1b2458");
    path("M55 9 Q79 11 113 "+(tip+22),null,"#fb9aff",3);
    for(let j=0;j<6;j++){c.fillStyle="#9dfbff";c.beginPath();c.arc(43+j*10,25-j*2,2.4-j*.21,0,7);c.fill();}
    c.restore();
  }
  path("M-39 5Q-49 -14 -27 -37L-22 -19Q0 -28 22 -19L27 -37Q49 -14 39 5L17 26L0 33L-17 26Z","#202056","#a9faff");
  for(const side of [-1,1]){
    c.save();c.scale(side,1);path("M9 5L34 -5Q31 12 14 11Z","#ffd372","#fff3aa");
    path("M7 20L24 16L10 24Z","#a985fa");c.restore();
  }
  path("M0 -30L10 -12L0 3L-10 -12Z","#ff73c6","#fff2cf");c.restore();
}
function drawGuardian(){
  if(sector!==2||!shields)return;
  const now=performance.now(),t=calmSea.matches?0:now*.0023;
  const scale=Math.min(viewW/590,viewH/450,1.35);
  const hit=calmSea.matches?0:Math.max(0,1-(now-impact)/540);
  const y=viewH*.425+Math.sin(t)*6-hit*13;
  ctx.save();ctx.globalAlpha=fury() ? 0.98 : 0.8;giantRay(ctx,viewW/2,y,scale,t);
  ctx.lineWidth=2.6;
  if(fury()){
    ctx.save();ctx.translate(viewW/2,y);ctx.scale(scale,scale);ctx.strokeStyle="#ffae63";
    for(let j=0;j<12;j++){
      ctx.rotate(Math.PI/6);ctx.beginPath();ctx.moveTo(0,-82);ctx.lineTo(-4,-91);ctx.lineTo(3,-97);ctx.stroke();
    }
    ctx.restore();
  }
  for(let k=0;k<shields;k++){
    ctx.strokeStyle=(fury()?["#fff2a9","#ff9b51","#ff526e"]:["#63edff","#b191ff","#ff91ce","#78ffce","#ffd273"])[k];
    ctx.beginPath();ctx.ellipse(viewW/2,y,(160+9*k)*scale,(56+8*k)*scale,0,0,7);ctx.stroke();
  }
  ctx.restore();
}

const ranks = [[2,"珊瑚新星"],[3,"追浪高手"],[5,"深海獵手"],[8,"海洋領航員"],[10,"傳奇船長"]];
let ripple=null, victory=null;
function updateChallenge(){
  const rail=document.getElementById("challengeRail");
  const next=ranks.find(([n])=>n>streak && n<=targetQCount-answeredCount+streak);
  const best=ranks.filter(([n])=>n<=maxStreak).pop();
  const goal=next ? "再答對 "+(next[0]-streak)+" 題解鎖「"+next[1]+"」" :
    streak>=10 ? "挑戰更高連對紀錄" : "挑戰連對到最後";
  rail.textContent="連對 "+streak+" 題　"+goal;
  document.getElementById("bestDive").textContent=best?"★ "+best[1]+" · 最佳 "+maxStreak+" 連對":"最佳 "+maxStreak+" 連對";
  document.getElementById("diveSummary").textContent=(best?"★ "+best[1]+"　":"")+"最高連對 "+maxStreak+" 題";
}
function celebrateDive(gain){
  updateChallenge();
  const medal=ranks.find(([n])=>n===streak);
  victory={time:performance.now(),medal:!!medal};
  const title=medal?"★ 解鎖「"+medal[1]+"」":streak>1?streak+" 連對！":"答對了！";
  showCatchFeedback(title+"　+"+gain+" 分","success");
  const box=document.getElementById("catchFeedback");
  box.dataset.medal=medal?"yes":"no";
  const detail=document.createElement("small");
  detail.textContent=(answeredCount>=targetQCount?"任務完成 · ":"")+
    (gain>15?"基本 15 分 ＋ 連對獎勵 "+(gain-15)+" 分":"再接再厲，挑戰連對！");
  box.append(detail);
  if(!calmSea.matches && box.animate){
    box.animate([{scale:".84",opacity:0},{scale:"1.06",opacity:1,offset:.65},{scale:"1"}],{duration:310});
    scoreDisplay.parentElement.animate([{transform:"scale(1)"},{transform:"scale(1.14)",background:"#ffdb61"},{transform:"scale(1)"}],420);
  }
}
function drawCatchEffects(){
  if(calmSea.matches){victory=ripple=null;return;}
  const now=performance.now(), c=ctx;
  c.save();
  if(ripple){
    const u=(now-ripple.time)/640;
    if(u>=1)ripple=null;
    else{
      c.save();c.translate(ripple.x,ripple.y);c.globalAlpha=1-u;
      for(let i=0;i<16;i++){
        const a=i*2.4,r=26+(55+i%4*13)*Math.sqrt(u);
        c.strokeStyle=i%2?"#eaffff":"#5cf8ff";c.lineWidth=2;
        c.beginPath();c.arc(r*Math.cos(a),r*Math.sin(a)-24*u,2+i%5,0,7);c.stroke();
      }
      c.lineWidth=4*(1-u);c.beginPath();c.arc(0,0,26+72*u,0,7);c.stroke();c.restore();
    }
  }
  if(claw.caughtItem){
    c.save();c.translate(claw.originX,claw.originY);c.rotate(-claw.angle);
    for(let i=0;i<12;i++){
      const t=(now/450+i/12)%1;
      c.globalAlpha=1-t;c.fillStyle="#bfffff";c.beginPath();
      c.arc(Math.sin(i*12.1)*(16+t*18),claw.length+22+92*t,1+4*(1-t),0,7);c.fill();
    }
    c.restore();
  }
  if(victory){
    const t=(now-victory.time)/1450;
    if(t>=1)victory=null;
    else for(let i=0;i<(victory.medal?44:22);i++){
      const a=i*2.4,r=(.12+.34*(i%9)/8)*(1-(1-t)**4);
      c.save();c.globalAlpha=Math.min(1,2*(1-t));
      c.translate(viewW*(.5+Math.cos(a)*r),viewH*(.25+Math.sin(a)*r*.62+t*t*.65));
      c.rotate(a+t*6);c.fillStyle=["#fff7bd","#ffca40","#7effed","#ff997f"][i%4];
      if(i%3)c.fillRect(-2,-5,4,10);
      else{
        c.beginPath();
        for(let j=0;j<10;j++){
          const size=j%2?4:10;c.lineTo(size*Math.cos(j*Math.PI/5),size*Math.sin(j*Math.PI/5));
        }
        c.fill();
      }
      c.restore();
    }
  }
  c.restore();
}

function drawOceanBackground(){
  syncLaunchStatus();
  document.getElementById("openBook").disabled=!isGameReady || isPaused || isCoolingDown || claw.state!=="swinging" || !!victory;
  if(!viewW||!viewH)return;
  const key=canvas.width+"x"+canvas.height+":"+sector;
  if(key!==reefKey){reef=paintReef(viewW,viewH);reefKey=key;}
  ctx.drawImage(reef,0,0,viewW,viewH);
  drawGuardian();
  ctx.save();
  const t=calmSea.matches?0:performance.now()*.018;
  ctx.strokeStyle="#b1ffff63";
  for(let i=1;i<=24;i++){
    ctx.beginPath();ctx.arc((i*197%viewW)+5*Math.sin(i+t*.04),viewH-(i*73+t*(1+i%3*.25))%viewH,1+i%5,0,7);ctx.stroke();
  }
  if(claw.state==="swinging"&&!isFreezingRead&&!isCoolingDown){
    ctx.translate(claw.originX,claw.originY);ctx.rotate(-claw.angle);
    const beam=ctx.createLinearGradient(0,0,0,viewH);
    beam.addColorStop(0,"#fff9ad");beam.addColorStop(.85,"#fff8bf55");
    ctx.strokeStyle=beam;ctx.setLineDash([3,9]);ctx.lineWidth=2.5;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(0,claw.length+21);ctx.lineTo(0,viewH);ctx.stroke();
  }
  ctx.restore();
}
const reefBook = [
  ["藍潮魚","弧形背鰭，身披藍色波紋。"],
  ["翡翠魚","三角背鰭像一片綠葉。"],
  ["蜜橘魚","圓鼓鼓的身體配上短背鰭。"],
  ["紫帆魚","高高的紫色背鰭像船帆。"],
  ["極光飛魚","薄荷色長鰭，鰭尖閃著星光。"],
  ["玫瑰蝶魚","桃紅雙翼，尾端帶著白色斑點。"],
  ["黃金皇冠魚","金色扇尾，頭頂有三尖皇冠。"],
  ["月紗燈魚","月光水母灣的旅伴，額前吊著一盞小燈。"],
  ["星焰劍魚","星淵海溝的嚮導，長吻像一道星芒。"],
  ["星環巨魟","巨翼上的星紋守護著海溝。"]
];
const catches = Array(reefBook.length).fill(0);
const album = document.getElementById("fishAlbum");
let currentShoal=[];
function rollShoal(count){
  const ids=shuffleArray([0,1,2,3]).slice(0,count);
  if(count)ids[0]=Math.random()<.5?4:5;
  if(count>1 && Math.random()<.4)ids[1]=6;
  return shuffleArray(ids);
}
function refreshBook(){
  const total=catches.filter(Boolean).length;
  const label=total+" / "+reefBook.length;
  document.getElementById("openBook").textContent="圖鑑 "+label;
  document.getElementById("resultBook").textContent="查看本局圖鑑　"+label;
  document.getElementById("bookCount").textContent=total===reefBook.length?"全圖鑑達成！":label+" 種";
}
function enterCatch(fish){
  const id=fish.kind, first=++catches[id]===1;
  refreshBook();
  const note=document.createElement("div");
  note.className="new-species";
  note.textContent=(first && catches.every(Boolean)?"解鎖全海域收藏家 · ":first && catches.slice(0,7).every(Boolean)?"解鎖珊瑚礁收藏家 · ":first?"首次收錄 · ":"捕獲 · ")+reefBook[id][0]+" × "+catches[id];
  document.getElementById("catchFeedback").append(note);
}
function showBook(){
  if(!isGameReady || album.open || (!isOver && (isPaused || isCoolingDown || claw.state!=="swinging" || victory)))return;
  const grid=document.getElementById("bookGrid");
  grid.replaceChildren();
  reefBook.forEach(([name,info],kind)=>{
    const tile=document.createElement("article"), icon=document.createElement("canvas");
    const tier=kind===9?"首領":kind>=7?"隱藏":kind===6?"黃金":kind>=4?"稀有":"常見";
    tile.className="specimen tier"+tier+(catches[kind]?"":" unknown");
    const tag=document.createElement("span"), title=document.createElement("strong"), desc=document.createElement("p");
    tag.textContent=tier+"　"+(catches[kind]?"× "+catches[kind]:"未收藏");
    const hidden=kind>=7&&!catches[kind];
    title.textContent=hidden?"？？？":name;
    desc.textContent=hidden?["連對 2 題解鎖","連對 4 題解鎖","擊破星環巨魟的 5 層護盾"][kind-7]:info;
    icon.width=300;icon.height=164;icon.setAttribute("aria-hidden","true");
    const pen=icon.getContext("2d");pen.scale(2.45,2.45);
    if(kind===9)giantRay(pen,61,32,.38,0);
    else drawFish({kind,x:kind===8?55:66,y:36,dir:1},pen);
    tile.append(tag,icon,title,desc);grid.append(tile);
  });
  const goal=document.createElement("article");
  goal.className="specimen collection-goal";
  const missing=catches.filter(n=>!n).length;
  const title=document.createElement("strong"),detail=document.createElement("p");
  title.textContent=missing?"還差 "+missing+" 種":"★ 全海域收藏家";
  detail.textContent=missing?(catches.slice(0,7).every(Boolean)?"★ 珊瑚礁收藏家。":"集齊前 7 種解鎖「珊瑚礁收藏家」。")+"集齊 10 種解鎖「全海域收藏家」。":"全圖鑑達成！本局 10 種魚都收齊了。";
  goal.append(title,detail);grid.append(goal);
  const log=document.createElement("article");log.className="specimen collection-goal";
  log.textContent=shields===0?"★ 已收服星環巨魟":sector===2?"剩 "+shields+" 層護盾，答對可破盾":"海溝挑戰 · 連對 4 題召喚首領，擊破 5 層護盾。";
  grid.append(log);
  album.showModal();album.scrollTop=0;
}
document.getElementById("openBook").onclick=showBook;
document.getElementById("resultBook").onclick=showBook;
document.getElementById("closeBook").onclick=()=>album.close();
album.addEventListener("keydown",e=>e.stopPropagation());

const species=[
  ["#91f8ff","#169fee","#1142a3"],
  ["#adffcf","#18c99a","#03665e"],
  ["#fff696","#ffad26","#be461d"],
  ["#ffc6ff","#ac77fa","#562aae"],
  ["#c6fff3","#2ce5d6","#3565cb"],["#ffd2fa","#f66eaa","#9e278a"],["#ffffca","#ffda37","#b36005"],
  ["#ffe4ff","#bf74ff","#48378a"],["#fff190","#ff6749","#952446"]
];
function drawFish(f,c=ctx){
  const i=f.kind, [hi,mid,lo]=species[i];
  const preview=c!==ctx;
  const focus=!preview && document.getElementById("optCard"+f.optIndex).classList.contains("highlight");
  const wave=preview||calmSea.matches?0:Math.sin(performance.now()*.009+i);
  c.save();c.translate(f.x,f.y);
  if(i>=4){
    const aura=c.createRadialGradient(0,0,15,0,0,48);
    aura.addColorStop(0,i===6?"#ffda46ee":"#dbb4ffcc");aura.addColorStop(1,"#ffffff00");
    c.fillStyle=aura;c.fillRect(-48,-48,96,96);
  }
  if(focus){
    c.strokeStyle="#ffed8c";c.lineWidth=3;c.beginPath();c.arc(0,0,45+wave*2,0,7);c.stroke();
    c.fillStyle="#ffed8c";c.fill(new Path2D("M-8 -60H8L0 -50Z"));
  }
  c.save();c.scale(f.dir,1);
  function shape(d,fill,stroke,width=1.6){
    const path=new Path2D(d);c.fillStyle=fill;c.fill(path);
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(path);}
  }
  c.save();c.translate(-22,0);c.scale(1+.12*wave,1);
  shape("M2 0Q-12 -19 -27 -19Q-19 0 -27 19Q-12 19 2 0",mid,hi);
  shape("M0 0L-22 -10L-12 0L-22 10Z",lo);c.restore();
  if(i===4 || i===5){
    for(const sign of [-1,1]){
      c.save();c.scale(1,sign);
      shape(i===4?"M-18 -4L-40 -31Q-8 -31 9 -12Z":"M-20 0Q-53 -34 -22 -30Q-1 -30 10 -8Z",mid,hi);
      shape("M-16 -9L-30 -25L0 -11Z",hi);c.restore();
    }
  }
  if(i===6){
    shape("M-19 -18L-23 -33L-10 -26L-4 -38L4 -26L17 -33L14 -18Z","#ffd023","#fff8b5",2);
    dot(-4,-27,3,"#ff7754");
  }
  if(i===7){
    shape("M-22 -8 Q-52 -42 -14 -24L3 -11Z",mid,hi);
    c.strokeStyle=hi;c.lineWidth=2;c.beginPath();c.moveTo(8,-14);c.quadraticCurveTo(12,-42,36,-25);c.stroke();
    dot(36,-25,6,"#fff6aa");
  }
  if(i===8){
    shape("M-30 -7L-35 -29L7 -9Z",mid,hi);
    shape("M25 -4L61 -6L25 2Z","#ffe584",hi);
  }
  if(i<4)shape(["M-22 -13Q-6 -40 15 -17Z","M-25 -10L-23 -29Q-3 -25 11 -16Z","M-15 -14Q-16 -38 9 -21Z","M-23 -10Q-24 -39 3 -24L14 -14Z"][i],mid,hi);
  shape("M-20 13Q-13 34 8 18Z",mid,hi);
  const body=c.createLinearGradient(0,-23,0,22);
  body.addColorStop(0,hi);body.addColorStop(.48,mid);body.addColorStop(.84,lo);body.addColorStop(1,hi);
  const r=[21,18,25,23,18,22,21,19,13][i];
  c.fillStyle=body;c.beginPath();c.ellipse(2,0,32,r,0,0,7);c.fill();c.strokeStyle="#dfffff";c.lineWidth=1.7;c.stroke();
  c.save();c.clip();
  for(let k=0;k<3;k++){
    c.translate(-8,0);shape("M-13 -23Q-1 -3 -12 24L-17 24Q-6 -3 -19 -23Z","#ffffff60");
  }
  c.restore();
  function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill();}
  if(i>=4){
    for(let k=0;k<3;k++)dot(-33-k*4,3+k*3,1.7,hi);
    for(const x of [-38,32]){
      c.save();c.translate(x,x>0?-22:21);c.scale(1+wave*.18,1+wave*.18);
      shape("M0 -8L2 -2L7 0L2 2L0 8L-2 2L-7 0L-2 -2Z","#fffbd0");c.restore();
    }
  }
  dot(22,-5,7,"white");dot(23,-5,5,"#061d36");dot(24,-7,2,"white");
  c.strokeStyle="#092a44";c.lineWidth=1.8;c.beginPath();c.arc(28,3,5,.2,2.8);c.stroke();
  c.restore();
  if(preview){c.restore();return;}
  c.translate(-4*f.dir,0);dot(0,0,16,"#fff");dot(0,0,14,species[f.optIndex][2]);
  c.textAlign="center";c.textBaseline="middle";c.fillStyle="white";c.font="900 21px Arial";c.fillText(f.letter,0,1);
  c.restore();
}


function drawMechanicalClaw() {
  const tipX = claw.originX + Math.sin(claw.angle) * claw.length;
  const tipY = claw.originY + Math.cos(claw.angle) * claw.length;

  // 釣線
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(claw.originX, claw.originY);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();

  // 鋼爪本體

  ctx.save();
  ctx.translate(tipX, tipY);
  ctx.rotate(-claw.angle);
  if(claw.caughtItem) ctx.translate(0,-26);
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(-6, -4, 12, 8);

  // 爪子開合
  const metal=rig.charged?"#ffb75d":rig.level===3?"#e3a7ff":rig.level===2?"#69ffea":"#ffdc62";
  if(rig.level>1){
    ctx.strokeStyle=metal;ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(0,0,9,0,7);ctx.stroke();
    if(rig.level===3){ctx.fillStyle=metal;ctx.fill(new Path2D("M-4 -10H4L0 -2H6L-5 10L-2 2H-7Z"));}
  }
  if(rig.aim||rig.flight||rig.charged){
    ctx.strokeStyle=rig.charged?"#ffcf4f":"#78fff1";ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(0,4,22,0,7);ctx.stroke();
  }
  ctx.strokeStyle=metal;
  ctx.lineWidth = 5; ctx.lineJoin="round";ctx.lineCap="round";
  ctx.beginPath();
  ctx.moveTo(-6, 2);
  ctx.lineTo(-14, 12);
  ctx.lineTo(-8, 16);
  ctx.moveTo(6, 2);
  ctx.lineTo(14, 12);
  ctx.lineTo(8, 16);
  ctx.stroke();

  ctx.restore();
}

function drawResearchBoat(){
  ctx.save();ctx.translate(viewW/2,0);
  ctx.fillStyle="#102d47";ctx.strokeStyle="#ffca55";ctx.lineWidth=4;
  const hull=new Path2D("M-64 -6L-45 15H45L64 -6Z");ctx.fill(hull);ctx.stroke(hull);
  for(let i=-2;i<=2;i++){
    ctx.fillStyle=i?"#6cf6fa":"#ffc44e";ctx.beginPath();ctx.arc(i*18,i?6:14,i?4:10,0,7);ctx.fill();
  }
  ctx.fillStyle="#173148";ctx.beginPath();ctx.arc(0,14,5,0,7);ctx.fill();ctx.restore();
}

function gameMainLoop() {
  if (!isPaused && !isOver && !album.open) {
    updateFishingPhysics();
    renderScene();
  }
  requestAnimationFrame(gameMainLoop);
}

// ==========================================================================
// 5. 課堂計時器與 Classroom 截圖證書
// ==========================================================================

function startNewFishingSession() {
  const urlParams = new URLSearchParams(window.location.search);
  targetQCount = parseInt(urlParams.get("qcount") || urlParams.get("count")) || 10;
  if (urlParams.get("mode")) playMode = urlParams.get("mode");
  const isTimerOff = urlParams.get("timer") === "off";

  answeredCount = 0;
  questionAttempts = 0;
  isQuestionFailed = false;
  score = 0;
  streak = 0;
  maxStreak = 0;
  sector=0;shields=5;impact=-5000;resetRig();renderRoute();
  catches.fill(0); refreshBook();
  ripple=victory=null;
  updateChallenge();
  isPaused = false;
  isOver = false;
  isCoolingDown = false;
  isFreezingRead = false;
  remainingSeconds = gameMinutes * 60;

  scoreDisplay.textContent = score;
  streakBadge.classList.add("hidden");
  cooldownOverlay.classList.add("hidden");

  // 🎣 完整重設機械吊爪物理狀態與捕獲物，防止舊魚殘留或錯誤計分
  claw.state = "swinging";
  claw.length = 30;
  claw.caughtItem = null;
  claw.originX = viewW / 2;
  claw.originY = 16;

  clearInterval(timerInterval);
  clearInterval(cooldownTimer);
  if (isTimerOff) {
    timerDisplay.textContent = "特教無壓力";
  } else {
    const m = Math.floor(remainingSeconds / 60).toString().padStart(2, "0");
    const s = (remainingSeconds % 60).toString().padStart(2, "0");
    timerDisplay.textContent = `${m}:${s}`;
    startTimer();
  }
  presentNextQuestion();
}

function startTimer() {
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (isPaused || album.open) return;
    remainingSeconds--;
    const m = Math.max(0, Math.floor(remainingSeconds / 60)).toString().padStart(2, "0");
    const s = Math.max(0, remainingSeconds % 60).toString().padStart(2, "0");
    timerDisplay.textContent = `${m}:${s}`;

    if (remainingSeconds <= 0) {
      clearInterval(timerInterval);
      endFishingSession();
    }
  }, 1000);
}

function togglePause() {
  isPaused = !isPaused;
  pauseModal.classList.toggle("hidden", !isPaused);
}

function endFishingSession() {
  isOver = true;
  clearInterval(timerInterval);

  const urlParams = new URLSearchParams(window.location.search);
  const isDispatchMode = urlParams.has("unit") || urlParams.has("mode") || urlParams.has("qcount") || urlParams.has("dispatch");

  if (isDispatchMode && typeof showScoreSubmitModal === 'function') {
    const elapsedSec = Math.max(0, (gameMinutes * 60) - remainingSeconds);
    const elapsedM = Math.floor(elapsedSec / 60);
    const elapsedS = elapsedSec % 60;
    const durationStr = `${elapsedM} 分 ${elapsedS} 秒`;

    showScoreSubmitModal({
      gameTitle: '生物大釣手：黃金深海大捕撈',
      score: score,
      scoreDisplay: `${score} 分 (共答對 ${answeredCount} 題)`,
      duration: durationStr,
      onBonusChallenge: () => {
        // 🔥 挑戰加碼 10 題：重置題數、物理吊爪狀態與加碼時間，再抓 10 題！
        answeredCount = 0;
        targetQCount = 10;
        isOver = false;
        isPaused = false;
        isCoolingDown = false;
        isFreezingRead = false;
        cooldownOverlay.classList.add("hidden");
        claw.state = "swinging";
        claw.length = 30;
        claw.caughtItem = null;
        claw.originX = viewW / 2;
        claw.originY = 16;

        // ⚡ 關鍵修復：重新給予充裕的加碼挑戰時間 (依 gameMinutes 預設 5 分鐘)，避免 remainingSeconds <= 0 導致 1 秒內又強制跳回結算視窗！
        remainingSeconds = (gameMinutes || 5) * 60;
        clearInterval(timerInterval);
        clearInterval(cooldownTimer);

        const urlParams = new URLSearchParams(window.location.search);
        const isTimerOff = urlParams.get("timer") === "off";
        if (isTimerOff) {
          timerDisplay.textContent = "特教無壓力";
        } else {
          const m = Math.floor(remainingSeconds / 60).toString().padStart(2, "0");
          const s = (remainingSeconds % 60).toString().padStart(2, "0");
          timerDisplay.textContent = `${m}:${s}`;
          startTimer();
        }

        idModal.classList.add("hidden");
        certModal.classList.add("hidden");
        pauseModal.classList.add("hidden");

        prepareQuestionPool().then(() => {
          presentNextQuestion();
        });
      },
      onSuccess: (payload) => {
        idModal.classList.remove("hidden");
      },
      onClose: () => {
        idModal.classList.remove("hidden");
      }
    });
  } else {
    // 老師自由測試模式，直接打開憑證視窗
    idModal.classList.remove("hidden");
  }
}

function handleGenerateCert() {
  const st = (window.BioGameSuite && window.BioGameSuite.getStudent) ? window.BioGameSuite.getStudent() : {};
  const cVal = st.class || classInput.value.trim() || "701";
  const sVal = st.name ? `${st.seat} 號 ${st.name}` : (seatInput.value.trim() || "01 號");
  idModal.classList.add("hidden");

  certHeroText.textContent = `${cVal} 班 ${sVal}`;
  certVerifyCode.textContent = `FISH-${Math.floor(1000 + Math.random() * 9000)}`;
  certScoreText.textContent = `${score} 分`;
  certStreakText.textContent = `${maxStreak} 題 Combo`;

  const now = new Date();
  certTimeText.textContent = `認證時間：${now.getFullYear()}/${(now.getMonth() + 1).toString().padStart(2, '0')}/${now.getDate().toString().padStart(2, '0')} ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

  certModal.classList.remove("hidden");
}
function triggerFishingGasSubmit() {
  if (typeof showScoreSubmitModal === "function") {
    showScoreSubmitModal({
      gameTitle: "生物大釣手：海洋生態捕撈",
      score: score,
      scoreDisplay: score + " 分",
      duration: "捕撈結算",
      gameId: "fishing",
      initialClass: ((window.BioGameSuite && window.BioGameSuite.getStudent) ? window.BioGameSuite.getStudent().class : "") || classInput?.value?.trim() || "701",
      initialSeat: ((window.BioGameSuite && window.BioGameSuite.getStudent) ? window.BioGameSuite.getStudent().seat : "") || seatInput?.value?.trim() || "01",
      initialName: ((window.BioGameSuite && window.BioGameSuite.getStudent) ? window.BioGameSuite.getStudent().name : "") || "生態大釣手"
    });
  }
}

window.startGame = function() {
  if (!isGameReady) {
    pendingStartGame = true;
    return;
  }
  isPaused = false;
  const isTimerOff = new URLSearchParams(window.location.search).get("timer") === "off";
  if (!isTimerOff) startTimer();
};


// Local presentation helpers. Never select questions, award points or submit data.
let fishingFeedbackTimer;
let lastLaunchLabel = "";
function syncMissionProgress() {
  const label = document.getElementById("missionProgress");
  const fill = document.getElementById("missionFill");
  const track = document.getElementById("missionTrack");
  if (!label || !fill || !track) return;
  const completed = Math.min(answeredCount, targetQCount);
  label.textContent = "已完成 " + completed + " / " + targetQCount;
  fill.style.width = Math.min(100, completed / Math.max(1, targetQCount) * 100) + "%";
  track.setAttribute("aria-valuenow", completed);
  track.setAttribute("aria-valuemax", targetQCount);
}
function showCatchFeedback(message, kind) {
  const feedback = document.getElementById("catchFeedback");
  if (!feedback) return;
  clearTimeout(fishingFeedbackTimer);
  feedback.textContent = message;
  feedback.dataset.kind = kind;
  feedback.classList.add("visible");
  fishingFeedbackTimer = setTimeout(() => feedback.classList.remove("visible"), 1600);
}
function syncLaunchStatus() {
  const label = document.getElementById("launchStatus");
  if (!label) return;
  const text = isOver ? "本次捕撈結束" : isPaused ? "準備出海 · 等待開始" : isCoolingDown ? "絞盤冷卻中 · 稍後再出爪" : isFreezingRead ? "先讀題與選項 · 聲納定位中" : claw.state === "extending" ? "機械爪出擊中" : claw.state === "retracting" ? (claw.caughtItem ? "已捕獲 · 收爪確認中" : "收爪中 · 準備再次瞄準") : "虛線對準目標時，點海面出爪";
  if (text !== lastLaunchLabel) {
    label.textContent = text; lastLaunchLabel = text;
    document.querySelector(".fishing-app").dataset.claw = claw.state;
  }
}
function initFishingPresentation() {
  document.querySelectorAll(".opt-card").forEach(card => {
    card.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.code === "Space") { e.preventDefault(); card.click(); }
    });
  });
  touchLaunchZone.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.code === "Space" || e.key === "ArrowDown") {
      e.preventDefault(); initAudio(); triggerClawLaunch();
    }
  });
}

if(new URLSearchParams(location.search).get("preview")==="teacher") document.querySelector(".fishing-app").classList.add("teacher-view");

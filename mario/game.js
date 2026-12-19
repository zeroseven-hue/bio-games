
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
 * 超級馬力歐生物闖關 (Mario Bio-Quest) - 專業教學強固版核心引擎 V3.5
 * 1. 火柴人肢體跑步與跳躍動畫 (邁步擺臂 `.running` + 躍進頂磚 `.jumping`)。
 * 2. 4 大主題關卡與專屬生物裝飾 (森林 🌲 ➔ 洞穴 🦇 ➔ 海底 🐠 ➔ 城堡 🔥)。
 * 3. 洞穴/海底/城堡 100% 移除雲朵，加入蝙蝠、老鼠、魚群、水泡與火焰粒子！
 * 4. 100% 不重複 Fisher-Yates 洗牌佇列，單元內絕對不出重複題。
 * 5. 高對比標籤文字防護，確保黑底與岩漿色彩下 100% 清晰可讀。
 */

// 4 大主題關卡設定 (預設關卡單元，有 URL 派卷時將自動切換為教師指定單元)
const STAGE_CONFIG = [
  { stageKey: "1", title: "第 1 關 (綠意森林)", unitFile: "翰林版/bio01/bio01_1-2科學方法.json", bgClass: "stage-forest", badge: "🌲 關卡 1/4 (森林關)", stepsNeeded: 5 },
  { stageKey: "2", title: "第 2 關 (地底洞穴)", unitFile: "翰林版/bio01/bio01_2-2細胞構造.json", bgClass: "stage-cave", badge: "🪨 關卡 2/4 (洞穴關)", stepsNeeded: 5 },
  { stageKey: "3", title: "第 3 關 (水底世界)", unitFile: "翰林版/bio01/bio01_2-3物質進出細胞的方式.json", bgClass: "stage-water", badge: "🌊 關卡 3/4 (海底關)", stepsNeeded: 5 },
  { stageKey: "4", title: "第 4 關 (岩漿城堡)", unitFile: "翰林版/bio01/bio01_3-2酵素.json", bgClass: "stage-castle", badge: "🌋 關卡 4/4 (城堡關)", stepsNeeded: 5 }
];

// 關鍵字高亮正則
const HIGHLIGHT_KEYWORDS = ["不屬於", "錯誤的是", "錯誤", "缺乏", "最小", "最大", "不包含", "最不可能", "無法"];

// 每關專屬世界標題與怪物互動演出設定
const STAGE_PRESENTATION = [
  { caption: "WORLD 1-1 / MUSHROOM FOREST", defeatClass: "enemy-stomped", winText: "完美踩踏！", hurtText: "哇！踩到毒菇", pipeTip: "提示：看清楚關鍵字再答題喔！" },
  { caption: "WORLD 2-1 / CRYSTAL CAVERN", defeatClass: "enemy-spun", winText: "神級閃避！", hurtText: "哎呀！被老鼠撞了", pipeTip: "洞穴晶鼠怕高跳，答對就能彈飛牠！" },
  { caption: "WORLD 3-1 / CORAL REEF", defeatClass: "enemy-bubbled", winText: "破浪前進！", hurtText: "刺球充氣反擊！", pipeTip: "深海河豚氣鼓鼓，答對吹出大水泡！" },
  { caption: "WORLD 4-1 / LAVA FORTRESS", defeatClass: "enemy-extinguished", winText: "烈焰終結！", hurtText: "好燙！快閃火球", pipeTip: "最後一關！衝向城堡終點旗桿吧！" }
];

// 全域狀態
let currentStageIndex = 0; // 0=森林, 1=洞穴, 2=海底, 3=城堡
let currentStepInStage = 0; // 0~5
let hearts = 3;
let coins = 0;
let comboStreak = 0;
let isAnsweringLocked = false;
let isTextZoomed = false;
let isTeacherFrozen = false;
let isSoundMuted = false;

let dispatchedUnitTitle = "";
let isDispatchMode = false;
let targetQCount = 20; // 4關每關5題 = 20題，全破4關
let totalAnsweredCount = 0;
let activeFeedbackTimer = null;
let activeAnimTimer = null;
let activeTimers = [];
let reactionTimer = null;

let allManifestUnits = [];
let rawQuestionsByUnit = {}; // 原始題庫字典
let questionPoolByUnit = {}; // 獨立洗牌佇列，保證不重複
let currentActiveQuestion = null;
let currentCertCode = "";
let audioCtx = null;

// DOM 元素引用
const heartBox = document.getElementById("heartBox");
const stageBadge = document.getElementById("stageBadge");
const coinCount = document.getElementById("coinCount");
const stageScene = document.getElementById("stageScene");
const sceneCaption = document.getElementById("sceneCaption");
const worldProgressMap = document.getElementById("worldProgressMap");
const comboBadge = document.getElementById("comboBadge");
const bgDecor = document.getElementById("bgDecor");
const warpPipe = document.getElementById("warpPipe");
const goalFlagpole = document.getElementById("goalFlagpole");
const stageEnemy = document.getElementById("stageEnemy");
const stageFxLayer = document.getElementById("stageFxLayer");
const marioChar = document.getElementById("marioChar");
const heroReactionEl = marioChar ? marioChar.querySelector(".explorer-reaction") : null;
const steppedPath = document.getElementById("steppedPath");

const quizContainer = document.getElementById("quizContainer");
const currentUnitTitle = document.getElementById("currentUnitTitle");
const poolCounter = document.getElementById("poolCounter");
const quizStem = document.getElementById("quizStem");
const quizOptions = document.getElementById("quizOptions");

const btnZoomText = document.getElementById("btnZoomText");
const btnFreeze = document.getElementById("btnFreeze");
const btnToggleTeacher = document.getElementById("btnToggleTeacher");
const teacherPanel = document.getElementById("teacherPanel");
const btnApplyTeacherSettings = document.getElementById("btnApplyTeacherSettings");
const selectStageA = document.getElementById("selectStageA");
const selectStageB = document.getElementById("selectStageB");
const selectStageC = document.getElementById("selectStageC");
const selectStageD = document.getElementById("selectStageD");
const btnSound = document.getElementById("btnSound");
const btnReset = document.getElementById("btnReset");

// Modals
const memoModal = document.getElementById("memoModal");
const memoText = document.getElementById("memoText");
const btnCloseMemo = document.getElementById("btnCloseMemo");
const stageClearModal = document.getElementById("stageClearModal");
const stageClearTitle = document.getElementById("stageClearTitle");
const stageClearDesc = document.getElementById("stageClearDesc");
const btnNextStage = document.getElementById("btnNextStage");
const failModal = document.getElementById("failModal");
const btnRetryStage = document.getElementById("btnRetryStage");

const studentIdModal = document.getElementById("studentIdModal");
const inputClass = document.getElementById("inputClass");
const inputSeat = document.getElementById("inputSeat");
const btnGenerateCert = document.getElementById("btnGenerateCert");
const certModal = document.getElementById("certModal");
const certStudentInfo = document.getElementById("certStudentInfo");
const certCode = document.getElementById("certCode");
const certCoins = document.getElementById("certCoins");
const certTimestamp = document.getElementById("certTimestamp");
const btnCloseCert = document.getElementById("btnCloseCert");

const teacherFreezeModal = document.getElementById("teacherFreezeModal");
const btnUnfreeze = document.getElementById("btnUnfreeze");
const snapshotModal = document.getElementById("snapshotModal");
const btnRestoreSnapshot = document.getElementById("btnRestoreSnapshot");
const btnDiscardSnapshot = document.getElementById("btnDiscardSnapshot");

// 頁面初始化
window.addEventListener("DOMContentLoaded", async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const unitParam = urlParams.get("unit") || urlParams.get("file");

  if (!unitParam) {
    showNoDispatchBlocker();
    return;
  }

  initEventListeners();
  await loadManifestAndUnits();
  setupTeacherDropdowns();
  const hasSnapshot = checkSnapshotOnLoad();
  if (!hasSnapshot) {
    startNewGame();
  }
});

function showNoDispatchBlocker() {
  const wrapper = document.querySelector(".game-wrapper") || document.body;
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.id = "noDispatchBlockerOverlay";
  overlay.style.zIndex = "999999";
  overlay.innerHTML = `
    <div class="modal-box" style="text-align:center; padding:32px 24px; max-width:440px; background:#ffffff; border:3px solid #d97706; border-radius:18px; box-shadow:0 20px 45px rgba(0,0,0,0.3);">
      <div style="font-size:3.2rem; margin-bottom:12px;">🔒</div>
      <h2 style="font-size:1.45rem; color:#451a03; margin-bottom:12px; font-weight:900;">課堂測驗守門員</h2>
      <p style="font-size:1rem; color:#78350f; line-height:1.6; margin-bottom:20px;">
        本遊戲為<b>國中生物課堂專屬評量平台</b>。<br>
        目前尚未帶入派卷參數，學生請掃描教室白板上的 QR Code 進入作答！
      </p>
      <div style="display:flex; flex-direction:column; gap:10px;">
        <button id="btnTeacherFreePlay" class="btn-action" style="background:linear-gradient(135deg, #16a34a, #15803d); color:#ffffff; font-weight:800; padding:12px 20px; border-radius:12px; border:none; cursor:pointer;">
          👩‍🏫 教師免派卷快速體驗 / 備課測試 ➜
        </button>
        <a href="../index.html" class="btn-action" style="display:inline-block; text-decoration:none; background:linear-gradient(135deg, #ea580c, #c2410c); color:#ffffff; font-weight:800; padding:12px 20px; border-radius:12px;">
          🏠 返回生物遊戲大廳
        </a>
      </div>
    </div>
  `;
  wrapper.appendChild(overlay);

  document.getElementById("btnTeacherFreePlay")?.addEventListener("click", async () => {
    overlay.remove();
    initEventListeners();
    await loadManifestAndUnits();
    setupTeacherDropdowns();
    const hasSnapshot = checkSnapshotOnLoad();
    if (!hasSnapshot) {
      startNewGame();
    }
  });
}

// 1. 初始化事件監聽
function initEventListeners() {
  document.addEventListener("click", unlockAudioContext, { once: true });
  document.addEventListener("touchstart", unlockAudioContext, { once: true });

  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
    if (e.code === "Space") {
      e.preventDefault();
      toggleTeacherFreeze();
    } else if (e.code === "ArrowUp") {
      e.preventDefault();
      triggerPlayfulHeroHop();
    }
  });

  window.addEventListener("resize", () => {
    syncHeroToStep(currentStepInStage, false);
  });

  if (marioChar) {
    marioChar.addEventListener("click", triggerPlayfulHeroHop);
  }

  if (warpPipe) {
    warpPipe.addEventListener("click", triggerWarpPipePeek);
  }

  btnZoomText.addEventListener("click", () => {
    isTextZoomed = !isTextZoomed;
    quizContainer.classList.toggle("zoomed-text", isTextZoomed);
  });

  btnFreeze.addEventListener("click", toggleTeacherFreeze);
  btnUnfreeze.addEventListener("click", toggleTeacherFreeze);

  btnToggleTeacher.addEventListener("click", () => {
    teacherPanel.classList.toggle("hidden");
  });

  btnApplyTeacherSettings.addEventListener("click", applyTeacherSettings);

  btnSound.addEventListener("click", () => {
    isSoundMuted = !isSoundMuted;
    btnSound.textContent = isSoundMuted ? "🔇" : "🔊";
  });

  btnReset.addEventListener("click", () => {
    if (confirm("確定要重新啟動遊戲嗎？")) {
      clearAllActiveTimers();
      startNewGame();
    }
  });

  btnCloseMemo.addEventListener("click", () => {
    closeModal(memoModal);
    renderCurrentQuestion();
    isAnsweringLocked = false;
  });

  btnNextStage.addEventListener("click", () => {
    closeModal(stageClearModal);
    advanceToNextStage();
  });

  btnRetryStage.addEventListener("click", () => {
    closeModal(failModal);
    clearAllActiveTimers();
    hearts = 3;
    comboStreak = 0;
    currentStepInStage = 0;
    updateUI();
    renderCurrentQuestion();
    isAnsweringLocked = false;
  });

  btnGenerateCert.addEventListener("click", generateCertificate);
  
  document.getElementById("btnSubmitScoreGas")?.addEventListener("click", () => {
    if (typeof showScoreSubmitModal === "function") {
      const c = parseInt(document.getElementById("certCoins")?.textContent || "0", 10) || coins;
      const finalScore = Math.min(100, Math.round((totalAnsweredCount / targetQCount) * 100)) || Math.min(100, coins / 2);
      const clearedAll = (currentStageIndex >= STAGE_CONFIG.length - 1 && currentStepInStage >= 5);
      const durationText = clearedAll ? "4關全破" : `完成至第 ${currentStageIndex + 1} 關 (${totalAnsweredCount}/${targetQCount} 題)`;
      showScoreSubmitModal({
        gameTitle: "超級瑪利歐：生物冒險王",
        gameId: "mario",
        score: finalScore,
        scoreDisplay: `${finalScore} 分 (${c} 🪙 · 答對 ${totalAnsweredCount}/${targetQCount} 題)`,
        duration: durationText,
        initialClass: ((window.BioGameSuite && window.BioGameSuite.getStudent) ? window.BioGameSuite.getStudent().class : "") || inputClass?.value?.trim() || "701",
        initialSeat: ((window.BioGameSuite && window.BioGameSuite.getStudent) ? window.BioGameSuite.getStudent().seat : "") || inputSeat?.value?.trim() || "01",
        initialName: ((window.BioGameSuite && window.BioGameSuite.getStudent) ? window.BioGameSuite.getStudent().name : "") || "冒險勇士"
      });
    }
  });
  btnCloseCert.addEventListener("click", () => {
    closeModal(certModal);
    startNewGame();
  });

  btnRestoreSnapshot.addEventListener("click", restoreSnapshot);
  btnDiscardSnapshot.addEventListener("click", () => {
    closeModal(snapshotModal);
    localStorage.removeItem("mario_snapshot_v3.5");
    startNewGame();
  });
}

// 2. 音效系統 (Web Audio 8-bit Synth)
function unlockAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

function playTone(freq, type, duration, delay = 0, vol = 0.1) {
  if (isSoundMuted || isTeacherFrozen) return;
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

function playJumpSound() {
  if (isSoundMuted || isTeacherFrozen) return;
  unlockAudioContext();
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "square";
    const t = audioCtx.currentTime;
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.13);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    osc.start(t);
    osc.stop(t + 0.16);
  } catch (e) {}
}

function playCoinSound(streak = 1) {
  playTone(987.77, "square", 0.08, 0, 0.11);
  playTone(1318.51, "square", 0.24, 0.075, 0.13);
  if (streak >= 3) {
    playTone(1567.98, "triangle", 0.2, 0.16, 0.11);
  }
}

function playStompSound() {
  if (isSoundMuted || isTeacherFrozen) return;
  unlockAudioContext();
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    const t = audioCtx.currentTime;
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(120, t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.15);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
    osc.start(t);
    osc.stop(t + 0.18);
  } catch (e) {}
}

function playPipeSound() {
  playTone(392, "square", 0.07, 0, 0.07);
  playTone(293.66, "square", 0.09, 0.06, 0.07);
}

function playWrongSound() {
  playTone(330, "sawtooth", 0.11, 0, 0.12);
  playTone(247, "sawtooth", 0.13, 0.09, 0.12);
  playTone(165, "sawtooth", 0.22, 0.19, 0.13);
}

function playStageClearSound() {
  [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((freq, idx) => {
    playTone(freq, "square", idx === 5 ? 0.34 : 0.11, idx * 0.095, 0.12);
  });
}

// 3. 試題校驗與載入題庫
function getCorrectAnswerIndex(q) {
  if (!q || !Array.isArray(q.options) || q.options.length < 2) return -1;
  if (typeof q.answer === "number" && q.answer >= 0 && q.answer < q.options.length && Boolean(q.options[q.answer])) {
    return q.answer;
  }
  if (typeof q.answer === "string") {
    const trimmed = q.answer.trim().toUpperCase();
    const idx = ["A", "B", "C", "D"].indexOf(trimmed);
    if (idx >= 0 && idx < q.options.length && Boolean(q.options[idx])) {
      return idx;
    }
    const directIdx = q.options.findIndex(opt => opt && opt.trim() === q.answer.trim());
    if (directIdx >= 0) return directIdx;
  }
  return -1;
}

function sanitizeQuestions(list) {
  if (!Array.isArray(list)) return [];
  const seenStems = new Set();
  const valid = [];
  for (const q of list) {
    if (!q || !q.question || typeof q.question !== "string" || !Array.isArray(q.options) || q.options.length < 2) continue;
    const correctIdx = getCorrectAnswerIndex(q);
    if (correctIdx === -1) continue;
    const stem = q.question.trim();
    if (seenStems.has(stem)) continue;
    seenStems.add(stem);
    valid.push({ ...q, answer: correctIdx });
  }
  return valid;
}

async function loadManifestAndUnits() {
  const urlParams = new URLSearchParams(window.location.search);
  const unitParam = urlParams.get("unit") || urlParams.get("file");
  const qcountParam = parseInt(urlParams.get("qcount") || urlParams.get("count"), 10);
  if (qcountParam && qcountParam > 0) targetQCount = qcountParam;

  try {
    const res = await fetch("../questions/manifest.json");
    if (res.ok) {
      const manifest = await res.json();
      allManifestUnits = manifest.units || [];
    }
  } catch (err) {
    console.warn("Manifest 載入警告:", err);
  }

  // 1. 若有 URL 派卷單元，精準載入指定題庫並鎖定派卷
  if (unitParam) {
    isDispatchMode = true;
    const targetUnit = decodeURIComponent(unitParam).trim();
    const fetchPath = targetUnit.endsWith('.json') ? `../questions/${targetUnit}` : `../questions/${targetUnit}.json`;
    try {
      const qRes = await fetch(fetchPath);
      if (qRes.ok) {
        const qData = await qRes.json();
        const rawList = qData.questions || (Array.isArray(qData) ? qData : []);
        const sanitized = sanitizeQuestions(rawList);
        rawQuestionsByUnit[targetUnit] = sanitized;
        dispatchedUnitTitle = qData.unitTitle || targetUnit;

        // 將 4 大關卡出題單元全部鎖定為該指定題庫
        STAGE_CONFIG.forEach(stage => {
          stage.unitFile = targetUnit;
        });
      }
    } catch (e) {
      console.warn("載入派發單元失敗:", e);
    }

    // 派卷模式下停用齒輪換單元按鈕，避免派卷被手動竄改
    if (btnToggleTeacher) {
      btnToggleTeacher.style.display = "none";
    }
  } else {
    // 2. 僅在非派卷模式下預載 manifest 前 4 個單元
    for (let i = 0; i < Math.min(4, allManifestUnits.length); i++) {
      const u = allManifestUnits[i];
      if (!rawQuestionsByUnit[u.file]) {
        try {
          const qRes = await fetch(`../questions/${u.file}`);
          if (qRes.ok) {
            const qData = await qRes.json();
            const rawList = qData.questions || (Array.isArray(qData) ? qData : []);
            rawQuestionsByUnit[u.file] = sanitizeQuestions(rawList);
          }
        } catch (e) {}
      }
    }

    if (allManifestUnits.length >= 4) {
      STAGE_CONFIG[0].unitFile = allManifestUnits[0].file;
      STAGE_CONFIG[1].unitFile = allManifestUnits[1].file;
      STAGE_CONFIG[2].unitFile = allManifestUnits[2].file;
      STAGE_CONFIG[3].unitFile = allManifestUnits[3].file;
    }
  }
}

function setupTeacherDropdowns() {
  if (isDispatchMode) return;
  const selects = [selectStageA, selectStageB, selectStageC, selectStageD];
  selects.forEach((sel, idx) => {
    sel.innerHTML = "";
    allManifestUnits.forEach((u) => {
      const opt = document.createElement("option");
      opt.value = u.file;
      opt.textContent = u.title;
      if (STAGE_CONFIG[idx].unitFile === u.file) opt.selected = true;
      sel.appendChild(opt);
    });
  });
}

function applyTeacherSettings() {
  if (isDispatchMode) {
    alert("⚠️ 目前為課堂派卷鎖定模式，無法手動變更單元！");
    teacherPanel.classList.add("hidden");
    return;
  }
  STAGE_CONFIG[0].unitFile = selectStageA.value;
  STAGE_CONFIG[1].unitFile = selectStageB.value;
  STAGE_CONFIG[2].unitFile = selectStageC.value;
  STAGE_CONFIG[3].unitFile = selectStageD.value;

  questionPoolByUnit = {};
  teacherPanel.classList.add("hidden");
  startNewGame();
}

// 4. 100% 不重複 Fisher-Yates 洗牌佇列
function getNextQuestionFromPool(unitFile) {
  if (!questionPoolByUnit[unitFile] || questionPoolByUnit[unitFile].length === 0) {
    let rawList = rawQuestionsByUnit[unitFile];
    if (!rawList || rawList.length === 0) {
      const firstAvailable = Object.values(rawQuestionsByUnit).find(l => Array.isArray(l) && l.length > 0);
      rawList = firstAvailable || getFallbackQuestions();
    }
    questionPoolByUnit[unitFile] = shuffleArray([...rawList]);
  }
  return questionPoolByUnit[unitFile].pop();
}

function shuffleArray(arr) {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function getFallbackQuestions() {
  return [
    { id: 1, question: "下列何者為生物體行光合作用的主要器官？", options: ["根", "莖", "葉", "花"], answer: 2, explanation: "葉肉細胞內含有大量葉綠體，為光合作用之主場所。" },
    { id: 2, question: "下列哪一種變因是在實驗中刻意改變的唯一因素？", options: ["控制變因", "操作變因", "應變變因", "環境變因"], answer: 1, explanation: "實驗組與對照組之間刻意改變的單一因素稱為操作變因。" }
  ];
}

// 5. 遊戲主流程與 UI / 背景裝飾動態更新
function scheduleStageTimer(fn, ms) {
  const id = setTimeout(() => {
    activeTimers = activeTimers.filter(t => t !== id);
    fn();
  }, ms);
  activeTimers.push(id);
  return id;
}

function clearAllActiveTimers() {
  if (activeFeedbackTimer) {
    clearTimeout(activeFeedbackTimer);
    activeFeedbackTimer = null;
  }
  if (activeAnimTimer) {
    clearTimeout(activeAnimTimer);
    activeAnimTimer = null;
  }
  activeTimers.forEach(id => clearTimeout(id));
  activeTimers = [];
}

function setHeroPose(pose) {
  if (marioChar) marioChar.dataset.pose = pose;
}

function showHeroReaction(text, type = "correct", durationMs = 1100) {
  if (!marioChar || !heroReactionEl) return;
  if (reactionTimer) {
    clearTimeout(reactionTimer);
    reactionTimer = null;
  }
  if (!text) {
    delete marioChar.dataset.feedback;
    heroReactionEl.textContent = "";
    return;
  }
  marioChar.dataset.feedback = type;
  heroReactionEl.textContent = text;
  if (durationMs > 0) {
    reactionTimer = setTimeout(() => {
      delete marioChar.dataset.feedback;
      heroReactionEl.textContent = "";
      reactionTimer = null;
    }, durationMs);
  }
}

function updateWorldProgressMap() {
  if (!worldProgressMap) return;
  const nodes = worldProgressMap.querySelectorAll(".world-node");
  nodes.forEach((node, idx) => {
    node.classList.toggle("is-current", idx === currentStageIndex);
    node.classList.toggle("is-cleared", idx < currentStageIndex);
  });
}

function updateComboBadge() {
  if (!comboBadge) return;
  if (comboStreak >= 2) {
    comboBadge.textContent = `🔥 連擊 x${comboStreak}`;
    comboBadge.classList.remove("hidden");
  } else {
    comboBadge.classList.add("hidden");
  }
  if (marioChar) {
    if (comboStreak >= 3) {
      marioChar.dataset.streak = "super";
    } else {
      delete marioChar.dataset.streak;
    }
  }
}

function getStepCenterX(stepIdx) {
  if (!stageScene || !steppedPath) return null;
  const clamped = Math.max(0, Math.min(5, stepIdx));
  const stepEl = steppedPath.querySelector(`.step[data-step="${clamped}"]`);
  if (!stepEl) return null;
  const sceneRect = stageScene.getBoundingClientRect();
  const stepRect = stepEl.getBoundingClientRect();
  if (!sceneRect.width) return null;
  return stepRect.left - sceneRect.left + stepRect.width / 2;
}

function computeJumpHeightForStep(stepIdx) {
  if (!stageScene || !marioChar || !steppedPath) return -76;
  const stepEl = steppedPath.querySelector(`.step[data-step="${Math.max(0, Math.min(5, stepIdx))}"]`);
  const qBlock = stepEl ? stepEl.querySelector(".q-block") : null;
  if (!qBlock) return -76;
  const blockRect = qBlock.getBoundingClientRect();
  const heroRect = marioChar.getBoundingClientRect();
  if (!blockRect.height || !heroRect.height) return -76;
  // Make the hero's raised fist physically touch the bottom of the ? block
  const delta = blockRect.bottom - heroRect.top;
  return Math.max(-116, Math.min(-52, Math.round(delta - 6)));
}

function syncHeroToStep(stepIdx, animateRun = false) {
  if (!marioChar || !stageScene) return;
  const centerX = getStepCenterX(stepIdx);
  if (centerX !== null) {
    marioChar.style.setProperty("--hero-x", `${Math.round(centerX)}px`);
  } else {
    const fallbackPct = Math.min(88, Math.max(12, stepIdx * 15 + 12));
    marioChar.style.setProperty("--hero-x", `${fallbackPct}%`);
  }
  const parallaxPct = Math.min(100, Math.max(0, stepIdx * 20));
  stageScene.style.setProperty("--parallax-x", `${parallaxPct}%`);

  if (animateRun) {
    setHeroPose("run");
    marioChar.classList.add("running");
  }
}

function positionEnemyForStep(heroStepIdx) {
  if (!stageEnemy) return;
  const enemyTargetStep = heroStepIdx + 1;
  stageEnemy.dataset.enemy = String(currentStageIndex);
  stageEnemy.classList.remove("enemy-attack", "enemy-defeated", "enemy-stomped", "enemy-spun", "enemy-bubbled", "enemy-extinguished");
  if (enemyTargetStep > 4) {
    stageEnemy.classList.add("is-hidden");
    return;
  }
  stageEnemy.classList.remove("is-hidden");
  const cx = getStepCenterX(enemyTargetStep);
  if (cx !== null) {
    stageEnemy.style.setProperty("--enemy-x", `${Math.round(cx)}px`);
  } else {
    stageEnemy.style.setProperty("--enemy-x", `${Math.min(84, enemyTargetStep * 16 + 18)}%`);
  }
}

function spawnDustPuffs(xPx, yBottomPx = 28, count = 4) {
  if (!stageFxLayer || xPx === null) return;
  for (let i = 0; i < count; i++) {
    const puff = document.createElement("span");
    puff.className = "dust-puff";
    puff.style.left = `${Math.round(xPx + (Math.random() - 0.5) * 20)}px`;
    puff.style.bottom = `${yBottomPx}px`;
    puff.style.setProperty("--dx", `${Math.round((Math.random() - 0.5) * 34)}px`);
    puff.style.setProperty("--dy", `${Math.round(-8 - Math.random() * 14)}px`);
    stageFxLayer.appendChild(puff);
    setTimeout(() => puff.remove(), 460);
  }
}

function spawnBlockHitRing(stepIdx) {
  if (!stageFxLayer || !stageScene || !steppedPath) return;
  const stepEl = steppedPath.querySelector(`.step[data-step="${stepIdx}"]`);
  const qBlock = stepEl ? stepEl.querySelector(".q-block") : null;
  if (!qBlock) return;
  const sceneRect = stageScene.getBoundingClientRect();
  const blockRect = qBlock.getBoundingClientRect();
  const ring = document.createElement("span");
  ring.className = "block-hit-ring";
  ring.style.left = `${Math.round(blockRect.left - sceneRect.left + blockRect.width / 2)}px`;
  ring.style.top = `${Math.round(blockRect.top - sceneRect.top + blockRect.height / 2)}px`;
  stageFxLayer.appendChild(ring);
  setTimeout(() => ring.remove(), 460);
}

function spawnArcadePopup(text, xPx, yTopPx, variant = "score") {
  if (!stageFxLayer || xPx === null) return;
  const el = document.createElement("span");
  el.className = `arcade-popup${variant === "combo" ? " combo" : variant === "hurt" ? " hurt" : ""}`;
  el.textContent = text;
  el.style.left = `${Math.round(xPx)}px`;
  el.style.top = `${Math.round(yTopPx)}px`;
  stageFxLayer.appendChild(el);
  setTimeout(() => el.remove(), 980);
}

function spawnFlagFireworks() {
  if (!stageFxLayer || !stageScene) return;
  const w = stageScene.clientWidth || 800;
  const colors = ["#fde047", "#f97316", "#38bdf8", "#4ade80", "#f43f5e"];
  const origins = [
    { x: w * 0.72, y: 58 },
    { x: w * 0.84, y: 46 },
    { x: w * 0.56, y: 66 }
  ];
  origins.forEach((orig, oIdx) => {
    scheduleStageTimer(() => {
      const fw = document.createElement("span");
      fw.className = "stage-firework";
      fw.style.left = `${Math.round(orig.x)}px`;
      fw.style.top = `${Math.round(orig.y)}px`;
      for (let i = 0; i < 10; i++) {
        const spark = document.createElement("i");
        const ang = (i / 10) * Math.PI * 2;
        const dist = 34 + (i % 2) * 14;
        spark.style.setProperty("--dx", `${Math.round(Math.cos(ang) * dist)}px`);
        spark.style.setProperty("--dy", `${Math.round(Math.sin(ang) * dist)}px`);
        spark.style.setProperty("--fw-color", colors[(i + oIdx) % colors.length]);
        fw.appendChild(spark);
      }
      stageFxLayer.appendChild(fw);
      setTimeout(() => fw.remove(), 900);
    }, oIdx * 180);
  });
}

function triggerStageShake() {
  if (!stageScene) return;
  stageScene.classList.remove("stage-shake");
  void stageScene.offsetWidth;
  stageScene.classList.add("stage-shake");
  setTimeout(() => stageScene.classList.remove("stage-shake"), 240);
}

function triggerPlayfulHeroHop() {
  if (isAnsweringLocked || isTeacherFrozen || !marioChar) return;
  marioChar.classList.remove("mini-hop");
  void marioChar.offsetWidth;
  setHeroPose("jump");
  marioChar.classList.add("mini-hop");
  playJumpSound();
  showHeroReaction("出發吧！", "tip", 850);
  scheduleStageTimer(() => {
    if (!isAnsweringLocked) {
      marioChar.classList.remove("mini-hop");
      setHeroPose("idle");
    }
  }, 430);
}

function triggerWarpPipePeek() {
  if (!warpPipe || isTeacherFrozen) return;
  const pres = STAGE_PRESENTATION[currentStageIndex] || STAGE_PRESENTATION[0];
  warpPipe.classList.add("is-peeking");
  playPipeSound();
  showHeroReaction(pres.pipeTip, "tip", 1800);
  scheduleStageTimer(() => {
    warpPipe.classList.remove("is-peeking");
  }, 1500);
}

function startNewGame() {
  clearAllActiveTimers();
  currentStageIndex = 0;
  currentStepInStage = 0;
  totalAnsweredCount = 0;
  hearts = 3;
  coins = 0;
  comboStreak = 0;
  isAnsweringLocked = false;
  questionPoolByUnit = {};
  if (goalFlagpole) goalFlagpole.classList.remove("flag-lowered");
  showHeroReaction("", "correct", 0);
  updateUI();
  renderCurrentQuestion();
}

function updateUI(options = {}) {
  const { skipHeroMove = false, skipEnemyReset = false } = options;
  const currentStage = STAGE_CONFIG[currentStageIndex];
  const pres = STAGE_PRESENTATION[currentStageIndex] || STAGE_PRESENTATION[0];

  // 生命值
  heartBox.innerHTML = "";
  for (let i = 0; i < hearts; i++) {
    heartBox.innerHTML += '<span class="heart">❤️</span>';
  }

  // 關卡標籤與主題背景
  stageBadge.textContent = currentStage.badge;
  stageScene.className = `mario-stage-scene ${currentStage.bgClass}`;
  stageScene.dataset.world = String(currentStageIndex);
  if (sceneCaption) sceneCaption.textContent = pres.caption;
  coinCount.textContent = coins;

  updateWorldProgressMap();
  updateComboBadge();

  // 更新關卡專屬裝飾
  updateStageDecorations(currentStageIndex);

  // 階梯地圖與方塊狀態（正確清除舊關的 bumped 狀態！）
  const steps = steppedPath.querySelectorAll(".step");
  steps.forEach((st, idx) => {
    const qBlock = st.querySelector(".q-block");
    if (idx < currentStepInStage) {
      st.classList.add("active");
      if (qBlock && idx > 0 && !qBlock.classList.contains("castle-block")) {
        qBlock.classList.add("bumped");
      }
    } else if (idx === currentStepInStage) {
      st.classList.add("active");
      if (qBlock && idx > 0 && !qBlock.classList.contains("castle-block")) {
        qBlock.classList.remove("bumped", "do-bump");
      }
    } else {
      st.classList.remove("active");
      if (qBlock && idx > 0 && !qBlock.classList.contains("castle-block")) {
        qBlock.classList.remove("bumped", "do-bump");
      }
    }
  });

  if (goalFlagpole && currentStepInStage < 5) {
    goalFlagpole.classList.remove("flag-lowered");
  }

  if (!skipHeroMove) {
    marioChar.classList.remove("mario-arc-jump", "mario-hurt-knockback", "mini-hop", "jumping", "running");
    setHeroPose("idle");
    syncHeroToStep(currentStepInStage, false);
  }

  if (!skipEnemyReset) {
    positionEnemyForStep(currentStepInStage);
  }

  saveSnapshot();
}

// 關卡專屬背景裝飾渲染 (洞穴/海底/城堡 100% 無雲朵！)
function updateStageDecorations(stageIdx) {
  bgDecor.innerHTML = "";

  if (stageIdx === 0) {
    bgDecor.innerHTML = `
      <div class="cloud c1">☁️</div>
      <div class="cloud c2">☁️</div>
    `;
  } else if (stageIdx === 1) {
    bgDecor.innerHTML = `
      <div class="cave-bat">🦇</div>
      <div class="cave-mouse">🐀</div>
    `;
  } else if (stageIdx === 2) {
    bgDecor.innerHTML = `
      <div class="sea-fish f1">🐠</div>
      <div class="sea-fish f2">🐟</div>
      <div class="sea-bubble b1">🫧</div>
      <div class="sea-bubble b2">🫧</div>
    `;
  } else if (stageIdx === 3) {
    bgDecor.innerHTML = `
      <div class="fire-spark s1">🔥</div>
      <div class="fire-spark s2">💥</div>
    `;
  }
}

// 6. 渲染當前題目
function renderCurrentQuestion() {
  const currentStage = STAGE_CONFIG[currentStageIndex];
  const unitFile = currentStage.unitFile;

  const unitObj = allManifestUnits.find(u => u.file === unitFile);
  const titleText = dispatchedUnitTitle || (unitObj ? `${unitObj.id.toUpperCase()} ‧ ${unitObj.title}` : currentStage.title);
  currentUnitTitle.textContent = titleText;

  const pool = questionPoolByUnit[unitFile] || [];
  poolCounter.textContent = `本卷佇列剩餘: ${pool.length} 題`;

  currentActiveQuestion = getNextQuestionFromPool(unitFile);
  if (!currentActiveQuestion) {
    handleStageComplete();
    return;
  }

  let htmlStem = currentActiveQuestion.question;
  HIGHLIGHT_KEYWORDS.forEach(kw => {
    if (htmlStem.includes(kw)) {
      htmlStem = htmlStem.replaceAll(kw, `<span class="kw-highlight">${kw}</span>`);
    }
  });

  quizStem.innerHTML = htmlStem;
  quizOptions.innerHTML = "";

  currentActiveQuestion.options.forEach((optText, idx) => {
    const btn = document.createElement("button");
    btn.className = "btn-option";
    btn.innerHTML = `<b>${String.fromCharCode(65 + idx)}.</b> ${optText}`;
    btn.addEventListener("click", () => handleOptionSelect(idx, btn));
    quizOptions.appendChild(btn);
  });
}

// 7. 選擇答案與三段式馬力歐跳躍頂磚 + 怪物互動演出
function handleOptionSelect(selectedIndex, btnEl) {
  if (isAnsweringLocked || isTeacherFrozen) return;
  isAnsweringLocked = true;
  clearAllActiveTimers();

  const isCorrect = (selectedIndex === currentActiveQuestion.answer);
  const pres = STAGE_PRESENTATION[currentStageIndex] || STAGE_PRESENTATION[0];

  if (isCorrect) {
    const prevStep = currentStepInStage;
    const nextStep = Math.min(5, prevStep + 1);
    const targetX = getStepCenterX(nextStep);
    const startX = getStepCenterX(prevStep);

    // 立即更新核心分數與進度（避免凍結於跳躍中途導致漏計分）
    comboStreak += 1;
    coins += 10;
    currentStepInStage += 1;
    totalAnsweredCount += 1;
    saveSnapshot();

    btnEl.classList.add("correct");
    playJumpSound();

    // 階段 1 (0ms)：衝刺跑向目標方塊正下方
    marioChar.classList.remove("mario-arc-jump", "mario-hurt-knockback", "mini-hop", "jumping");
    spawnDustPuffs(startX, 28, 4);
    syncHeroToStep(nextStep, true);

    // 階段 2 (260ms)：動態量測目標方塊高度，起跳揮拳！
    activeAnimTimer = scheduleStageTimer(() => {
      const jumpH = computeJumpHeightForStep(nextStep);
      marioChar.style.setProperty("--jump-height", `${jumpH}px`);
      marioChar.classList.remove("running");
      setHeroPose("jump");
      marioChar.classList.add("mario-arc-jump", "jumping");
    }, 260);

    // 階段 3 (470ms)：拳頭精準頂擊方塊 + 怪物敗退演出 + 金幣噴出！
    scheduleStageTimer(() => {
      const currentStepEl = steppedPath.querySelector(`.step[data-step="${nextStep}"]`);
      if (currentStepEl) {
        const qBlock = currentStepEl.querySelector(".q-block");
        if (qBlock) {
          qBlock.classList.remove("do-bump");
          void qBlock.offsetWidth;
          qBlock.classList.add("do-bump");
          scheduleStageTimer(() => {
            qBlock.classList.remove("do-bump");
            if (nextStep < 5 && !qBlock.classList.contains("castle-block")) {
              qBlock.classList.add("bumped");
            }
          }, 340);
        }
        spawnPopItem(currentStepEl, Math.random() > 0.25 ? "🪙" : "🍄");
      }

      spawnBlockHitRing(nextStep);
      triggerStageShake();
      playCoinSound(comboStreak);
      playStompSound();

      // 怪物專屬敗退動畫
      if (stageEnemy && !stageEnemy.classList.contains("is-hidden")) {
        stageEnemy.classList.add("enemy-defeated", pres.defeatClass);
      }

      const fxX = targetX !== null ? targetX : (stageScene ? stageScene.clientWidth * 0.5 : 300);
      spawnArcadePopup("+10 🪙", fxX, 82, "score");
      if (comboStreak >= 2) {
        spawnArcadePopup(`🔥 連擊 x${comboStreak}!`, fxX, 56, "combo");
      }
      showHeroReaction(pres.winText, "correct", 950);

      updateUI({ skipHeroMove: true, skipEnemyReset: true });
    }, 470);

    // 階段 4 (860ms)：落地收招；若達第 5 步觸發終點旗桿下降與煙火！
    scheduleStageTimer(() => {
      marioChar.classList.remove("mario-arc-jump", "jumping", "running");
      setHeroPose("idle");
      spawnDustPuffs(targetX, 28, 3);
      if (currentStepInStage >= 5) {
        if (goalFlagpole) goalFlagpole.classList.add("flag-lowered");
        spawnFlagFireworks();
      }
    }, 860);

    const endDelay = currentStepInStage >= 5 ? 1450 : 1180;
    activeFeedbackTimer = scheduleStageTimer(() => {
      activeFeedbackTimer = null;
      if (totalAnsweredCount >= targetQCount || currentStepInStage >= 5) {
        handleStageComplete();
      } else {
        positionEnemyForStep(currentStepInStage);
        renderCurrentQuestion();
        isAnsweringLocked = false;
      }
    }, endDelay);

  } else {
    // 立即更新核心生命值與連擊（避免凍結中途逃過扣心）
    comboStreak = 0;
    hearts -= 1;
    saveSnapshot();

    btnEl.classList.add("incorrect");
    updateComboBadge();

    // 怪物衝撞攻擊動畫
    if (stageEnemy && !stageEnemy.classList.contains("is-hidden")) {
      stageEnemy.classList.remove("enemy-attack");
      void stageEnemy.offsetWidth;
      stageEnemy.classList.add("enemy-attack");
    }

    // 0.22s 受擊彈飛與音效
    activeAnimTimer = scheduleStageTimer(() => {
      playWrongSound();
      triggerStageShake();
      marioChar.classList.remove("mario-arc-jump", "mario-hurt-knockback", "mini-hop", "jumping", "running");
      void marioChar.offsetWidth;
      setHeroPose("hurt");
      marioChar.classList.add("mario-hurt-knockback");
      showHeroReaction(pres.hurtText, "incorrect", 1000);

      const heroX = getStepCenterX(currentStepInStage);
      spawnArcadePopup("💔 -1", heroX !== null ? heroX : 120, 118, "hurt");

      // 更新愛心顯示
      heartBox.innerHTML = "";
      for (let i = 0; i < hearts; i++) {
        heartBox.innerHTML += '<span class="heart">❤️</span>';
      }

      const currentStepEl = steppedPath.querySelector(`.step[data-step="${currentStepInStage}"]`);
      if (currentStepEl) spawnPopItem(currentStepEl, "💥");
    }, 220);

    activeFeedbackTimer = scheduleStageTimer(() => {
      activeFeedbackTimer = null;
      if (stageEnemy) stageEnemy.classList.remove("enemy-attack");
      marioChar.classList.remove("mario-hurt-knockback");
      setHeroPose("idle");
      if (hearts <= 0) {
        openModal(failModal);
      } else {
        memoText.textContent = currentActiveQuestion.explanation || "請仔細審題，注意題目中的關鍵字喔！";
        openModal(memoModal);
      }
    }, 900);
  }
}

function spawnPopItem(parentEl, emoji) {
  const item = document.createElement("div");
  item.className = "pop-item-anim";
  item.textContent = emoji;
  parentEl.appendChild(item);
  setTimeout(() => item.remove(), 650);
}

// 8. 關卡晉級與全破處理
function handleStageComplete() {
  playStageClearSound();

  if (totalAnsweredCount >= targetQCount || currentStageIndex >= STAGE_CONFIG.length - 1) {
    const st = (window.BioGameSuite && window.BioGameSuite.getStudent) ? window.BioGameSuite.getStudent() : null;
    if (st && st.name) {
      generateCertificate();
    } else {
      openModal(studentIdModal);
    }
  } else {
    const nextStg = STAGE_CONFIG[currentStageIndex + 1];
    stageClearTitle.textContent = `🎉 晉級！${nextStg.title}`;
    stageClearDesc.textContent = `太棒了！已闖過第 ${currentStageIndex + 1} 關，獲得 10 🪙，即將開啟下一個主題世界！`;
    openModal(stageClearModal);
  }
}

function advanceToNextStage() {
  currentStageIndex += 1;
  currentStepInStage = 0;
  if (goalFlagpole) goalFlagpole.classList.remove("flag-lowered");
  showHeroReaction("", "correct", 0);
  updateUI();
  renderCurrentQuestion();
  isAnsweringLocked = false;
}

// 9. 證書生成 (Google Classroom 作業繳交)
function generateCertificate() {
  const cls = inputClass.value.trim() || "701";
  const seat = inputSeat.value.trim() || "01";
  currentCertCode = `M-${Math.floor(1000 + Math.random() * 9000)}`;

  const st = (window.BioGameSuite && window.BioGameSuite.getStudent) ? window.BioGameSuite.getStudent() : {};
  const cCls = st.class || cls;
  const cSeat = st.seat || seat;
  const cName = st.name ? ` ${st.name}` : "";
  certStudentInfo.textContent = `${cCls} 班 ${cSeat} 號${cName}`;
  certCode.textContent = currentCertCode;
  certCoins.textContent = `${coins} 🪙`;

  const clearedAll = (currentStageIndex >= STAGE_CONFIG.length - 1 && currentStepInStage >= 5);
  const certHonorEl = document.querySelector("#certCard .cert-meta-grid .meta-item:nth-child(4) .meta-val");
  if (certHonorEl) {
    certHonorEl.textContent = clearedAll ? "森林/洞穴/海底/城堡 4關全破" : `完成至第 ${currentStageIndex + 1} 關 (${totalAnsweredCount}/${targetQCount} 題)`;
  }
  const certModalTitle = document.querySelector("#studentIdModal h2");
  if (certModalTitle) {
    certModalTitle.textContent = clearedAll ? "🎉 恭喜闖破 4 大關卡！" : `🎉 恭喜完成指定挑戰 (${totalAnsweredCount}/${targetQCount} 題)！`;
  }

  const now = new Date();
  certTimestamp.textContent = `${now.getFullYear()}/${(now.getMonth()+1).toString().padStart(2,"0")}/${now.getDate().toString().padStart(2,"0")} ${now.getHours().toString().padStart(2,"0")}:${now.getMinutes().toString().padStart(2,"0")}`;

  closeModal(studentIdModal);
  openModal(certModal);
}

// 10. 教師一鍵凍結
function toggleTeacherFreeze() {
  isTeacherFrozen = !isTeacherFrozen;
  if (isTeacherFrozen) {
    clearAllActiveTimers();
    openModal(teacherFreezeModal);
  } else {
    closeModal(teacherFreezeModal);
    marioChar.classList.remove("mario-arc-jump", "mario-hurt-knockback", "mini-hop", "jumping", "running");
    setHeroPose("idle");
    if (stageEnemy) stageEnemy.classList.remove("enemy-attack");
    if (isAnsweringLocked) {
      if (hearts <= 0) {
        openModal(failModal);
      } else if (currentStepInStage >= 5 || totalAnsweredCount >= targetQCount) {
        handleStageComplete();
      } else {
        positionEnemyForStep(currentStepInStage);
        updateUI();
        isAnsweringLocked = false;
        renderCurrentQuestion();
      }
    }
  }
}

// 11. LocalStorage 快照機制
function saveSnapshot() {
  const snapshot = {
    currentStageIndex,
    currentStepInStage,
    totalAnsweredCount,
    hearts,
    coins,
    time: Date.now()
  };
  localStorage.setItem("mario_snapshot_v3.5", JSON.stringify(snapshot));
}

function checkSnapshotOnLoad() {
  const raw = localStorage.getItem("mario_snapshot_v3.5");
  if (raw) {
    try {
      const snap = JSON.parse(raw);
      if (snap && (snap.coins > 0 || snap.totalAnsweredCount > 0 || snap.currentStageIndex > 0)) {
        openModal(snapshotModal);
        return true;
      }
    } catch (e) {}
  }
  return false;
}

function restoreSnapshot() {
  closeModal(snapshotModal);
  const raw = localStorage.getItem("mario_snapshot_v3.5");
  if (raw) {
    const snap = JSON.parse(raw);
    currentStageIndex = snap.currentStageIndex || 0;
    currentStepInStage = snap.currentStepInStage || 0;
    totalAnsweredCount = snap.totalAnsweredCount || 0;
    hearts = snap.hearts || 3;
    coins = snap.coins || 0;
    updateUI();
    renderCurrentQuestion();
    isAnsweringLocked = false;
  }
}

function openModal(el) { el.classList.remove("hidden"); }
function closeModal(el) { el.classList.add("hidden"); }

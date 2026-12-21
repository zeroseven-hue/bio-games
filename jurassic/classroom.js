/* Jurassic-only classroom controls. Existing game state and submission service stay authoritative. */
(() => {
  'use strict';
  const M = window.JurassicClassroomModel;
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get('preview') === 'teacher' && query.get('student') !== '1';
  const settingsKey = 'jurassic_teacher_settings_v1';
  const reportsKey = preview ? 'jurassic_preview_reports_v1' : 'jurassic_class_reports_v1';
  let storageMessage = '';
  let chosenReport = null;
  let confirmAction = null;
  let teacherAction = null;
  let stepAction = null;
  let settingsBaseline = null;
  let initialSnapshot = null;
  let draftNames = {};
  let dispatchReady = false;
  let dispatchTimer = null;
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (_) { return fallback; } };
  try { initialSnapshot = localStorage.getItem('jurassic_snapshot'); } catch (_) {}
  let initial = preview ? read(settingsKey, {}) : {};
  try {
    const encoded = new URLSearchParams(location.hash.slice(1)).get('jc');
    if (encoded) {
      const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
      initial = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(normalized), c => c.charCodeAt(0))));
    }
  } catch (_) { storageMessage = '派卷設定格式不完整，已使用預設設定。'; }
  const initialConfig = M.settings(initial);
  if (query.get('timer') === 'off') { initialConfig.lessonMinutes = 0; initialConfig.questionSeconds = 0; }
  const show = id => $(id)?.classList.remove('hidden');
  const hide = id => $(id)?.classList.add('hidden');
  const visible = id => $(id) && !$(id).classList.contains('hidden');
  const notice = (id, text, error = false) => {
    const el = $(id); if (!el) return;
    el.textContent = text; el.classList.toggle('error', error);
  };
  function toolsOpen() {
    return ['jclassSettings', 'jclassReport', 'jclassConfirm', 'jclassPin', 'jclassStepPicker', 'rulesModal', 'teamEditModal'].some(visible);
  }
  function teacher(action) {
    if (preview || sessionStorage.getItem('bio_teacher_auth_passed') === 'true') return action();
    teacherAction = action; $('jclassPinInput').value = ''; $('jclassPinError').textContent = '';
    show('jclassPin'); $('jclassPinInput').focus();
  }
  function confirm(text, action) {
    confirmAction = action; $('jclassConfirmText').textContent = text; show('jclassConfirm'); $('jclassConfirmCancel').focus();
  }
  function applyStartupSettings() {
    Object.assign(lessonSettings, initialConfig);
    teamCountSelect.value = String(initialConfig.teamCount);
    customTeamNames = { ...initialConfig.names };
    if (!query.get('mode')) { currentMode = initialConfig.mode; gameModeSelect.value = currentMode; }
  }
  function formConfig() {
    return M.settings({
      lessonMinutes: $('jclassLessonMinutes').value,
      questionSeconds: $('jclassQuestionSeconds').value,
      timeoutAction: $('jclassTimeoutAction').value,
      teamCount: teamCountSelect.value, mode: gameModeSelect.value, names: draftNames
    });
  }
  function setForm() {
    $('jclassLessonMinutes').value = lessonSettings.lessonMinutes;
    $('jclassQuestionSeconds').value = lessonSettings.questionSeconds;
    $('jclassTimeoutAction').value = lessonSettings.timeoutAction;
  }
  function renderTeamRoster() {
    const host = $('jclassTeamRoster'); host.replaceChildren();
    const count = gameModeSelect.value === 'solo' ? 1 : Number(teamCountSelect.value);
    for (let i = 0; i < count; i++) {
      const preset = ALL_TEAM_COLORS[i];
      const card = document.createElement('label'); card.className = 'jclass-team-card';
      card.style.setProperty('--team-color', preset.color);
      const figure = document.createElement('span'); figure.className = 'jclass-roster-explorer'; figure.setAttribute('aria-hidden', 'true');
      const title = document.createElement('span'); title.textContent = '探險隊 ' + (i + 1); title.className = 'jclass-team-label';
      const input = document.createElement('input'); input.type = 'text'; input.maxLength = 40;
      input.setAttribute('aria-label', '第 ' + (i + 1) + ' 隊隊名'); input.value = draftNames[i] || (count === 1 ? '自主探險家' : preset.name);
      input.addEventListener('input', () => { draftNames[i] = input.value; invalidateDispatch(); });
      card.append(figure, title, input); host.appendChild(card);
    }
  }
  function renderDispatchSummary() {
    const cfg = formConfig(); const host = $('jclassDispatchSummary'); host.replaceChildren();
    const count = cfg.mode === 'solo' ? 1 : cfg.teamCount;
    const mode = [...gameModeSelect.options].find(o => o.value === cfg.mode)?.textContent || cfg.mode;
    const rows = [
      ['模式與計時', mode + '｜' + count + ' 隊｜整場 ' + (cfg.lessonMinutes ? cfg.lessonMinutes + ' 分鐘' : '不限時') + '｜每題 ' + (cfg.questionSeconds ? cfg.questionSeconds + ' 秒' : '不限時')],
      ['探險隊伍', Array.from({ length: count }, (_, i) => cfg.names[i] || (count === 1 ? '自主探險家' : ALL_TEAM_COLORS[i].name)).join('、')],
      ['等待與逾時', '到位後開始作答｜' + (cfg.timeoutAction === 'hold' ? '時間到暫停等候加時' : '時間到判定逾時')],
      ['出題來源', selectedUnitTitle(unitSelect.value)]
    ];
    rows.forEach(([title, text]) => { const row = document.createElement('p'); const strong = document.createElement('strong'); strong.textContent = title + '：'; row.append(strong, document.createTextNode(text)); host.appendChild(row); });
  }
  function invalidateDispatch() {
    dispatchReady = false; $('jclassDispatchUrl').value = ''; $('jclassCopyDispatch').disabled = true;
    $('jclassStudentPreview').classList.add('hidden'); $('jclassStudentPreview').removeAttribute('href');
    $('jclassQrCode').replaceChildren(); const p = document.createElement('p'); p.textContent = '📱 請產生／更新 QR Code'; $('jclassQrCode').appendChild(p);
    $('jclassQrHint').textContent = '正在自動更新本次派卷設定…'; renderDispatchSummary();
    clearTimeout(dispatchTimer);
    dispatchTimer = setTimeout(() => { if (visible('jclassSettings') && unitSelect.value) buildDispatch(); }, 220);
  }
  function switchTab(tab) {
    document.querySelectorAll('[data-jtab]').forEach(el => el.setAttribute('aria-selected', String(el.dataset.jtab === tab)));
    document.querySelectorAll('[data-jpanel]').forEach(el => el.classList.toggle('hidden', el.dataset.jpanel !== tab));
    if (tab === 'dispatch' && unitSelect.value) buildDispatch();
  }
  function openSettings(tab = 'teams') {
    teacher(() => {
      if (!visible('jclassSettings')) settingsBaseline = { team: teamCountSelect.value, mode: gameModeSelect.value, unit: unitSelect.value };
      draftNames = { ...customTeamNames }; setForm(); renderTeamRoster(); invalidateDispatch(); switchTab(tab); show('jclassSettings');
    });
  }
  function selectedUnitTitle(file = loadedUnitFile) {
    return [...unitSelect.options].find(option => option.value === file)?.textContent || file || '題庫載入中';
  }
  function updateCaption() {
    if ($('jclassUnitCaption')) $('jclassUnitCaption').textContent = selectedUnitTitle();
    if ($('jclassModeCaption')) $('jclassModeCaption').textContent = getModeDisplayName();
    if (visible('jclassSettings')) invalidateDispatch();
  }
  function currentReport(reason = '', ended = sessionEnded) {
    return M.report({
      id: classroomSessionId, startedAt: classroomStartedAt, now: new Date().toISOString(),
      players, ledger: questionLedger, log: gameLog, phase: quizPhase, result: currentQuestionResult, moving: isMoving,
      activeId: players[currentPlayerIndex]?.id, origin: pendingMoveOrigin,
      ended, reason: reason || lessonEndReason || '課堂進行中', preview,
      unitFile: loadedUnitFile, unitTitle: selectedUnitTitle(), mode: currentMode,
      question: currentActiveQuestion?.question
    });
  }
  function persist(reason = '', ended = sessionEnded) {
    if (!players.length || !classroomSessionId) return null;
    const report = currentReport(reason, ended);
    try {
      const old = read(reportsKey, []);
      const records = [report, ...(Array.isArray(old) ? old : []).filter(item => item.id !== report.id)].slice(0, 20);
      localStorage.setItem(reportsKey, JSON.stringify(records));
      storageMessage = preview ? '已保存於本機預覽戰報；教師預覽不登錄試算表。' : '全部組別成績與戰報已保存於本機，正式登錄請另行核對身分。';
    } catch (_) { storageMessage = '本機儲存空間不足或不可用，請立即下載 CSV／TXT 保留戰報。'; }
    return report;
  }
  function archive(reason) { return persist(reason, true); }
  function scoreTable(target, report) {
    const host = $(target); if (!host) return;
    host.replaceChildren();
    const wrap = document.createElement('div'); wrap.className = 'jclass-table-wrap';
    const table = document.createElement('table'); table.className = 'jclass-report-table';
    const head = document.createElement('thead'); const tr = document.createElement('tr');
    ['隊伍', '狀態', '成績／格數', '作答', '答對', '答錯', '逾時', '正確率'].forEach(text => {
      const th = document.createElement('th'); th.textContent = text; tr.appendChild(th);
    }); head.appendChild(tr); table.appendChild(head);
    const body = document.createElement('tbody');
    for (const row of report.rows) {
      const line = document.createElement('tr');
      [row.name, row.status, row.score, row.totalAnswers, row.correctAnswers, row.wrongAnswers, row.timeouts, row.accuracy === null ? '尚未作答' : row.accuracy + '%'].forEach(value => {
        const td = document.createElement('td'); td.textContent = String(value); line.appendChild(td);
      }); body.appendChild(line);
    }
    table.appendChild(body); wrap.appendChild(table); host.appendChild(wrap);
  }
  function renderReport(report) {
    chosenReport = report;
    $('jclassReportStatus').textContent = `${report.preview ? '教師預覽 · ' : ''}${report.ended ? '已結束' : '進行中'}｜${report.reason}｜${new Date(report.updatedAt).toLocaleString()}`;
    $('jclassReportUnit').textContent = report.unitTitle;
    scoreTable('jclassReportScores', report);
    const ledger = $('jclassLedger'); ledger.replaceChildren();
    report.ledger.forEach(item => {
      const li = document.createElement('li');
      const label = { correct: '答對', wrong: '答錯', timeout: '逾時', unanswered: '未作答' }[item.status] || item.status;
      li.textContent = `${item.teamName}｜${label}｜${item.question}`; ledger.appendChild(li);
    });
    if (!report.ledger.length) { const li = document.createElement('li'); li.textContent = '尚未作答；各組仍已保留零分與未完成狀態。'; ledger.appendChild(li); }
    if (report.pending) { const li = document.createElement('li'); li.textContent = '目前題目尚未完成，未計為答錯；成績保留上次確認的位置。'; ledger.appendChild(li); }
    const select = $('jclassScoreTeam'); select.replaceChildren();
    report.rows.forEach(row => { const opt = document.createElement('option'); opt.value = String(row.id); opt.textContent = `${row.name}｜${row.status}｜${row.score} 分`; select.appendChild(opt); });
    $('jclassSubmitSelected').disabled = report.preview || report.id !== classroomSessionId;
    $('jclassSubmitSelected').textContent = report.preview ? '教師預覽：不登錄正式成績' : report.id !== classroomSessionId ? '歷史戰報請下載留存' : '核對身分並登錄此組成績';
    notice('jclassReportNotice', storageMessage);
  }
  function openReport() {
    const report = persist();
    if (!report) return notice('jclassSettingsNotice', '題庫尚未載入完成，請稍候。');
    renderReport(report); show('jclassReport');
  }
  function onSummary() {
    const report = persist();
    if (report) scoreTable('jclassSummaryScores', report);
  }
  function download(content, name, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function buildDispatch() {
    clearTimeout(dispatchTimer);
    const file = unitSelect.value;
    if (!file || ![...unitSelect.options].some(option => option.value === file)) return notice('jclassSettingsNotice', '請先從下拉選單選擇試卷。', true);
    const cfg = formConfig();
    const url = new URL(location.href);
    ['preview', 'reset', 'fresh', 'file', 'timer'].forEach(key => url.searchParams.delete(key));
    url.searchParams.set('student', '1'); url.searchParams.set('unit', file); url.searchParams.set('mode', cfg.mode);
    url.searchParams.set('v', 'compact-1');
    const bytes = new TextEncoder().encode(JSON.stringify(cfg));
    const encoded = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    url.hash = new URLSearchParams({ jc: encoded }).toString();
    $('jclassDispatchUrl').value = url.href;
    dispatchReady = true; $('jclassCopyDispatch').disabled = false; renderDispatchSummary();
    const qrHost = $('jclassQrCode'); qrHost.replaceChildren();
    try {
      if (!window.QRCode) throw new Error('QR component unavailable');
      new QRCode(qrHost, { text: url.href, width: 480, height: 480, colorDark: '#155333', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.L });
      $('jclassQrHint').textContent = '學生掃描 QR Code，即可套用本次設定並進入實名作答。';
    } catch (_) {
      const message = document.createElement('p'); message.textContent = 'QR Code 暫時無法產生，請複製下方派卷網址。'; qrHost.appendChild(message);
      $('jclassQrHint').textContent = '派卷網址仍可使用；若隊名過長，可縮短後重新產生。';
    }
    $('jclassStudentPreview').href = url.href; $('jclassStudentPreview').classList.remove('hidden');
    notice('jclassSettingsNotice', `已產生「${selectedUnitTitle(file)}」派卷網址，含隊伍、模式與計時設定。學生端仍需原本的實名核對。`);
    return url;
  }
  function applySettings() {
    teacher(() => confirm('套用設定會開啟新戰局；目前所有組別（含未完成組別）的戰報會先保留。是否繼續？', () => {
      const cfg = formConfig();
      try { localStorage.setItem(settingsKey, JSON.stringify(cfg)); } catch (_) {}
      if (loadedUnitFile && unitSelect.value !== loadedUnitFile) {
        archive('更換試卷並開新局');
        const url = buildDispatch(); if (!url) return;
        if (preview) { url.searchParams.delete('student'); url.searchParams.set('preview', 'teacher'); }
        location.assign(url.href); return;
      }
      Object.assign(lessonSettings, cfg); currentMode = cfg.mode; customTeamNames = { ...cfg.names }; isTimerDisabled = false;
      btnManualMove.classList.toggle('hidden', currentMode !== 'projector');
      hide('jclassSettings'); startGame(); updateCaption();
    }));
  }
  function submitSelected() {
    if (!chosenReport || chosenReport.preview || chosenReport.id !== classroomSessionId) return;
    const row = chosenReport.rows.find(row => row.id === Number($('jclassScoreTeam').value));
    if (!row || typeof showScoreSubmitModal !== 'function') return;
    persist(); hide('jclassReport');
    showScoreSubmitModal({
      gameId: 'jurassic', gameTitle: '侏羅紀公園 (逃生挑戰)',
      score: row.score, scoreDisplay: `${row.name}｜${row.status}｜第 ${row.position} 格`,
      groupMode: currentMode !== 'solo', duration: '叢林生存',
      accuracy: row.accuracy === null ? '尚未作答' : row.accuracy + '%', errorCount: row.wrongAnswers,
      keywords: `${row.name}；${row.status}；作答${row.totalAnswers}題；答對${row.correctAnswers}題；逾時${row.timeouts}題`
    });
  }
  function openStepPicker(callback) {
    teacher(() => { stepAction = callback; hide('jclassSettings'); show('jclassStepPicker'); $('jclassStepInput').focus(); });
  }
  function restorePrevious() {
    teacher(() => {
      if (!initialSnapshot) return notice('jclassSettingsNotice', '沒有上一局快照。');
      confirm('要恢復上一局快照嗎？目前戰報會先保存；未完成題目將由該組重新擲骰開始。', () => {
        archive('恢復上一局快照');
        try { localStorage.setItem('jurassic_snapshot', initialSnapshot); restoreSnapshot(); hide('jclassSettings'); }
        catch (_) { notice('jclassSettingsNotice', '快照無法恢復，現有戰報仍已保存。', true); }
      });
    });
  }
  function updateFullscreenButton() {
    const fallback = document.documentElement.classList.contains('jclass-fill-screen');
    const active = !!(document.fullscreenElement || document.webkitFullscreenElement || fallback);
    const button = $('jclassFullscreen');
    button.textContent = active ? (fallback ? '⛶ 退出滿版' : '⛶ 退出全螢幕') : '⛶ 全螢幕';
    button.setAttribute('aria-pressed', String(active));
    button.title = fallback ? '此瀏覽器使用滿版顯示；再按一次或按 Esc 退出' : active ? '退出全螢幕' : '全螢幕顯示遊戲';
    window.dispatchEvent(new Event('resize'));
  }
  async function toggleFullscreen() {
    const root = document.documentElement;
    if (root.classList.contains('jclass-fill-screen')) { root.classList.remove('jclass-fill-screen'); updateFullscreenButton(); return; }
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) await exit.call(document);
      } else {
        const enter = root.requestFullscreen || root.webkitRequestFullscreen;
        if (!enter) throw new Error('Fullscreen unavailable');
        await enter.call(root);
      }
    } catch (_) { root.classList.add('jclass-fill-screen'); }
    updateFullscreenButton();
  }
  function mount() {
    $('jclassTeamControls').append(teamCountSelect.closest('.control-group'), gameModeSelect.closest('.control-group'));
    $('jclassUnitControl').append(unitSelect.closest('.control-group'));
    $('jclassTeamActions').append(btnEditTeams);
    $('jclassOriginalActions').append(btnManualMove, btnReset);
    document.querySelector('.sound-toggle')?.classList.add('hidden');
    document.querySelectorAll('[data-jclose]').forEach(button => button.addEventListener('click', () => {
      if (button.dataset.jclose === 'jclassSettings' && settingsBaseline) {
        teamCountSelect.value = settingsBaseline.team; gameModeSelect.value = settingsBaseline.mode; unitSelect.value = settingsBaseline.unit;
      }
      hide(button.dataset.jclose);
    }));
    document.querySelectorAll('[data-jtab]').forEach(button => button.addEventListener('click', () => switchTab(button.dataset.jtab)));
    $('jclassOpenSettings').addEventListener('click', () => openSettings());
    $('jclassFullscreen').addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', updateFullscreenButton);
    document.addEventListener('webkitfullscreenchange', updateFullscreenButton);
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && document.documentElement.classList.contains('jclass-fill-screen')) { document.documentElement.classList.remove('jclass-fill-screen'); updateFullscreenButton(); } });
    $('jclassReportFromSettings').addEventListener('click', openReport);
    $('jclassOpenReport').addEventListener('click', openReport);
    $('jclassRegister').addEventListener('click', openReport);
    $('jclassSound').addEventListener('click', () => { soundToggle.checked = !soundToggle.checked; $('jclassSound').textContent = soundToggle.checked ? '🔊 音效' : '🔇 靜音'; $('jclassSound').setAttribute('aria-pressed', String(soundToggle.checked)); });
    $('jclassStartQuiz').addEventListener('click', startCurrentQuiz);
    $('jclassMarkTimeout').addEventListener('click', () => { if (quizPhase === 'expired') handleChoiceSelect(-1); });
    $('jclassApplySettings').addEventListener('click', applySettings);
    $('jclassEndLesson').addEventListener('click', () => teacher(() => confirm('結束本堂並保存全部組別（含未完成與尚未作答）的成績與戰報？', () => { hide('jclassSettings'); requestLessonEnd('老師結束本堂'); })));
    $('jclassRestorePrevious').addEventListener('click', restorePrevious);
    $('jclassBuildDispatch').addEventListener('click', buildDispatch);
    $('jclassDispatchFromFooter').addEventListener('click', () => { switchTab('dispatch'); $('jclassQrCode').scrollIntoView({ block: 'nearest' }); });
    [teamCountSelect, gameModeSelect].forEach(el => el.addEventListener('change', () => { renderTeamRoster(); invalidateDispatch(); }));
    [unitSelect, $('jclassLessonMinutes'), $('jclassQuestionSeconds'), $('jclassTimeoutAction')].forEach(el => el.addEventListener('input', invalidateDispatch));
    $('jclassDefaultNames').addEventListener('click', () => { for (let i = 0; i < Number(teamCountSelect.value); i++) draftNames[i] = '第 ' + (i + 1) + ' 組'; renderTeamRoster(); invalidateDispatch(); });
    $('jclassSaveSettings').addEventListener('click', () => {
      try { localStorage.setItem(settingsKey, JSON.stringify(formConfig())); notice('jclassSettingsNotice', '設定已保存；目前戰局不變。'); }
      catch (_) { notice('jclassSettingsNotice', '本機設定無法保存，仍可產生派卷網址。', true); }
    });
    $('jclassCopyDispatch').addEventListener('click', async () => {
      if (!dispatchReady || !$('jclassDispatchUrl').value) return;
      try { await navigator.clipboard.writeText($('jclassDispatchUrl').value); notice('jclassSettingsNotice', '派卷網址已複製，可貼到班級平台。'); }
      catch (_) { $('jclassDispatchUrl').focus(); $('jclassDispatchUrl').select(); notice('jclassSettingsNotice', '已選取網址，請手動複製。'); }
    });
    $('jclassSaveReport').addEventListener('click', () => { const report = persist(); if (report) renderReport(report); });
    $('jclassCsvReport').addEventListener('click', () => { if (chosenReport) download(M.csv(chosenReport), `侏羅紀全組戰報_${chosenReport.id}.csv`, 'text/csv;charset=utf-8'); });
    $('jclassTxtReport').addEventListener('click', downloadGameLog);
    $('jclassSubmitSelected').addEventListener('click', submitSelected);
    $('jclassShowHistory').addEventListener('click', () => teacher(() => {
      const records = read(reportsKey, []); const select = $('jclassHistorySelect'); select.replaceChildren();
      records.forEach(record => { const option = document.createElement('option'); option.value = record.id; option.textContent = `${new Date(record.updatedAt).toLocaleString()}｜${record.unitTitle}｜${record.ended ? '已結束' : '未結束'}`; select.appendChild(option); });
      show('jclassHistoryLabel'); select.onchange = () => { const report = records.find(record => record.id === select.value); if (report) renderReport(report); };
      notice('jclassReportNotice', `本機保留最近 ${records.length} 份${preview ? '預覽' : '課堂'}戰報；不等於已送達試算表。`);
    }));
    $('jclassConfirmCancel').addEventListener('click', () => { confirmAction = null; hide('jclassConfirm'); });
    $('jclassConfirmOk').addEventListener('click', () => { const action = confirmAction; confirmAction = null; hide('jclassConfirm'); action?.(); });
    $('jclassPinUnlock').addEventListener('click', () => {
      if ($('jclassPinInput').value === (localStorage.getItem('teacher_global_pin') || '8088')) {
        sessionStorage.setItem('bio_teacher_auth_passed', 'true'); hide('jclassPin'); const action = teacherAction; teacherAction = null; action?.();
      } else { $('jclassPinError').textContent = '密碼不正確，請重新輸入。'; $('jclassPinInput').value = ''; $('jclassPinInput').focus(); }
    });
    $('jclassPinInput').addEventListener('keydown', event => { if (event.key === 'Enter') $('jclassPinUnlock').click(); });
    $('jclassStepApply').addEventListener('click', () => { const steps = Number($('jclassStepInput').value); if (!Number.isInteger(steps) || steps < 1 || steps > 6) return $('jclassStepInput').reportValidity(); hide('jclassStepPicker'); const callback = stepAction; stepAction = null; callback?.(steps); });
    draftNames = { ...customTeamNames }; setForm(); renderTeamRoster(); updateCaption();
  }
  window.JurassicClassroom = { applyStartupSettings, toolsOpen, persist, archive, openReport, onSummary, updateCaption, openSettings, confirm, openStepPicker, unitSelected: () => notice('jclassSettingsNotice', '試卷已選取，QR Code 會自動更新；套用設定會另開新局。') };
  window.addEventListener('DOMContentLoaded', mount);
})();

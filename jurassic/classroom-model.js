(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.JurassicClassroomModel = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const number = (value, fallback, min, max) => Number.isFinite(Number(value)) ? Math.min(max, Math.max(min, Math.round(Number(value)))) : fallback;
  function settings(raw = {}) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) raw = {};
    return {
      lessonMinutes: number(raw.lessonMinutes, 15, 0, 120),
      questionSeconds: number(raw.questionSeconds, 30, 0, 600),
      timeoutAction: raw.timeoutAction === 'mark' ? 'mark' : 'hold',
      teamCount: number(raw.teamCount, 4, 2, 12),
      mode: ['group-tablet', 'projector', 'solo'].includes(raw.mode) ? raw.mode : 'group-tablet',
      names: Object.fromEntries(Object.entries(raw.names && typeof raw.names === 'object' && !Array.isArray(raw.names) ? raw.names : {}).filter(([key, value]) => /^\d{1,2}$/.test(key) && typeof value === 'string').map(([key, value]) => [key, value.trim().slice(0, 40)]))
    };
  }
  function quizTick(state, frozen, timeoutAction) {
    if (frozen || state.phase !== 'answering') return { ...state };
    const remaining = Math.max(0, state.remaining - 1);
    return { remaining, phase: remaining ? 'answering' : timeoutAction === 'mark' ? 'timeout' : 'expired' };
  }
  function lessonCanTick(state) {
    return state.started && !state.frozen && !state.ended && !state.toolsOpen && !['waiting', 'expired'].includes(state.phase);
  }
  function report(state) {
    const pending = ['waiting', 'answering', 'expired'].includes(state.phase);
    const rows = state.players.map(player => {
      const isPending = pending && player.id === state.activeId;
      const unresolvedWrong = state.phase === 'answered' && state.result === false && player.id === state.activeId;
      const moving = state.phase === 'idle' && state.moving && player.id === state.activeId && player.pos < 36;
      const position = (isPending || unresolvedWrong || moving) && state.origin?.teamId === player.id ? state.origin.pos : player.pos;
      const attempts = state.ledger.filter(item => item.teamId === player.id && ['correct', 'wrong', 'timeout'].includes(item.status));
      const answered = Number(player.totalAnswers) || 0;
      const correct = Number(player.correctAnswers) || 0;
      return {
        id: player.id, name: player.name, color: player.color,
        score: position, position, totalAnswers: answered, correctAnswers: correct,
        wrongAnswers: Math.max(0, answered - correct), timeouts: attempts.filter(item => item.status === 'timeout').length,
        accuracy: answered ? Math.round(correct / answered * 100) : null,
        status: position >= 36 ? '已逃生' : state.ended ? '未完成' : moving ? '移動中' : isPending ? (state.phase === 'waiting' ? '等待上台' : state.phase === 'expired' ? '等待加時' : '作答中') : answered ? '進行中' : '尚未作答'
      };
    }).sort((a, b) => b.score - a.score || a.id - b.id);
    return {
      schema: 1, id: state.id, startedAt: state.startedAt, updatedAt: state.now,
      ended: !!state.ended, reason: state.reason || '', preview: !!state.preview,
      unitFile: state.unitFile, unitTitle: state.unitTitle, mode: state.mode,
      scoreRule: '保留原規則：成績為已確認抵達格數（0～36）；未完成不會刪除紀錄。',
      rows, ledger: state.ledger.map(item => ({ ...item })), log: [...state.log],
      pending: pending ? { teamId: state.activeId, phase: state.phase, question: state.question || '' } : null
    };
  }
  function csv(report) {
    const safe = value => {
      let text = String(value ?? '');
      if (/^[=+@\-\t\r]/.test(text)) text = "'" + text;
      return '"' + text.replace(/"/g, '""') + '"';
    };
    const header = ['隊伍', '狀態', '成績（抵達格數）', '作答次數', '答對', '答錯', '逾時', '正確率', '單元'];
    return '\uFEFF' + [header, ...report.rows.map(row => [row.name, row.status, row.score, row.totalAnswers, row.correctAnswers, row.wrongAnswers, row.timeouts, row.accuracy === null ? '尚未作答' : row.accuracy + '%', report.unitTitle])].map(row => row.map(safe).join(',')).join('\r\n');
  }
  return { settings, quizTick, lessonCanTick, report, csv };
});

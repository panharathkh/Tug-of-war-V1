// =========================================
//  CALCULATOR TUG OF WAR – game.js
// =========================================

// ── STATE ─────────────────────────────────
const state = {
  team1: { score: 0, answer: '', correct: null },
  team2: { score: 0, answer: '', correct: null },
  questions: { team1: null, team2: null },
  ropePos: 50,          // 0=team2 wins, 100=team1 wins; starts center (50)
  roundsToWin: 5,
  difficulty: 'medium', // easy | medium | hard
  ops: 'addSub',        // add | addSub | all
  timer: { seconds: 0, interval: null, running: false },
  gameActive: false,
};

// ── DOM REFS ──────────────────────────────
const els = {
  score1: document.getElementById('score1'),
  score2: document.getElementById('score2'),
  timer:  document.getElementById('timerDisplay'),
  ropeMarker: document.getElementById('ropeMarker'),
  trophy: document.getElementById('trophyCenter'),
  winnerOverlay: document.getElementById('winnerOverlay'),
  winnerTeam:    document.getElementById('winnerTeamName'),
  dropdownMenu:  document.getElementById('dropdownMenu'),
  menuBtn:       document.getElementById('menuBtn'),
  winner1Label:  document.getElementById('winner1Label'),
  winner2Label:  document.getElementById('winner2Label'),
};

// ── INIT ──────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  newQuestion('team1');
  newQuestion('team2');
  startTimer();
  state.gameActive = true;

  // Settings & Reset from dropdown
  document.getElementById('resetMenuBtn').addEventListener('click', e => {
    e.preventDefault(); closeDropdown(); resetGame();
  });
  document.getElementById('settingsMenuBtn').addEventListener('click', e => {
    e.preventDefault(); closeDropdown(); showModal('settingsModal');
  });

  // Close dropdown when clicking outside
  document.addEventListener('click', e => {
    if (!e.target.closest('.header-left')) closeDropdown();
  });
});

// ── QUESTION GENERATION ───────────────────
function newQuestion(team) {
  const max = state.difficulty === 'easy' ? 10 : state.difficulty === 'medium' ? 50 : 100;
  const ops = getOps();
  const op  = ops[Math.floor(Math.random() * ops.length)];

  let a = rand(1, max);
  let b = rand(1, max);
  let answer, text;

  if (op === '+') {
    answer = a + b; text = `${a} + ${b} = ?`;
  } else if (op === '-') {
    if (a < b) [a, b] = [b, a]; // avoid negatives
    answer = a - b; text = `${a} − ${b} = ?`;
  } else if (op === '×') {
    a = rand(1, 12); b = rand(1, 12);
    answer = a * b;  text = `${a} × ${b} = ?`;
  } else {
    b = rand(1, 12); a = b * rand(1, 12);
    answer = a / b;  text = `${a} ÷ ${b} = ?`;
  }

  state.questions[team] = { answer, text };
  document.getElementById(`${team}Question`).textContent = text;
  document.getElementById(`${team}Display`).textContent = '';
  state[team].answer = '';
}

function getOps() {
  if (state.ops === 'add') return ['+'];
  if (state.ops === 'addSub') return ['+', '-'];
  return ['+', '-', '×', '÷'];
}

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ── NUMPAD ────────────────────────────────
function pressNum(team, digit) {
  if (!state.gameActive) return;
  if (state[team].answer.length >= 4) return;
  state[team].answer += digit;
  document.getElementById(`${team}Display`).textContent = state[team].answer;
}

function clearAnswer(team) {
  state[team].answer = '';
  document.getElementById(`${team}Display`).textContent = '';
}

function submitAnswer(team) {
  if (!state.gameActive) return;
  const userAns = parseInt(state[team].answer, 10);
  const correct = state.questions[team].answer;

  if (isNaN(userAns)) return;

  const panel = document.getElementById(`${team}Panel`);

  if (userAns === correct) {
    // Correct!
    panel.classList.add('flash-correct');
    setTimeout(() => panel.classList.remove('flash-correct'), 500);

    state[team].score++;
    updateScores();
    pullRope(team);
    newQuestion(team);

    // Update winner labels
    els.winner1Label.innerHTML = `WINNER <span class="winner-num">${String(state.team1.score).padStart(2,'0')}</span>`;
    els.winner2Label.innerHTML = `WINNER <span class="winner-num">${String(state.team2.score).padStart(2,'0')}</span>`;

    checkWin(team);
  } else {
    // Wrong
    panel.classList.add('flash-wrong');
    setTimeout(() => panel.classList.remove('flash-wrong'), 500);
    state[team].answer = '';
    document.getElementById(`${team}Display`).textContent = '';
    // Small penalty: rope moves slightly toward opponent
    pullRope(team === 'team1' ? 'team2' : 'team1', 1);
  }
}

// ── ROPE PHYSICS ──────────────────────────
function pullRope(team, amount = 5) {
  if (team === 'team1') {
    state.ropePos = Math.min(100, state.ropePos + amount);
  } else {
    state.ropePos = Math.max(0, state.ropePos - amount);
  }
  updateRopeUI();
}

function updateRopeUI() {
  // ropePos: 50=center, 100=team1 side, 0=team2 side
  // Marker: left% of container; at ropePos=50 → 50%, =100 → 80%, =0 → 20%
  const pct = 20 + (state.ropePos / 100) * 60; // maps 0→20%, 100→80%
  els.ropeMarker.style.left = `${pct}%`;

  // Trophy follows team (moves left when team1 wins, right when team2 wins)
  const trophyPct = 50 - ((state.ropePos - 50) * 0.5);
  els.trophy.style.left = `${trophyPct}%`;
}

// ── SCORES ────────────────────────────────
function updateScores() {
  els.score1.textContent = state.team1.score;
  els.score2.textContent = state.team2.score;
}

// ── WIN CHECK ─────────────────────────────
function checkWin(team) {
  const score = state[team].score;
  if (score >= state.roundsToWin) {
    state.gameActive = false;
    stopTimer();
    const name = team === 'team1' ? 'Team 1 🔵' : 'Team 2 🔴';
    els.winnerTeam.textContent = name;
    els.winnerOverlay.classList.add('show');
  }
}

// ── TIMER ─────────────────────────────────
function startTimer() {
  state.timer.seconds = 0;
  state.timer.running = true;
  state.timer.interval = setInterval(() => {
    state.timer.seconds++;
    const h = Math.floor(state.timer.seconds / 3600);
    const m = Math.floor((state.timer.seconds % 3600) / 60);
    const s = state.timer.seconds % 60;
    els.timer.textContent = `${pad(h)}:${pad(m)}:${pad(s)}`;
  }, 1000);
}

function stopTimer() {
  clearInterval(state.timer.interval);
  state.timer.running = false;
}

function pad(n) { return String(n).padStart(2, '0'); }

// ── RESET ─────────────────────────────────
function resetGame() {
  state.team1.score = 0;
  state.team2.score = 0;
  state.ropePos = 50;

  updateScores();
  updateRopeUI();

  els.winner1Label.innerHTML = `WINNER <span class="winner-num">01</span>`;
  els.winner2Label.innerHTML = `WINNER <span class="winner-num">02</span>`;
  els.winnerOverlay.classList.remove('show');

  stopTimer();
  startTimer();

  newQuestion('team1');
  newQuestion('team2');
  clearAnswer('team1');
  clearAnswer('team2');

  state.gameActive = true;
}

// ── SETTINGS ──────────────────────────────
function applySettings() {
  state.roundsToWin = parseInt(document.getElementById('roundsSelect').value, 10);
  state.difficulty  = document.getElementById('difficultySelect').value;
  state.ops         = document.getElementById('opsSelect').value;
  closeModal('settingsModal');
  resetGame();
}

// ── DROPDOWN ──────────────────────────────
els.menuBtn.addEventListener('click', e => {
  e.stopPropagation();
  els.dropdownMenu.classList.toggle('open');
});

function closeDropdown() {
  els.dropdownMenu.classList.remove('open');
}

// ── MODALS ────────────────────────────────
function showModal(id) { document.getElementById(id).classList.add('show'); }
function closeModal(id) { document.getElementById(id).classList.remove('show'); }
function showAbout()   { closeDropdown(); showModal('aboutModal'); }
function showComment() { closeDropdown(); showModal('commentModal'); }

// Close modals on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.classList.remove('show');
  });
});

// ── KEYBOARD SUPPORT ─────────────────────
// Team1: 0-9 + Enter + Backspace
// Team2: Numpad 0-9 + Numpad Enter + Delete
document.addEventListener('keydown', e => {
  if (!state.gameActive) return;

  // Team 1 – regular number keys
  if (e.key >= '0' && e.key <= '9' && !e.shiftKey && !e.ctrlKey && !e.altKey) {
    pressNum('team1', e.key);
  }
  if (e.key === 'Enter')     submitAnswer('team1');
  if (e.key === 'Backspace') clearAnswer('team1');

  // Team 2 – numpad keys
  const numpadMap = {
    'Numpad0':'0','Numpad1':'1','Numpad2':'2','Numpad3':'3','Numpad4':'4',
    'Numpad5':'5','Numpad6':'6','Numpad7':'7','Numpad8':'8','Numpad9':'9',
  };
  if (numpadMap[e.code]) pressNum('team2', numpadMap[e.code]);
  if (e.code === 'NumpadEnter') submitAnswer('team2');
  if (e.code === 'Delete')      clearAnswer('team2');
});

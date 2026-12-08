// =========================================================================
// GAME STATE, TIMERS, MOVE EXECUTION & IN-PERSON AI COMPANION
// =========================================================================
let gameState = {
  board: [],
  turn: 'w',
  castling: { wK: true, wQ: true, bK: true, bQ: true },
  enPassant: null, // { r, c } target square behind double-stepped pawn
  halfMoveClock: 0,
  fullMoveNumber: 1,
  history: [],
  moveLog: [], // Algebraic notation strings
  moveRecords: [], // Full move objects + before/after states for review
  capturedByWhite: [],
  capturedByBlack: [],
  lastMove: null,
  clocks: { w: 600000, b: 600000 },
  lastTickTime: null,
  timeControlMinutes: 10,
  gameOver: false,
  matchRecorded: false,
  resultText: '',
  resultSubtext: ''
};

let uiState = {
  activeTab: 'play',   // 'play' | 'review' | 'profile'
  mode: 'ai',          // 'ai' | 'pvp'
  difficulty: 2,       // 1 = Easy, 2 = Medium, 3 = Hard
  selectedAiModel: 'deepmono', // 'deepmono' | 'magnus_bot' | 'tal_tactics' | 'capablanca' | 'gemini_realtime'
  companionActive: true,
  voiceEnabled: true,
  micListening: false,
  playerSide: 'w',     // 'w' | 'b' (when mode === 'ai')
  timeControlMinutes: 10, // 10, 20, 30, 60, or 0 (unlimited)
  timerInterval: null,
  flipped: false,
  theme: 'dark',       // 'dark' | 'light'
  selectedSquare: null,
  legalMovesForSelected: [],
  pendingPromotion: null,
  aiThinking: false,
  latestMatchId: null
};

// AI Models Catalog with distinct playstyles, heuristics & live voice personalities

function formatClockMs(ms) {
  if (uiState.timeControlMinutes === 0) return '∞';
  const clamped = Math.max(0, ms);
  if (clamped > 0 && clamped < 10000) {
    const tenths = Math.floor(clamped / 100);
    const secs = Math.floor(tenths / 10);
    const remTenth = tenths % 10;
    return `0:${String(secs).padStart(2, '0')}.${remTenth}`;
  }
  const totalSeconds = Math.ceil(clamped / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function stopGameTimer() {
  if (uiState.timerInterval) {
    clearInterval(uiState.timerInterval);
    uiState.timerInterval = null;
  }
  gameState.lastTickTime = null;
}

function startGameTimer() {
  stopGameTimer();
  if (gameState.gameOver || gameState.timeControlMinutes === 0) return;
  gameState.lastTickTime = Date.now();
  uiState.timerInterval = setInterval(tickGameClock, 100);
}

function syncActiveClockElapsed() {
  if (gameState.gameOver || gameState.timeControlMinutes === 0 || uiState.activeTab !== 'play') {
    gameState.lastTickTime = Date.now();
    return false;
  }
  const now = Date.now();
  if (gameState.lastTickTime !== null) {
    const elapsed = Math.max(0, now - gameState.lastTickTime);
    const active = gameState.turn;
    gameState.clocks[active] = Math.max(0, gameState.clocks[active] - elapsed);
    gameState.lastTickTime = now;
    if (gameState.clocks[active] <= 0) {
      handleTimeOut(active);
      return true;
    }
  } else {
    gameState.lastTickTime = now;
  }
  return false;
}

function tickGameClock() {
  if (gameState.gameOver || gameState.timeControlMinutes === 0) {
    stopGameTimer();
    return;
  }
  if (uiState.activeTab !== 'play') {
    gameState.lastTickTime = Date.now();
    return;
  }
  const timedOut = syncActiveClockElapsed();
  updatePlayerClocksUI();
  if (timedOut) {
    renderAll();
  }
}

function handleTimeOut(loserColor) {
  if (gameState.gameOver) return;
  stopGameTimer();
  uiState.aiThinking = false;
  const winnerColor = loserColor === 'w' ? 'b' : 'w';
  const loserName = loserColor === 'w' ? 'White' : 'Black';
  const winnerName = winnerColor === 'w' ? 'White' : 'Black';
  finalizeMatch(
    winnerColor,
    'Time Out',
    winnerColor === 'w' ? '♔' : '♚',
    `Time Out — ${winnerName} Wins`,
    `${loserName} ran out of time (${gameState.timeControlMinutes} min).`
  );
}

function setTimeControl(minutes) {
  uiState.timeControlMinutes = minutes;
  [10, 20, 30, 60, 0].forEach(m => {
    const btn = document.getElementById(`time${m}Btn`);
    if (!btn) return;
    btn.className = m === minutes
      ? 'px-2 py-1.5 text-xs rounded-md transition btn-mono-active'
      : 'px-2 py-1.5 text-xs rounded-md transition text-neutral-300 hover:text-white';
  });
  resetGame();
}

function resetGame() {
  stopGameTimer();
  closeGameOverModal();
  closePromotionModal();
  const initialMs = uiState.timeControlMinutes * 60 * 1000;
  gameState = {
    board: createInitialBoard(),
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,
    halfMoveClock: 0,
    fullMoveNumber: 1,
    history: [],
    moveLog: [],
    moveRecords: [],
    capturedByWhite: [],
    capturedByBlack: [],
    lastMove: null,
    clocks: { w: initialMs, b: initialMs },
    lastTickTime: null,
    timeControlMinutes: uiState.timeControlMinutes,
    gameOver: false,
    matchRecorded: false,
    resultText: '',
    resultSubtext: ''
  };
  uiState.selectedSquare = null;
  uiState.legalMovesForSelected = [];
  uiState.aiThinking = false;
  uiState.flipped = (uiState.mode === 'ai' && uiState.playerSide === 'b');

  document.getElementById('postGameReviewBtn').classList.add('hidden');
  renderAll();
  startGameTimer();
  triggerAiIfNeeded();
}

function executeMove(move) {
  if (gameState.gameOver) return;
  if (syncActiveClockElapsed()) {
    renderAll();
    return;
  }

  const allLegal = generateLegalMoves(gameState, gameState.turn);
  const stateBefore = cloneState(gameState);
  const next = applyMoveToState(gameState, move);
  const notation = formatAlgebraicNotation(gameState, move, allLegal, next);

  // Save snapshot for Undo
  gameState.history.push({
    board: gameState.board.map(r => [...r]),
    turn: gameState.turn,
    castling: { ...gameState.castling },
    enPassant: gameState.enPassant ? { ...gameState.enPassant } : null,
    halfMoveClock: gameState.halfMoveClock,
    fullMoveNumber: gameState.fullMoveNumber,
    moveLog: [...gameState.moveLog],
    moveRecordsLen: gameState.moveRecords.length,
    capturedByWhite: [...gameState.capturedByWhite],
    capturedByBlack: [...gameState.capturedByBlack],
    lastMove: gameState.lastMove ? { ...gameState.lastMove } : null
  });

  gameState.moveRecords.push({
    ply: gameState.moveLog.length + 1,
    color: gameState.turn,
    notation,
    move: {
      ...move,
      from: { ...move.from },
      to: { ...move.to }
    },
    stateBefore,
    stateAfter: cloneState(next)
  });

  if (move.captured) {
    if (gameState.turn === 'w') {
      gameState.capturedByWhite.push(move.captured);
    } else {
      gameState.capturedByBlack.push(move.captured);
    }
  }

  gameState.board = next.board;
  gameState.turn = next.turn;
  gameState.castling = next.castling;
  gameState.enPassant = next.enPassant;
  gameState.halfMoveClock = next.halfMoveClock;
  gameState.fullMoveNumber = next.fullMoveNumber;
  gameState.moveLog.push(notation);
  gameState.lastMove = { from: move.from, to: move.to };

  uiState.selectedSquare = null;
  uiState.legalMovesForSelected = [];

  evaluateGameEnd();
  renderAll();

  // Trigger In-Person Companion live reaction after human move
  if (uiState.mode === 'ai' && !gameState.gameOver) {
    reactCompanionToMove(move, notation);
  }

  if (!gameState.gameOver) {
    triggerAiIfNeeded();
  }
}

function reactCompanionToMove(move, notation) {
  if (!uiState.companionActive) return;
  const model = AI_MODELS[uiState.selectedAiModel] || AI_MODELS.deepmono;
  const isPlayerTurn = (gameState.turn === uiState.playerSide); // Turn has flipped, so if true, AI just moved

  if (!isPlayerTurn) {
    // Human just played
    let remark = '';
    if (move.captured) {
      remark = model.id === 'tal_tactics' 
        ? `You took my piece with ${notation}! Blood on the board — now my turn to strike back!`
        : `A bold capture with ${notation}. Let's see if that square is truly safe.`;
    } else if (notation.includes('+')) {
      remark = `Check! Nice tempo with ${notation}, but my king is finding shelter.`;
    } else if (move.piece[1] === 'P') {
      remark = `${notation}. Pushing pawns early, shaping the center.`;
    } else {
      const quickRemarks = [
        `Ah, ${notation}. A classic development.`,
        `${notation}! You're aiming right at my structure.`,
        `Interesting choice with ${notation}. Let me find my best reply.`
      ];
      remark = quickRemarks[Math.floor(Math.random() * quickRemarks.length)];
    }
    addCompanionCommentary(remark, false);
  } else {
    // AI just completed its move
    let remark = '';
    if (notation.includes('#')) {
      remark = `Checkmate! Outstanding game, it was an honor playing with you across the board.`;
    } else if (notation.includes('+')) {
      remark = `${notation}! Check — your king must answer.`;
    } else if (move.captured) {
      remark = model.id === 'tal_tactics'
        ? `I took your piece with ${notation}! That line is mine!`
        : `I've equalized the material with ${notation}. Your turn!`;
    } else {
      const aiRemarks = [
        `I'll play ${notation}. Your move!`,
        `My response is ${notation}. Show me your best line.`,
        `Stepping forward with ${notation}. How will you handle that?`
      ];
      remark = aiRemarks[Math.floor(Math.random() * aiRemarks.length)];
    }
    addCompanionCommentary(remark, false);
  }
}

function isInsufficientMaterial(board) {
  const pieces = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p[1] !== 'K') {
        pieces.push({ p, r, c });
      }
    }
  }
  if (pieces.length === 0) return true;
  if (pieces.length === 1 && (pieces[0].p[1] === 'N' || pieces[0].p[1] === 'B')) return true;
  if (pieces.length === 2 && pieces[0].p[1] === 'B' && pieces[1].p[1] === 'B' && pieces[0].p[0] !== pieces[1].p[0]) {
    const sqColor0 = (pieces[0].r + pieces[0].c) % 2;
    const sqColor1 = (pieces[1].r + pieces[1].c) % 2;
    return sqColor0 === sqColor1;
  }
  return false;
}

function finalizeMatch(winnerColor, reason, icon, title, subtitle) {
  stopGameTimer();
  gameState.gameOver = true;
  gameState.resultText = title;
  gameState.resultSubtext = subtitle;

  if (!gameState.matchRecorded) {
    gameState.matchRecorded = true;
    recordCompletedMatch(winnerColor, reason);
  }

  document.getElementById('postGameReviewBtn').classList.remove('hidden');
  showGameOverModal(icon, title, subtitle);
}

function evaluateGameEnd() {
  const legal = generateLegalMoves(gameState, gameState.turn);
  const inCheck = isInCheck(gameState.board, gameState.turn);

  if (legal.length === 0) {
    if (inCheck) {
      const winnerColor = gameState.turn === 'w' ? 'b' : 'w';
      const winner = winnerColor === 'w' ? 'White' : 'Black';
      finalizeMatch(
        winnerColor,
        'Checkmate',
        winnerColor === 'w' ? '♔' : '♚',
        `Checkmate — ${winner} Wins`,
        `${winner} delivered checkmate in ${gameState.moveLog.length} ply.`
      );
    } else {
      finalizeMatch(
        null,
        'Stalemate',
        '½',
        'Draw by Stalemate',
        'No legal moves available and the king is not in check.'
      );
    }
  } else if (gameState.halfMoveClock >= 100) {
    finalizeMatch(
      null,
      '50-Move Rule',
      '½',
      'Draw — 50-Move Rule',
      'Fifty consecutive moves without pawn movement or capture.'
    );
  } else if (isInsufficientMaterial(gameState.board)) {
    finalizeMatch(
      null,
      'Insufficient Material',
      '½',
      'Draw — Insufficient Material',
      'Neither side has enough material to force checkmate.'
    );
  }
}

function resignGame() {
  if (gameState.gameOver || uiState.aiThinking || gameState.moveLog.length === 0) return;
  const resigningColor = uiState.mode === 'ai' ? uiState.playerSide : gameState.turn;
  const winnerColor = resigningColor === 'w' ? 'b' : 'w';
  const loserName = resigningColor === 'w' ? 'White' : 'Black';
  const winnerName = winnerColor === 'w' ? 'White' : 'Black';

  finalizeMatch(
    winnerColor,
    'Resignation',
    winnerColor === 'w' ? '♔' : '♚',
    `Resignation — ${winnerName} Wins`,
    `${loserName} resigned after ${gameState.moveLog.length} ply.`
  );
  renderAll();
}

function triggerAiIfNeeded() {
  if (gameState.gameOver) return;
  if (uiState.mode === 'ai' && gameState.turn !== uiState.playerSide) {
    uiState.aiThinking = true;
    updateStatusUI();
    setTimeout(() => {
      if (gameState.gameOver) {
        uiState.aiThinking = false;
        return;
      }
      try {
        const bestMove = chooseBestAiMove(gameState, uiState.difficulty);
        uiState.aiThinking = false;
        if (bestMove && !gameState.gameOver) {
          executeMove(bestMove);
        }
      } catch (err) {
        console.error('AI move error:', err);
        uiState.aiThinking = false;
        updateStatusUI();
      }
    }, 240);
  }
}

function handleSquareClick(r, c) {
  if (gameState.gameOver || uiState.aiThinking) return;
  if (uiState.mode === 'ai' && gameState.turn !== uiState.playerSide) return;
  if (uiState.mode === 'online') {
    if (!onlineState.opponentConnected) return;
    if (gameState.turn !== onlineState.myColor) return;
  }

  // Check if clicked square is a legal destination for currently selected piece
  const matchingMoves = uiState.legalMovesForSelected.filter(m => m.to.r === r && m.to.c === c);
  if (matchingMoves.length > 0) {
    if (matchingMoves.length > 1 && matchingMoves[0].promotion) {
      openPromotionModal(matchingMoves);
    } else {
      if (uiState.mode === 'online') {
        handleOnlineMoveAttempt(matchingMoves[0]);
      } else {
        executeMove(matchingMoves[0]);
      }
    }
    return;
  }

  // Otherwise select a friendly piece
  const piece = gameState.board[r][c];
  if (piece && piece[0] === gameState.turn) {
    if (uiState.selectedSquare && uiState.selectedSquare.r === r && uiState.selectedSquare.c === c) {
      uiState.selectedSquare = null;
      uiState.legalMovesForSelected = [];
    } else {
      uiState.selectedSquare = { r, c };
      const allLegal = generateLegalMoves(gameState, gameState.turn);
      uiState.legalMovesForSelected = allLegal.filter(m => m.from.r === r && m.from.c === c);
    }
  } else {
    uiState.selectedSquare = null;
    uiState.legalMovesForSelected = [];
  }

  renderBoard();
}

function undoMove() {
  if (uiState.aiThinking || gameState.gameOver || gameState.history.length === 0) return;

  // In AI mode, undo both AI's last move and player's previous move if possible
  let steps = 1;
  if (uiState.mode === 'ai' && gameState.turn === uiState.playerSide && gameState.history.length >= 2) {
    steps = 2;
  }

  let snapshot = null;
  for (let i = 0; i < steps; i++) {
    if (gameState.history.length > 0) {
      snapshot = gameState.history.pop();
    }
  }

  if (snapshot) {
    gameState.board = snapshot.board;
    gameState.turn = snapshot.turn;
    gameState.castling = snapshot.castling;
    gameState.enPassant = snapshot.enPassant;
    gameState.halfMoveClock = snapshot.halfMoveClock;
    gameState.fullMoveNumber = snapshot.fullMoveNumber;
    gameState.moveLog = snapshot.moveLog;
    gameState.moveRecords = gameState.moveRecords.slice(0, snapshot.moveRecordsLen || 0);
    gameState.capturedByWhite = snapshot.capturedByWhite;
    gameState.capturedByBlack = snapshot.capturedByBlack;
    gameState.lastMove = snapshot.lastMove;
    gameState.lastTickTime = Date.now();
    gameState.gameOver = false;
    uiState.selectedSquare = null;
    uiState.legalMovesForSelected = [];
    closeGameOverModal();
    renderAll();
  }
}


function toggleInPersonCompanion() {
  uiState.companionActive = !uiState.companionActive;
  const card = document.getElementById('inPersonCompanionCard');
  const dot = document.getElementById('inPersonLiveDot');
  if (card) {
    card.style.display = uiState.companionActive ? 'block' : 'none';
  }
  if (dot) {
    dot.className = uiState.companionActive ? 'w-2 h-2 rounded-full bg-emerald-400 animate-pulse' : 'w-2 h-2 rounded-full bg-neutral-600';
  }
}

function toggleCompanionSpeech() {
  uiState.voiceEnabled = !uiState.voiceEnabled;
  const btn = document.getElementById('voiceToggleBtn');
  if (btn) {
    btn.textContent = uiState.voiceEnabled ? '🔊 Voice: ON' : '🔇 Voice: OFF';
    btn.className = uiState.voiceEnabled
      ? 'px-2 py-1 rounded text-[10px] font-medium border border-neutral-700 text-neutral-300 hover:text-white'
      : 'px-2 py-1 rounded text-[10px] font-medium border border-neutral-800 text-neutral-500 line-through';
  }
  if (!uiState.voiceEnabled && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

function speakCompanionText(text) {
  if (!uiState.voiceEnabled || !window.speechSynthesis) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const model = AI_MODELS[uiState.selectedAiModel] || AI_MODELS.deepmono;
    utterance.rate = model.voiceRate || 1.0;
    utterance.pitch = model.voicePitch || 1.0;

    // Visual waveform effect while speaking
    const waveform = document.getElementById('companionWaveform');
    utterance.onstart = () => { if (waveform) waveform.classList.remove('opacity-80', 'opacity-30'); };
    utterance.onend = () => { if (waveform) waveform.classList.add('opacity-30'); };
    utterance.onerror = () => { if (waveform) waveform.classList.add('opacity-30'); };

    window.speechSynthesis.speak(utterance);
  } catch (err) {
    console.warn('SpeechSynthesis error:', err);
  }
}

function updateCompanionHeader() {
  const model = AI_MODELS[uiState.selectedAiModel] || AI_MODELS.deepmono;
  const avatarEl = document.getElementById('companionAvatar');
  const titleEl = document.getElementById('companionTitle');
  const subEl = document.getElementById('companionSubtitle');
  if (avatarEl) avatarEl.textContent = model.icon;
  if (titleEl) titleEl.textContent = `${model.name} (In-Person)`;
  if (subEl) subEl.textContent = `Style: ${model.style}`;
}

function addCompanionCommentary(text, isUser = false) {
  const stream = document.getElementById('companionChatStream');
  if (!stream) return;
  const bubble = document.createElement('div');
  bubble.className = isUser ? 'companion-bubble-user p-2.5 ml-4' : 'companion-bubble-ai p-2.5 mr-3';
  bubble.textContent = text;
  stream.appendChild(bubble);
  stream.scrollTop = stream.scrollHeight;

  if (!isUser) {
    speakCompanionText(text);
  }
}

function handleUserCompanionMessage(e) {
  if (e) e.preventDefault();
  const input = document.getElementById('companionUserInput');
  if (!input) return;
  const msg = input.value.trim();
  if (!msg) return;
  input.value = '';

  addCompanionCommentary(msg, true);

  // Generate in-person real-time opponent response
  setTimeout(() => {
    generateCompanionResponse(msg);
  }, 400);
}

function generateCompanionResponse(userMessage) {
  const model = AI_MODELS[uiState.selectedAiModel] || AI_MODELS.deepmono;
  const turnName = gameState.turn === 'w' ? 'White' : 'Black';
  const userLower = userMessage.toLowerCase();
  let reply = '';

  if (userLower.includes('blunder') || userLower.includes('mistake') || userLower.includes('bad')) {
    reply = `Every mistake is a lesson on the board. Stay focused, let's see how you respond!`;
  } else if (userLower.includes('who is winning') || userLower.includes('evaluation') || userLower.includes('eval')) {
    const whiteMat = gameState.capturedByWhite.reduce((s, p) => s + Math.floor(PIECE_VALUES[p[1]] / 100), 0);
    const blackMat = gameState.capturedByBlack.reduce((s, p) => s + Math.floor(PIECE_VALUES[p[1]] / 100), 0);
    const diff = whiteMat - blackMat;
    const myAdv = (uiState.playerSide === 'w') ? -diff : diff;
    if (Math.abs(diff) < 2) reply = `The position is razor-close and balanced. It comes down to precision now.`;
    else if (myAdv > 0) reply = `I'm holding the edge right now, but tactical complications can change everything.`;
    else reply = `You've got a solid advantage! I'm searching for active counterplay.`;
  } else if (userLower.includes('draw') || userLower.includes('tie')) {
    reply = `No peace treaties yet! Let's play this out across the table.`;
  } else if (userLower.includes('hello') || userLower.includes('hi') || userLower.includes('hey')) {
    reply = `Greetings! Good to be playing with you in person today. Your move, ${turnName}!`;
  } else {
    // Personality-tailored quips
    if (model.id === 'tal_tactics') {
      reply = `Interesting thought! But talk won't protect your king from the incoming storm.`;
    } else if (model.id === 'magnus_bot') {
      reply = `Solid banter. I'm calculating the endgames 10 moves ahead right now.`;
    } else if (model.id === 'capablanca') {
      reply = `Patience and harmony. The simplest move is usually the truth of chess.`;
    } else {
      reply = `Noted! I'm watching your moves closely right here at the board.`;
    }
  }

  addCompanionCommentary(reply, false);
}

// Voice recognition via Web Speech API (mic input)
function toggleMicInput() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    addCompanionCommentary("Voice recognition isn't supported in this browser, but you can type right here!", false);
    return;
  }
  const micBtn = document.getElementById('companionMicBtn');

  if (uiState.micListening && window.__activeRecognition) {
    window.__activeRecognition.stop();
    uiState.micListening = false;
    if (micBtn) micBtn.textContent = '🎙️';
    return;
  }

  try {
    const rec = new SpeechRecognition();
    window.__activeRecognition = rec;
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';

    rec.onstart = () => {
      uiState.micListening = true;
      if (micBtn) micBtn.textContent = '🔴 Listening...';
    };
    rec.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      const input = document.getElementById('companionUserInput');
      if (input) input.value = transcript;
      handleUserCompanionMessage();
    };
    rec.onerror = () => {
      uiState.micListening = false;
      if (micBtn) micBtn.textContent = '🎙️';
    };
    rec.onend = () => {
      uiState.micListening = false;
      if (micBtn) micBtn.textContent = '🎙️';
    };
    rec.start();
  } catch (err) {
    console.warn('SpeechRecognition error:', err);
  }
}


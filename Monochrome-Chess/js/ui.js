// =========================================================================
// BOARD RENDERING, PROFILE VIEW, GAME REVIEW UI & BOOTSTRAP
// =========================================================================
// =========================================================================
// THEME SWITCHING (LIGHT / DARK)
// =========================================================================
const THEME_STORAGE_KEY = 'monochrome_chess_theme_v1';

function loadTheme() {
  let theme = 'dark';
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      theme = saved;
    }
  } catch (e) {}
  setTheme(theme, false);
}

function setTheme(theme, persist = true) {
  const next = theme === 'light' ? 'light' : 'dark';
  uiState.theme = next;
  if (typeof document !== 'undefined' && document.documentElement && typeof document.documentElement.setAttribute === 'function') {
    document.documentElement.setAttribute('data-theme', next);
  }
  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch (e) {}
  }
  applyThemeUI(next);
  if (uiState.activeTab === 'review' && typeof reviewState !== 'undefined' && reviewState.match) {
    renderReviewEvalBarAndGraph();
  }
}

function applyThemeUI(theme) {
  const lightBtn = document.getElementById('themeLightBtn');
  const darkBtn = document.getElementById('themeDarkBtn');
  const activeCls = 'px-2.5 py-1 text-xs rounded-md transition btn-mono-active flex items-center gap-1';
  const inactiveCls = 'px-2.5 py-1 text-xs rounded-md transition text-neutral-300 hover:text-white flex items-center gap-1';
  if (lightBtn) lightBtn.className = theme === 'light' ? activeCls : inactiveCls;
  if (darkBtn) darkBtn.className = theme === 'dark' ? activeCls : inactiveCls;
}

function flipBoard() {
  uiState.flipped = !uiState.flipped;
  renderAll();
}

function openPromotionModal(promoMoves) {
  uiState.pendingPromotion = promoMoves;
  const container = document.getElementById('promotionChoices');
  container.innerHTML = '';
  const color = gameState.turn;

  ['Q', 'R', 'B', 'N'].forEach(type => {
    const move = promoMoves.find(m => m.promotion === type);
    const btn = document.createElement('button');
    btn.className = 'bg-neutral-800 hover:bg-neutral-700 border border-neutral-600 rounded-xl p-2 flex flex-col items-center justify-center transition';
    btn.innerHTML = `<div class="w-11 h-11">${PIECE_SVGS[color + type]}</div><span class="text-[10px] text-neutral-300 mt-1 font-medium">${type}</span>`;
    btn.onclick = () => {
      closePromotionModal();
      if (uiState.mode === 'online') {
        handleOnlineMoveAttempt(move);
      } else {
        executeMove(move);
      }
    };
    container.appendChild(btn);
  });

  document.getElementById('promotionModal').classList.remove('hidden');
}

function closePromotionModal() {
  uiState.pendingPromotion = null;
  document.getElementById('promotionModal').classList.add('hidden');
}

function showGameOverModal(icon, title, subtitle) {
  document.getElementById('gameOverIcon').textContent = icon;
  document.getElementById('gameOverTitle').textContent = title;
  document.getElementById('gameOverSubtitle').textContent = subtitle;
  document.getElementById('gameOverModal').classList.remove('hidden');
}

function closeGameOverModal() {
  document.getElementById('gameOverModal').classList.add('hidden');
}

// =========================================================================
// 8. RENDERING PIPELINE
// =========================================================================
function renderBoard() {
  const boardEl = document.getElementById('chessBoard');
  boardEl.innerHTML = '';

  const files = ['a','b','c','d','e','f','g','h'];
  const ranks = ['8','7','6','5','4','3','2','1'];

  const whiteKingPos = isInCheck(gameState.board, 'w') ? findKing(gameState.board, 'w') : null;
  const blackKingPos = isInCheck(gameState.board, 'b') ? findKing(gameState.board, 'b') : null;

  for (let displayR = 0; displayR < 8; displayR++) {
    for (let displayC = 0; displayC < 8; displayC++) {
      const r = uiState.flipped ? (7 - displayR) : displayR;
      const c = uiState.flipped ? (7 - displayC) : displayC;

      const sq = document.createElement('div');
      const isLight = (r + c) % 2 === 0;
      sq.className = `square ${isLight ? 'light' : 'dark'}`;

      // Highlights
      if (uiState.selectedSquare && uiState.selectedSquare.r === r && uiState.selectedSquare.c === c) {
        sq.classList.add('selected');
      }
      if (gameState.lastMove &&
          ((gameState.lastMove.from.r === r && gameState.lastMove.from.c === c) ||
           (gameState.lastMove.to.r === r && gameState.lastMove.to.c === c))) {
        sq.classList.add('last-move');
      }
      if ((whiteKingPos && whiteKingPos.r === r && whiteKingPos.c === c) ||
          (blackKingPos && blackKingPos.r === r && blackKingPos.c === c)) {
        sq.classList.add('in-check');
      }

      // Coordinates on outer edges
      if (displayC === 0) {
        const rankSpan = document.createElement('span');
        rankSpan.className = 'coord-rank';
        rankSpan.textContent = ranks[r];
        sq.appendChild(rankSpan);
      }
      if (displayR === 7) {
        const fileSpan = document.createElement('span');
        fileSpan.className = 'coord-file';
        fileSpan.textContent = files[c];
        sq.appendChild(fileSpan);
      }

      // Piece SVG
      const piece = gameState.board[r][c];
      if (piece) {
        const wrapper = document.createElement('div');
        wrapper.className = 'piece-wrapper';
        wrapper.innerHTML = PIECE_SVGS[piece];
        sq.appendChild(wrapper);
      }

      // Legal move dot or capture ring
      const legalMove = uiState.legalMovesForSelected.find(m => m.to.r === r && m.to.c === c);
      if (legalMove) {
        if (legalMove.captured) {
          const ring = document.createElement('div');
          ring.className = 'capture-ring';
          sq.appendChild(ring);
        } else {
          const dot = document.createElement('div');
          dot.className = 'move-dot';
          sq.appendChild(dot);
        }
      }

      sq.addEventListener('click', () => handleSquareClick(r, c));
      boardEl.appendChild(sq);
    }
  }
}

function updatePlayerHeaders() {
  const diffNames = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };
  const topColor = uiState.flipped ? 'w' : 'b';
  const bottomColor = uiState.flipped ? 'b' : 'w';
  const activeModel = AI_MODELS[uiState.selectedAiModel] || AI_MODELS.deepmono;

  const getLabel = (color) => {
    const colorName = color === 'w' ? 'White' : 'Black';
    if (uiState.mode === 'online') {
      return color === onlineState.myColor
        ? `${colorName} (${profileState.name || 'You'})`
        : `${colorName} (${onlineState.opponentName || 'Opponent'})`;
    }
    if (uiState.mode === 'pvp') {
      return `${colorName} (Player ${color === 'w' ? '1' : '2'})`;
    }
    return color === uiState.playerSide
      ? `${colorName} (You)`
      : `${colorName} (${activeModel.name} · ${diffNames[uiState.difficulty]})`;
  };

  document.getElementById('topPlayerName').textContent = getLabel(topColor);
  document.getElementById('bottomPlayerName').textContent = getLabel(bottomColor);

  const topAvatar = document.getElementById('topAvatar');
  const bottomAvatar = document.getElementById('bottomAvatar');

  if (topColor === 'w') {
    topAvatar.className = 'chess-avatar-w w-7 h-7 rounded-md bg-white border border-neutral-300 flex items-center justify-center text-xs font-bold text-black';
    topAvatar.textContent = '♔';
    bottomAvatar.className = 'chess-avatar-b w-7 h-7 rounded-md bg-neutral-950 border border-neutral-600 flex items-center justify-center text-xs font-bold text-white';
    bottomAvatar.textContent = '♚';
  } else {
    topAvatar.className = 'chess-avatar-b w-7 h-7 rounded-md bg-neutral-950 border border-neutral-600 flex items-center justify-center text-xs font-bold text-white';
    topAvatar.textContent = '♚';
    bottomAvatar.className = 'chess-avatar-w w-7 h-7 rounded-md bg-white border border-neutral-300 flex items-center justify-center text-xs font-bold text-black';
    bottomAvatar.textContent = '♔';
  }

  document.getElementById('topTurnBadge').classList.toggle('hidden', gameState.turn !== topColor || gameState.gameOver);
  document.getElementById('bottomTurnBadge').classList.toggle('hidden', gameState.turn !== bottomColor || gameState.gameOver);

  // Render captured pieces & material advantage
  const order = { Q: 1, R: 2, B: 3, N: 4, P: 5 };
  const sortPieces = arr => [...arr].sort((a, b) => order[a[1]] - order[b[1]]);

  const renderCaps = (pieces) => sortPieces(pieces)
    .map(p => `<span class="w-4 h-4 inline-block">${PIECE_SVGS[p]}</span>`)
    .join('');

  const topCaps = topColor === 'w' ? gameState.capturedByWhite : gameState.capturedByBlack;
  const bottomCaps = bottomColor === 'w' ? gameState.capturedByWhite : gameState.capturedByBlack;

  document.getElementById('topCaptured').innerHTML = renderCaps(topCaps);
  document.getElementById('bottomCaptured').innerHTML = renderCaps(bottomCaps);

  const whiteMat = gameState.capturedByWhite.reduce((s, p) => s + Math.floor(PIECE_VALUES[p[1]] / 100), 0);
  const blackMat = gameState.capturedByBlack.reduce((s, p) => s + Math.floor(PIECE_VALUES[p[1]] / 100), 0);
  const diff = whiteMat - blackMat;

  document.getElementById('topAdvantage').textContent =
    (topColor === 'w' && diff > 0) ? `+${diff}` : (topColor === 'b' && diff < 0) ? `+${-diff}` : '';
  document.getElementById('bottomAdvantage').textContent =
    (bottomColor === 'w' && diff > 0) ? `+${diff}` : (bottomColor === 'b' && diff < 0) ? `+${-diff}` : '';

  updatePlayerClocksUI();
}

function updatePlayerClocksUI() {
  const topClockEl = document.getElementById('topClock');
  const bottomClockEl = document.getElementById('bottomClock');
  if (!topClockEl || !bottomClockEl) return;

  const topColor = uiState.flipped ? 'w' : 'b';
  const bottomColor = uiState.flipped ? 'b' : 'w';

  const applyClockStyle = (el, color) => {
    const ms = gameState.clocks[color];
    const isTimed = gameState.timeControlMinutes > 0;
    const isActive = !gameState.gameOver && gameState.turn === color && isTimed;
    const isLow = isActive && ms > 0 && ms < 30000;
    const isFlagged = isTimed && ms <= 0;

    el.textContent = formatClockMs(ms);
    let cls = 'clock-box border rounded-md px-2.5 py-1 text-sm sm:text-base font-bold min-w-[74px] text-center ';
    if (isFlagged) {
      cls += 'clock-flagged';
    } else if (isActive) {
      cls += 'clock-active';
      if (isLow) cls += ' clock-low';
    } else {
      cls += 'clock-inactive';
    }
    el.className = cls;
  };

  applyClockStyle(topClockEl, topColor);
  applyClockStyle(bottomClockEl, bottomColor);
}

function updateStatusUI() {
  const statusEl = document.getElementById('statusMessage');
  const subEl = document.getElementById('subStatusMessage');
  const thinkingEl = document.getElementById('thinkingBadge');

  thinkingEl.classList.toggle('hidden', !uiState.aiThinking);

  if (gameState.gameOver) {
    statusEl.textContent = gameState.resultText;
    subEl.textContent = gameState.resultSubtext;
    document.getElementById('undoBtn').disabled = true;
    document.getElementById('resignBtn').disabled = true;
    return;
  }

  const turnName = gameState.turn === 'w' ? 'White' : 'Black';
  const inCheck = isInCheck(gameState.board, gameState.turn);

  statusEl.textContent = inCheck ? `${turnName} is in Check!` : `${turnName} to move`;

  if (uiState.aiThinking) {
    subEl.textContent = 'Calculating optimal response...';
  } else if (uiState.mode === 'ai' && gameState.turn === uiState.playerSide) {
    subEl.textContent = 'Your turn — select a piece on the board.';
  } else if (uiState.mode === 'pvp') {
    subEl.textContent = `Pass & play — ${turnName}'s turn.`;
  } else {
    subEl.textContent = 'Waiting for move.';
  }

  document.getElementById('undoBtn').disabled = gameState.history.length === 0 || uiState.aiThinking;
  document.getElementById('resignBtn').disabled = gameState.moveLog.length === 0 || uiState.aiThinking;
}

function renderMoveHistory() {
  const listEl = document.getElementById('moveHistoryList');
  const countEl = document.getElementById('moveCountBadge');
  const moves = gameState.moveLog;

  countEl.textContent = `${moves.length} ${moves.length === 1 ? 'move' : 'moves'}`;

  if (moves.length === 0) {
    listEl.innerHTML = '<div class="text-neutral-600 text-center py-8 italic font-sans">No moves played yet</div>';
    return;
  }

  let html = '';
  for (let i = 0; i < moves.length; i += 2) {
    const moveNum = Math.floor(i / 2) + 1;
    const wMove = moves[i] || '';
    const bMove = moves[i + 1] || '';
    const isLatestRow = i + 2 >= moves.length;

    html += `
      <div class="grid grid-cols-12 items-center px-2 py-1 rounded ${isLatestRow ? 'bg-neutral-800/80 text-white' : 'text-neutral-300 hover:bg-neutral-800/40'}">
        <div class="col-span-2 text-neutral-500">${moveNum}.</div>
        <div class="col-span-5 font-medium">${wMove}</div>
        <div class="col-span-5 font-medium">${bMove}</div>
      </div>
    `;
  }

  listEl.innerHTML = html;
  listEl.scrollTop = listEl.scrollHeight;
}

function renderAll() {
  renderBoard();
  updatePlayerHeaders();
  updateStatusUI();
  renderMoveHistory();
}


function updateHeaderStreakUI(animate = false) {
  const countEl = document.getElementById('headerStreakCount');
  const iconEl = document.getElementById('headerStreakIcon');
  const btnEl = document.getElementById('headerStreakBtn');
  const s = profileState.streak.playStreak;

  countEl.textContent = s;
  if (s > 0) {
    iconEl.classList.remove('text-neutral-400');
    iconEl.classList.add('text-white');
    btnEl.classList.add('border-neutral-500');
  } else {
    iconEl.classList.add('text-neutral-400');
    iconEl.classList.remove('text-white');
    btnEl.classList.remove('border-neutral-500');
  }
  btnEl.title = `Consecutive Plays Streak: ${s} (Best: ${profileState.streak.bestPlayStreak} · Win Streak: ${profileState.streak.winStreak})`;

  if (animate) {
    btnEl.classList.remove('streak-pop');
    void btnEl.offsetWidth;
    btnEl.classList.add('streak-pop');
  }
}


function renderProfileView() {
  const container = document.getElementById('profileContent');
  const st = profileState.stats;
  const sk = profileState.streak;

  const winPct = st.played ? ((st.won / st.played) * 100).toFixed(1) : '0.0';
  const lossPct = st.played ? ((st.lost / st.played) * 100).toFixed(1) : '0.0';
  const drawPct = st.played ? ((st.drawn / st.played) * 100).toFixed(1) : '0.0';
  const avgAcc = st.accuracyCount ? (st.accuracySum / st.accuracyCount).toFixed(1) + '%' : '--';
  const bestAcc = st.bestAccuracy !== null ? st.bestAccuracy.toFixed(1) + '%' : '--';
  const joinedDate = new Date(profileState.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const rankTitle = getPlayerRankTitle(st);

  const barW = st.played ? (st.won / st.played) * 100 : 0;
  const barD = st.played ? (st.drawn / st.played) * 100 : 0;
  const barL = st.played ? (st.lost / st.played) * 100 : 0;

  const renderBreakdownRow = (label, data) => {
    const wr = data.played ? Math.round((data.won / data.played) * 100) + '%' : '--';
    return `
      <div class="flex items-center justify-between py-2.5 border-b border-neutral-800/70 last:border-b-0 text-xs">
        <span class="text-neutral-300 font-medium">${label}</span>
        <div class="flex items-center gap-3 mono-font">
          <span class="text-neutral-400">${data.played}P</span>
          <span class="text-white font-semibold">${data.won}W</span>
          <span class="text-neutral-400">${data.drawn}D</span>
          <span class="text-neutral-500">${data.lost}L</span>
          <span class="w-10 text-right text-neutral-300">${wr}</span>
        </div>
      </div>
    `;
  };

  const matchesHtml = profileState.recentMatches.length === 0
    ? `<div class="text-center py-10 text-xs text-neutral-500 italic">No completed matches yet. Finish a game to see match records and launch reviews here.</div>`
    : profileState.recentMatches.map(m => {
        const badgeText = m.outcome === 'won' ? 'WIN' : m.outcome === 'lost' ? 'LOSS' : 'DRAW';
        const badgeCls = m.outcome === 'won'
          ? 'bg-white text-black'
          : m.outcome === 'drawn'
            ? 'bg-neutral-700 text-white'
            : 'bg-neutral-950 text-neutral-400 border border-neutral-700';
        const modeLabel = m.mode === 'online'
          ? `Online (vs ${escapeHtml(m.opponent || 'Opponent')} · ${m.playerSide === 'w' ? 'White' : 'Black'})`
          : m.mode === 'pvp'
            ? '2 Players (White)'
            : `vs AI (${['', 'Easy', 'Medium', 'Hard'][m.difficulty]} · ${m.playerSide === 'w' ? 'White' : 'Black'})`;
        const tcLabel = m.timeControlMinutes ? `${m.timeControlMinutes}m` : 'No Limit';
        const dateStr = new Date(m.timestamp).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        const accBadge = m.accuracy !== null
          ? `<span class="mono-font text-[11px] px-2 py-0.5 rounded bg-neutral-800 border border-neutral-700 text-neutral-200">${m.accuracy.toFixed(1)}% Acc</span>`
          : '';
        const mistakeBadge = m.blundersCount !== null
          ? `<span class="mono-font text-[10px] text-neutral-400">${m.mistakesCount}M · ${m.blundersCount}B</span>`
          : '';

        return `
          <div class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-neutral-950/80 border border-neutral-800 hover:border-neutral-700 transition">
            <div class="flex items-center gap-3 min-w-0">
              <span class="px-2 py-1 rounded text-[10px] font-bold tracking-wider ${badgeCls}">${badgeText}</span>
              <div class="min-w-0">
                <div class="text-xs font-semibold text-white truncate">${escapeHtml(m.reason)} &middot; ${m.plyCount} ply &middot; ${tcLabel}</div>
                <div class="text-[11px] text-neutral-400 mt-0.5">${modeLabel} &middot; ${dateStr}</div>
              </div>
            </div>
            <div class="flex items-center gap-2.5 ml-auto">
              ${mistakeBadge}
              ${accBadge}
              <button onclick="openMatchReviewById('${m.id}')" class="btn-mono px-3 py-1.5 rounded-lg text-xs font-medium">
                Review
              </button>
            </div>
          </div>
        `;
      }).join('');

  container.innerHTML = `
    <!-- Profile Header + Streak Hero -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div class="lg:col-span-2 bg-neutral-900/90 border border-neutral-800 rounded-2xl p-6 shadow-lg flex flex-col justify-between gap-5">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="flex items-center gap-4">
            <div class="w-16 h-16 rounded-2xl bg-white text-black flex items-center justify-center text-3xl font-bold shadow-md">
              ${profileState.avatar}
            </div>
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <h2 class="text-xl font-bold text-white">${escapeHtml(profileState.name)}</h2>
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-neutral-800 border border-neutral-700 text-neutral-200">${rankTitle}</span>
              </div>
              <p class="text-xs text-neutral-400 mt-1">
                ${profileState.email ? `<span class="text-emerald-300/80 mr-2">✉ ${escapeHtml(profileState.email)}</span>` : ''}
                Member since ${joinedDate} &middot; ${st.totalMovesPlayed} moves played
              </p>
            </div>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            ${getActiveSessionEmail() ? `
              <button onclick="handleLogout()" class="btn-mono px-3 py-1.5 rounded-lg text-xs font-medium text-rose-300 hover:text-white hover:border-rose-500">
                Sign Out
              </button>
            ` : `
              <button onclick="openAuthModal('login')" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-sm">
                Sign In / Register
              </button>
            `}
            <button onclick="toggleProfileEdit()" class="btn-mono px-3 py-1.5 rounded-lg text-xs font-medium">
              ${profileEditOpen ? 'Cancel' : 'Edit Profile'}
            </button>
            <button onclick="handleResetProfileStats()" class="btn-mono px-3 py-1.5 rounded-lg text-xs font-medium ${profileConfirmReset ? '!border-white !text-white' : 'text-neutral-400'}">
              ${profileConfirmReset ? 'Confirm Reset?' : 'Reset Stats'}
            </button>
          </div>
        </div>

        ${profileEditOpen ? `
          <form onsubmit="saveProfileName(event)" class="bg-neutral-950 border border-neutral-800 rounded-xl p-4 space-y-3">
            <div class="flex flex-wrap items-center gap-3">
              <label class="text-xs text-neutral-400" for="profileNameInput">Display Name</label>
              <input id="profileNameInput" type="text" maxlength="24" value="${escapeHtml(profileState.name)}" class="flex-1 min-w-[160px] bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-white" />
              <button type="submit" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white text-black hover:bg-neutral-200 transition">Save</button>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-xs text-neutral-400 mr-1">Avatar:</span>
              ${AVATAR_OPTIONS.map(av => `
                <button type="button" onclick="selectProfileAvatar('${av}')" class="w-8 h-8 rounded-lg border text-base flex items-center justify-center transition ${profileState.avatar === av ? 'bg-white text-black border-white font-bold' : 'bg-neutral-900 text-white border-neutral-700 hover:border-neutral-500'}">${av}</button>
              `).join('')}
            </div>
          </form>
        ` : ''}

        <!-- Win / Draw / Loss Visual Bar -->
        <div>
          <div class="flex items-center justify-between text-[11px] text-neutral-400 mb-2">
            <span>Result Distribution</span>
            <span class="mono-font">${winPct}% W &middot; ${drawPct}% D &middot; ${lossPct}% L</span>
          </div>
          <div class="w-full h-3 rounded-full bg-neutral-950 border border-neutral-800 overflow-hidden flex">
            ${st.played === 0
              ? `<div class="w-full h-full bg-neutral-800/40"></div>`
              : `
                <div style="width: ${barW}%" class="theme-win-bar h-full bg-white transition-all duration-300" title="Wins: ${st.won}"></div>
                <div style="width: ${barD}%" class="theme-draw-bar h-full bg-neutral-500 transition-all duration-300" title="Draws: ${st.drawn}"></div>
                <div style="width: ${barL}%" class="theme-loss-bar h-full bg-neutral-800 transition-all duration-300" title="Losses: ${st.lost}"></div>
              `
            }
          </div>
          <div class="flex items-center gap-4 text-[11px] text-neutral-400 mt-2">
            <span class="inline-flex items-center gap-1.5"><span class="theme-win-bar w-2.5 h-2.5 rounded-sm bg-white inline-block"></span>Won</span>
            <span class="inline-flex items-center gap-1.5"><span class="theme-draw-bar w-2.5 h-2.5 rounded-sm bg-neutral-500 inline-block"></span>Drawn</span>
            <span class="inline-flex items-center gap-1.5"><span class="theme-loss-bar w-2.5 h-2.5 rounded-sm bg-neutral-800 border border-neutral-700 inline-block"></span>Lost</span>
          </div>
        </div>
      </div>

      <!-- Streak Card -->
      <div class="bg-neutral-900/90 border border-neutral-800 rounded-2xl p-6 shadow-lg flex flex-col justify-between">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">Play Streak</span>
          <span class="text-[11px] text-neutral-500 mono-font">Best: ${sk.bestPlayStreak}</span>
        </div>
        <div class="flex items-center gap-4 my-4">
          <div class="w-14 h-14 rounded-2xl ${sk.playStreak > 0 ? 'bg-white text-black' : 'bg-neutral-950 text-neutral-500 border border-neutral-800'} flex items-center justify-center shadow">
            <svg class="w-8 h-8" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12.75 2.25c.41 3.06-1.17 5.2-2.93 7.03-.94.98-1.82 1.9-2.25 3.1-.35.97-.36 2.13.11 3.12-.77-.52-1.36-1.34-1.58-2.32-.99 1.25-1.6 2.86-1.6 4.57 0 3.73 3.14 6.75 7.25 6.75 4.24 0 7.75-3.27 7.75-7.5 0-3.26-1.84-5.73-3.68-7.82-.98-1.12-1.93-2.19-2.41-3.51-.22-.61-.42-1.91-.66-3.42z"/>
            </svg>
          </div>
          <div>
            <div class="mono-font text-3xl font-bold text-white leading-none">${sk.playStreak}</div>
            <div class="text-xs text-neutral-400 mt-1">Consecutive Plays</div>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2.5 pt-3 border-t border-neutral-800 text-xs">
          <div class="bg-neutral-950 border border-neutral-800 rounded-lg p-2.5">
            <div class="text-[10px] uppercase text-neutral-500">Win Streak</div>
            <div class="mono-font text-base font-semibold text-white mt-0.5">${sk.winStreak} <span class="text-[10px] text-neutral-500 font-normal">(Best ${sk.bestWinStreak})</span></div>
          </div>
          <div class="bg-neutral-950 border border-neutral-800 rounded-lg p-2.5">
            <div class="text-[10px] uppercase text-neutral-500">Daily Streak</div>
            <div class="mono-font text-base font-semibold text-white mt-0.5">${sk.dailyStreak}d <span class="text-[10px] text-neutral-500 font-normal">(Best ${sk.bestDailyStreak}d)</span></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Core Dynamic Match Stat Cards -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
      <div class="bg-neutral-900/90 border border-neutral-800 rounded-xl p-4 shadow">
        <div class="text-[11px] uppercase tracking-wider text-neutral-400">Matches Played</div>
        <div class="mono-font text-3xl font-bold text-white mt-1">${st.played}</div>
        <div class="text-[11px] text-neutral-500 mt-1">${st.checkmatesDelivered} checkmates won</div>
      </div>
      <div class="bg-neutral-900/90 border border-neutral-800 rounded-xl p-4 shadow">
        <div class="text-[11px] uppercase tracking-wider text-neutral-400">Matches Won</div>
        <div class="mono-font text-3xl font-bold text-white mt-1">${st.won}</div>
        <div class="text-[11px] text-neutral-400 mt-1">${winPct}% win rate</div>
      </div>
      <div class="bg-neutral-900/90 border border-neutral-800 rounded-xl p-4 shadow">
        <div class="text-[11px] uppercase tracking-wider text-neutral-400">Matches Lost</div>
        <div class="mono-font text-3xl font-bold text-white mt-1">${st.lost}</div>
        <div class="text-[11px] text-neutral-500 mt-1">${lossPct}% loss rate</div>
      </div>
      <div class="bg-neutral-900/90 border border-neutral-800 rounded-xl p-4 shadow">
        <div class="text-[11px] uppercase tracking-wider text-neutral-400">Matches Drawn</div>
        <div class="mono-font text-3xl font-bold text-white mt-1">${st.drawn}</div>
        <div class="text-[11px] text-neutral-500 mt-1">${drawPct}% draw rate</div>
      </div>
    </div>

    <!-- Breakdown + Recent Matches -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div class="bg-neutral-900/90 border border-neutral-800 rounded-2xl p-5 shadow-lg space-y-4">
        <div>
          <h3 class="text-xs font-semibold uppercase tracking-wider text-neutral-300 mb-2">Performance Breakdown</h3>
          ${renderBreakdownRow('As White', st.asWhite)}
          ${renderBreakdownRow('As Black', st.asBlack)}
          ${renderBreakdownRow('vs AI · Easy', st.byMode.ai1)}
          ${renderBreakdownRow('vs AI · Medium', st.byMode.ai2)}
          ${renderBreakdownRow('vs AI · Hard', st.byMode.ai3)}
          ${renderBreakdownRow('2 Players (Local)', st.byMode.pvp)}
          ${st.byMode.online ? renderBreakdownRow('Online Multiplayer', st.byMode.online) : ''}
        </div>
        <div class="grid grid-cols-2 gap-2.5 pt-3 border-t border-neutral-800">
          <div class="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
            <div class="text-[10px] uppercase text-neutral-500">Avg Accuracy</div>
            <div class="mono-font text-lg font-bold text-white mt-0.5">${avgAcc}</div>
          </div>
          <div class="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
            <div class="text-[10px] uppercase text-neutral-500">Best Accuracy</div>
            <div class="mono-font text-lg font-bold text-white mt-0.5">${bestAcc}</div>
          </div>
        </div>
      </div>

      <div class="lg:col-span-2 bg-neutral-900/90 border border-neutral-800 rounded-2xl p-5 shadow-lg flex flex-col">
        <div class="flex items-center justify-between pb-3 mb-3 border-b border-neutral-800">
          <h3 class="text-xs font-semibold uppercase tracking-wider text-neutral-300">Recent Matches</h3>
          <span class="mono-font text-[11px] text-neutral-500">${profileState.recentMatches.length} saved</span>
        </div>
        <div class="space-y-2.5 max-h-[380px] overflow-y-auto custom-scroll pr-1">
          ${matchesHtml}
        </div>
      </div>
    </div>
  `;
}

// =========================================================================
// 10. CHESS.COM-STYLE GAME REVIEW ENGINE & UI
// =========================================================================
const OPENING_BOOK_SAN = new Set([
  'e4', 'e5', 'd4', 'd5', 'c4', 'c5', 'Nf3', 'Nc6', 'Nc3', 'Nf6',
  'Bc4', 'Bb5', 'Bc5', 'Be7', 'e6', 'c6', 'g3', 'Bg7', 'd3', 'd6',
  'Be2', 'O-O', 'Bf4', 'Bg5', 'a6', 'Nbd7', 'Be3'
]);

const GRADE_META = {
  brilliant: { label: 'Brilliant', glyph: '!!', cls: 'grade-brilliant', order: 1 },
  great:     { label: 'Great',     glyph: '!',  cls: 'grade-great',     order: 2 },
  best:      { label: 'Best',      glyph: '★',  cls: 'grade-best',      order: 3 },
  excellent: { label: 'Excellent', glyph: '✓✓', cls: 'grade-excellent', order: 4 },
  good:      { label: 'Good',      glyph: '✓',  cls: 'grade-good',      order: 5 },
  book:      { label: 'Book',      glyph: 'B',  cls: 'grade-book',      order: 6 },
  inaccuracy:{ label: 'Inaccuracy',glyph: '?!', cls: 'grade-inaccuracy',order: 7 },
  mistake:   { label: 'Mistake',   glyph: '?',  cls: 'grade-mistake',   order: 8 },
  blunder:   { label: 'Blunder',   glyph: '??', cls: 'grade-blunder',   order: 9 }
};

const PIECE_NAMES = { P: 'Pawn', N: 'Knight', B: 'Bishop', R: 'Rook', Q: 'Queen', K: 'King' };

let reviewState = {
  match: null,
  records: [],       // reconstructed { ply, color, notation, move, stateBefore, stateAfter }
  analyzed: [],      // per-ply analysis objects
  currentPly: 0,     // 0 = start, 1..N = after ply i
  flipped: false,
  filter: 'all',     // 'all' | 'mistakes'
  showBestArrow: true,
  analyzing: false,
  runId: 0,
  whiteAccuracy: null,
  blackAccuracy: null,
  counts: { w: {}, b: {} }
};

function switchTab(tab) {
  if (uiState.activeTab === 'play' && tab !== 'play') {
    syncActiveClockElapsed();
  }
  uiState.activeTab = tab;
  if (tab === 'play' && !gameState.gameOver && gameState.timeControlMinutes > 0) {
    gameState.lastTickTime = Date.now();
  }
  document.getElementById('playView').classList.toggle('hidden', tab !== 'play');
  document.getElementById('reviewView').classList.toggle('hidden', tab !== 'review');
  document.getElementById('profileView').classList.toggle('hidden', tab !== 'profile');
  document.getElementById('playHeaderControls').classList.toggle('hidden', tab !== 'play');

  const tabs = { play: 'tabPlayBtn', review: 'tabReviewBtn', profile: 'tabProfileBtn' };
  Object.entries(tabs).forEach(([k, id]) => {
    const el = document.getElementById(id);
    el.className = k === tab
      ? 'nav-tab nav-tab-active px-3 py-1.5 text-xs rounded-md flex items-center gap-1.5'
      : 'nav-tab px-3 py-1.5 text-xs rounded-md flex items-center gap-1.5';
  });

  if (tab === 'profile') {
    renderProfileView();
  } else if (tab === 'review') {
    document.getElementById('reviewReadyDot').classList.add('hidden');
    renderReviewView();
  }
}

function openLatestReview() {
  closeGameOverModal();
  if (uiState.latestMatchId) {
    openMatchReviewById(uiState.latestMatchId);
    return;
  }
  if (profileState.recentMatches.length > 0) {
    openMatchReviewById(profileState.recentMatches[0].id);
    return;
  }
  switchTab('review');
}

function openMatchReviewById(matchId) {
  const match = profileState.recentMatches.find(m => m.id === matchId);
  if (!match) return;
  switchTab('review');
  startMatchReview(match);
}

function reconstructMoveRecords(compactMoves) {
  let state = {
    board: createInitialBoard(),
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,
    halfMoveClock: 0,
    fullMoveNumber: 1
  };
  const records = [];
  for (let i = 0; i < compactMoves.length; i++) {
    const cm = compactMoves[i];
    const legal = generateLegalMoves(state, state.turn);
    const matched = legal.find(m =>
      m.from.r === cm.from.r &&
      m.from.c === cm.from.c &&
      m.to.r === cm.to.r &&
      m.to.c === cm.to.c &&
      (m.promotion || null) === (cm.promotion || null)
    );
    if (!matched) break;
    const stateBefore = cloneState(state);
    const stateAfter = applyMoveToState(state, matched);
    const notation = cm.notation || formatAlgebraicNotation(state, matched, legal, stateAfter);
    records.push({
      ply: i + 1,
      color: state.turn,
      notation,
      move: matched,
      stateBefore,
      stateAfter
    });
    state = stateAfter;
  }
  return records;
}

// Capture-only quiescence search so Review catches hanging pieces & recaptures

function cpToWinPct(cp) {
  if (cp >= 90000) return 100;
  if (cp <= -90000) return 0;
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

function formatCpEval(cpWhite) {
  if (Math.abs(cpWhite) >= 90000) {
    const plies = Math.max(1, Math.round((100005 - Math.abs(cpWhite))));
    return (cpWhite > 0 ? '+M' : '-M') + Math.ceil(plies / 2);
  }
  const pawns = cpWhite / 100;
  return (pawns > 0 ? '+' : '') + pawns.toFixed(1);
}

function movesMatch(a, b) {
  return a && b &&
    a.from.r === b.from.r && a.from.c === b.from.c &&
    a.to.r === b.to.r && a.to.c === b.to.c &&
    (a.promotion || null) === (b.promotion || null);
}

function countPiecesOnBoard(board) {
  let count = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]) count++;
    }
  }
  return count;
}

function classifyAndExplainMove(rec, evaluatedMoves) {
  const color = rec.color;
  const isWhite = color === 'w';
  const sorted = [...evaluatedMoves].sort((a, b) =>
    isWhite ? (b.scoreWhite - a.scoreWhite) : (a.scoreWhite - b.scoreWhite)
  );

  const bestEntry = sorted[0];
  const secondEntry = sorted[1] || null;
  const playedEntry = sorted.find(e => movesMatch(e.move, rec.move)) || bestEntry;

  const bestCpForMover = isWhite ? bestEntry.scoreWhite : -bestEntry.scoreWhite;
  const playedCpForMover = isWhite ? playedEntry.scoreWhite : -playedEntry.scoreWhite;
  const secondCpForMover = secondEntry ? (isWhite ? secondEntry.scoreWhite : -secondEntry.scoreWhite) : playedCpForMover;

  const winBefore = cpToWinPct(bestCpForMover);
  const winAfter = cpToWinPct(playedCpForMover);
  const secondWin = cpToWinPct(secondCpForMover);

  const winLoss = Math.max(0, winBefore - winAfter);
  const cpLoss = Math.max(0, bestCpForMover - playedCpForMover);

  const opp = isWhite ? 'b' : 'w';
  const movedType = rec.move.piece[1];
  const movedVal = PIECE_VALUES[movedType];
  const capturedVal = rec.move.captured ? PIECE_VALUES[rec.move.captured[1]] : 0;
  const landsAttacked = isSquareAttacked(rec.stateAfter.board, rec.move.to.r, rec.move.to.c, opp);
  const isSacrifice = movedType !== 'P' && movedType !== 'K' && landsAttacked && movedVal > capturedVal + 50;

  const isBook = rec.ply <= 6 && winLoss <= 2.5 && OPENING_BOOK_SAN.has(rec.notation);
  const missedMate = bestCpForMover >= 90000 && playedCpForMover < 90000;
  const allowedMate = playedCpForMover <= -90000 && bestCpForMover > -90000;

  let grade = 'good';
  if (isBook) {
    grade = 'book';
  } else if (missedMate || allowedMate || winLoss > 22) {
    grade = 'blunder';
  } else if (winLoss > 12) {
    grade = 'mistake';
  } else if (winLoss > 6) {
    grade = 'inaccuracy';
  } else if (isSacrifice && winLoss <= 1.8 && winAfter >= 46) {
    grade = 'brilliant';
  } else if (secondEntry && winLoss <= 1.5 && (winBefore - secondWin) >= 10) {
    grade = 'great';
  } else if (movesMatch(rec.move, bestEntry.move) || winLoss <= 0.6) {
    grade = 'best';
  } else if (winLoss <= 2.5) {
    grade = 'excellent';
  } else {
    grade = 'good';
  }

  const moveAcc = grade === 'book'
    ? 100
    : Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * winLoss) - 3.1669));

  const evalBeforeStr = formatCpEval(bestEntry.scoreWhite);
  const evalAfterStr = formatCpEval(playedEntry.scoreWhite);
  const bestSan = bestEntry.notation;

  let explanation = '';
  if (grade === 'book') {
    explanation = `${rec.notation} is a standard opening book move that develops cleanly.`;
  } else if (grade === 'brilliant') {
    explanation = `${rec.notation} is a Brilliant sacrifice! Offering material keeps strong pressure (${evalAfterStr}).`;
  } else if (grade === 'great') {
    explanation = `${rec.notation} is a Great move — it was the only strong reply to hold or press the position (${evalAfterStr}).`;
  } else if (grade === 'best') {
    explanation = `${rec.notation} is the engine's top choice in this position (${evalAfterStr}).`;
  } else if (grade === 'excellent') {
    explanation = `${rec.notation} is an Excellent move, nearly matching the top line ${bestSan} (${evalAfterStr}).`;
  } else if (grade === 'good') {
    explanation = `${rec.notation} is a solid Good move. ${bestSan !== rec.notation ? `${bestSan} was slightly more accurate.` : ''}`;
  } else {
    // Inaccuracy / Mistake / Blunder explanation
    const reasons = [];
    if (allowedMate) {
      reasons.push('This move walks into a forced checkmate.');
    } else if (missedMate) {
      reasons.push(`This missed a forced checkmate with ${bestSan}.`);
    } else if (landsAttacked && movedType !== 'P' && movedVal > capturedVal + 100) {
      reasons.push(`Your ${PIECE_NAMES[movedType].toLowerCase()} lands on an attacked square and risks material loss.`);
    } else if (bestEntry.move.captured && (!rec.move.captured || PIECE_VALUES[bestEntry.move.captured[1]] > capturedVal)) {
      reasons.push(`This missed capturing an opponent ${PIECE_NAMES[bestEntry.move.captured[1]].toLowerCase()} with ${bestSan}.`);
    } else if (bestEntry.notation.includes('+') && !rec.notation.includes('+')) {
      reasons.push(`This missed an important tactical check (${bestSan}).`);
    } else {
      reasons.push(`Evaluation shifted from ${evalBeforeStr} to ${evalAfterStr}, giving the opponent counterplay.`);
    }

    const labelWord = GRADE_META[grade].label;
    explanation = `${labelWord}: ${reasons.join(' ')} Better was ${bestSan}.`;
  }

  return {
    ply: rec.ply,
    color,
    notation: rec.notation,
    move: rec.move,
    bestMove: bestEntry.move,
    bestNotation: bestSan,
    evalBeforeWhite: bestEntry.scoreWhite,
    evalAfterWhite: playedEntry.scoreWhite,
    winLoss,
    cpLoss,
    moveAcc,
    grade,
    explanation
  };
}

function startMatchReview(match) {
  const runId = ++reviewState.runId;
  const records = reconstructMoveRecords(match.moves);
  reviewState.match = match;
  reviewState.records = records;
  reviewState.analyzed = [];
  reviewState.currentPly = records.length;
  reviewState.flipped = match.mode === 'ai' && match.playerSide === 'b';
  reviewState.showBestArrow = true;
  reviewState.analyzing = records.length > 0;
  reviewState.whiteAccuracy = null;
  reviewState.blackAccuracy = null;
  reviewState.counts = { w: {}, b: {} };
  Object.keys(GRADE_META).forEach(g => {
    reviewState.counts.w[g] = 0;
    reviewState.counts.b[g] = 0;
  });

  renderReviewView();

  if (records.length === 0) return;

  let idx = 0;
  function analyzeNextPly() {
    if (runId !== reviewState.runId) return;

    if (idx >= records.length) {
      reviewState.analyzing = false;
      finalizeReviewSummary();
      renderReviewView();
      return;
    }

    const rec = records[idx];
    const state = rec.stateBefore;
    const legal = generateLegalMoves(state, state.turn);
    const pieceCount = countPiecesOnBoard(state.board);
    const depth = pieceCount <= 12 ? 2 : 1; // +2 quiescence makes depth 1/2 fast & tactically sharp
    const isMaximizing = state.turn === 'w';

    const evaluatedMoves = legal.map(move => {
      const next = applyMoveToState(state, move);
      const notation = formatAlgebraicNotation(state, move, legal, next);
      const scoreWhite = reviewMinimax(next, depth, -Infinity, Infinity, !isMaximizing);
      return { move, notation, scoreWhite };
    });

    const item = classifyAndExplainMove(rec, evaluatedMoves);
    reviewState.analyzed.push(item);
    reviewState.counts[item.color][item.grade] = (reviewState.counts[item.color][item.grade] || 0) + 1;

    idx += 1;
    updateReviewProgressUI(idx, records.length);

    setTimeout(analyzeNextPly, 6);
  }

  setTimeout(analyzeNextPly, 20);
}

function updateReviewProgressUI(done, total) {
  const box = document.getElementById('reviewProgressBox');
  const pctEl = document.getElementById('reviewProgressPct');
  const barEl = document.getElementById('reviewProgressBar');
  if (!box) return;
  if (done < total) {
    box.classList.remove('hidden');
    const pct = Math.round((done / total) * 100);
    pctEl.textContent = `${pct}% (${done}/${total})`;
    barEl.style.width = `${pct}%`;
  } else {
    box.classList.add('hidden');
  }
}

function finalizeReviewSummary() {
  const wMoves = reviewState.analyzed.filter(a => a.color === 'w');
  const bMoves = reviewState.analyzed.filter(a => a.color === 'b');
  const avg = arr => arr.length ? (arr.reduce((s, x) => s + x.moveAcc, 0) / arr.length) : 100;

  reviewState.whiteAccuracy = avg(wMoves);
  reviewState.blackAccuracy = avg(bMoves);

  // Persist accuracy + mistake/blunder summary back into match & profile stats once
  const m = reviewState.match;
  if (m) {
    const userColor = m.playerSide || 'w';
    const userAcc = userColor === 'w' ? reviewState.whiteAccuracy : reviewState.blackAccuracy;
    const userMoves = reviewState.analyzed.filter(a => a.color === userColor);
    const mistakes = userMoves.filter(a => a.grade === 'mistake' || a.grade === 'inaccuracy').length;
    const blunders = userMoves.filter(a => a.grade === 'blunder').length;

    const stored = profileState.recentMatches.find(rm => rm.id === m.id);
    if (stored && stored.accuracy === null) {
      stored.accuracy = userAcc;
      stored.mistakesCount = mistakes;
      stored.blundersCount = blunders;
      profileState.stats.accuracySum += userAcc;
      profileState.stats.accuracyCount += 1;
      if (profileState.stats.bestAccuracy === null || userAcc > profileState.stats.bestAccuracy) {
        profileState.stats.bestAccuracy = userAcc;
      }
      saveProfile();
    }
  }
}

function reviewStepTo(ply) {
  const maxPly = reviewState.records.length;
  reviewState.currentPly = Math.max(0, Math.min(maxPly, ply));
  renderReviewView();
}

function reviewStepBy(delta) {
  reviewStepTo(reviewState.currentPly + delta);
}

function reviewStepToEnd() {
  reviewStepTo(reviewState.records.length);
}

function flipReviewBoard() {
  reviewState.flipped = !reviewState.flipped;
  renderReviewView();
}

function toggleBestMoveArrow() {
  reviewState.showBestArrow = !reviewState.showBestArrow;
  renderReviewView();
}

function setReviewFilter(filter) {
  reviewState.filter = filter;
  document.getElementById('revFilterAllBtn').className = filter === 'all'
    ? 'px-2 py-1 rounded btn-mono-active'
    : 'px-2 py-1 rounded text-neutral-400 hover:text-white';
  document.getElementById('revFilterMistakesBtn').className = filter === 'mistakes'
    ? 'px-2 py-1 rounded btn-mono-active'
    : 'px-2 py-1 rounded text-neutral-400 hover:text-white';
  renderReviewMoveList();
}

function jumpToNextMistake() {
  if (reviewState.analyzed.length === 0) return;
  const badGrades = new Set(['inaccuracy', 'mistake', 'blunder']);
  const badPlies = reviewState.analyzed.filter(a => badGrades.has(a.grade)).map(a => a.ply);
  if (badPlies.length === 0) return;
  const next = badPlies.find(p => p > reviewState.currentPly);
  reviewStepTo(next !== undefined ? next : badPlies[0]);
}

function renderReviewBoard() {
  const boardEl = document.getElementById('reviewBoard');
  const arrowSvg = document.getElementById('reviewArrowSvg');
  boardEl.innerHTML = '';
  arrowSvg.innerHTML = '';

  const ply = reviewState.currentPly;
  const rec = ply > 0 ? reviewState.records[ply - 1] : null;
  const analysis = ply > 0 ? reviewState.analyzed[ply - 1] : null;

  const board = rec ? rec.stateAfter.board : createInitialBoard();
  const files = ['a','b','c','d','e','f','g','h'];
  const ranks = ['8','7','6','5','4','3','2','1'];

  const wKing = isInCheck(board, 'w') ? findKing(board, 'w') : null;
  const bKing = isInCheck(board, 'b') ? findKing(board, 'b') : null;

  for (let displayR = 0; displayR < 8; displayR++) {
    for (let displayC = 0; displayC < 8; displayC++) {
      const r = reviewState.flipped ? (7 - displayR) : displayR;
      const c = reviewState.flipped ? (7 - displayC) : displayC;

      const sq = document.createElement('div');
      const isLight = (r + c) % 2 === 0;
      sq.className = `square ${isLight ? 'light' : 'dark'}`;

      if (rec && ((rec.move.from.r === r && rec.move.from.c === c) || (rec.move.to.r === r && rec.move.to.c === c))) {
        sq.classList.add('last-move');
      }
      if ((wKing && wKing.r === r && wKing.c === c) || (bKing && bKing.r === r && bKing.c === c)) {
        sq.classList.add('in-check');
      }

      if (displayC === 0) {
        const rankSpan = document.createElement('span');
        rankSpan.className = 'coord-rank';
        rankSpan.textContent = ranks[r];
        sq.appendChild(rankSpan);
      }
      if (displayR === 7) {
        const fileSpan = document.createElement('span');
        fileSpan.className = 'coord-file';
        fileSpan.textContent = files[c];
        sq.appendChild(fileSpan);
      }

      const piece = board[r][c];
      if (piece) {
        const wrapper = document.createElement('div');
        wrapper.className = 'piece-wrapper';
        wrapper.innerHTML = PIECE_SVGS[piece];
        sq.appendChild(wrapper);
      }

      if (analysis && rec.move.to.r === r && rec.move.to.c === c) {
        const meta = GRADE_META[analysis.grade];
        const badge = document.createElement('span');
        badge.className = `sq-grade-badge ${meta.cls}`;
        badge.textContent = meta.glyph;
        sq.appendChild(badge);
      }

      boardEl.appendChild(sq);
    }
  }

  // Draw Best Move Arrow when move wasn't Best/Book/Brilliant/Great
  if (analysis && reviewState.showBestArrow &&
      ['inaccuracy', 'mistake', 'blunder', 'good', 'excellent'].includes(analysis.grade) &&
      !movesMatch(analysis.move, analysis.bestMove)) {
    const toCoord = (sq) => {
      const dispC = reviewState.flipped ? (7 - sq.c) : sq.c;
      const dispR = reviewState.flipped ? (7 - sq.r) : sq.r;
      return { x: dispC * 100 + 50, y: dispR * 100 + 50 };
    };
    const p1 = toCoord(analysis.bestMove.from);
    const p2 = toCoord(analysis.bestMove.to);
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const endX = p2.x - (dx / len) * 20;
    const endY = p2.y - (dy / len) * 20;

    arrowSvg.innerHTML = `
      <defs>
        <marker id="bestArrowHead" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="rgba(255,255,255,0.92)" />
        </marker>
      </defs>
      <line x1="${p1.x}" y1="${p1.y}" x2="${endX}" y2="${endY}"
        stroke="rgba(0,0,0,0.65)" stroke-width="18" stroke-linecap="round" />
      <line x1="${p1.x}" y1="${p1.y}" x2="${endX}" y2="${endY}"
        stroke="rgba(255,255,255,0.92)" stroke-width="11" stroke-linecap="round"
        marker-end="url(#bestArrowHead)" />
    `;
  }
}

function renderReviewEvalBarAndGraph() {
  const ply = reviewState.currentPly;
  const analysis = ply > 0 ? reviewState.analyzed[ply - 1] : null;
  const cpWhite = analysis ? analysis.evalAfterWhite : 0;
  const whiteShare = cpToWinPct(cpWhite);

  const fillEl = document.getElementById('reviewEvalFill');
  const textEl = document.getElementById('reviewEvalText');
  fillEl.style.height = `${reviewState.flipped ? (100 - whiteShare) : whiteShare}%`;
  textEl.textContent = formatCpEval(cpWhite);

  // Eval Graph
  const svg = document.getElementById('reviewEvalGraph');
  const total = reviewState.records.length;
  if (total === 0 || reviewState.analyzed.length === 0) {
    svg.innerHTML = '<line x1="0" y1="32" x2="320" y2="32" stroke="#404040" stroke-width="1" />';
    return;
  }

  const pts = [{ x: 0, y: 32 }];
  reviewState.analyzed.forEach((item, i) => {
    const x = ((i + 1) / total) * 320;
    const winPct = cpToWinPct(item.evalAfterWhite);
    const y = 64 - (winPct / 100) * 64;
    pts.push({ x, y, ply: item.ply, grade: item.grade });
  });

  const polyPoints = `0,32 ${pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} ${pts[pts.length - 1].x.toFixed(1)},32`;
  const linePoints = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const curX = (ply / total) * 320;

  const markers = pts.filter(p => p.grade && ['mistake', 'blunder'].includes(p.grade))
    .map(p => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.8" fill="#ffffff" stroke="#000000" stroke-width="1" />`)
    .join('');

  const isLightTheme = uiState.theme === 'light';
  const topRectFill = isLightTheme ? '#f2f8f4' : '#0c2117';
  const botRectFill = isLightTheme ? '#dcebe2' : '#06140d';
  const polyFill = isLightTheme ? 'rgba(21,128,61,0.22)' : 'rgba(74,222,128,0.28)';
  const lineStroke = isLightTheme ? '#15803d' : '#86efac';
  const midStroke = isLightTheme ? '#86b298' : '#2d5a43';
  const curStroke = isLightTheme ? '#062814' : '#dcfce7';

  svg.innerHTML = `
    <rect x="0" y="0" width="320" height="32" fill="${topRectFill}" />
    <rect x="0" y="32" width="320" height="32" fill="${botRectFill}" />
    <polygon points="${polyPoints}" fill="${polyFill}" />
    <polyline points="${linePoints}" fill="none" stroke="${lineStroke}" stroke-width="1.6" />
    <line x1="0" y1="32" x2="320" y2="32" stroke="${midStroke}" stroke-dasharray="3 3" stroke-width="1" />
    ${markers}
    <line x1="${curX.toFixed(1)}" y1="0" x2="${curX.toFixed(1)}" y2="64" stroke="${curStroke}" stroke-width="1.4" />
  `;

  svg.onclick = (e) => {
    const rect = svg.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    reviewStepTo(Math.round(ratio * total));
  };
}

function renderReviewCoachAndSummary() {
  const m = reviewState.match;
  const ply = reviewState.currentPly;
  const analysis = ply > 0 ? reviewState.analyzed[ply - 1] : null;

  document.getElementById('reviewMatchResult').textContent = m ? m.resultText : 'Match Analysis';
  const wAccStr = reviewState.whiteAccuracy !== null ? reviewState.whiteAccuracy.toFixed(1) + '%' : '--%';
  const bAccStr = reviewState.blackAccuracy !== null ? reviewState.blackAccuracy.toFixed(1) + '%' : '--%';
  document.getElementById('revWhiteAccuracyCard').textContent = wAccStr;
  document.getElementById('revBlackAccuracyCard').textContent = bAccStr;

  if (reviewState.whiteAccuracy !== null && reviewState.blackAccuracy !== null) {
    const avgAcc = (reviewState.whiteAccuracy + reviewState.blackAccuracy) / 2;
    const estRating = Math.round(400 + Math.pow(avgAcc / 100, 2.2) * 1800);
    document.getElementById('reviewGameRating').textContent = `Est. ${estRating}`;
  } else {
    document.getElementById('reviewGameRating').textContent = 'Analyzing...';
  }

  const topIsWhite = reviewState.flipped;
  const revTopAv = document.getElementById('revTopAvatar');
  const revBotAv = document.getElementById('revBottomAvatar');
  document.getElementById('revTopName').textContent = topIsWhite ? 'White' : 'Black';
  document.getElementById('revBottomName').textContent = topIsWhite ? 'Black' : 'White';
  revTopAv.textContent = topIsWhite ? '♔' : '♚';
  revBotAv.textContent = topIsWhite ? '♚' : '♔';
  revTopAv.className = topIsWhite
    ? 'chess-avatar-w w-7 h-7 rounded-md bg-white border border-neutral-300 flex items-center justify-center text-xs font-bold text-black'
    : 'chess-avatar-b w-7 h-7 rounded-md bg-neutral-950 border border-neutral-600 flex items-center justify-center text-xs font-bold text-white';
  revBotAv.className = topIsWhite
    ? 'chess-avatar-b w-7 h-7 rounded-md bg-neutral-950 border border-neutral-600 flex items-center justify-center text-xs font-bold text-white'
    : 'chess-avatar-w w-7 h-7 rounded-md bg-white border border-neutral-300 flex items-center justify-center text-xs font-bold text-black';
  document.getElementById('revTopAcc').textContent = topIsWhite ? wAccStr : bAccStr;
  document.getElementById('revBottomAcc').textContent = topIsWhite ? bAccStr : wAccStr;
  document.getElementById('revBottomPlyLabel').textContent = `Move ${ply} / ${reviewState.records.length}`;

  // Coach Card
  const pill = document.getElementById('coachGradePill');
  const title = document.getElementById('coachMoveTitle');
  const delta = document.getElementById('coachEvalDelta');
  const exp = document.getElementById('coachExplanation');
  const bestRow = document.getElementById('coachBestMoveRow');
  const bestSanEl = document.getElementById('coachBestMoveNotation');
  const arrowBtn = document.getElementById('coachToggleArrowBtn');

  if (!analysis) {
    pill.className = 'px-2 py-0.5 rounded-full text-[11px] font-bold grade-best';
    pill.textContent = 'START';
    title.textContent = 'Starting Position';
    delta.textContent = '0.0';
    exp.textContent = reviewState.analyzing
      ? 'Evaluating each move to identify inaccuracies, mistakes, blunders, and best lines...'
      : 'Step through the moves or click "Mistake →" to inspect critical errors and missed tactics.';
    bestRow.classList.add('hidden');
  } else {
    const meta = GRADE_META[analysis.grade];
    const moveNum = Math.ceil(analysis.ply / 2);
    const prefix = analysis.color === 'w' ? `${moveNum}.` : `${moveNum}...`;
    pill.className = `px-2 py-0.5 rounded-full text-[11px] font-bold ${meta.cls}`;
    pill.textContent = `${meta.glyph} ${meta.label.toUpperCase()}`;
    title.textContent = `${prefix} ${analysis.notation}`;
    delta.textContent = `${formatCpEval(analysis.evalBeforeWhite)} → ${formatCpEval(analysis.evalAfterWhite)}`;
    exp.textContent = analysis.explanation;

    if (!movesMatch(analysis.move, analysis.bestMove)) {
      bestRow.classList.remove('hidden');
      bestSanEl.textContent = analysis.bestNotation;
      arrowBtn.textContent = reviewState.showBestArrow ? 'Hide Arrow' : 'Show Arrow';
    } else {
      bestRow.classList.add('hidden');
    }
  }

  // Classification Breakdown Table
  const clsContainer = document.getElementById('reviewClassCounts');
  clsContainer.innerHTML = Object.entries(GRADE_META).map(([key, meta]) => `
    <div class="grid grid-cols-12 items-center py-1.5">
      <div class="col-span-6 flex items-center gap-2">
        <span class="inline-flex items-center justify-center min-w-[22px] h-5 px-1 rounded-full text-[10px] font-bold ${meta.cls}">${meta.glyph}</span>
        <span class="text-neutral-300">${meta.label}</span>
      </div>
      <div class="col-span-3 text-center mono-font text-white">${reviewState.counts.w[key] || 0}</div>
      <div class="col-span-3 text-center mono-font text-neutral-300">${reviewState.counts.b[key] || 0}</div>
    </div>
  `).join('');

  // Nav button disabled states
  document.getElementById('revStartBtn').disabled = ply <= 0;
  document.getElementById('revPrevBtn').disabled = ply <= 0;
  document.getElementById('revNextBtn').disabled = ply >= reviewState.records.length;
  document.getElementById('revEndBtn').disabled = ply >= reviewState.records.length;
}

function renderReviewMoveList() {
  const listEl = document.getElementById('reviewMoveList');
  const items = reviewState.analyzed;

  if (items.length === 0) {
    listEl.innerHTML = '<div class="text-neutral-500 text-center py-8 italic">Preparing move breakdown...</div>';
    return;
  }

  const badGrades = new Set(['inaccuracy', 'mistake', 'blunder']);
  const filtered = reviewState.filter === 'mistakes'
    ? items.filter(a => badGrades.has(a.grade))
    : items;

  if (filtered.length === 0) {
    listEl.innerHTML = '<div class="text-neutral-400 text-center py-8">No inaccuracies, mistakes, or blunders found!</div>';
    return;
  }

  listEl.innerHTML = filtered.map(a => {
    const meta = GRADE_META[a.grade];
    const moveNum = Math.ceil(a.ply / 2);
    const prefix = a.color === 'w' ? `${moveNum}.` : `${moveNum}...`;
    const isCurrent = reviewState.currentPly === a.ply;

    return `
      <button onclick="reviewStepTo(${a.ply})" class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition ${isCurrent ? 'bg-neutral-800 border border-neutral-500 text-white' : 'hover:bg-neutral-800/50 text-neutral-300 border border-transparent'}">
        <div class="flex items-center gap-2 min-w-0">
          <span class="mono-font text-neutral-500 w-9 shrink-0">${prefix}</span>
          <span class="mono-font font-semibold truncate">${a.notation}</span>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          ${a.bestNotation !== a.notation && badGrades.has(a.grade)
            ? `<span class="text-[10px] text-neutral-400 mono-font">Best: ${a.bestNotation}</span>`
            : ''}
          <span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold ${meta.cls}">${meta.glyph} ${meta.label}</span>
        </div>
      </button>
    `;
  }).join('');
}

function renderReviewView() {
  const hasMatch = Boolean(reviewState.match);
  document.getElementById('reviewEmptyState').classList.toggle('hidden', hasMatch);
  document.getElementById('reviewWorkspace').classList.toggle('hidden', !hasMatch);
  if (!hasMatch) return;

  renderReviewBoard();
  renderReviewEvalBarAndGraph();
  renderReviewCoachAndSummary();
  renderReviewMoveList();
}

// Keyboard navigation during Game Review
window.addEventListener('keydown', (e) => {
  if (uiState.activeTab !== 'review' || !reviewState.match) return;
  if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
  if (e.key === 'ArrowLeft') { e.preventDefault(); reviewStepBy(-1); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); reviewStepBy(1); }
  else if (e.key === 'Home') { e.preventDefault(); reviewStepTo(0); }
  else if (e.key === 'End') { e.preventDefault(); reviewStepToEnd(); }
});

// Boot application on load
window.addEventListener('DOMContentLoaded', () => {
  loadTheme();
  loadProfile();
  updateHeaderStreakUI(false);
  checkInitialAuth();
  checkUrlRoomInvite();
  resetGame();
});

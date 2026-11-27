// =========================================================================
// REAL-TIME ONLINE MULTIPLAYER (PEER-TO-PEER WEBRTC VIA PEERJS)
// =========================================================================

function toggleAiModelDropdown() {
  const menu = document.getElementById('aiModelDropdownMenu');
  if (!menu) return;
  const isHidden = menu.classList.contains('hidden');
  if (isHidden) {
    renderAiModelDropdown();
    menu.classList.remove('hidden');
  } else {
    menu.classList.add('hidden');
  }
}

function renderAiModelDropdown() {
  const menu = document.getElementById('aiModelDropdownMenu');
  if (!menu) return;
  menu.innerHTML = Object.values(AI_MODELS).map(m => {
    const isSelected = uiState.selectedAiModel === m.id;
    return `
      <div onclick="selectAiModel('${m.id}')" class="p-2 rounded-lg cursor-pointer transition flex items-start gap-2.5 ${isSelected ? 'bg-white text-black font-semibold' : 'hover:bg-neutral-800 text-neutral-200'}">
        <span class="text-base">${m.icon}</span>
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between gap-1">
            <span class="text-xs truncate">${m.name}</span>
            <span class="text-[9px] px-1.5 py-0.2 rounded border ${isSelected ? 'border-black/30 bg-black/10 text-black' : 'border-neutral-700 bg-neutral-800 text-neutral-300'}">${m.badge}</span>
          </div>
          <p class="text-[10px] mt-0.5 leading-tight ${isSelected ? 'text-neutral-700' : 'text-neutral-400'}">${m.desc}</p>
        </div>
      </div>
    `;
  }).join('');
}

function selectAiModel(modelId) {
  if (!AI_MODELS[modelId]) return;
  uiState.selectedAiModel = modelId;
  const model = AI_MODELS[modelId];
  const icon = document.getElementById('aiModelIcon');
  const name = document.getElementById('aiModelName');
  const menu = document.getElementById('aiModelDropdownMenu');
  if (icon) icon.textContent = model.icon;
  if (name) name.textContent = model.name;
  if (menu) menu.classList.add('hidden');
  updatePlayerHeaders();
  updateCompanionHeader();
  addCompanionCommentary(`Switched opponent to ${model.name}. ${model.desc}`);
  resetGame();
}

function setDifficulty(level) {
  uiState.difficulty = level;
  const map = { 1: 'diffEasyBtn', 2: 'diffMedBtn', 3: 'diffHardBtn' };
  [1, 2, 3].forEach(lvl => {
    const el = document.getElementById(map[lvl]);
    if (el) {
      el.className = lvl === level
        ? 'px-2.5 py-1.5 text-xs rounded-md transition btn-mono-active'
        : 'px-2.5 py-1.5 text-xs rounded-md transition text-neutral-300 hover:text-white';
    }
  });
  updatePlayerHeaders();
}

function togglePlayerSide() {
  uiState.playerSide = uiState.playerSide === 'w' ? 'b' : 'w';
  const dot = document.getElementById('sideIndicatorDot');
  const txt = document.getElementById('sideIndicatorText');
  if (dot && txt) {
    if (uiState.playerSide === 'w') {
      dot.className = 'w-2.5 h-2.5 rounded-full bg-white border border-neutral-500 inline-block';
      txt.textContent = 'Play: White';
    } else {
      dot.className = 'w-2.5 h-2.5 rounded-full bg-neutral-950 border border-neutral-400 inline-block';
      txt.textContent = 'Play: Black';
    }
  }
  resetGame();
}

// Network Adapter Interface
class ChessNetworkAdapter {
  constructor() {
    this.peer = null;
    this.conn = null;
    this.roomId = null;
    this.isHost = false;
    this.connected = false;
    this.onConnectCallback = null;
    this.onDisconnectCallback = null;
    this.onDataCallback = null;
    this.onErrorCallback = null;
  }

  init(peerId, onReady, onError) {
    if (this.peer) {
      try { this.peer.destroy(); } catch (_) {}
    }
    // Connect to PeerJS cloud signaling servers
    this.peer = new Peer(peerId, {
      debug: 1,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:global.stun.twilio.com:3478' }
        ]
      }
    });

    this.peer.on('open', (id) => {
      this.roomId = id;
      if (onReady) onReady(id);
    });

    this.peer.on('connection', (connection) => {
      // If we are host and someone connects
      this.setupConnection(connection);
    });

    this.peer.on('error', (err) => {
      console.warn('Peer network error:', err);
      if (onError) onError(err);
      if (this.onErrorCallback) this.onErrorCallback(err);
    });
  }

  connectTo(peerId, onOpen, onError) {
    if (!this.peer) return;
    const connection = this.peer.connect(peerId, { reliable: true });
    this.setupConnection(connection, onOpen, onError);
  }

  setupConnection(connection, onOpen, onError) {
    this.conn = connection;

    this.conn.on('open', () => {
      this.connected = true;
      if (onOpen) onOpen();
      if (this.onConnectCallback) this.onConnectCallback();
    });

    this.conn.on('data', (data) => {
      if (this.onDataCallback) this.onDataCallback(data);
    });

    this.conn.on('close', () => {
      this.connected = false;
      if (this.onDisconnectCallback) this.onDisconnectCallback();
    });

    this.conn.on('error', (err) => {
      console.warn('Connection error:', err);
      if (onError) onError(err);
      if (this.onErrorCallback) this.onErrorCallback(err);
    });
  }

  send(type, payload = {}) {
    if (this.conn && this.connected) {
      try {
        this.conn.send({ type, ...payload, timestamp: Date.now() });
      } catch (err) {
        console.warn('Failed to send message over peer connection:', err);
      }
    }
  }

  disconnect() {
    if (this.conn) {
      try { this.conn.close(); } catch (_) {}
      this.conn = null;
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch (_) {}
      this.peer = null;
    }
    this.connected = false;
    this.roomId = null;
  }
}

// Global Online State
const onlineState = {
  adapter: new ChessNetworkAdapter(),
  roomId: null,
  role: null, // 'host' | 'client'
  myColor: 'w',
  opponentConnected: false,
  opponentName: 'Opponent',
  disconnectTimer: null,
  disconnectSecondsLeft: 60,
  drawOfferedBy: null, // 'w' | 'b'
  rematchOfferedBy: null,
  hostPreferredColor: 'random', // 'w' | 'b' | 'random'
  timeControlMinutes: 10,
  incrementSeconds: 0,
  chatMessages: [] // { sender, text, time }
};

// Quick Reactions
const QUICK_REACTIONS = [
  'Good luck! ♟',
  'Nice move! 👏',
  'Oops! 😅',
  'Thinking... 🤔',
  'Good game! 🤝',
  'Well played! 🏆'
];

// Helper to generate 6-character room codes
function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Avoid easily confused chars
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// -------------------------------------------------------------------------
// GAME MODE SELECTION & UI TAB SWITCHING
// -------------------------------------------------------------------------
function setGameMode(mode) {
  uiState.mode = mode;
  document.getElementById('modeAiBtn').className = mode === 'ai'
    ? 'px-3 py-1.5 text-xs rounded-md transition btn-mono-active'
    : 'px-3 py-1.5 text-xs rounded-md transition text-neutral-300 hover:text-white';
  document.getElementById('modePvpBtn').className = mode === 'pvp'
    ? 'px-3 py-1.5 text-xs rounded-md transition btn-mono-active'
    : 'px-3 py-1.5 text-xs rounded-md transition text-neutral-300 hover:text-white';
  document.getElementById('modeOnlineBtn').className = mode === 'online'
    ? 'px-3 py-1.5 text-xs rounded-md transition btn-mono-active'
    : 'px-3 py-1.5 text-xs rounded-md transition text-neutral-300 hover:text-white';

  document.getElementById('difficultyGroup').style.display = mode === 'ai' ? 'inline-flex' : 'none';
  document.getElementById('aiModelGroup').style.display = mode === 'ai' ? 'inline-flex' : 'none';
  document.getElementById('sideToggleBtn').style.display = mode === 'ai' ? 'flex' : 'none';
  document.getElementById('inPersonCompanionToggleBtn').style.display = mode === 'ai' ? 'inline-flex' : 'none';
  
  // Show / hide online lobby container & controls
  const onlineLobby = document.getElementById('onlineLobbyCard');
  if (onlineLobby) onlineLobby.classList.toggle('hidden', mode !== 'online');

  const onlineInGame = document.getElementById('onlineInGameControls');
  if (onlineInGame) onlineInGame.classList.toggle('hidden', mode !== 'online' || !onlineState.opponentConnected);

  const regularActionControls = document.getElementById('regularActionControls');
  if (regularActionControls) regularActionControls.classList.toggle('hidden', mode === 'online');

  const inPersonCard = document.getElementById('inPersonCompanionCard');
  if (inPersonCard) inPersonCard.classList.toggle('hidden', mode === 'online');

  if (mode === 'online') {
    renderOnlineLobby();
  } else {
    // If leaving online mode, disconnect session
    if (onlineState.adapter.connected || onlineState.adapter.peer) {
      onlineState.adapter.disconnect();
      onlineState.opponentConnected = false;
      onlineState.roomId = null;
    }
    resetGame();
  }
}

// -------------------------------------------------------------------------
// ONLINE LOBBY MANAGEMENT (HOST & JOIN)
// -------------------------------------------------------------------------
function renderOnlineLobby() {
  const container = document.getElementById('onlineLobbyCard');
  if (!container) return;

  if (onlineState.opponentConnected) {
    container.classList.add('hidden');
    return;
  }
  container.classList.remove('hidden');

  const hasRoom = Boolean(onlineState.roomId);
  const isHost = onlineState.role === 'host';

  if (!hasRoom) {
    container.innerHTML = `
      <div class="p-4 sm:p-5 bg-neutral-900 border border-neutral-700 rounded-2xl shadow-xl">
        <div class="flex items-center gap-2 mb-3">
          <span class="text-lg">🌐</span>
          <h2 class="text-sm sm:text-base font-bold text-white tracking-wide">Play Online with a Friend</h2>
        </div>
        <p class="text-xs text-neutral-400 mb-5">
          Real-time peer-to-peer chess. Play across phones, tablets, or laptops anywhere with zero lag.
        </p>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <!-- Create Game Card -->
          <div class="bg-neutral-950 border border-neutral-800 rounded-xl p-4 flex flex-col justify-between">
            <div>
              <h3 class="text-xs font-semibold uppercase tracking-wider text-neutral-300 mb-2">Create New Game</h3>
              <div class="space-y-3 mb-4">
                <div>
                  <label class="block text-[10px] text-neutral-400 uppercase tracking-wider mb-1">Your Color</label>
                  <div class="flex rounded-lg p-1 bg-neutral-900 border border-neutral-800 text-xs">
                    <button type="button" onclick="setHostColorPref('random')" class="flex-1 py-1 rounded text-center transition ${onlineState.hostPreferredColor === 'random' ? 'bg-white text-black font-semibold' : 'text-neutral-300'}">Random</button>
                    <button type="button" onclick="setHostColorPref('w')" class="flex-1 py-1 rounded text-center transition ${onlineState.hostPreferredColor === 'w' ? 'bg-white text-black font-semibold' : 'text-neutral-300'}">White ♔</button>
                    <button type="button" onclick="setHostColorPref('b')" class="flex-1 py-1 rounded text-center transition ${onlineState.hostPreferredColor === 'b' ? 'bg-white text-black font-semibold' : 'text-neutral-300'}">Black ♚</button>
                  </div>
                </div>
                <div>
                  <label class="block text-[10px] text-neutral-400 uppercase tracking-wider mb-1">Clock (Minutes + Increment)</label>
                  <div class="grid grid-cols-4 gap-1 text-xs">
                    <button type="button" onclick="setOnlineClockPref(0, 0)" class="py-1 rounded bg-neutral-900 border ${onlineState.timeControlMinutes === 0 ? 'border-white text-white font-bold' : 'border-neutral-800 text-neutral-400'}">None</button>
                    <button type="button" onclick="setOnlineClockPref(3, 0)" class="py-1 rounded bg-neutral-900 border ${onlineState.timeControlMinutes === 3 ? 'border-white text-white font-bold' : 'border-neutral-800 text-neutral-400'}">3+0</button>
                    <button type="button" onclick="setOnlineClockPref(5, 0)" class="py-1 rounded bg-neutral-900 border ${onlineState.timeControlMinutes === 5 ? 'border-white text-white font-bold' : 'border-neutral-800 text-neutral-400'}">5+0</button>
                    <button type="button" onclick="setOnlineClockPref(10, 0)" class="py-1 rounded bg-neutral-900 border ${onlineState.timeControlMinutes === 10 && onlineState.incrementSeconds === 0 ? 'border-white text-white font-bold' : 'border-neutral-800 text-neutral-400'}">10+0</button>
                  </div>
                </div>
              </div>
            </div>
            <button onclick="startHostGame()" class="w-full py-2.5 rounded-lg text-xs font-semibold bg-white text-black hover:bg-neutral-200 transition shadow flex items-center justify-center gap-1.5">
              <span>Create Game Room</span>
              <span>→</span>
            </button>
          </div>

          <!-- Join Game Card -->
          <div class="bg-neutral-950 border border-neutral-800 rounded-xl p-4 flex flex-col justify-between">
            <div>
              <h3 class="text-xs font-semibold uppercase tracking-wider text-neutral-300 mb-2">Join with Code</h3>
              <p class="text-xs text-neutral-400 mb-3">Enter the 6-character room code shared by your friend.</p>
              <input id="joinRoomCodeInput" type="text" maxlength="6" placeholder="e.g. ABC123" class="w-full text-center text-lg uppercase tracking-widest font-mono py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-white placeholder-neutral-600 focus:outline-none focus:border-white mb-2" />
              <div id="joinErrorMessage" class="text-xs text-rose-400 min-h-[18px]"></div>
            </div>
            <button onclick="joinGameWithCode()" class="w-full py-2.5 rounded-lg text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 border border-neutral-600 text-white transition flex items-center justify-center gap-1.5">
              <span>Join Game</span>
              <span>⚡</span>
            </button>
          </div>
        </div>
      </div>
    `;
  } else {
    // Waiting for opponent screen
    const origin = (typeof window !== 'undefined' && window.location) ? window.location.origin : 'http://localhost:8080';
    const pathname = (typeof window !== 'undefined' && window.location) ? window.location.pathname : '/index.html';
    const inviteUrl = `${origin}${pathname}?room=${onlineState.roomId}`;
    container.innerHTML = `
      <div class="p-5 bg-neutral-900 border border-neutral-700 rounded-2xl shadow-xl max-w-lg mx-auto text-center">
        <div class="inline-flex p-3 rounded-2xl bg-neutral-950 border border-neutral-800 text-2xl mb-3">
          <span class="animate-pulse">⏳</span>
        </div>
        <h3 class="text-base font-bold text-white mb-1">Waiting for Opponent</h3>
        <p class="text-xs text-neutral-400 mb-4">Share this room code or direct invite link with your friend.</p>

        <div class="flex items-center justify-center gap-3 mb-4">
          <span class="text-xs uppercase text-neutral-500">Room Code:</span>
          <span class="mono-font text-2xl font-bold tracking-widest text-white px-4 py-1.5 rounded-lg bg-neutral-950 border border-neutral-700 select-all">${onlineState.roomId}</span>
          <button onclick="copyRoomCode('${onlineState.roomId}')" class="btn-mono px-3 py-2 rounded-lg text-xs font-medium" title="Copy Room Code">Copy</button>
        </div>

        <div class="bg-neutral-950 border border-neutral-800 rounded-xl p-3 flex items-center justify-between gap-2 text-left mb-4">
          <div class="truncate text-xs text-neutral-300 mono-font">${inviteUrl}</div>
          <button onclick="copyInviteLink('${inviteUrl}')" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-black hover:bg-neutral-200 transition shrink-0">
            Copy Link
          </button>
        </div>

        <div class="flex items-center justify-center gap-3">
          <button onclick="cancelOnlineRoom()" class="btn-mono px-4 py-2 rounded-lg text-xs font-medium text-neutral-400 hover:text-white">
            Cancel & Return
          </button>
        </div>
      </div>
    `;
  }
}

function setHostColorPref(color) {
  onlineState.hostPreferredColor = color;
  renderOnlineLobby();
}

function setOnlineClockPref(mins, inc) {
  onlineState.timeControlMinutes = mins;
  onlineState.incrementSeconds = inc;
  renderOnlineLobby();
}

function copyRoomCode(code) {
  navigator.clipboard.writeText(code).then(() => {
    alert(`Room code ${code} copied to clipboard!`);
  }).catch(() => {
    prompt('Copy room code:', code);
  });
}

function copyInviteLink(url) {
  navigator.clipboard.writeText(url).then(() => {
    alert('Direct invite link copied to clipboard!');
  }).catch(() => {
    prompt('Copy invite link:', url);
  });
}

// -------------------------------------------------------------------------
// HOST: START & ADVERTISE ROOM
// -------------------------------------------------------------------------
function startHostGame() {
  const roomCode = generateRoomCode();
  onlineState.roomId = roomCode;
  onlineState.role = 'host';

  // Determine host colour
  let hostColor = onlineState.hostPreferredColor;
  if (hostColor === 'random') {
    hostColor = Math.random() < 0.5 ? 'w' : 'b';
  }
  onlineState.myColor = hostColor;

  renderOnlineLobby();

  // Initialize network adapter
  const peerId = `mono_chess_${roomCode}`;
  onlineState.adapter.init(peerId, (openedId) => {
    console.log('Host initialized on peer ID:', openedId);
  }, (err) => {
    alert('Signaling error: ' + (err.message || 'Could not bind room code. Please try again.'));
    cancelOnlineRoom();
  });

  onlineState.adapter.onConnectCallback = () => {
    console.log('Opponent connected to host!');
    onlineState.opponentConnected = true;
    
    // Host sends authoritative initial game configuration
    onlineState.adapter.send('INIT_GAME', {
      hostColor: onlineState.myColor,
      clientColor: onlineState.myColor === 'w' ? 'b' : 'w',
      timeControlMinutes: onlineState.timeControlMinutes,
      incrementSeconds: onlineState.incrementSeconds,
      hostName: profileState.name || 'Host'
    });

    onOnlineGameStart();
  };

  onlineState.adapter.onDataCallback = handleNetworkMessage;
  onlineState.adapter.onDisconnectCallback = handleOpponentDisconnect;
}

// -------------------------------------------------------------------------
// CLIENT: JOIN ROOM
// -------------------------------------------------------------------------
function joinGameWithCode() {
  const input = document.getElementById('joinRoomCodeInput');
  const errEl = document.getElementById('joinErrorMessage');
  if (!input) return;

  const code = input.value.trim().toUpperCase();
  if (code.length < 6) {
    if (errEl) errEl.textContent = 'Please enter a valid 6-character room code.';
    return;
  }
  if (errEl) errEl.textContent = '';

  joinGameRoom(code);
}

function joinGameRoom(roomCode) {
  onlineState.roomId = roomCode;
  onlineState.role = 'client';

  // Temporary clientId
  const clientPeerId = `mono_client_${Math.random().toString(36).slice(2, 8)}`;
  
  const container = document.getElementById('onlineLobbyCard');
  if (container) {
    container.innerHTML = `
      <div class="p-6 bg-neutral-900 border border-neutral-700 rounded-2xl shadow-xl text-center max-w-sm mx-auto">
        <div class="inline-block p-3 rounded-2xl bg-neutral-950 border border-neutral-800 text-2xl mb-3 animate-spin">
          ⚙
        </div>
        <h3 class="text-base font-bold text-white mb-1">Connecting to Room ${roomCode}...</h3>
        <p class="text-xs text-neutral-400 mb-4">Connecting peer-to-peer with host.</p>
        <button onclick="cancelOnlineRoom()" class="btn-mono px-4 py-2 rounded-lg text-xs font-medium">Cancel</button>
      </div>
    `;
  }

  onlineState.adapter.init(clientPeerId, () => {
    const hostPeerId = `mono_chess_${roomCode}`;
    onlineState.adapter.connectTo(hostPeerId, () => {
      console.log('Client connected to host successfully!');
      onlineState.opponentConnected = true;
      // Send client greeting
      onlineState.adapter.send('CLIENT_READY', {
        clientName: profileState.name || 'Opponent'
      });
    }, (err) => {
      alert('Could not connect to room. Host may be offline or code expired.');
      cancelOnlineRoom();
    });
  }, (err) => {
    alert('Connection failure: ' + (err.message || 'Peer initialization error'));
    cancelOnlineRoom();
  });

  onlineState.adapter.onDataCallback = handleNetworkMessage;
  onlineState.adapter.onDisconnectCallback = handleOpponentDisconnect;
}

function cancelOnlineRoom() {
  onlineState.adapter.disconnect();
  onlineState.roomId = null;
  onlineState.role = null;
  onlineState.opponentConnected = false;
  renderOnlineLobby();
  resetGame();
}

// -------------------------------------------------------------------------
// GAME START & SYNCHRONIZATION
// -------------------------------------------------------------------------
function onOnlineGameStart() {
  renderOnlineLobby();
  
  // Orient board so each player sees their own pieces at the bottom
  uiState.playerSide = onlineState.myColor;
  uiState.flipped = (onlineState.myColor === 'b');
  uiState.timeControlMinutes = onlineState.timeControlMinutes;

  resetGame();

  // Clocks
  const initialMs = onlineState.timeControlMinutes * 60 * 1000;
  gameState.clocks = { w: initialMs, b: initialMs };
  gameState.timeControlMinutes = onlineState.timeControlMinutes;

  updateOnlineConnectionBadge(true);
  updateOnlineInGameUI();
  renderAll();
  startGameTimer();
}

// -------------------------------------------------------------------------
// AUTHORITATIVE MOVE & EVENT HANDLING
// -------------------------------------------------------------------------
function handleNetworkMessage(msg) {
  if (!msg || !msg.type) return;

  switch (msg.type) {
    case 'INIT_GAME': {
      // Received by client from host
      onlineState.myColor = msg.clientColor;
      onlineState.opponentName = msg.hostName || 'Host';
      onlineState.timeControlMinutes = msg.timeControlMinutes || 10;
      onlineState.incrementSeconds = msg.incrementSeconds || 0;
      onOnlineGameStart();
      break;
    }

    case 'CLIENT_READY': {
      // Received by host from client
      onlineState.opponentName = msg.clientName || 'Challenger';
      updatePlayerHeaders();
      break;
    }

    case 'MOVE': {
      // Move received from opponent
      handleOpponentMoveReceived(msg);
      break;
    }

    case 'CLOCK_SYNC': {
      // Host authoritative clock sync to keep times identical
      if (onlineState.role === 'client' && msg.clocks) {
        gameState.clocks = { ...msg.clocks };
        renderClocks();
      }
      break;
    }

    case 'OFFER_DRAW': {
      handleDrawOfferedByOpponent();
      break;
    }

    case 'DRAW_RESPONSE': {
      if (msg.accepted) {
        endGameAuthoritative(null, 'Draw by Agreement', 'Both players agreed to a draw.');
      } else {
        alert('Opponent declined your draw offer.');
        onlineState.drawOfferedBy = null;
        updateOnlineInGameUI();
      }
      break;
    }

    case 'RESIGN': {
      const winner = msg.resignedColor === 'w' ? 'b' : 'w';
      const winnerName = winner === onlineState.myColor ? 'You' : onlineState.opponentName;
      endGameAuthoritative(winner, 'Resignation', `${winnerName} won by resignation.`);
      break;
    }

    case 'OFFER_REMATCH': {
      handleRematchOfferedByOpponent();
      break;
    }

    case 'REMATCH_ACCEPTED': {
      // Swap colors for rematch
      onlineState.myColor = onlineState.myColor === 'w' ? 'b' : 'w';
      onOnlineGameStart();
      break;
    }

    case 'CHAT': {
      if (msg.text) {
        addChatMessage(onlineState.opponentName, msg.text);
      }
      break;
    }

    case 'CLAIM_WIN_TIMEOUT': {
      const winner = msg.winnerColor;
      endGameAuthoritative(winner, 'Disconnection Claim', `${winner === onlineState.myColor ? 'You' : 'Opponent'} claimed win on disconnection.`);
      break;
    }
  }
}

// When user makes a move in online mode
function handleOnlineMoveAttempt(move) {
  // Disallow moving out of turn or if game over
  if (gameState.gameOver) return false;
  if (gameState.turn !== onlineState.myColor) return false;

  // Local validation against chess rules
  const legals = generateLegalMoves(gameState, gameState.turn);
  const isValid = legals.some(m =>
    m.from.r === move.from.r && m.from.c === move.from.c &&
    m.to.r === move.to.r && m.to.c === move.to.c &&
    (!move.promotion || m.promotion === move.promotion)
  );

  if (!isValid) return false;

  // Execute locally
  executeMove(move);

  // Send move across network
  onlineState.adapter.send('MOVE', {
    move: {
      from: { r: move.from.r, c: move.from.c },
      to: { r: move.to.r, c: move.to.c },
      promotion: move.promotion || null
    },
    clocks: gameState.clocks
  });

  return true;
}

// When opponent sends a move
function handleOpponentMoveReceived(msg) {
  const move = msg.move;
  if (!move || !move.from || !move.to) return;

  // Verify it is opponent's turn
  const opponentColor = onlineState.myColor === 'w' ? 'b' : 'w';
  if (gameState.turn !== opponentColor) {
    console.warn('Ignored out-of-turn move received from peer');
    return;
  }

  // Validate legality using local game engine
  const legals = generateLegalMoves(gameState, opponentColor);
  const legalMove = legals.find(m =>
    m.from.r === move.from.r && m.from.c === move.from.c &&
    m.to.r === move.to.r && m.to.c === move.to.c &&
    (!move.promotion || m.promotion === move.promotion)
  );

  if (!legalMove) {
    console.error('Opponent submitted illegal move. Ignoring.');
    return;
  }

  // Synchronize clocks if provided
  if (msg.clocks) {
    gameState.clocks = { ...msg.clocks };
  }

  // Execute opponent's move
  executeMove(legalMove);
}

// -------------------------------------------------------------------------
// DRAW, RESIGN, REMATCH & CHAT
// -------------------------------------------------------------------------
function offerOnlineDraw() {
  if (gameState.gameOver || !onlineState.opponentConnected) return;
  onlineState.drawOfferedBy = onlineState.myColor;
  onlineState.adapter.send('OFFER_DRAW');
  updateOnlineInGameUI();
}

function handleDrawOfferedByOpponent() {
  const accept = confirm(`${onlineState.opponentName} offered a draw. Accept?`);
  if (accept) {
    onlineState.adapter.send('DRAW_RESPONSE', { accepted: true });
    endGameAuthoritative(null, 'Draw by Agreement', 'Both players agreed to a draw.');
  } else {
    onlineState.adapter.send('DRAW_RESPONSE', { accepted: false });
  }
}

function resignOnlineGame() {
  if (gameState.gameOver || !onlineState.opponentConnected) return;
  if (!confirm('Are you sure you want to resign the online match?')) return;

  onlineState.adapter.send('RESIGN', { resignedColor: onlineState.myColor });
  const winner = onlineState.myColor === 'w' ? 'b' : 'w';
  endGameAuthoritative(winner, 'Resignation', `${onlineState.opponentName} won by resignation.`);
}

function offerOnlineRematch() {
  if (!onlineState.opponentConnected) return;
  onlineState.rematchOfferedBy = onlineState.myColor;
  onlineState.adapter.send('OFFER_REMATCH');
  alert('Rematch offer sent to opponent.');
}

function handleRematchOfferedByOpponent() {
  const accept = confirm(`${onlineState.opponentName} offered a rematch (with colors reversed). Accept?`);
  if (accept) {
    onlineState.adapter.send('REMATCH_ACCEPTED');
    onlineState.myColor = onlineState.myColor === 'w' ? 'b' : 'w';
    onOnlineGameStart();
  }
}

function sendQuickReaction(text) {
  if (!onlineState.opponentConnected) return;
  addChatMessage('You', text);
  onlineState.adapter.send('CHAT', { text });
}

function addChatMessage(sender, text) {
  // Sanitize
  const cleanSender = escapeHtml(sender);
  const cleanText = escapeHtml(text);
  onlineState.chatMessages.push({ sender: cleanSender, text: cleanText, time: new Date() });
  if (onlineState.chatMessages.length > 20) onlineState.chatMessages.shift();
  renderChatBox();
}

function renderChatBox() {
  const container = document.getElementById('onlineChatLog');
  if (!container) return;
  container.innerHTML = onlineState.chatMessages.map(m => `
    <div class="text-[11px] py-0.5">
      <span class="font-semibold ${m.sender === 'You' ? 'text-white' : 'text-emerald-400'}">${m.sender}:</span>
      <span class="text-neutral-300 ml-1">${m.text}</span>
    </div>
  `).join('');
  container.scrollTop = container.scrollHeight;
}

// -------------------------------------------------------------------------
// DISCONNECTION & GRACE PERIOD
// -------------------------------------------------------------------------
function handleOpponentDisconnect() {
  onlineState.opponentConnected = false;
  updateOnlineConnectionBadge(false);

  if (gameState.gameOver) return;

  // Start 60-second grace timer
  onlineState.disconnectSecondsLeft = 60;
  clearInterval(onlineState.disconnectTimer);

  const banner = document.getElementById('opponentDisconnectBanner');
  if (banner) banner.classList.remove('hidden');

  onlineState.disconnectTimer = setInterval(() => {
    onlineState.disconnectSecondsLeft -= 1;
    const countEl = document.getElementById('disconnectCountdown');
    if (countEl) countEl.textContent = `${onlineState.disconnectSecondsLeft}s`;

    if (onlineState.disconnectSecondsLeft <= 0) {
      clearInterval(onlineState.disconnectTimer);
      // Offer claim win
      const claimBtn = document.getElementById('claimWinBtn');
      if (claimBtn) claimBtn.classList.remove('hidden');
    }
  }, 1000);
}

function claimWinAfterTimeout() {
  clearInterval(onlineState.disconnectTimer);
  onlineState.adapter.send('CLAIM_WIN_TIMEOUT', { winnerColor: onlineState.myColor });
  endGameAuthoritative(onlineState.myColor, 'Opponent Abandoned', 'Won by opponent timeout / disconnection.');
}

function endGameAuthoritative(winnerColor, reason, resultText) {
  gameState.gameOver = true;
  gameState.resultText = resultText;
  stopGameTimer();

  // Record completed match to Database / Profile history
  recordCompletedMatch(winnerColor, reason);

  // Show Game Over Modal
  const isDraw = !winnerColor;
  const isWin = winnerColor === onlineState.myColor;
  const icon = isDraw ? '½' : (isWin ? '🏆' : '♟');
  const title = isDraw ? 'Draw' : (isWin ? 'Victory!' : 'Defeat');
  showGameOverModal(icon, title, resultText);

  renderAll();
  updateOnlineInGameUI();
}

function updateOnlineConnectionBadge(connected) {
  const badge = document.getElementById('onlineConnectionBadge');
  if (!badge) return;
  badge.className = connected
    ? 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/80 border border-emerald-600 text-[11px] font-semibold text-emerald-200'
    : 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-950/80 border border-rose-700 text-[11px] font-semibold text-rose-200 animate-pulse';
  badge.innerHTML = connected
    ? '<span class="w-2 h-2 rounded-full bg-emerald-400"></span> Online: Connected'
    : '<span class="w-2 h-2 rounded-full bg-rose-500"></span> Opponent Disconnected';
}

function updateOnlineInGameUI() {
  const container = document.getElementById('onlineInGameControls');
  if (!container) return;
  const isOnline = uiState.mode === 'online';
  container.classList.toggle('hidden', !isOnline);
  if (!isOnline) return;

  const banner = document.getElementById('opponentDisconnectBanner');
  if (banner && onlineState.opponentConnected) {
    banner.classList.add('hidden');
  }
}

// Check for ?room= URL parameter on page load
function checkUrlRoomInvite() {
  try {
    const params = new URLSearchParams(window.location.search);
    const room = params.get('room');
    if (room && room.trim().length === 6) {
      setGameMode('online');
      setTimeout(() => {
        joinGameRoom(room.trim().toUpperCase());
      }, 500);
    }
  } catch (e) {
    console.warn('Failed to parse URL room query:', e);
  }
}

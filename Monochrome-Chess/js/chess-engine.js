// =========================================================================
// CHESS ENGINE, PIECE ASSETS, AI MODELS & SEARCH
// =========================================================================
const PIECE_SVGS = {
  wK: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#111111" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5" stroke-linejoin="miter"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#ffffff" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#ffffff"/><path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0"/></g></svg>`,
  wQ: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#ffffff" fill-rule="evenodd" stroke="#111111" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM24.5 7.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM41 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM16 8.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM33 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0z"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z" stroke-linecap="butt"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none"/></g></svg>`,
  wR: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#ffffff" fill-rule="evenodd" stroke="#111111" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" stroke-linecap="butt"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/><path d="M11 14h23" fill="none" stroke-linejoin="miter"/></g></svg>`,
  wB: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#111111" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><g fill="#ffffff" stroke-linecap="butt"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.46 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><path d="M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z"/></g><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke-linejoin="miter"/></g></svg>`,
  wN: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#111111" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" fill="#ffffff"/><path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" fill="#ffffff"/><path d="M 9.5 25.5 A 0.5 0.5 0 1 1 8.5,25.5 A 0.5 0.5 0 1 1 9.5 25.5 z" fill="#111111"/><path d="M 15 15.5 A 0.5 1.5 0 1 1 14,15.5 A 0.5 1.5 0 1 1 15 15.5 z" transform="matrix(0.866,0.5,-0.5,0.866,9.693,-5.173)" fill="#111111"/></g></svg>`,
  wP: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#ffffff" stroke="#111111" stroke-width="1.6" stroke-linecap="round"/></svg>`,

  bK: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6" stroke="#111111" stroke-width="1.8"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#111111" stroke="#ffffff" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#111111" stroke="#ffffff"/><path d="M20 8h5" stroke="#111111" stroke-width="1.8" stroke-linejoin="miter"/><path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" stroke="#ffffff"/></g></svg>`,
  bQ: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#111111" fill-rule="evenodd" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g stroke="none"><circle cx="6" cy="12" r="2.75" fill="#111111"/><circle cx="14" cy="9" r="2.75" fill="#111111"/><circle cx="22.5" cy="8" r="2.75" fill="#111111"/><circle cx="31" cy="9" r="2.75" fill="#111111"/><circle cx="39" cy="12" r="2.75" fill="#111111"/></g><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" stroke-linecap="butt"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/><path d="M11 38.5a35 35 1 0 0 23 0" fill="none" stroke-linecap="butt"/><path d="M11 29a35 35 1 0 1 23 0M12.5 31.5h20M11.5 34.5a35 35 1 0 0 22 0" fill="none"/></g></svg>`,
  bR: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#111111" fill-rule="evenodd" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12.5 32l1.5-2.5h17l1.5 2.5h-20zM12 36v-4h21v4H12z" stroke-linecap="butt"/><path d="M14 29.5v-13h17v13H14z" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M14 16.5L11 14h23l-3 2.5H14zM11 14V9h4v2h5V9h5v2h5V9h4v5H11z" stroke-linecap="butt"/><path d="M12 35.5h21M13 31.5h19M14 29.5h17M14 16.5h17M11 14h23" fill="none" stroke-width="1" stroke-linejoin="miter"/></g></svg>`,
  bB: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g fill="#111111" stroke-linecap="butt"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.46 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><path d="M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z"/></g><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke="#ffffff" stroke-linejoin="miter"/></g></svg>`,
  bN: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" fill="#111111"/><path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" fill="#111111"/><path d="M 9.5 25.5 A 0.5 0.5 0 1 1 8.5,25.5 A 0.5 0.5 0 1 1 9.5 25.5 z" fill="#ffffff"/><path d="M 15 15.5 A 0.5 1.5 0 1 1 14,15.5 A 0.5 1.5 0 1 1 15 15.5 z" transform="matrix(0.866,0.5,-0.5,0.866,9.693,-5.173)" fill="#ffffff"/></g></svg>`,
  bP: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#111111" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/></svg>`
};

const PIECE_VALUES = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };

// Piece-Square Tables (from White's perspective, row 0 = rank 8, row 7 = rank 1)
const PST = {
  P: [
    [ 0,  0,  0,  0,  0,  0,  0,  0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [ 5,  5, 10, 25, 25, 10,  5,  5],
    [ 0,  0,  0, 20, 20,  0,  0,  0],
    [ 5, -5,-10,  0,  0,-10, -5,  5],
    [ 5, 10, 10,-20,-20, 10, 10,  5],
    [ 0,  0,  0,  0,  0,  0,  0,  0]
  ],
  N: [
    [-50,-40,-30,-30,-30,-30,-40,-50],
    [-40,-20,  0,  0,  0,  0,-20,-40],
    [-30,  0, 10, 15, 15, 10,  0,-30],
    [-30,  5, 15, 20, 20, 15,  5,-30],
    [-30,  0, 15, 20, 20, 15,  0,-30],
    [-30,  5, 10, 15, 15, 10,  5,-30],
    [-40,-20,  0,  5,  5,  0,-20,-40],
    [-50,-40,-30,-30,-30,-30,-40,-50]
  ],
  B: [
    [-20,-10,-10,-10,-10,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5, 10, 10,  5,  0,-10],
    [-10,  5,  5, 10, 10,  5,  5,-10],
    [-10,  0, 10, 10, 10, 10,  0,-10],
    [-10, 10, 10, 10, 10, 10, 10,-10],
    [-10,  5,  0,  0,  0,  0,  5,-10],
    [-20,-10,-10,-10,-10,-10,-10,-20]
  ],
  R: [
    [ 0,  0,  0,  0,  0,  0,  0,  0],
    [ 5, 10, 10, 10, 10, 10, 10,  5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [ 0,  0,  0,  5,  5,  0,  0,  0]
  ],
  Q: [
    [-20,-10,-10, -5, -5,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5,  5,  5,  5,  0,-10],
    [ -5,  0,  5,  5,  5,  5,  0, -5],
    [  0,  0,  5,  5,  5,  5,  0, -5],
    [-10,  5,  5,  5,  5,  5,  0,-10],
    [-10,  0,  5,  0,  0,  0,  0,-10],
    [-20,-10,-10, -5, -5,-10,-10,-20]
  ],
  K: [
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-20,-30,-30,-40,-40,-30,-30,-20],
    [-10,-20,-20,-20,-20,-20,-20,-10],
    [ 20, 20,  0,  0,  0,  0, 20, 20],
    [ 20, 30, 10,  0,  0, 10, 30, 20]
  ]
};


const AI_MODELS = {
  deepmono: {
    id: 'deepmono',
    name: 'DeepMono v4',
    icon: '⚡',
    style: 'Balanced / Deep Search',
    badge: 'Classic Engine',
    desc: 'Balanced positional play with deep tactical calculations and solid openings.',
    voicePitch: 1.0,
    voiceRate: 1.05,
    personality: 'analytical',
    evalWeights: { material: 1.0, positional: 1.0, aggression: 0.0, tactical: 1.0 }
  },
  tal_tactics: {
    id: 'tal_tactics',
    name: 'Tal-Bot (Attacker)',
    icon: '🔥',
    style: 'Aggressive / Gambits',
    badge: 'Sacrificial',
    desc: 'Hunts the opponent king recklessly, favors sharp sacrifices and open files.',
    voicePitch: 1.25,
    voiceRate: 1.15,
    personality: 'fiery',
    evalWeights: { material: 0.75, positional: 1.4, aggression: 2.2, tactical: 1.8 }
  },
  capablanca: {
    id: 'capablanca',
    name: 'CapaMono (Positional)',
    icon: '🛡️',
    style: 'Solid / Master Endgame',
    badge: 'Endgame Wizard',
    desc: 'Uncompromising harmony, pawn structure preservation, and endgame grinding.',
    voicePitch: 0.9,
    voiceRate: 0.95,
    personality: 'calm',
    evalWeights: { material: 1.25, positional: 1.6, aggression: -0.5, tactical: 0.9 }
  },
  magnus_bot: {
    id: 'magnus_bot',
    name: 'Magnus-AI',
    icon: '👑',
    style: 'Relentless Pressure',
    badge: 'Grandmaster Level',
    desc: 'Squeezes tiny advantages from harmless positions with deep positional precision.',
    voicePitch: 1.0,
    voiceRate: 1.1,
    personality: 'confident',
    evalWeights: { material: 1.1, positional: 1.8, aggression: 0.6, tactical: 1.4 }
  },
  gemini_realtime: {
    id: 'gemini_realtime',
    name: 'Gemini In-Person Pro',
    icon: '✨',
    style: 'Adaptive Live Companion',
    badge: 'Real-Time Conversational',
    desc: 'Converses live with you like a grandmaster seated right opposite across the table.',
    voicePitch: 1.05,
    voiceRate: 1.0,
    personality: 'friendly',
    evalWeights: { material: 1.0, positional: 1.3, aggression: 0.8, tactical: 1.2 }
  }
};


function createInitialBoard() {
  return [
    ['bR','bN','bB','bQ','bK','bB','bN','bR'],
    ['bP','bP','bP','bP','bP','bP','bP','bP'],
    [null,null,null,null,null,null,null,null],
    [null,null,null,null,null,null,null,null],
    [null,null,null,null,null,null,null,null],
    [null,null,null,null,null,null,null,null],
    ['wP','wP','wP','wP','wP','wP','wP','wP'],
    ['wR','wN','wB','wQ','wK','wB','wN','wR']
  ];
}

function cloneState(state) {
  return {
    board: state.board.map(row => [...row]),
    turn: state.turn,
    castling: { ...state.castling },
    enPassant: state.enPassant ? { ...state.enPassant } : null,
    halfMoveClock: state.halfMoveClock,
    fullMoveNumber: state.fullMoveNumber
  };
}

function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function getPieceColor(piece) {
  return piece ? piece[0] : null;
}

function getPieceType(piece) {
  return piece ? piece[1] : null;
}

// =========================================================================
// 4. CHESS RULES & LEGAL MOVE GENERATION
// =========================================================================
function findKing(board, color) {
  const target = color + 'K';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === target) return { r, c };
    }
  }
  return null;
}

function isSquareAttacked(board, r, c, byColor) {
  // Pawn attacks
  const pawnDir = byColor === 'w' ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = r + pawnDir;
    const pc = c + dc;
    if (inBounds(pr, pc) && board[pr][pc] === byColor + 'P') return true;
  }

  // Knight attacks
  const knightOffsets = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
  for (const [dr, dc] of knightOffsets) {
    const nr = r + dr, nc = c + dc;
    if (inBounds(nr, nc) && board[nr][nc] === byColor + 'N') return true;
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = r + dr, kc = c + dc;
      if (inBounds(kr, kc) && board[kr][kc] === byColor + 'K') return true;
    }
  }

  // Rook / Queen orthogonal rays
  const orthoDirs = [[-1,0],[1,0],[0,-1],[0,1]];
  for (const [dr, dc] of orthoDirs) {
    let nr = r + dr, nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p === byColor + 'R' || p === byColor + 'Q') return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  // Bishop / Queen diagonal rays
  const diagDirs = [[-1,-1],[-1,1],[1,-1],[1,1]];
  for (const [dr, dc] of diagDirs) {
    let nr = r + dr, nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p === byColor + 'B' || p === byColor + 'Q') return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return false;
}

function isInCheck(board, color) {
  const kingPos = findKing(board, color);
  if (!kingPos) return false;
  const opponent = color === 'w' ? 'b' : 'w';
  return isSquareAttacked(board, kingPos.r, kingPos.c, opponent);
}

function generatePseudoMoves(state, color) {
  const moves = [];
  const board = state.board;
  const opponent = color === 'w' ? 'b' : 'w';

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || piece[0] !== color) continue;
      const type = piece[1];

      if (type === 'P') {
        const dir = color === 'w' ? -1 : 1;
        const startRow = color === 'w' ? 6 : 1;
        const promoRow = color === 'w' ? 0 : 7;

        // Single forward
        const r1 = r + dir;
        if (inBounds(r1, c) && !board[r1][c]) {
          if (r1 === promoRow) {
            for (const promo of ['Q','R','B','N']) {
              moves.push({ from: {r,c}, to: {r:r1,c}, piece, promotion: promo });
            }
          } else {
            moves.push({ from: {r,c}, to: {r:r1,c}, piece });
            // Double forward
            const r2 = r + dir * 2;
            if (r === startRow && !board[r2][c]) {
              moves.push({ from: {r,c}, to: {r:r2,c}, piece, doubleStep: true });
            }
          }
        }

        // Captures & En Passant
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (!inBounds(r1, nc)) continue;
          const target = board[r1][nc];
          if (target && target[0] === opponent) {
            if (r1 === promoRow) {
              for (const promo of ['Q','R','B','N']) {
                moves.push({ from: {r,c}, to: {r:r1,c:nc}, piece, captured: target, promotion: promo });
              }
            } else {
              moves.push({ from: {r,c}, to: {r:r1,c:nc}, piece, captured: target });
            }
          } else if (state.enPassant && state.enPassant.r === r1 && state.enPassant.c === nc) {
            moves.push({
              from: {r,c},
              to: {r:r1,c:nc},
              piece,
              captured: opponent + 'P',
              enPassant: true
            });
          }
        }
      } else if (type === 'N') {
        const offsets = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
        for (const [dr, dc] of offsets) {
          const nr = r + dr, nc = c + dc;
          if (!inBounds(nr, nc)) continue;
          const target = board[nr][nc];
          if (!target || target[0] === opponent) {
            moves.push({ from: {r,c}, to: {r:nr,c:nc}, piece, captured: target || null });
          }
        }
      } else if (type === 'B' || type === 'R' || type === 'Q') {
        const dirs = [];
        if (type === 'B' || type === 'Q') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
        if (type === 'R' || type === 'Q') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
        for (const [dr, dc] of dirs) {
          let nr = r + dr, nc = c + dc;
          while (inBounds(nr, nc)) {
            const target = board[nr][nc];
            if (!target) {
              moves.push({ from: {r,c}, to: {r:nr,c:nc}, piece });
            } else {
              if (target[0] === opponent) {
                moves.push({ from: {r,c}, to: {r:nr,c:nc}, piece, captured: target });
              }
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
      } else if (type === 'K') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr, nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            const target = board[nr][nc];
            if (!target || target[0] === opponent) {
              moves.push({ from: {r,c}, to: {r:nr,c:nc}, piece, captured: target || null });
            }
          }
        }

        // Castling
        const homeRow = color === 'w' ? 7 : 0;
        if (r === homeRow && c === 4 && !isInCheck(board, color)) {
          // Kingside
          if (state.castling[color + 'K'] &&
              !board[homeRow][5] && !board[homeRow][6] &&
              board[homeRow][7] === color + 'R' &&
              !isSquareAttacked(board, homeRow, 5, opponent) &&
              !isSquareAttacked(board, homeRow, 6, opponent)) {
            moves.push({ from: {r,c}, to: {r:homeRow,c:6}, piece, castling: 'K' });
          }
          // Queenside
          if (state.castling[color + 'Q'] &&
              !board[homeRow][3] && !board[homeRow][2] && !board[homeRow][1] &&
              board[homeRow][0] === color + 'R' &&
              !isSquareAttacked(board, homeRow, 3, opponent) &&
              !isSquareAttacked(board, homeRow, 2, opponent)) {
            moves.push({ from: {r,c}, to: {r:homeRow,c:2}, piece, castling: 'Q' });
          }
        }
      }
    }
  }
  return moves;
}

function applyMoveToState(state, move) {
  const next = cloneState(state);
  const { from, to, piece } = move;
  const color = piece[0];
  const type = piece[1];

  // Move piece
  next.board[from.r][from.c] = null;
  next.board[to.r][to.c] = move.promotion ? (color + move.promotion) : piece;

  // En passant capture removal
  if (move.enPassant) {
    next.board[from.r][to.c] = null;
  }

  // Castling rook shift
  if (move.castling === 'K') {
    next.board[from.r][5] = color + 'R';
    next.board[from.r][7] = null;
  } else if (move.castling === 'Q') {
    next.board[from.r][3] = color + 'R';
    next.board[from.r][0] = null;
  }

  // Update castling rights
  if (type === 'K') {
    next.castling[color + 'K'] = false;
    next.castling[color + 'Q'] = false;
  }
  if (from.r === 7 && from.c === 0 || to.r === 7 && to.c === 0) next.castling.wQ = false;
  if (from.r === 7 && from.c === 7 || to.r === 7 && to.c === 7) next.castling.wK = false;
  if (from.r === 0 && from.c === 0 || to.r === 0 && to.c === 0) next.castling.bQ = false;
  if (from.r === 0 && from.c === 7 || to.r === 0 && to.c === 7) next.castling.bK = false;

  // Update en passant square
  if (move.doubleStep) {
    next.enPassant = { r: (from.r + to.r) / 2, c: from.c };
  } else {
    next.enPassant = null;
  }

  // Clocks & Turn
  if (type === 'P' || move.captured) {
    next.halfMoveClock = 0;
  } else {
    next.halfMoveClock++;
  }

  if (color === 'b') {
    next.fullMoveNumber++;
  }

  next.turn = color === 'w' ? 'b' : 'w';
  return next;
}

function generateLegalMoves(state, color = state.turn) {
  const pseudo = generatePseudoMoves(state, color);
  return pseudo.filter(move => {
    const nextState = applyMoveToState(state, move);
    return !isInCheck(nextState.board, color);
  });
}

function formatAlgebraicNotation(state, move, allLegalMoves, nextState) {
  if (move.castling === 'K') return 'O-O';
  if (move.castling === 'Q') return 'O-O-O';

  const files = 'abcdefgh';
  const ranks = '87654321';
  const type = move.piece[1];
  let notation = '';

  if (type !== 'P') {
    notation += type;
    // Disambiguation
    const sameTypeMoves = allLegalMoves.filter(m =>
      m.piece === move.piece &&
      m.to.r === move.to.r &&
      m.to.c === move.to.c &&
      (m.from.r !== move.from.r || m.from.c !== move.from.c)
    );
    if (sameTypeMoves.length > 0) {
      const sameFile = sameTypeMoves.some(m => m.from.c === move.from.c);
      const sameRank = sameTypeMoves.some(m => m.from.r === move.from.r);
      if (!sameFile) {
        notation += files[move.from.c];
      } else if (!sameRank) {
        notation += ranks[move.from.r];
      } else {
        notation += files[move.from.c] + ranks[move.from.r];
      }
    }
  } else if (move.captured) {
    notation += files[move.from.c];
  }

  if (move.captured) {
    notation += 'x';
  }

  notation += files[move.to.c] + ranks[move.to.r];

  if (move.promotion) {
    notation += '=' + move.promotion;
  }

  const oppLegal = generateLegalMoves(nextState, nextState.turn);
  const inCheck = isInCheck(nextState.board, nextState.turn);
  if (inCheck && oppLegal.length === 0) {
    notation += '#';
  } else if (inCheck) {
    notation += '+';
  }

  return notation;
}

// =========================================================================
// 5. MINIMAX AI WITH ALPHA-BETA PRUNING
// =========================================================================
function evaluateBoard(state, modelConfig = null) {
  let score = 0;
  const board = state.board;
  const weights = modelConfig?.evalWeights || { material: 1.0, positional: 1.0, aggression: 0.0 };

  const oppKing = findKing(board, state.turn === 'w' ? 'b' : 'w');

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const color = p[0];
      const type = p[1];
      const baseVal = PIECE_VALUES[type] * (weights.material || 1.0);
      const pstRow = color === 'w' ? r : (7 - r);
      const posVal = PST[type][pstRow][c] * (weights.positional || 1.0);
      let total = baseVal + posVal;

      // Aggressive king proximity bias for attacking models like Tal-Bot
      if (weights.aggression && oppKing && type !== 'K' && type !== 'P') {
        const dist = Math.hypot(r - oppKing.r, c - oppKing.c);
        total += Math.max(0, 10 - dist) * 8 * weights.aggression;
      }

      score += color === 'w' ? total : -total;
    }
  }
  return score;
}

function orderMoves(moves) {
  return moves.sort((a, b) => {
    let scoreA = 0, scoreB = 0;
    if (a.captured) scoreA += 10 * PIECE_VALUES[a.captured[1]] - PIECE_VALUES[a.piece[1]];
    if (b.captured) scoreB += 10 * PIECE_VALUES[b.captured[1]] - PIECE_VALUES[b.piece[1]];
    if (a.promotion) scoreA += PIECE_VALUES[a.promotion];
    if (b.promotion) scoreB += PIECE_VALUES[b.promotion];
    return scoreB - scoreA;
  });
}

function minimax(state, depth, alpha, beta, maximizingPlayer, modelConfig = null) {
  const legalMoves = generateLegalMoves(state, state.turn);

  if (legalMoves.length === 0) {
    if (isInCheck(state.board, state.turn)) {
      return maximizingPlayer ? (-100000 - depth) : (100000 + depth);
    }
    return 0; // Stalemate
  }

  if (depth === 0) {
    return evaluateBoard(state, modelConfig);
  }

  const ordered = orderMoves(legalMoves);

  if (maximizingPlayer) {
    let maxEval = -Infinity;
    for (const move of ordered) {
      const next = applyMoveToState(state, move);
      const ev = minimax(next, depth - 1, alpha, beta, false, modelConfig);
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of ordered) {
      const next = applyMoveToState(state, move);
      const ev = minimax(next, depth - 1, alpha, beta, true, modelConfig);
      if (ev < minEval) minEval = ev;
      if (ev < beta) beta = ev;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

function chooseBestAiMove(state, difficulty, modelId = uiState.selectedAiModel) {
  const legalMoves = generateLegalMoves(state, state.turn);
  if (legalMoves.length === 0) return null;
  if (legalMoves.length === 1) return legalMoves[0];

  const model = AI_MODELS[modelId] || AI_MODELS.deepmono;
  // Depth tuning based on difficulty & model level
  let depth = difficulty === 1 ? 1 : (difficulty === 2 ? 2 : 3);
  if (model.id === 'magnus_bot' && difficulty >= 2) depth = Math.min(3, depth + 1);

  const isMaximizing = state.turn === 'w';
  const ordered = orderMoves(legalMoves);

  let bestMoves = [];
  let bestValue = isMaximizing ? -Infinity : Infinity;

  for (const move of ordered) {
    const next = applyMoveToState(state, move);
    let val = minimax(next, depth - 1, -Infinity, Infinity, !isMaximizing, model);

    // Add subtle style variations & approachability
    if (difficulty === 1) {
      val += (Math.random() - 0.5) * 90;
    } else if (model.id === 'tal_tactics' && move.captured) {
      val += (isMaximizing ? 45 : -45); // Tal loves sacrifices and captures
    }

    if (isMaximizing) {
      if (val > bestValue) {
        bestValue = val;
        bestMoves = [move];
      } else if (Math.abs(val - bestValue) < 1e-5) {
        bestMoves.push(move);
      }
    } else {
      if (val < bestValue) {
        bestValue = val;
        bestMoves = [move];
      } else if (Math.abs(val - bestValue) < 1e-5) {
        bestMoves.push(move);
      }
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}


// Review Search Helpers (Quiescence & Alpha-Beta)
function quiesceReview(state, alpha, beta, maximizingPlayer, qDepth) {
  const standPat = evaluateBoard(state);
  if (qDepth <= 0) return standPat;

  if (maximizingPlayer) {
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
    const captures = orderMoves(generateLegalMoves(state, state.turn).filter(m => m.captured || m.promotion));
    for (const move of captures) {
      const next = applyMoveToState(state, move);
      const score = quiesceReview(next, alpha, beta, false, qDepth - 1);
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  } else {
    if (standPat <= alpha) return alpha;
    if (standPat < beta) beta = standPat;
    const captures = orderMoves(generateLegalMoves(state, state.turn).filter(m => m.captured || m.promotion));
    for (const move of captures) {
      const next = applyMoveToState(state, move);
      const score = quiesceReview(next, alpha, beta, true, qDepth - 1);
      if (score <= alpha) return alpha;
      if (score < beta) beta = score;
    }
    return beta;
  }
}

function reviewMinimax(state, depth, alpha, beta, maximizingPlayer) {
  const legalMoves = generateLegalMoves(state, state.turn);
  if (legalMoves.length === 0) {
    if (isInCheck(state.board, state.turn)) {
      return maximizingPlayer ? (-100000 - depth) : (100000 + depth);
    }
    return 0;
  }
  if (depth <= 0) {
    return quiesceReview(state, alpha, beta, maximizingPlayer, 2);
  }

  const ordered = orderMoves(legalMoves);
  if (maximizingPlayer) {
    let maxEval = -Infinity;
    for (const move of ordered) {
      const next = applyMoveToState(state, move);
      const ev = reviewMinimax(next, depth - 1, alpha, beta, false);
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of ordered) {
      const next = applyMoveToState(state, move);
      const ev = reviewMinimax(next, depth - 1, alpha, beta, true);
      if (ev < minEval) minEval = ev;
      if (ev < beta) beta = ev;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}


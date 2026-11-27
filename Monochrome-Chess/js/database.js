// =========================================================================
// PROFILE & MATCH STORAGE (LOCAL DATABASE)
// =========================================================================
const PROFILE_STORAGE_KEY = 'monochrome_chess_profile_v1';
const AVATAR_OPTIONS = ['♔', '♕', '♖', '♗', '♘', '♙'];

function createDefaultProfile() {
  return {
    name: 'Player',
    avatar: '♔',
    createdAt: new Date().toISOString(),
    stats: {
      played: 0,
      won: 0,
      lost: 0,
      drawn: 0,
      asWhite: { played: 0, won: 0, lost: 0, drawn: 0 },
      asBlack: { played: 0, won: 0, lost: 0, drawn: 0 },
      byMode: {
        ai1: { played: 0, won: 0, lost: 0, drawn: 0 },
        ai2: { played: 0, won: 0, lost: 0, drawn: 0 },
        ai3: { played: 0, won: 0, lost: 0, drawn: 0 },
        pvp: { played: 0, won: 0, lost: 0, drawn: 0 }
      },
      checkmatesDelivered: 0,
      totalMovesPlayed: 0,
      accuracySum: 0,
      accuracyCount: 0,
      bestAccuracy: null
    },
    streak: {
      playStreak: 0,
      bestPlayStreak: 0,
      winStreak: 0,
      bestWinStreak: 0,
      dailyStreak: 0,
      bestDailyStreak: 0,
      lastPlayDate: null
    },
    recentMatches: []
  };
}

let profileState = createDefaultProfile();
let profileEditOpen = false;
let profileConfirmReset = false;

function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) {
      profileState = createDefaultProfile();
      return;
    }
    const parsed = JSON.parse(raw);
    const def = createDefaultProfile();
    profileState = {
      ...def,
      ...parsed,
      stats: {
        ...def.stats,
        ...(parsed.stats || {}),
        asWhite: { ...def.stats.asWhite, ...(parsed.stats?.asWhite || {}) },
        asBlack: { ...def.stats.asBlack, ...(parsed.stats?.asBlack || {}) },
        byMode: {
          ai1: { ...def.stats.byMode.ai1, ...(parsed.stats?.byMode?.ai1 || {}) },
          ai2: { ...def.stats.byMode.ai2, ...(parsed.stats?.byMode?.ai2 || {}) },
          ai3: { ...def.stats.byMode.ai3, ...(parsed.stats?.byMode?.ai3 || {}) },
          pvp: { ...def.stats.byMode.pvp, ...(parsed.stats?.byMode?.pvp || {}) }
        }
      },
      streak: { ...def.streak, ...(parsed.streak || {}) },
      recentMatches: Array.isArray(parsed.recentMatches) ? parsed.recentMatches : []
    };
  } catch (err) {
    console.warn('Failed to load profile, resetting defaults:', err);
    profileState = createDefaultProfile();
  }
}

function saveProfile() {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profileState));
  } catch (err) {
    console.warn('Failed to save profile:', err);
  }
}


function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPlayerRankTitle(stats) {
  if (stats.won >= 25) return 'Grandmaster';
  if (stats.won >= 12) return 'Master Tactician';
  if (stats.won >= 5) return 'Club Strategist';
  if (stats.played >= 1) return 'Contender';
  return 'Initiate';
}


function recordCompletedMatch(winnerColor, reason) {
  const isAi = uiState.mode === 'ai';
  const userColor = isAi ? uiState.playerSide : 'w';
  let outcome = 'drawn';
  if (winnerColor) {
    outcome = winnerColor === userColor ? 'won' : 'lost';
  }

  const st = profileState.stats;
  st.played += 1;
  st[outcome] += 1;

  const sideKey = userColor === 'w' ? 'asWhite' : 'asBlack';
  st[sideKey].played += 1;
  st[sideKey][outcome] += 1;

  const modeKey = isAi ? `ai${uiState.difficulty}` : 'pvp';
  st.byMode[modeKey].played += 1;
  st.byMode[modeKey][outcome] += 1;

  if (reason === 'Checkmate' && outcome === 'won') {
    st.checkmatesDelivered += 1;
  }
  const userMoves = gameState.moveRecords.filter(m => m.color === userColor).length;
  st.totalMovesPlayed += userMoves;

  // Update Consecutive Plays Streak, Win Streak, and Daily Streak
  const sk = profileState.streak;
  sk.playStreak += 1;
  if (sk.playStreak > sk.bestPlayStreak) sk.bestPlayStreak = sk.playStreak;

  if (outcome === 'won') {
    sk.winStreak += 1;
    if (sk.winStreak > sk.bestWinStreak) sk.bestWinStreak = sk.winStreak;
  } else {
    sk.winStreak = 0;
  }

  const todayKey = getLocalDateKey();
  if (!sk.lastPlayDate) {
    sk.dailyStreak = 1;
  } else if (sk.lastPlayDate !== todayKey) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yKey = getLocalDateKey(yesterday);
    sk.dailyStreak = (sk.lastPlayDate === yKey) ? (sk.dailyStreak + 1) : 1;
  }
  sk.lastPlayDate = todayKey;
  if (sk.dailyStreak > sk.bestDailyStreak) sk.bestDailyStreak = sk.dailyStreak;

  const matchId = 'm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
  const compactMoves = gameState.moveRecords.map(rec => ({
    from: rec.move.from,
    to: rec.move.to,
    promotion: rec.move.promotion || null,
    notation: rec.notation
  }));

  const matchEntry = {
    id: matchId,
    timestamp: new Date().toISOString(),
    mode: uiState.mode,
    difficulty: uiState.difficulty,
    playerSide: userColor,
    timeControlMinutes: gameState.timeControlMinutes,
    outcome,
    winnerColor,
    reason,
    resultText: gameState.resultText,
    plyCount: compactMoves.length,
    moves: compactMoves,
    accuracy: null,
    mistakesCount: null,
    blundersCount: null
  };

  profileState.recentMatches.unshift(matchEntry);
  if (profileState.recentMatches.length > 15) {
    profileState.recentMatches = profileState.recentMatches.slice(0, 15);
  }

  uiState.latestMatchId = matchId;
  document.getElementById('reviewReadyDot').classList.remove('hidden');

  saveProfile();
  updateHeaderStreakUI(true);
  if (uiState.activeTab === 'profile') {
    renderProfileView();
  }
}


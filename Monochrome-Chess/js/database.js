// =========================================================================
// DATABASE & MULTI-USER STORAGE
// =========================================================================
const USERS_STORAGE_KEY = 'monochrome_chess_users_v1';
const CURRENT_SESSION_KEY = 'monochrome_chess_active_session_v1';
const PROFILE_STORAGE_KEY = 'monochrome_chess_profile_v1'; // Legacy fallback
const AVATAR_OPTIONS = ['♔', '♕', '♖', '♗', '♘', '♙'];

function createDefaultProfile(email = 'player@monochrome.chess', name = 'Player') {
  return {
    email: email.toLowerCase(),
    name: name,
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
        pvp: { played: 0, won: 0, lost: 0, drawn: 0 },
        online: { played: 0, won: 0, lost: 0, drawn: 0 }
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

// -------------------------------------------------------------------------
// USERS DATABASE ACCESSORS
// -------------------------------------------------------------------------
function getStoredUsers() {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (err) {
    console.warn('Failed to parse users database:', err);
    return {};
  }
}

function saveStoredUsers(users) {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch (err) {
    console.warn('Failed to save users database:', err);
  }
}

function getActiveSessionEmail() {
  try {
    return localStorage.getItem(CURRENT_SESSION_KEY) || null;
  } catch {
    return null;
  }
}

function setActiveSessionEmail(email) {
  try {
    if (email) {
      localStorage.setItem(CURRENT_SESSION_KEY, email.toLowerCase());
    } else {
      localStorage.removeItem(CURRENT_SESSION_KEY);
    }
  } catch (err) {
    console.warn('Failed to set active session:', err);
  }
}

// -------------------------------------------------------------------------
// LOAD & SAVE PROFILE (BOUND TO CURRENT USER IN DATABASE)
// -------------------------------------------------------------------------
function loadProfile() {
  try {
    const activeEmail = getActiveSessionEmail();
    const users = getStoredUsers();

    if (activeEmail && users[activeEmail]) {
      const user = users[activeEmail];
      const def = createDefaultProfile(user.email, user.profile?.name || user.email.split('@')[0]);
      profileState = {
        ...def,
        ...(user.profile || {}),
        email: user.email,
        stats: {
          ...def.stats,
          ...(user.profile?.stats || {}),
          asWhite: { ...def.stats.asWhite, ...(user.profile?.stats?.asWhite || {}) },
          asBlack: { ...def.stats.asBlack, ...(user.profile?.stats?.asBlack || {}) },
          byMode: {
            ai1: { ...def.stats.byMode.ai1, ...(user.profile?.stats?.byMode?.ai1 || {}) },
            ai2: { ...def.stats.byMode.ai2, ...(user.profile?.stats?.byMode?.ai2 || {}) },
            ai3: { ...def.stats.byMode.ai3, ...(user.profile?.stats?.byMode?.ai3 || {}) },
            pvp: { ...def.stats.byMode.pvp, ...(user.profile?.stats?.byMode?.pvp || {}) }
          }
        },
        streak: { ...def.streak, ...(user.profile?.streak || {}) },
        recentMatches: Array.isArray(user.profile?.recentMatches) ? user.profile.recentMatches : []
      };
      return;
    }

    // Fallback to legacy single-user storage if no session exists yet
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) {
      profileState = createDefaultProfile('guest@monochrome.chess', 'Guest Player');
      return;
    }
    const parsed = JSON.parse(raw);
    const def = createDefaultProfile(parsed.email || 'guest@monochrome.chess', parsed.name || 'Player');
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
    const activeEmail = getActiveSessionEmail();
    const users = getStoredUsers();

    if (activeEmail && users[activeEmail]) {
      users[activeEmail].profile = profileState;
      saveStoredUsers(users);
    }
    // Also update legacy key for backward compatibility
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
  const isOnline = uiState.mode === 'online';
  const userColor = isAi ? uiState.playerSide : (isOnline ? onlineState.myColor : 'w');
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

  const modeKey = isAi ? `ai${uiState.difficulty}` : (isOnline ? 'online' : 'pvp');
  if (!st.byMode[modeKey]) {
    st.byMode[modeKey] = { played: 0, won: 0, lost: 0, drawn: 0 };
  }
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
    opponent: isOnline ? (onlineState.opponentName || 'Online Player') : (isAi ? (AI_MODELS[uiState.selectedAiModel]?.name || 'AI') : 'Player 2'),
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
  const dot = document.getElementById('reviewReadyDot');
  if (dot) dot.classList.remove('hidden');

  saveProfile();
  updateHeaderStreakUI(true);
  if (uiState.activeTab === 'profile') {
    renderProfileView();
  }
}

// =========================================================================
// AUTHENTICATION & SESSION MANAGEMENT
// =========================================================================
let authState = {
  activeTab: 'login', // 'login' or 'signup'
  error: null,
  success: null
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Simple deterministic hash for password verification in local database
function hashPassword(password) {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return 'h_' + Math.abs(hash).toString(36) + '_' + password.length;
}

function switchAuthTab(tab) {
  authState.activeTab = tab;
  authState.error = null;
  authState.success = null;
  renderAuthModal();
}

function openAuthModal(initialTab = 'login') {
  authState.activeTab = initialTab;
  authState.error = null;
  authState.success = null;
  const modal = document.getElementById('authModal');
  if (modal) {
    modal.classList.remove('hidden');
    renderAuthModal();
  }
}

function closeAuthModal() {
  const modal = document.getElementById('authModal');
  if (modal) {
    modal.classList.add('hidden');
  }
}

function handleSignUp(event) {
  if (event) event.preventDefault();
  authState.error = null;
  authState.success = null;

  const emailEl = document.getElementById('authSignupEmail');
  const passEl = document.getElementById('authSignupPassword');
  const confirmEl = document.getElementById('authSignupConfirmPassword');

  if (!emailEl || !passEl || !confirmEl) return;

  const email = emailEl.value.trim().toLowerCase();
  const password = passEl.value;
  const confirmPassword = confirmEl.value;

  // Validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email)) {
    authState.error = 'Please enter a valid email address.';
    renderAuthModal();
    return;
  }

  if (!password || password.length < 6) {
    authState.error = 'Password must be at least 6 characters long.';
    renderAuthModal();
    return;
  }

  if (password !== confirmPassword) {
    authState.error = 'Passwords do not match. Please re-enter.';
    renderAuthModal();
    return;
  }

  const users = getStoredUsers();
  if (users[email]) {
    authState.error = 'An account with this email already exists. Please log in.';
    renderAuthModal();
    return;
  }

  // Create new user in database
  const defaultProfile = createDefaultProfile(email, email.split('@')[0]);
  users[email] = {
    email: email,
    passwordHash: hashPassword(password),
    registeredAt: new Date().toISOString(),
    profile: defaultProfile
  };

  saveStoredUsers(users);
  setActiveSessionEmail(email);
  loadProfile();

  authState.success = 'Account created successfully! Logging you in...';
  renderAuthModal();

  setTimeout(() => {
    closeAuthModal();
    updateHeaderUserUI();
    if (typeof updateHeaderStreakUI === 'function') updateHeaderStreakUI(false);
    if (typeof uiState !== 'undefined' && uiState.activeTab === 'profile' && typeof renderProfileView === 'function') {
      renderProfileView();
    }
  }, 700);
}

function handleLogin(event) {
  if (event) event.preventDefault();
  authState.error = null;
  authState.success = null;

  const emailEl = document.getElementById('authLoginEmail');
  const passEl = document.getElementById('authLoginPassword');

  if (!emailEl || !passEl) return;

  const email = emailEl.value.trim().toLowerCase();
  const password = passEl.value;

  if (!email || !password) {
    authState.error = 'Please enter both email and password.';
    renderAuthModal();
    return;
  }

  const users = getStoredUsers();
  const user = users[email];

  if (!user || user.passwordHash !== hashPassword(password)) {
    authState.error = 'Invalid email or password. Please try again.';
    renderAuthModal();
    return;
  }

  // Set active session & load associated database profile
  setActiveSessionEmail(email);
  loadProfile();

  authState.success = 'Logged in successfully!';
  renderAuthModal();

  setTimeout(() => {
    closeAuthModal();
    updateHeaderUserUI();
    if (typeof updateHeaderStreakUI === 'function') updateHeaderStreakUI(false);
    if (typeof uiState !== 'undefined' && uiState.activeTab === 'profile' && typeof renderProfileView === 'function') {
      renderProfileView();
    }
  }, 600);
}

function handleLogout() {
  setActiveSessionEmail(null);
  loadProfile();
  updateHeaderUserUI();
  if (typeof updateHeaderStreakUI === 'function') updateHeaderStreakUI(false);
  if (typeof uiState !== 'undefined' && uiState.activeTab === 'profile' && typeof renderProfileView === 'function') {
    renderProfileView();
  }
  openAuthModal('login');
}

function updateHeaderUserUI() {
  const activeEmail = getActiveSessionEmail();
  const btn = document.getElementById('headerUserBtn');
  const label = document.getElementById('headerUserLabel');
  const avatar = document.getElementById('headerUserAvatar');

  if (activeEmail) {
    if (label) label.textContent = profileState.name || activeEmail.split('@')[0];
    if (avatar) avatar.textContent = profileState.avatar || '♔';
    if (btn) {
      btn.title = `Logged in as ${activeEmail} (Click to view Profile / Log out)`;
      btn.onclick = () => switchTab('profile');
    }
  } else {
    if (label) label.textContent = 'Sign In';
    if (avatar) avatar.textContent = '👤';
    if (btn) {
      btn.title = 'Sign in or register';
      btn.onclick = () => openAuthModal('login');
    }
  }
}

function renderAuthModal() {
  const container = document.getElementById('authModalContent');
  if (!container) return;

  const isLogin = authState.activeTab === 'login';

  container.innerHTML = `
    <!-- Modal Header -->
    <div class="text-center mb-6">
      <div class="theme-auth-icon w-12 h-12 rounded-xl bg-emerald-700/30 border border-emerald-500/40 text-emerald-300 mx-auto flex items-center justify-center text-2xl font-bold mb-3 shadow-inner">
        ♞
      </div>
      <h2 class="text-xl font-bold tracking-tight text-white mb-1">
        ${isLogin ? 'Welcome Back' : 'Create Account'}
      </h2>
      <p class="text-xs text-neutral-300">
        ${isLogin ? 'Sign in to access your ratings, matches, and stats.' : 'Register to save your games and compete across devices.'}
      </p>
    </div>

    <!-- Tab Switcher -->
    <div class="flex rounded-lg p-1 bg-neutral-900 border border-neutral-700 mb-5">
      <button onclick="switchAuthTab('login')" class="flex-1 py-1.5 text-xs font-semibold rounded-md transition ${isLogin ? 'bg-emerald-600 text-white shadow-sm' : 'text-neutral-300 hover:text-white'}">
        Sign In
      </button>
      <button onclick="switchAuthTab('signup')" class="flex-1 py-1.5 text-xs font-semibold rounded-md transition ${!isLogin ? 'bg-emerald-600 text-white shadow-sm' : 'text-neutral-300 hover:text-white'}">
        Sign Up
      </button>
    </div>

    <!-- Error / Success Alert -->
    ${authState.error ? `
      <div class="mb-4 p-2.5 rounded-lg bg-rose-950/70 border border-rose-700/60 text-rose-200 text-xs flex items-center gap-2">
        <span>⚠</span>
        <span>${escapeHtml(authState.error)}</span>
      </div>
    ` : ''}

    ${authState.success ? `
      <div class="mb-4 p-2.5 rounded-lg bg-emerald-950/70 border border-emerald-600 text-emerald-200 text-xs flex items-center gap-2">
        <span>✓</span>
        <span>${escapeHtml(authState.success)}</span>
      </div>
    ` : ''}

    <!-- Form Content -->
    ${isLogin ? `
      <form onsubmit="handleLogin(event)" class="space-y-4">
        <div>
          <label class="block text-[11px] font-medium uppercase tracking-wider text-neutral-300 mb-1.5" for="authLoginEmail">Email Address</label>
          <input type="email" id="authLoginEmail" required autocomplete="email" placeholder="name@example.com" class="w-full px-3 py-2 text-xs rounded-lg bg-neutral-900/90 border border-neutral-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-white placeholder-neutral-500 transition outline-none" />
        </div>
        <div>
          <label class="block text-[11px] font-medium uppercase tracking-wider text-neutral-300 mb-1.5" for="authLoginPassword">Password</label>
          <input type="password" id="authLoginPassword" required autocomplete="current-password" placeholder="••••••••" class="w-full px-3 py-2 text-xs rounded-lg bg-neutral-900/90 border border-neutral-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-white placeholder-neutral-500 transition outline-none" />
        </div>
        <button type="submit" class="w-full mt-2 py-2.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white transition shadow-md flex items-center justify-center gap-1.5">
          <span>Sign In</span>
          <span>→</span>
        </button>
      </form>
    ` : `
      <form onsubmit="handleSignUp(event)" class="space-y-3.5">
        <div>
          <label class="block text-[11px] font-medium uppercase tracking-wider text-neutral-300 mb-1.5" for="authSignupEmail">Email Address</label>
          <input type="email" id="authSignupEmail" required autocomplete="email" placeholder="name@example.com" class="w-full px-3 py-2 text-xs rounded-lg bg-neutral-900/90 border border-neutral-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-white placeholder-neutral-500 transition outline-none" />
        </div>
        <div>
          <label class="block text-[11px] font-medium uppercase tracking-wider text-neutral-300 mb-1.5" for="authSignupPassword">New Password</label>
          <input type="password" id="authSignupPassword" required minlength="6" autocomplete="new-password" placeholder="At least 6 characters" class="w-full px-3 py-2 text-xs rounded-lg bg-neutral-900/90 border border-neutral-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-white placeholder-neutral-500 transition outline-none" />
        </div>
        <div>
          <label class="block text-[11px] font-medium uppercase tracking-wider text-neutral-300 mb-1.5" for="authSignupConfirmPassword">Confirm Password</label>
          <input type="password" id="authSignupConfirmPassword" required minlength="6" autocomplete="new-password" placeholder="Re-enter your password" class="w-full px-3 py-2 text-xs rounded-lg bg-neutral-900/90 border border-neutral-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-white placeholder-neutral-500 transition outline-none" />
        </div>
        <button type="submit" class="w-full mt-2 py-2.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white transition shadow-md flex items-center justify-center gap-1.5">
          <span>Create Account</span>
          <span>✓</span>
        </button>
      </form>
    `}

    <!-- Guest Play Option -->
    <div class="mt-5 pt-4 border-t border-neutral-800 text-center">
      <button onclick="closeAuthModal()" class="text-xs text-neutral-400 hover:text-emerald-300 transition">
        Continue as Guest (without account)
      </button>
    </div>
  `;
}

// -------------------------------------------------------------------------
// PROFILE VIEW ACTIONS
// -------------------------------------------------------------------------
function toggleProfileEdit() {
  profileEditOpen = !profileEditOpen;
  renderProfileView();
}

function selectProfileAvatar(avatar) {
  profileState.avatar = avatar;
  saveProfile();
  renderProfileView();
  updateHeaderUserUI();
}

function saveProfileName(event) {
  event.preventDefault();
  const input = document.getElementById('profileNameInput');
  if (input) {
    const trimmed = input.value.trim().slice(0, 24);
    if (trimmed) profileState.name = trimmed;
  }
  profileEditOpen = false;
  saveProfile();
  renderProfileView();
  updateHeaderUserUI();
}

function handleResetProfileStats() {
  if (!profileConfirmReset) {
    profileConfirmReset = true;
    renderProfileView();
    setTimeout(() => {
      if (profileConfirmReset) {
        profileConfirmReset = false;
        if (uiState.activeTab === 'profile') renderProfileView();
      }
    }, 4000);
    return;
  }
  const keepName = profileState.name;
  const keepAvatar = profileState.avatar;
  const keepEmail = profileState.email;
  profileState = createDefaultProfile(keepEmail, keepName);
  profileState.name = keepName;
  profileState.avatar = keepAvatar;
  profileConfirmReset = false;
  uiState.latestMatchId = null;
  reviewState.match = null;
  saveProfile();
  updateHeaderStreakUI(false);
  renderProfileView();
}

// Check session on page start
function checkInitialAuth() {
  const activeEmail = getActiveSessionEmail();
  if (!activeEmail) {
    // Open auth modal on fresh arrival
    setTimeout(() => {
      openAuthModal('login');
    }, 400);
  }
  updateHeaderUserUI();
}

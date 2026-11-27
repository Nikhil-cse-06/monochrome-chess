// =========================================================================
// PLAYER PROFILE IDENTITY & SESSION CONTROLS
// =========================================================================
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}


function toggleProfileEdit() {
  profileEditOpen = !profileEditOpen;
  renderProfileView();
}

function selectProfileAvatar(avatar) {
  profileState.avatar = avatar;
  saveProfile();
  renderProfileView();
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
  profileState = createDefaultProfile();
  profileState.name = keepName;
  profileState.avatar = keepAvatar;
  profileConfirmReset = false;
  uiState.latestMatchId = null;
  reviewState.match = null;
  saveProfile();
  updateHeaderStreakUI(false);
  renderProfileView();
}


// =========================================================================
// GAME MODE, AI MODEL SELECTION & MULTIPLAYER CONTROLS
// =========================================================================
function setGameMode(mode) {
  uiState.mode = mode;
  document.getElementById('modeAiBtn').className = mode === 'ai'
    ? 'px-3 py-1.5 text-xs rounded-md transition btn-mono-active'
    : 'px-3 py-1.5 text-xs rounded-md transition text-neutral-300 hover:text-white';
  document.getElementById('modePvpBtn').className = mode === 'pvp'
    ? 'px-3 py-1.5 text-xs rounded-md transition btn-mono-active'
    : 'px-3 py-1.5 text-xs rounded-md transition text-neutral-300 hover:text-white';

  document.getElementById('difficultyGroup').style.display = mode === 'ai' ? 'inline-flex' : 'none';
  document.getElementById('aiModelGroup').style.display = mode === 'ai' ? 'inline-flex' : 'none';
  document.getElementById('sideToggleBtn').style.display = mode === 'ai' ? 'flex' : 'none';
  document.getElementById('inPersonCompanionToggleBtn').style.display = mode === 'ai' ? 'inline-flex' : 'none';

  resetGame();
}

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
  document.getElementById('aiModelIcon').textContent = model.icon;
  document.getElementById('aiModelName').textContent = model.name;
  document.getElementById('aiModelDropdownMenu').classList.add('hidden');
  updatePlayerHeaders();
  updateCompanionHeader();
  addCompanionCommentary(`Switched opponent to ${model.name}. ${model.desc}`);
  resetGame();
}

// Close model dropdown when clicking outside
window.addEventListener('click', (e) => {
  const group = document.getElementById('aiModelGroup');
  const menu = document.getElementById('aiModelDropdownMenu');
  if (group && menu && !group.contains(e.target)) {
    menu.classList.add('hidden');
  }
});


function setDifficulty(level) {
  uiState.difficulty = level;
  const map = { 1: 'diffEasyBtn', 2: 'diffMedBtn', 3: 'diffHardBtn' };
  [1, 2, 3].forEach(lvl => {
    const el = document.getElementById(map[lvl]);
    el.className = lvl === level
      ? 'px-2.5 py-1.5 text-xs rounded-md transition btn-mono-active'
      : 'px-2.5 py-1.5 text-xs rounded-md transition text-neutral-300 hover:text-white';
  });
  updatePlayerHeaders();
}

function togglePlayerSide() {
  uiState.playerSide = uiState.playerSide === 'w' ? 'b' : 'w';
  const dot = document.getElementById('sideIndicatorDot');
  const txt = document.getElementById('sideIndicatorText');
  if (uiState.playerSide === 'w') {
    dot.className = 'w-2.5 h-2.5 rounded-full bg-white border border-neutral-500 inline-block';
    txt.textContent = 'Play: White';
  } else {
    dot.className = 'w-2.5 h-2.5 rounded-full bg-neutral-950 border border-neutral-400 inline-block';
    txt.textContent = 'Play: Black';
  }
  resetGame();
}


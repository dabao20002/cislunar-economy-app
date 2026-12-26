/* ==========================================================================
   CISLUNAR RAIL — Main Controller (3-Phase Switches + Portrait/Landscape HUD)
   ========================================================================== */

import { NODES } from './data.js';
import { OrbitalCanvasEngine } from './orbitalCanvas.js';
import {
  computeMetrics,
  renderInspectorContent,
  getActiveQuote
} from './panels.js';

const state = {
  // Independent 3-phase display switches (can be toggled individually or overlaid!)
  activePhases: { 1: true, 2: false, 3: false },
  isLandscape: false,
  frameMode: 'portrait', // 'portrait' | 'landscape' | 'full'
  activeTab: 'overview',
  selectedNodeId: 'leo',
  activeInfraLayer: null,
  showGravityWell: true,
  showCommsSSA: true,
  showLabels: true,
  routeMode: 'all', // 'all' | 'priority' | 'ballistic'
  pov: 'pilot', // 'pilot' | 'accountant'
  earthLaunchCost: 2400,
  lunarScale: 1.4,
  couplerLocked: false,
  drawerState: 'mid', // 'collapsed' | 'mid' | 'expanded'
  autoPlayTimer: null,
  autoPlayStep: 0
};

// DOM References
const appShell = document.getElementById('appShell');
const canvasEl = document.getElementById('orbitalCanvas');
const inspectorContent = document.getElementById('inspectorContent');
const inspectorShell = document.getElementById('inspectorShell');
const sideLeft = document.getElementById('sideLeft');
const landscapeQuoteBox = document.getElementById('landscapeQuoteBox');

// Initialize 60fps Canvas Engine
const canvasEngine = new OrbitalCanvasEngine(
  canvasEl,
  () => state,
  (nodeId) => actions.selectNode(nodeId)
);

const actions = {
  togglePhase(phaseId) {
    stopAutoPlay();
    state.activePhases[phaseId] = !state.activePhases[phaseId];
    // Auto-lock onto a highlight node when turning on a phase
    if (state.activePhases[phaseId]) {
      if (phaseId === 1) state.selectedNodeId = 'geo';
      if (phaseId === 2) state.selectedNodeId = 'nrho';
      if (phaseId === 3) state.selectedNodeId = 'eml2';
    }
    syncUI();
  },

  selectNode(nodeId) {
    state.selectedNodeId = nodeId;
    syncUI();
  },

  togglePOV() {
    state.pov = state.pov === 'pilot' ? 'accountant' : 'pilot';
    syncUI();
  },

  toggleDock() {
    state.couplerLocked = !state.couplerLocked;
    syncUI();
  },

  updateSlider(key, val) {
    state[key] = val;
    syncKPIOnly();
    renderInspectorContent(inspectorContent, state, actions);
  },

  toggleInfraLayer(level) {
    state.activeInfraLayer = state.activeInfraLayer === level ? null : level;
    syncUI();
  },

  setRouteMode(mode) {
    state.routeMode = mode;
    syncUI();
  }
};

/* ------------------------- Orientation / Layout ------------------------- */
function setLayoutOrientation(landscape, fromFrameBar = false) {
  state.isLandscape = landscape;
  appShell.classList.toggle('layout-landscape', landscape);
  appShell.classList.toggle('layout-portrait', !landscape);

  const orientLabel = document.getElementById('orientLabel');
  const orientIcon = document.getElementById('orientIcon');
  orientLabel.textContent = landscape ? '直向' : '橫向';
  orientIcon.textContent = landscape ? '↺' : '↻';

  if (!fromFrameBar && state.frameMode !== 'full') {
    state.frameMode = landscape ? 'landscape' : 'portrait';
    syncPreviewButtons();
  }

  // Resize canvas smoothly during & after CSS transition
  canvasEngine.resize();
  setTimeout(() => canvasEngine.resize(), 180);
  setTimeout(() => canvasEngine.resize(), 350);
}

function setFrameMode(mode) {
  state.frameMode = mode;
  document.body.classList.toggle('viewport-full', mode === 'full');
  document.body.classList.toggle('viewport-phone', mode !== 'full');
  if (mode === 'portrait') setLayoutOrientation(false, true);
  if (mode === 'landscape') setLayoutOrientation(true, true);
  if (mode === 'full') {
    setLayoutOrientation(window.innerWidth > window.innerHeight, true);
  }
  syncPreviewButtons();
}

function syncPreviewButtons() {
  document.querySelectorAll('.preview-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === state.frameMode);
  });
}

/* --------------------------- 20-Year Auto Play --------------------------- */
function toggleAutoPlay() {
  if (state.autoPlayTimer) {
    stopAutoPlay();
    return;
  }
  const sequence = [
    { phases: { 1: true, 2: false, 3: false }, node: 'leo' },
    { phases: { 1: true, 2: true, 3: false }, node: 'nrho' },
    { phases: { 1: true, 2: true, 3: true }, node: 'eml2' }
  ];
  state.autoPlayStep = 0;

  const applyStep = () => {
    const s = sequence[state.autoPlayStep];
    state.activePhases = { ...s.phases };
    state.selectedNodeId = s.node;
    syncUI();
    state.autoPlayStep = (state.autoPlayStep + 1) % sequence.length;
  };

  applyStep();
  state.autoPlayTimer = setInterval(applyStep, 3400);
  syncPlayBtn();
}

function stopAutoPlay() {
  if (state.autoPlayTimer) {
    clearInterval(state.autoPlayTimer);
    state.autoPlayTimer = null;
    syncPlayBtn();
  }
}

function syncPlayBtn() {
  const btn = document.getElementById('btnAutoPlay');
  const icon = document.getElementById('autoPlayIcon');
  const text = document.getElementById('autoPlayText');
  const running = Boolean(state.autoPlayTimer);
  btn.classList.toggle('playing', running);
  icon.textContent = running ? '■' : '▶';
  text.textContent = running ? '停止演進' : '20年演進';
}

/* ----------------------------- UI Synchronization ----------------------------- */
function syncKPIOnly() {
  const m = computeMetrics(state);
  const kEl = document.getElementById('valKFactor');
  const tagEl = document.getElementById('tagKFactor');
  const fuelEl = document.getElementById('valLunarFuel');
  const capEl = document.getElementById('valCapacity');
  const infEl = document.getElementById('valInfraPct');

  kEl.textContent = m.highestPhase === 0 ? '--' : m.kFactor.toFixed(2);
  kEl.className = 'kpi-val ' + (m.isProfitable ? 'val-profit' : 'val-danger');

  tagEl.textContent = m.highestPhase === 0 ? '待機' : m.isProfitable ? '套利翻盈' : '地球虧損';
  tagEl.className = 'kpi-tag ' + (m.isProfitable ? 'tag-profit' : 'tag-danger');

  fuelEl.textContent = m.lunarFuelTons > 0 ? `${m.lunarFuelTons.toLocaleString()} t/yr` : '0 t/yr';
  fuelEl.className = 'kpi-val ' + (m.lunarFuelTons > 0 ? 'val-gold' : '');
  capEl.textContent = `${m.capacityMult}×`;
  infEl.textContent = `${m.infraPct}%`;
}

function syncUI() {
  // 1. Sync both Portrait & Landscape 3-phase independent switches
  document.querySelectorAll('[data-phase]').forEach((btn) => {
    const p = parseInt(btn.dataset.phase, 10);
    const isOn = Boolean(state.activePhases[p]);
    btn.classList.toggle('active', isOn);
    btn.setAttribute('aria-pressed', String(isOn));
    const stateLabel = btn.querySelector('.ps-state');
    if (stateLabel) stateLabel.textContent = isOn ? 'ON' : 'OFF';
  });

  // 2. Sync Timeline Banner
  const activeNums = [1, 2, 3].filter((n) => state.activePhases[n]);
  const tlYear = document.getElementById('tlYear');
  const tlName = document.getElementById('tlName');
  if (activeNums.length === 0) {
    tlYear.textContent = 'STANDBY';
    tlName.textContent = '請開啟任一階段開關';
  } else if (activeNums.length === 3) {
    tlYear.textContent = 'T + 0 → 20+ YRS';
    tlName.textContent = '三階段全網疊加：星際鐵路成型';
  } else if (activeNums.length === 2) {
    tlYear.textContent = `疊加模式 P${activeNums.join('+P')}`;
    tlName.textContent = activeNums.includes(3) ? '跨階段對照：重工升級' : '跨階段對照：燃料套利啟動';
  } else {
    const id = activeNums[0];
    tlYear.textContent = id === 1 ? 'T + 0~5 YRS' : id === 2 ? 'T + 10 YRS' : 'T + 20+ YRS';
    tlName.textContent = id === 1 ? '階段1：基礎展示' : id === 2 ? '階段2：月球本地生產啟動' : '階段3：軌道重工業';
  }

  // 3. Sync Target Lock Chip
  const selNode = NODES.find((n) => n.id === state.selectedNodeId) || NODES[1];
  document.getElementById('lockNodeName').textContent = selNode.name;

  // 4. Sync Quick Pills & Landscape Filter Controls
  const btnQuickGravity = document.getElementById('btnQuickGravity');
  btnQuickGravity.classList.toggle('active', state.showGravityWell);

  const btnQuickRoute = document.getElementById('btnQuickRoute');
  const routeMap = { all: '航線:全軌', priority: '航線:高能直線', ballistic: '航線:彈道捕獲' };
  btnQuickRoute.textContent = routeMap[state.routeMode];
  btnQuickRoute.classList.toggle('active', state.routeMode !== 'all');

  document.getElementById('chkGravityWell').checked = state.showGravityWell;
  document.getElementById('chkCommsSSA').checked = state.showCommsSSA;
  document.getElementById('chkLabels').checked = state.showLabels;

  document.querySelectorAll('#routeSegLandscape .seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.route === state.routeMode);
  });
  document.querySelectorAll('#povSegLandscape .seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.pov === state.pov);
  });

  // 5. Landscape left mini quote box
  const q = getActiveQuote(state);
  landscapeQuoteBox.innerHTML = `<div style="font-weight:700;color:#fff;margin-bottom:3px;">${q.avatar} ${q.name.split('｜')[0]}</div><div>${q.text}</div>`;

  // 6. KPI Strip & Inspector Tabs
  syncKPIOnly();
  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === state.activeTab);
  });
  renderInspectorContent(inspectorContent, state, actions);
}

/* ----------------------------- Event Bindings ----------------------------- */
// 3-Phase Independent Toggle Buttons (Portrait Bar & Landscape Header)
document.querySelectorAll('[data-phase]').forEach((btn) => {
  btn.addEventListener('click', () => actions.togglePhase(parseInt(btn.dataset.phase, 10)));
});

// Auto Play Button
document.getElementById('btnAutoPlay').addEventListener('click', toggleAutoPlay);

// Orientation Toggle inside HUD
document.getElementById('btnOrientToggle').addEventListener('click', () => {
  const nextLandscape = !state.isLandscape;
  setLayoutOrientation(nextLandscape);
  // If running inside our Android APK WebView, also request native screen rotation
  if (window.AndroidHUD && typeof window.AndroidHUD.setOrientation === 'function') {
    window.AndroidHUD.setOrientation(nextLandscape ? 'landscape' : 'portrait');
  }
});

// Desktop Preview Frame Switcher
document.querySelectorAll('.preview-btn').forEach((btn) => {
  btn.addEventListener('click', () => setFrameMode(btn.dataset.mode));
});

// Portrait Bottom Drawer Expand/Collapse cycle
document.getElementById('btnDrawerExpand').addEventListener('click', () => {
  const order = ['mid', 'expanded', 'collapsed'];
  const next = order[(order.indexOf(state.drawerState) + 1) % order.length];
  state.drawerState = next;
  inspectorShell.classList.remove('expanded', 'collapsed');
  if (next === 'expanded') inspectorShell.classList.add('expanded');
  if (next === 'collapsed') inspectorShell.classList.add('collapsed');

  const lbl = document.getElementById('drawerHandleLabel');
  lbl.textContent =
    next === 'expanded'
      ? '點擊收合儀表板 ▼'
      : next === 'collapsed'
      ? '展開詳細面板 ▲'
      : '上拉檢視詳細儀表板 ▲';

  setTimeout(() => canvasEngine.resize(), 300);
});

// Landscape Left/Right Side Panel Collapsers
document.getElementById('btnToggleLeft').addEventListener('click', () => {
  const collapsed = sideLeft.classList.toggle('is-collapsed');
  document.getElementById('leftTabIcon').textContent = collapsed ? '▶' : '◀';
  setTimeout(() => canvasEngine.resize(), 270);
});

document.getElementById('btnToggleRight').addEventListener('click', () => {
  const collapsed = inspectorShell.classList.toggle('is-collapsed');
  document.getElementById('rightTabIcon').textContent = collapsed ? '◀' : '▶';
  setTimeout(() => canvasEngine.resize(), 270);
});

// Inspector Tabs
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.activeTab = btn.dataset.tab;
    if (state.drawerState === 'collapsed') {
      state.drawerState = 'mid';
      inspectorShell.classList.remove('collapsed');
      setTimeout(() => canvasEngine.resize(), 300);
    }
    syncUI();
  });
});

// Canvas Quick Pills (Portrait)
document.getElementById('btnQuickGravity').addEventListener('click', () => {
  state.showGravityWell = !state.showGravityWell;
  syncUI();
});

document.getElementById('btnQuickRoute').addEventListener('click', () => {
  const seq = ['all', 'priority', 'ballistic'];
  state.routeMode = seq[(seq.indexOf(state.routeMode) + 1) % seq.length];
  syncUI();
});

// Landscape Left Drawer Checkboxes & Segmented Controls
document.getElementById('chkGravityWell').addEventListener('change', (e) => {
  state.showGravityWell = e.target.checked;
  syncUI();
});
document.getElementById('chkCommsSSA').addEventListener('change', (e) => {
  state.showCommsSSA = e.target.checked;
  syncUI();
});
document.getElementById('chkLabels').addEventListener('change', (e) => {
  state.showLabels = e.target.checked;
  syncUI();
});

document.querySelectorAll('#routeSegLandscape .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => actions.setRouteMode(btn.dataset.route));
});
document.querySelectorAll('#povSegLandscape .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.pov = btn.dataset.pov;
    syncUI();
  });
});

// Responsive resize & real device orientation change
window.addEventListener('resize', () => {
  if (window.innerWidth < 768 || state.frameMode === 'full') {
    setLayoutOrientation(window.innerWidth > window.innerHeight, true);
  }
  canvasEngine.resize();
});

// Initial boot
if (window.innerWidth < 768) {
  setLayoutOrientation(window.innerWidth > window.innerHeight, true);
}
syncUI();
setTimeout(() => canvasEngine.resize(), 60);

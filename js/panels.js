/* ==========================================================================
   CISLUNAR RAIL — Interactive HUD Inspector Panels Renderer
   ========================================================================== */

import {
  PHASES,
  NODES,
  INFRA_LAYERS,
  FLYWHEEL_STEPS,
  STANDARDS,
  getDigitalManifest
} from './data.js';

export function computeMetrics(state) {
  const { activePhases, earthLaunchCost, lunarScale } = state;
  const highestPhase = activePhases[3] ? 3 : activePhases[2] ? 2 : activePhases[1] ? 1 : 0;

  // Base K-Factor = Orbital Delivery Cost / Earth Launch Cost
  // Phase 1: Earth launch dominates (K > 1.5, deficit)
  // Phase 2: Lunar ISRU drops K below 1.0 (arbitrage flywheel starts!)
  // Phase 3: Heavy scaling drops K to ~0.25-0.45
  let kFactor = 1.95;
  let lunarFuelTons = 0;
  let capacityMult = 1.0;
  let infraPct = 0;

  if (highestPhase === 1) {
    kFactor = Math.max(1.15, (2800 / Math.max(earthLaunchCost, 800)) * 0.92 + 0.55);
    lunarFuelTons = 0;
    capacityMult = 1.2;
    infraPct = 27;
  } else if (highestPhase === 2) {
    // Lunar delivery cost falls as scale rises
    const lunarDeliveredCost = 920 / (0.65 + lunarScale * 0.35);
    kFactor = lunarDeliveredCost / (earthLaunchCost * 0.62);
    lunarFuelTons = Math.round(450 * lunarScale);
    capacityMult = +(3.4 + lunarScale * 1.4).toFixed(1);
    infraPct = 79;
  } else if (highestPhase === 3) {
    const lunarDeliveredCost = 420 / (0.65 + lunarScale * 0.35);
    kFactor = lunarDeliveredCost / (earthLaunchCost * 0.72);
    lunarFuelTons = Math.round(2800 * lunarScale);
    capacityMult = +(12.5 + lunarScale * 6.5).toFixed(1);
    infraPct = 100;
  }

  kFactor = Math.max(0.18, Math.min(2.6, +kFactor.toFixed(2)));
  const isProfitable = kFactor < 1.0 && highestPhase >= 2;

  return {
    highestPhase,
    kFactor,
    isProfitable,
    lunarFuelTons,
    capacityMult,
    infraPct
  };
}

export function renderInspectorContent(container, state, actions) {
  const metrics = computeMetrics(state);
  const { activeTab } = state;

  if (activeTab === 'overview') {
    container.innerHTML = buildOverviewHTML(state, metrics);
  } else if (activeTab === 'arbitrage') {
    container.innerHTML = buildArbitrageHTML(state, metrics);
  } else if (activeTab === 'infra') {
    container.innerHTML = buildInfraHTML(state, metrics);
  } else if (activeTab === 'manifest') {
    container.innerHTML = buildManifestHTML(state, metrics);
  }

  bindPanelInteractions(container, state, actions);
}

export function getActiveQuote(state) {
  const { activePhases, pov } = state;
  const highest = activePhases[3] ? 3 : activePhases[2] ? 2 : 1;
  const p = PHASES[highest];
  const isPilot = pov === 'pilot';
  return {
    avatar: isPilot ? '👨‍🚀' : '👩‍💼',
    name: isPilot ? '林阿哲｜太空拖船資深駕駛' : '蘇小晴｜軌道物流會計師',
    otherLabel: isPilot ? '切換小晴(會計)' : '切換阿哲(駕駛)',
    text: isPilot ? p.quotes.pilot : p.quotes.accountant
  };
}

/* ---------------------------- TAB 1: OVERVIEW ---------------------------- */
function buildOverviewHTML(state, metrics) {
  const quote = getActiveQuote(state);
  const activeIds = [1, 2, 3].filter((id) => state.activePhases[id]);
  const selectedNode = NODES.find((n) => n.id === state.selectedNodeId) || NODES[1];
  const nodePhase = metrics.highestPhase || 1;

  const phaseCards = activeIds.length
    ? activeIds
        .map((id) => {
          const p = PHASES[id];
          return `
            <div class="hud-card accent-p${id}">
              <div class="card-head">
                <span class="card-title">${p.title}</span>
                <span class="card-badge" style="color:${p.color}">${p.years}</span>
              </div>
              <div class="card-body">${p.summary}</div>
              <ul class="milestone-list">
                ${p.milestones.map((m) => `<li>${m}</li>`).join('')}
              </ul>
            </div>`;
        })
        .join('')
    : `<div class="hud-card"><div class="card-body">目前三個階段開關皆為 <strong>OFF</strong>，請點擊上方／下方階段按鈕點亮地月經濟圖層！</div></div>`;

  return `
    <div class="pov-card">
      <div class="pov-avatar">${quote.avatar}</div>
      <div style="flex:1;min-width:0;">
        <div class="pov-meta">
          <span class="pov-name">${quote.name}</span>
          <button class="pov-switch-mini" data-action="toggle-pov">${quote.otherLabel}</button>
        </div>
        <div class="pov-quote">${quote.text}</div>
      </div>
    </div>

    <div class="hud-card accent-emerald">
      <div class="card-head">
        <span class="card-title">🎯 鎖定節點：${selectedNode.name}</span>
        <span class="card-badge">${selectedNode.altitude}</span>
      </div>
      <div class="card-body">
        <div><strong>核心優勢：</strong>${selectedNode.advantage}</div>
        <div style="margin-top:3px;"><strong>當前階段運作：</strong>${selectedNode.phaseStatus[nodePhase]}</div>
        <div style="margin-top:3px;"><strong>基礎設施：</strong>${selectedNode.infra}</div>
      </div>
    </div>

    ${phaseCards}
  `;
}

/* --------------------------- TAB 2: ARBITRAGE ---------------------------- */
function buildArbitrageHTML(state, metrics) {
  const { activePhases, earthLaunchCost, lunarScale } = state;
  const spinClass = activePhases[3]
    ? 'turbo'
    : activePhases[2]
    ? metrics.isProfitable
      ? 'fast'
      : ''
    : 'paused';

  const statusText = !activePhases[2] && !activePhases[3]
    ? '階段2 尚未開啟 — 飛輪待機中（目前仍依賴地球深重力井硬扛燃料）'
    : metrics.isProfitable
    ? `套利成立！K = ${metrics.kFactor} < 1.0，月球現地燃料比地球發射便宜 ${Math.round((1 - metrics.kFactor) * 100)}%！`
    : `臨界警戒：K = ${metrics.kFactor} ≥ 1.0，請提升月球 ISRU 規模以啟動正向飛輪！`;

  return `
    <div class="hud-card accent-p2">
      <div class="card-head">
        <span class="card-title">商業法則 #1：燃料套利飛輪</span>
        <span class="card-badge" style="color:${metrics.isProfitable ? '#10B981' : '#F43F5E'}">
          K = ${metrics.kFactor}
        </span>
      </div>
      <div class="card-body" style="margin-bottom:6px;">
        <strong>K 因子 = 軌道交付成本 ÷ 地球發射成本</strong><br/>
        ${statusText}
      </div>

      <div class="flywheel-wrap">
        <svg class="flywheel-svg" viewBox="0 0 100 100" aria-label="燃料套利飛輪">
          <defs>
            <linearGradient id="fwGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#F59E0B" />
              <stop offset="100%" stop-color="#10B981" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(148,163,184,0.18)" stroke-width="6" />
          <g class="flywheel-spin ${spinClass}">
            <circle cx="50" cy="50" r="42" fill="none" stroke="url(#fwGrad)" stroke-width="6"
              stroke-dasharray="48 18 48 18 48 18" stroke-linecap="round" />
            <circle cx="50" cy="8" r="4.5" fill="#FDE68A" />
            <circle cx="86" cy="71" r="4.5" fill="#34D399" />
            <circle cx="14" cy="71" r="4.5" fill="#38BDF8" />
          </g>
          <text x="50" y="47" text-anchor="middle" fill="#fff" font-size="11" font-weight="700" font-family="JetBrains Mono">K=${metrics.kFactor}</text>
          <text x="50" y="60" text-anchor="middle" fill="${metrics.isProfitable ? '#6EE7B7' : '#FDA4AF'}" font-size="8.5" font-weight="700">
            ${metrics.isProfitable ? '飛輪自轉' : '待啟動'}
          </text>
        </svg>
        <div class="flywheel-steps">
          ${FLYWHEEL_STEPS.map(
            (s) => `<div class="fw-step ${activePhases[2] || activePhases[3] ? 'lit' : ''}">${s}</div>`
          ).join('')}
        </div>
      </div>

      <div class="slider-row">
        <div class="slider-head">
          <span>地球發射成本 (對抗深重力井)</span>
          <strong>$${earthLaunchCost} / kg</strong>
        </div>
        <input class="hud-slider" type="range" min="800" max="4000" step="100" value="${earthLaunchCost}" data-slider="earthLaunchCost" />
      </div>

      <div class="slider-row">
        <div class="slider-head">
          <span>月球南極 ISRU 開採與電解規模</span>
          <strong>${lunarScale.toFixed(1)}× 產能</strong>
        </div>
        <input class="hud-slider" type="range" min="0.5" max="3.0" step="0.1" value="${lunarScale}" data-slider="lunarScale" />
      </div>
    </div>

    <div class="hud-card accent-p1">
      <div class="card-head">
        <span class="card-title">重力井經濟學：22 倍物理紅利</span>
        <span class="card-badge">1/22 能量</span>
      </div>
      <div class="card-body">地球是超高關稅的「深重力井」，月球則是「免稅淺碟」；除非地球蓋出超廉價太空電梯，月球供料永遠具碾壓優勢。</div>
      <div class="gw-bar-row">
        <span class="gw-bar-label">地球 1G</span>
        <div class="gw-bar-track"><div class="gw-bar-fill" style="width:100%;background:linear-gradient(90deg,#F43F5E,#FB7185)"></div></div>
        <span class="gw-bar-val" style="color:#FDA4AF">11.2 km/s</span>
      </div>
      <div class="gw-bar-row">
        <span class="gw-bar-label">月球 0.166G</span>
        <div class="gw-bar-track"><div class="gw-bar-fill" style="width:21%;background:linear-gradient(90deg,#38BDF8,#10B981)"></div></div>
        <span class="gw-bar-val" style="color:#6EE7B7">2.38 km/s</span>
      </div>
    </div>
  `;
}

/* ----------------------------- TAB 3: INFRA ------------------------------ */
function buildInfraHTML(state, metrics) {
  const phaseKey = metrics.highestPhase || 1;

  return `
    <div class="hud-card accent-p1">
      <div class="card-head">
        <span class="card-title">五層基礎設施架構 (點擊高亮地圖節點)</span>
        <span class="card-badge">${metrics.infraPct}% 就緒</span>
      </div>
      <div class="infra-stack">
        ${INFRA_LAYERS.map((layer) => {
          const pct = layer.progressByPhase[phaseKey] || 0;
          const isSel = state.activeInfraLayer === layer.level;
          return `
            <div class="infra-row ${isSel ? 'selected' : ''}" data-infra="${layer.level}">
              <div class="infra-top">
                <span>${layer.name}</span>
                <span style="font-family:var(--font-mono);color:var(--p1)">${pct}%</span>
              </div>
              <div class="infra-bar"><div class="infra-bar-fill" style="width:${pct}%"></div></div>
              <div class="card-body" style="font-size:10px;">${layer.desc}</div>
            </div>`;
        }).join('')}
      </div>
    </div>

    <div class="hud-card accent-p2">
      <div class="card-head">
        <span class="card-title">「無聊」標準的巨大力量</span>
        <span class="card-badge">Ø 1420 mm</span>
      </div>
      <div class="card-body">太空未來不只取決於最大火箭，更取決於誰定義了對接環旋轉方向、快拆油管與貨櫃規格。</div>
      <div class="dock-demo">
        <div class="dock-visual ${state.couplerLocked ? 'locked' : ''}">
          <span class="dock-plug">TUG-07 油管</span>
          <span style="font-size:11px;color:${state.couplerLocked ? '#10B981' : '#F59E0B'}">
            ${state.couplerLocked ? '喀噠!鎖定' : '⇄'}
          </span>
          <span class="dock-port">PORT-B</span>
        </div>
        <button class="dock-btn" data-action="toggle-dock">
          ${state.couplerLocked ? '斷開接頭' : '模擬盲操作對接'}
        </button>
      </div>
      <ul class="milestone-list" style="margin-top:6px;">
        ${STANDARDS.map((st) => `<li><strong>${st.title}</strong>：${st.desc}</li>`).join('')}
      </ul>
    </div>
  `;
}

/* --------------------------- TAB 4: MANIFEST ----------------------------- */
function buildManifestHTML(state) {
  const mf = getDigitalManifest(state.activePhases, state.routeMode);

  return `
    <div class="hud-card accent-p1">
      <div class="card-head">
        <span class="card-title">數位提單 // DIGITAL BILL OF LADING</span>
        <span class="card-badge">${mf.marginTag}</span>
      </div>
      <div class="manifest-box">
        <div class="mf-row"><span>MANIFEST ID</span><span>${mf.id}</span></div>
        <div class="mf-row"><span>VEHICLE</span><span>${mf.vessel}</span></div>
        <div class="mf-row"><span>ROUTE</span><span>${mf.route}</span></div>
        <div class="mf-row"><span>CARGO</span><span>${mf.cargo}</span></div>
        <div class="mf-row"><span>DESTINATION</span><span>${mf.dest}</span></div>
        <div class="mf-row"><span>STATUS</span><span style="color:#6EE7B7">${mf.status}</span></div>
        <div style="margin-top:3px;">
          <div style="display:flex;justify-content:space-between;font-size:9px;color:var(--text-muted)">
            <span>推進劑存量 (LOX-LH2 RESERVE)</span>
            <strong style="color:#FDE68A">${mf.propellantPct}%</strong>
          </div>
          <div class="fuel-gauge"><div class="fuel-gauge-fill" style="width:${mf.propellantPct}%"></div></div>
        </div>
      </div>
    </div>

    <div class="hud-card accent-p2">
      <div class="card-head">
        <span class="card-title">太空快遞定價模型 (切換地圖航線)</span>
      </div>
      <div class="seg-group" style="margin-bottom:6px;">
        <button class="seg-btn ${state.routeMode === 'all' ? 'active' : ''}" data-set-route="all">全航線顯示</button>
        <button class="seg-btn ${state.routeMode === 'priority' ? 'active' : ''}" data-set-route="priority">高能直線 (1天)</button>
        <button class="seg-btn ${state.routeMode === 'ballistic' ? 'active' : ''}" data-set-route="ballistic">彈道捕獲 (省油)</button>
      </div>
      <div class="card-body">
        <strong>• 高能直線 (Priority)：</strong>化學／核能推進 1 天內抵達，適用人員救援與緊急補給。<br/>
        <strong>• 彈道捕獲 (Economy)：</strong>沿長橢圓軌道借天體引力溫柔接住，以時間換空間、耗油極低，適用大宗原料預部署。
      </div>
    </div>

    <div class="hud-card">
      <div class="card-head">
        <span class="card-title">軌道不動產指南 (點擊鎖定目標)</span>
      </div>
      <div class="estate-grid">
        ${NODES.filter((n) => ['leo', 'geo', 'nrho', 'eml1', 'ohab', 'eml2', 'moon_south_pole'].includes(n.id))
          .map(
            (n) => `
          <div class="estate-row ${state.selectedNodeId === n.id ? 'active' : ''}" data-select-node="${n.id}">
            <div class="estate-row-top">
              <span>${n.name}</span>
              <span style="font-family:var(--font-mono);font-size:9px;color:${n.color}">階段${n.minPhase}+</span>
            </div>
            <div class="estate-row-sub">${n.usage}</div>
          </div>`
          )
          .join('')}
      </div>
    </div>
  `;
}

function bindPanelInteractions(container, state, actions) {
  const povBtn = container.querySelector('[data-action="toggle-pov"]');
  if (povBtn) {
    povBtn.addEventListener('click', () => actions.togglePOV());
  }

  const dockBtn = container.querySelector('[data-action="toggle-dock"]');
  if (dockBtn) {
    dockBtn.addEventListener('click', () => actions.toggleDock());
  }

  container.querySelectorAll('[data-slider]').forEach((input) => {
    input.addEventListener('input', (e) => {
      actions.updateSlider(input.dataset.slider, parseFloat(e.target.value));
    });
  });

  container.querySelectorAll('[data-infra]').forEach((row) => {
    row.addEventListener('click', () => {
      const lvl = parseInt(row.dataset.infra, 10);
      actions.toggleInfraLayer(lvl);
    });
  });

  container.querySelectorAll('[data-set-route]').forEach((btn) => {
    btn.addEventListener('click', () => actions.setRouteMode(btn.dataset.setRoute));
  });

  container.querySelectorAll('[data-select-node]').forEach((row) => {
    row.addEventListener('click', () => actions.selectNode(row.dataset.selectNode));
  });
}

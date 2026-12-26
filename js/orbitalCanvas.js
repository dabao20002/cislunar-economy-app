/* ==========================================================================
   CISLUNAR RAIL — 60fps Hybrid Tactical Orbital Canvas Engine
   Supports Portrait (vertical Earth→Moon) & Landscape (horizontal Earth→DeepSpace)
   ========================================================================== */

import { NODES, INFRA_LAYERS } from './data.js';

export class OrbitalCanvasEngine {
  constructor(canvas, getState, onSelectNode) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.getState = getState;
    this.onSelectNode = onSelectNode;

    this.width = 360;
    this.height = 420;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.time = 0;
    this.rafId = null;

    // Pre-generate crisp starfield
    this.stars = Array.from({ length: 130 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.3 + 0.3,
      phase: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 1.4
    }));

    // Cached screen coordinates for hit testing
    this.nodeScreenMap = new Map();

    this.bindEvents();
    this.resize();
    this.start();
  }

  bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      let best = null;
      let bestDist = 34;

      for (const [id, pos] of this.nodeScreenMap.entries()) {
        if (!pos.visible) continue;
        // Direct hit on label pill box
        if (pos.labelBox && x >= pos.labelBox.x1 && x <= pos.labelBox.x2 && y >= pos.labelBox.y1 && y <= pos.labelBox.y2) {
          best = id;
          break;
        }
        const d = Math.hypot(x - pos.x, y - pos.y);
        if (d < Math.max(pos.hitR, bestDist)) {
          bestDist = d;
          best = id;
        }
      }
      if (best) {
        this.onSelectNode(best);
      }
    });
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    this.width = rect.width;
    this.height = rect.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  start() {
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      this.time += dt;
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  getPos(node, isLandscape) {
    const padX = isLandscape ? 20 : 14;
    const padTop = 38;
    const padBot = 36;
    const usableW = this.width - padX * 2;
    const usableH = this.height - padTop - padBot;
    return {
      x: padX + (isLandscape ? node.lx : node.px) * usableW,
      y: padTop + (isLandscape ? node.ly : node.py) * usableH
    };
  }

  isNodeActive(node, activePhases) {
    if (node.minPhase === 1) return activePhases[1] || activePhases[2] || activePhases[3];
    if (node.minPhase === 2) return activePhases[2] || activePhases[3];
    if (node.minPhase === 3) return activePhases[3];
    return false;
  }

  render() {
    const ctx = this.ctx;
    const state = this.getState();
    const { activePhases, isLandscape, showGravityWell, showCommsSSA, showLabels, routeMode, selectedNodeId, activeInfraLayer } = state;
    const w = this.width;
    const h = this.height;
    const t = this.time;

    // 1. Deep Space Cosmic Gradient
    const bg = ctx.createRadialGradient(
      isLandscape ? w * 0.14 : w * 0.5,
      isLandscape ? h * 0.52 : h * 0.88,
      20,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.95
    );
    bg.addColorStop(0, '#0C1F42');
    bg.addColorStop(0.42, '#060F24');
    bg.addColorStop(1, '#02050D');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 2. Subtle Tactical Grid
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.055)';
    ctx.lineWidth = 1;
    const step = 36;
    for (let x = step; x < w; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = step; y < h; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.restore();

    // 3. Twinkling Starfield
    for (const s of this.stars) {
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.fillStyle = `rgba(210, 235, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Compute all node screen positions
    this.nodeScreenMap.clear();
    const posById = {};
    for (const node of NODES) {
      const p = this.getPos(node, isLandscape);
      const visible = this.isNodeActive(node, activePhases);
      posById[node.id] = p;
      this.nodeScreenMap.set(node.id, {
        x: p.x,
        y: p.y,
        hitR: Math.max(node.radius + 10, 22),
        visible
      });
    }

    const earth = posById.earth;
    const leo = posById.leo;
    const sso = posById.sso;
    const meo = posById.meo;
    const geo = posById.geo;
    const eml1 = posById.eml1;
    const ohab = posById.ohab;
    const nrho = posById.nrho;
    const moon = posById.moon_south_pole;
    const eml2 = posById.eml2;
    const deep = posById.deep_space;

    // 4. Gravity Well Depth Field Overlay (11.2 km/s Deep Well vs 2.38 km/s Shallow Dish)
    if (showGravityWell) {
      this.drawGravityWell(ctx, earth, true, t);
      this.drawGravityWell(ctx, moon, false, t);
    }

    // 5. Concentric Earth Orbital Shells (LEO innermost < MEO middle < GEO outermost)
    if (activePhases[1] || activePhases[2] || activePhases[3]) {
      const dLeo = Math.hypot(leo.x - earth.x, leo.y - earth.y);
      const dMeo = Math.hypot(meo.x - earth.x, meo.y - earth.y);
      const dGeo = Math.hypot(geo.x - earth.x, geo.y - earth.y);
      this.drawOrbitArc(ctx, earth, dLeo, 'rgba(56, 189, 248, 0.44)', [4, 4]);
      this.drawOrbitArc(ctx, earth, dMeo, 'rgba(96, 165, 250, 0.36)', [3, 5]);
      this.drawOrbitArc(ctx, earth, dGeo, 'rgba(56, 189, 248, 0.42)', [6, 4]);
    }

    // 6. NRHO Elliptical Halo Orbit & Uninterrupted Comms Cone (Phase 2 & 3)
    if (activePhases[2] || activePhases[3]) {
      this.drawNRHOOrbit(ctx, moon, nrho, earth, showCommsSSA, t);
      this.drawLagrangeBowl(ctx, eml1, '#F59E0B', t);
    }

    // 7. EML2 Bowl & SSA Radar Sweep (Phase 3)
    if (activePhases[3]) {
      this.drawLagrangeBowl(ctx, eml2, '#C084FC', t + 1.4);
      if (showCommsSSA) {
        this.drawSSARadar(ctx, eml1, 64, t);
      }
    }

    // ======================================================================
    // DYNAMIC ROUTES & CARGO FLOWS BY PHASE (OVERLAYABLE!)
    // ======================================================================

    // --- PHASE 1 ROUTES: Earth Deep-Well Supply, LEO↔GEO Demo Tug, Lunar Comms & South Pole Laser Demo ---
    if (activePhases[1]) {
      // Expensive Earth -> LEO launch climb (Red/Amber high cost)
      this.drawCurvedFlow(ctx, earth, leo, 0.14, '#F43F5E', 2.0, true, 3, 0.45, t, 'dash');
      // LEO <-> GEO Satellite Life-Extension Demo
      this.drawCurvedFlow(ctx, leo, geo, -0.22, '#38BDF8', 2.0, false, 2, 0.35, t, 'solid');
      // LEO -> SSO first propellant customers
      this.drawCurvedFlow(ctx, leo, sso, 0.25, '#7DD3FC', 1.4, true, 1, 0.32, t, 'dash');
      // Early lunar comms relay link (Earth -> Moon)
      this.drawCurvedFlow(ctx, geo, moon, -0.15, 'rgba(56, 189, 248, 0.55)', 1.2, true, 2, 0.28, t, 'dotted');
      // South Pole Laser Power Demo beam near Moon
      this.drawLaserDemo(ctx, moon, t);
    }

    // --- PHASE 2 ROUTES: Moon ISRU -> NRHO -> EML1 -> GEO Fuel Arbitrage + Priority vs Ballistic ---
    if (activePhases[2]) {
      // Lunar South Pole -> NRHO Propellant Lift (LOX/LH2 Amber stream)
      this.drawCurvedFlow(ctx, moon, nrho, -0.25, '#F59E0B', 2.4, false, 4, 0.68, t, 'solid');
      // NRHO -> EML1 Depot Supply
      this.drawCurvedFlow(ctx, nrho, eml1, -0.18, '#FBBF24', 2.2, false, 3, 0.52, t, 'solid');
      // EML1 -> GEO Reverse Lunar Fuel Delivery (replaces Earth fuel!)
      this.drawCurvedFlow(ctx, eml1, geo, -0.15, '#10B981', 2.3, false, 3, 0.58, t, 'solid');

      // Dual-Track Courier Routes between LEO and EML1/NRHO
      if (routeMode === 'all' || routeMode === 'priority') {
        // Priority Direct (High-Energy 1-Day Fast Freight)
        this.drawCurvedFlow(ctx, leo, eml1, -0.05, '#FB923C', 2.3, false, 3, 0.95, t, 'solid');
      }
      if (routeMode === 'all' || routeMode === 'ballistic') {
        // Ballistic Capture (Economy Low-ΔV Graceful S-Curve)
        this.drawBallisticCurve(ctx, leo, nrho, isLandscape, t);
      }

      // Mini Fuel Arbitrage Flywheel spinning around NRHO
      this.drawMiniFlywheel(ctx, nrho, t, activePhases[3] ? 2.4 : 1.3);
    }

    // --- PHASE 3 ROUTES: Orbital Heavy Industry, Habitat Ring, GEO SBSP, Interplanetary Railroad ---
    if (activePhases[3]) {
      // Heavy Bulk Material (Al / Glass / O2) Moon -> EML1 Orbital Shipyard & EML2 Customs
      this.drawCurvedFlow(ctx, moon, eml1, 0.24, '#C084FC', 2.6, false, 5, 0.44, t, 'solid');
      this.drawCurvedFlow(ctx, moon, eml2, -0.2, '#C084FC', 2.4, false, 4, 0.48, t, 'solid');
      this.drawCurvedFlow(ctx, eml1, eml2, -0.28, '#A855F7', 2.0, false, 3, 0.42, t, 'solid');

      // Scheduled Cislunar Milk Run Glowing Emerald Loop (LEO <-> EML1 <-> NRHO)
      this.drawCurvedFlow(ctx, leo, eml1, 0.22, '#10B981', 1.8, false, 4, 0.36, t, 'solid');

      // GEO Space-Based Solar Power beaming clean energy to Earth
      this.drawPowerBeam(ctx, geo, earth, '#10B981', t);

      // Rotating Orbital Habitat Ring + Solar Truss at EML1 Shipyard
      this.drawOrbitalHabitat(ctx, ohab, t);

      // Interplanetary Railroad radiating out of EML2 -> Mars / Asteroid Belt / Dyson Swarm
      this.drawInterplanetaryRailroad(ctx, eml2, deep, isLandscape, t);
    }

    // ======================================================================
    // DRAW CELESTIAL BODIES & ORBITAL STATIONS
    // ======================================================================
    this.drawEarth(ctx, earth, t);
    this.drawMoon(ctx, moon, activePhases, t);

    // Highlighted nodes from 5-Layer Infrastructure selection
    let highlightedSet = null;
    if (activeInfraLayer) {
      const layerObj = INFRA_LAYERS.find((l) => l.level === activeInfraLayer);
      if (layerObj) highlightedSet = new Set(layerObj.highlightNodes);
    }

    for (const node of NODES) {
      if (node.id === 'earth' || node.id === 'moon_south_pole' || node.id === 'ohab') {
        if (highlightedSet && highlightedSet.has(node.id) && this.isNodeActive(node, activePhases)) {
          this.drawInfraHighlight(ctx, posById[node.id], node.radius + 10, t);
        }
        continue;
      }
      const p = posById[node.id];
      const active = this.isNodeActive(node, activePhases);
      if (!active) continue;

      this.drawStationNode(ctx, node, p, activePhases, t);
      if (highlightedSet && highlightedSet.has(node.id)) {
        this.drawInfraHighlight(ctx, p, node.radius + 9, t);
      }
    }

    // ======================================================================
    // LABELS & HUD TARGET LOCK RETICLE
    // ======================================================================
    if (showLabels) {
      for (const node of NODES) {
        if (!this.isNodeActive(node, activePhases)) continue;
        this.drawNodeLabel(ctx, node, posById[node.id], isLandscape, selectedNodeId === node.id);
      }
    }

    // Draw HUD Targeting Reticle on Selected Node (homage to PPTX Slide 11!)
    if (selectedNodeId && posById[selectedNodeId]) {
      const selNode = NODES.find((n) => n.id === selectedNodeId);
      if (selNode && this.isNodeActive(selNode, activePhases)) {
        this.drawTargetReticle(ctx, posById[selectedNodeId], selNode.radius + 12, t);
      }
    }
  }

  /* ----------------------- Helper Drawing Routines ----------------------- */

  drawGravityWell(ctx, pos, isEarth, t) {
    ctx.save();
    const maxR = isEarth ? 112 : 40;
    const minR = isEarth ? 42 : 20;
    const rings = isEarth ? 5 : 2;
    const baseColor = isEarth ? '244, 63, 94' : '56, 189, 248';
    const grad = ctx.createRadialGradient(pos.x, pos.y, minR * 0.5, pos.x, pos.y, maxR);
    grad.addColorStop(0, `rgba(${baseColor}, ${isEarth ? 0.25 : 0.16})`);
    grad.addColorStop(1, `rgba(${baseColor}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, maxR, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 1; i <= rings; i++) {
      const pulse = ((t * 0.35 + i / rings) % 1);
      const r = minR + pulse * (maxR - minR);
      ctx.strokeStyle = `rgba(${baseColor}, ${((1 - pulse) * (isEarth ? 0.34 : 0.22)).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawOrbitArc(ctx, center, radius, stroke, dash) {
    ctx.save();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawNRHOOrbit(ctx, moon, nrho, earth, showComms, t) {
    ctx.save();
    const dx = nrho.x - moon.x;
    const dy = nrho.y - moon.y;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const cx = moon.x + dx * 0.42;
    const cy = moon.y + dy * 0.42;

    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.ellipse(0, 0, dist * 0.72, dist * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Uninterrupted Earth-NRHO Comms Cone
    if (showComms) {
      ctx.save();
      const grad = ctx.createLinearGradient(nrho.x, nrho.y, earth.x, earth.y);
      grad.addColorStop(0, 'rgba(16, 185, 129, 0.25)');
      grad.addColorStop(1, 'rgba(16, 185, 129, 0.02)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2, 5]);
      ctx.lineDashOffset = -t * 22;
      ctx.beginPath();
      ctx.moveTo(nrho.x, nrho.y);
      ctx.lineTo(earth.x, earth.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawLagrangeBowl(ctx, pos, color, t) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.26 + 0.12 * Math.sin(t * 2.2);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, 24, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, 16, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawSSARadar(ctx, center, radius, t) {
    ctx.save();
    const ang = t * 1.1;
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.20)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(center.x, center.y);
    ctx.arc(center.x, center.y, radius, ang, ang + 0.55);
    ctx.closePath();
    ctx.fillStyle = 'rgba(16, 185, 129, 0.09)';
    ctx.fill();
    ctx.restore();
  }

  drawCurvedFlow(ctx, a, b, bend, color, width, dashed, particles, speed, t, style) {
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const cpx = mx - dy * bend;
    const cpy = my + dx * bend;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = style === 'dotted' ? 0.55 : 0.72;
    ctx.lineWidth = width;
    if (dashed || style === 'dash') ctx.setLineDash([6, 5]);
    if (style === 'dotted') ctx.setLineDash([2, 5]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(cpx, cpy, b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Moving Cargo / Propellant Shuttles along curve
    for (let i = 0; i < particles; i++) {
      const u = (t * speed + i / particles) % 1;
      const inv = 1 - u;
      const px = inv * inv * a.x + 2 * inv * u * cpx + u * u * b.x;
      const py = inv * inv * a.y + 2 * inv * u * cpy + u * u * b.y;

      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff';
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(px, py, width + 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawBallisticCurve(ctx, leo, nrho, isLandscape, t) {
    const cp1 = isLandscape
      ? { x: leo.x + (nrho.x - leo.x) * 0.28, y: this.height * 0.90 }
      : { x: this.width * 0.08, y: leo.y - (leo.y - nrho.y) * 0.35 };
    const cp2 = isLandscape
      ? { x: leo.x + (nrho.x - leo.x) * 0.85, y: this.height * 0.84 }
      : { x: this.width * 0.14, y: nrho.y + 18 };

    ctx.save();
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.78)';
    ctx.lineWidth = 1.9;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(leo.x, leo.y);
    ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, nrho.x, nrho.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Slow low-energy bulk freighter dots
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.16 + i / 3) % 1;
      const inv = 1 - u;
      const px = inv ** 3 * leo.x + 3 * inv ** 2 * u * cp1.x + 3 * inv * u ** 2 * cp2.x + u ** 3 * nrho.x;
      const py = inv ** 3 * leo.y + 3 * inv ** 2 * u * cp1.y + 3 * inv * u ** 2 * cp2.y + u ** 3 * nrho.y;
      ctx.fillStyle = '#5EEAD4';
      ctx.shadowColor = '#14B8A6';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawLaserDemo(ctx, moon, t) {
    ctx.save();
    const ox = moon.x - 16;
    const oy = moon.y - 16;
    const tx = moon.x + 4;
    const ty = moon.y + 10;
    ctx.strokeStyle = `rgba(56, 189, 248, ${(0.45 + 0.45 * Math.sin(t * 7)).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.restore();
  }

  drawMiniFlywheel(ctx, center, t, mult) {
    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.rotate(t * mult);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const a0 = (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(0, 0, 21, a0, a0 + 1.3);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawPowerBeam(ctx, geo, earth, color, t) {
    ctx.save();
    const alpha = 0.22 + 0.16 * Math.sin(t * 5);
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(geo.x, geo.y);
    ctx.lineTo(earth.x, earth.y);
    ctx.stroke();

    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 6]);
    ctx.lineDashOffset = -t * 36;
    ctx.beginPath();
    ctx.moveTo(geo.x, geo.y);
    ctx.lineTo(earth.x, earth.y);
    ctx.stroke();
    ctx.restore();
  }

  drawOrbitalHabitat(ctx, pos, t) {
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(t * 0.65);

    // Rotating O'Neill / Habitat Ring
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.stroke();
    // Spokes
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
      ctx.stroke();
    }
    // Solar Truss wing
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-20, -2.5, 8, 5);
    ctx.strokeRect(12, -2.5, 8, 5);
    ctx.restore();
  }

  drawInterplanetaryRailroad(ctx, eml2, deep, isLandscape, t) {
    ctx.save();
    const targets = isLandscape
      ? [
          { x: this.width - 18, y: Math.max(48, eml2.y - 68), label: '火星 MARS', lx: this.width - 36, ly: Math.max(44, eml2.y - 76) },
          { x: this.width - 12, y: eml2.y - 4, label: '小行星帶', lx: this.width - 26, ly: eml2.y - 16 },
          { x: deep.x, y: deep.y, label: '戴森雲', lx: Math.min(this.width - 24, deep.x + 2), ly: deep.y - 19 }
        ]
      : [
          { x: this.width * 0.16, y: 74, label: '火星', lx: this.width * 0.16, ly: 62 },
          { x: this.width * 0.84, y: 60, label: '小行星帶', lx: this.width * 0.72, ly: 50 },
          { x: this.width * 0.88, y: 126, label: '戴森雲', lx: this.width * 0.88, ly: 114 }
        ];

    for (const trg of targets) {
      const grad = ctx.createLinearGradient(eml2.x, eml2.y, trg.x, trg.y);
      grad.addColorStop(0, 'rgba(192, 132, 252, 0.85)');
      grad.addColorStop(1, 'rgba(16, 185, 129, 0.75)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(eml2.x, eml2.y);
      ctx.lineTo(trg.x, trg.y);
      ctx.stroke();

      // Outbound deep-space freighter pulse
      const u = (t * 0.32 + trg.x * 0.01) % 1;
      const px = eml2.x + (trg.x - eml2.x) * u;
      const py = eml2.y + (trg.y - eml2.y) * u;
      ctx.fillStyle = '#6EE7B7';
      ctx.shadowColor = '#10B981';
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.arc(px, py, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Clean dark pill backdrop behind destination label
      ctx.font = '600 9px "Noto Sans TC", sans-serif';
      const tw = ctx.measureText(trg.label).width;
      ctx.fillStyle = 'rgba(4, 10, 22, 0.82)';
      ctx.beginPath();
      ctx.roundRect(trg.lx - tw / 2 - 4, trg.ly - 7, tw + 8, 13, 3);
      ctx.fill();

      ctx.fillStyle = '#A7F3D0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(trg.label, trg.lx, trg.ly);
    }
    ctx.restore();
  }

  drawEarth(ctx, pos, t) {
    ctx.save();
    const R = 42;
    // Atmosphere Halo
    const halo = ctx.createRadialGradient(pos.x, pos.y, R * 0.72, pos.x, pos.y, R + 18);
    halo.addColorStop(0, 'rgba(56, 189, 248, 0.58)');
    halo.addColorStop(0.55, 'rgba(56, 189, 248, 0.18)');
    halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, R + 18, 0, Math.PI * 2);
    ctx.fill();

    // Sphere
    const sphere = ctx.createRadialGradient(pos.x - 14, pos.y - 14, 6, pos.x, pos.y, R);
    sphere.addColorStop(0, '#60A5FA');
    sphere.addColorStop(0.55, '#1D4ED8');
    sphere.addColorStop(1, '#09183D');
    ctx.fillStyle = sphere;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, R, 0, Math.PI * 2);
    ctx.fill();

    // Clip stylized continents & latitude/longitude lines inside Earth sphere
    ctx.save();
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, R, 0, Math.PI * 2);
    ctx.clip();

    const drift = Math.sin(t * 0.2) * 5;
    ctx.fillStyle = 'rgba(52, 211, 153, 0.36)';
    ctx.beginPath();
    ctx.ellipse(pos.x - 13 + drift, pos.y - 11, 14, 9, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(pos.x + 14 + drift * 0.8, pos.y + 8, 12, 10, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(pos.x - 4 + drift * 0.6, pos.y + 20, 11, 6, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Cloud wisp & latitude arc
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, R, R * 0.36, -0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, R * 0.42, R, -0.22, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle night terminator shadow on right/bottom-right
    const shade = ctx.createRadialGradient(pos.x - 16, pos.y - 16, R * 0.3, pos.x + 10, pos.y + 10, R * 1.15);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(2, 6, 20, 0.48)');
    ctx.fillStyle = shade;
    ctx.fillRect(pos.x - R, pos.y - R, R * 2, R * 2);
    ctx.restore();

    // Crisp blue atmospheric rim
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.62)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawMoon(ctx, pos, activePhases, t) {
    ctx.save();
    const R = 19.5;
    // Subtle lunar glow
    const glow = ctx.createRadialGradient(pos.x, pos.y, 12, pos.x, pos.y, 31);
    glow.addColorStop(0, activePhases[2] || activePhases[3] ? 'rgba(245, 158, 11, 0.36)' : 'rgba(226, 232, 240, 0.24)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 31, 0, Math.PI * 2);
    ctx.fill();

    // Lunar sphere
    const g = ctx.createRadialGradient(pos.x - 5, pos.y - 5, 2.5, pos.x, pos.y, R);
    g.addColorStop(0, '#F1F5F9');
    g.addColorStop(0.65, '#94A3B8');
    g.addColorStop(1, '#475569');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, R, 0, Math.PI * 2);
    ctx.fill();

    // Craters
    ctx.fillStyle = 'rgba(51, 65, 85, 0.38)';
    ctx.beginPath(); ctx.arc(pos.x - 6, pos.y - 4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(pos.x + 5, pos.y - 5, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(pos.x - 2, pos.y + 5, 4.5, 0, Math.PI * 2); ctx.fill();

    // South Pole ISRU Ice Mine Glow (Phase 2 & 3)
    if (activePhases[2] || activePhases[3]) {
      const pulse = 3.5 + 2.2 * Math.sin(t * 4);
      ctx.fillStyle = activePhases[3] ? '#C084FC' : '#F59E0B';
      ctx.shadowColor = activePhases[3] ? '#C084FC' : '#F59E0B';
      ctx.shadowBlur = 11;
      ctx.beginPath();
      ctx.arc(pos.x + 2, pos.y + 13, pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawStationNode(ctx, node, pos, activePhases, t) {
    ctx.save();
    let color = node.color;
    if (node.id === 'geo' && activePhases[3]) color = '#10B981'; // GEO SBSP active
    if (node.id === 'eml1' && activePhases[3]) color = '#C084FC';

    // Outer pulse ring
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.38 + 0.25 * Math.sin(t * 3 + pos.x);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, node.radius + 3, 0, Math.PI * 2);
    ctx.stroke();

    // Station hexagon core
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#071327';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const rx = pos.x + Math.cos(a) * node.radius;
      const ry = pos.y + Math.sin(a) * node.radius;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner core dot
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Phase 1 GEO refuel alert badge
    if (node.id === 'geo' && activePhases[1] && !activePhases[2]) {
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(pos.x + 8, pos.y - 8, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawInfraHighlight(ctx, pos, r, t) {
    ctx.save();
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([5, 3]);
    ctx.lineDashOffset = -t * 18;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r + 4 * Math.sin(t * 4), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawNodeLabel(ctx, node, pos, isLandscape, isSelected) {
    ctx.save();
    ctx.font = `${isSelected ? '700' : '600'} 10px "JetBrains Mono", "Noto Sans TC", sans-serif`;
    const text = node.short;
    const tw = ctx.measureText(text).width;
    const ox = pos.x;
    // Keep EARTH label cleanly inside/near lower rim in portrait; place OHAB neatly above its ring
    const oy =
      node.id === 'earth' && !isLandscape
        ? Math.min(this.height - 16, pos.y + node.radius + 10)
        : node.id === 'ohab'
        ? pos.y - node.radius - 10
        : pos.y + node.radius + 13;

    ctx.fillStyle = isSelected ? 'rgba(56, 189, 248, 0.28)' : 'rgba(5, 11, 24, 0.78)';
    ctx.strokeStyle = isSelected ? '#38BDF8' : 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(ox - tw / 2 - 5, oy - 9, tw + 10, 14, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isSelected ? '#FFFFFF' : '#CBD5E1';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, ox, oy - 2);
    ctx.restore();

    // Store label pill hit-box so tapping the text label itself selects the node
    const entry = this.nodeScreenMap.get(node.id);
    if (entry) {
      entry.labelBox = {
        x1: ox - tw / 2 - 7,
        x2: ox + tw / 2 + 7,
        y1: oy - 11,
        y2: oy + 7
      };
    }
  }

  drawTargetReticle(ctx, pos, r, t) {
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(t * 0.45);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.6;
    const seg = 0.55;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, a - seg / 2, a + seg / 2);
      ctx.stroke();
      // Crosshair tick
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
      ctx.lineTo(Math.cos(a) * (r + 4), Math.sin(a) * (r + 4));
      ctx.stroke();
    }
    ctx.restore();
  }
}

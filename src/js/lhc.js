/**
 * SubAtomic — src/js/lhc.js
 * LHC ring simulation: beam injection, collision detection, splash effects.
 */

/** @type {HTMLCanvasElement|null} */
let lhcCanvas = null;
/** @type {CanvasRenderingContext2D|null} */
let lhcCtx = null;

let lhcRunning       = false;
let lhcAnimId        = null;
let beam1            = 'proton';
let beam2            = 'proton';
let lhcSimParticles  = [];
let lhcSplashes      = [];
let lhcCollisionCount = 0;
let lhcParticleCount  = 0;
let lhcTime           = 0;

const BEAM_COLORS = {
  proton:     '#60a5fa',
  lead:       '#f97316',
  electron:   '#22d3ee',
  antiproton: '#fb7185',
};

// ── Init ──────────────────────────────────────────────────────────────────────

function initLHCCanvas() {
  lhcCanvas = document.getElementById('lhcCanvas');
  const wrap = document.getElementById('lhc-canvas-wrap');
  lhcCanvas.width  = wrap.clientWidth;
  lhcCanvas.height = wrap.clientHeight;
  lhcCtx = lhcCanvas.getContext('2d');
  drawLHCBackground();
}

// ── Background ────────────────────────────────────────────────────────────────

function drawLHCBackground() {
  if (!lhcCtx) return;
  const W = lhcCanvas.width, H = lhcCanvas.height;
  const cx = W / 2, cy = H / 2;
  const r  = Math.min(W, H) * 0.38;

  lhcCtx.fillStyle = '#07090f';
  lhcCtx.fillRect(0, 0, W, H);

  // Tunnel ring (thick outer, inner border)
  [
    { lw: 26, style: 'rgba(26,37,53,0.85)' },
    { lw: 22, style: 'rgba(14,20,30,1)'    },
    { lw:  1, style: 'rgba(36,48,64,0.35)' },
  ].forEach(({ lw, style }) => {
    lhcCtx.beginPath();
    lhcCtx.arc(cx, cy, r, 0, Math.PI * 2);
    lhcCtx.strokeStyle = style;
    lhcCtx.lineWidth   = lw;
    lhcCtx.stroke();
  });

  // Interaction point labels (ATLAS, CMS, ALICE, LHCb)
  const detectors = [
    { name: 'ATLAS', angle: Math.PI * 0.25 },
    { name: 'CMS',   angle: Math.PI * 1.25 },
    { name: 'ALICE', angle: Math.PI * 0.75 },
    { name: 'LHCb',  angle: Math.PI * 1.75 },
  ];
  detectors.forEach(det => {
    const lx = cx + (r + 38) * Math.cos(det.angle);
    const ly = cy + (r + 38) * Math.sin(det.angle);
    lhcCtx.fillStyle     = 'rgba(74,96,128,0.75)';
    lhcCtx.font          = 'bold 9px "Syne",sans-serif';
    lhcCtx.textAlign     = 'center';
    lhcCtx.textBaseline  = 'middle';
    lhcCtx.fillText(det.name, lx, ly);

    const mx = cx + r * Math.cos(det.angle);
    const my = cy + r * Math.sin(det.angle);
    lhcCtx.beginPath(); lhcCtx.arc(mx, my, 4, 0, Math.PI * 2);
    lhcCtx.fillStyle = 'rgba(74,96,128,0.45)'; lhcCtx.fill();
  });

  // Centre text
  lhcCtx.fillStyle    = 'rgba(36,48,64,0.65)';
  lhcCtx.font         = 'bold 11px "Syne",sans-serif';
  lhcCtx.textAlign    = 'center';
  lhcCtx.textBaseline = 'middle';
  lhcCtx.fillText('LHC — 27 km', cx, cy - 10);
  lhcCtx.font         = '9px "Inconsolata",monospace';
  lhcCtx.fillStyle    = 'rgba(36,48,64,0.45)';
  lhcCtx.fillText('CERN, Cenevre', cx, cy + 8);
}

// ── Particles & Splashes ──────────────────────────────────────────────────────

class LHCParticle {
  constructor(angle, dir, color) {
    const W = lhcCanvas.width, H = lhcCanvas.height;
    this.cx    = W / 2;
    this.cy    = H / 2;
    this.ring  = Math.min(W, H) * 0.38;
    this.angle = angle;
    this.dir   = dir;       // +1 clockwise, -1 counter-clockwise
    this.color = color;
    this.speed = 0;
    this.r     = 2.5;
    this.alpha = 1;
    this.active = true;
    this.trail  = [];
  }

  get x() { return this.cx + this.ring * Math.cos(this.angle); }
  get y() { return this.cy + this.ring * Math.sin(this.angle); }

  update() {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 28) this.trail.shift();
    this.angle += this.speed;
  }

  draw(ctx) {
    ctx.save();
    // Trail
    for (let i = 0; i < this.trail.length - 1; i++) {
      ctx.beginPath();
      ctx.moveTo(this.trail[i].x, this.trail[i].y);
      ctx.lineTo(this.trail[i + 1].x, this.trail[i + 1].y);
      ctx.strokeStyle = this.color;
      ctx.globalAlpha = (i / this.trail.length) * 0.35 * this.alpha;
      ctx.lineWidth   = this.r * 0.8;
      ctx.stroke();
    }
    // Glow
    const grd = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.r * 4);
    grd.addColorStop(0, this.color + '55');
    grd.addColorStop(1, 'transparent');
    ctx.beginPath(); ctx.arc(this.x, this.y, this.r * 4, 0, Math.PI * 2);
    ctx.fillStyle = grd; ctx.globalAlpha = this.alpha * 0.7; ctx.fill();
    // Dot
    ctx.beginPath(); ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.fillStyle = this.color; ctx.globalAlpha = this.alpha; ctx.fill();
    ctx.restore();
  }
}

class Splash {
  constructor(x, y, energy) {
    this.x = x; this.y = y;
    this.age    = 0;
    this.maxAge = 55;
    this.jets   = [];
    const count = 8 + Math.floor(energy * 1.4);
    const jetColors = ['#f97316', '#22d3ee', '#a78bfa', '#fbbf24', '#fb7185'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd   = 1 + Math.random() * 3 * energy;
      this.jets.push({
        angle, spd,
        color: jetColors[Math.floor(Math.random() * jetColors.length)],
        x, y,
      });
    }
  }

  update() {
    this.age++;
    this.jets.forEach(j => {
      j.x += Math.cos(j.angle) * j.spd;
      j.y += Math.sin(j.angle) * j.spd;
    });
  }

  draw(ctx) {
    const a = 1 - this.age / this.maxAge;
    ctx.save();
    ctx.globalAlpha = a;
    this.jets.forEach(j => {
      ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(j.x, j.y);
      ctx.strokeStyle = j.color; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.beginPath(); ctx.arc(j.x, j.y, 1.4, 0, Math.PI * 2);
      ctx.fillStyle = j.color; ctx.fill();
    });
    // Ring flash
    ctx.beginPath(); ctx.arc(this.x, this.y, this.age * 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
  }
}

// ── Controls ──────────────────────────────────────────────────────────────────

function setBeam(num, type, el) {
  if (num === 1) beam1 = type;
  else           beam2 = type;
  el.closest('.beam-select').querySelectorAll('.beam-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  updateExpected();
}

function updateEnergy() {
  const v = parseFloat(document.getElementById('energySlider').value);
  document.getElementById('energyLabel').textContent = v + ' TeV';
  document.getElementById('lhcEnergy').textContent   = v;
  updateExpected();
}

function updateFocus() {
  const labels = ['Çok Zayıf', 'Zayıf', 'Normal', 'Güçlü', 'Çok Güçlü'];
  document.getElementById('focusLabel').textContent =
    labels[document.getElementById('focusSlider').value - 1];
}

function updateExpected() {
  const e  = parseFloat(document.getElementById('energySlider').value);
  const el = document.getElementById('expectedProcesses');
  let html = '';
  if (e >= 1.8) html += `<div style="color:var(--c-quark)">• W/Z bozon üretimi</div>`;
  if (e >= 2.0) html += `<div style="color:var(--c-lepton)">• Top kuark çifti (tt̄)</div>`;
  if (e >= 5.0 && beam1 === 'proton' && beam2 === 'proton')
                html += `<div style="color:var(--c-scalar)">• Higgs üretimi (ggH)</div>`;
  if (e >= 10)  html += `<div style="color:var(--c-gauge)">• Yüksek-pT jet üretimi</div>`;
  if (beam1 === 'lead' || beam2 === 'lead')
                html += `<div style="color:var(--c-hadron)">• Quark–Gluon Plazması (QGP)</div>`;
  if (beam2 === 'antiproton')
                html += `<div style="color:var(--c-anti)">• Proton-antiproton yok oluşu</div>`;
  el.innerHTML = html || '<div style="color:var(--dim)">Enerjiyi artırın</div>';
}

// ── Fire / Stop ───────────────────────────────────────────────────────────────

function fireLHC() {
  if (lhcRunning) return;
  lhcRunning      = true;
  lhcCollisionCount = 0;
  lhcParticleCount  = 0;
  lhcTime           = 0;
  lhcSimParticles   = [];
  lhcSplashes       = [];

  document.getElementById('fireBtn').style.display = 'none';
  document.getElementById('stopBtn').style.display = 'block';
  document.getElementById('lhcCollisions').textContent = 0;

  const energy = parseFloat(document.getElementById('energySlider').value);
  const count  = parseInt(document.getElementById('countSlider').value);
  const c1 = BEAM_COLORS[beam1] || '#60a5fa';
  const c2 = BEAM_COLORS[beam2] || '#fb7185';

  _spawnBeam(count, +1, c1, energy);
  _spawnBeam(count, -1, c2, energy);

  addLHCLog('Demetler enjekte edildi', 'info');
  addLHCLog(`${count * 2} parçacık — ${energy} TeV / demet`, 'info');

  lhcParticleCount = count * 2;
  document.getElementById('lhcParticles').textContent = lhcParticleCount;

  _lhcLoop();
}

function _spawnBeam(count, dir, color, energy) {
  for (let i = 0; i < count; i++) {
    const p = new LHCParticle(Math.random() * Math.PI * 2, dir, color);
    p.speed = 0.015 * dir * (energy / 7);
    lhcSimParticles.push(p);
  }
}

function stopLHC() {
  lhcRunning = false;
  cancelAnimationFrame(lhcAnimId);
  document.getElementById('fireBtn').style.display = 'block';
  document.getElementById('stopBtn').style.display = 'none';
  lhcSimParticles = []; lhcSplashes = [];
  addLHCLog('Demet durduruldu', 'info');
  drawLHCBackground();
}

// ── Animation loop ────────────────────────────────────────────────────────────

function _lhcLoop() {
  if (!lhcRunning) { drawLHCBackground(); return; }
  lhcTime++;

  const energy = parseFloat(document.getElementById('energySlider').value);

  drawLHCBackground();

  // Update & draw particles
  lhcSimParticles.forEach(p => { if (p.active) { p.update(); p.draw(lhcCtx); } });

  // Splashes
  lhcSplashes = lhcSplashes.filter(s => s.age < s.maxAge);
  lhcSplashes.forEach(s => { s.update(); s.draw(lhcCtx); });

  // Collision detection (every 8 frames for performance)
  if (lhcTime % 8 === 0) {
    const cw  = lhcSimParticles.filter(p => p.active && p.dir === +1);
    const ccw = lhcSimParticles.filter(p => p.active && p.dir === -1);

    cw.forEach(a => {
      ccw.forEach(b => {
        const dx = a.x - b.x, dy = a.y - b.y;
        if (dx * dx + dy * dy < 16 * 16) {
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          lhcSplashes.push(new Splash(mx, my, energy / 6));
          a.active = false; b.active = false;
          lhcCollisionCount++;
          lhcParticleCount = Math.max(0, lhcParticleCount - 2);
          document.getElementById('lhcCollisions').textContent = lhcCollisionCount;
          document.getElementById('lhcParticles').textContent  = lhcParticleCount;
          _logCollisionEvent(energy);
        }
      });
    });
  }

  // Periodically respawn to keep simulation lively
  if (lhcTime % 90 === 0 && lhcRunning) {
    const c1 = BEAM_COLORS[beam1] || '#60a5fa';
    const c2 = BEAM_COLORS[beam2] || '#fb7185';
    _spawnBeam(2, +1, c1, energy);
    _spawnBeam(2, -1, c2, energy);
    lhcParticleCount += 4;
    document.getElementById('lhcParticles').textContent = lhcParticleCount;
  }

  lhcAnimId = requestAnimationFrame(_lhcLoop);
}

// ── Collision event logger ────────────────────────────────────────────────────

function _logCollisionEvent(energy) {
  const roll = Math.random();
  if (energy >= 5 && beam1 === 'proton' && beam2 === 'proton' && roll < 0.04) {
    addLHCLog(`H⁰ aday! √s=${(energy * 2).toFixed(1)} TeV — Higgs bozunması izleniyor`, 'higgs');
  } else if (energy >= 1.8 && roll < 0.12) {
    const bosons = ['W⁺', 'W⁻', 'Z⁰'];
    addLHCLog(`${bosons[Math.floor(Math.random() * bosons.length)]} üretimi tespit edildi`, 'collision');
  } else if (energy >= 2 && roll < 0.06) {
    addLHCLog('tt̄ çifti üretimi (top kuark)', 'decay');
  } else {
    const procs = ['Elastik saçılma', 'Jet üretimi', 'Difraksiyon', 'Derin inelastik saçılma'];
    addLHCLog(procs[Math.floor(Math.random() * procs.length)], 'collision');
  }
}

// ── Log helper ────────────────────────────────────────────────────────────────

function addLHCLog(msg, type) {
  const wrap = document.getElementById('logWrap');
  const d    = new Date();
  const ts   = `${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
  const el   = document.createElement('div');
  el.className = `log-line ${type}`;
  el.innerHTML = `<span class="log-time">[${ts}]</span> <span class="log-msg ${type}">${msg}</span>`;
  wrap.prepend(el);
  if (wrap.children.length > 60) wrap.removeChild(wrap.lastChild);
}

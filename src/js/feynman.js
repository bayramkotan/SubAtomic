/**
 * SubAtomic — src/js/feynman.js
 * Feynman diagram list, canvas renderer, and detail panel.
 */

/** @type {HTMLCanvasElement|null} */
let feynCanvas = null;
/** @type {CanvasRenderingContext2D|null} */
let feynCtx = null;
/** @type {object|null} */
let selectedFeyn = null;

/** Resolve a CSS variable string (e.g. 'var(--c-quark)') to a hex/rgb color. */
function resolveColor(cssVar) {
  if (!cssVar.startsWith('var(')) return cssVar;
  const prop = cssVar.slice(4, -1).trim();
  return getComputedStyle(document.documentElement).getPropertyValue(prop).trim() || '#888';
}

// ── Canvas init ───────────────────────────────────────────────────────────────

function initFeynCanvas() {
  feynCanvas = document.getElementById('feynCanvas');
  const wrap  = document.getElementById('feyn-canvas-wrap');
  feynCanvas.width  = wrap.clientWidth;
  feynCanvas.height = wrap.clientHeight;
  feynCtx = feynCanvas.getContext('2d');
  if (selectedFeyn) drawFeynman(selectedFeyn);
}

// ── List ──────────────────────────────────────────────────────────────────────

function buildFeynList() {
  const list = document.getElementById('feynList');
  list.innerHTML = '';
  FEYNMAN_DIAGRAMS.forEach(d => {
    const el = document.createElement('div');
    el.className = 'feyn-item';
    el.id = 'fitem-' + d.id;
    el.innerHTML = `
      <div class="feyn-item-name">${d.name}</div>
      <div class="feyn-item-cat">${d.cat}</div>
      <div class="feyn-item-eq">${d.eq}</div>
    `;
    el.addEventListener('click', () => selectFeynman(d, el));
    list.appendChild(el);
  });
}

function selectFeynman(d, el) {
  document.querySelectorAll('.feyn-item').forEach(i => i.classList.remove('active'));
  el.classList.add('active');
  selectedFeyn = d;
  document.getElementById('feynEmpty').style.display = 'none';
  feynCanvas.style.display = 'block';
  if (!feynCtx) initFeynCanvas();
  drawFeynman(d);
  updateFeynInfo(d);
}

// ── Drawing ───────────────────────────────────────────────────────────────────

function drawFeynman(d) {
  const W = feynCanvas.width, H = feynCanvas.height;
  const ctx = feynCtx;
  ctx.clearRect(0, 0, W, H);

  // Background
  ctx.fillStyle = '#07090f';
  ctx.fillRect(0, 0, W, H);

  // Dot grid
  ctx.fillStyle = 'rgba(26,37,53,0.5)';
  for (let x = 40; x < W; x += 40) {
    for (let y = 40; y < H; y += 40) {
      ctx.beginPath(); ctx.arc(x, y, 1, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Map vertex positions (index 0 is null/unused sentinel)
  const pts = d.vertexPoints.map(v =>
    v ? { x: v.x * W * 0.8 + W * 0.1, y: v.y * H * 0.8 + H * 0.1 } : null
  );

  // Draw edges
  d.edges.forEach(e => {
    const from = pts[e.from];
    const to   = pts[e.to];
    if (!from || !to) return;
    drawFeynLine(ctx, from, to, e.type, e.label, e.arrow, e.anti);
  });

  // Draw vertex dots
  pts.forEach(pt => {
    if (!pt) return;
    const grd = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 18);
    grd.addColorStop(0, 'rgba(251,191,36,0.35)');
    grd.addColorStop(1, 'transparent');
    ctx.beginPath(); ctx.arc(pt.x, pt.y, 18, 0, Math.PI * 2);
    ctx.fillStyle = grd; ctx.fill();

    ctx.beginPath(); ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle   = '#fbbf24'; ctx.fill();
    ctx.strokeStyle = 'rgba(251,191,36,0.4)';
    ctx.lineWidth   = 2; ctx.stroke();
  });
}

/** Draw a single propagator line between two canvas points. */
function drawFeynLine(ctx, from, to, type, label, arrow, anti) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = dx / len, ny = dy / len;  // unit vector along line
  const px = -ny, py = nx;             // perpendicular unit vector

  ctx.save();
  ctx.lineWidth = 1.8;

  switch (type) {
    case 'fermion': {
      const color = anti ? resolveColor('var(--c-anti)') : resolveColor('var(--c-lepton)');
      ctx.strokeStyle = color;
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
      if (arrow) {
        const mx = (from.x + to.x) / 2, my = (from.y + to.y) / 2;
        _drawArrow(ctx, mx, my, nx, ny, color, anti);
      }
      break;
    }
    case 'photon':
    case 'boson':
      _drawWiggly(ctx, from, to, 8, resolveColor('var(--c-gauge)'));
      break;
    case 'gluon':
      _drawWiggly(ctx, from, to, 6, resolveColor('var(--c-quark)'), true);
      break;
    case 'wboson':
    case 'zboson':
      _drawWiggly(ctx, from, to, 8, resolveColor('var(--c-gauge)'));
      break;
    case 'scalar':
      ctx.strokeStyle = resolveColor('var(--c-scalar)');
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
      ctx.setLineDash([]);
      break;
  }

  // Label
  if (label) {
    const lx = (from.x + to.x) / 2 + py * 20;
    const ly = (from.y + to.y) / 2 + px * 20;
    ctx.fillStyle = '#c8e0ff';
    ctx.font = 'bold 11px "Inconsolata",monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.9;
    ctx.fillText(label, lx, ly);
  }
  ctx.restore();
}

function _drawArrow(ctx, x, y, nx, ny, color, flip) {
  const d = flip ? -1 : 1, size = 7;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + nx * size * d,       y + ny * size * d);
  ctx.lineTo(x - ny * size * 0.45,    y + nx * size * 0.45);
  ctx.lineTo(x + ny * size * 0.45,    y - nx * size * 0.45);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function _drawWiggly(ctx, from, to, amp, color, loops = false) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([]);
  const dx = to.x - from.x, dy = to.y - from.y;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = -dy / len, ny = dx / len;  // perpendicular
  const steps = 80;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const wave = loops
      ? Math.sign(Math.sin(t * Math.PI * 8)) * amp * Math.abs(Math.sin(t * Math.PI * 8))
      : Math.sin(t * Math.PI * 10) * amp;
    const px = from.x + t * dx + nx * wave;
    const py = from.y + t * dy + ny * wave;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

// ── Info panel ────────────────────────────────────────────────────────────────

function updateFeynInfo(d) {
  document.getElementById('feynDetail').innerHTML = `
    <div style="margin-bottom:14px">
      <div style="font-family:var(--font-display);font-weight:800;font-size:16px;margin-bottom:4px">${d.name}</div>
      <div style="font-size:9px;color:var(--dim);letter-spacing:2px;text-transform:uppercase;margin-bottom:10px">${d.cat} ETKİLEŞİMİ</div>
      <div style="font-family:var(--font-mono);font-size:12px;color:var(--accent);background:var(--bg2);padding:10px;border-radius:4px;border:1px solid var(--line2)">${d.eq}</div>
    </div>
    <div style="margin-bottom:14px">
      <div class="section-label">Bağlaşım Sabiti</div>
      <div class="coupling-value">${d.coupling}</div>
    </div>
    <div class="detail-fact" style="margin-top:12px">${d.desc}</div>
    <div style="margin-top:16px">
      <div class="section-label">Vertex Sayısı</div>
      <div class="vertex-count">${d.vertexPoints.filter(Boolean).length}</div>
      <div class="vertex-note">Her vertex bir etkileşim noktasıdır</div>
    </div>
  `;
}

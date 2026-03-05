/**
 * SubAtomic — src/js/decay.js
 * Decay chain list, tree canvas renderer, and steps panel.
 */

/** @type {HTMLCanvasElement|null} */
let decayCanvas = null;
/** @type {CanvasRenderingContext2D|null} */
let decayCtx = null;
/** @type {object|null} */
let selectedDecay = null;

// ── Canvas init ───────────────────────────────────────────────────────────────

function initDecayCanvas() {
  decayCanvas = document.getElementById('decayCanvas');
  const wrap   = document.getElementById('decay-canvas-wrap');
  decayCanvas.width  = wrap.clientWidth;
  decayCanvas.height = wrap.clientHeight;
  decayCtx = decayCanvas.getContext('2d');
}

// ── List ──────────────────────────────────────────────────────────────────────

function buildDecayList() {
  const list = document.getElementById('decayList');
  list.innerHTML = '';
  DECAY_CHAINS.forEach(d => {
    const el = document.createElement('div');
    el.className = 'decay-trigger';
    el.id = 'ditem-' + d.id;
    el.innerHTML = `
      <div class="decay-trigger-name" style="color:${d.color}">${d.sym} — ${d.name}</div>
      <div class="decay-trigger-hl">T₁/₂: ${d.halflife}</div>
    `;
    el.addEventListener('click', () => selectDecay(d, el));
    list.appendChild(el);
  });
}

function selectDecay(d, el) {
  document.querySelectorAll('.decay-trigger').forEach(i => i.classList.remove('active'));
  el.classList.add('active');
  selectedDecay = d;

  document.getElementById('decayEmpty').style.display = 'none';
  decayCanvas.style.display = 'block';
  if (!decayCtx) initDecayCanvas();

  drawDecayTree(d);
  updateDecaySteps(d);
}

// ── Tree Drawing ──────────────────────────────────────────────────────────────

function drawDecayTree(d) {
  const W = decayCanvas.width, H = decayCanvas.height;
  decayCtx.clearRect(0, 0, W, H);
  decayCtx.fillStyle = '#07090f';
  decayCtx.fillRect(0, 0, W, H);

  // Dot grid
  decayCtx.fillStyle = 'rgba(20,28,42,0.7)';
  for (let x = 30; x < W; x += 30) {
    for (let y = 30; y < H; y += 30) {
      decayCtx.beginPath(); decayCtx.arc(x, y, 1, 0, Math.PI * 2); decayCtx.fill();
    }
  }

  _drawNode(d.tree, W / 2, 70, W * 0.45, decayCtx, W, H);
}

/**
 * Recursively draw a decay node and its children.
 * @param {object} node   — tree node { node, color, children, note? }
 * @param {number} x      — center x
 * @param {number} y      — center y
 * @param {number} spread — horizontal spread for children
 * @param {CanvasRenderingContext2D} ctx
 */
function _drawNode(node, x, y, spread, ctx) {
  const r = 26;

  // Draw children first (so lines appear under circles)
  if (node.children && node.children.length > 0) {
    const childY = y + 120;
    const total  = node.children.length;
    node.children.forEach((child, i) => {
      const childX = total === 1
        ? x
        : x - spread / 2 + (spread / (total - 1)) * i;

      // Dashed line
      ctx.save();
      ctx.strokeStyle  = node.color;
      ctx.lineWidth    = 1.5;
      ctx.globalAlpha  = 0.45;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(x, y + r); ctx.lineTo(childX, childY - r); ctx.stroke();
      ctx.restore();

      // Arrow
      const adx = childX - x, ady = childY - y;
      const adl = Math.sqrt(adx * adx + ady * ady) || 1;
      const mx = x + adx * 0.65, my = y + ady * 0.65;
      ctx.save();
      ctx.fillStyle   = node.color;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.moveTo(mx + adx / adl * 6, my + ady / adl * 6);
      ctx.lineTo(mx - ady / adl * 3.5, my + adx / adl * 3.5);
      ctx.lineTo(mx + ady / adl * 3.5, my - adx / adl * 3.5);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      _drawNode(child, childX, childY, spread * 0.55, ctx);
    });
  }

  // Glow halo
  const grd = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
  grd.addColorStop(0, node.color + '33');
  grd.addColorStop(1, 'transparent');
  ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, Math.PI * 2);
  ctx.fillStyle = grd; ctx.fill();

  // Circle
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle   = 'var(--bg2, #0f1520)'; ctx.fill();
  ctx.strokeStyle = node.color;
  ctx.lineWidth   = 2; ctx.stroke();

  // Symbol text (auto-size)
  const fontSize = node.node.length > 5 ? 9 : node.node.length > 3 ? 11 : 14;
  ctx.fillStyle       = node.color;
  ctx.font            = `bold ${fontSize}px 'Syne',sans-serif`;
  ctx.textAlign       = 'center';
  ctx.textBaseline    = 'middle';
  ctx.globalAlpha     = 1;
  ctx.fillText(node.node, x, y);

  // Branching ratio note
  if (node.note) {
    ctx.fillStyle    = 'rgba(150,180,210,0.55)';
    ctx.font         = '8px "Inconsolata",monospace';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(node.note, x, y + r + 4);
  }
}

// ── Steps panel ───────────────────────────────────────────────────────────────

function updateDecaySteps(d) {
  const el = document.getElementById('decaySteps');

  let html = `
    <div style="font-family:var(--font-mono);font-size:11px;color:var(--dim);margin-bottom:8px">
      Yarı ömür: <span style="color:var(--white)">${d.halflife}</span>
    </div>
    <div style="height:1px;background:var(--line);margin-bottom:10px"></div>
  `;

  d.steps.forEach((s, i) => {
    html += `
      <div class="decay-step">
        <div class="ds-n">${i + 1}</div>
        <div style="flex:1">
          <div><span style="color:${d.color}">${s.from}</span> →</div>
          ${s.to.map(t => `<div style="padding-left:12px;color:var(--white);font-size:10px;line-height:1.7">${t}</div>`).join('')}
          <div class="ds-type">Tip: ${s.type}</div>
        </div>
      </div>
    `;
  });

  el.innerHTML = html;
}

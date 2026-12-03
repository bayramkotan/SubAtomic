/* Page 2 — Quark workshop: build hadrons, see colour confinement. */
(function () {
  const SA = window.SA; const core = SA.core;
  const QUARKS = ['u', 'd', 's', 'c', 'b', 't'];
  const PRESETS = [['p', ['u', 'u', 'd']], ['n', ['u', 'd', 'd']], ['pi+', ['u', 'anti_d']], ['K+', ['u', 'anti_s']], ['Lambda', ['u', 'd', 's']], ['Omega-', ['s', 's', 's']], ['J/psi', ['c', 'anti_c']], ['Pc', ['u', 'u', 'd', 'c', 'anti_c']]];
  const COL = [['#ff5d5d', 'r'], ['#5dff8f', 'g'], ['#5d9bff', 'b']];
  const ACOL = [['#5dffff', 'r̄'], ['#ff5dff', 'ḡ'], ['#ffd45d', 'b̄']];
  let slots = ['u', 'u', 'd'];
  let raf = 0; let canvas; let t0 = 0;

  function colours(q) {
    let qi = 0; let ai = 0; const out = [];
    const quarkCols = [];
    q.forEach((id) => { if (core.species.get(id).kind === 'quark') quarkCols.push(quarkCols.length % 3); });
    q.forEach((id) => {
      if (core.species.get(id).kind === 'quark') out.push(COL[qi++ % 3]);
      else out.push(ACOL[(quarkCols.length ? quarkCols[ai++ % quarkCols.length] : ai++) % 3]);
    });
    return out;
  }

  function verdict() {
    const r = core.hadronLookup(slots);
    const cn = core.colourNeutral(slots);
    const simple = SA.state.simple;
    let cls = 'no'; let head = ''; let body = '';
    if (r.status === 'empty') { head = SA.t('qw_empty'); body = SA.t('qw_empty_hint'); cls = ''; }
    else if (r.status === 'confined') { head = SA.t('qw_confined'); body = SA.rich(SA.t('qw_confined_' + r.reason)); }
    else if (r.status === 'known') { cls = 'ok'; head = SA.sp(r.hadron, SA.sym(r.hadron) + ' · ' + core.esc(SA.spName(r.hadron))); body = SA.rich(SA.L(r.note)); }
    else { cls = 'ok'; head = SA.t('qw_unlisted_' + r.kind); body = SA.rich(SA.t('qw_unlisted_body')); }
    const stats = r.status === 'empty' ? '' : `<div class="stat-row"><span>${SA.term('charge', SA.t('charge'))} <b>${core.frac(r.q3, 3).replace('+0', '0')}</b></span><span>${SA.term('baryon_number', 'B')} <b>${core.frac(r.b3, 3).replace('+0', '0')}</b></span><span>${SA.term('strangeness', 'S')} <b>${r.S}</b></span><span>${SA.term('colour', SA.t('colour'))} <b>${cn.neutral ? SA.t('white') : SA.t('coloured')}</b></span></div>`;
    return `<div class="verdict ${cls}"><b class="name">${head}</b><div>${body}</div>${stats}</div>`;
  }

  function view() {
    const tray = (list, anti) => list.map((q) => { const id = anti ? 'anti_' + q : q; const s = core.species.get(id);
      return `<button class="qbtn ${anti ? 'anti' : ''}" style="--c:var(--quark)" data-act="qadd" data-id="${id}" title="${core.esc(SA.spName(id))}">${core.scripts(s.sym)}<small>${SA.charge(s)}</small></button>`; }).join('');
    const sl = slots.map((id, i) => `<button class="slot" style="--c:var(--${core.species.get(id).kind === 'quark' ? 'quark' : 'lepton'});position:relative" data-act="qdel" data-i="${i}" title="${SA.t('remove')}">${core.scripts(core.species.get(id).sym)}</button>`).join('');
    const pre = PRESETS.map(([id, q]) => `<button class="chip" data-act="qpre" data-id="${id}">${SA.sym(id)}</button>`).join('');
    return `<section><div class="eyebrow">${SA.t('nav_quark')}</div><h1 class="page">${SA.t('qw_title')}</h1>
      <p class="lede">${SA.rich(SA.state.simple ? SA.t('qw_lede_simple') : SA.t('qw_lede'))}</p>
      <div class="grid2"><div class="stack"><div class="card"><canvas class="sim" id="qc" style="height:340px"></canvas>
        <div class="controls"><span class="muted">${SA.t('qw_canvas_hint')}</span></div></div>
        <div id="qverdict">${verdict()}</div></div>
      <div class="stack"><div class="card"><h2>${SA.t('qw_pick')}</h2><div class="quark-tray">${tray(QUARKS, false)}</div>
        <h2 style="margin-top:14px">${SA.term('antimatter', SA.t('qw_anti'))}</h2><div class="quark-tray">${tray(QUARKS, true)}</div></div>
        <div class="card"><h2>${SA.t('qw_yours')}</h2><div class="slots">${sl || `<span class="muted">${SA.t('qw_empty_hint')}</span>`}</div>
        <div class="controls"><button class="btn" data-act="qclear">${SA.t('clear')}</button></div>
        <h2 style="margin-top:14px">${SA.t('qw_presets')}</h2><div class="presets">${pre}</div></div></div></div></section>`;
  }

  function loop(ts) {
    if (!canvas || !canvas.isConnected) return;
    const { ctx, w, h } = SA.fit(canvas);
    if (!t0) t0 = ts;
    const t = (ts - t0) / 1000;
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2; const cy = h / 2; const R = Math.min(w, h) * 0.36;
    const n = slots.length;
    const cols = colours(slots);
    const cn = core.colourNeutral(slots).neutral && n > 0;
    // bag
    const g = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.25);
    g.addColorStop(0, cn ? 'rgba(255,255,255,0.10)' : 'rgba(255,90,90,0.10)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.25, 0, 7); ctx.fill();
    ctx.strokeStyle = SA.css('--line'); ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.arc(cx, cy, R * 1.1, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    const pos = slots.map((_, i) => {
      const a = (i / Math.max(n, 1)) * Math.PI * 2 + t * 0.7 + Math.sin(t * 1.3 + i) * 0.25;
      const r = n === 1 ? 0 : R * (0.55 + 0.12 * Math.sin(t * 1.7 + i * 2));
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });
    // gluon springs
    const links = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (n <= 3 || (i + 1 === j || (i === 0 && j === n - 1))) links.push([i, j]);
    ctx.lineWidth = 2;
    links.forEach(([i, j], k) => {
      const [x1, y1] = pos[i]; const [x2, y2] = pos[j];
      const L = Math.hypot(x2 - x1, y2 - y1); const ux = (x2 - x1) / L; const uy = (y2 - y1) / L;
      ctx.strokeStyle = SA.css('--strong'); ctx.globalAlpha = 0.75; ctx.beginPath();
      for (let s = 0; s <= L; s += 3) {
        const ph = s / 7 - t * 9 + k;
        const px = x1 + ux * s + Math.sin(ph) * 1.4 * -uy * 2 + (-Math.sin(ph) * ux * 0); const py = y1 + uy * s + Math.sin(ph) * ux * 5;
        s === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.stroke(); ctx.globalAlpha = 1;
    });
    pos.forEach(([x, y], i) => {
      const [c, lab] = cols[i];
      const rad = 25;
      const gr = ctx.createRadialGradient(x - 7, y - 8, 2, x, y, rad);
      gr.addColorStop(0, '#fff'); gr.addColorStop(0.25, c); gr.addColorStop(1, c + '55');
      ctx.fillStyle = gr; ctx.shadowColor = c; ctx.shadowBlur = 18; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#0a0f22'; ctx.font = '700 17px ' + SA.css('--f-display'); ctx.textAlign = 'center';
      ctx.fillText(core.species.get(slots[i]).sym.replace(/[⁺⁻⁰]/g, ''), x, y + 6);
      ctx.font = '11px ' + SA.css('--f-mono'); ctx.fillStyle = c; ctx.fillText(lab, x, y + rad + 15);
    });
    if (n === 0) { ctx.fillStyle = SA.css('--ink3'); ctx.textAlign = 'center'; ctx.font = '15px ' + SA.css('--f-body'); ctx.fillText(SA.t('qw_empty_hint'), cx, cy); }
    raf = requestAnimationFrame(loop);
  }

  function update() { document.getElementById('qverdict').innerHTML = verdict(); const m = document.querySelector('#view'); const keep = m.scrollTop; mount(m); m.scrollTop = keep; }
  function mount(el) {
    cancelAnimationFrame(raf);
    el.innerHTML = view(); canvas = document.getElementById('qc'); t0 = 0;
    raf = requestAnimationFrame(loop);
  }
  function unmount() { cancelAnimationFrame(raf); canvas = null; }

  Object.assign(SA.acts, {
    qadd: (el) => { if (slots.length < 6) slots.push(el.dataset.id); else SA.toast(SA.t('qw_max')); update(); },
    qdel: (el) => { slots.splice(+el.dataset.i, 1); update(); },
    qclear: () => { slots = []; update(); },
    qpre: (el) => { slots = PRESETS.find((p) => p[0] === el.dataset.id)[1].slice(); update(); },
  });
  SA.pages.quark = { mount, unmount, resize() {} };
})();

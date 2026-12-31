/* Page 3 — Feynman workshop: animated, steppable diagrams. */
(function () {
  const SA = window.SA; const core = SA.core; const D = SA.D;
  const KCOL = { fermion: '--ink', photon: '--em', gluon: '--strong', weak: '--weak', higgs: '--hg' };
  const st = { id: 'ee_mumu', tau: 0, playing: true, speed: 1, hover: null };
  let canvas; let raf = 0; let last = 0; let layout = [];

  const cur = () => SA.byId(D.feynman, st.id);

  function nodeMap(f) { const m = {}; f.nodes.forEach((n) => (m[n.id] = n)); return m; }
  function stops(f) { return [...new Set(f.nodes.map((n) => n.x))].sort((a, b) => a - b); }

  function wavy(ctx, x1, y1, x2, y2, amp, wl, phase) {
    const L = Math.hypot(x2 - x1, y2 - y1); const ux = (x2 - x1) / L; const uy = (y2 - y1) / L;
    ctx.beginPath();
    for (let s = 0; s <= L; s += 2) {
      const o = Math.sin((s / wl) * Math.PI * 2 + phase) * amp * Math.min(1, s / 8, (L - s) / 8);
      const px = x1 + ux * s - uy * o; const py = y1 + uy * s + ux * o;
      s === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  function coil(ctx, x1, y1, x2, y2, r, wl) {
    const L = Math.hypot(x2 - x1, y2 - y1); const ux = (x2 - x1) / L; const uy = (y2 - y1) / L;
    ctx.beginPath();
    for (let s = 0; s <= L; s += 1.5) {
      const ph = (s / wl) * Math.PI * 2; const env = Math.min(1, s / 10, (L - s) / 10);
      const a = s + Math.sin(ph) * r * 1.5 * env; const o = (Math.cos(ph) - 1) * r * env;
      const px = x1 + ux * a - uy * o; const py = y1 + uy * a + ux * o;
      s === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  function arrow(ctx, x, y, ang, size) {
    ctx.beginPath(); ctx.moveTo(x + Math.cos(ang) * size, y + Math.sin(ang) * size);
    ctx.lineTo(x + Math.cos(ang + 2.5) * size, y + Math.sin(ang + 2.5) * size);
    ctx.lineTo(x + Math.cos(ang - 2.5) * size, y + Math.sin(ang - 2.5) * size); ctx.closePath(); ctx.fill();
  }

  function draw(ts) {
    if (!canvas || !canvas.isConnected) return;
    const f = cur(); const nm = nodeMap(f);
    const { ctx, w, h } = SA.fit(canvas, (canvas.clientWidth || 600) < 600 ? 0.9 : 0.5);
    if (last && st.playing) { st.tau += ((ts - last) / 1000) * 0.17 * st.speed; if (st.tau > 1.25) st.tau = 0; }
    last = ts;
    const tau = Math.min(st.tau, 1);
    const sl = document.getElementById('fslider'); if (sl) sl.value = Math.round(tau * 1000);
    ctx.clearRect(0, 0, w, h);
    // time axis
    ctx.strokeStyle = SA.css('--line'); ctx.fillStyle = SA.css('--ink3'); ctx.font = '11px ' + SA.css('--f-mono');
    ctx.setLineDash([2, 6]); ctx.beginPath(); ctx.moveTo(30, h - 22); ctx.lineTo(w - 30, h - 22); ctx.stroke(); ctx.setLineDash([]);
    ctx.textAlign = 'right'; ctx.fillText(SA.t('fd_time') + ' →', w - 30, h - 8);
    ctx.fillStyle = SA.css('--accent'); ctx.fillRect(30 + (w - 60) * tau - 1, h - 26, 2, 8);
    const X = (n) => 40 + n.x * (w - 80); const Y = (n) => 30 + n.y * (h - 80);
    layout = [];
    f.lines.forEach((ln, i) => {
      const a = nm[ln.from]; const b = nm[ln.to];
      const x1 = X(a); const y1 = Y(a); const x2 = X(b); const y2 = Y(b);
      const col = SA.css(KCOL[ln.kind]);
      const reached = tau >= a.x; const prog = Math.max(0, Math.min(1, (tau - a.x) / Math.max(0.001, b.x - a.x)));
      const hov = st.hover === i;
      ctx.lineWidth = hov ? 4 : 2.6; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.globalAlpha = reached ? 1 : 0.28;
      if (ln.virtual) ctx.setLineDash([]);
      if (ln.kind === 'photon') wavy(ctx, x1, y1, x2, y2, 7, 17, -tau * 40);
      else if (ln.kind === 'gluon') coil(ctx, x1, y1, x2, y2, 5.5, 13);
      else if (ln.kind === 'weak') { ctx.setLineDash([9, 6]); ctx.lineWidth += 1.2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]); }
      else if (ln.kind === 'higgs') { ctx.setLineDash([2, 6]); ctx.lineWidth += 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]); ctx.lineCap = 'butt'; }
      else { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
      const ang = Math.atan2(y2 - y1, x2 - x1);
      if (ln.kind === 'fermion' && ln.flow) arrow(ctx, (x1 + x2) / 2, (y1 + y2) / 2, ln.flow > 0 ? ang : ang + Math.PI, 8);
      ctx.globalAlpha = 1;
      // pulse
      if (prog > 0 && prog < 1) {
        const px = x1 + (x2 - x1) * prog; const py = y1 + (y2 - y1) * prog;
        const gr = ctx.createRadialGradient(px, py, 0, px, py, 16);
        gr.addColorStop(0, col); gr.addColorStop(1, 'transparent'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px, py, 16, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 3.5, 0, 7); ctx.fill();
      }
      // label
      const mx = (x1 + x2) / 2; const my = (y1 + y2) / 2;
      let ox = -Math.sin(ang) * 22; let oy = Math.cos(ang) * 22;
      if (Math.abs(x2 - x1) < 4) { ox = 24; oy = 0; }
      if (oy > 0 && Math.abs(y2 - y1) < 4) oy = 22; else if (Math.abs(x2 - x1) >= 4 && oy > 0 && ang > -1.5 && ang < 1.5) { ox = -ox; oy = -oy; }
      ctx.font = '600 15px ' + SA.css('--f-display'); ctx.textAlign = 'center'; ctx.fillStyle = reached ? SA.css('--ink') : SA.css('--ink3');
      ctx.fillText(ln.label.replace(/[⁺⁻⁰]/g, (c) => ({ '⁺': '⁺', '⁻': '⁻', '⁰': '⁰' }[c])), mx + ox, my + oy + 5);
      layout.push({ i, x1, y1, x2, y2 });
    });
    f.nodes.forEach((n) => {
      if (n.ext) return;
      const on = tau >= n.x;
      ctx.fillStyle = on ? SA.css('--accent') : SA.css('--line');
      ctx.shadowColor = SA.css('--accent'); ctx.shadowBlur = on ? 14 : 0;
      ctx.beginPath(); ctx.arc(X(n), Y(n), 6, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    });
    raf = requestAnimationFrame(draw);
  }

  function hit(ev) {
    const r = canvas.getBoundingClientRect();
    const x = ev.clientX - r.left; const y = ev.clientY - r.top;
    let best = null; let bd = 14;
    layout.forEach((l) => {
      const L2 = (l.x2 - l.x1) ** 2 + (l.y2 - l.y1) ** 2 || 1;
      let t = ((x - l.x1) * (l.x2 - l.x1) + (y - l.y1) * (l.y2 - l.y1)) / L2; t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(x - (l.x1 + t * (l.x2 - l.x1)), y - (l.y1 + t * (l.y2 - l.y1)));
      if (d < bd) { bd = d; best = l.i; }
    });
    return best;
  }

  function side() {
    const f = cur();
    const kinds = [...new Set(f.lines.map((l) => l.kind))];
    const legend = kinds.map((k) => `<div style="margin:5px 0"><span class="k-line" style="border-color:var(${KCOL[k]});${k === 'photon' || k === 'gluon' ? 'border-top-style:dotted' : k === 'weak' ? 'border-top-style:dashed' : ''}"></span>${SA.term('line_' + k, SA.t('line_' + k))}</div>`).join('');
    return `<div class="card"><div class="eyebrow">${f.cat} · ${SA.term('coupling', SA.t('coupling'))} <span style="text-transform:none">${core.scripts(SA.state.lang === 'en' ? f.coupling_en : f.coupling)}</span></div>
      <h2>${core.scripts(SA.L(f.title))}</h2><div class="eq">${core.scripts(SA.state.lang === 'en' ? f.eq_en : f.eq)}</div>
      <p style="margin:12px 0 0">${SA.rich(SA.state.simple ? SA.L(f.simple) : SA.L(f.desc))}</p>
      <pre class="ascii">${core.esc(f.ascii.join('\n'))}</pre></div>
      <div class="card"><h2>${SA.t('fd_legend')}</h2>${legend}<p class="muted" style="font-size:.85rem;margin:8px 0 0">${SA.t('fd_click_hint')}</p></div>`;
  }

  function mount(el) {
    cancelAnimationFrame(raf);
    const items = D.feynman.map((f) => `<button data-act="fdpick" data-id="${f.id}" aria-pressed="${st.id === f.id}">${core.scripts(SA.L(f.title))}<small>${f.cat}</small></button>`).join('');
    el.innerHTML = `<section><div class="eyebrow">${SA.t('nav_feyn')}</div><h1 class="page">${SA.t('fd_title')}</h1>
      <p class="lede">${SA.rich(SA.state.simple ? SA.t('fd_lede_simple') : SA.t('fd_lede'))}</p>
      <div class="seg" style="margin-bottom:16px">${items}</div>
      <div class="grid2"><div class="stack"><div class="card" style="padding:12px"><canvas class="sim" id="fc" style="cursor:pointer"></canvas>
        <div class="controls"><button class="btn primary sq" data-act="fdplay" id="fplay" aria-label="${SA.t('play')}">${st.playing ? '❚❚' : '▶'}</button>
        <button class="btn sq" data-act="fdback" title="${SA.t('step_back')}">⏮</button><button class="btn sq" data-act="fdstep" title="${SA.t('step')}">⏭</button>
        <input type="range" id="fslider" min="0" max="1000" value="0" style="flex:1;min-width:140px" data-act="fdseek" data-live aria-label="${SA.t('fd_time')}">
        <label class="muted" style="display:flex;gap:6px;align-items:center">${SA.t('speed')} <input type="range" min="0.25" max="3" step="0.25" value="${st.speed}" data-act="fdspeed" data-live style="width:90px"></label></div></div>${SA.sim.panelHtml('feynman:' + cur().id)}</div>
      <div class="stack">${side()}</div></div></section>`;
    SA.sim.setHook((p, idx) => {
      const m = p.phases.findIndex((x) => x.id === 'amp'); const sp = stops(cur());
      st.tau = idx < m ? sp[Math.round((idx / Math.max(1, m - 1)) * (sp.length - 1))] : sp[sp.length - 1];
      setPlay(false);
    });
    canvas = document.getElementById('fc'); last = 0;
    canvas.addEventListener('click', (e) => { const i = hit(e); if (i != null) SA.openTerm('line_' + cur().lines[i].kind); });
    canvas.addEventListener('mousemove', (e) => { st.hover = hit(e); canvas.style.cursor = st.hover != null ? 'pointer' : 'default'; });
    raf = requestAnimationFrame(draw);
  }
  function unmount() { cancelAnimationFrame(raf); canvas = null; SA.sim.setHook(null); SA.sim.stopAuto(); }
  function setPlay(p) { st.playing = p; const b = document.getElementById('fplay'); if (b) b.textContent = p ? '❚❚' : '▶'; }

  Object.assign(SA.acts, {
    fdpick: (el) => { st.id = el.dataset.id; st.tau = 0; mount(document.getElementById('view')); },
    fdplay: () => setPlay(!st.playing),
    fdstep: () => { setPlay(false); const s = stops(cur()); const nx = s.find((x) => x > st.tau + 0.002); st.tau = nx != null ? nx : 0; },
    fdback: () => { setPlay(false); const s = stops(cur()).reverse(); const pv = s.find((x) => x < st.tau - 0.002); st.tau = pv != null ? pv : 0; },
    fdseek: (el) => { setPlay(false); st.tau = el.value / 1000; },
    fdspeed: (el) => { st.speed = parseFloat(el.value); },
  });
  SA.pages.feyn = { mount, unmount, resize() {} };
})();

/* Page 5 — Detector: event display + invariant-mass histogram. */
(function () {
  const SA = window.SA; const core = SA.core; const EV = core.events;
  const CH = ['higgs_gg', 'higgs_4l', 'z_mumu', 'w_enu', 'dijet'];
  const B = 3.8; // tesla
  const RING = { tracker: 1.1, ecal: 1.5, hcal: 2.7, magnet: 3.0, muon: 4.4 };
  const st = { ch: 'higgs_gg', seed: 7, ev: null, hist: null, prog: 1, playing: false };
  let rnd = core.mulberry32(st.seed); let evc; let hc; let raf = 0; let lastTs = 0;

  function newEvent(kind) {
    st.ev = EV.generateEvent(st.ch, kind, rnd);
    st.prog = 0; st.playing = true; lastTs = 0;
    if (!raf) raf = requestAnimationFrame(loop);
    infoUpdate();
  }

  function trackPath(o) {
    const pT = o.pT; const R = pT / (0.3 * B);
    const s = o.q > 0 ? 1 : -1;
    const u = [Math.cos(o.phi), Math.sin(o.phi)]; const n = [-s * Math.sin(o.phi), s * Math.cos(o.phi)];
    let rStop = RING.hcal;
    if (o.kind === 'muon') rStop = RING.muon; else if (o.kind === 'electron') rStop = RING.ecal; else if (!o.hard) rStop = o.pT > 1.5 ? RING.hcal * 0.8 : RING.tracker;
    let th = Math.PI;
    if (rStop < 2 * R) th = 2 * Math.asin(rStop / (2 * R));
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = (th * i) / 40;
      pts.push([R * (n[0] * (1 - Math.cos(a)) + u[0] * Math.sin(a)), R * (n[1] * (1 - Math.cos(a)) + u[1] * Math.sin(a))]);
    }
    return pts;
  }

  function drawEvent() {
    const { ctx, w, h } = SA.fit(evc, 0.92);
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2; const cy = h / 2; const k = Math.min(w, h) / 2 / 4.7;
    const P = ([x, y]) => [cx + x * k, cy - y * k];
    const ink3 = SA.css('--ink3'); const line = SA.css('--line');
    const names = { tracker: 'tracker', ecal: 'calorimeter', hcal: 'calorimeter', muon: 'muon_chamber' };
    // layers
    const fills = { hcal: 'rgba(120,200,120,0.08)', ecal: 'rgba(255,210,100,0.10)', muon: 'rgba(120,140,255,0.06)' };
    [['muon', RING.hcal + 0.5], ['hcal', RING.ecal], ['ecal', RING.tracker]].forEach(([key, inner]) => {
      ctx.beginPath(); ctx.moveTo(cx + RING[key] * k, cy); ctx.arc(cx, cy, RING[key] * k, 0, 7); ctx.moveTo(cx + inner * k, cy); ctx.arc(cx, cy, inner * k, 0, 7, true);
      ctx.fillStyle = fills[key]; ctx.fill('evenodd');
    });
    ctx.strokeStyle = line; ctx.lineWidth = 1;
    Object.values(RING).forEach((r) => { ctx.beginPath(); ctx.arc(cx, cy, r * k, 0, 7); ctx.stroke(); });
    ctx.fillStyle = ink3; ctx.font = '10px ' + SA.css('--f-mono'); ctx.textAlign = 'left';
    [['tracker', RING.tracker], ['ECAL', RING.ecal], ['HCAL', RING.hcal], ['μ', RING.muon]].forEach(([t, r], i) => ctx.fillText(t, cx + r * k * 0.72 + 4, cy - r * k * 0.72 - 4));
    const ev = st.ev; if (!ev) return;
    const prog = Math.min(1, st.prog);
    // tracks
    const col = { muon: '#ff6b9d', electron: '#ffd166', charged: '#8fb8ff', photon: '#ffe27a', neutral: '#7bd88f', neutrino: '#ffffff' };
    const dep = [];
    ev.objects.forEach((o) => {
      const hard = o.hard; const c = col[o.kind] || '#aaa';
      ctx.lineWidth = hard ? 2.4 : 1; ctx.strokeStyle = c; ctx.globalAlpha = hard ? 1 : 0.55;
      let pts;
      if (o.q !== 0) pts = trackPath(o);
      else { const rs = o.kind === 'photon' ? RING.ecal : RING.hcal; pts = [[0, 0], [Math.cos(o.phi) * rs, Math.sin(o.phi) * rs]]; }
      const n = Math.max(2, Math.ceil(pts.length * prog));
      ctx.setLineDash(o.q === 0 ? [5, 4] : []);
      ctx.beginPath(); pts.slice(0, n).forEach((p, i) => { const [x, y] = P(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
      if (prog >= 1) dep.push({ o, end: pts[pts.length - 1] });
    });
    // energy deposits
    dep.forEach(({ o, end }) => {
      if (o.kind === 'muon' && o.hard) return;
      const em = o.kind === 'photon' || o.kind === 'electron';
      const r0 = em ? RING.ecal : RING.hcal; const a = Math.atan2(end[1], end[0]);
      const len = Math.min(1.6, 0.12 + Math.log10(1 + o.E) * 0.55);
      if (o.E < 0.8) return;
      ctx.strokeStyle = em ? '#ffd166' : '#7bd88f'; ctx.lineWidth = Math.max(3, k * 0.09); ctx.globalAlpha = o.hard ? 0.9 : 0.4;
      const [x1, y1] = P([Math.cos(a) * r0, Math.sin(a) * r0]); const [x2, y2] = P([Math.cos(a) * (r0 + len * (em ? 0.7 : 1)), Math.sin(a) * (r0 + len * (em ? 0.7 : 1))]);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.globalAlpha = 1;
    });
    // MET
    if (ev.nu && prog >= 1) {
      const m = Math.hypot(ev.met.x, ev.met.y); const a = Math.atan2(ev.met.y, ev.met.x);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.setLineDash([8, 5]);
      const [x2, y2] = P([Math.cos(a) * RING.muon * 0.98, Math.sin(a) * RING.muon * 0.98]);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#fff'; ctx.font = '600 12px ' + SA.css('--f-mono'); ctx.fillText('E̸T = ' + m.toFixed(0) + ' GeV', x2 - 40, y2 - 8);
    }
    // labels for hard objects
    ctx.font = '600 13px ' + SA.css('--f-display'); ctx.textAlign = 'center';
    if (prog >= 1) ev.objects.filter((o) => o.hard && ev.channel !== 'dijet').forEach((o) => {
      const r = (o.kind === 'muon' ? RING.muon : RING.hcal + 0.3) + 0.35;
      const [x, y] = P([Math.cos(o.phi) * r, Math.sin(o.phi) * r]);
      ctx.fillStyle = col[o.kind]; ctx.fillText(o.label, x, y + 4);
    });
    ctx.fillStyle = SA.css('--accent'); ctx.beginPath(); ctx.arc(cx, cy, 3, 0, 7); ctx.fill();
  }

  function drawHist() {
    const c = EV.CHANNELS[st.ch]; const { ctx, w, h } = SA.fit(hc, 0.62);
    ctx.clearRect(0, 0, w, h);
    const S = st.hist; const m = { l: 52, r: 14, t: 16, b: 38 };
    const pw = w - m.l - m.r; const ph = h - m.t - m.b;
    const counts = S ? S.counts : new Array(c.bins).fill(0);
    const total = S ? S.total : 0;
    const bkgShape = S ? EV.backgroundShape(st.ch, S.nBkg) : [];
    const ymax = Math.max(5, ...counts, ...bkgShape) * 1.18;
    const X = (i) => m.l + (i / c.bins) * pw; const Y = (v) => m.t + ph - (v / ymax) * ph;
    ctx.strokeStyle = SA.css('--line'); ctx.fillStyle = SA.css('--ink3'); ctx.font = '11px ' + SA.css('--f-mono'); ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) { const v = (ymax / 4) * i; ctx.beginPath(); ctx.moveTo(m.l, Y(v)); ctx.lineTo(w - m.r, Y(v)); ctx.stroke(); ctx.fillText(Math.round(v), m.l - 6, Y(v) + 4); }
    ctx.textAlign = 'center';
    for (let i = 0; i <= 5; i++) { const v = c.range[0] + ((c.range[1] - c.range[0]) / 5) * i; ctx.fillText(Math.round(v), m.l + (pw / 5) * i, h - m.b + 16); }
    ctx.fillText(c.xlabel + ' [GeV]', m.l + pw / 2, h - 6);
    const bw = pw / c.bins;
    counts.forEach((v, i) => {
      const hot = c.hypothesis != null && Math.abs(c.range[0] + (i + 0.5) * ((c.range[1] - c.range[0]) / c.bins) - c.hypothesis) <= c.sigWindow;
      ctx.fillStyle = hot ? SA.css('--accent') : SA.css('--accent2'); ctx.globalAlpha = 0.85;
      ctx.fillRect(X(i) + 1, Y(v), bw - 2, Y(0) - Y(v)); ctx.globalAlpha = 1;
    });
    if (bkgShape.length) {
      ctx.strokeStyle = SA.css('--ink'); ctx.setLineDash([6, 4]); ctx.lineWidth = 1.8; ctx.beginPath();
      bkgShape.forEach((v, i) => { const x = X(i) + bw / 2; i ? ctx.lineTo(x, Y(v)) : ctx.moveTo(x, Y(v)); }); ctx.stroke(); ctx.setLineDash([]);
    }
    if (c.hypothesis != null) {
      const x = m.l + ((c.hypothesis - c.range[0]) / (c.range[1] - c.range[0])) * pw;
      ctx.strokeStyle = SA.css('--hg'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, m.t); ctx.lineTo(x, m.t + ph); ctx.stroke();
      ctx.fillStyle = SA.css('--hg'); ctx.textAlign = 'left'; ctx.fillText(c.hypothesis.toFixed(1), x + 4, m.t + 12);
    }
    ctx.fillStyle = SA.css('--ink2'); ctx.textAlign = 'right'; ctx.font = '12px ' + SA.css('--f-mono');
    ctx.fillText(SA.t('det_events', { n: total }), w - m.r - 4, m.t + 12);
    ctx.strokeStyle = SA.css('--ink3'); ctx.lineWidth = 1; ctx.strokeRect(m.l, m.t, pw, ph);
  }

  function infoUpdate() {
    const el = document.getElementById('detinfo'); if (!el) return;
    const ev = st.ev; if (!ev) { el.innerHTML = ''; return; }
    const c = EV.CHANNELS[st.ch];
    const kind = ev.kind === 'signal' ? SA.t('det_kind_signal') : SA.t('det_kind_bkg');
    el.innerHTML = `<div class="readout"><span>${SA.t('det_origin')}: <b>${kind}</b></span><span>${SA.term('invariant_mass', c.xlabel)}: <b>${ev.mass.toFixed(1)} GeV</b></span><span>${SA.t('det_tracks')}: <b>${ev.objects.filter((o) => o.q !== 0).length}</b></span>${ev.nu ? `<span>${SA.term('met', 'E̸T')}: <b>${Math.hypot(ev.met.x, ev.met.y).toFixed(1)} GeV</b></span>` : ''}</div>`;
    const sig = document.getElementById('detsig');
    if (sig && st.hist) { const z = EV.significance(st.hist); sig.innerHTML = c.hypothesis != null && st.ch !== 'z_mumu' && st.ch !== 'w_enu' ? `${SA.t('det_signif')}: <b>${z.toFixed(1)} σ</b>` : ''; }
  }

  function loop(ts) {
    raf = 0;
    if (!evc || !evc.isConnected) return;
    if (st.playing) { if (lastTs) st.prog += (ts - lastTs) / 1100; if (st.prog >= 1) { st.prog = 1; st.playing = false; } }
    lastTs = ts; drawEvent();
    if (st.playing) raf = requestAnimationFrame(loop);
  }

  function mount(el) {
    cancelAnimationFrame(raf); raf = 0;
    const chs = CH.map((c) => `<button data-act="detch" data-id="${c}" aria-pressed="${st.ch === c}">${SA.t('ch_' + c)}<small>${SA.t('chd_' + c)}</small></button>`).join('');
    el.innerHTML = `<section><div class="eyebrow">${SA.t('nav_det')}</div><h1 class="page">${SA.t('det_title')}</h1>
      <p class="lede">${SA.rich(SA.state.simple ? SA.t('det_lede_simple') : SA.t('det_lede'))}</p>
      <div class="seg" style="margin-bottom:16px">${chs}</div>
      <div class="det-grid"><div class="card"><h2>${SA.t('det_event')}</h2><canvas class="sim" id="evc"></canvas><div id="detinfo"></div>
        <div class="controls"><button class="btn primary" data-act="detnext">${SA.t('det_next')}</button><button class="btn" data-act="detsig">${SA.t('det_signal')}</button><button class="btn" data-act="detbkg">${SA.t('det_bkg')}</button><button class="btn sq" data-act="detreplay" title="${SA.t('replay')}">↻</button></div>
        <div class="controls" style="gap:14px;font-size:.82rem;color:var(--ink2)"><span>${SA.term('tracker', SA.t('gl_tracker'))}</span><span>${SA.term('calorimeter', SA.t('gl_calo'))}</span><span>${SA.term('muon_chamber', SA.t('gl_muon'))}</span><span>${SA.term('pt', 'pT')}</span></div></div>
      <div class="card"><h2>${SA.term('invariant_mass', SA.t('det_hist'))}</h2><canvas class="sim" id="hc"></canvas>
        <div class="controls"><button class="btn" data-act="detrun" data-n="1">+1</button><button class="btn" data-act="detrun" data-n="100">+100</button><button class="btn primary" data-act="detrun" data-n="2000">+2000</button><button class="btn" data-act="detreset">${SA.t('clear')}</button><span id="detsig" class="mono" style="margin-left:auto"></span></div>
        <p class="muted" style="font-size:.85rem;margin:10px 0 0">${SA.t('hint_' + st.ch)}</p></div></div></section>`;
    evc = document.getElementById('evc'); hc = document.getElementById('hc');
    if (!st.hist) st.hist = EV.runEvents(null, st.ch, 600, rnd);
    if (!st.ev || st.ev.channel !== st.ch) { newEvent(st.ch === 'dijet' ? 'bkg' : 'signal'); } else { st.prog = 1; drawEvent(); infoUpdate(); }
    drawHist();
  }
  function resize() { drawEvent(); drawHist(); }

  Object.assign(SA.acts, {
    detch: (el) => { st.ch = el.dataset.id; st.ev = null; st.hist = null; mount(document.getElementById('view')); },
    detnext: () => { newEvent(); },
    detsig: () => newEvent('signal'),
    detbkg: () => newEvent('bkg'),
    detreplay: () => { st.prog = 0; st.playing = true; lastTs = 0; if (!raf) raf = requestAnimationFrame(loop); },
    detrun: (el) => { st.hist = EV.runEvents(st.hist, st.ch, +el.dataset.n, rnd); drawHist(); infoUpdate(); if (+el.dataset.n === 1) newEvent(); },
    detreset: () => { st.hist = null; drawHist(); infoUpdate(); },
  });
  SA.pages.det = { mount, resize, unmount() { cancelAnimationFrame(raf); raf = 0; } };
})();

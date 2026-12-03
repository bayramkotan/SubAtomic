/* Page 1 — the Standard Model: table, mass ladder, discovery timeline. */
(function () {
  const SA = window.SA; const core = SA.core; const D = SA.D;
  const FORCES = ['em', 'strong', 'weak', 'higgs'];
  const FCOL = { em: '--em', strong: '--strong', weak: '--weak', higgs: '--hg' };
  const st = { view: 'table', sel: 'e', force: null };
  let root;

  const cardSp = (c) => core.species.get(c.species);
  const typeOf = (c) => ({ quark: 'quark', lepton: 'lepton', gauge: 'gauge', scalar: 'scalar' }[c.type] || 'gauge');

  function table() {
    const heads = [1, 2, 3].map((g) => `<div class="col-head">${SA.t('gen')} ${'I'.repeat(g).replace('III', 'III')}</div>`);
    const colHead = heads.join('') + `<div class="col-head">${SA.t('bosons')}</div><div class="col-head">${SA.t('scalar')}</div>`;
    let cells = '';
    for (let r = 0; r < 4; r++) {
      const label = [SA.t('row_up'), SA.t('row_down'), SA.t('row_charged'), SA.t('row_neutral')][r];
      cells += `<div class="gen-label">${label}</div>`;
      for (let c = 0; c < 5; c++) {
        const p = D.particles.find((x) => x.pos[0] === c && x.pos[1] === r);
        if (!p) { cells += '<div></div>'; continue; }
        const s = cardSp(p);
        const dim = st.force && !p.forces.includes(st.force);
        cells += `<button class="pcard t-${typeOf(p)} ${dim ? 'dim' : ''}" data-act="pick" data-id="${p.id}" aria-pressed="${st.sel === p.id}">
          <span class="ch">${SA.charge(s)}</span><span class="mass">${SA.massLabel(p.mass_label)}</span>
          <span class="sym">${core.scripts(s.sym)}</span><span class="nm">${core.esc(SA.L(s.name))}</span></button>`;
      }
    }
    const kinds = [['quark', 'quark'], ['lepton', 'lepton'], ['gauge', 'boson'], ['scalar', 'higgs']];
    const legend = kinds.map(([k, g]) => `<span class="chip t-${k}" style="cursor:default"><i></i>${SA.term(g === 'higgs' ? 'force_higgs' : g, SA.t('type_' + k))}</span>`).join('') +
      `<span class="muted" style="align-self:center;margin:0 4px 0 10px">${SA.t('highlight_force')}</span>` +
      FORCES.map((f) => `<button class="chip" style="--c:var(${FCOL[f]})" data-act="force" data-v="${f}" aria-pressed="${st.force === f}"><i></i>${SA.t('force_' + f)}</button>`).join('');
    return `<div class="sm-grid" style="grid-template-columns:26px repeat(5,minmax(0,1fr))"><div></div>${colHead}${cells}</div><div class="legend">${legend}</div>`;
  }

  function ladder() {
    const items = D.particles.map((p) => ({ p, s: cardSp(p) })).filter((x) => x.s.m > 0);
    const W = 760; const H = 330; const pad = 44;
    const lo = Math.log10(0.0004); const hi = Math.log10(250);
    const x = (m) => pad + ((Math.log10(m) - lo) / (hi - lo)) * (W - pad * 2);
    const used = [];
    let svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${SA.t('ladder_title')}">`;
    for (let e = -3; e <= 2; e++) {
      const xx = x(Math.pow(10, e));
      svg += `<line x1="${xx}" x2="${xx}" y1="22" y2="${H - 40}" stroke="var(--line)" stroke-dasharray="3 5"/><text x="${xx}" y="${H - 22}" text-anchor="middle" fill="var(--ink3)" font-size="11" font-family="var(--f-mono)">${e < 0 ? Math.pow(10, e + 3) + (e === -3 ? ' MeV' : ' MeV') : Math.pow(10, e) + ' GeV'}</text>`;
    }
    items.sort((a, b) => a.s.m - b.s.m).forEach((it) => {
      const xx = x(it.s.m);
      let lane = 0;
      while (used[lane] != null && Math.abs(used[lane] - xx) < 34) lane++;
      used[lane] = xx;
      const yy = H - 56 - lane * 34;
      const col = `var(--${typeOf(it.p) === 'scalar' ? 'higgs' : typeOf(it.p)})`;
      svg += `<g class="lad" style="cursor:pointer" data-act="pick" data-id="${it.p.id}"><line x1="${xx}" x2="${xx}" y1="${yy + 12}" y2="${H - 40}" stroke="${col}" stroke-opacity=".35"/>
        <circle cx="${xx}" cy="${yy}" r="${st.sel === it.p.id ? 15 : 13}" fill="${col}" fill-opacity=".22" stroke="${col}" stroke-width="${st.sel === it.p.id ? 3 : 1.5}"/>
        <text x="${xx}" y="${yy + 5}" text-anchor="middle" fill="var(--ink)" font-size="14" font-family="var(--f-display)" font-weight="700">${core.scripts(it.s.sym).replace(/<\/?su[bp]>/g, '')}</text></g>`;
    });
    svg += '</svg>';
    return `<p class="muted" style="margin:0 0 6px">${SA.t('ladder_hint')}</p>${svg}<p class="muted" style="font-size:.85rem">${SA.t('ladder_nu')}</p>`;
  }

  function timeline() {
    const items = D.particles.slice().sort((a, b) => a.year - b.year);
    const y0 = 1895; const y1 = 2015; const W = 760; const H = 320; const pad = 36;
    const x = (y) => pad + ((y - y0) / (y1 - y0)) * (W - pad * 2);
    const used = [];
    let svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${SA.t('timeline_title')}"><line x1="${pad}" x2="${W - pad}" y1="${H - 40}" y2="${H - 40}" stroke="var(--line)" stroke-width="2"/>`;
    for (let y = 1900; y <= 2010; y += 10) svg += `<text x="${x(y)}" y="${H - 20}" text-anchor="middle" font-size="11" fill="var(--ink3)" font-family="var(--f-mono)">${y}</text>`;
    items.forEach((p) => {
      const xx = x(p.year); let lane = 0;
      while (used[lane] != null && Math.abs(used[lane] - xx) < 30) lane++;
      used[lane] = xx;
      const yy = H - 66 - lane * 32;
      const col = `var(--${typeOf(p) === 'scalar' ? 'higgs' : typeOf(p)})`;
      svg += `<g style="cursor:pointer" data-act="pick" data-id="${p.id}"><line x1="${xx}" x2="${xx}" y1="${yy}" y2="${H - 40}" stroke="${col}" stroke-opacity=".4"/>
        <circle cx="${xx}" cy="${yy}" r="${st.sel === p.id ? 14 : 12}" fill="${col}" fill-opacity=".22" stroke="${col}" stroke-width="${st.sel === p.id ? 3 : 1.5}"/>
        <text x="${xx}" y="${yy + 5}" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)" font-family="var(--f-display)">${core.scripts(cardSp(p).sym).replace(/<\/?su[bp]>/g, '')}</text></g>`;
    });
    return `<p class="muted" style="margin:0 0 6px">${SA.t('timeline_hint')}</p>${svg}</svg>`;
  }

  function detail() {
    const p = SA.byId(D.particles, st.sel) || D.particles[0];
    const s = cardSp(p); const tx = p.text[SA.state.lang] || p.text.en;
    const text = SA.state.simple ? tx.simple : tx.desc;
    const forceNames = p.forces.map((f) => SA.term('force_' + f, SA.t('force_' + f))).join(', ');
    return `<div class="detail t-${typeOf(p)} card">
      <div class="eyebrow">${SA.t('type_' + p.type)}${p.gen ? ' · ' + SA.t('gen') + ' ' + p.gen : ''}</div>
      <h2 class="big">${core.scripts(s.sym)} <span style="font-size:1.1rem;color:var(--ink)">${core.esc(SA.L(s.name))}</span></h2>
      <p style="margin:10px 0">${SA.rich(text)}</p>
      <dl><dt>${SA.t('mass')}</dt><dd>${SA.massLabel(p.mass_label)}</dd><dt>${SA.t('charge')}</dt><dd>${SA.charge(s)} e</dd>
        <dt>${SA.term('spin', SA.t('spin'))}</dt><dd>${p.spin}</dd><dt>${SA.t('forces')}</dt><dd style="font-family:var(--f-body)">${forceNames}</dd>
        <dt>${SA.t('discovered')}</dt><dd>${p.year} · ${core.esc(SA.L(p.where))}</dd></dl>
      <div class="fact">${SA.rich(tx.fact)}</div>
      <div class="controls"><button class="btn" data-act="sp" data-id="${p.species}">${SA.t('more_info')}</button>
      ${D.decays[p.species] ? `<button class="btn" data-act="to-lab" data-id="${p.species}">${SA.t('see_decays')}</button>` : ''}</div></div>`;
  }

  function mount(el) {
    root = el;
    const tabs = ['table', 'ladder', 'timeline'].map((v) => `<button role="tab" data-act="smview" data-v="${v}" aria-selected="${st.view === v}">${SA.t('view_' + v)}</button>`).join('');
    el.innerHTML = `<section><div class="eyebrow">${SA.t('nav_sm')}</div><h1 class="page">${SA.t('sm_title')}</h1>
      <p class="lede">${SA.rich(SA.state.simple ? SA.t('sm_lede_simple') : SA.t('sm_lede'))}</p>
      <div class="tabbar" role="tablist">${tabs}</div>
      <div class="grid2"><div class="card" id="smview">${st.view === 'table' ? table() : st.view === 'ladder' ? ladder() : timeline()}</div><div id="smdetail">${detail()}</div></div></section>`;
  }
  function refresh() {
    mount(root);
  }

  Object.assign(SA.acts, {
    pick: (el) => { st.sel = el.dataset.id; refresh(); },
    smview: (el) => { st.view = el.dataset.v; refresh(); },
    force: (el) => { st.force = st.force === el.dataset.v ? null : el.dataset.v; refresh(); },
    'to-lab': (el) => { SA.pages.lab.focus = el.dataset.id; SA.closeDialog(); SA.set({ page: 'lab' }); },
  });
  SA.pages.sm = { mount, resize() {} };
})();

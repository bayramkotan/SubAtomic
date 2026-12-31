/* Page 6 — Phase-by-phase simulation of every Feynman diagram, library reaction and decay.
   The numbers come from data/phases.json (tools/gen_phases.py); this file only renders them. */
(function () {
  const SA = window.SA; const core = SA.core; const D = SA.D;
  const KINDS = ['feynman', 'reaction', 'decay'];
  const st = { kind: 'reaction', key: 'reaction:ee_mumu', idx: 0, auto: false, hook: null };
  let timer = 0;

  const procs = () => D.phases.processes;
  const proc = (k) => procs().find((p) => p.key === k) || procs()[0];
  const cur = () => proc(st.key);

  function mark(ok) { return ok == null ? '' : ok ? '<span class="ok-t">✓</span>' : '<span class="bad-t">✗</span>'; }

  function body() {
    const p = cur(); const n = p.phases.length;
    st.idx = Math.max(0, Math.min(n - 1, st.idx));
    const ph = p.phases[st.idx];
    const chips = p.phases.map((x, i) => `<button class="chip" data-act="sim-go" data-i="${i}" aria-pressed="${i === st.idx}" title="${core.esc(SA.L(x.title))}">${i + 1}</button>`).join('');
    const rows = ph.rows.map((r) => `<tr class="${r.ok === false ? 'bad' : ''}"><td>${core.scripts(core.esc(SA.L(r.k)))}</td><td class="mono">${core.scripts(core.esc(SA.L(r.v)))}</td><td class="res">${mark(r.ok)}</td></tr>`).join('');
    return `<div class="eyebrow">${SA.t('sim_phase')} ${st.idx + 1} / ${n}</div>
      <div class="seg" style="gap:5px;margin:6px 0 12px">${chips}</div>
      <div class="bar" style="margin-bottom:12px"><i style="width:${Math.round(((st.idx + 1) / n) * 100)}%"></i></div>
      <h2 style="margin:0 0 6px">${core.scripts(core.esc(SA.L(ph.title)))} ${mark(ph.ok)}</h2>
      <p style="margin:0 0 10px">${core.scripts(core.esc(SA.L(ph.text)))}</p>
      ${rows ? `<table class="lawtable"><tbody>${rows}</tbody></table>` : ''}
      <div class="controls" style="margin-top:14px"><button class="btn sq" data-act="sim-prev" title="${SA.t('step_back')}">⏮</button>
        <button class="btn primary sq" data-act="sim-auto" title="${SA.t('play')}">${st.auto ? '❚❚' : '▶'}</button>
        <button class="btn sq" data-act="sim-next" title="${SA.t('step')}">⏭</button></div>`;
  }

  function refresh() {
    const h = document.getElementById('simhost');
    if (h) h.innerHTML = body();
    const p = cur();
    if (st.hook) st.hook(p, st.idx, p.phases.length);
  }

  /** Markup for an embeddable panel (Feynman page); call SA.sim.attach() afterwards. */
  function panelHtml(key) {
    if (st.key !== key) { st.key = key; st.idx = 0; st.auto = false; clearInterval(timer); }
    return `<div class="card"><h2>${SA.t('sim_open')}</h2><div id="simhost">${body()}</div></div>`;
  }

  function go(i) { st.idx = i; refresh(); }
  function stopAuto() { st.auto = false; clearInterval(timer); }

  function pickKey(k) { st.key = k; st.idx = 0; stopAuto(); }

  function list() {
    return procs().filter((p) => p.kind === st.kind).map((p) =>
      `<button class="rx-item" data-act="sim-pick" data-key="${p.key}" aria-pressed="${p.key === st.key}" style="${p.key === st.key ? 'border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)' : ''}"><b>${core.scripts(SA.L(p.title))}</b><span class="eqs">${core.scripts(core.esc(SA.L(p.eq)))}</span></button>`).join('');
  }

  function mount(el) {
    st.hook = null;
    if (!cur() || cur().kind !== st.kind) { const f = procs().find((p) => p.kind === st.kind); pickKey(f.key); }
    const tabs = KINDS.map((k) => `<button role="tab" data-act="sim-kind" data-v="${k}" aria-selected="${st.kind === k}">${SA.t('sim_kind_' + k)}</button>`).join('');
    const p = cur();
    el.innerHTML = `<section><div class="eyebrow">${SA.t('nav_sim')}</div><h1 class="page">${SA.t('sim_title')}</h1>
      <p class="lede">${SA.rich(SA.state.simple ? SA.t('sim_lede_simple') : SA.t('sim_lede'))}</p>
      <div class="tabbar" role="tablist">${tabs}</div>
      <div class="grid2"><div class="card"><div class="rx-list" id="simlist" style="max-height:560px">${list()}</div></div>
      <div class="card"><h2>${core.scripts(SA.L(p.title))}</h2><div class="eq" style="margin-bottom:10px">${core.scripts(core.esc(SA.L(p.eq)))}</div><div id="simhost">${body()}</div></div></div></section>`;
  }
  function unmount() { stopAuto(); st.hook = null; }

  function remount() { mount(document.getElementById('view')); }

  Object.assign(SA.acts, {
    'sim-kind': (el) => { st.kind = el.dataset.v; const f = procs().find((p) => p.kind === st.kind); pickKey(f.key); remount(); },
    'sim-pick': (el) => { pickKey(el.dataset.key); remount(); },
    'sim-go': (el) => { go(parseInt(el.dataset.i, 10)); },
    'sim-next': () => { stopAuto(); const n = cur().phases.length; go(st.idx + 1 >= n ? 0 : st.idx + 1); },
    'sim-prev': () => { stopAuto(); const n = cur().phases.length; go(st.idx - 1 < 0 ? n - 1 : st.idx - 1); },
    'sim-auto': () => {
      if (st.auto) { stopAuto(); refresh(); return; }
      st.auto = true; if (st.idx >= cur().phases.length - 1) st.idx = 0; refresh();
      timer = setInterval(() => {
        const n = cur().phases.length;
        if (!document.getElementById('simhost')) { stopAuto(); return; }
        if (st.idx + 1 >= n) { stopAuto(); refresh(); return; }
        st.idx += 1; refresh();
      }, 2600);
    },
    'sim-open': (el) => {
      const p = proc(el.dataset.key); st.kind = p.kind; pickKey(p.key); SA.set({ page: 'sim' });
    },
  });

  SA.sim = {
    panelHtml, refresh, stopAuto,
    setHook: (fn) => { st.hook = fn; },
    button: (key) => `<button class="btn" data-act="sim-open" data-key="${key}">▶ ${SA.t('sim_open')}</button>`,
    has: (key) => procs().some((p) => p.key === key),
  };
  SA.pages.sim = { mount, unmount, resize() {} };
})();

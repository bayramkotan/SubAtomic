/* Page 4 — Reaction & decay laboratory. */
(function () {
  const SA = window.SA; const core = SA.core; const D = SA.D;
  const st = { text: 'n -> p + e- + anti_nu_e', sqrt_s: null, rx: 'beta_minus', decay: 'mu-', seed: 1, tab: 'check' };
  const LAWNAME = { Q: 'charge', B: 'baryon_number', Le: 'lepton_number', Lmu: 'lepton_number', Ltau: 'lepton_number', E: 'conservation' };
  const QUICK = ['e-', 'e+', 'mu-', 'mu+', 'nu_e', 'anti_nu_e', 'nu_mu', 'anti_nu_mu', 'gamma', 'p', 'anti_p', 'n', 'pi+', 'pi-', 'pi0', 'K+', 'Z', 'W+', 'H', 'Lambda'];
  const chain = { rnd: null };

  function exprOf(ids) { return ids.map((i) => SA.sp(i)).join(' + '); }
  function ruleLabel(id) {
    return { Q: SA.t('law_Q'), B: SA.t('law_B'), Le: SA.t('law_Le'), Lmu: SA.t('law_Lmu'), Ltau: SA.t('law_Ltau') }[id];
  }

  function result() {
    const p = core.parseReaction(st.text);
    if (p.error || !p.ins.length || !p.outs.length) return `<div class="verdict"><b class="name">${SA.t('lab_bad_input')}</b>${SA.t('lab_bad_hint')}</div>`;
    const known = D.reactions.find((r) => r.in.join() === p.ins.join() && r.out.join() === p.outs.join());
    const sq = st.sqrt_s != null && p.ins.length > 1 ? st.sqrt_s : null;
    const res = core.checkReaction(p.ins, p.outs, { sqrt_s: sq, virtualOut: false });
    const rows = res.rows.map((r) => `<tr class="${r.ok ? '' : 'bad'}"><td>${SA.term(LAWNAME[r.id], ruleLabel(r.id))}</td><td>${r.inStr}</td><td>${r.outStr}</td><td class="res ${r.ok ? 'ok-t' : 'bad-t'}">${r.ok ? '✓' : '✗'}</td></tr>`).join('');
    const unit = SA.fmtMass;
    const en = `<tr class="${res.energy.ok ? '' : 'bad'}"><td>${SA.term('threshold', SA.t('law_E'))}</td><td>${unit(res.energy.avail)}</td><td>${unit(res.energy.needed)}</td><td class="res ${res.energy.ok ? 'ok-t' : 'bad-t'}">${res.energy.ok ? '✓' : '✗'}</td></tr>`;
    const sRow = `<tr><td>${SA.term('strangeness', 'S')}</td><td>${res.strangeness.in}</td><td>${res.strangeness.out}</td><td class="res ${res.strangeness.changed ? 'warn-t' : 'ok-t'}">${res.strangeness.changed ? 'Δ' : '='}</td></tr>`;
    let head; let body = '';
    if (res.allowed) { head = `<span class="ok-t">${SA.t('lab_allowed')}</span>`; if (res.weakOnly) body = SA.rich(SA.t('lab_weak_only')); }
    else {
      head = `<span class="bad-t">${SA.t('lab_forbidden')}</span>`;
      body = res.violated.map((v) => SA.t('viol_' + v)).join(' · ');
      const sug = core.suggestBalance(p.ins, p.outs);
      if (sug.length && !res.violated.includes('E')) body += `<div style="margin-top:8px">${SA.t('lab_suggest')} ${sug.map((s) => SA.sp(s)).join(', ')}</div>`;
    }
    const note = known ? `<p style="margin:10px 0 0">${SA.rich(SA.L(known.note))}</p><div class="controls">${SA.sim.button('reaction:' + known.id)}</div>` : '';
    const sqIn = p.ins.length > 1 ? `<div class="field" style="margin:10px 0 0"><label>√s (GeV) · ${SA.term('threshold', SA.t('lab_sqrt'))}</label><input class="txt" id="sqrt" type="number" min="0" step="1" placeholder="${(res.energy.avail).toFixed(2)}" value="${st.sqrt_s == null ? '' : st.sqrt_s}" data-act="lab-sqrt" style="max-width:160px"></div>` : '';
    return `<div class="verdict ${res.allowed ? 'ok' : 'no'}"><b class="name">${head}</b><div class="eq" style="margin:8px 0">${exprOf(p.ins)} → ${exprOf(p.outs)}</div>
      <table class="lawtable"><tr><th>${SA.t('law')}</th><th>${SA.t('before')}</th><th>${SA.t('after')}</th><th></th></tr>${rows}${en}${sRow}</table>
      <div style="margin-top:10px">${body}</div>${note}${sqIn}</div>
      ${p.unknown.length ? `<p class="bad-t">${SA.t('lab_unknown')}: ${p.unknown.map(core.esc).join(', ')}</p>` : ''}`;
  }

  function library() {
    return D.reactions.map((r) => `<button class="rx-item" data-act="lab-load" data-id="${r.id}"><b>${core.scripts(SA.L(r.title))}</b><span class="badge ${r.kind}">${SA.t('rx_' + r.kind)}</span>
      <span class="eqs">${r.in.map((i) => core.species.get(i).sym).join(' + ')} → ${r.out.map((i) => core.species.get(i).sym).join(' + ')}</span></button>`).join('');
  }

  function treeNode(id, depth, rnd) {
    const s = core.species.get(id);
    const dec = D.decays[id];
    const label = SA.sp(id);
    if (!dec || depth > 5) return `<div>${label}</div>`;
    const ch = core.pickChannel(id, rnd);
    if (!ch) return `<div>${label} <span class="muted">→ ${SA.t('chain_other')}</span></div>`;
    const kids = ch.products.map((p) => treeNode(p, depth + 1, rnd)).join('');
    return `<div>${label} <span class="muted mono">${ch.br}%</span><div style="margin-left:18px;border-left:2px solid var(--line);padding-left:12px">${kids}</div></div>`;
  }

  function decayPanel() {
    const ids = Object.keys(D.decays);
    const d = D.decays[st.decay];
    const sel = `<div class="seg" style="margin-bottom:12px">${ids.map((i) => `<button data-act="lab-decay" data-id="${i}" aria-pressed="${st.decay === i}">${SA.sym(i)}</button>`).join('')}</div>`;
    const ch = d.channels.map((c) => `<div style="margin:9px 0"><div style="display:flex;justify-content:space-between;gap:10px"><span>${c.products.map((p) => SA.sp(p)).join(' + ')}${c.virtual ? ` <span class="muted">(${SA.t('virtual_short')})</span>` : ''}</span><span class="mono">${c.br}%</span></div><div class="bar"><i style="width:${Math.min(100, c.br)}%"></i></div></div>`).join('');
    const rnd = core.mulberry32(st.seed);
    return `${sel}<div class="card"><h2>${SA.sp(st.decay, SA.sym(st.decay) + ' · ' + core.esc(SA.spName(st.decay)))}</h2>
      <p class="muted" style="margin:0 0 6px">${SA.term('lifetime', SA.t('lifetime'))}: <b class="mono" style="color:var(--ink)">${core.fmtTime(d.lifetime_s, SA.state.lang)}</b></p>
      <h2 style="font-size:1rem;margin-top:12px">${SA.term('branching', SA.t('branching'))}</h2>${ch}
      <h2 style="font-size:1rem;margin-top:16px">${SA.t('chain_title')}</h2><div class="tree">${treeNode(st.decay, 0, rnd)}</div>
      <div class="controls"><button class="btn primary" data-act="lab-roll">🎲 ${SA.t('chain_roll')}</button>${SA.sim.has('decay:' + st.decay) ? SA.sim.button('decay:' + st.decay) : ''}</div></div>`;
  }

  function mount(el) {
    if (SA.pages.lab.focus) { st.decay = SA.pages.lab.focus; st.tab = 'decay'; SA.pages.lab.focus = null; }
    const tabs = ['check', 'decay'].map((v) => `<button role="tab" data-act="lab-tab" data-v="${v}" aria-selected="${st.tab === v}">${SA.t('lab_tab_' + v)}</button>`).join('');
    const quick = QUICK.map((q) => `<button class="chip" data-act="lab-add" data-id="${q}">${SA.sym(q)}</button>`).join('');
    const checker = `<div class="grid2"><div class="stack"><div class="card"><h2>${SA.t('lab_input')}</h2>
        <input class="txt" id="rx" value="${core.esc(st.text)}" data-act="lab-text" data-live spellcheck="false" aria-label="${SA.t('lab_input')}">
        <p class="muted" style="font-size:.85rem;margin:6px 0 10px">${SA.t('lab_input_hint')}</p><div class="presets">${quick}</div>
        <div class="controls"><button class="btn" data-act="lab-arrow">→</button><button class="btn" data-act="lab-swap">⇄ ${SA.t('lab_swap')}</button></div></div>
        <div id="rxres">${result()}</div></div>
      <div class="card"><h2>${SA.t('lab_library')}</h2><div class="rx-list">${library()}</div></div></div>`;
    el.innerHTML = `<section><div class="eyebrow">${SA.t('nav_lab')}</div><h1 class="page">${SA.t('lab_title')}</h1>
      <p class="lede">${SA.rich(SA.state.simple ? SA.t('lab_lede_simple') : SA.t('lab_lede'))}</p>
      <div class="tabbar" role="tablist">${tabs}</div>${st.tab === 'check' ? checker : decayPanel()}</section>`;
  }
  const redo = () => { const r = document.getElementById('rxres'); if (r) r.innerHTML = result(); };
  const rem = () => mount(document.getElementById('view'));

  Object.assign(SA.acts, {
    'lab-tab': (el) => { st.tab = el.dataset.v; rem(); },
    'lab-text': (el) => { st.text = el.value; redo(); },
    'lab-sqrt': (el) => { st.sqrt_s = el.value === '' ? null : parseFloat(el.value); redo(); },
    'lab-load': (el) => {
      const r = SA.byId(D.reactions, el.dataset.id);
      st.text = r.in.join(' + ') + ' -> ' + r.out.join(' + '); st.sqrt_s = r.sqrt_s != null ? r.sqrt_s : null; rem();
      document.getElementById('view').scrollTo({ top: 0 });
    },
    'lab-add': (el) => {
      const inp = document.getElementById('rx'); const parts = st.text.split('->');
      const side = parts.length > 1 ? 1 : 0;
      parts[side] = (parts[side].trim() ? parts[side].trim() + ' + ' : '') + el.dataset.id;
      st.text = parts.map((x) => x.trim()).join(' -> '); inp.value = st.text; redo();
    },
    'lab-arrow': () => { if (!st.text.includes('->')) { st.text = st.text.trim() + ' -> '; document.getElementById('rx').value = st.text; document.getElementById('rx').focus(); } },
    'lab-swap': () => { const [a, b] = st.text.split('->'); if (b != null) { st.text = b.trim() + ' -> ' + a.trim(); document.getElementById('rx').value = st.text; redo(); } },
    'lab-decay': (el) => { st.decay = el.dataset.id; rem(); },
    'lab-roll': () => { st.seed = (st.seed * 1664525 + 1013904223) >>> 0; rem(); },
  });
  SA.pages.lab = { mount, resize() {} };
})();

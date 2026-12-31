/* SubAtomic — shell: state, i18n, popups, settings, routing. */
(function () {
  'use strict';
  const D = window.SUBATOMIC_DATA;
  const core = window.SubAtomicCore(D);
  const SA = (window.SA = { D, core, pages: {}, acts: {}, state: {}, listeners: [] });
  const embedded = /[?&]embed=1/.test(location.search);
  const DEFAULTS = { lang: 'tr', theme: 'bubble', font: 'editorial', fs: 1, simple: false, page: 'sm' };
  const KEY = 'subatomic.prefs.v2';

  function load() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { /* storage unavailable */ }
    if (!saved.lang) saved.lang = /^tr/i.test(navigator.language || '') ? 'tr' : 'en';
    SA.state = Object.assign({}, DEFAULTS, saved);
    // Deep links: ?theme=paper&lang=en&page=feyn&simple=1 (used by the README gallery)
    try {
      const q = new URLSearchParams(location.search);
      const pick = (k, ok) => { const v = q.get(k); if (v && ok.includes(v)) SA.state[k] = v; };
      pick('theme', ['bubble', 'paper', 'classic', 'contrast']);
      pick('lang', ['tr', 'en']);
      pick('font', ['editorial', 'teknik', 'system']);
      pick('page', ['sm', 'quark', 'feyn', 'lab', 'sim', 'det']);
      if (q.get('simple') === '1') SA.state.simple = true;
    } catch (e) { /* ignore */ }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(SA.state)); } catch (e) { /* ignore */ } }

  // ---------------------------------------------------------------- helpers
  SA.t = function (key, vars) {
    const tab = D.i18n[SA.state.lang] || {};
    let s = tab[key];
    if (s == null) s = (D.i18n.en || {})[key];
    if (s == null) return key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
    return s;
  };
  SA.L = (o) => (o == null ? '' : (typeof o === 'string' ? o : (o[SA.state.lang] || o.en || '')));
  SA.esc = core.esc;
  SA.scripts = core.scripts;
  SA.rich = function (s) {
    return core.scripts(s).replace(/\[\[(\w+)\|([^\]]+)\]\]/g, (m, id, label) => SA.term(id, label));
  };
  SA.term = (id, label) => `<button class="term" data-act="term" data-id="${id}">${label}</button>`;
  SA.sp = function (id, label) {
    const s = core.species.get(id);
    if (!s) return core.esc(id);
    return `<button class="term" data-act="sp" data-id="${core.esc(id)}">${label || core.scripts(s.sym)}</button>`;
  };
  SA.sym = (id) => '<span>' + core.scripts(core.species.get(id).sym) + '</span>';
  SA.massLabel = (s) => (SA.state.lang === 'en' ? String(s).replace(/(\d),(\d)/g, '$1.$2') : s);
  SA.spName = (id) => SA.L(core.species.get(id).name);
  SA.css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  SA.byId = (arr, id) => arr.find((x) => x.id === id);
  SA.fmtMass = (m) => core.fmtMass(m, SA.state.lang);
  SA.charge = (s) => core.frac(s.q3, 3).replace('+0', '0');
  SA.toast = function (msg) {
    const n = document.createElement('div');
    n.className = 'toast'; n.textContent = msg; document.body.appendChild(n);
    setTimeout(() => n.remove(), 2600);
  };
  SA.onChange = (fn) => SA.listeners.push(fn);

  /** Size a canvas to its CSS box at device resolution; returns {ctx,w,h}. */
  SA.fit = function (canvas, ratio) {
    const w = Math.max(300, canvas.clientWidth || canvas.parentElement.clientWidth);
    const h = Math.round(ratio ? w * ratio : canvas.clientHeight || 300);
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const ctx = canvas.getContext('2d');
    if (canvas._w !== w || canvas._h !== h || canvas._d !== dpr) {
      canvas.style.height = h + 'px';
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas._w = w; canvas._h = h; canvas._d = dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  };

  // ------------------------------------------------------------------ dialogs
  SA.dialog = function (html, onClose) {
    closeDialog();
    const scrim = document.createElement('div');
    scrim.className = 'scrim'; scrim.id = 'scrim';
    scrim.innerHTML = `<div class="dialog" role="dialog" aria-modal="true"><button class="icon-btn x" data-act="close" aria-label="${SA.t('close')}">✕</button>${html}</div>`;
    scrim.addEventListener('mousedown', (e) => { if (e.target === scrim) closeDialog(); });
    document.body.appendChild(scrim);
    scrim._onClose = onClose;
    const f = scrim.querySelector('select,input,button.btn'); if (f) f.focus();
    return scrim;
  };
  function closeDialog() {
    const s = document.getElementById('scrim');
    if (s) { if (s._onClose) s._onClose(); s.remove(); }
  }
  SA.closeDialog = closeDialog;

  function simpleBlock(text) {
    return `<div class="simple"><b>${SA.t('simple_label')}</b>${SA.rich(text)}</div>`;
  }

  SA.openTerm = function (id) {
    const g = D.glossary[id];
    if (!g) return;
    const simple = SA.L(g.simple);
    const body = `<p>${SA.rich(SA.L(g.text))}</p>`;
    SA.dialog(`<div class="eyebrow">${SA.t('glossary')}</div><h3>${SA.rich(SA.L(g.title))}</h3>` +
      (SA.state.simple ? simpleBlock(simple) + `<details><summary class="muted">${SA.t('technical')}</summary>${body}</details>` : body + simpleBlock(simple)));
  };

  SA.openSpecies = function (id) {
    const s = core.species.get(id);
    if (!s) return;
    const card = D.particles.find((p) => p.species === id);
    const had = D.hadrons.find((h) => h.id === id);
    const dec = D.decays[id];
    const kindTerm = { quark: 'quark', antiquark: 'antimatter', lepton: 'lepton', antilepton: 'antimatter', gauge: 'boson', scalar: 'boson', meson: 'meson', baryon: 'baryon', antibaryon: 'antimatter', exotic: 'hadron' }[s.kind] || 'hadron';
    let h = `<div class="eyebrow">${SA.t('kind_' + s.kind)}</div><h3>${core.scripts(s.sym)} <span class="muted" style="font-size:1rem">· ${core.esc(SA.L(s.name))}</span></h3>`;
    let desc = '', simple = '';
    if (card) { const tx = card.text[SA.state.lang] || card.text.en; desc = tx.desc; simple = tx.simple; }
    else if (had) { desc = simple = SA.L(had.note); }
    if (SA.state.simple && simple) h += simpleBlock(simple); else if (desc) h += `<p>${SA.rich(desc)}</p>` + (simple && simple !== desc ? simpleBlock(simple) : '');
    h += `<dl class="detail" style="display:grid;grid-template-columns:auto 1fr;gap:6px 14px;font-size:.9rem"><dt class="muted">${SA.term('gev', SA.t('mass'))}</dt><dd class="mono" style="margin:0">${s.m ? SA.fmtMass(s.m) : '≈ 0'}</dd>` +
      `<dt class="muted">${SA.term('charge', SA.t('charge'))}</dt><dd class="mono" style="margin:0">${SA.charge(s)} e</dd>` +
      `<dt class="muted">${SA.term('baryon_number', 'B')}</dt><dd class="mono" style="margin:0">${core.frac(s.b3, 3).replace('+0', '0')}</dd>` +
      `<dt class="muted">${SA.term('lepton_number', 'L')}</dt><dd class="mono" style="margin:0">e ${s.le} · μ ${s.lmu} · τ ${s.ltau}</dd>` +
      (s.S ? `<dt class="muted">${SA.term('strangeness', 'S')}</dt><dd class="mono" style="margin:0">${s.S}</dd>` : '') + `</dl>`;
    if (dec) {
      h += `<h2 style="margin-top:14px">${SA.term('lifetime', SA.t('lifetime'))}: <span class="mono">${core.fmtTime(dec.lifetime_s, SA.state.lang)}</span></h2>`;
      h += dec.channels.slice(0, 4).map((c) => `<div style="margin:5px 0"><span class="mono">${c.br}%</span> → ${c.products.map((p) => SA.sp(p)).join(' + ')}</div>`).join('');
    }
    h += `<p class="muted" style="margin-top:12px">${SA.term(kindTerm, SA.t('learn_more'))}</p>`;
    SA.dialog(h);
  };

  // ----------------------------------------------------------------- settings
  SA.openSettings = function () {
    const st = SA.state;
    const sw = (id, label, colors) => `<button class="swatch" data-act="theme" data-v="${id}" aria-pressed="${st.theme === id}"><i style="background:linear-gradient(90deg,${colors})"></i>${label}</button>`;
    SA.dialog(`<h3>${SA.t('settings')}</h3>
      <div class="field"><label>${SA.t('language')}</label><select data-act="lang">${Object.keys(D.i18n).map((l) => `<option value="${l}" ${st.lang === l ? 'selected' : ''}>${D.i18n[l]._name}</option>`).join('')}</select></div>
      <div class="field"><label>${SA.t('theme')}</label><div class="swatches">
        ${sw('bubble', SA.t('theme_bubble'), '#0b1020 50%,#ff8a3d 50%')}${sw('paper', SA.t('theme_paper'), '#f4efe4 50%,#c2410c 50%')}
        ${sw('classic', SA.t('theme_classic'), '#07080d 50%,#00e5a0 50%')}${sw('contrast', SA.t('theme_contrast'), '#000 50%,#ffee00 50%')}</div></div>
      <div class="field"><label>${SA.t('font')}</label><select data-act="font">
        ${['editorial', 'teknik', 'system'].map((f) => `<option value="${f}" ${st.font === f ? 'selected' : ''}>${SA.t('font_' + f)}</option>`).join('')}</select></div>
      <div class="field"><label>${SA.t('font_size')} · <span id="fsv">${Math.round(st.fs * 100)}%</span></label>
        <input type="range" min="0.85" max="1.5" step="0.05" value="${st.fs}" data-act="fs"></div>
      <div class="field"><label><input type="checkbox" data-act="simple" ${st.simple ? 'checked' : ''}> ${SA.t('simple_mode')}</label><span class="muted">${SA.t('simple_hint')}</span></div>`);
  };

  SA.openAbout = function () {
    SA.dialog(`<div class="eyebrow">${SA.t('about')}</div><h3>Sub<span style="color:var(--accent)">Atomic</span> <span class="mono muted" style="font-size:.9rem">v${D.meta.version}</span></h3>
      <p>${SA.t('about_text')}</p>
      <p class="muted">${SA.t('about_family')}</p>
      <div class="controls"><button class="btn primary" data-act="update">${SA.t('check_update')}</button>
      <a class="btn" href="https://github.com/${D.meta.repo}" target="_blank" rel="noopener">GitHub</a></div>
      <p id="upd" class="muted" style="margin-top:12px"></p>
      <p class="muted" style="font-size:.8rem">${SA.t('about_license')}</p>`);
  };

  function cmpVer(a, b) {
    const pa = a.split('.').map(Number); const pb = b.split('.').map(Number);
    for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0); }
    return 0;
  }
  SA.checkUpdate = async function () {
    const out = document.getElementById('upd');
    const say = (m) => { if (out) out.textContent = m; else SA.toast(m); };
    say(SA.t('upd_checking'));
    try {
      const r = await fetch(`https://api.github.com/repos/${D.meta.repo}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
      if (r.status === 404) return say(SA.t('upd_none'));
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      const latest = String(j.tag_name || '').replace(/^v/, '');
      say(cmpVer(latest, D.meta.version) > 0 ? SA.t('upd_new', { v: latest }) : SA.t('upd_current', { v: D.meta.version }));
    } catch (e) { say(SA.t('upd_fail')); }
  };

  // ---------------------------------------------------------------- applying
  function apply() {
    const r = document.documentElement;
    r.dataset.theme = SA.state.theme; r.dataset.font = SA.state.font; r.lang = SA.state.lang;
    r.style.setProperty('--fs', SA.state.fs);
    document.body.classList.toggle('embedded', embedded);
  }
  SA.set = function (patch, rerender) {
    Object.assign(SA.state, patch); save(); apply();
    SA.listeners.forEach((fn) => fn(SA.state));
    if (rerender !== false) SA.render();
  };

  const PAGES = ['sm', 'quark', 'feyn', 'lab', 'sim', 'det'];
  let current = null;
  SA.render = function () {
    const st = SA.state;
    if (current && current.unmount) current.unmount();
    const nav = PAGES.map((p) => `<button role="tab" data-act="page" data-v="${p}" aria-selected="${st.page === p}">${SA.t('nav_' + p)}</button>`).join('');
    const app = document.getElementById('app');
    app.innerHTML = `<header class="top">
      <div class="brand"><span>Sub<i>Atomic</i></span><small>v${D.meta.version}</small></div>
      <nav class="tabs" role="tablist">${nav}</nav><div class="spacer"></div>
      <div class="tools"><button class="pill" data-act="simple-toggle" aria-pressed="${st.simple}" title="${SA.t('simple_hint')}"><span class="dot"></span>${SA.t('simple_mode')}</button>
      <button class="icon-btn hide-embedded" data-act="settings" title="${SA.t('settings')}" aria-label="${SA.t('settings')}">⚙</button>
      <button class="icon-btn hide-embedded" data-act="about" title="${SA.t('about')}" aria-label="${SA.t('about')}">ⓘ</button></div></header>
      <main id="view"></main>
      <footer class="status"><span id="st-left">${SA.t('status_hint')}</span><span class="spacer"></span><span>${SA.t('lang_name')} · ${SA.t('theme_' + st.theme)}</span></footer>`;
    current = SA.pages[st.page];
    current.mount(document.getElementById('view'));
  };
  SA.status = (m) => { const e = document.getElementById('st-left'); if (e) e.textContent = m; };

  // ------------------------------------------------------------------ events
  Object.assign(SA.acts, {
    close: closeDialog,
    term: (el) => SA.openTerm(el.dataset.id),
    sp: (el) => SA.openSpecies(el.dataset.id),
    page: (el) => SA.set({ page: el.dataset.v }),
    settings: () => SA.openSettings(),
    about: () => SA.openAbout(),
    update: () => SA.checkUpdate(),
    'simple-toggle': () => SA.set({ simple: !SA.state.simple }),
    theme: (el) => { SA.set({ theme: el.dataset.v }, false); document.querySelectorAll('.swatch').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === SA.state.theme)); SA.render(); },
  });
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.matches('select,input')) return;
    const fn = SA.acts[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el, e); }
  });
  document.addEventListener('change', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const a = el.dataset.act;
    if (a === 'lang') { SA.set({ lang: el.value }, false); SA.closeDialog(); SA.render(); SA.openSettings(); }
    else if (a === 'font') SA.set({ font: el.value }, false);
    else if (a === 'simple') SA.set({ simple: el.checked });
    else if (SA.acts[a] && el.matches('select,input') && !el.hasAttribute('data-live')) SA.acts[a](el, e);
  });
  document.addEventListener('input', (e) => {
    const lv = e.target.closest('[data-live]');
    if (lv && SA.acts[lv.dataset.act]) { SA.acts[lv.dataset.act](lv, e); return; }
    const el = e.target.closest('[data-act="fs"]');
    if (el) { SA.set({ fs: parseFloat(el.value) }, false); const v = document.getElementById('fsv'); if (v) v.textContent = Math.round(el.value * 100) + '%'; }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDialog(); });
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => current && current.resize && current.resize(), 120); });

  // Hooks used by the desktop wrapper.
  window.SubAtomicApp = {
    get: () => Object.assign({}, SA.state),
    set: (p) => SA.set(p),
    goto: (p) => SA.set({ page: p }),
    openSettings: () => SA.openSettings(),
    openAbout: () => SA.openAbout(),
    checkUpdate: () => SA.checkUpdate(),
    version: D.meta.version,
  };

  window.addEventListener('DOMContentLoaded', () => { load(); apply(); SA.render(); });
})();

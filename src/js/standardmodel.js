/**
 * SubAtomic — src/js/standardmodel.js
 * Standard Model table: rendering, filtering, search, detail panel.
 */

let smFilter = 'all';
let smSearch = '';

/** Render the particle grid based on current filter + search. */
function buildSMTable() {
  const table = document.getElementById('smTable');
  table.innerHTML = '';

  const groups = [
    { label: '1. Nesil Fermionlar', types: ['quark', 'lepton'], gens: [1] },
    { label: '2. Nesil Fermionlar', types: ['quark', 'lepton'], gens: [2] },
    { label: '3. Nesil Fermionlar', types: ['quark', 'lepton'], gens: [3] },
    { label: 'Gauge Bozonlar',      types: ['gauge'],           gens: [null] },
    { label: 'Skeler Bozon',        types: ['scalar'],          gens: [null] },
  ];

  groups.forEach(g => {
    let particles = SM_PARTICLES.filter(p =>
      g.types.includes(p.type) &&
      (g.gens[0] === null ? p.gen === null : g.gens.includes(p.gen))
    );

    // Apply type filter
    if (smFilter !== 'all') particles = particles.filter(p => p.type === smFilter);

    // Apply search
    if (smSearch) {
      particles = particles.filter(p =>
        p.name.toLowerCase().includes(smSearch) ||
        p.sym.toLowerCase().includes(smSearch) ||
        p.id.toLowerCase().includes(smSearch)
      );
    }

    if (particles.length === 0) return;

    // Group header
    const header = document.createElement('div');
    header.className = 'sm-group-header';
    header.textContent = g.label;
    table.appendChild(header);

    // Cards
    particles.forEach(p => {
      const card = document.createElement('div');
      card.className = `sm-card t-${p.type}`;
      card.style.color = p.color;
      card.setAttribute('role', 'gridcell');
      card.setAttribute('tabindex', '0');
      card.setAttribute('aria-label', p.name);
      card.innerHTML = `
        ${p.gen ? `<div class="sm-gen">${p.gen}</div>` : ''}
        <div class="sm-sym">${p.sym}</div>
        <div class="sm-name">${p.name.split(' ')[0]}</div>
        <div class="sm-mass">${p.mass}</div>
      `;
      card.addEventListener('click',  () => selectSMParticle(p, card));
      card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') selectSMParticle(p, card); });
      table.appendChild(card);
    });
  });
}

/**
 * Show detail panel for a selected particle.
 * @param {object} p  — particle data object
 * @param {Element} card — the clicked card element
 */
function selectSMParticle(p, card) {
  document.querySelectorAll('.sm-card').forEach(c => c.classList.remove('selected'));
  card.classList.add('selected');

  document.getElementById('smEmpty').style.display = 'none';
  const content = document.getElementById('smDetailContent');
  content.style.display = 'block';

  // Build interaction tag HTML
  const interactionColors = {
    'EM':     'var(--c-gauge)',
    'Güçlü':  'var(--c-quark)',
    'Zayıf':  'var(--c-lepton)',
  };
  const tagHTML = p.interactions.map(i =>
    `<span class="interaction-tag" style="color:${interactionColors[i] || 'var(--accent)'};">${i}</span>`
  ).join('');

  content.innerHTML = `
    <div class="detail-symbol" style="color:${p.color}">${p.sym}</div>
    <div class="detail-name"   style="color:${p.color}">${p.name}</div>
    <div class="detail-class">${p.type.toUpperCase()} — ${p.interactions.join(' / ')}</div>
    <div class="detail-props">
      <div class="prop-row"><span class="prop-k">Kütle</span>        <span class="prop-v" style="color:${p.color}">${p.mass}</span></div>
      <div class="prop-row"><span class="prop-k">Elektrik Yük</span> <span class="prop-v">${p.charge} e</span></div>
      <div class="prop-row"><span class="prop-k">Spin</span>         <span class="prop-v">${p.spin} ℏ</span></div>
      <div class="prop-row"><span class="prop-k">Nesil</span>        <span class="prop-v">${p.gen ?? 'N/A'}</span></div>
      <div class="prop-row"><span class="prop-k">Antiparçacık</span> <span class="prop-v">${p.antiparticle}</span></div>
    </div>
    <div class="detail-desc">${p.desc}</div>
    <div class="detail-fact">
      <strong>⚡ Tarihsel Not</strong><br>${p.fact}
    </div>
    <div>
      <div class="section-label">Etkileşimler</div>
      <div class="interaction-tags">${tagHTML}</div>
    </div>
  `;
}

/** Set particle type filter. */
function setSMFilter(f, el) {
  smFilter = f;
  document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
  el.classList.add('active');
  buildSMTable();
}

/** Live search handler. */
function filterSM() {
  smSearch = document.getElementById('smSearch').value.toLowerCase().trim();
  buildSMTable();
}

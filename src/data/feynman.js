/**
 * SubAtomic — src/data/feynman.js
 * Feynman diagram definitions.
 *
 * vertexPoints : normalized (0–1) x/y positions in canvas space.
 *               Index 0 is unused so edges can reference 1-based indices.
 * edges        : array of { from, to, type, label, arrow?, anti? }
 *   type       : 'fermion' | 'photon' | 'gluon' | 'wboson' | 'scalar'
 */
const FEYNMAN_DIAGRAMS = [
  {
    id: 'qed_ee',
    name: 'e⁺e⁻ → μ⁺μ⁻',
    cat: 'QED',
    eq: 'e⁺ + e⁻ → γ* → μ⁺ + μ⁻',
    coupling: 'α ≈ 1/137',
    desc: 'Elektron-pozitron çifti bir sanal foton aracılığıyla müon çiftine dönüşür. QED\'nin en güzel deneyi.',
    vertexPoints: [
      null,                        // 0 — unused
      { x: 0.15, y: 0.30 },       // 1 — e⁻ in
      { x: 0.15, y: 0.70 },       // 2 — e⁺ in
      { x: 0.50, y: 0.50 },       // 3 — vertex 1 (EM)
      { x: 0.50, y: 0.50 },       // 4 — same vertex (photon propagator)  ← reused
      { x: 0.85, y: 0.30 },       // 5 — μ⁻ out
      { x: 0.85, y: 0.70 },       // 6 — μ⁺ out
    ],
    edges: [
      { from: 1, to: 3, type: 'fermion', label: 'e⁻', arrow: true },
      { from: 2, to: 3, type: 'fermion', label: 'e⁺', arrow: true, anti: true },
      { from: 3, to: 4, type: 'photon',  label: 'γ*' },
      { from: 4, to: 5, type: 'fermion', label: 'μ⁻', arrow: true },
      { from: 4, to: 6, type: 'fermion', label: 'μ⁺', arrow: true, anti: true },
    ],
  },

  {
    id: 'qcd_qqg',
    name: 'Kuark–Gluon Vertex',
    cat: 'QCD',
    eq: 'q → q + g',
    coupling: 'αs ≈ 0.12',
    desc: 'Kuarkın gluon yayması. Güçlü nükleer kuvvetin temel vertex\'i. Renk yükü değişimi gerçekleşir.',
    vertexPoints: [
      null,
      { x: 0.15, y: 0.50 },  // 1 — quark in
      { x: 0.55, y: 0.50 },  // 2 — vertex
      { x: 0.85, y: 0.28 },  // 3 — quark out
      { x: 0.85, y: 0.72 },  // 4 — gluon out
    ],
    edges: [
      { from: 1, to: 2, type: 'fermion', label: 'q (gelen)', arrow: true },
      { from: 2, to: 3, type: 'fermion', label: 'q (giden)', arrow: true },
      { from: 2, to: 4, type: 'gluon',   label: 'g' },
    ],
  },

  {
    id: 'weak_beta',
    name: 'Beta Bozunması (β⁻)',
    cat: 'Zayıf',
    eq: 'n → p + e⁻ + ν̄ₑ',
    coupling: 'GF ≈ 1.17×10⁻⁵ GeV⁻²',
    desc: 'Nötronun proton, elektron ve antinötrinoya bozunması. W⁻ bozonu aracılık eder.',
    vertexPoints: [
      null,
      { x: 0.10, y: 0.50 },  // 1 — neutron
      { x: 0.42, y: 0.50 },  // 2 — vertex 1 (n→p+W)
      { x: 0.76, y: 0.50 },  // 3 — vertex 2 (W→eν)
      { x: 0.90, y: 0.25 },  // 4 — proton out
      { x: 0.90, y: 0.62 },  // 5 — e⁻ out
      { x: 0.90, y: 0.78 },  // 6 — ν̄ₑ out
    ],
    edges: [
      { from: 1, to: 2, type: 'fermion', label: 'n',   arrow: true },
      { from: 2, to: 4, type: 'fermion', label: 'p',   arrow: true },
      { from: 2, to: 3, type: 'wboson',  label: 'W⁻' },
      { from: 3, to: 5, type: 'fermion', label: 'e⁻',  arrow: true },
      { from: 3, to: 6, type: 'fermion', label: 'ν̄ₑ', arrow: true, anti: true },
    ],
  },

  {
    id: 'higgs_ggH',
    name: 'Higgs Üretimi (ggH)',
    cat: 'Higgs',
    eq: 'g + g → t loop → H⁰',
    coupling: 'λt ≈ 1',
    desc: 'LHC\'deki en önemli Higgs üretim mekanizması: gluon-gluon füzyonu, top kuark döngüsü aracılığıyla.',
    vertexPoints: [
      null,
      { x: 0.10, y: 0.28 },  // 1 — gluon 1
      { x: 0.10, y: 0.72 },  // 2 — gluon 2
      { x: 0.38, y: 0.28 },  // 3 — top loop top-left
      { x: 0.38, y: 0.72 },  // 4 — top loop bottom-left
      { x: 0.62, y: 0.50 },  // 5 — top loop right vertex
      { x: 0.90, y: 0.50 },  // 6 — Higgs out
    ],
    edges: [
      { from: 1, to: 3, type: 'gluon',   label: 'g' },
      { from: 2, to: 4, type: 'gluon',   label: 'g' },
      { from: 3, to: 4, type: 'fermion', label: 't', arrow: true },
      { from: 4, to: 5, type: 'fermion', label: 't', arrow: true },
      { from: 5, to: 3, type: 'fermion', label: 't', arrow: true },
      { from: 5, to: 6, type: 'scalar',  label: 'H⁰' },
    ],
  },

  {
    id: 'compton',
    name: 'Compton Saçılması',
    cat: 'QED',
    eq: 'e⁻ + γ → e⁻ + γ',
    coupling: 'α ≈ 1/137',
    desc: 'Fotonun serbest elektrondan saçılması. X-ışını fiziğinde kritik öneme sahip.',
    vertexPoints: [
      null,
      { x: 0.10, y: 0.30 },  // 1 — e⁻ in
      { x: 0.10, y: 0.70 },  // 2 — γ in
      { x: 0.38, y: 0.50 },  // 3 — vertex 1
      { x: 0.62, y: 0.50 },  // 4 — vertex 2
      { x: 0.90, y: 0.30 },  // 5 — e⁻ out
      { x: 0.90, y: 0.70 },  // 6 — γ out
    ],
    edges: [
      { from: 1, to: 3, type: 'fermion', label: 'e⁻ (gelen)', arrow: true },
      { from: 2, to: 3, type: 'photon',  label: 'γ (gelen)' },
      { from: 3, to: 4, type: 'fermion', label: 'e⁻ (sanal)', arrow: true },
      { from: 4, to: 5, type: 'fermion', label: 'e⁻ (giden)', arrow: true },
      { from: 4, to: 6, type: 'photon',  label: 'γ (giden)' },
    ],
  },

  {
    id: 'pair_prod',
    name: 'Çift Üretimi',
    cat: 'QED',
    eq: 'γ + γ → e⁺ + e⁻',
    coupling: 'α ≈ 1/137',
    desc: 'İki foton çarpışarak elektron-pozitron çifti üretir. E=mc² doğrudan görünür.',
    vertexPoints: [
      null,
      { x: 0.10, y: 0.30 },
      { x: 0.10, y: 0.70 },
      { x: 0.38, y: 0.50 },
      { x: 0.62, y: 0.50 },
      { x: 0.90, y: 0.30 },
      { x: 0.90, y: 0.70 },
    ],
    edges: [
      { from: 1, to: 3, type: 'photon',  label: 'γ₁' },
      { from: 2, to: 3, type: 'photon',  label: 'γ₂' },
      { from: 3, to: 4, type: 'fermion', label: 'e⁻ (sanal)', arrow: true },
      { from: 4, to: 5, type: 'fermion', label: 'e⁻', arrow: true },
      { from: 4, to: 6, type: 'fermion', label: 'e⁺', arrow: true, anti: true },
    ],
  },
];

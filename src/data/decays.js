/**
 * SubAtomic — src/data/decays.js
 * Radioactive / particle decay chain definitions.
 *
 * Each entry describes a particle and its decay tree.
 * tree.children is recursive: each child can have its own children
 * to represent multi-step chains.
 */
const DECAY_CHAINS = [
  {
    id: 'muon',
    name: 'Müon',
    sym: 'μ⁻',
    halflife: '2.197 µs',
    color: 'var(--c-lepton)',
    steps: [
      { from: 'μ⁻', to: ['e⁻', 'ν̄ₑ', 'νμ'], type: 'Zayıf (W⁻)' },
    ],
    tree: {
      node: 'μ⁻', color: 'var(--c-lepton)',
      children: [
        { node: 'e⁻',  color: 'var(--c-lepton)', children: [] },
        { node: 'ν̄ₑ', color: 'var(--c-lepton)', children: [] },
        { node: 'νμ',  color: 'var(--c-lepton)', children: [] },
      ],
    },
  },

  {
    id: 'neutron',
    name: 'Nötron',
    sym: 'n⁰',
    halflife: '881.5 s',
    color: 'var(--c-hadron)',
    steps: [
      { from: 'n⁰', to: ['p⁺', 'e⁻', 'ν̄ₑ'], type: 'Zayıf β⁻ bozunması' },
    ],
    tree: {
      node: 'n⁰', color: 'var(--c-hadron)',
      children: [
        { node: 'p⁺',  color: 'var(--c-hadron)', children: [] },
        { node: 'e⁻',  color: 'var(--c-lepton)', children: [] },
        { node: 'ν̄ₑ', color: 'var(--c-lepton)', children: [] },
      ],
    },
  },

  {
    id: 'tau',
    name: 'Tau Leptonu',
    sym: 'τ⁻',
    halflife: '290.3 fs',
    color: 'var(--c-lepton)',
    steps: [
      {
        from: 'τ⁻',
        to: [
          'μ⁻ + ν̄μ + ντ (17.4%)',
          'e⁻ + ν̄ₑ + ντ (17.8%)',
          'π⁻ + ντ (10.9%)',
          'π⁻ + π⁰ + ντ (25.5%)',
        ],
        type: 'Zayıf (W⁻)',
      },
    ],
    tree: {
      node: 'τ⁻', color: 'var(--c-lepton)',
      children: [
        { node: 'μ⁻ + ν̄μ + ντ', color: 'var(--c-lepton)', note: '17.4%', children: [] },
        { node: 'e⁻ + ν̄ₑ + ντ', color: 'var(--c-lepton)', note: '17.8%', children: [] },
        { node: 'π⁻ + ντ',        color: 'var(--c-hadron)', note: '10.9%', children: [] },
        { node: 'π⁻π⁰ + ντ',     color: 'var(--c-hadron)', note: '25.5%', children: [] },
      ],
    },
  },

  {
    id: 'higgs',
    name: 'Higgs Bozonu',
    sym: 'H⁰',
    halflife: '~1.6×10⁻²² s',
    color: 'var(--c-scalar)',
    steps: [
      {
        from: 'H⁰',
        to: [
          'bb̄ (58.2%)',
          'WW* (21.4%)',
          'gg (8.2%)',
          'ττ̄ (6.3%)',
          'ZZ* (2.6%)',
          'γγ (0.23%)',
        ],
        type: 'Yukawa / Gauge',
      },
    ],
    tree: {
      node: 'H⁰', color: 'var(--c-scalar)',
      children: [
        { node: 'bb̄',  color: 'var(--c-quark)',  note: '58.2%', children: [] },
        { node: 'WW*', color: 'var(--c-gauge)',  note: '21.4%', children: [] },
        { node: 'gg',  color: 'var(--c-gauge)',  note: '8.2%',  children: [] },
        { node: 'ττ̄', color: 'var(--c-lepton)', note: '6.3%',  children: [] },
        { node: 'ZZ*', color: 'var(--c-gauge)',  note: '2.6%',  children: [] },
        { node: 'γγ',  color: 'var(--c-gauge)',  note: '0.23%', children: [] },
      ],
    },
  },

  {
    id: 'pion_plus',
    name: 'Pyon π⁺',
    sym: 'π⁺',
    halflife: '26.03 ns',
    color: 'var(--c-hadron)',
    steps: [
      {
        from: 'π⁺',
        to: ['μ⁺ + νμ (99.99%)', 'e⁺ + νₑ (0.01%)'],
        type: 'Zayıf',
      },
    ],
    tree: {
      node: 'π⁺', color: 'var(--c-hadron)',
      children: [
        {
          node: 'μ⁺ + νμ', color: 'var(--c-lepton)', note: '99.99%',
          children: [
            { node: 'e⁺ + νₑ + ν̄μ', color: 'var(--c-lepton)', note: 'μ⁺ bozunması', children: [] },
          ],
        },
        { node: 'e⁺ + νₑ', color: 'var(--c-lepton)', note: '0.01%', children: [] },
      ],
    },
  },

  {
    id: 'w',
    name: 'W⁺ Bozonu',
    sym: 'W⁺',
    halflife: '~3×10⁻²⁵ s',
    color: 'var(--c-gauge)',
    steps: [
      {
        from: 'W⁺',
        to: [
          'e⁺ + νₑ (10.7%)',
          'μ⁺ + νμ (10.7%)',
          'τ⁺ + ντ (10.7%)',
          'ud̄ quark çifti (67.6%)',
        ],
        type: 'Zayıf',
      },
    ],
    tree: {
      node: 'W⁺', color: 'var(--c-gauge)',
      children: [
        { node: 'e⁺ + νₑ', color: 'var(--c-lepton)', note: '10.7%', children: [] },
        { node: 'μ⁺ + νμ', color: 'var(--c-lepton)', note: '10.7%', children: [] },
        { node: 'τ⁺ + ντ', color: 'var(--c-lepton)', note: '10.7%', children: [] },
        { node: 'ud̄',      color: 'var(--c-quark)',  note: '67.6%', children: [] },
      ],
    },
  },
];

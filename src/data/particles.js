/**
 * SubAtomic — src/data/particles.js
 * Standard Model particle data — all 17 fundamental particles.
 *
 * Fields:
 *   id           {string}  — unique identifier
 *   name         {string}  — Turkish display name
 *   sym          {string}  — LaTeX-style symbol (unicode)
 *   type         {string}  — 'quark' | 'lepton' | 'gauge' | 'scalar'
 *   gen          {number|null} — generation (1–3), null for bosons
 *   mass         {string}  — mass with unit
 *   charge       {string}  — electric charge in units of e
 *   spin         {string}  — spin in units of ℏ
 *   antiparticle {string}  — antiparticle symbol
 *   color        {string}  — CSS variable for UI color
 *   interactions {string[]}— list of forces particle participates in
 *   desc         {string}  — short Turkish description
 *   fact         {string}  — historical / interesting fact
 */
const SM_PARTICLES = [
  /* ── Quarks ──────────────────────────── */
  {
    id: 'u', name: 'Up Kuark', sym: 'u',
    type: 'quark', gen: 1,
    mass: '2.3 MeV', charge: '+2/3', spin: '1/2', antiparticle: 'ū',
    color: 'var(--c-quark)',
    interactions: ['EM', 'Güçlü', 'Zayıf'],
    desc: 'En hafif kuark. Proton (uud) ve nötronun (udd) temel bileşenidir.',
    fact: 'Up kuark, Kuark modeli 1964\'te Gell-Mann ve Zweig tarafından önerildiğinde teorik bir kavramdı. 1968\'de SLAC deneyleriyle varlığı doğrulandı.',
  },
  {
    id: 'd', name: 'Down Kuark', sym: 'd',
    type: 'quark', gen: 1,
    mass: '4.8 MeV', charge: '-1/3', spin: '1/2', antiparticle: 'd̄',
    color: 'var(--c-quark)',
    interactions: ['EM', 'Güçlü', 'Zayıf'],
    desc: 'İkinci en hafif kuark. Up kuark ile birlikte proton ve nötronu oluşturur.',
    fact: 'Beta bozunmasında nötron içindeki bir down kuark up kuarka dönüşür: d → u + e⁻ + ν̄ₑ',
  },
  {
    id: 'c', name: 'Charm Kuark', sym: 'c',
    type: 'quark', gen: 2,
    mass: '1.28 GeV', charge: '+2/3', spin: '1/2', antiparticle: 'c̄',
    color: 'var(--c-quark)',
    interactions: ['EM', 'Güçlü', 'Zayıf'],
    desc: '2. nesil up-tipi kuark. 1974\'te J/ψ mezonunda keşfedildi ("Kasım Devrimi").',
    fact: 'Charm kuarkın keşfi parçacık fiziğine "Kasım Devrimi" adını verdi. Stanford ve Brookhaven aynı anda bağımsız keşfetti.',
  },
  {
    id: 's', name: 'Strange Kuark', sym: 's',
    type: 'quark', gen: 2,
    mass: '95 MeV', charge: '-1/3', spin: '1/2', antiparticle: 's̄',
    color: 'var(--c-quark)',
    interactions: ['EM', 'Güçlü', 'Zayıf'],
    desc: '"Garip" parçacıkların yapısını açıklamak için önerilen kuark.',
    fact: 'Strange kuark, kozmik ışın çalışmalarında "garip" davranan parçacıkları açıklamak için 1960\'larda önerildi.',
  },
  {
    id: 't', name: 'Top Kuark', sym: 't',
    type: 'quark', gen: 3,
    mass: '173.1 GeV', charge: '+2/3', spin: '1/2', antiparticle: 't̄',
    color: 'var(--c-quark)',
    interactions: ['EM', 'Güçlü', 'Zayıf'],
    desc: 'En ağır temel parçacık (~altın atomu ağırlığı). 1995\'te Tevatron\'da keşfedildi.',
    fact: 'Top kuark o kadar ağırdır ki hadronlaşmadan önce bozunur. "Çıplak" kuark özelliklerini doğrudan ölçmemizi sağlar.',
  },
  {
    id: 'b', name: 'Bottom Kuark', sym: 'b',
    type: 'quark', gen: 3,
    mass: '4.18 GeV', charge: '-1/3', spin: '1/2', antiparticle: 'b̄',
    color: 'var(--c-quark)',
    interactions: ['EM', 'Güçlü', 'Zayıf'],
    desc: '"Beauty" veya "bottom" kuark. 1977\'de Fermilab\'da Υ (upsilon) mezonunda keşfedildi.',
    fact: 'B mezonlarındaki CP ihlali, madde-antimadde asimetrisini açıklamaya yardımcı olur — bu yüzden BaBar ve Belle deneyleri kuruldu.',
  },

  /* ── Leptons ──────────────────────────── */
  {
    id: 'e', name: 'Elektron', sym: 'e⁻',
    type: 'lepton', gen: 1,
    mass: '0.511 MeV', charge: '-1', spin: '1/2', antiparticle: 'e⁺',
    color: 'var(--c-lepton)',
    interactions: ['EM', 'Zayıf'],
    desc: 'Tüm atomların yörüngelerinde bulunan negatif yüklü temel parçacık. Kimyanın temeli.',
    fact: 'Elektron 1897\'de J.J. Thomson tarafından keşfedildi. Yarı ömrü >6.6×10²⁸ yıl — evrenin yaşından trilyon kez uzun.',
  },
  {
    id: 'nue', name: 'Elektron Nötrinosu', sym: 'νₑ',
    type: 'lepton', gen: 1,
    mass: '<2 eV', charge: '0', spin: '1/2', antiparticle: 'ν̄ₑ',
    color: 'var(--c-lepton)',
    interactions: ['Zayıf'],
    desc: 'Elektron ailesinin nötrinosu. Beta bozunmasında üretilir. Maddeyle neredeyse etkileşmez.',
    fact: 'Her saniye parmağınızdan 65 milyar güneş nötrinosu geçer. Neredeyse hiçbiri fark edilmez.',
  },
  {
    id: 'mu', name: 'Müon', sym: 'μ⁻',
    type: 'lepton', gen: 2,
    mass: '105.7 MeV', charge: '-1', spin: '1/2', antiparticle: 'μ⁺',
    color: 'var(--c-lepton)',
    interactions: ['EM', 'Zayıf'],
    desc: 'Elektronun ağır kardeşi (~207×). Kozmik ışın yağmurunun en büyük bileşeni.',
    fact: 'Müonlar 2.2 µs yarı ömre sahiptir ama özel rölativisite (zaman genişlemesi) sayesinde yeryüzüne ulaşırlar — canlı görelilik kanıtı!',
  },
  {
    id: 'numu', name: 'Müon Nötrinosu', sym: 'νμ',
    type: 'lepton', gen: 2,
    mass: '<0.19 MeV', charge: '0', spin: '1/2', antiparticle: 'ν̄μ',
    color: 'var(--c-lepton)',
    interactions: ['Zayıf'],
    desc: 'Müon ailesinin nötrinosu. Pyon bozunmalarında bolca üretilir.',
    fact: '1962\'de Leon Lederman, Melvin Schwartz ve Jack Steinberger tarafından keşfedildi. Nobel Ödülü getirdi.',
  },
  {
    id: 'tau', name: 'Tau Leptonu', sym: 'τ⁻',
    type: 'lepton', gen: 3,
    mass: '1776.9 MeV', charge: '-1', spin: '1/2', antiparticle: 'τ⁺',
    color: 'var(--c-lepton)',
    interactions: ['EM', 'Zayıf'],
    desc: 'En ağır lepton. Protondan bile ağır! Çok kısa ömürlü (~290 fs).',
    fact: 'Tau 1975\'te Stanford\'da Martin Perl tarafından keşfedildi. 1995 Nobel Fizik Ödülü\'ne layık görüldü.',
  },
  {
    id: 'nutau', name: 'Tau Nötrinosu', sym: 'ντ',
    type: 'lepton', gen: 3,
    mass: '<18.2 MeV', charge: '0', spin: '1/2', antiparticle: 'ν̄τ',
    color: 'var(--c-lepton)',
    interactions: ['Zayıf'],
    desc: 'Tau ailesinin nötrinosu. 2000\'de DONUT deneyi ile Fermilab\'da doğrudan gözlemlendi.',
    fact: 'Tau nötrinosu teorik olarak öngörüldükten 25 yıl sonra, 2000\'de DONUT deneyi ile keşfedildi.',
  },

  /* ── Gauge Bosons ─────────────────────── */
  {
    id: 'gamma', name: 'Foton', sym: 'γ',
    type: 'gauge', gen: null,
    mass: '0', charge: '0', spin: '1', antiparticle: 'γ (kendi)',
    color: 'var(--c-gauge)',
    interactions: ['EM'],
    desc: 'Elektromanyetik kuvvetin taşıyıcısı. Işık, X-ışını, radyo dalgaları — hepsi fotondur.',
    fact: 'Foton hem dalga hem parçacık gibi davranır (dalga-parçacık dualitesi). Einstein bu özelliği açıkladığı için Nobel almıştır.',
  },
  {
    id: 'gluon', name: 'Gluon', sym: 'g',
    type: 'gauge', gen: null,
    mass: '0', charge: '0', spin: '1', antiparticle: 'g (kendi)',
    color: 'var(--c-gauge)',
    interactions: ['Güçlü'],
    desc: 'Güçlü nükleer kuvvetin taşıyıcısı. Kuarkları birbirine "yapıştırır". Renk yükü taşır.',
    fact: '8 farklı gluon türü vardır (renk-antirenk kombinasyonu). Gluonlar birbirleriyle de etkileşir — fotonların yapamadığı bir şey!',
  },
  {
    id: 'w', name: 'W Bozonu', sym: 'W±',
    type: 'gauge', gen: null,
    mass: '80.4 GeV', charge: '±1', spin: '1', antiparticle: 'W∓',
    color: 'var(--c-gauge)',
    interactions: ['Zayıf'],
    desc: 'Zayıf nükleer kuvvetin yüklü taşıyıcısı. Radyoaktif beta bozunmasına aracılık eder.',
    fact: 'W bozonu 1983\'te CERN\'de Carlo Rubbia ve Simon van der Meer liderliğinde keşfedildi. Hemen Nobel getirdi.',
  },
  {
    id: 'z', name: 'Z Bozonu', sym: 'Z⁰',
    type: 'gauge', gen: null,
    mass: '91.2 GeV', charge: '0', spin: '1', antiparticle: 'Z⁰ (kendi)',
    color: 'var(--c-gauge)',
    interactions: ['Zayıf'],
    desc: 'Zayıf kuvvetin nötr taşıyıcısı. Nötrino saçılmalarına aracılık eder.',
    fact: 'Z bozonunun kütlesi son derece hassas ölçülmüştür: 91.1876 ± 0.0021 GeV. LEP\'te milyonlarca Z üretildi.',
  },

  /* ── Scalar Boson ─────────────────────── */
  {
    id: 'higgs', name: 'Higgs Bozonu', sym: 'H⁰',
    type: 'scalar', gen: null,
    mass: '125.1 GeV', charge: '0', spin: '0', antiparticle: 'H⁰ (kendi)',
    color: 'var(--c-scalar)',
    interactions: ['EM', 'Zayıf', 'Güçlü'],
    desc: '"Tanrı Parçacığı". Diğer parçacıklara kütle veren Higgs alanının kuantum uyarımı. 2012\'de LHC\'de keşfedildi.',
    fact: 'Higgs, 1964\'te Peter Higgs tarafından önerildi. 48 yıl sonra 2012\'de LHC\'de bulundu. 2013 Nobel Ödülü verildi.',
  },
];

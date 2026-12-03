/*
 * SubAtomic core — pure logic shared by the web app, the desktop app and the Node package.
 * No DOM access in here. UMD: `SubAtomicCore(data)` returns the API.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.SubAtomicCore = factory;
})(typeof self !== 'undefined' ? self : this, function SubAtomicCore(data) {
  'use strict';

  const species = new Map(data.species.map((s) => [s.id, s]));
  const decays = data.decays || {};
  const MACRON = '̄';

  // ---------------------------------------------------------------- formatting
  const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '−' };
  const SUPMAP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻', '+': '⁺' };

  function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  /** Escape text and turn unicode super/subscripts into <sup>/<sub> so every font renders them. */
  function scripts(text) {
    return esc(text)
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, (m) => '<sup>' + [...m].map((c) => SUP[c]).join('') + '</sup>')
      .replace(/ₑ/g, '<sub>e</sub>');
  }

  function toSup(str) { return [...String(str)].map((c) => SUPMAP[c] || c).join(''); }

  function trimZeros(s) { return s.indexOf('.') >= 0 ? s.replace(/0+$/, '').replace(/\.$/, '') : s; }

  function num(x, lang) {
    const s = String(x);
    return lang === 'tr' ? s.replace('.', ',') : s;
  }

  function fmtMass(m, lang) {
    if (m === 0) return '0';
    let s;
    if (m >= 1000) s = trimZeros((m / 1000).toPrecision(4)) + ' TeV';
    else if (m >= 1) s = trimZeros(m.toPrecision(5)) + ' GeV';
    else if (m >= 1e-3) s = trimZeros((m * 1e3).toPrecision(4)) + ' MeV';
    else s = trimZeros((m * 1e6).toPrecision(3)) + ' keV';
    return num(s, lang);
  }

  function sci(x, digits, lang) {
    if (x === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(x)));
    const m = x / Math.pow(10, e);
    const ms = trimZeros(m.toFixed(digits == null ? 1 : digits));
    return num(ms, lang) + '×10' + toSup(String(e).replace('-', '-'));
  }

  function fmtTime(s, lang) {
    if (s >= 86400) return num(trimZeros((s / 86400).toFixed(1)), lang) + ' d';
    if (s >= 60) return num(trimZeros((s / 60).toFixed(1)), lang) + ' min';
    if (s >= 1) return num(trimZeros(s.toFixed(1)), lang) + ' s';
    return sci(s, 1, lang) + ' s';
  }

  function gcd(a, b) { return b ? gcd(b, a % b) : a; }

  function frac(n, div) {
    if (n === 0) return '0';
    const sign = n < 0 ? '−' : '+';
    const a = Math.abs(n);
    if (div === 1) return sign + a;
    if (a % div === 0) return sign + a / div;
    const g = gcd(a, div);
    return sign + a / g + '/' + div / g;
  }

  // ------------------------------------------------------------------- species
  const LAWS = [
    { id: 'Q', key: 'q3', div: 3 },
    { id: 'B', key: 'b3', div: 3 },
    { id: 'Le', key: 'le', div: 1 },
    { id: 'Lmu', key: 'lmu', div: 1 },
    { id: 'Ltau', key: 'ltau', div: 1 },
  ];

  const alias = new Map();
  for (const s of data.species) {
    alias.set(s.id.toLowerCase(), s.id);
    alias.set(s.sym, s.id);
    alias.set(s.name.en.toLowerCase().replace(/\s+/g, ''), s.id);
  }
  alias.set('e', 'e-'); alias.set('electron', 'e-'); alias.set('positron', 'e+');
  alias.set('mu', 'mu-'); alias.set('tau', 'tau-'); alias.set('nu', 'nu_e');
  alias.set('pi', 'pi+'); alias.set('antiproton', 'anti_p'); alias.set('pbar', 'anti_p');
  alias.set('higgs', 'H'); alias.set('w', 'W+'); alias.set('photon', 'gamma'); alias.set('gluon', 'g');

  function resolveId(token) {
    let t = String(token).trim();
    if (!t) return null;
    if (species.has(t)) return t;
    const low = t.toLowerCase();
    if (alias.has(t)) return alias.get(t);
    if (alias.has(low)) return alias.get(low);
    if (t.endsWith('~') || t.endsWith('bar')) {
      const base = resolveId(t.replace(/(~|bar)$/, ''));
      if (base && species.has('anti_' + base)) return 'anti_' + base;
      if (base && species.get(base).anti) return species.get(base).anti;
    }
    return null;
  }

  function parseReaction(text) {
    const norm = String(text).replace(/→|=>|-->/g, '->');
    const halves = norm.split('->');
    if (halves.length !== 2) return { ins: [], outs: [], unknown: [], error: 'arrow' };
    const side = (s) => s.trim().split(/\s\+\s/).map((x) => x.trim()).filter(Boolean);
    const unknown = [];
    const conv = (arr) => arr.map((tok) => {
      const id = resolveId(tok);
      if (!id) unknown.push(tok);
      return id;
    }).filter(Boolean);
    return { ins: conv(side(halves[0])), outs: conv(side(halves[1])), unknown };
  }

  function sum(ids, key) { return ids.reduce((a, id) => a + species.get(id)[key], 0); }

  function checkReaction(ins, outs, opts) {
    opts = opts || {};
    if (!ins.length || !outs.length) {
      return { mode: ins.length === 1 ? 'decay' : 'collision', rows: [], strangeness: { in: 0, out: 0, changed: false }, energy: null, violated: ['empty'], allowed: false, weakOnly: false, empty: true };
    }
    const mode = ins.length === 1 ? 'decay' : 'collision';
    const rows = LAWS.map((l) => {
      const a = sum(ins, l.key);
      const b = sum(outs, l.key);
      return { id: l.id, in: a, out: b, inStr: frac(a, l.div), outStr: frac(b, l.div), ok: a === b };
    });
    const sIn = sum(ins, 'S');
    const sOut = sum(outs, 'S');
    const mIn = sum(ins, 'm');
    const mOut = opts.virtualOut ? 0 : sum(outs, 'm');
    const avail = mode === 'decay' ? mIn : (opts.sqrt_s != null ? Math.max(opts.sqrt_s, 0) : mIn);
    const energy = { mode, avail, needed: mOut, ok: avail + 1e-9 >= mOut };
    const violated = rows.filter((r) => !r.ok).map((r) => r.id);
    if (!energy.ok) violated.push('E');
    const allowed = violated.length === 0;
    return {
      mode, rows, energy, violated, allowed,
      strangeness: { in: sIn, out: sOut, changed: sIn !== sOut },
      weakOnly: allowed && sIn !== sOut,
    };
  }

  /** Species that would balance the quantum numbers if added to the output side. */
  function suggestBalance(ins, outs) {
    const keys = ['q3', 'b3', 'le', 'lmu', 'ltau'];
    const d = keys.map((k) => sum(ins, k) - sum(outs, k));
    if (d.every((x) => x === 0)) return [];
    const order = { antilepton: 0, lepton: 1, gauge: 2, scalar: 3, meson: 4, baryon: 5, antibaryon: 6, quark: 9, antiquark: 9 };
    return data.species
      .filter((s) => keys.every((k, i) => s[k] === d[i]))
      .sort((a, b) => order[a.kind] - order[b.kind])
      .slice(0, 4)
      .map((s) => s.id);
  }

  // -------------------------------------------------------------------- hadrons
  const hadronIndex = new Map();
  for (const h of data.hadrons) {
    const key = h.quarks.slice().sort().join(',');
    if (!hadronIndex.has(key)) hadronIndex.set(key, h);
  }

  function hadronLookup(quarks) {
    const q3 = sum(quarks, 'q3');
    const b3 = sum(quarks, 'b3');
    const S = sum(quarks, 'S');
    const n = quarks.length;
    const base = { quarks, q3, b3, S, n };
    if (n === 0) return Object.assign(base, { status: 'empty' });
    const nq = quarks.filter((id) => species.get(id).kind === 'quark').length;
    const na = n - nq;
    const net = nq - na; // quarks minus antiquarks
    if (net % 3 !== 0) {
      return Object.assign(base, { status: 'confined', reason: n === 1 ? 'single' : (na === 0 && n === 2 ? 'diquark' : 'colour') });
    }
    const h = hadronIndex.get(quarks.slice().sort().join(','));
    if (h) return Object.assign(base, { status: 'known', hadron: h.id, note: h.note, spin: h.spin });
    return Object.assign(base, { status: 'unlisted', kind: net === 0 ? (n === 2 ? 'meson' : 'exotic') : 'baryon' });
  }

  function colourNeutral(quarks) {
    const net = [0, 0, 0];
    let qi = 0; let ai = 0;
    for (const id of quarks) {
      if (species.get(id).kind === 'quark') { net[qi % 3] += 1; qi++; } else { net[ai % 3] -= 1; ai++; }
    }
    return { net, neutral: net[0] === net[1] && net[1] === net[2] };
  }

  // ---------------------------------------------------------------- decay helpers
  function decayOf(id) { return decays[id] || null; }
  function dominantChannel(id) {
    const d = decays[id];
    if (!d) return null;
    return d.channels.reduce((a, b) => (b.br > a.br ? b : a));
  }
  function pickChannel(id, rnd) {
    const d = decays[id];
    if (!d) return null;
    const r = rnd() * 100;
    let acc = 0;
    for (const c of d.channels) { acc += c.br; if (r < acc) return c; }
    return null; // remainder (other / rare modes)
  }

  // ------------------------------------------------------------------------ RNG
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(rnd) {
    let u = 0; let v = 0;
    while (u === 0) u = rnd();
    while (v === 0) v = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function expo(rnd, mean) { return -mean * Math.log(1 - rnd()); }

  // --------------------------------------------------------------- event physics
  function boost(p, bx, by, bz) {
    const b2 = bx * bx + by * by + bz * bz;
    if (b2 < 1e-18) return { E: p.E, x: p.x, y: p.y, z: p.z };
    const g = 1 / Math.sqrt(1 - b2);
    const bp = bx * p.x + by * p.y + bz * p.z;
    const g2 = (g - 1) / b2;
    return {
      E: g * (p.E + bp),
      x: p.x + g2 * bp * bx + g * bx * p.E,
      y: p.y + g2 * bp * by + g * by * p.E,
      z: p.z + g2 * bp * bz + g * bz * p.E,
    };
  }

  function twoBody(M, m1, m2, rnd) {
    const E1 = (M * M + m1 * m1 - m2 * m2) / (2 * M);
    const pp = Math.sqrt(Math.max(0, E1 * E1 - m1 * m1));
    const c = 2 * rnd() - 1;
    const s = Math.sqrt(1 - c * c);
    const ph = 2 * Math.PI * rnd();
    const dx = s * Math.cos(ph); const dy = s * Math.sin(ph);
    return [
      { E: E1, x: pp * dx, y: pp * dy, z: pp * c },
      { E: Math.sqrt(pp * pp + m2 * m2), x: -pp * dx, y: -pp * dy, z: -pp * c },
    ];
  }

  /** Produce a parent of mass M with realistic-looking pT and rapidity. Returns its 4-vector. */
  function produce(M, meanPt, sigmaY, rnd) {
    const pT = expo(rnd, meanPt);
    const phi = 2 * Math.PI * rnd();
    const y = sigmaY * gauss(rnd);
    const mT = Math.sqrt(M * M + pT * pT);
    return { E: mT * Math.cosh(y), x: pT * Math.cos(phi), y: pT * Math.sin(phi), z: mT * Math.sinh(y) };
  }

  function decayParent(parent, M, m1, m2, rnd) {
    const [a, b] = twoBody(M, m1, m2, rnd);
    const bx = parent.x / parent.E; const by = parent.y / parent.E; const bz = parent.z / parent.E;
    return [boost(a, bx, by, bz), boost(b, bx, by, bz)];
  }

  function kin(p) {
    const pT = Math.hypot(p.x, p.y);
    const P = Math.hypot(pT, p.z);
    return { pT, phi: Math.atan2(p.y, p.x), eta: Math.atanh(Math.min(0.999999, p.z / Math.max(P, 1e-9))), E: p.E };
  }

  function mass(ps) {
    const E = ps.reduce((a, p) => a + p.E, 0);
    const x = ps.reduce((a, p) => a + p.x, 0);
    const y = ps.reduce((a, p) => a + p.y, 0);
    const z = ps.reduce((a, p) => a + p.z, 0);
    return Math.sqrt(Math.max(0, E * E - x * x - y * y - z * z));
  }

  function smear(p, rel, rnd) {
    const f = 1 + rel * gauss(rnd);
    return { E: p.E * f, x: p.x * f, y: p.y * f, z: p.z * f };
  }

  function obj(kind, q, p, hard, label) {
    const k = kin(p);
    return { kind, q, hard, label, E: p.E, px: p.x, py: p.y, pz: p.z, pT: k.pT, phi: k.phi, eta: k.eta };
  }

  function softTracks(n, rnd) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const pT = 0.45 + expo(rnd, 0.85);
      if (pT > 14) continue;
      const phi = 2 * Math.PI * rnd();
      const eta = (rnd() * 2 - 1) * 2.4;
      const q = rnd() < 0.5 ? 1 : -1;
      const isNeutral = rnd() < 0.22;
      const p = { E: pT * Math.cosh(eta), x: pT * Math.cos(phi), y: pT * Math.sin(phi), z: pT * Math.sinh(eta) };
      out.push(obj(isNeutral ? 'neutral' : 'charged', isNeutral ? 0 : q, p, false, isNeutral ? 'γ' : (q > 0 ? 'π⁺' : 'π⁻')));
    }
    return out;
  }

  const CHANNELS = {
    higgs_gg: { id: 'higgs_gg', range: [100, 160], bins: 30, xlabel: 'm_γγ', hypothesis: 125.2, sigma: 1.4, sigWindow: 2.5, fSig: 0.04 },
    higgs_4l: { id: 'higgs_4l', range: [80, 170], bins: 30, xlabel: 'm_4μ', hypothesis: 125.2, sigma: 2.0, sigWindow: 6, fSig: 0.03 },
    z_mumu: { id: 'z_mumu', range: [60, 120], bins: 30, xlabel: 'm_μμ', hypothesis: 91.1876, sigma: 2.4, sigWindow: 6, fSig: 0.88 },
    w_enu: { id: 'w_enu', range: [0, 120], bins: 30, xlabel: 'm_T', hypothesis: 80.37, sigma: 5, sigWindow: 8, fSig: 0.9 },
    dijet: { id: 'dijet', range: [300, 1500], bins: 30, xlabel: 'm_jj', hypothesis: null, sigma: null, sigWindow: 0, fSig: 1, log: true },
  };

  function pickKind(channel, rnd) {
    const c = CHANNELS[channel];
    const r = rnd();
    if (channel === 'higgs_4l') {
      if (r < c.fSig) return 'signal';
      if (r < c.fSig + 0.06) return 'z4l';
      return 'bkg';
    }
    return r < c.fSig ? 'signal' : 'bkg';
  }

  function bwSample(rnd, m0, gamma, lo, hi) {
    for (let i = 0; i < 20; i++) {
      const m = m0 + (gamma / 2) * Math.tan(Math.PI * (rnd() - 0.5));
      if (m > lo && m < hi) return m;
    }
    return m0;
  }

  function fourLeptonMasses(M, rnd) {
    for (let i = 0; i < 40; i++) {
      const m1 = M > 100 ? 55 + rnd() * 35 : 20 + rnd() * 45;
      const hi = M - m1 - 1;
      if (hi < 8) continue;
      const m2 = 8 + rnd() * (hi - 8);
      return [m1, m2];
    }
    return [M * 0.5, M * 0.3];
  }

  function generateEvent(channel, kind, rnd, opts) {
    opts = opts || {};
    const noise = opts.noise == null ? 14 : opts.noise;
    kind = kind || pickKind(channel, rnd);
    const ev = { channel, kind, objects: [], met: { x: 0, y: 0 } };
    const photonRes = 0.015;
    const muonRes = 0.015;

    if (channel === 'higgs_gg') {
      const M = kind === 'signal' ? 125.2 : 100 - 28 * Math.log(1 - rnd() * (1 - Math.exp(-60 / 28)));
      const parent = produce(M, kind === 'signal' ? 24 : 30, kind === 'signal' ? 1.6 : 1.9, rnd);
      const [a, b] = decayParent(parent, M, 0, 0, rnd);
      const pa = smear(a, photonRes, rnd); const pb = smear(b, photonRes, rnd);
      ev.objects.push(obj('photon', 0, pa, true, 'γ'), obj('photon', 0, pb, true, 'γ'));
      ev.mass = mass([pa, pb]); ev.truthMass = M;
    } else if (channel === 'z_mumu') {
      const M = kind === 'signal' ? bwSample(rnd, 91.1876, 2.4952, 70, 112) : 1 / (1 / 60 - rnd() * (1 / 60 - 1 / 120));
      const parent = produce(M, 14, 1.5, rnd);
      const [a, b] = decayParent(parent, M, 0.1057, 0.1057, rnd);
      const pa = smear(a, muonRes, rnd); const pb = smear(b, muonRes, rnd);
      ev.objects.push(obj('muon', -1, pa, true, 'μ⁻'), obj('muon', 1, pb, true, 'μ⁺'));
      ev.mass = mass([pa, pb]); ev.truthMass = M;
    } else if (channel === 'higgs_4l') {
      const M = kind === 'signal' ? 125.2 : (kind === 'z4l' ? 91.1876 : 80 + (-45 * Math.log(1 - rnd() * (1 - Math.exp(-90 / 45)))));
      const parent = produce(M, 22, 1.5, rnd);
      const [m1, m2] = kind === 'z4l' ? [20 + rnd() * 45, 4 + rnd() * 12] : fourLeptonMasses(M, rnd);
      const [z1, z2] = decayParent(parent, M, m1, m2, rnd);
      const mus = [];
      for (const [z, mz] of [[z1, m1], [z2, m2]]) {
        const [l1, l2] = decayParent(z, mz, 0.1057, 0.1057, rnd);
        mus.push(smear(l1, muonRes, rnd), smear(l2, muonRes, rnd));
      }
      const qs = [-1, 1, -1, 1];
      mus.forEach((p, i) => ev.objects.push(obj('muon', qs[i], p, true, qs[i] < 0 ? 'μ⁻' : 'μ⁺')));
      ev.mass = mass(mus); ev.truthMass = M;
    } else if (channel === 'w_enu') {
      const M = kind === 'signal' ? bwSample(rnd, 80.377, 2.085, 50, 110) : 12 + expo(rnd, 22);
      const parent = produce(M, 9, 1.1, rnd);
      const [e, nu] = decayParent(parent, M, 0.000511, 0, rnd);
      const pe = smear(e, photonRes, rnd);
      const q = rnd() < 0.5 ? 1 : -1;
      ev.objects.push(obj('electron', q, pe, true, q < 0 ? 'e⁻' : 'e⁺'));
      ev.met = { x: nu.x + 3 * gauss(rnd), y: nu.y + 3 * gauss(rnd) };
      const metPt = Math.hypot(ev.met.x, ev.met.y);
      const dphi = Math.atan2(ev.met.y, ev.met.x) - ev.objects[0].phi;
      ev.mass = Math.sqrt(Math.max(0, 2 * ev.objects[0].pT * metPt * (1 - Math.cos(dphi))));
      ev.truthMass = M;
      ev.nu = obj('neutrino', 0, nu, true, q < 0 ? 'ν̄' : 'ν');
    } else if (channel === 'dijet') {
      const pTh = 150 / Math.pow(1 - rnd() * (1 - Math.pow(150 / 900, 3.5)), 1 / 3.5);
      const phi0 = 2 * Math.PI * rnd();
      const y1 = 1.4 * gauss(rnd); const y2 = 1.4 * gauss(rnd);
      const jets = [[phi0, y1], [phi0 + Math.PI, y2]];
      const all = [];
      for (const [phi, eta] of jets) {
        const n = 7 + Math.floor(rnd() * 6);
        const w = Array.from({ length: n }, () => expo(rnd, 1));
        const ws = w.reduce((a, b) => a + b, 0);
        for (let i = 0; i < n; i++) {
          const pT = Math.max(0.6, pTh * w[i] / ws);
          const ph = phi + 0.13 * gauss(rnd); const et = eta + 0.13 * gauss(rnd);
          const p = { E: pT * Math.cosh(et), x: pT * Math.cos(ph), y: pT * Math.sin(ph), z: pT * Math.sinh(et) };
          all.push(p);
          const r = rnd();
          if (r < 0.55) { const q = rnd() < 0.5 ? 1 : -1; ev.objects.push(obj('charged', q, p, true, q > 0 ? 'π⁺' : 'π⁻')); }
          else if (r < 0.82) ev.objects.push(obj('photon', 0, p, true, 'γ'));
          else ev.objects.push(obj('neutral', 0, p, true, 'h⁰'));
        }
      }
      ev.mass = mass(all) * (1 + 0.04 * gauss(rnd));
      ev.truthMass = ev.mass;
    }

    ev.objects.push(...softTracks(noise, rnd));
    return ev;
  }

  /** Smooth expected background shape (counts per bin for n background events) for the dashed curve. */
  function backgroundShape(channel, n) {
    const c = CHANNELS[channel];
    const w = (c.range[1] - c.range[0]) / c.bins;
    const out = [];
    for (let i = 0; i < c.bins; i++) {
      const m = c.range[0] + (i + 0.5) * w;
      let dens;
      if (channel === 'higgs_gg') dens = Math.exp(-(m - 100) / 28) / (28 * (1 - Math.exp(-60 / 28)));
      else if (channel === 'higgs_4l') dens = m >= 80 ? Math.exp(-(m - 80) / 45) / (45 * (1 - Math.exp(-90 / 45))) : 0;
      else if (channel === 'z_mumu') dens = (1 / (m * m)) / (1 / 60 - 1 / 120);
      else dens = 0;
      out.push(n * dens * w);
    }
    return out;
  }

  function binOf(channel, m) {
    const c = CHANNELS[channel];
    const i = Math.floor((m - c.range[0]) / ((c.range[1] - c.range[0]) / c.bins));
    return i >= 0 && i < c.bins ? i : -1;
  }

  /** Accumulate n events into a histogram state; returns the state. */
  function runEvents(state, channel, n, rnd, opts) {
    const c = CHANNELS[channel];
    if (!state) state = { channel, counts: new Array(c.bins).fill(0), nBkg: 0, nSig: 0, total: 0, sigInWin: 0, bkgInWin: 0, sumWin: 0, nWin: 0 };
    for (let i = 0; i < n; i++) {
      const kind = pickKind(channel, rnd);
      const ev = generateEvent(channel, kind, rnd, { noise: 0 });
      state.total++;
      const isSig = kind === 'signal' && channel !== 'dijet';
      if (kind === 'bkg' || kind === 'z4l') state.nBkg++; else state.nSig++;
      const b = binOf(channel, ev.mass);
      if (b >= 0) state.counts[b]++;
      if (c.hypothesis != null && Math.abs(ev.mass - c.hypothesis) <= c.sigWindow) {
        state.sumWin += ev.mass; state.nWin++;
        if (isSig) state.sigInWin++; else state.bkgInWin++;
      }
    }
    return state;
  }

  function significance(state) {
    if (!state || state.bkgInWin <= 0) return 0;
    return state.sigInWin / Math.sqrt(state.bkgInWin);
  }

  return {
    data, species, LAWS, MACRON,
    esc, scripts, toSup, num, fmtMass, fmtTime, sci, frac,
    resolveId, parseReaction, checkReaction, suggestBalance,
    hadronLookup, colourNeutral,
    decayOf, dominantChannel, pickChannel,
    mulberry32, gauss, expo,
    events: { CHANNELS, generateEvent, runEvents, backgroundShape, binOf, significance, pickKind, mass, kin, boost, twoBody, produce, decayParent },
  };
});

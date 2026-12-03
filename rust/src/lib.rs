//! SubAtomic — an educational particle-physics toolkit.
//!
//! The tables in [`data`] are generated from the shared JSON files of the SubAtomic
//! repository, so every edition (web, Python, Node.js, Rust) agrees.

pub mod data;

use data::{Species, SPECIES};

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Lang { Tr, En }

pub fn species(id: &str) -> Option<&'static Species> {
    SPECIES.iter().find(|s| s.id == id)
}

/// Resolve an id, symbol or common alias ("e", "mu", "pbar", …) to a species id.
pub fn resolve(token: &str) -> Option<&'static str> {
    let t = token.trim();
    if t.is_empty() { return None; }
    if let Some(s) = species(t) { return Some(s.id); }
    let low = t.to_lowercase();
    if let Some(s) = SPECIES.iter().find(|s| s.id.to_lowercase() == low || s.sym == t) { return Some(s.id); }
    let alias = match low.as_str() {
        "e" | "electron" => "e-", "positron" => "e+", "mu" => "mu-", "tau" => "tau-", "nu" => "nu_e", "pi" => "pi+",
        "antiproton" | "pbar" => "anti_p", "higgs" => "H", "w" => "W+", "photon" => "gamma", "gluon" => "g",
        _ => "",
    };
    if !alias.is_empty() { return species(alias).map(|s| s.id); }
    None
}

#[derive(Debug, Default)]
pub struct Parsed { pub ins: Vec<&'static str>, pub outs: Vec<&'static str>, pub unknown: Vec<String> }

pub fn parse_reaction(text: &str) -> Option<Parsed> {
    let norm = text.replace('→', "->").replace("=>", "->").replace("-->", "->");
    let parts: Vec<&str> = norm.split("->").collect();
    if parts.len() != 2 { return None; }
    let mut p = Parsed::default();
    for (i, half) in parts.iter().enumerate() {
        for tok in half.split(" + ").map(str::trim).filter(|s| !s.is_empty()) {
            match resolve(tok) {
                Some(id) => if i == 0 { p.ins.push(id) } else { p.outs.push(id) },
                None => p.unknown.push(tok.to_string()),
            }
        }
    }
    Some(p)
}

#[derive(Debug, Clone)]
pub struct LawRow { pub id: &'static str, pub before: i32, pub after: i32, pub div: i32, pub ok: bool }

#[derive(Debug, Clone)]
pub struct Check {
    pub decay: bool,
    pub rows: Vec<LawRow>,
    pub avail: f64,
    pub needed: f64,
    pub energy_ok: bool,
    pub strangeness: (i32, i32),
    pub violated: Vec<&'static str>,
    pub allowed: bool,
}

fn sum_i(ids: &[&str], f: impl Fn(&Species) -> i32) -> i32 { ids.iter().filter_map(|i| species(i)).map(|s| f(s)).sum() }
fn sum_m(ids: &[&str]) -> f64 { ids.iter().filter_map(|i| species(i)).map(|s| s.m).sum() }

/// Test charge, baryon number, lepton numbers and the energy threshold.
/// `sqrt_s` (GeV) is the collision energy; when `None` the threshold is the sum of the input masses.
pub fn check(ins: &[&str], outs: &[&str], sqrt_s: Option<f64>) -> Check {
    let decay = ins.len() == 1;
    let laws: [(&'static str, i32, fn(&Species) -> i32); 5] = [
        ("Q", 3, |s| s.q3), ("B", 3, |s| s.b3), ("Le", 1, |s| s.le), ("Lmu", 1, |s| s.lmu), ("Ltau", 1, |s| s.ltau),
    ];
    let rows: Vec<LawRow> = laws.iter().map(|(id, div, f)| {
        let (a, b) = (sum_i(ins, f), sum_i(outs, f));
        LawRow { id, before: a, after: b, div: *div, ok: a == b }
    }).collect();
    let m_in = sum_m(ins);
    let avail = if decay { m_in } else { sqrt_s.map(|x| x.max(0.0)).unwrap_or(m_in) };
    let needed = sum_m(outs);
    let energy_ok = avail + 1e-9 >= needed;
    let mut violated: Vec<&'static str> = rows.iter().filter(|r| !r.ok).map(|r| r.id).collect();
    if !energy_ok { violated.push("E"); }
    Check {
        decay, rows, avail, needed, energy_ok,
        strangeness: (sum_i(ins, |s| s.s), sum_i(outs, |s| s.s)),
        allowed: violated.is_empty(), violated,
    }
}

/// Format a thirds-quantity ("2/3", "-1", "0").
pub fn frac(n: i32, div: i32) -> String {
    if n == 0 { return "0".into(); }
    let sign = if n < 0 { "−" } else { "+" };
    let a = n.abs();
    if div == 1 { return format!("{sign}{a}"); }
    if a % div == 0 { return format!("{sign}{}", a / div); }
    fn gcd(a: i32, b: i32) -> i32 { if b == 0 { a } else { gcd(b, a % b) } }
    let g = gcd(a, div);
    format!("{sign}{}/{}", a / g, div / g)
}

pub fn fmt_mass(m: f64) -> String {
    fn trim(s: String) -> String { if s.contains('.') { s.trim_end_matches('0').trim_end_matches('.').to_string() } else { s } }
    if m == 0.0 { "0".into() }
    else if m >= 1000.0 { format!("{} TeV", trim(format!("{:.4}", m / 1000.0))) }
    else if m >= 1.0 { format!("{} GeV", trim(format!("{:.4}", m))) }
    else if m >= 1e-3 { format!("{} MeV", trim(format!("{:.3}", m * 1e3))) }
    else { format!("{} keV", trim(format!("{:.2}", m * 1e6))) }
}

pub fn fmt_time(s: f64) -> String {
    if s >= 86400.0 { format!("{:.1} d", s / 86400.0) }
    else if s >= 60.0 { format!("{:.1} min", s / 60.0) }
    else if s >= 1.0 { format!("{:.1} s", s) }
    else { format!("{:.1e} s", s) }
}

pub fn name(s: &Species, lang: Lang) -> &'static str { if lang == Lang::Tr { s.name_tr } else { s.name_en } }

// ---------------------------------------------------------------- hadrons

#[derive(Debug, PartialEq)]
pub enum Build { Empty, Confined, Known(&'static data::Hadron), Unlisted }

pub fn hadron(quarks: &[&str]) -> Build {
    if quarks.is_empty() { return Build::Empty; }
    let net: i32 = quarks.iter().filter_map(|q| species(q)).map(|s| if s.kind == "quark" { 1 } else { -1 }).sum();
    if net % 3 != 0 { return Build::Confined; }
    let mut want: Vec<&str> = quarks.to_vec(); want.sort();
    for h in data::HADRONS {
        let mut have: Vec<&str> = h.quarks.to_vec(); have.sort();
        if have == want { return Build::Known(h); }
    }
    Build::Unlisted
}

// ---------------------------------------------------------------- toy detector

/// Small deterministic PRNG (xorshift64*), so results are reproducible without dependencies.
pub struct Rng(u64);
impl Rng {
    pub fn new(seed: u64) -> Self { Rng(seed.wrapping_mul(0x9E37_79B9_7F4A_7C15) | 1) }
    pub fn next_f64(&mut self) -> f64 {
        self.0 ^= self.0 >> 12; self.0 ^= self.0 << 25; self.0 ^= self.0 >> 27;
        ((self.0.wrapping_mul(0x2545_F491_4F6C_DD1D)) >> 11) as f64 / (1u64 << 53) as f64
    }
    pub fn gauss(&mut self) -> f64 {
        let (u, v) = (self.next_f64().max(1e-12), self.next_f64());
        (-2.0 * u.ln()).sqrt() * (2.0 * std::f64::consts::PI * v).cos()
    }
}

pub struct Channel { pub id: &'static str, pub label: &'static str, pub lo: f64, pub hi: f64, pub bins: usize, pub peak: Option<f64>, pub sigma: f64, pub f_sig: f64 }
pub const CHANNELS: &[Channel] = &[
    Channel { id: "higgs_gg", label: "m_γγ", lo: 100.0, hi: 160.0, bins: 30, peak: Some(125.2), sigma: 1.4, f_sig: 0.04 },
    Channel { id: "z_mumu", label: "m_μμ", lo: 60.0, hi: 120.0, bins: 30, peak: Some(91.1876), sigma: 2.4, f_sig: 0.88 },
    Channel { id: "w_enu", label: "m_T", lo: 0.0, hi: 120.0, bins: 30, peak: Some(80.37), sigma: 5.0, f_sig: 0.9 },
];

/// Histogram of `n` toy events: signal around the resonance on top of a falling background.
pub fn toy_histogram(ch: &Channel, n: usize, seed: u64) -> Vec<u32> {
    let mut rng = Rng::new(seed);
    let mut h = vec![0u32; ch.bins];
    let w = (ch.hi - ch.lo) / ch.bins as f64;
    for _ in 0..n {
        let m = if rng.next_f64() < ch.f_sig {
            ch.peak.unwrap() + ch.sigma * rng.gauss()
        } else if ch.id == "higgs_gg" {
            100.0 - 28.0 * (1.0 - rng.next_f64() * (1.0 - (-60.0f64 / 28.0).exp())).ln()
        } else if ch.id == "z_mumu" {
            1.0 / (1.0 / 60.0 - rng.next_f64() * (1.0 / 60.0 - 1.0 / 120.0))
        } else { 12.0 - 22.0 * (1.0 - rng.next_f64()).ln() };
        let i = ((m - ch.lo) / w).floor();
        if i >= 0.0 && (i as usize) < ch.bins { h[i as usize] += 1; }
    }
    h
}

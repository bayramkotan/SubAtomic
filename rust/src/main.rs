use subatomic::data::*;
use subatomic::*;

const B: &str = "\x1b[1m"; const D: &str = "\x1b[2m"; const R: &str = "\x1b[31m"; const G: &str = "\x1b[32m";
const Y: &str = "\x1b[33m"; const C: &str = "\x1b[36m"; const Z: &str = "\x1b[0m";

fn tty() -> bool { std::env::var_os("NO_COLOR").is_none() }
fn c(code: &'static str) -> &'static str { if tty() { code } else { "" } }
fn sym(id: &str) -> &'static str { species(id).map(|s| s.sym).unwrap_or("?") }
fn side(ids: &[&str]) -> String { ids.iter().map(|i| sym(i)).collect::<Vec<_>>().join(" + ") }

fn help(lang: Lang) {
    let tr = lang == Lang::Tr;
    println!("SubAtomic {}\n", VERSION);
    println!("  subatomic list                         {}", if tr { "standart model parçacıkları" } else { "Standard Model particles" });
    println!("  subatomic show <id>                    {}", if tr { "bir parçacığın kartı" } else { "a particle card" });
    println!("  subatomic decay <id>                   {}", if tr { "bozunma kanalları" } else { "decay channels" });
    println!("  subatomic check \"n -> p + e- + anti_nu_e\" [--sqrt-s GeV]   {}", if tr { "koruma yasalarını sına" } else { "test the conservation laws" });
    println!("  subatomic reactions                    {}", if tr { "örnek reaksiyonlar" } else { "example reactions" });
    println!("  subatomic feynman [id]                 {}", if tr { "ASCII Feynman diyagramı" } else { "ASCII Feynman diagram" });
    println!("  subatomic hadron u u d                 {}", if tr { "kuarklardan hadron" } else { "hadron from quarks" });
    println!("  subatomic event <higgs_gg|z_mumu|w_enu> [n]   {}", if tr { "oyuncak dedektör histogramı" } else { "toy detector histogram" });
    println!("  --lang tr|en");
}

fn law_name(id: &str, lang: Lang) -> &'static str {
    let tr = lang == Lang::Tr;
    match id {
        "Q" => if tr { "Elektrik yükü" } else { "Electric charge" },
        "B" => if tr { "Baryon sayısı" } else { "Baryon number" },
        "Le" => if tr { "Elektron lepton sayısı" } else { "Electron lepton number" },
        "Lmu" => if tr { "Müon lepton sayısı" } else { "Muon lepton number" },
        _ => if tr { "Tau lepton sayısı" } else { "Tau lepton number" },
    }
}

fn main() {
    let mut args: Vec<String> = std::env::args().skip(1).collect();
    let mut lang = if std::env::var("LANG").unwrap_or_default().starts_with("tr") { Lang::Tr } else { Lang::En };
    if let Some(i) = args.iter().position(|a| a == "--lang") {
        if i + 1 < args.len() { lang = if args[i + 1] == "en" { Lang::En } else { Lang::Tr }; args.drain(i..i + 2); }
    }
    let mut sqrt_s = None;
    if let Some(i) = args.iter().position(|a| a == "--sqrt-s") {
        if i + 1 < args.len() { sqrt_s = args[i + 1].parse::<f64>().ok(); args.drain(i..i + 2); }
    }
    let tr = lang == Lang::Tr;
    let cmd = args.first().map(|s| s.as_str()).unwrap_or("");
    let rest: Vec<&str> = args.iter().skip(1).map(|s| s.as_str()).collect();
    match cmd {
        "list" => for card in CARDS {
            let s = species(card.species).unwrap();
            println!("{}{:<4}{} {}{:<8}{} {:<16} {:>11}   {}", c(B), s.sym, c(Z), c(C), card.id, c(Z), name(s, lang), fmt_mass(s.m), frac(s.q3, 3));
        },
        "show" => {
            let id = rest.first().copied().unwrap_or("");
            let card = CARDS.iter().find(|x| x.id == id || x.species == id);
            let sid = card.map(|x| x.species).or_else(|| resolve(id));
            let Some(s) = sid.and_then(species) else { eprintln!("unknown particle: {id}"); std::process::exit(2) };
            println!("{}{}{}  {}  {}({}){}", c(B), s.sym, c(Z), name(s, lang), c(D), s.kind, c(Z));
            println!("{}: {}   {}: {}   B: {}   L: e{} μ{} τ{}   S: {}", if tr { "Kütle" } else { "Mass" }, fmt_mass(s.m), if tr { "Yük" } else { "Charge" }, frac(s.q3, 3), frac(s.b3, 3), s.le, s.lmu, s.ltau, s.s);
            if let Some(k) = card {
                let (d, sm, f) = if tr { (k.desc_tr, k.simple_tr, k.fact_tr) } else { (k.desc_en, k.simple_en, k.fact_en) };
                let strip = |t: &str| t.replace("[[", "").replace("]]", "");
                println!("\n{}\n\n{}{}:{} {}\n\n{}{}{}", strip(d), c(G), if tr { "Sade" } else { "Plain" }, c(Z), strip(sm), c(D), strip(f), c(Z));
            }
        }
        "decay" => {
            let id = resolve(rest.first().copied().unwrap_or("")).unwrap_or("");
            let Some(d) = DECAYS.iter().find(|d| d.id == id) else { eprintln!("no decay data"); std::process::exit(2) };
            println!("{}{}{}  {}: {}", c(B), sym(id), c(Z), if tr { "Ömür" } else { "Lifetime" }, fmt_time(d.lifetime_s));
            for ch in d.channels { println!("  {:>6}%  {}{}", ch.br, side(ch.products), if ch.virt { "  (virtual)" } else { "" }); }
        }
        "check" => {
            let text = rest.join(" ");
            let Some(p) = parse_reaction(&text) else { eprintln!("need exactly one ->"); std::process::exit(2) };
            if !p.unknown.is_empty() { eprintln!("unknown: {}", p.unknown.join(", ")); std::process::exit(2); }
            let r = check(&p.ins, &p.outs, sqrt_s);
            println!("{} → {}\n", side(&p.ins), side(&p.outs));
            for row in &r.rows {
                println!("  {:<24} {:>5} → {:<5} {}", law_name(row.id, lang), frac(row.before, row.div), frac(row.after, row.div), if row.ok { format!("{}✓{}", c(G), c(Z)) } else { format!("{}✗{}", c(R), c(Z)) });
            }
            println!("  {:<24} {:>9} → {:<9} {}", if tr { "Enerji" } else { "Energy" }, fmt_mass(r.avail), fmt_mass(r.needed), if r.energy_ok { format!("{}✓{}", c(G), c(Z)) } else { format!("{}✗{}", c(R), c(Z)) });
            println!("  {:<24} {:>5} → {:<5} {}", "S", r.strangeness.0, r.strangeness.1, if r.strangeness.0 != r.strangeness.1 { format!("{}Δ{}", c(Y), c(Z)) } else { "=".into() });
            if r.allowed { println!("\n{}{}{}{}", c(G), c(B), if tr { "İZİNLİ" } else { "ALLOWED" }, c(Z)); }
            else { println!("\n{}{}{}: {}{}", c(R), c(B), if tr { "YASAK" } else { "FORBIDDEN" }, r.violated.join(", "), c(Z)); std::process::exit(1); }
        }
        "reactions" => for r in REACTIONS { println!("{}{:<20}{} {:<9} {} → {}", c(C), r.id, c(Z), r.kind, side(r.ins), side(r.outs)); },
        "feynman" => {
            let want = rest.first().copied();
            for f in FEYNMAN.iter().filter(|f| want.map_or(true, |w| w == f.id)) {
                println!("{}{}{}  {}{}{}\n{}\n\n{}\n\n{}\n", c(B), if tr { f.title_tr } else { f.title_en }, c(Z), c(D), f.cat, c(Z), f.eq, f.ascii.join("\n"), if tr { f.desc_tr } else { f.desc_en });
            }
        }
        "hadron" => {
            let ids: Vec<&str> = rest.iter().filter_map(|t| resolve(t)).collect();
            match hadron(&ids) {
                Build::Empty => println!("(empty)"),
                Build::Confined => println!("{}{}{}", c(R), if tr { "Var olamaz: renk hapsi" } else { "Cannot exist: colour confinement" }, c(Z)),
                Build::Known(h) => println!("{}{}{}  {}", c(G), h.id, c(Z), if tr { h.note_tr } else { h.note_en }),
                Build::Unlisted => println!("{}", if tr { "Renk nötr ama listede yok" } else { "Colour-neutral but not in the list" }),
            }
        }
        "event" => {
            let id = rest.first().copied().unwrap_or("higgs_gg");
            let n: usize = rest.get(1).and_then(|x| x.parse().ok()).unwrap_or(2000);
            let Some(ch) = CHANNELS.iter().find(|c| c.id == id) else { eprintln!("channel?"); std::process::exit(2) };
            let h = toy_histogram(ch, n, 42);
            let max = *h.iter().max().unwrap_or(&1) as f64;
            let w = (ch.hi - ch.lo) / ch.bins as f64;
            println!("{}  {} events  ({} [GeV])", id, n, ch.label);
            for (i, v) in h.iter().enumerate() {
                let lo = ch.lo + i as f64 * w;
                let hot = ch.peak.map_or(false, |p| (lo + w / 2.0 - p).abs() <= 2.5);
                println!("{:>5} {}{}{} {}", lo.round() as i32, if hot { c(Y) } else { c(C) }, "█".repeat((*v as f64 / max * 48.0).round() as usize), c(Z), v);
            }
        }
        "-V" | "--version" => println!("{}", VERSION),
        _ => help(lang),
    }
}

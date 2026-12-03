use subatomic::*;

#[test]
fn library_reactions_match_declared_verdicts() {
    for r in data::REACTIONS {
        let c = check(r.ins, r.outs, r.sqrt_s);
        let mut got: Vec<&str> = c.violated.clone(); got.sort();
        let mut want: Vec<&str> = r.violates.to_vec(); want.sort();
        assert_eq!(got, want, "{}", r.id);
        assert_eq!(c.allowed, r.kind != "forbidden", "{}", r.id);
    }
}

#[test]
fn proton_is_uud_and_dud_is_confined() {
    match hadron(&["u", "u", "d"]) { Build::Known(h) => assert_eq!(h.id, "p"), _ => panic!() }
    assert_eq!(hadron(&["u", "d"]), Build::Confined);
}

#[test]
fn toy_histogram_peaks_near_z() {
    let ch = CHANNELS.iter().find(|c| c.id == "z_mumu").unwrap();
    let h = toy_histogram(ch, 4000, 1);
    let i = h.iter().enumerate().max_by_key(|(_, v)| **v).unwrap().0;
    let w = (ch.hi - ch.lo) / ch.bins as f64;
    assert!((ch.lo + (i as f64 + 0.5) * w - 91.19).abs() < 3.0);
}

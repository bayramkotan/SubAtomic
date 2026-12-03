from subatomic import Data, check_reaction, hadron_lookup, parse_reaction, fmt_mass


def test_library_matches_declared_verdicts():
    for r in Data.get("reactions"):
        res = check_reaction(r["in"], r["out"], r.get("sqrt_s"))
        assert sorted(res["violated"]) == sorted(r.get("violates", [])), r["id"]
        assert res["allowed"] == (r["kind"] != "forbidden"), r["id"]


def test_parser():
    assert parse_reaction("n → p + e- + anti_nu_e") == (["n"], ["p", "e-", "anti_nu_e"], [])


def test_hadrons():
    assert hadron_lookup(["u", "u", "d"])["hadron"] == "p"
    assert hadron_lookup(["u", "d"])["status"] == "confined"


def test_fmt():
    assert fmt_mass(0.938272) == "938.3 MeV"
    assert fmt_mass(125.2, "tr") == "125,2 GeV"

"""Phase simulation data: every process present, both languages, sane physics."""
import json
import os

from subatomic import cli, core
from subatomic.core import Data


def test_all_processes_have_phases():
    keys = {p["key"] for p in Data.get("phases")["processes"]}
    assert len(keys) == 51
    for f in Data.get("feynman"):
        assert "feynman:" + f["id"] in keys
    for r in Data.get("reactions"):
        assert "reaction:" + r["id"] in keys
    for k in Data.get("decays"):
        assert "decay:" + k in keys


def test_forbidden_reactions_end_in_a_failed_verdict():
    for p in Data.get("phases")["processes"]:
        if p["kind"] == "reaction" and p["id"] in ("proton_decay", "three_protons"):
            assert p["phases"][-1]["id"] == "verdict" and p["phases"][-1]["ok"] is False


def test_english_has_no_decimal_comma():
    import re
    for p in Data.get("phases")["processes"]:
        for ph in p["phases"]:
            for r in ph["rows"]:
                assert not re.search(r"\d,\d", r["v"]["en"]), (p["key"], r["v"]["en"])


def test_simulate_cli(capsys):
    assert cli.main(["simulate", "z_resonance", "--lang", "en"]) == 0
    out = capsys.readouterr().out
    assert "Breit" in out and "Verdict" in out

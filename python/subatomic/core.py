"""Core logic: reaction checker, hadron builder and formatting.

Mirrors web/js/core.js so every edition gives the same answers
(tools/verify.py compares them on the whole reaction library).
"""
from __future__ import annotations

import json
import math
import os
from functools import lru_cache
from typing import Dict, List, Optional

_DIR = os.path.join(os.path.dirname(__file__), "data")


def _load(name):
    with open(os.path.join(_DIR, name + ".json"), encoding="utf-8") as f:
        return json.load(f)


class Data:
    """Lazy access to the shared JSON data."""

    @staticmethod
    @lru_cache(None)
    def get(name):
        return _load(name)


VERSION = _load("meta")["version"]


@lru_cache(None)
def _species_map() -> Dict[str, dict]:
    return {s["id"]: s for s in Data.get("species")}


def species(id_: str) -> Optional[dict]:
    return _species_map().get(id_)


_ALIAS = {"e": "e-", "electron": "e-", "positron": "e+", "mu": "mu-", "tau": "tau-", "nu": "nu_e", "pi": "pi+",
          "antiproton": "anti_p", "pbar": "anti_p", "higgs": "H", "w": "W+", "photon": "gamma", "gluon": "g"}


@lru_cache(None)
def _lookup() -> Dict[str, str]:
    m = {}
    for s in Data.get("species"):
        m[s["id"].lower()] = s["id"]
        m[s["sym"]] = s["id"]
        m[s["name"]["en"].lower().replace(" ", "")] = s["id"]
    return m


def resolve_id(token: str) -> Optional[str]:
    t = token.strip()
    if not t:
        return None
    sm = _species_map()
    if t in sm:
        return t
    lk = _lookup()
    low = t.lower()
    if t in lk:
        return lk[t]
    if low in lk:
        return lk[low]
    if low in _ALIAS:
        return _ALIAS[low]
    return None


def parse_reaction(text: str):
    norm = text.replace("→", "->").replace("=>", "->").replace("-->", "->")
    halves = norm.split("->")
    if len(halves) != 2:
        return [], [], []
    unknown: List[str] = []

    def side(s):
        out = []
        for tok in [x.strip() for x in s.strip().split(" + ")]:
            if not tok:
                continue
            rid = resolve_id(tok)
            if rid:
                out.append(rid)
            else:
                unknown.append(tok)
        return out

    return side(halves[0]), side(halves[1]), unknown


def _sum(ids, key):
    return sum(species(i)[key] for i in ids)


LAWS = [("Q", "q3", 3), ("B", "b3", 3), ("Le", "le", 1), ("Lmu", "lmu", 1), ("Ltau", "ltau", 1)]


def frac(n: int, div: int) -> str:
    if n == 0:
        return "0"
    sign = "−" if n < 0 else "+"
    a = abs(n)
    if div == 1:
        return f"{sign}{a}"
    if a % div == 0:
        return f"{sign}{a // div}"
    g = math.gcd(a, div)
    return f"{sign}{a // g}/{div // g}"


def check_reaction(ins: List[str], outs: List[str], sqrt_s: Optional[float] = None) -> dict:
    mode = "decay" if len(ins) == 1 else "collision"
    rows = []
    for lid, key, div in LAWS:
        a, b = _sum(ins, key), _sum(outs, key)
        rows.append({"id": lid, "in": a, "out": b, "inStr": frac(a, div), "outStr": frac(b, div), "ok": a == b})
    m_in, m_out = _sum(ins, "m"), _sum(outs, "m")
    avail = m_in if mode == "decay" else (max(sqrt_s, 0.0) if sqrt_s is not None else m_in)
    energy_ok = avail + 1e-9 >= m_out
    violated = [r["id"] for r in rows if not r["ok"]]
    if not energy_ok:
        violated.append("E")
    s_in, s_out = _sum(ins, "S"), _sum(outs, "S")
    allowed = not violated
    return {"mode": mode, "rows": rows, "energy": {"avail": avail, "needed": m_out, "ok": energy_ok},
            "violated": violated, "allowed": allowed,
            "strangeness": {"in": s_in, "out": s_out, "changed": s_in != s_out},
            "weakOnly": allowed and s_in != s_out}


def hadron_lookup(quarks: List[str]) -> dict:
    if not quarks:
        return {"status": "empty"}
    net = sum(1 if species(q)["kind"] == "quark" else -1 for q in quarks)
    if net % 3 != 0:
        return {"status": "confined"}
    want = sorted(quarks)
    for h in Data.get("hadrons"):
        if sorted(h["quarks"]) == want:
            return {"status": "known", "hadron": h["id"], "note": h["note"], "spin": h["spin"]}
    return {"status": "unlisted"}


def _trim(s: str) -> str:
    return s.rstrip("0").rstrip(".") if "." in s else s


def fmt_mass(m: float, lang: str = "en") -> str:
    if m == 0:
        return "0"
    if m >= 1000:
        s = _trim(f"{m / 1000:.4g}") + " TeV"
    elif m >= 1:
        s = _trim(f"{m:.5g}") + " GeV"
    elif m >= 1e-3:
        s = _trim(f"{m * 1e3:.4g}") + " MeV"
    else:
        s = _trim(f"{m * 1e6:.3g}") + " keV"
    return s.replace(".", ",") if lang == "tr" else s


def fmt_time(s: float, lang: str = "en") -> str:
    if s >= 86400:
        out = f"{s / 86400:.1f} d"
    elif s >= 60:
        out = f"{s / 60:.1f} min"
    elif s >= 1:
        out = f"{s:.1f} s"
    else:
        mant, exp = f"{s:.1e}".split("e")
        out = f"{mant}×10^{int(exp)} s"
    return out.replace(".0 ", " ").replace(".", ",") if lang == "tr" else out.replace(".0 ", " ")


def sym(id_: str) -> str:
    return species(id_)["sym"]

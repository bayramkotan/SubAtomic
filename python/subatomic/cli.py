"""Command line interface: `subatomic list|show|decay|check|reactions|feynman|hadron|gui`."""
from __future__ import annotations

import os
import random
import sys

from . import core
from .core import Data, sym

_TTY = sys.stdout.isatty() and not os.environ.get("NO_COLOR")


def _c(code, s):
    return f"\x1b[{code}m{s}\x1b[0m" if _TTY else str(s)


def _lang(argv):
    if "--lang" in argv:
        i = argv.index("--lang")
        v = argv[i + 1] if i + 1 < len(argv) else "tr"
        del argv[i:i + 2]
        return "en" if v == "en" else "tr"
    return "tr" if os.environ.get("LANG", "tr").startswith("tr") else "en"


def _side(ids):
    return " + ".join(sym(i) for i in ids)


def _tr(lang, k):
    t = Data.get("i18n")
    return t[lang].get(k) or t["en"].get(k, k)


HELP = """SubAtomic {v}

  subatomic gui                              desktop app (pip install "subatomic[gui]")
  subatomic list [quark|lepton|gauge|scalar]
  subatomic show <id>
  subatomic decay <id>
  subatomic check "n -> p + e- + anti_nu_e" [--sqrt-s GeV]
  subatomic reactions
  subatomic feynman [id]
  subatomic hadron u u d
  --lang tr|en
"""


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    lang = _lang(argv)
    sqrt_s = None
    if "--sqrt-s" in argv:
        i = argv.index("--sqrt-s")
        sqrt_s = float(argv[i + 1])
        del argv[i:i + 2]
    if not argv:
        try:
            from .app import main as gui
        except Exception:
            print(HELP.format(v=core.VERSION))
            return 0
        return gui()
    cmd, rest = argv[0], argv[1:]
    t = lambda k: _tr(lang, k)  # noqa: E731
    L = lambda o: o.get(lang) or o.get("en", "")  # noqa: E731

    if cmd == "gui":
        from .app import main as gui
        return gui()
    if cmd == "list":
        for p in Data.get("particles"):
            if rest and p["type"] != rest[0]:
                continue
            s = core.species(p["species"])
            print(f"{_c('1', s['sym']):<4} {_c('36', p['id']):<8} {L(s['name']):<16} {core.fmt_mass(s['m'], lang):>11}   {core.frac(s['q3'], 3).replace('+0', '0')}")
        return 0
    if cmd == "show":
        key = rest[0] if rest else ""
        card = next((p for p in Data.get("particles") if key in (p["id"], p["species"])), None)
        sid = card["species"] if card else core.resolve_id(key)
        s = core.species(sid) if sid else None
        if not s:
            print(f"unknown particle: {key}", file=sys.stderr)
            return 2
        print(f"{_c('1', s['sym'])}  {L(s['name'])}  ({s['kind']})")
        print(f"{t('mass')}: {core.fmt_mass(s['m'], lang)}   {t('charge')}: {core.frac(s['q3'], 3)}   B: {core.frac(s['b3'], 3)}   L: e{s['le']} μ{s['lmu']} τ{s['ltau']}   S: {s['S']}")
        if card:
            tx = card["text"].get(lang) or card["text"]["en"]
            strip = lambda x: x.replace("[[", "").replace("]]", "")  # noqa: E731
            print(f"\n{strip(tx['desc'])}\n\n{_c('32', t('simple_label') + ':')} {strip(tx['simple'])}\n\n{_c('2', strip(tx['fact']))}")
        return 0
    if cmd == "decay":
        sid = core.resolve_id(rest[0]) if rest else None
        d = Data.get("decays").get(sid or "")
        if not d:
            print("no decay data", file=sys.stderr)
            return 2
        print(f"{_c('1', sym(sid))}  {t('lifetime')}: {core.fmt_time(d['lifetime_s'], lang)}")
        for c in d["channels"]:
            print(f"  {c['br']:>6}%  {_side(c['products'])}{'  (' + t('virtual_short') + ')' if c.get('virtual') else ''}")
        return 0
    if cmd == "check":
        ins, outs, unknown = core.parse_reaction(" ".join(rest))
        if unknown or not ins or not outs:
            print(f"{t('lab_unknown')}: {', '.join(unknown)}" if unknown else t("lab_bad_hint"), file=sys.stderr)
            return 2
        r = core.check_reaction(ins, outs, sqrt_s)
        print(f"{_side(ins)} → {_side(outs)}\n")
        for row in r["rows"]:
            print(f"  {t('law_' + row['id']):<24} {row['inStr']:>5} → {row['outStr']:<5} {_c('32', '✓') if row['ok'] else _c('31', '✗')}")
        e = r["energy"]
        print(f"  {t('law_E'):<24} {core.fmt_mass(e['avail'], lang):>9} → {core.fmt_mass(e['needed'], lang):<9} {_c('32', '✓') if e['ok'] else _c('31', '✗')}")
        s = r["strangeness"]
        print(f"  {'S':<24} {s['in']:>5} → {s['out']:<5} {_c('33', 'Δ') if s['changed'] else '='}")
        if r["allowed"]:
            print("\n" + _c("32;1", t("lab_allowed").upper()))
            return 0
        print("\n" + _c("31;1", t("lab_forbidden").upper() + ": " + " · ".join(t("viol_" + v) for v in r["violated"])))
        return 1
    if cmd == "reactions":
        for r in Data.get("reactions"):
            print(f"{_c('36', r['id']):<20} {r['kind']:<9} {_side(r['in'])} → {_side(r['out'])}")
        return 0
    if cmd == "feynman":
        for f in Data.get("feynman"):
            if rest and rest[0] != f["id"]:
                continue
            print(f"{_c('1', L(f['title']))}  {f['cat']} · {f['coupling']}\n{f['eq']}\n\n" + "\n".join(f["ascii"]) + f"\n\n{L(f['desc'])}\n")
        return 0
    if cmd == "hadron":
        ids = [i for i in (core.resolve_id(x) for x in rest) if i]
        r = core.hadron_lookup(ids)
        if r["status"] == "known":
            print(f"{_c('32', r['hadron'])}  {L(r['note'])}")
        else:
            print({"empty": "(empty)", "confined": t("qw_confined"), "unlisted": t("qw_unlisted_body")}[r["status"]])
        return 0
    print(HELP.format(v=core.VERSION))
    return 0


if __name__ == "__main__":
    sys.exit(main())

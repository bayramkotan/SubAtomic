#!/usr/bin/env python3
"""Validate the shared data and compare every edition on the whole reaction library.

Exit status is non-zero on the first category of failure, so CI can gate on it.
Run `python3 tools/sync.py` first.
"""
import json, os, re, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
J = lambda *p: os.path.join(ROOT, *p)
sys.path.insert(0, J('python'))
from subatomic import core  # noqa: E402

errors = []


def err(m):
    errors.append(m)
    print('  ✗', m)


def ok(m):
    print('  ✓', m)


D = {n: json.load(open(J('data', n + '.json'), encoding='utf-8')) for n in
     ['species', 'particles', 'hadrons', 'reactions', 'decays', 'feynman', 'phases', 'glossary', 'i18n']}
SP = {s['id']: s for s in D['species']}

print('data integrity')
ids = set()
for s in D['species']:
    if s['id'] in ids: err('duplicate species ' + s['id'])
    ids.add(s['id'])
    if s.get('anti') and s['anti'] not in SP: err('missing anti of ' + s['id'])
    if s.get('anti') and SP.get(s['anti'], {}).get('q3') != -s['q3'] and s['q3'] != 0: err('anti charge ' + s['id'])
refs = []
for p in D['particles']: refs.append(p['species'])
for h in D['hadrons']: refs += h['quarks']
for r in D['reactions']: refs += r['in'] + r['out']
for k, d in D['decays'].items():
    refs.append(k)
    for c in d['channels']: refs += c['products']
bad = sorted({r for r in refs if r not in SP})
err('unknown species referenced: %s' % bad) if bad else ok('all %d species references resolve' % len(refs))

for h in D['hadrons']:
    q3 = sum(SP[q]['q3'] for q in h['quarks']); b3 = sum(SP[q]['b3'] for q in h['quarks'])
    if h['id'] in SP and (SP[h['id']]['q3'] != q3 or SP[h['id']]['b3'] != b3):
        err('hadron quark sum mismatch ' + h['id'])
ok('hadron quark sums match their species')

for k, d in D['decays'].items():
    tot = sum(c['br'] for c in d['channels'])
    if tot > 100.01: err('branching > 100 for ' + k)
    for c in d['channels']:
        if c.get('virtual'): continue
        res = core.check_reaction([k], c['products'])
        if not res['allowed']: err('decay channel violates %s: %s -> %s %s' % (k, k, c['products'], res['violated']))
ok('decay channels conserve quantum numbers and energy')

for r in D['reactions']:
    res = core.check_reaction(r['in'], r['out'], r.get('sqrt_s'))
    if sorted(res['violated']) != sorted(r.get('violates', [])): err('reaction verdict mismatch ' + r['id'])
    if res['allowed'] != (r['kind'] != 'forbidden'): err('reaction kind mismatch ' + r['id'])
ok('%d library reactions match their declared verdicts' % len(D['reactions']))

for f in D['feynman']:
    nodes = {n['id'] for n in f['nodes']}
    for l in f['lines']:
        if l['from'] not in nodes or l['to'] not in nodes: err('feynman node ref ' + f['id'])
ok('feynman diagrams reference existing nodes')

gl = set(D['glossary'])
used = set()
blob = json.dumps(D, ensure_ascii=False)
for m in re.finditer(r'\[\[(\w+)\|', blob): used.add(m.group(1))
for f in os.listdir(J('web', 'js')):
    if f.endswith('.js') and f != 'data.js':
        src = open(J('web', 'js', f), encoding='utf-8').read()
        for m in re.finditer(r"SA\.term\('(\w+)'", src): used.add(m.group(1))
        for m in re.finditer(r"openTerm\('(\w+)'", src): used.add(m.group(1))
missing = sorted(u for u in used if u not in gl and not u.endswith('_'))
err('glossary ids used but missing: %s' % missing) if missing else ok('every referenced glossary term exists (%d)' % len(gl))
for k in gl:
    g = D['glossary'][k]
    if not all(g['title'].get(l) and g['text'].get(l) and g['simple'].get(l) for l in ('tr', 'en')): err('glossary incomplete ' + k)

print('i18n')
tr, en = set(D['i18n']['tr']), set(D['i18n']['en'])
err('i18n key mismatch: %s' % sorted(tr ^ en)) if tr ^ en else ok('tr/en have identical keys (%d)' % len(tr))
static = set()
for f in os.listdir(J('web', 'js')):
    if f.endswith('.js') and f != 'data.js':
        src = open(J('web', 'js', f), encoding='utf-8').read()
        static |= set(re.findall(r"\bt\('([a-z_A-Z0-9]+)'", src))
dyn = {'ch_': ['higgs_gg', 'higgs_4l', 'z_mumu', 'w_enu', 'dijet'], 'chd_': ['higgs_gg', 'higgs_4l', 'z_mumu', 'w_enu', 'dijet'],
       'hint_': ['higgs_gg', 'higgs_4l', 'z_mumu', 'w_enu', 'dijet'], 'kind_': sorted({s['kind'] for s in D['species']}),
       'type_': ['quark', 'lepton', 'gauge', 'scalar'], 'force_': ['em', 'strong', 'weak', 'higgs'], 'nav_': ['sm', 'quark', 'feyn', 'lab', 'sim', 'det'], 'sim_kind_': ['feynman', 'reaction', 'decay'],
       'view_': ['table', 'ladder', 'timeline'], 'rx_': ['decay', 'collision', 'forbidden'], 'viol_': ['Q', 'B', 'Le', 'Lmu', 'Ltau', 'E'],
       'theme_': ['bubble', 'paper', 'classic', 'contrast'], 'font_': ['editorial', 'teknik', 'system'], 'line_': ['fermion', 'photon', 'gluon', 'weak', 'higgs'],
       'lab_tab_': ['check', 'decay'], 'qw_confined_': ['single', 'diquark', 'colour'], 'qw_unlisted_': ['meson', 'baryon', 'exotic'],
       'law_': ['Q', 'B', 'Le', 'Lmu', 'Ltau', 'E']}
for pre, vals in dyn.items():
    static |= {pre + v for v in vals}
appsrc = open(J('python', 'subatomic', 'app.py'), encoding='utf-8').read()
static |= set(re.findall(r"_t\(\"([a-z_A-Z0-9]+)\"\)", appsrc)) | set(re.findall(r"\btr\(\w+, ['\"]([a-z_A-Z0-9]+)['\"]\)", appsrc))
static = {k for k in static if k not in dyn}  # bare prefixes
need = sorted(k for k in static if k not in tr)
err('i18n keys used in the UI but undefined: %s' % need) if need else ok('all %d UI keys are defined' % len(static))

print('cross-edition parity (verdict per library reaction)')
ref = {r['id']: (core.check_reaction(r['in'], r['out'], r.get('sqrt_s'))) for r in D['reactions']}
want = {k: sorted(v['violated']) for k, v in ref.items()}

node_js = (
    "const sa=require(%s);const o={};for(const r of sa.data.reactions){const x=sa.checkReaction(r.in,r.out,{sqrt_s:r.sqrt_s});o[r.id]=x.violated.slice().sort();}console.log(JSON.stringify(o))"
    % json.dumps(J('node', 'lib', 'index.js')))
try:
    got = json.loads(subprocess.check_output(['node', '-e', node_js], text=True))
    diff = [k for k in want if got.get(k) != want[k]]
    err('node differs on %s' % diff) if diff else ok('node agrees on %d reactions' % len(want))
except Exception as e:  # noqa: BLE001
    err('node check failed: %s' % e)

rs_dir = J('rust')
try:
    subprocess.check_call(['cargo', 'build', '--release', '--offline', '-q'], cwd=rs_dir)
    exe = os.path.join(rs_dir, 'target', 'release', 'subatomic')
    diff = []
    env = dict(os.environ, NO_COLOR='1')
    for r in D['reactions']:
        cmd = [exe, 'check', ' + '.join(r['in']) + ' -> ' + ' + '.join(r['out']), '--lang', 'en']
        if r.get('sqrt_s') is not None: cmd += ['--sqrt-s', str(r['sqrt_s'])]
        p = subprocess.run(cmd, capture_output=True, text=True, env=env)
        m = re.search(r'FORBIDDEN: (.*)', p.stdout)
        v = sorted(x.strip() for x in m.group(1).split(',')) if m else []
        if v != want[r['id']]: diff.append(r['id'])
    err('rust differs on %s' % diff) if diff else ok('rust agrees on %d reactions' % len(want))
except Exception as e:  # noqa: BLE001
    err('rust check failed: %s' % e)

print('phase simulation')
PH = json.load(open(J('data', 'phases.json'), encoding='utf-8'))['processes']
keys = {p['key'] for p in PH}
need = {'feynman:' + f['id'] for f in D['feynman']} | {'reaction:' + r['id'] for r in D['reactions']} | {'decay:' + k for k in D['decays']}
err('phases missing for: %s' % sorted(need - keys)) if need - keys else ok('%d processes (7 diagrams + %d reactions + %d decays) have phases' % (len(keys), len(D['reactions']), len(D['decays'])))
for p in PH:
    for ph in p['phases']:
        for lg in ('tr', 'en'):
            if not ph['title'][lg] or not ph['text'][lg]: err('empty phase text ' + p['key'])
            for r in ph['rows']:
                if not r['k'][lg] or not r['v'][lg]: err('empty row in ' + p['key'])
        if re.search(r'\d,\d', json.dumps([r['v']['en'] for r in ph['rows']], ensure_ascii=False)): err('decimal comma in English row of ' + p['key'])
ok('phase texts and rows are filled in both languages, English uses decimal points')
import tempfile, runpy
out_before = open(J('data', 'phases.json'), encoding='utf-8').read()
gen = runpy.run_path(J('tools', 'gen_phases.py'))
fresh = json.dumps(gen['build'](), ensure_ascii=False, indent=1) + '\n'
err('data/phases.json is stale: run tools/gen_phases.py') if fresh != out_before else ok('data/phases.json is up to date with the generator')
try:
    env = dict(os.environ, NO_COLOR='1')
    exe = os.path.join(rs_dir, 'target', 'release', 'subatomic')
    bad = []
    for lg in ('tr', 'en'):
        for k in sorted(keys):
            a = subprocess.run([sys.executable, '-m', 'subatomic', 'simulate', k, '--lang', lg], capture_output=True, text=True, env=env, cwd=J('python')).stdout
            b = subprocess.run(['node', J('node', 'bin', 'subatomic.js'), 'simulate', k, '--lang', lg], capture_output=True, text=True, env=env).stdout
            c = subprocess.run([exe, 'simulate', k, '--lang', lg], capture_output=True, text=True, env=env).stdout
            if not a or a != b or a != c: bad.append(k + ':' + lg)
    err('simulate output differs on %s' % bad[:6]) if bad else ok('python, node and rust print identical simulations for all %d processes (tr+en)' % len(keys))
except Exception as e:  # noqa: BLE001
    err('simulate parity failed: %s' % e)

ok('python is the reference implementation')
print()
if errors:
    print('%d problem(s)' % len(errors)); sys.exit(1)
print('all checks passed')

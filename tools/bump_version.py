#!/usr/bin/env python3
"""Set the version everywhere:  python3 tools/bump_version.py 2.1.0

Updates VERSION, python/pyproject.toml, rust/Cargo.toml and node/package.json,
then re-runs tools/sync.py so generated files and web copies follow.
"""
import json, os, re, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
J = lambda *p: os.path.join(ROOT, *p)

if len(sys.argv) != 2 or not re.fullmatch(r'\d+\.\d+\.\d+', sys.argv[1]):
    sys.exit('usage: bump_version.py X.Y.Z')
v = sys.argv[1]
open(J('VERSION'), 'w').write(v + '\n')
for path, pat in [(J('python', 'pyproject.toml'), r'(?m)^version = ".*"$'), (J('rust', 'Cargo.toml'), r'(?m)^version = ".*"$')]:
    s = open(path, encoding='utf-8').read()
    s = re.sub(pat, 'version = "%s"' % v, s, count=1)
    open(path, 'w', encoding='utf-8').write(s)
pj = J('node', 'package.json')
j = json.load(open(pj)); j['version'] = v
open(pj, 'w').write(json.dumps(j, indent=2, ensure_ascii=False) + '\n')
for wf in ('ci', 'pages'):
    path = J('.github', 'workflows', wf + '.yml')
    if os.path.exists(path):
        t = open(path, encoding='utf-8').read()
        t = re.sub(r'(?m)^run-name: "v[\d.]+ ', 'run-name: "v%s ' % v, t)
        open(path, 'w', encoding='utf-8').write(t)
subprocess.check_call([sys.executable, J('tools', 'sync.py')])
print('version ->', v)

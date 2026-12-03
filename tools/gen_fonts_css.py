"""Generate web/css/fonts.css from the woff2 files in web/fonts."""
import os, re
root = os.path.join(os.path.dirname(__file__), '..', 'web')
LAT = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
EXT = "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
FAM = {'fraunces': 'Fraunces', 'ibm-plex-sans': 'IBM Plex Sans', 'ibm-plex-mono': 'IBM Plex Mono',
       'syne': 'Syne', 'inconsolata': 'Inconsolata', 'space-mono': 'Space Mono'}
out = []
for f in sorted(os.listdir(os.path.join(root, 'fonts'))):
    m = re.match(r'(.+?)-(latin-ext|latin)-(.+)\.woff2$', f)
    if not m: continue
    key, sub, rest = m.groups()
    style = 'normal'; weight = rest.replace('-normal','')
    if key == 'fraunces':
        if rest.startswith('wght-italic'): style = 'italic'
        weight = '100 900'
    out.append("@font-face{font-family:'%s';font-style:%s;font-weight:%s;font-display:swap;src:url(../fonts/%s) format('woff2');unicode-range:%s}"
               % (FAM[key], style, weight, f, LAT if sub == 'latin' else EXT))
open(os.path.join(root, 'css', 'fonts.css'), 'w').write('\n'.join(out) + '\n')
print(len(out), 'faces')

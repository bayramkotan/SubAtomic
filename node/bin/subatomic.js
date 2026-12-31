#!/usr/bin/env node
'use strict';
const path = require('path');
const sa = require('../lib/index.js');
const T = require('../lib/term.js');

const args = process.argv.slice(2);
const lang = (() => { const i = args.indexOf('--lang'); if (i >= 0) { const v = args[i + 1]; args.splice(i, 2); return v === 'en' ? 'en' : 'tr'; } return /^tr/i.test(process.env.LANG || 'tr') ? 'tr' : 'en'; })();
const L = (o) => (o && (o[lang] || o.en)) || '';
const t = (k) => (sa.data.i18n[lang] && sa.data.i18n[lang][k]) || sa.data.i18n.en[k] || k;
const sym = (id) => sa.species.get(id).sym;
const side = (ids) => ids.map(sym).join(' + ');

const HELP = `SubAtomic ${sa.version}

  subatomic list [quark|lepton|gauge|scalar]   ${lang === 'tr' ? 'standart model parçacıkları' : 'Standard Model particles'}
  subatomic show <id>                          ${lang === 'tr' ? 'bir parçacığın kartı' : 'a particle card'}
  subatomic decay <id> [--roll]                ${lang === 'tr' ? 'bozunma kanalları ve zincir' : 'decay channels and chain'}
  subatomic check "n -> p + e- + anti_nu_e"    ${lang === 'tr' ? 'koruma yasalarını sına' : 'test the conservation laws'}
  subatomic reactions                          ${lang === 'tr' ? 'örnek reaksiyonlar' : 'example reactions'}
  subatomic feynman [id]                       ${lang === 'tr' ? 'ASCII Feynman diyagramı' : 'ASCII Feynman diagram'}
  subatomic simulate list [feynman|reaction|decay]   ${lang === 'tr' ? 'faz faz simülasyon listesi' : 'phase-by-phase simulation list'}
  subatomic simulate <id> [--phase N] [--step]  ${lang === 'tr' ? 'faz faz simülasyon' : 'phase-by-phase simulation'}
  subatomic event <higgs_gg|higgs_4l|z_mumu|w_enu|dijet> [n]   ${lang === 'tr' ? 'dedektör olayları ve histogram' : 'detector events and histogram'}
  subatomic serve [--port 8080]                ${lang === 'tr' ? 'web arayüzünü başlat' : 'serve the web UI'}
  --lang tr|en
`;

function cmdList(kind) {
  for (const p of sa.data.particles) {
    if (kind && p.type !== kind) continue;
    const s = sa.species.get(p.species);
    console.log(`${T.bold(sym(p.species).padEnd(4))} ${T.cyan(p.id.padEnd(8))} ${L(s.name).padEnd(16)} ${sa.fmtMass(s.m, lang).padStart(11)}   ${sa.frac(s.q3, 3).replace('+0', '0')}`);
  }
}

function cmdShow(id) {
  const p = sa.data.particles.find((x) => x.id === id || x.species === id);
  const s = sa.species.get(p ? p.species : sa.resolveId(id));
  if (!s) return fail(`unknown particle: ${id}`);
  console.log(`${T.bold(s.sym)}  ${L(s.name)}  ${T.dim('(' + s.kind + ')')}`);
  console.log(`${t('mass')}: ${sa.fmtMass(s.m, lang)}   ${t('charge')}: ${sa.frac(s.q3, 3).replace('+0', '0')}   B: ${sa.frac(s.b3, 3).replace('+0', '0')}   L: e${s.le} μ${s.lmu} τ${s.ltau}   S: ${s.S}`);
  if (p) {
    const tx = p.text[lang] || p.text.en;
    console.log('\n' + T.strip(tx.desc) + '\n\n' + T.green(t('simple_label') + ': ') + T.strip(tx.simple) + '\n\n' + T.dim(T.strip(tx.fact)));
  }
  const d = sa.decayOf(s.id);
  if (d) cmdDecay(s.id, false);
}

function cmdDecay(id, roll) {
  const sid = sa.resolveId(id); const d = sa.decayOf(sid);
  if (!d) return fail(`no decay data for ${id}`);
  console.log(`${T.bold(sym(sid))}  ${t('lifetime')}: ${sa.fmtTime(d.lifetime_s, lang)}`);
  for (const c of d.channels) console.log(`  ${String(c.br).padStart(6)}%  ${side(c.products)}${c.virtual ? T.dim('  (' + t('virtual_short') + ')') : ''}`);
  if (roll || true) {
    const rnd = sa.mulberry32(Date.now() & 0xffff);
    const walk = (x, depth) => {
      const dd = sa.decayOf(x); const pad = '  '.repeat(depth);
      if (!dd || depth > 5) return console.log(pad + sym(x));
      const ch = sa.pickChannel(x, rnd);
      if (!ch) return console.log(pad + sym(x) + T.dim(' → ' + t('chain_other')));
      console.log(pad + sym(x) + T.dim(` ${ch.br}%`));
      ch.products.forEach((p) => walk(p, depth + 1));
    };
    console.log('\n' + T.cyan(t('chain_title')));
    walk(sid, 0);
  }
}

function cmdCheck(text) {
  const p = sa.parseReaction(text);
  if (p.unknown.length) return fail(`${t('lab_unknown')}: ${p.unknown.join(', ')}`);
  if (!p.ins.length || !p.outs.length) return fail(t('lab_bad_hint'));
  const r = sa.checkReaction(p.ins, p.outs, {});
  console.log(`${side(p.ins)} → ${side(p.outs)}\n`);
  for (const row of r.rows) console.log(`  ${(t('law_' + row.id)).padEnd(24)} ${row.inStr.padStart(5)} → ${row.outStr.padEnd(5)} ${row.ok ? T.green('✓') : T.red('✗')}`);
  console.log(`  ${t('law_E').padEnd(24)} ${sa.fmtMass(r.energy.avail, lang).padStart(9)} → ${sa.fmtMass(r.energy.needed, lang).padEnd(9)} ${r.energy.ok ? T.green('✓') : T.red('✗')}`);
  console.log(`  ${'S'.padEnd(24)} ${String(r.strangeness.in).padStart(5)} → ${String(r.strangeness.out).padEnd(5)} ${r.strangeness.changed ? T.yellow('Δ') : '='}`);
  console.log('\n' + (r.allowed ? T.green(T.bold(t('lab_allowed').toUpperCase())) : T.red(T.bold(t('lab_forbidden').toUpperCase()) + ': ' + r.violated.map((v) => t('viol_' + v)).join(' · '))));
  if (r.weakOnly) console.log(T.yellow(T.strip(t('lab_weak_only'))));
  process.exitCode = r.allowed ? 0 : 1;
}

function cmdReactions() {
  for (const r of sa.data.reactions) console.log(`${T.cyan(r.id.padEnd(20))} ${(r.kind).padEnd(9)} ${side(r.in)} → ${side(r.out)}`);
}

function cmdFeynman(id) {
  const list = id ? sa.data.feynman.filter((f) => f.id === id) : sa.data.feynman;
  if (!list.length) return fail(`unknown diagram: ${id}`);
  for (const f of list) console.log(`${T.bold(L(f.title))}  ${T.dim(f.cat + ' · ' + (lang === 'en' ? f.coupling_en : f.coupling))}\n${lang === 'en' ? f.eq_en : f.eq}\n\n${f.ascii.join('\n')}\n\n${L(f.desc)}\n`);
}

const cps = (x) => [...x].length;
const padR = (x, w) => x + ' '.repeat(Math.max(0, w - cps(x)));
function wrap(text, width = 76) {
  const lines = []; let cur = '';
  for (const w of text.split(' ')) {
    if (cur && cps(cur) + 1 + cps(w) > width) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) lines.push(cur);
  return lines;
}
const mark = (ok) => (ok == null ? '' : ok ? T.green(' ✓') : T.red(' ✗'));

async function cmdSimulate(rest) {
  const procs = sa.data.phases.processes;
  rest = rest.slice();
  let wantPhase = null; let step = false;
  let i = rest.indexOf('--phase');
  if (i >= 0) { wantPhase = parseInt(rest[i + 1], 10) || 1; rest.splice(i, 2); }
  i = rest.indexOf('--step');
  if (i >= 0) { step = true; rest.splice(i, 1); }
  if (!rest.length || rest[0] === 'list') {
    const kind = rest[1];
    for (const p of procs) {
      if (kind && p.kind !== kind) continue;
      console.log(`${T.cyan(padR(p.key, 27))} ${String(p.phases.length).padStart(2)}  ${L(p.title)}`);
    }
    return;
  }
  const found = procs.filter((p) => p.key === rest[0] || p.id === rest[0]);
  if (!found.length) return fail(`unknown process: ${rest[0]}  (subatomic simulate list)`);
  for (const p of found) {
    const n = p.phases.length;
    console.log(`${T.bold(L(p.title))}  ${T.dim(L(p.eq))}\n${T.dim(p.key + ' · ' + n + ' ' + (lang === 'tr' ? 'faz' : 'phases'))}\n`);
    for (let k = 0; k < n; k++) {
      const idx = k + 1; const ph = p.phases[k];
      if (wantPhase != null && idx !== wantPhase) continue;
      console.log(`${T.cyan(T.bold(`▸ [${idx}/${n}]`))} ${T.bold(L(ph.title))}${mark(ph.ok)}`);
      for (const ln of wrap(L(ph.text))) console.log('      ' + ln);
      const w = Math.max(0, ...ph.rows.map((r) => cps(L(r.k))));
      for (const r of ph.rows) console.log(`    ${padR(L(r.k), w)}  ${L(r.v)}${mark(r.ok)}`);
      console.log('');
      if (step && process.stdin.isTTY && idx < n) {
        await new Promise((res) => { const rl = require('readline').createInterface({ input: process.stdin, output: process.stdout }); rl.question(T.dim('  ⏎ ' + (lang === 'tr' ? 'sonraki faz' : 'next phase')), () => { rl.close(); res(); }); });
      }
    }
  }
}

function cmdEvent(channel, n) {
  if (!sa.events.CHANNELS[channel]) return fail('channel?');
  const c = sa.events.CHANNELS[channel];
  const rnd = sa.mulberry32(42);
  const state = sa.events.runEvents(null, channel, n || 2000, rnd);
  const max = Math.max(...state.counts);
  const w = (c.range[1] - c.range[0]) / c.bins;
  console.log(`${channel}  ${state.total} ${t('det_events').replace('{n} ', '')}  (${c.xlabel} [GeV])`);
  state.counts.forEach((v, i) => {
    const lo = c.range[0] + i * w; const hot = c.hypothesis != null && Math.abs(lo + w / 2 - c.hypothesis) <= c.sigWindow;
    const bar = '█'.repeat(Math.round((v / max) * 48));
    console.log(`${String(Math.round(lo)).padStart(5)} ${hot ? T.yellow(bar) : T.cyan(bar)} ${v}`);
  });
  if (c.hypothesis != null && state.bkgInWin > 0) console.log(`\n${t('det_signif')}: ${sa.events.significance(state).toFixed(1)} σ`);
}

function cmdServe() {
  const http = require('http'); const fs = require('fs');
  const i = args.indexOf('--port'); const port = i >= 0 ? parseInt(args[i + 1], 10) : 8080;
  const root = path.join(__dirname, '..', 'web');
  const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain' };
  http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
    const f = path.normalize(path.join(root, p));
    if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
    fs.readFile(f, (e, buf) => { if (e) { res.writeHead(404); return res.end('not found'); } res.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); res.end(buf); });
  }).listen(port, '127.0.0.1', () => console.log(`SubAtomic ${sa.version}  →  http://127.0.0.1:${port}/   (Ctrl+C)`));
}

function fail(m) { console.error(T.red(m)); process.exitCode = 2; }

const [cmd, ...rest] = args;
switch (cmd) {
  case 'list': cmdList(rest[0]); break;
  case 'show': rest[0] ? cmdShow(rest[0]) : fail('show <id>'); break;
  case 'decay': rest[0] ? cmdDecay(rest[0], rest.includes('--roll')) : fail('decay <id>'); break;
  case 'check': rest[0] ? cmdCheck(rest.join(' ')) : fail('check "<reaction>"'); break;
  case 'reactions': cmdReactions(); break;
  case 'feynman': cmdFeynman(rest[0]); break;
  case 'simulate': cmdSimulate(rest); break;
  case 'event': cmdEvent(rest[0], parseInt(rest[1], 10)); break;
  case 'serve': cmdServe(); break;
  case '-v': case '--version': console.log(sa.version); break;
  default: console.log(HELP);
}

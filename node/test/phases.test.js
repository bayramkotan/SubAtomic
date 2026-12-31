const test = require('node:test');
const assert = require('node:assert');
const sa = require('../lib/index.js');

test('every diagram, reaction and decay has phases', () => {
  const keys = new Set(sa.data.phases.processes.map((p) => p.key));
  assert.equal(keys.size, 51);
  for (const f of sa.data.feynman) assert.ok(keys.has('feynman:' + f.id));
  for (const r of sa.data.reactions) assert.ok(keys.has('reaction:' + r.id));
  for (const k of Object.keys(sa.data.decays)) assert.ok(keys.has('decay:' + k));
});

test('forbidden reactions stop with a failed verdict', () => {
  const p = sa.data.phases.processes.find((x) => x.key === 'reaction:proton_decay');
  const last = p.phases[p.phases.length - 1];
  assert.equal(last.id, 'verdict');
  assert.equal(last.ok, false);
});

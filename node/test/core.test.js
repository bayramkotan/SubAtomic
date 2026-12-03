'use strict';
const test = require('node:test');
const assert = require('node:assert');
const sa = require('../lib/index.js');

test('every library reaction matches its declared verdict', () => {
  for (const r of sa.data.reactions) {
    const res = sa.checkReaction(r.in, r.out, { sqrt_s: r.sqrt_s, virtualOut: false });
    const expected = (r.violates || []).slice().sort().join();
    assert.strictEqual(res.violated.slice().sort().join(), expected, r.id);
    assert.strictEqual(res.allowed, r.kind !== 'forbidden', r.id);
  }
});

test('parser accepts ids and arrows', () => {
  const p = sa.parseReaction('n → p + e- + anti_nu_e');
  assert.deepStrictEqual(p.ins, ['n']);
  assert.deepStrictEqual(p.outs, ['p', 'e-', 'anti_nu_e']);
  assert.deepStrictEqual(p.unknown, []);
});

test('proton = uud is colour neutral and known', () => {
  const r = sa.hadronLookup(['u', 'u', 'd']);
  assert.strictEqual(r.status, 'known');
  assert.strictEqual(r.hadron, 'p');
  assert.strictEqual(sa.hadronLookup(['u', 'd']).status, 'confined');
});

test('event generator is deterministic and peaks at the resonance', () => {
  const a = sa.events.runEvents(null, 'z_mumu', 1500, sa.mulberry32(1));
  const b = sa.events.runEvents(null, 'z_mumu', 1500, sa.mulberry32(1));
  assert.deepStrictEqual(a.counts, b.counts);
  const peak = a.counts.indexOf(Math.max(...a.counts));
  const c = sa.events.CHANNELS.z_mumu; const w = (c.range[1] - c.range[0]) / c.bins;
  assert.ok(Math.abs(c.range[0] + (peak + 0.5) * w - 91.19) < 3);
});

test('two-body decay conserves four-momentum', () => {
  const rnd = sa.mulberry32(5);
  const parent = sa.events.produce(125.2, 20, 1.5, rnd);
  const [a, b] = sa.events.decayParent(parent, 125.2, 0, 0, rnd);
  assert.ok(Math.abs(sa.events.mass([a, b]) - 125.2) < 1e-6);
});

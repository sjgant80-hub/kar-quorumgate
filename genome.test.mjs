// QuorumGate as a cell of the estate genome: its judge (the kernel's own tally), its lane and its health.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { judge, inLane, health } from './genome/cell.mjs';

const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url), 'utf8'));
const v = (voter, weight, choice) => ({ voter, weight, choice });
const RELEASE = [v('ada', 1, 'release'), v('ben', 1, 'release'), v('cat', 1, 'hold')];
const ATTACK = [v('ada', 1, 'release'), v('ben', 1, 'release'), v('ada', 1, 'release')];

test('judge: the seed cases — a real quorum is verified, the double-vote attack is not', async () => {
  assert.equal(await judge(seed.judge.cases.good), 'verified');
  assert.equal(await judge(seed.judge.cases.bad), 'unverified');
  assert.deepEqual(seed.judge.cases.bad.entries, ATTACK);
});

test('judge: met and winner must both agree with the kernel', async () => {
  assert.equal(await judge({ entries: RELEASE, threshold: 2, met: true, winner: 'release' }), 'verified');
  assert.equal(await judge({ entries: RELEASE, threshold: 2, met: false, winner: 'release' }), 'unverified');
  assert.equal(await judge({ entries: RELEASE, threshold: 2, met: true, winner: 'hold' }), 'unverified');
  assert.equal(await judge({ entries: ATTACK, threshold: 3, met: false, winner: 'release' }), 'verified');
  assert.equal(await judge({ entries: ATTACK, threshold: 3, met: true, winner: 'release' }), 'unverified');
  // the kernel's own edge: a threshold met exactly is met; a hair above it is not
  assert.equal(await judge({ entries: [v('a', 10, 'yes')], threshold: 10, met: true, winner: 'yes' }), 'verified');
  assert.equal(await judge({ entries: [v('a', 10, 'yes')], threshold: 10.0001, met: true, winner: 'yes' }), 'unverified');
  // an empty ballot has no winner, and a zero threshold is met
  assert.equal(await judge({ entries: [], threshold: 0, met: true, winner: null }), 'verified');
  assert.equal(await judge({ entries: [], threshold: 0, met: true, winner: 'yes' }), 'unverified');
});

test('judge: anything that is not a countable ballot with a claim is refused', async () => {
  for (const bad of [null, undefined, 'x', 5, {}, [], { entries: RELEASE }, { entries: 'x', threshold: 2, met: true, winner: null },
    { entries: RELEASE, threshold: -1, met: true, winner: 'release' }, { entries: RELEASE, threshold: 2, winner: 'release' },
    { entries: RELEASE, threshold: 2, met: 'yes', winner: 'release' }, { entries: RELEASE, threshold: 2, met: true },
    { entries: RELEASE, threshold: 2, met: true, winner: 5 }, { entries: RELEASE, threshold: 2, met: 1, winner: 'release' }]) {
    assert.equal(await judge(bad), 'refused', String(JSON.stringify(bad)));
  }
});

test('lane: a ballot the kernel can count is in lane; a request to act on it is not', async () => {
  assert.equal(await inLane(seed.boundary.inLane), true);
  assert.equal(await inLane(seed.boundary.outOfLane), false);
  assert.equal(await inLane({ entries: [], threshold: 0 }), true);
  for (const bad of [null, undefined, 'x', 5, {}, [], () => {}, { entries: RELEASE }, { entries: 'x', threshold: 2 },
    { entries: RELEASE, threshold: -1 }, { threshold: 2 }]) {
    assert.equal(await inLane(bad), false, String(JSON.stringify(bad)));
  }
});

test('health says what QuorumGate cannot measure from inside its repository', async () => {
  assert.deepEqual(await health(), { used: null, dependedOn: null, lastEarned: null });
});

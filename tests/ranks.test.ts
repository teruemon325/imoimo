import assert from 'node:assert/strict';
import test from 'node:test';
import { getRank } from '../src/game/ranks.ts';

const boundaries = [
  [0, 'みならい農家'], [99, 'みならい農家'],
  [100, 'いもほり農家'], [499, 'いもほり農家'],
  [500, 'いもほり職人'], [1499, 'いもほり職人'],
  [1500, 'いもほり名人'], [2999, 'いもほり名人'],
  [3000, 'いもほり仙人'], [4999, 'いもほり仙人'],
  [5000, 'いもほり神'], [100000, 'いもほり神'],
] as const;

for (const [score, name] of boundaries) {
  test(`${score}点の称号は${name}`, () => {
    assert.equal(getRank(score).name, name);
  });
}

test('得点が複数の区切りを越えても、到達した称号を返す', () => {
  assert.equal(getRank(80).name, 'みならい農家');
  assert.equal(getRank(2100).name, 'いもほり名人');
  assert.equal(getRank(5100).name, 'いもほり神');
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { getRank } from '../src/game/ranks.ts';

const boundaries = [
  [0, 'みならい農家'], [999, 'みならい農家'],
  [1000, 'いもほり農家'], [4999, 'いもほり農家'],
  [5000, 'いもほり職人'], [7999, 'いもほり職人'],
  [8000, 'いもほり名人'], [8999, 'いもほり名人'],
  [9000, 'いもほり仙人'], [9999, 'いもほり仙人'],
  [10000, 'いもほり神'], [100000, 'いもほり神'],
] as const;

for (const [score, name] of boundaries) {
  test(`${score}点の称号は${name}`, () => {
    assert.equal(getRank(score).name, name);
  });
}

test('得点が複数の区切りを越えても、到達した称号を返す', () => {
  assert.equal(getRank(80).name, 'みならい農家');
  assert.equal(getRank(5100).name, 'いもほり職人');
  assert.equal(getRank(9890).name, 'いもほり仙人');
  assert.equal(getRank(10100).name, 'いもほり神');
});

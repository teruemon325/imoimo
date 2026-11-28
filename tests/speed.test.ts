import assert from 'node:assert/strict';
import test from 'node:test';
import { getDropIntervalFrames } from '../src/game/speed.ts';

test('開始から30秒間は従来どおり1マス1秒で落下する', () => {
  for (const seconds of [0, 10, 29, 30]) {
    assert.equal(getDropIntervalFrames(seconds * 60), 60);
  }
});

test('時間が経っても段差なく、1分あたり100ミリ秒ずつ加速する', () => {
  assert.equal(getDropIntervalFrames(60 * 60), 57);
  assert.equal(getDropIntervalFrames(90 * 60), 54);
  assert.equal(getDropIntervalFrames(120 * 60), 51);
  assert.equal(getDropIntervalFrames(180 * 60), 45);
  assert.equal(getDropIntervalFrames(300 * 60), 33);

  for (const seconds of [30, 60, 90, 120, 300, 450]) {
    const boundary = seconds * 60;
    const change = getDropIntervalFrames(boundary - 1) - getDropIntervalFrames(boundary + 1);
    assert.ok(change >= 0 && change < 0.004, `${seconds}秒の前後で急加速しない`);
  }
});

test('7分30秒で最速に達し、落下間隔は0.3秒より短くならない', () => {
  assert.ok(getDropIntervalFrames(449 * 60) > 18);
  assert.equal(getDropIntervalFrames(450 * 60), 18);
  assert.equal(getDropIntervalFrames(3600 * 60), 18);
});

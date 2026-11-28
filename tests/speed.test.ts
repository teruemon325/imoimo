import assert from 'node:assert/strict';
import test from 'node:test';
import { getDropIntervalFrames } from '../src/game/speed.ts';

test('開始から30秒間は従来どおり1マス1秒で落下する', () => {
  for (const seconds of [0, 10, 29, 30]) {
    assert.equal(getDropIntervalFrames(seconds * 60), 60);
  }
});

test('時間が経っても段差なく、1分あたり200ミリ秒ずつ加速する', () => {
  assert.equal(getDropIntervalFrames(60 * 60), 54);
  assert.equal(getDropIntervalFrames(90 * 60), 48);
  assert.equal(getDropIntervalFrames(120 * 60), 42);
  assert.equal(getDropIntervalFrames(180 * 60), 30);
  assert.equal(getDropIntervalFrames(240 * 60), 18);

  for (const seconds of [30, 60, 90, 120, 180, 240, 255]) {
    const boundary = seconds * 60;
    const change = getDropIntervalFrames(boundary - 1) - getDropIntervalFrames(boundary + 1);
    assert.ok(change >= 0 && change < 0.007, `${seconds}秒の前後で急加速しない`);
  }
});

test('4分15秒で最速に達し、落下間隔は0.25秒より短くならない', () => {
  assert.ok(getDropIntervalFrames(254 * 60) > 15);
  assert.equal(getDropIntervalFrames(255 * 60), 15);
  assert.equal(getDropIntervalFrames(3600 * 60), 15);
});

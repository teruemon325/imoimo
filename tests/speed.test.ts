import assert from 'node:assert/strict';
import test from 'node:test';
import { getDropIntervalFrames } from '../src/game/speed.ts';

test('開始から30秒間は従来どおり1マス1秒で落下する', () => {
  for (const seconds of [0, 10, 29, 30]) {
    assert.equal(getDropIntervalFrames(seconds * 60), 60);
  }
});

test('時間が経っても段差なく、1分あたり50ミリ秒ずつ加速する', () => {
  assert.equal(getDropIntervalFrames(90 * 60), 57);
  assert.equal(getDropIntervalFrames(120 * 60), 55.5);
  assert.equal(getDropIntervalFrames(300 * 60), 46.5);

  for (const seconds of [30, 60, 90, 120, 300]) {
    const boundary = seconds * 60;
    const change = getDropIntervalFrames(boundary - 1) - getDropIntervalFrames(boundary + 1);
    assert.ok(change >= 0 && change < 0.002, `${seconds}秒の前後で急加速しない`);
  }
});

test('長時間遊んでも落下間隔は0.4秒より短くならない', () => {
  assert.equal(getDropIntervalFrames(750 * 60), 24);
  assert.equal(getDropIntervalFrames(3600 * 60), 24);
});

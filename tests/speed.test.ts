import assert from 'node:assert/strict';
import test from 'node:test';
import { getDropIntervalFrames } from '../src/game/speed.ts';

test('開始から30秒間は1マス0.85秒で落下する', () => {
  for (const seconds of [0, 10, 29, 30]) {
    assert.equal(getDropIntervalFrames(seconds * 60), 51);
  }
});

test('時間が経っても段差なく、1分あたり200ミリ秒ずつ加速する', () => {
  assert.equal(getDropIntervalFrames(60 * 60), 45);
  assert.equal(getDropIntervalFrames(90 * 60), 39);
  assert.equal(getDropIntervalFrames(120 * 60), 33);
  assert.equal(getDropIntervalFrames(180 * 60), 21);

  for (const seconds of [30, 60, 90, 120, 180, 210]) {
    const boundary = seconds * 60;
    const change = getDropIntervalFrames(boundary - 1) - getDropIntervalFrames(boundary + 1);
    assert.ok(change >= 0 && change < 0.007, `${seconds}秒の前後で急加速しない`);
  }
});

test('3分30秒で最速に達し、落下間隔は0.25秒より短くならない', () => {
  assert.ok(getDropIntervalFrames(209 * 60) > 15);
  assert.equal(getDropIntervalFrames(210 * 60), 15);
  assert.equal(getDropIntervalFrames(3600 * 60), 15);
});

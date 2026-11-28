import assert from 'node:assert/strict';
import test from 'node:test';
import { loadHighScore, saveHighScore, loadMuted, saveMuted, PREFERENCE_KEYS } from '../src/game/preferences.ts';

const memoryStorage = () => {
  const values = new Map<string, string>();
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
};

test('保存がない場合は最高得点0・ミュートなしで始まる', () => {
  const storage = memoryStorage();
  assert.equal(loadHighScore(storage), 0);
  assert.equal(loadMuted(storage), false);
});

test('最高得点と音の設定を読み戻せる', () => {
  const storage = memoryStorage();
  saveHighScore(2000, storage);
  saveMuted(true, storage);
  assert.equal(loadHighScore(storage), 2000);
  assert.equal(loadMuted(storage), true);
  saveMuted(false, storage);
  assert.equal(loadMuted(storage), false);
});

test('低い得点で既存の最高記録を上書きしない', () => {
  const storage = memoryStorage();
  saveHighScore(2000, storage);
  saveHighScore(120, storage);
  assert.equal(loadHighScore(storage), 2000);
  saveHighScore(2500, storage);
  assert.equal(loadHighScore(storage), 2500);
});

test('破損した得点や音設定は安全な初期値で扱う', () => {
  const storage = memoryStorage();
  for (const value of ['', ' ', '-1', '3.5', 'Infinity', 'NaN', 'garbage', String(Number.MAX_SAFE_INTEGER + 1)]) {
    storage.setItem(PREFERENCE_KEYS.highScore, value);
    assert.equal(loadHighScore(storage), 0);
  }
  storage.setItem(PREFERENCE_KEYS.muted, 'garbage');
  assert.equal(loadMuted(storage), false);
});

test('無効な得点を保存しない', () => {
  const storage = memoryStorage();
  saveHighScore(100, storage);
  for (const value of [-1, 0.5, NaN, Infinity]) saveHighScore(value, storage);
  assert.equal(loadHighScore(storage), 100);
});

test('ストレージの読み書きが拒否されても例外を外へ出さない', () => {
  const storage = { getItem: () => { throw Error('blocked'); }, setItem: () => { throw Error('quota'); } };
  assert.equal(loadHighScore(storage), 0);
  assert.equal(loadMuted(storage), false);
  assert.doesNotThrow(() => saveHighScore(2000, storage));
  assert.doesNotThrow(() => saveMuted(true, storage));
});

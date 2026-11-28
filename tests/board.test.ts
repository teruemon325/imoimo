import assert from 'node:assert/strict';
import test from 'node:test';
import { raiseSoilRow, settleGrid, type Grid } from '../src/game/board.ts';

const empty = (): Grid<string> => Array.from({ length: 12 }, () => Array(6).fill(null));

test('土の穴の上のおいもは、土を追加した時点で下まで落ちる', () => {
  const grid = empty();
  grid[11][1] = 'JAGA';
  assert.equal(raiseSoilRow(grid, 'DIRT', 1), true);
  assert.equal(grid[11][1], 'JAGA');
  assert.equal(grid[10][1], null);
});

test('穴の上に複数のおいもがあっても、順番を保ってすぐに落ちる', () => {
  const grid = empty();
  grid[10][1] = 'SATSUMA';
  grid[11][1] = 'JAGA';
  raiseSoilRow(grid, 'DIRT', 1);
  assert.equal(grid[9][1], null);
  assert.equal(grid[10][1], 'SATSUMA');
  assert.equal(grid[11][1], 'JAGA');
});

test('土で支えられた列は1段上がり、土は穴以外の5マスに入る', () => {
  const grid = empty();
  grid[11][2] = 'SATO';
  raiseSoilRow(grid, 'DIRT', 1);
  assert.equal(grid[10][2], 'SATO');
  assert.deepEqual(grid[11], ['DIRT', null, 'DIRT', 'DIRT', 'DIRT', 'DIRT']);
});

test('最上段においもがある場合は盤面を変更せずに失敗を返す', () => {
  const grid = empty();
  grid[0][0] = 'NAGA';
  const before = structuredClone(grid);
  assert.equal(raiseSoilRow(grid, 'DIRT', 1), false);
  assert.deepEqual(grid, before);
});

test('連続して土が上がっても宙に浮くおいもは残らない', () => {
  const grid = empty();
  grid[11][1] = 'JAGA';
  raiseSoilRow(grid, 'DIRT', 1);
  raiseSoilRow(grid, 'DIRT', 1);
  assert.equal(grid[11][1], 'JAGA');
  assert.equal(settleGrid(grid), false);
});

test('重力処理は隙間を詰め、安定した盤面に再適用しても変わらない', () => {
  const grid = empty();
  grid[2][0] = 'JAGA';
  grid[8][0] = 'NAGA';
  assert.equal(settleGrid(grid), true);
  assert.equal(grid[10][0], 'JAGA');
  assert.equal(grid[11][0], 'NAGA');
  assert.equal(settleGrid(grid), false);
});

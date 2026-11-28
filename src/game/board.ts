export type Grid<T> = (T | null)[][];

/** Settle each column in place without changing the order of its pieces. */
export function settleGrid<T>(grid: Grid<T>): boolean {
  let changed = false;
  const rows = grid.length;
  const cols = grid[0].length;
  for (let x = 0; x < cols; x++) {
    for (let y = rows - 2; y >= 0; y--) {
      if (grid[y][x] !== null && grid[y + 1][x] === null) {
        let targetY = y + 1;
        while (targetY + 1 < rows && grid[targetY + 1][x] === null) targetY++;
        grid[targetY][x] = grid[y][x];
        grid[y][x] = null;
        changed = true;
      }
    }
  }
  return changed;
}

/** Raise only the locked board, then immediately fill any unsupported gap. */
export function raiseSoilRow<T>(grid: Grid<T>, soil: T, gapIndex: number): boolean {
  if (grid[0].some(cell => cell !== null)) return false;
  const rows = grid.length;
  const cols = grid[0].length;
  for (let y = 0; y < rows - 1; y++) grid[y] = [...grid[y + 1]];
  grid[rows - 1] = Array<T | null>(cols).fill(soil);
  grid[rows - 1][gapIndex] = null;
  settleGrid(grid);
  return true;
}

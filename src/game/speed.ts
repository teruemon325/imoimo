// Game time is measured in frames normalized to 60 Hz, excluding pauses.
export const INITIAL_DROP_INTERVAL = 51; // 0.85 seconds per cell
const INITIAL_PACE_FRAMES = 30 * 60;
const MIN_DROP_INTERVAL = 15;
const DROP_INTERVAL_REDUCTION_PER_MINUTE = 12;

export function getDropIntervalFrames(activeFrames: number): number {
  // Keep the opening pace, then shorten each drop by 200 ms per minute.
  // Score does not affect speed, so a large chain cannot cause a sudden jump.
  const acceleratingFrames = Math.max(0, activeFrames - INITIAL_PACE_FRAMES);
  const acceleratingMinutes = acceleratingFrames / (60 * 60);
  return Math.max(
    MIN_DROP_INTERVAL,
    INITIAL_DROP_INTERVAL - acceleratingMinutes * DROP_INTERVAL_REDUCTION_PER_MINUTE,
  );
}

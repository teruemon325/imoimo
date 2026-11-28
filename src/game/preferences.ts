type PreferenceStorage = Pick<Storage, 'getItem' | 'setItem'>;

export const PREFERENCE_KEYS = {
  highScore: 'imoimo.highScore',
  muted: 'imoimo.muted',
} as const;

export function loadHighScore(storage?: PreferenceStorage): number {
  try {
    const raw = (storage ?? window.localStorage).getItem(PREFERENCE_KEYS.highScore);
    const value = raw === null || raw.trim() === '' ? NaN : Number(raw);
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  } catch {
    return 0;
  }
}

export function saveHighScore(value: number, storage?: PreferenceStorage): void {
  if (!Number.isSafeInteger(value) || value < 0) return;
  try {
    const target = storage ?? window.localStorage;
    // An older tab must not replace a newer, higher record.
    target.setItem(PREFERENCE_KEYS.highScore, String(Math.max(value, loadHighScore(target))));
  } catch {
    // Storage can be unavailable; gameplay should still work.
  }
}

export function loadMuted(storage?: PreferenceStorage): boolean {
  try {
    return (storage ?? window.localStorage).getItem(PREFERENCE_KEYS.muted) === 'true';
  } catch {
    return false;
  }
}

export function saveMuted(value: boolean, storage?: PreferenceStorage): void {
  try {
    (storage ?? window.localStorage).setItem(PREFERENCE_KEYS.muted, String(value));
  } catch {
    // Muting still works for the current session if persistence is blocked.
  }
}

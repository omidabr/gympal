// How long a workout took. The workout clock is optional: a workout saved without starting it has `noTimer: true` and no time.
// The clock never counts past 3 hours (people forget to close the workout).
export const MAX_MS = 3 * 3600 * 1000;
export const hasTime = w => !w.noTimer;
export const durationMs = w => w.noTimer ? 0 : Math.min(MAX_MS, Math.max(0, (w.finishedAt || w.startedAt) - w.startedAt));
export const mins = w => Math.max(1, Math.round(durationMs(w) / 60000));

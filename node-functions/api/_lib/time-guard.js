// 时间窗：ts 必须是 10 秒内的毫秒时间戳。
export const FRESH_WINDOW_MS = 10000;

export function parseTs(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.floor(n);
}

export function isFresh(ts, now = Date.now(), windowMs = FRESH_WINDOW_MS) {
  const t = typeof ts === 'number' ? ts : parseTs(ts);
  if (t === null) return false;
  return Math.abs(now - t) <= windowMs;
}

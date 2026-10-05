// 前端时钟：本地时间 + 服务端纠偏偏移。
// 代理 403 过期时会回 serverNow，client 记下偏移后重试一次即可扛住 10s 窗口。
let offsetMs = 0;

export function getCorrectedNow(): number {
  return Date.now() + offsetMs;
}

export function noteServerTime(serverNow: number | string): void {
  const n = Number(serverNow);
  if (Number.isFinite(n) && n > 0) {
    offsetMs = n - Date.now();
  }
}

export function resetClockForTest(): void {
  offsetMs = 0;
}

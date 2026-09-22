// 后端分片 A：与前端 salt-a.ts 同值、独立实现。
function foldA(x) {
  return Math.floor(x);
}

export function chunkA() {
  const c0 = foldA(7 * 13 + 3 ** 2); // 100
  const c1 = foldA(5 ** 3 - 14); // 111
  const c2 = foldA(220 / 2); // 110
  const c3 = foldA(74 + 37); // 111
  return String.fromCharCode(c0, c1, c2, c3);
}

// 后端分片 B：与前端 salt-b.ts 同值、独立实现。
function foldB(x) {
  return Math.floor(x);
}

export function chunkB() {
  const c0 = foldB(2 ** 6 + 52); // 116
  const c1 = foldB(13 * 8); // 104
  const c2 = foldB(9 * 11 - 2); // 97
  const c3 = foldB(3 ** 4 + 18); // 99
  return String.fromCharCode(c0, c1, c2, c3);
}

// 后端分片 C：与前端 salt-c.ts 同值、独立实现。
function foldC(x) {
  return Math.floor(x);
}

export function chunkC() {
  const c0 = foldC(15 * 7 + 2); // 107
  const c1 = foldC(3 * 36 + 1); // 109
  const c2 = foldC(50 * 2 + 1); // 101
  return String.fromCharCode(c0, c1, c2);
}

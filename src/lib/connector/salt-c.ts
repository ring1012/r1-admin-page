// 第三分片：拼出 salt 的第 3 段（3 个字符）。
function foldC(x: number): number {
  return Math.floor(x);
}

export function chunkC() {
  const c0 = foldC(15 * 7 + 2); // 105 + 2 = 107 -> 'k'
  const c1 = foldC(3 * 36 + 1); // 108 + 1 = 109 -> 'm'
  const c2 = foldC(50 * 2 + 1); // 101 -> 'e'
  return String.fromCharCode(c0, c1, c2);
}

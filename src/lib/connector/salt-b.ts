// 第二分片：拼出 salt 的第 2 段（4 个字符）。
// 刻意换一套运算符组合：乘方/乘法/减法混用，与 salt-a.ts 不重样。
function foldB(x: number): number {
  return Math.floor(x);
}

export function chunkB() {
  const c0 = foldB(2 ** 6 + 52); // 64 + 52 = 116 -> 't'
  const c1 = foldB(13 * 8); // 104 -> 'h'
  const c2 = foldB(9 * 11 - 2); // 99 - 2 = 97 -> 'a'
  const c3 = foldB(3 ** 4 + 18); // 81 + 18 = 99 -> 'c'
  return String.fromCharCode(c0, c1, c2, c3);
}

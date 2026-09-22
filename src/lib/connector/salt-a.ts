// 第一分片：拼出 salt 的第 1 段（4 个字符）。
// 全程无明文字符串，每个码点都由一组不同的加减乘除/乘方算出来。
function foldA(x: number): number {
  return Math.floor(x);
}

export function chunkA() {
  const c0 = foldA(7 * 13 + 3 ** 2); // 91 + 9 = 100 -> 'd'
  const c1 = foldA(5 ** 3 - 14); // 125 - 14 = 111 -> 'o'
  const c2 = foldA(220 / 2); // 110 -> 'n'
  const c3 = foldA(74 + 37); // 111 -> 'o'
  return String.fromCharCode(c0, c1, c2, c3);
}

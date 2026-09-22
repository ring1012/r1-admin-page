import { toSignString, type SignInput } from './canonical.js';

// 前端签名：分 digestOnce -> mixSecond -> formatSign 三步，
// 与后端 node-functions/api/_lib/signer.js 同算法、不同实现位置。

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b: number) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function sha256HexWeb(message: string): Promise<string> {
  const data = new TextEncoder().encode(message);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

// 第一步：对规范串做一次 SHA-256。
export async function digestOnce(signString: string): Promise<string> {
  return sha256HexWeb(signString);
}

// 第二步：把首轮结果与 ts、盐长度再混合一次，加大逆推成本。
export async function mixSecond(round1: string, ts: number | string, saltLength: number): Promise<string> {
  return sha256HexWeb(round1 + '.' + String(ts) + '.' + String(saltLength));
}

// 第三步：截断 + 版本前缀，隐藏完整哈希。
export function formatSign(round2Hex: string): string {
  return 'v2.' + round2Hex.slice(8, 40);
}

export async function buildSign(input: SignInput): Promise<string> {
  const first = toSignString(input);
  const round1 = await digestOnce(first);
  const round2 = await mixSecond(round1, input.ts, input.salt.length);
  return formatSign(round2);
}

import { createHash, timingSafeEqual } from 'node:crypto';
import { toSignString } from './canonical.js';

// 与前端 signer.ts 同算法：digestOnce -> mixSecond -> formatSign。
export function sha256Hex(message) {
  return createHash('sha256').update(message, 'utf8').digest('hex');
}

export function digestOnce(signString) {
  return sha256Hex(signString);
}

export function mixSecond(round1, ts, saltLength) {
  return sha256Hex(round1 + '.' + String(ts) + '.' + String(saltLength));
}

export function formatSign(round2Hex) {
  return 'v2.' + round2Hex.slice(8, 40);
}

export function buildSign(input) {
  const first = toSignString(input);
  const round1 = digestOnce(first);
  const round2 = mixSecond(round1, input.ts, input.salt.length);
  return formatSign(round2);
}

export function safeEqual(a, b) {
  const ab = Buffer.from(String(a), 'utf8');
  const bb = Buffer.from(String(b), 'utf8');
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

import { buildSign, safeEqual } from './signer.js';
import { isFresh } from './time-guard.js';
import { getServerSalt } from './server-salt.js';

// 需要验签的两个上游路径；其他 path（如 unbind）保持原透传行为。
export const SIGNED_PATHS = ['/v1/devices/query', '/v1/devices/auth'];
export const TS_HEADER = 'x-ts';
export const SIGN_HEADER = 'x-sign-v2';

export function needsSign(path) {
  return SIGNED_PATHS.includes(path);
}

// auth / query 分开两个入口（内部共用 verifyCommon），满足“分散到不同方法”。
export function verifyAuth({ body, ts, sign, now, env }) {
  if (body.path !== '/v1/devices/auth') return { ok: false, reason: 'PATH_MISMATCH' };
  return verifyCommon({ body, ts, sign, now, env });
}

export function verifyQuery({ body, ts, sign, now, env }) {
  if (body.path !== '/v1/devices/query') return { ok: false, reason: 'PATH_MISMATCH' };
  return verifyCommon({ body, ts, sign, now, env });
}

export function verifyCommon({ body, ts, sign, now = Date.now(), env = process.env }) {
  if (ts == null || sign == null || sign === '') {
    return { ok: false, reason: 'MISSING_HEADERS' };
  }
  if (!isFresh(ts, now)) {
    return { ok: false, reason: 'STALE_TS' };
  }
  const salt = getServerSalt(env);
  const expected = buildSign({
    salt,
    ts: Math.floor(Number(ts)),
    deviceId: body.deviceId,
    path: body.path,
    method: body.method ?? 'POST',
    payload: body.payload,
  });
  if (!safeEqual(sign, expected)) {
    return { ok: false, reason: 'BAD_SIGN' };
  }
  return { ok: true };
}

export function dispatchVerify({ body, ts, sign, now, env }) {
  if (body.path === '/v1/devices/auth') return verifyAuth({ body, ts, sign, now, env });
  return verifyQuery({ body, ts, sign, now, env });
}

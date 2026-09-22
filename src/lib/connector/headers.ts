import { getSalt } from './salt.js';
import { getCorrectedNow, noteServerTime } from './clock.js';
import { buildSign } from './signer.js';

export const TS_HEADER = 'X-Ts';
export const SIGN_HEADER = 'X-Sign-V2';

export interface ProxyBody {
  deviceId: string;
  path: string;
  method?: string;
  payload?: unknown;
}

// Body 原样不动：只从 body 读字段算签，ts/sign 全部走 header 发出去。
export async function buildSignedHeaders(
  body: ProxyBody,
  ts?: number,
): Promise<Record<string, string>> {
  const timestamp = ts ?? getCorrectedNow();
  const salt = getSalt();
  const sign = await buildSign({
    salt,
    ts: timestamp,
    deviceId: body.deviceId,
    path: body.path,
    method: body.method ?? 'POST',
    payload: body.payload,
  });
  return { [TS_HEADER]: String(timestamp), [SIGN_HEADER]: sign };
}

// 带一次时钟纠偏重试的 POST：body 序列化保持原样，只附加 header。
export async function postConnectorProxy(
  body: ProxyBody,
  init?: RequestInit,
): Promise<Response> {
  const payload = JSON.stringify(body);
  const doFetch = async (): Promise<Response> =>
    fetch('/api/connector-proxy', {
      ...(init ?? {}),
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(await buildSignedHeaders(body)),
        ...((init && init.headers) || {}),
      },
      body: payload,
    });

  let res = await doFetch();
  if (res.status === 403) {
    try {
      const data = await res.clone().json();
      if (data && data.code === 'STALE_TS' && data.serverNow) {
        noteServerTime(data.serverNow as number);
        res = await doFetch();
      }
    } catch {
      // 保持原响应，不吞错
    }
  }
  return res;
}

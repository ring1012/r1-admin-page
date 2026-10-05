import http from 'node:http';
import { needsSignForBody, dispatchVerify, TS_HEADER, SIGN_HEADER } from './_lib/verifier.js';
import { resolvePath } from './_lib/actions.js';

function javaHashCode(input) {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = 31 * hash + input.charCodeAt(i);
    hash = hash | 0;
  }
  return hash;
}

function httpRequest(url, options, body) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'entry.typo.de5.net',
      port: 80,
      path: url,
      method: options.method,
      headers: options.headers,
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        resolve({ status: res.statusCode, text: () => data });
      });
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

export default async function onRequest(context) {
  const request = context.request;

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, X-Ts, X-Sign-V2',
      },
    });
  }

  const deny = (code, reason, extra) => new Response(
    JSON.stringify({ error: reason, code, serverNow: Date.now(), ...extra }),
    {
      status: 403,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    },
  );

  try {
    const body = await request.json();
    const { deviceId, action, path: legacyPath, path, method = 'POST', payload } = body;
    // 新版前端只发 action，后端映射到上游 path；兼容老客户端仍传 path。
    const upstreamPath = resolvePath({ action, path: path ?? legacyPath });

    if (!deviceId || !upstreamPath) {
      return new Response(JSON.stringify({ error: 'Missing deviceId or action/path' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 白名单 + header 签名：仅放行 query / auth / unbind，且必须验签通过。
    // body 保持原样，只读不改；未知 action/path 直接拒绝，不透传。
    if (!needsSignForBody(body)) {
      return deny(403, 'UNKNOWN_PATH');
    }
    {
      const ts = request.headers.get(TS_HEADER) ?? request.headers.get('X-Ts');
      const sign = request.headers.get(SIGN_HEADER) ?? request.headers.get('X-Sign-V2');
      const checked = dispatchVerify({ body, ts, sign });
      if (!checked.ok) {
        return deny(checked.reason === 'STALE_TS' ? 403 : 403, checked.reason);
      }
    }

    const trimmed = deviceId.trim();
    const hash = Math.abs(javaHashCode(trimmed));
    const n = hash % 6;
    const targetHost = `xn--3ug.t${n}.typo.de5.net`;

    const headers = { 'Content-Type': 'application/json', 'Host': targetHost };
    const bodyStr = (method !== 'GET' && payload !== undefined) ? JSON.stringify(payload) : undefined;

    const response = await httpRequest(upstreamPath, { method, headers }, bodyStr);
    const data = response.text();

    return new Response(data, {
      status: response.status,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (error) {
    console.log(error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }
}

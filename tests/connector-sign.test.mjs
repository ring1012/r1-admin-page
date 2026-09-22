import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

// 后端模块（纯 JS，可直接 import）
const saltA = await import('../node-functions/api/_lib/salt-a.js');
const saltB = await import('../node-functions/api/_lib/salt-b.js');
const saltC = await import('../node-functions/api/_lib/salt-c.js');
const { getFallbackSalt, getServerSalt } = await import('../node-functions/api/_lib/server-salt.js');
const { isFresh, FRESH_WINDOW_MS } = await import('../node-functions/api/_lib/time-guard.js');
const backendSigner = await import('../node-functions/api/_lib/signer.js');
const verifier = await import('../node-functions/api/_lib/verifier.js');
const backendCanonical = await import('../node-functions/api/_lib/canonical.js');

// 前端模块（.ts 内是无类型标注的纯 JS，靠 --experimental-strip-types 导入）
const frontA = await import('../src/lib/connector/salt-a.ts');
const frontB = await import('../src/lib/connector/salt-b.ts');
const frontC = await import('../src/lib/connector/salt-c.ts');
const frontSalt = await import('../src/lib/connector/salt.ts');
const frontCanonical = await import('../src/lib/connector/canonical.ts');
const frontSigner = await import('../src/lib/connector/signer.ts');
const frontHeaders = await import('../src/lib/connector/headers.ts');

const EXPECTED = 'donothackme';

describe('salt 数学推导', () => {
  it('前端分片拼出 donothackme', () => {
    assert.equal(frontA.chunkA() + frontB.chunkB() + frontC.chunkC(), EXPECTED);
    assert.equal(frontSalt.getSalt(), EXPECTED);
    assert.equal(frontSalt.getSaltLength(), 11);
  });

  it('后端分片拼出 donothackme', () => {
    assert.equal(saltA.chunkA() + saltB.chunkB() + saltC.chunkC(), EXPECTED);
    assert.equal(getFallbackSalt(), EXPECTED);
  });

  it('前后端分片一致', () => {
    assert.equal(frontA.chunkA(), saltA.chunkA());
    assert.equal(frontB.chunkB(), saltB.chunkB());
    assert.equal(frontC.chunkC(), saltC.chunkC());
  });

  it('前端分片文件无明文 salt（混淆检查）', () => {
    for (const f of ['salt-a.ts', 'salt-b.ts', 'salt-c.ts']) {
      const src = readFileSync(path.join(root, 'src/lib/connector', f), 'utf8');
      assert.ok(!src.includes(EXPECTED), `${f} 不应含明文`);
      assert.ok(!src.includes('100,111') && !src.includes('[100'), `${f} 不应含码点数组`);
    }
  });

  it('后端优先取 env.CONNECTOR_SALT', () => {
    assert.equal(getServerSalt({ CONNECTOR_SALT: 'from-env' }), 'from-env');
    assert.equal(getServerSalt({}), EXPECTED);
  });
});

describe('签名一致性与强度', () => {
  const body = {
    deviceId: '  test-device-001 ',
    path: '/v1/devices/query',
    method: 'POST',
    payload: { deviceId: 'test-device-001', extra: 'x' },
  };
  const ts = 1750000000000;

  it('前后端 canonical 一致', () => {
    const a = frontCanonical.toSignString({ salt: EXPECTED, ts, deviceId: body.deviceId, path: body.path, method: body.method, payload: body.payload });
    const b = backendCanonical.toSignString({ salt: EXPECTED, ts, deviceId: body.deviceId, path: body.path, method: body.method, payload: body.payload });
    assert.equal(a, b);
  });

  it('前后端同输入同签名（WebCrypto vs node:crypto）', async () => {
    const input = { salt: EXPECTED, ts, deviceId: body.deviceId, path: body.path, method: body.method, payload: body.payload };
    const front = await frontSigner.buildSign(input);
    const back = backendSigner.buildSign(input);
    assert.equal(front, back);
    assert.ok(front.startsWith('v2.'));
  });

  it('header 构建：body 不变，ts/sign 进 header', async () => {
    const wireBody = { deviceId: 'abc', path: '/v1/devices/auth', method: 'POST', payload: { deviceId: 'abc' } };
    const before = JSON.stringify(wireBody);
    const headers = await frontHeaders.buildSignedHeaders(wireBody, ts);
    assert.equal(JSON.stringify(wireBody), before); // 未改 body
    assert.ok(/^\d+$/.test(headers['X-Ts']));
    assert.ok(headers['X-Sign-V2'].startsWith('v2.'));
  });
});

describe('代理验签（3s 窗口）', () => {
  const now = 1750000000000;
  const freshBody = { deviceId: 'dev-1', path: '/v1/devices/query', method: 'POST', payload: { deviceId: 'dev-1' } };
  const signFor = (body, ts, env = {}) =>
    backendSigner.buildSign({ salt: getServerSalt(env), ts, deviceId: body.deviceId, path: body.path, method: body.method, payload: body.payload });

  it('3s 内放行', () => {
    const ts = now - 2999;
    const r = verifier.verifyQuery({ body: freshBody, ts, sign: signFor(freshBody, ts), now, env: {} });
    assert.equal(r.ok, true);
  });

  it('超 3s 拒绝（STALE_TS），前后都算过期', () => {
    const ts = now - 3001;
    assert.equal(isFresh(ts, now), false);
    assert.equal(isFresh(now + 3001, now), false);
    const r = verifier.verifyQuery({ body: freshBody, ts, sign: signFor(freshBody, ts), now, env: {} });
    assert.deepEqual(r, { ok: false, reason: 'STALE_TS' });
  });

  it('窗口常量为 3000ms', () => {
    assert.equal(FRESH_WINDOW_MS, 3000);
  });

  it('篡改 body 拒绝（BAD_SIGN）', () => {
    const ts = now;
    const good = signFor(freshBody, ts);
    const tampered = { ...freshBody, payload: { deviceId: 'evil' } };
    const r = verifier.verifyQuery({ body: tampered, ts, sign: good, now, env: {} });
    assert.deepEqual(r, { ok: false, reason: 'BAD_SIGN' });
  });

  it('缺 header 拒绝', () => {
    assert.deepEqual(verifier.verifyQuery({ body: freshBody, ts: null, sign: 'v2.x', now, env: {} }), { ok: false, reason: 'MISSING_HEADERS' });
    assert.deepEqual(verifier.verifyAuth({ body: { ...freshBody, path: '/v1/devices/auth' }, ts: now, sign: '', now, env: {} }), { ok: false, reason: 'MISSING_HEADERS' });
  });

  it('auth/query/unbind 三入口验签', () => {
    const authBody = { ...freshBody, path: '/v1/devices/auth' };
    const ts = now;
    assert.equal(verifier.verifyAuth({ body: authBody, ts, sign: signFor(authBody, ts), now, env: {} }).ok, true);
    assert.deepEqual(verifier.verifyAuth({ body: freshBody, ts, sign: 'v2.x', now, env: {} }), { ok: false, reason: 'PATH_MISMATCH' });
  });

  it('unbind 入口验签（含多字段 payload）', () => {
    const unbindBody = {
      deviceId: 'dev-1',
      path: '/v1/devices/unbind',
      method: 'POST',
      payload: { deviceId: 'dev-1', botType: 'wx', chatId: 'cid', authCode: 'code' },
    };
    const ts = now;
    assert.equal(verifier.verifyUnbind({ body: unbindBody, ts, sign: signFor(unbindBody, ts), now, env: {} }).ok, true);
    assert.deepEqual(verifier.verifyUnbind({ body: freshBody, ts, sign: 'v2.x', now, env: {} }), { ok: false, reason: 'PATH_MISMATCH' });
    // 篡改 unbind 任一 payload 字段即失败
    const tampered = { ...unbindBody, payload: { ...unbindBody.payload, chatId: 'evil' } };
    assert.deepEqual(verifier.verifyUnbind({ body: tampered, ts, sign: signFor(unbindBody, ts), now, env: {} }), { ok: false, reason: 'BAD_SIGN' });
  });

  it('env salt 与前端 salt 对应时验签通过', () => {
    const ts = now;
    const r = verifier.verifyQuery({ body: freshBody, ts, sign: signFor(freshBody, ts, { CONNECTOR_SALT: EXPECTED }), now, env: { CONNECTOR_SALT: EXPECTED } });
    assert.equal(r.ok, true);
  });
});

describe('兼容性：hash%6 路由未动', () => {
  it('connector-proxy.js 仍保留 javaHashCode % 6', () => {
    const src = readFileSync(path.join(root, 'node-functions/api/connector-proxy.js'), 'utf8');
    assert.ok(src.includes('javaHashCode'), '保留 javaHashCode');
    assert.ok(src.includes('hash % 6'), '保留 % 6');
    assert.ok(src.includes("xn--3ug.t${n}.typo.de5.net"), '保留目标 host 模板');
  });

  it('白名单：仅 query/auth/unbind 需要签名并放行，其余拒绝', () => {
    assert.equal(verifier.needsSign('/v1/devices/query'), true);
    assert.equal(verifier.needsSign('/v1/devices/auth'), true);
    assert.equal(verifier.needsSign('/v1/devices/unbind'), true);
    assert.equal(verifier.needsSign('/v1/devices/evil'), false);
  });
});

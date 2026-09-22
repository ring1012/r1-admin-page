// Body 的规范化：只读不改，把 payload 转成 key 排序后的稳定字符串，
// 前后端用同一规则重算签名，避免 key 顺序不同导致验签失败。

export function stableStringify(value: unknown): string {
  if (value === undefined) return '';
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? '';
  }
  if (Array.isArray(value)) {
    return '[' + value.map((v: unknown) => stableStringify(v)).join(',') + ']';
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  const parts = keys.map((k) => JSON.stringify(k) + ':' + stableStringify(record[k]));
  return '{' + parts.join(',') + '}';
}

export interface SignInput {
  salt: string;
  ts: number | string;
  deviceId: string;
  path: string;
  method: string;
  payload: unknown;
}

export function toSignString(input: SignInput): string {
  const { salt, ts, deviceId, path, method, payload } = input;
  return [salt, String(ts), String(deviceId).trim(), path, method, stableStringify(payload)].join('\n');
}

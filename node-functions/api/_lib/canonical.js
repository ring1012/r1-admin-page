// 与前端 canonical.ts 同规则：只读 body，不改 body。
export function stableStringify(value) {
  if (value === undefined) return '';
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? '';
  }
  if (Array.isArray(value)) {
    return '[' + value.map((v) => stableStringify(v)).join(',') + ']';
  }
  const keys = Object.keys(value).sort();
  const parts = keys.map((k) => JSON.stringify(k) + ':' + stableStringify(value[k]));
  return '{' + parts.join(',') + '}';
}

export function toSignString(input) {
  const { salt, ts, deviceId, path, method, payload } = input;
  return [salt, String(ts), String(deviceId).trim(), path, method, stableStringify(payload)].join('\n');
}

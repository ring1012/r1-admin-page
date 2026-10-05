// 前端 action -> 上游 path 映射：前端只发 action，不直接暴露上游 URL。
// 后端用同一映射转发；兼容老客户端仍传 path 的情况。

export const ACTION_TO_PATH: Record<string, string> = {
  'devices.query': '/v1/devices/query',
  'devices.auth': '/v1/devices/auth',
  'devices.unbind': '/v1/devices/unbind',
  // 短别名，方便调用方使用
  query: '/v1/devices/query',
  auth: '/v1/devices/auth',
  unbind: '/v1/devices/unbind',
};

export type ConnectorAction = keyof typeof ACTION_TO_PATH;

// 解析签名 / 转发用的真实上游 path：优先用 action 映射，兼容旧的 body.path。
export function resolveProxyPath(body: { action?: string; path?: string }): string | undefined {
  if (body.action && ACTION_TO_PATH[body.action]) {
    return ACTION_TO_PATH[body.action];
  }
  if (body.path && typeof body.path === 'string' && body.path.trim()) {
    return body.path;
  }
  return undefined;
}

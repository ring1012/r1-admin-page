// 后端 action -> 上游 path 映射：前端只发 action，后端在此转发。
// 兼容老客户端仍传 path 的情况：有 action 优先用映射，否则回退到 path。
export const ACTION_TO_PATH = {
  'devices.query': '/v1/devices/query',
  'devices.auth': '/v1/devices/auth',
  'devices.unbind': '/v1/devices/unbind',
  query: '/v1/devices/query',
  auth: '/v1/devices/auth',
  unbind: '/v1/devices/unbind',
};

export function resolvePath(body) {
  if (body && typeof body.action === 'string' && ACTION_TO_PATH[body.action]) {
    return ACTION_TO_PATH[body.action];
  }
  if (body && typeof body.path === 'string' && body.path.trim()) {
    return body.path;
  }
  return undefined;
}

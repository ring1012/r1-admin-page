import { chunkA } from './salt-a.js';
import { chunkB } from './salt-b.js';
import { chunkC } from './salt-c.js';

// 服务端盐：线上以环境变量为准，本地/单测缺省时回退到分片拼出的值。
export function getFallbackSalt() {
  return chunkA() + chunkB() + chunkC();
}

export function getServerSalt(env = process.env) {
  const v = env && env.CONNECTOR_SALT;
  if (typeof v === 'string' && v.length > 0) return v;
  return getFallbackSalt();
}

import { chunkA } from './salt-a.js';
import { chunkB } from './salt-b.js';
import { chunkC } from './salt-c.js';

// 唯一组装入口：调用方只见这一个函数，看不到分片细节。
export function getSalt() {
  return chunkA() + chunkB() + chunkC();
}

export function getSaltLength() {
  return getSalt().length;
}

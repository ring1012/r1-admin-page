// Node 单测专用：将 TS 惯例的 `./x.js`（实际源码为 `./x.ts`）及无后缀
// 相对导入重定向到真实文件。生产构建（Next/bundler）不受影响。
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export async function resolve(specifier, context, nextResolve) {
  try {
    if (specifier.startsWith('./') || specifier.startsWith('../')) {
      const parentPath = fileURLToPath(context.parentURL);
      const base = path.resolve(path.dirname(parentPath), specifier);
      if (specifier.endsWith('.js')) {
        const tsTry = base.slice(0, -3) + '.ts';
        if (!existsSync(base) && existsSync(tsTry)) {
          return { url: pathToFileURL(tsTry).href, shortCircuit: true };
        }
      } else if (!path.extname(base)) {
        for (const ext of ['.ts', '.js', '.mjs']) {
          if (existsSync(base + ext)) {
            return { url: pathToFileURL(base + ext).href, shortCircuit: true };
          }
        }
      }
    }
  } catch {
    // 回退默认解析
  }
  return nextResolve(specifier, context);
}

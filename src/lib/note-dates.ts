import { execFileSync } from 'node:child_process';
import { statSync } from 'node:fs';
import { DOCS_CONTENT_DIR } from './doc-routes';

/** 一次读取所需文件的提交历史，不用 CI 检出时间给所有讲义重新定年。 */
export function noteDates(ids: readonly string[]): Map<string, Date> {
  const dates = new Map<string, Date>();
  if (!ids.length) return dates;
  const prefix = DOCS_CONTENT_DIR + '/';
  const paths = ids.map(id => prefix + id);
  const git = (...args: string[]) => execFileSync('git', ['--literal-pathspecs', ...args, '--', ...paths], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 32 * 1024 * 1024,
  }).split('\0');
  try {
    const dirty = new Set(git('diff', '--name-only', '-z', 'HEAD'));
    let date: Date | undefined;
    for (const token of git('log', '--format=:%ct', '--name-only', '-z', '--no-renames')) {
      if (token.startsWith(':')) {
        date = new Date(Number(token.slice(1)) * 1000);
        continue;
      }
      const file = token.replace(/^\n/, '');
      if (!date || !file.startsWith(prefix) || dirty.has(file)) continue;
      const id = file.slice(prefix.length);
      if (!dates.has(id)) dates.set(id, date);
    }
  } catch {
    // 源码压缩包、尚无提交的仓库也可预览。
  }
  for (const id of ids) {
    if (dates.has(id)) continue;
    const stat = statSync(prefix + id, { throwIfNoEntry: false });
    if (stat) dates.set(id, stat.mtime);
  }
  return dates;
}

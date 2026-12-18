'use strict';

const path = require('node:path');
const fs = require('node:fs');
const { fork } = require('node:child_process');
const docs = 'src/content/docs';
const assets = [docs, 'src/assets', 'public'];

function inside(dir, file) {
  const relative = path.relative(dir, file);
  return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
}

function isNote(root, file) {
  const dir = path.join(root, docs);
  return inside(dir, file) && /\.mdx?$/.test(file) && !path.relative(dir, file).split(path.sep).includes('attachments');
}

function isProject(root) {
  return ['astro.config.mjs', 'src/lib/doc-routes.ts', 'src/plugins/remark-md3-directives.ts', docs]
    .every(name => fs.existsSync(path.join(root, name)));
}

// 宿主不加载博客配置，不经过终端或 shell。
function startWorker(root, node = 'node') {
  const child = fork(path.join(__dirname, 'worker.cjs'), [], {
    cwd: root, execPath: node, execArgv: ['--import', 'tsx'],
    windowsHide: true, silent: true, env: { ...process.env, NODE_ENV: 'development' },
  });
  let seq = 0;
  let stderr = '';
  const pending = new Map();
  child.stdout.resume();
  child.stderr.on('data', data => { stderr = (stderr + data).slice(-1800); });
  child.on('message', ({ id, result, error }) => {
    const task = pending.get(id);
    if (!task) return;
    pending.delete(id);
    clearTimeout(task.timer);
    if (error) task.reject(new Error(error));
    else task.resolve(result);
  });
  function close(reason = '笔记预览已关闭') {
    for (const { reject, timer } of pending.values()) {
      clearTimeout(timer);
      reject(new Error(reason));
    }
    pending.clear();
    if (!child.killed && child.exitCode === null) child.kill();
  }
  child.on('error', err => close('无法运行 Node。请检查 ayasktNotes.nodePath。' + err.message));
  child.on('exit', () => close('请检查 Node 版本并在博客根目录安装依赖。\n' + stderr));
  function request(data) {
    return new Promise((resolve, reject) => {
      const id = ++seq;
      if (!child.connected) return reject(new Error('预览进程已退出。' + stderr));
      const timer = setTimeout(() => close('处理笔记超时，请重试。'), 45000);
      pending.set(id, { resolve, reject, timer });
      child.send({ id, ...data });
    });
  }
  return { request, close, get connected() { return child.connected && !child.killed; } };
}

module.exports = { isNote, inside, isProject, docs, assets, startWorker };

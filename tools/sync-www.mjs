import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve('.');
const distFile = path.join(root, 'dist', 'idle-mine.html');
const wwwDir = path.join(root, 'www');

console.log('[web:sync] building single-file game...');
execFileSync(process.execPath, [path.join(root, 'tools', 'build-single.mjs')], {
  cwd: root,
  stdio: 'inherit'
});

if (!fs.existsSync(distFile)) {
  throw new Error('dist/idle-mine.html not found after build');
}

fs.mkdirSync(wwwDir, { recursive: true });
fs.copyFileSync(distFile, path.join(wwwDir, 'index.html'));

// Capacitor 只需要一个入口文件；单文件版已经内联 CSS/JS，避免路径问题。
const size = fs.statSync(path.join(wwwDir, 'index.html')).size;
console.log('[web:sync] wrote www/index.html', size, 'bytes');

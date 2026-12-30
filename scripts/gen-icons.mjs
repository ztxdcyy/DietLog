// 生成 PWA 图标：纯 SVG -> PNG，不依赖图片处理库。
// 使用 macOS 自带的 sips；在非 macOS 环境下会跳过并提示手动放置。
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#0a84ff"/>
  <circle cx="256" cy="256" r="128" fill="none" stroke="#ffffff" stroke-width="28"/>
</svg>`;

mkdirSync('public', { recursive: true });
writeFileSync('public/favicon.svg', svg);

if (process.platform !== 'darwin') {
  console.warn('skip png icons: run on macOS or place them manually in public/');
  process.exit(0);
}

const tmp = join(tmpdir(), 'dl-icon.svg');
writeFileSync(tmp, svg);

const targets = [
  ['pwa-192x192.png', 192],
  ['pwa-512x512.png', 512],
  ['apple-touch-icon.png', 180],
];

for (const [name, size] of targets) {
  execFileSync('sips', ['-s', 'format', 'png', '-z', String(size), String(size), tmp, '--out', `public/${name}`], {
    stdio: 'ignore',
  });
}

console.log('icons generated');

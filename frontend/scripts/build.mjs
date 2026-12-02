import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readdirSync, existsSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');

rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, 'js'), { recursive: true });

const apiBase = process.env.VITE_API_BASE_URL || process.env.API_BASE_URL || 'http://localhost:5000';
const socketUrl = process.env.VITE_SOCKET_URL || process.env.SOCKET_URL || apiBase;

await build({
  entryPoints: [join(root, 'js/app.js')],
  bundle: true,
  minify: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2022'],
  loader: { '.wasm': 'dataurl' },
  define: {
    'import.meta.env.VITE_API_BASE_URL': JSON.stringify(apiBase),
    'import.meta.env.API_BASE_URL': JSON.stringify(apiBase),
    'import.meta.env.VITE_SOCKET_URL': JSON.stringify(socketUrl),
    'import.meta.env.SOCKET_URL': JSON.stringify(socketUrl)
  },
  outfile: join(dist, 'js/app.js')
});

// Copy index.html with clean cache-friendly script reference
const indexHtml = readFileSync(join(root, 'index.html'), 'utf8');
writeFileSync(join(dist, 'index.html'), indexHtml, 'utf8');

const copyDir = (src, dest) => {
  if (!existsSync(src)) return;
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    const s = join(src, entry.name);
    const d = join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else copyFileSync(s, d);
  }
};

copyDir(join(root, 'pages'), join(dist, 'pages'));
copyDir(join(root, 'css'), join(dist, 'css'));
copyDir(join(root, 'assets'), join(dist, 'assets'));
copyDir(join(root, 'public'), dist);

console.log('[Build] Rocket Engineer G0184 frontend built to frontend/dist');

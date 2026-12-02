import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, join, extname } from 'node:path';
import { build } from 'esbuild';

const root = resolve(import.meta.dirname, '..');
const port = Number(process.env.PORT) || 5173;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json'
};

let bundleCache = null;

async function getAppBundle() {
  const apiBase = process.env.VITE_API_BASE_URL || process.env.API_BASE_URL || 'http://localhost:5000';
  const socketUrl = process.env.VITE_SOCKET_URL || process.env.SOCKET_URL || apiBase;
  const result = await build({
    entryPoints: [join(root, 'js/app.js')],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    target: ['es2022'],
    loader: { '.wasm': 'dataurl' },
    define: {
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(apiBase),
      'import.meta.env.API_BASE_URL': JSON.stringify(apiBase),
      'import.meta.env.VITE_SOCKET_URL': JSON.stringify(socketUrl),
      'import.meta.env.SOCKET_URL': JSON.stringify(socketUrl)
    }
  });
  bundleCache = result.outputFiles[0].contents;
  return bundleCache;
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  try {
    if (urlPath === '/js/app.js') {
      const js = await getAppBundle();
      res.writeHead(200, { 'Content-Type': MIME['.js'] });
      res.end(js);
      return;
    }

    const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    let filePath = join(root, rel);
    if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
      filePath = join(root, 'index.html');
    }

    const ext = extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(readFileSync(filePath));
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end(err.message);
  }
});

server.listen(port, () => {
  console.log(`[Dev] Rocket Engineer G0184 running at http://localhost:${port}`);
});

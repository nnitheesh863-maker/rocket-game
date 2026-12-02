import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, join, extname } from 'node:path';
import { build } from 'esbuild';

const root = resolve(import.meta.dirname, '..');
const port = Number(process.env.PORT) || 5173;
const backendOrigin = process.env.DEV_BACKEND_URL || 'http://127.0.0.1:5000';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json'
};

async function getAppBundle() {
  const apiBase = process.env.VITE_API_BASE_URL || process.env.API_BASE_URL || '';
  const socketUrl = process.env.VITE_SOCKET_URL || process.env.SOCKET_URL || '';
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
  return result.outputFiles[0].contents;
}

function proxyToBackend(req, res) {
  const target = new URL(req.url, backendOrigin);
  const proxyReq = http.request(
    target,
    { method: req.method, headers: req.headers },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res);
    }
  );
  proxyReq.on('error', () => {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'error', message: 'Local backend unreachable' }));
  });
  req.pipe(proxyReq);
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  try {
    if (urlPath.startsWith('/api/')) {
      proxyToBackend(req, res);
      return;
    }

    if (urlPath === '/js/app.js') {
      const js = await getAppBundle();
      res.writeHead(200, { 'Content-Type': MIME['.js'] });
      res.end(js);
      return;
    }

    const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    let filePath = join(root, rel);
    if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
      const publicPath = join(root, 'public', rel);
      if (existsSync(publicPath) && !statSync(publicPath).isDirectory()) {
        filePath = publicPath;
      } else if (!extname(rel)) {
        filePath = join(root, 'index.html');
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end(`Not Found: ${urlPath}`);
        return;
      }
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

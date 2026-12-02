import { defineConfig } from 'vite';
import { copyFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';

function copyStaticDirectories() {
  return {
    name: 'copy-static-directories',
    closeBundle() {
      const dirs = ['pages', 'assets'];
      for (const dir of dirs) {
        const src = resolve(__dirname, dir);
        const dest = resolve(__dirname, 'dist', dir);
        if (!existsSync(src)) continue;
        const copyRec = (from, to) => {
          mkdirSync(to, { recursive: true });
          for (const entry of readdirSync(from, { withFileTypes: true })) {
            const s = join(from, entry.name);
            const d = join(to, entry.name);
            if (entry.isDirectory()) copyRec(s, d);
            else copyFileSync(s, d);
          }
        };
        copyRec(src, dest);
      }
    }
  };
}

export default defineConfig({
  root: '.',
  publicDir: 'public',
  envPrefix: ['VITE_', 'API_', 'SOCKET_'],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'esnext'
  },
  optimizeDeps: {
    exclude: ['@dimforge/rapier3d-compat']
  },
  plugins: [copyStaticDirectories()]
});

import fs from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

function avatarMediaPlugin(): Plugin {
  const avatarsRoot = path.resolve(import.meta.dirname, 'public', 'avatars');
  return {
    name: 'korya-avatar-media',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawUrl = req.url?.split('?')[0] ?? '';
        if (!rawUrl.startsWith('/avatars/')) {
          return next();
        }
        const relPath = rawUrl.slice('/avatars/'.length);
        const filePath = path.resolve(avatarsRoot, relPath);
        if (!filePath.startsWith(avatarsRoot + path.sep) || !fs.existsSync(filePath)) {
          console.log('[avatar-media] 404', rawUrl);
          return next();
        }

        const stat = fs.statSync(filePath);
        const ext = path.extname(filePath).toLowerCase();
        const contentType =
          ext === '.webm'
            ? 'video/webm'
            : ext === '.png'
              ? 'image/png'
              : ext === '.mp4'
                ? 'video/mp4'
                : 'application/octet-stream';

        const range = req.headers.range;
        if (range) {
          const match = /bytes=(\d+)-(\d*)/.exec(range);
          const start = match ? parseInt(match[1], 10) : 0;
          const end = match && match[2] ? Math.min(parseInt(match[2], 10), stat.size - 1) : stat.size - 1;
          const chunkSize = end - start + 1;
          console.log('[avatar-media] 206', rawUrl, `${start}-${end}/${stat.size}`);
          res.writeHead(206, {
            'Content-Range': `bytes ${start}-${end}/${stat.size}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': chunkSize,
            'Content-Type': contentType,
            'Cache-Control': 'public, max-age=3600',
          });
          fs.createReadStream(filePath, { start, end }).pipe(res);
          return;
        }

        console.log('[avatar-media] 200', rawUrl, stat.size);
        res.writeHead(200, {
          'Accept-Ranges': 'bytes',
          'Content-Length': stat.size,
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=3600',
        });
        fs.createReadStream(filePath).pipe(res);
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [avatarMediaPlugin(), react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    cors: true,
    fs: {
      strict: false,
    },
  },
});

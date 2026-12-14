import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Menjalankan /api/spk di `vite dev` tanpa perlu Vercel CLI.
 * Di production, Vercel tetap memakai api/spk.js sebagai serverless function.
 */
function devApiPlugin() {
  return {
    name: 'spk-dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/credentials', async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');

        try {
          let body = null;

          if (req.method === 'PUT' || req.method === 'POST') {
            const chunks = [];
            for await (const chunk of req) chunks.push(chunk);
            const raw = Buffer.concat(chunks).toString('utf8');
            body = raw ? JSON.parse(raw) : null;
          }

          const { handleCredentialsRequest } = await import(
            './api/_lib/credentials.js'
          );
          const result = await handleCredentialsRequest({
            method: req.method,
            body,
          });

          res.statusCode = result.status;
          res.end(JSON.stringify(result.body));
        } catch (error) {
          if (error instanceof SyntaxError) {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'Body JSON tidak valid.' }));
            return;
          }

          console.error('[dev-api] credentials:', error);
          res.statusCode = 500;
          res.end(
            JSON.stringify({ error: 'Terjadi kesalahan pada server. Coba lagi nanti.' }),
          );
        }
      });

      server.middlewares.use('/api/spk-list', async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');

        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Metode tidak diizinkan.' }));
          return;
        }

        try {
          const { createSpkListResponse } = await import('./api/spk-list.js');
          const url = new URL(req.url || '/', 'http://localhost');
          const query = Object.fromEntries(url.searchParams.entries());
          const result = await createSpkListResponse(query);

          res.statusCode = result.status;
          res.end(JSON.stringify(result.body));
        } catch (error) {
          const status = Number(error?.status) || 500;
          if (status >= 500) {
            console.error('[dev-api] list:', error?.detail || error);
          }

          res.statusCode = status;
          res.end(
            JSON.stringify({
              error:
                error?.publicMessage ||
                'Terjadi kesalahan pada server. Coba lagi nanti.',
              code: error?.code,
            }),
          );
        }
      });

      server.middlewares.use('/api/spk', async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');

        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Metode tidak diizinkan.' }));
          return;
        }

        try {
          const { createSpkResponse } = await import('./api/spk.js');
          const url = new URL(req.url || '/', 'http://localhost');
          const query = Object.fromEntries(url.searchParams.entries());
          const result = await createSpkResponse(query);

          res.statusCode = result.status;
          res.end(JSON.stringify(result.body));
        } catch (error) {
          const status = Number(error?.status) || 500;
          if (status >= 500) {
            console.error('[dev-api]', error?.detail || error);
          }

          res.statusCode = status;
          res.end(
            JSON.stringify({
              error:
                error?.publicMessage ||
                'Terjadi kesalahan pada server. Coba lagi nanti.',
              code: error?.code,
            }),
          );
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  for (const [key, value] of Object.entries(env)) {
    if (process.env[key] === undefined) process.env[key] = value;
  }

  return {
    plugins: [react(), devApiPlugin()],
    server: {
      port: 5173,
      watch: {
        // Panel Authorization menulis .env.local. Jangan restart dev server
        // (yang memuat ulang halaman) setiap kali kredensial disimpan.
        ignored: ['**/.env.local'],
      },
    },
    build: {
      target: 'es2020',
    },
  };
});

/**
 * GET  /api/credentials  -> nilai kredensial saat ini (hanya di lokal)
 * PUT  /api/credentials  -> simpan kredensial ke .env.local
 *
 * Di deployment, endpoint hanya mengembalikan status konfigurasi dan
 * menolak perubahan (kredensial dikelola lewat environment variable).
 */

import { handleCredentialsRequest } from './_lib/credentials.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = body ? JSON.parse(body) : null;
    } catch {
      res.status(400).json({ error: 'Body JSON tidak valid.' });
      return;
    }
  }

  const result = await handleCredentialsRequest({
    method: req.method,
    body,
  });

  res.status(result.status).json(result.body);
}

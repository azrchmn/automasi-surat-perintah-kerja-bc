/**
 * GET /api/spk?type=bom|manual&id={angka}
 *
 * Endpoint publik yang hanya mengembalikan objek SPK hasil mapping.
 * Kredensial dan access token Beecloud 3.0 tidak pernah keluar dari server.
 */

import { BeecloudError, fetchProduction, USER_MESSAGES } from './_lib/beecloud.js';
import { mapSpk } from './_lib/mapSpk.js';

const VALID_TYPES = new Set(['bom', 'manual']);
const VALID_ID = /^\d{1,20}$/;

function firstValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Logika inti, dipisah dari adapter HTTP agar mudah dipakai oleh dev server.
 *
 * @param {{type?: unknown, id?: unknown}} params
 * @returns {Promise<{status: number, body: object}>}
 */
export async function createSpkResponse({ type, id }) {
  const normalizedType = String(firstValue(type) ?? '').trim().toLowerCase();
  const normalizedId = String(firstValue(id) ?? '').trim();

  if (!VALID_TYPES.has(normalizedType) || !VALID_ID.test(normalizedId)) {
    throw new BeecloudError(
      400,
      'Jenis produksi atau ID tidak valid. Pilih BOM/Manual dan masukkan ID berupa angka.',
      { code: 'INVALID_PARAMS' },
    );
  }

  const data = await fetchProduction(normalizedType, normalizedId);

  return {
    status: 200,
    body: mapSpk(data, normalizedType),
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Metode tidak diizinkan.' });
    return;
  }

  let query = req.query;
  if (!query) {
    const url = new URL(req.url || '/', 'http://localhost');
    query = Object.fromEntries(url.searchParams.entries());
  }

  try {
    const result = await createSpkResponse(query);
    res.status(result.status).json(result.body);
  } catch (error) {
    if (error instanceof BeecloudError) {
      if (error.status >= 500 && error.status !== 404) {
        console.error(`[spk] ${error.code || 'ERROR'}: ${error.detail || error.message}`);
      }
      res.status(error.status || 500).json({
        error: error.publicMessage,
        code: error.code,
      });
      return;
    }

    console.error('[spk] Kesalahan tak terduga:', error);
    res.status(500).json({ error: USER_MESSAGES.server });
  }
}

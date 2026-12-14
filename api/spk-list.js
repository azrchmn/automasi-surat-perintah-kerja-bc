/**
 * GET /api/spk-list?type=bom|manual&startdate=&enddate=&trxno=&page=&limit=
 *
 * Endpoint daftar produksi. Seluruh data hasil filter diambil di server lalu
 * dipotong per halaman; browser hanya menerima kolom tabel yang dibutuhkan.
 * Gudang, cabang, dan customer tiap baris diambil dari endpoint detail per ID
 * (`/v1/produksi/mfg/{bom|manual}/view/{id}`) karena response daftar belum
 * tentu memuatnya.
 */

import {
  BeecloudError,
  fetchProduction,
  fetchProductionList,
  USER_MESSAGES,
} from './_lib/beecloud.js';
import { resolveDateFilter } from './_lib/dateRange.js';
import { applyDetailFields, mapList } from './_lib/mapList.js';

const VALID_TYPES = new Set(['bom', 'manual']);
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;
/**
 * Jumlah permintaan detail yang berjalan bersamaan. Endpoint daftar tidak
 * membawa gudang/cabang/customer, jadi tiap baris halaman diambil lewat
 * endpoint detail per ID; batas ini menjaga beban ke Beecloud tetap wajar.
 */
const DETAIL_CONCURRENCY = 10;

function firstValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function positiveInt(value, fallback, label, { max } = {}) {
  const text = String(firstValue(value) ?? '').trim();
  if (!text) return fallback;

  const number = Number(text);
  if (!Number.isInteger(number) || number < 1) {
    throw new BeecloudError(400, `${label} harus berupa angka positif.`, {
      code: 'INVALID_PARAMS',
    });
  }

  return max ? Math.min(number, max) : number;
}

/**
 * Mengambil detail setiap baris halaman untuk kolom gudang, cabang, dan
 * customer. Kegagalan satu baris tidak menggagalkan seluruh daftar: baris
 * tersebut memakai nilai dari response daftar (atau "-") dan error dicatat
 * di log server.
 */
async function enrichWithDetails(type, items) {
  const cache = new Map();
  const result = new Array(items.length);

  const loadDetail = (id) => {
    if (!cache.has(id)) {
      const promise = fetchProduction(type, id).catch((error) => {
        console.error(
          `[spk-list] detail ${type}/${id}: ${error?.code || 'ERROR'}: ${error?.detail || error?.message}`,
        );
        return null;
      });
      cache.set(id, promise);
    }

    return cache.get(id);
  };

  let cursor = 0;
  const worker = async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;

      const item = items[index];
      const id = item?.id;
      if (id === null || id === undefined) {
        result[index] = item;
        continue;
      }

      const detail = await loadDetail(id);
      result[index] = detail ? applyDetailFields(item, detail) : item;
    }
  };

  const workers = Math.min(DETAIL_CONCURRENCY, items.length);
  await Promise.all(Array.from({ length: workers }, worker));

  return result;
}

/**
 * Logika inti, dipisah dari adapter HTTP agar mudah dipakai dev server.
 *
 * @param {{type?: unknown, startdate?: unknown, enddate?: unknown, trxno?: unknown, page?: unknown, limit?: unknown}} params
 * @returns {Promise<{status: number, body: object}>}
 */
export async function createSpkListResponse({
  type,
  startdate,
  enddate,
  trxno,
  page,
  limit,
}) {
  const normalizedType = String(firstValue(type) ?? '').trim().toLowerCase();

  if (!VALID_TYPES.has(normalizedType)) {
    throw new BeecloudError(
      400,
      'Jenis produksi tidak valid. Pilih BOM atau Manual.',
      { code: 'INVALID_PARAMS' },
    );
  }

  const filter = resolveDateFilter({
    startdate: firstValue(startdate),
    enddate: firstValue(enddate),
    trxno: firstValue(trxno),
  });

  const pageNumber = positiveInt(firstValue(page), 1, 'Halaman');
  const limitNumber = positiveInt(firstValue(limit), DEFAULT_LIMIT, 'Jumlah per halaman', {
    max: MAX_LIMIT,
  });

  const data = await fetchProductionList(normalizedType, filter);
  const mapped = mapList(data, {
    page: pageNumber,
    limit: limitNumber,
    trxno: filter.trxno,
  });
  const items = await enrichWithDetails(normalizedType, mapped.items);

  return {
    status: 200,
    body: {
      filter: { type: normalizedType, ...filter },
      page: pageNumber,
      limit: limitNumber,
      total: mapped.total,
      items,
    },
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
    const result = await createSpkListResponse(query);
    res.status(result.status).json(result.body);
  } catch (error) {
    if (error instanceof BeecloudError) {
      if (error.status >= 500 && error.status !== 404) {
        console.error(
          `[spk-list] ${error.code || 'ERROR'}: ${error.detail || error.message}`,
        );
      }
      res.status(error.status || 500).json({
        error: error.publicMessage,
        code: error.code,
      });
      return;
    }

    console.error('[spk-list] Kesalahan tak terduga:', error);
    res.status(500).json({ error: USER_MESSAGES.server });
  }
}

/**
 * Pemetaan response daftar produksi Beecloud 3.0 menjadi baris tabel ringkas.
 *
 * Bentuk response daftar belum diverifikasi dengan kredensial asli. Karena itu
 * ekstraksi baris dibuat toleran terhadap beberapa kemungkinan pembungkusan
 * (`data` berupa array, `data.items`, `data.rows`, dan sejenisnya). Hanya kolom
 * yang tampil di tabel yang dikembalikan ke browser.
 */

import { formatTanggal } from './mapSpk.js';

function cleanText(value) {
  if (value === null || value === undefined) return '';
  const text = String(value).trim();
  if (/^(null|undefined)$/i.test(text)) return '';
  return text;
}

function labelOf(value) {
  return cleanText(value?.label);
}

function codeOf(value) {
  return cleanText(value?.code);
}

function combineCodeLabel(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number') {
    return cleanText(value);
  }

  const code = codeOf(value);
  const label = labelOf(value);

  if (code && label) return `${code} - ${label}`;
  return label || code;
}

function sourceOf(row) {
  return row?.mfg ?? row?.header ?? row ?? {};
}

function trxnoOf(row) {
  return cleanText(sourceOf(row).trxno ?? row?.trxno);
}

/**
 * Mengambil larik baris dari response yang bentuknya belum dipastikan.
 * @param {unknown} payload
 * @returns {unknown[]}
 */
export function extractListRows(payload) {
  if (Array.isArray(payload)) return payload;

  const data = payload?.data ?? payload;

  if (Array.isArray(data)) return data;

  for (const key of [
    'items',
    'rows',
    'list',
    'records',
    'productions',
    'mfg',
    'data',
  ]) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  for (const key of ['items', 'rows', 'list', 'records', 'productions']) {
    if (Array.isArray(payload?.[key])) return payload[key];
  }

  return [];
}

export function mapListRow(row) {
  const source = sourceOf(row);

  return {
    id:
      cleanText(
        row?.id ??
          row?.mfg_id ??
          row?.trx_id ??
          row?.header_id ??
          source?.id,
      ) || null,
    nomor: cleanText(source.trxno ?? row?.trxno) || '-',
    tanggal: formatTanggal(source.trxdate ?? row?.trxdate),
    gudang: labelOf(source.wh_id ?? row?.wh_id) || '-',
    cabang: labelOf(source.branch_id ?? row?.branch_id) || '-',
    customer: combineCodeLabel(source.bp_id ?? row?.bp_id) || '-',
  };
}

/**
 * Melengkapi satu baris tabel dengan data dari endpoint detail produksi
 * (`/v1/produksi/mfg/{bom|manual}/view/{id}`).
 *
 * Daftar produksi Beecloud belum tentu membawa gudang, cabang, dan customer,
 * jadi nilai-nilai itu diambil dari header detail. Detail menjadi sumber
 * utama; field yang kosong di detail tetap ditampilkan sebagai "-".
 *
 * @param {ReturnType<typeof mapListRow>} item
 * @param {unknown} payload response `data` dari endpoint detail
 */
export function applyDetailFields(item, payload) {
  const source = payload?.mfg ?? payload?.header ?? payload ?? {};

  return {
    ...item,
    gudang: labelOf(source.wh_id) || '-',
    cabang: labelOf(source.branch_id) || '-',
    customer: combineCodeLabel(source.bp_id) || '-',
  };
}

/**
 * Memetakan seluruh baris lalu memotong satu halaman di server. Browser hanya
 * menerima baris yang tampil, bukan seluruh data.
 *
 * @param {unknown} payload
 * @param {{type?: string, page?: number, limit?: number, trxno?: string|null}} options
 * @returns {{total: number, items: ReturnType<typeof mapListRow>[]}}
 */
export function mapList(
  payload,
  { page = 1, limit = 10, trxno = null } = {},
) {
  let rows = extractListRows(payload);

  if (trxno) {
    const needle = String(trxno).toLowerCase();
    rows = rows.filter((row) =>
      trxnoOf(row).toLowerCase().includes(needle),
    );
  }

  const total = rows.length;
  const start = Math.max(0, (page - 1) * limit);

  return {
    total,
    items: rows.slice(start, start + limit).map(mapListRow),
  };
}

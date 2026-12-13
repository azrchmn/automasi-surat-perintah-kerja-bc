/**
 * Aturan filter daftar produksi.
 *
 * Tanggal selalu dikirim ke Beecloud. Bila pengguna mengosongkan filter,
 * backend memakai rentang default 17 Agustus 1945 sampai hari ini
 * (zona Asia/Jakarta). Semua keputusan default berada di sini agar frontend
 * cukup mengirim nilai yang diisi pengguna.
 */

import { BeecloudError } from './beecloud.js';

export const DEFAULT_START_DATE = '1945-08-17';
export const MAX_TRXNO_LENGTH = 30;

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function invalidFilter(message) {
  return new BeecloudError(400, message, { code: 'INVALID_FILTER' });
}

/**
 * Tanggal hari ini dalam format YYYY-MM-DD menurut zona Asia/Jakarta.
 * Memakai en-CA karena format keluarannya persis YYYY-MM-DD.
 */
export function todayJakarta(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function parseIsoDate(value, label) {
  if (!ISO_DATE.test(value)) {
    throw invalidFilter(`${label} harus berformat YYYY-MM-DD.`);
  }

  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw invalidFilter(`${label} tidak valid.`);
  }

  return value;
}

/**
 * Nomor produksi disanitasi sebelum diteruskan ke Beecloud.
 * Nilai kosong berarti tidak ada filter trxno.
 */
export function sanitizeTrxno(value) {
  const text = String(value ?? '').trim();
  if (!text) return null;

  if (text.length > MAX_TRXNO_LENGTH) {
    throw invalidFilter(
      `Nomor produksi maksimal ${MAX_TRXNO_LENGTH} karakter.`,
    );
  }

  if (!/^[A-Za-z0-9\-_/]+$/.test(text)) {
    throw invalidFilter(
      'Nomor produksi hanya boleh berisi huruf, angka, dan tanda - _ /.',
    );
  }

  return text;
}

/**
 * Menghasilkan filter efektif yang siap dikirim ke Beecloud.
 *
 * @param {{startdate?: unknown, enddate?: unknown, trxno?: unknown}} input
 * @param {Date} [now]
 * @returns {{startdate: string, enddate: string, trxno: string|null}}
 */
export function resolveDateFilter(input = {}, now = new Date()) {
  const startInput = String(input.startdate ?? '').trim();
  const endInput = String(input.enddate ?? '').trim();

  const startdate = startInput
    ? parseIsoDate(startInput, 'Tanggal awal')
    : DEFAULT_START_DATE;
  const enddate = endInput
    ? parseIsoDate(endInput, 'Tanggal akhir')
    : todayJakarta(now);

  if (enddate < startdate) {
    throw invalidFilter(
      'Tanggal akhir tidak boleh lebih awal dari tanggal awal.',
    );
  }

  return {
    startdate,
    enddate,
    trxno: sanitizeTrxno(input.trxno),
  };
}

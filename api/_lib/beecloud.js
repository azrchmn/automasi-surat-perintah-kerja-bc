/**
 * Klien Beecloud 3.0 Open API untuk sisi server.
 *
 * Kredensial hanya dibaca dari environment variable dan tidak pernah
 * diteruskan ke browser. Token di-cache di memori fungsi dan diperbarui
 * secara on-demand (termasuk satu kali retry saat menerima HTTP 401).
 */

import {
  getMockProduction,
  getMockProductionList,
  isMockEnabled,
} from './mock.js';

const BEE_BASE_URL = 'https://apibc.bee.id';
const LOGIN_PATH = '/v1/auth/openapi/login';
const REQUEST_TIMEOUT_MS = 8_000;

/** Token dianggap kedaluwarsa 60 detik sebelum waktu sebenarnya. */
const EXPIRY_SAFETY_WINDOW_MS = 60_000;
/** Dipakai bila response login tidak menyertakan masa berlaku token. */
const DEFAULT_TOKEN_TTL_MS = 50 * 60_000;

const USER_MESSAGES = {
  notFound: 'Data produksi dengan ID tersebut tidak ditemukan.',
  beecloud: 'Layanan Beecloud 3.0 sedang bermasalah. Coba lagi nanti.',
  auth: 'Autentikasi Beecloud 3.0 bermasalah. Cek kembali Client key, Secret key, dan UUID pada panel Authorization.',
  server: 'Terjadi kesalahan pada server. Coba lagi nanti.',
};

let tokenCache = null;
let pendingLogin = null;

export class BeecloudError extends Error {
  constructor(status, publicMessage, { cause, detail, code } = {}) {
    super(publicMessage, { cause });
    this.name = 'BeecloudError';
    this.status = status;
    this.publicMessage = publicMessage;
    this.detail = detail;
    this.code = code;
  }
}

const notFoundError = (detail) =>
  new BeecloudError(404, USER_MESSAGES.notFound, { code: 'NOT_FOUND', detail });

const upstreamError = (detail, cause, code = 'UPSTREAM') =>
  new BeecloudError(502, USER_MESSAGES.beecloud, { cause, detail, code });

const authError = (detail, cause, code = 'AUTH') =>
  new BeecloudError(502, USER_MESSAGES.auth, { cause, detail, code });

function readConfig() {
  return {
    clientId: (process.env.BEE_CLIENT_ID || '').trim(),
    clientSecret: (process.env.BEE_CLIENT_SECRET || '').trim(),
    uuid: (process.env.BEE_UUID || '').trim(),
    clientIdField: (process.env.BEE_LOGIN_CLIENT_ID_FIELD || 'client_id').trim(),
    clientSecretField: (process.env.BEE_LOGIN_CLIENT_SECRET_FIELD || 'client_secret').trim(),
    uuidField: (process.env.BEE_LOGIN_UUID_FIELD || 'uuid').trim(),
  };
}

function assertCredentials(config) {
  const missing = [
    ['BEE_CLIENT_ID', config.clientId],
    ['BEE_CLIENT_SECRET', config.clientSecret],
    ['BEE_UUID', config.uuid],
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name);

  if (missing.length > 0) {
    throw authError(
      `Environment variable belum lengkap: ${missing.join(', ')}`,
      undefined,
      'CONFIG',
    );
  }
}

function isTokenValid() {
  return Boolean(tokenCache && tokenCache.token && Date.now() < tokenCache.expiresAt);
}

function readExpiryTimestamp(payload) {
  const now = Date.now();
  const data = payload?.data ?? payload ?? {};

  const absoluteCandidates = [
    data.expires_at,
    data.expired_at,
    data.expiry_date,
    payload?.expires_at,
    payload?.expired_at,
  ];

  for (const candidate of absoluteCandidates) {
    if (!candidate) continue;
    const parsed = typeof candidate === 'number' ? candidate : Date.parse(String(candidate));
    if (Number.isFinite(parsed) && parsed > 0) {
      // Nilai numerik kecil kemungkinan berupa detik Unix, bukan milidetik.
      const millis = parsed < 10_000_000_000 ? parsed * 1000 : parsed;
      return Math.max(millis, now);
    }
  }

  const expiresIn = Number(data.expires_in ?? data.expiresIn ?? payload?.expires_in);
  if (Number.isFinite(expiresIn) && expiresIn > 0) {
    return now + expiresIn * 1000;
  }

  return now + DEFAULT_TOKEN_TTL_MS;
}

async function login() {
  const config = readConfig();
  assertCredentials(config);

  const body = {
    [config.clientIdField]: config.clientId,
    [config.clientSecretField]: config.clientSecret,
    [config.uuidField]: config.uuid,
  };

  let response;
  try {
    response = await fetch(`${BEE_BASE_URL}${LOGIN_PATH}`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw upstreamError('Gagal menghubungi endpoint login Beecloud 3.0.', error, 'LOGIN_NETWORK');
  }

  const rawBody = await response.text();
  let payload = null;
  try {
    payload = rawBody ? JSON.parse(rawBody) : null;
  } catch {
    // Body non-JSON tetap ditangani sebagai kegagalan login di bawah.
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw authError(
        `Login Beecloud 3.0 gagal (HTTP ${response.status}).`,
        undefined,
        'AUTH',
      );
    }

    throw upstreamError(
      `Login Beecloud 3.0 gagal (HTTP ${response.status}).`,
      undefined,
      'LOGIN_REJECTED',
    );
  }

  const data = payload?.data ?? payload ?? {};
  const token =
    data.access_token || data.accessToken || data.token || payload?.access_token || payload?.token;

  if (!token || typeof token !== 'string') {
    throw authError('Response login Beecloud 3.0 tidak berisi access_token.', undefined, 'LOGIN_TOKEN');
  }

  const expiresAt = readExpiryTimestamp(payload) - EXPIRY_SAFETY_WINDOW_MS;
  tokenCache = {
    token,
    expiresAt: Math.max(expiresAt, Date.now() + 30_000),
  };

  return tokenCache.token;
}

async function getAccessToken({ force = false } = {}) {
  if (!force && isTokenValid()) return tokenCache.token;

  if (!pendingLogin) {
    pendingLogin = login().finally(() => {
      pendingLogin = null;
    });
  }

  return pendingLogin;
}

/**
 * Hapus token tersimpan. Dipakai setelah kredensial diubah lewat panel
 * Authorization agar login berikutnya memakai kredensial baru.
 */
export function resetAuth() {
  tokenCache = null;
  pendingLogin = null;
}

async function requestProduction(type, id, token) {
  const url = `${BEE_BASE_URL}/v1/produksi/mfg/${type}/view/${encodeURIComponent(id)}`;

  try {
    return await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw upstreamError('Gagal menghubungi endpoint produksi Beecloud 3.0.', error, 'PRODUCTION_NETWORK');
  }
}

async function requestProductionList(type, filter, token) {
  const url = new URL(`${BEE_BASE_URL}/v1/produksi/mfg/${type}`);
  url.searchParams.set('startdate', filter.startdate);
  url.searchParams.set('enddate', filter.enddate);
  if (filter.trxno) url.searchParams.set('trxno', filter.trxno);

  try {
    return await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw upstreamError('Gagal menghubungi endpoint daftar produksi Beecloud 3.0.', error, 'LIST_NETWORK');
  }
}

/**
 * Mengambil objek `data` mentah dari Beecloud 3.0.
 *
 * @param {'bom'|'manual'} type
 * @param {string} id
 * @returns {Promise<{mfg: object, detail: object}>}
 */
export async function fetchProduction(type, id) {
  if (isMockEnabled()) {
    const mock = getMockProduction(type, id);
    if (!mock) throw notFoundError(`Mock: ID ${id} (${type}) tidak tersedia.`);
    return mock;
  }

  let token = await getAccessToken();
  let response = await requestProduction(type, id, token);

  if (response.status === 401) {
    // Token bisa saja dicabut sebelum masa berlakunya habis.
    tokenCache = null;
    token = await getAccessToken({ force: true });
    response = await requestProduction(type, id, token);
  }

  if (response.status === 404) {
    throw notFoundError(`Beecloud 3.0 membalas HTTP 404 untuk ID ${id} (${type}).`);
  }

  if (response.status === 401) {
    throw authError('Beecloud 3.0 tetap membalas HTTP 401 setelah login ulang.', undefined, 'AUTH');
  }

  if (!response.ok) {
    throw upstreamError(
      `Beecloud 3.0 membalas HTTP ${response.status}.`,
      undefined,
      'PRODUCTION_REJECTED',
    );
  }

  const rawBody = await response.text();
  let payload = null;
  try {
    payload = rawBody ? JSON.parse(rawBody) : null;
  } catch (error) {
    throw upstreamError('Response produksi Beecloud 3.0 bukan JSON yang valid.', error, 'INVALID_JSON');
  }

  if (!payload || payload.status === false) {
    throw notFoundError('Beecloud 3.0 membalas status false / data kosong.');
  }

  const data = payload.data ?? payload;
  if (!data || !data.mfg) {
    throw notFoundError('Response Beecloud 3.0 tidak memuat data.mfg.');
  }

  return data;
}

/**
 * Mengambil daftar produksi mentah dari Beecloud 3.0.
 *
 * Beecloud belum dipastikan mendukung paginasi pada endpoint daftar, jadi
 * seluruh hasil filter diambil di server lalu dipotong per halaman sebelum
 * dikirim ke browser.
 *
 * @param {'bom'|'manual'} type
 * @param {{startdate: string, enddate: string, trxno: string|null}} filter
 * @returns {Promise<unknown>}
 */
export async function fetchProductionList(type, filter) {
  if (isMockEnabled()) {
    return getMockProductionList(type, filter);
  }

  let token = await getAccessToken();
  let response = await requestProductionList(type, filter, token);

  if (response.status === 401) {
    tokenCache = null;
    token = await getAccessToken({ force: true });
    response = await requestProductionList(type, filter, token);
  }

  if (response.status === 401) {
    throw authError(
      'Beecloud 3.0 tetap membalas HTTP 401 setelah login ulang.',
      undefined,
      'AUTH',
    );
  }

  if (response.status === 404) {
    // Tidak ada produksi pada rentang tersebut diperlakukan sebagai daftar kosong.
    return { data: [] };
  }

  if (!response.ok) {
    throw upstreamError(
      `Beecloud 3.0 membalas HTTP ${response.status} untuk daftar produksi.`,
      undefined,
      'LIST_REJECTED',
    );
  }

  const rawBody = await response.text();
  let payload = null;
  try {
    payload = rawBody ? JSON.parse(rawBody) : null;
  } catch (error) {
    throw upstreamError(
      'Response daftar produksi Beecloud 3.0 bukan JSON yang valid.',
      error,
      'INVALID_JSON',
    );
  }

  if (!payload || payload.status === false) {
    return { data: [] };
  }

  return payload.data ?? payload;
}

export { USER_MESSAGES };

/**
 * Baca/simpan kredensial Beecloud 3.0 dari `.env.local`.
 *
 * Panel Authorization di browser memakai modul ini lewat endpoint
 * `/api/credentials`. Nilai dibaca langsung dari file (bukan dari salinan
 * `process.env`) supaya perubahan manual pada `.env.local` langsung terlihat,
 * dan penyimpanan dari panel menulis kembali ke file yang sama.
 *
 * Menulis file hanya diizinkan di server pengembangan lokal. Di deployment
 * (Vercel) kredensial berasal dari environment variable dan endpoint hanya
 * mengembalikan status konfigurasi tanpa nilai rahasia.
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';

import { resetAuth } from './beecloud.js';

export const CREDENTIAL_FIELDS = {
  clientKey: 'BEE_CLIENT_ID',
  secretKey: 'BEE_CLIENT_SECRET',
  uuid: 'BEE_UUID',
};

const ENV_FILE_NAME = '.env.local';
const MAX_VALUE_LENGTH = 500;

function envFilePath() {
  return path.join(process.cwd(), ENV_FILE_NAME);
}

/** Menulis `.env.local` hanya masuk akal di lokal, bukan di deployment. */
export function isCredentialsWritable() {
  if (process.env.VERCEL_ENV === 'production') return false;
  return !process.env.VERCEL;
}

function parseEnvValue(raw) {
  const value = String(raw ?? '').trim();
  if (!value) return '';

  const quote = value[0];
  if ((quote === '"' || quote === "'") && value.length >= 2 && value.endsWith(quote)) {
    const inner = value.slice(1, -1);
    return quote === '"' ? inner.replace(/\\([\\"])/g, '$1') : inner;
  }

  // Buang komentar inline pada nilai tanpa tanda kutip: `KEY=value # catatan`.
  return value.replace(/\s+#.*$/, '').trim();
}

/** Ubah isi file .env menjadi objek key -> value. */
export function parseEnvFile(source) {
  const result = {};

  for (const line of String(source ?? '').split(/\r?\n/)) {
    const match = line.match(
      /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/,
    );
    if (!match) continue;
    result[match[1]] = parseEnvValue(match[2]);
  }

  return result;
}

function formatEnvValue(value) {
  const text = String(value);
  if (text === '' || /^[^\s#"'\\]+$/.test(text)) return text;
  return `"${text.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

/**
 * Perbarui beberapa key pada isi file .env tanpa mengubah baris lain.
 * Komentar, urutan, dan baris tak terkait dipertahankan; key baru
 * ditambahkan di bagian akhir.
 */
export function updateEnvFile(source, updates = {}) {
  const text = String(source ?? '');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const pending = new Map(
    Object.entries(updates).map(([key, value]) => [key, String(value)]),
  );

  const next = lines.map((line) => {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/);
    if (!match || !pending.has(match[1])) return line;

    const key = match[1];
    const value = pending.get(key);
    pending.delete(key);
    return `${key}=${formatEnvValue(value)}`;
  });

  if (pending.size > 0) {
    while (next.length > 0 && next[next.length - 1].trim() === '') next.pop();
    if (next.length > 0) next.push('');

    for (const [key, value] of pending) {
      next.push(`${key}=${formatEnvValue(value)}`);
    }
    next.push('');
  }

  return next.join(eol);
}

async function readEnvFile() {
  try {
    return await fs.readFile(envFilePath(), 'utf8');
  } catch (error) {
    if (error?.code === 'ENOENT') return '';
    throw error;
  }
}

function valueFrom(values, key) {
  if (Object.prototype.hasOwnProperty.call(values, key)) return values[key];
  return (process.env[key] || '').trim();
}

/**
 * Nilai saat ini untuk ditampilkan di panel.
 *
 * Di deployment, nilai asli tidak pernah dikirim ke browser; hanya
 * penanda apakah tiap kredensial sudah dikonfigurasi.
 */
export async function readCredentials() {
  if (!isCredentialsWritable()) {
    return {
      writable: false,
      source: 'environment deployment',
      clientKey: '',
      secretKey: '',
      uuid: '',
      configured: {
        clientKey: Boolean((process.env.BEE_CLIENT_ID || '').trim()),
        secretKey: Boolean((process.env.BEE_CLIENT_SECRET || '').trim()),
        uuid: Boolean((process.env.BEE_UUID || '').trim()),
      },
    };
  }

  const values = parseEnvFile(await readEnvFile());
  const clientKey = valueFrom(values, 'BEE_CLIENT_ID');
  const secretKey = valueFrom(values, 'BEE_CLIENT_SECRET');
  const uuid = valueFrom(values, 'BEE_UUID');

  return {
    writable: true,
    source: ENV_FILE_NAME,
    clientKey,
    secretKey,
    uuid,
    configured: {
      clientKey: Boolean(clientKey),
      secretKey: Boolean(secretKey),
      uuid: Boolean(uuid),
    },
  };
}

function validateCredentials(input) {
  const values = {};

  for (const [field, key] of Object.entries(CREDENTIAL_FIELDS)) {
    const raw = input?.[field];
    const value = typeof raw === 'string' ? raw.trim() : '';

    if (!value) {
      return { error: `${key} wajib diisi.` };
    }
    if (/[\r\n]/.test(value)) {
      return { error: `${key} tidak boleh berisi baris baru.` };
    }
    if (value.length > MAX_VALUE_LENGTH) {
      return { error: `${key} terlalu panjang (maks. ${MAX_VALUE_LENGTH} karakter).` };
    }

    values[key] = value;
  }

  return { values };
}

/** Simpan kredensial dari panel ke `.env.local`. */
export async function saveCredentials(input = {}) {
  if (!isCredentialsWritable()) {
    return {
      status: 403,
      body: {
        error:
          'Kredensial hanya dapat diubah dari panel ini di server pengembangan lokal.',
      },
    };
  }

  const { values, error } = validateCredentials(input);
  if (error) return { status: 400, body: { error } };

  const file = envFilePath();
  const next = updateEnvFile(await readEnvFile(), values);

  // Tulis ke file sementara lalu ganti, agar file tidak rusak bila gagal.
  const temp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(temp, next, 'utf8');
  await fs.rename(temp, file);

  for (const [key, value] of Object.entries(values)) {
    process.env[key] = value;
  }
  // Token lama login memakai kredensial sebelumnya.
  resetAuth();

  return {
    status: 200,
    body: {
      ok: true,
      writable: true,
      source: ENV_FILE_NAME,
      clientKey: values.BEE_CLIENT_ID,
      secretKey: values.BEE_CLIENT_SECRET,
      uuid: values.BEE_UUID,
    },
  };
}

/**
 * Logika inti endpoint /api/credentials, dipisah dari adapter HTTP
 * (Vercel serverless dan dev middleware Vite).
 *
 * @param {{method?: string, body?: object|null}} request
 * @returns {Promise<{status: number, body: object}>}
 */
export async function handleCredentialsRequest({
  method = 'GET',
  body = null,
} = {}) {
  try {
    if (method === 'GET' || method === 'HEAD') {
      return { status: 200, body: await readCredentials() };
    }

    if (method === 'PUT' || method === 'POST') {
      return await saveCredentials(body ?? {});
    }

    return { status: 405, body: { error: 'Metode tidak diizinkan.' } };
  } catch (error) {
    console.error('[credentials]', error);
    return {
      status: 500,
      body: { error: 'Gagal memproses kredensial. Coba lagi.' },
    };
  }
}

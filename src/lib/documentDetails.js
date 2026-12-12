/**
 * Data pelengkap dokumen yang diisi pengguna (identitas perusahaan dan nama
 * tanda tangan). Disimpan di localStorage browser, tidak pernah dikirim ke
 * server karena hanya dipakai saat menyusun PDF di sisi klien.
 */

export const DOCUMENT_DETAILS_STORAGE_KEY = 'spk-document-details-v1';

const TEXT_FIELDS = [
  'companyName',
  'companyAddress',
  'companyPhone',
  'companyEmail',
  'checkedBy',
  'approvedBy',
];

const MAX_TEXT_LENGTH = 500;
const MAX_LOGO_LENGTH = 1_000_000;

export function createEmptyDocumentDetails() {
  return {
    companyName: '',
    companyAddress: '',
    companyPhone: '',
    companyEmail: '',
    checkedBy: '',
    approvedBy: '',
    companyLogo: '',
  };
}

/**
 * Membersihkan data dari localStorage agar hanya berisi field yang dikenal
 * dan bertipe benar.
 */
export function normalizeDocumentDetails(value) {
  const result = createEmptyDocumentDetails();
  if (!value || typeof value !== 'object') return result;

  for (const field of TEXT_FIELDS) {
    if (typeof value[field] === 'string') {
      result[field] = value[field].slice(0, MAX_TEXT_LENGTH);
    }
  }

  if (
    typeof value.companyLogo === 'string' &&
    /^data:image\/(png|jpeg);base64,/.test(value.companyLogo) &&
    value.companyLogo.length <= MAX_LOGO_LENGTH
  ) {
    result.companyLogo = value.companyLogo;
  }

  return result;
}

export function loadDocumentDetails() {
  if (typeof window === 'undefined') return createEmptyDocumentDetails();

  try {
    const raw = window.localStorage.getItem(DOCUMENT_DETAILS_STORAGE_KEY);
    if (!raw) return createEmptyDocumentDetails();
    return normalizeDocumentDetails(JSON.parse(raw));
  } catch {
    return createEmptyDocumentDetails();
  }
}

export function saveDocumentDetails(details) {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(
      DOCUMENT_DETAILS_STORAGE_KEY,
      JSON.stringify(normalizeDocumentDetails(details)),
    );
  } catch {
    // localStorage bisa penuh atau diblokir; aplikasi tetap berjalan
    // dengan data di memori untuk sesi ini.
  }
}

export function clearDocumentDetails() {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.removeItem(DOCUMENT_DETAILS_STORAGE_KEY);
  } catch {
    // abaikan kegagalan akses localStorage
  }
}

/**
 * Pemetaan response Beecloud 3.0 menjadi objek SPK ringkas.
 * Hanya field yang dibutuhkan dokumen yang dikembalikan ke browser.
 */

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});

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
  const code = codeOf(value);
  const label = labelOf(value);

  if (code && label) return `${code} - ${label}`;
  return label || code;
}

export function formatTanggal(value) {
  if (value === null || value === undefined || value === '') return '-';

  let date;
  if (typeof value === 'number') {
    // Deteksi Unix timestamp dalam detik atau milidetik.
    date = new Date(value < 10_000_000_000 ? value * 1000 : value);
  } else {
    date = new Date(String(value));
  }

  if (Number.isNaN(date.getTime())) return cleanText(value) || '-';

  try {
    return dateFormatter.format(date);
  } catch {
    return cleanText(value) || '-';
  }
}

function normalizeQty(value) {
  const text = cleanText(value);
  if (!text) return '-';

  const number = Number(text.replace(',', '.'));
  return Number.isFinite(number) ? number : text;
}

function normalizeNo(value, index) {
  const text = cleanText(value);
  if (!text) return index + 1;

  const number = Number(text);
  return Number.isFinite(number) ? number : text;
}

function mapRow(row, index, { fallbackGudang, isHasil }) {
  const dnote = cleanText(row?.dnote);
  const isMain = Boolean(row?.ismainprd);

  return {
    no: normalizeNo(row?.dno, index),
    kode: codeOf(row?.item_id) || '-',
    nama: labelOf(row?.item_id) || '-',
    pid: cleanText(row?.pid) || '-',
    qty: normalizeQty(row?.qty),
    satuan: labelOf(row?.unit) || '-',
    gudang: labelOf(row?.wh_id) || fallbackGudang || '-',
    ket: isHasil && isMain ? 'Utama' : dnote,
  };
}

/**
 * @param {{mfg: object, detail: object}} data
 * @param {'bom'|'manual'} type
 */
export function mapSpk(data, type) {
  const mfg = data?.mfg ?? {};
  const detail = data?.detail ?? {};
  const gudang = labelOf(mfg.wh_id) || '-';
  // BOM hanya relevan untuk produksi BOM, meskipun API kelak mengirim nilainya.
  const bom = type === 'bom' ? combineCodeLabel(mfg.bom_id) : '';
  const customer = combineCodeLabel(mfg.bp_id);
  const cabang = labelOf(mfg.branch_id);
  const pic = labelOf(mfg.emp_id);

  return {
    jenis: type,
    nomor: cleanText(mfg.trxno) || '-',
    tanggal: formatTanggal(mfg.trxdate),
    refNo: cleanText(mfg.xrefno) || '-',
    gudang,
    bom: bom || null,
    customer: customer || null,
    cabang: cabang || null,
    pic: pic || null,
    keterangan: cleanText(mfg.note) || '-',
    catatan: cleanText(mfg.note_emp) || '-',
    dibuatOleh: cleanText(mfg.created_by_name) || '-',
    bahan: (Array.isArray(detail.mfgmd) ? detail.mfgmd : []).map((row, index) =>
      mapRow(row, index, { fallbackGudang: gudang, isHasil: false }),
    ),
    hasil: (Array.isArray(detail.mfgpd) ? detail.mfgpd : []).map((row, index) =>
      mapRow(row, index, { fallbackGudang: gudang, isHasil: true }),
    ),
  };
}

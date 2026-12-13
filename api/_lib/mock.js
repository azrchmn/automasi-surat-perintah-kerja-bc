/**
 * Data contoh untuk pengembangan lokal dan uji tata letak.
 * Aktif hanya bila environment variable BEE_MOCK=true.
 *
 * ID yang tersedia:
 * - 24  : BOM (data contoh pada PRD, termasuk tanggal 2026-12-10T17:00:00Z)
 * - 25  : Manual (field khusus BOM bernilai null)
 * - 100 : Data panjang (uji pagination, header tabel berulang)
 * - 101 : Data panjang versi manual
 */

export function isMockEnabled() {
  // Jangan pernah menyajikan data contoh di production, sekalipun
  // environment variable BEE_MOCK tidak sengaja ikut terpasang.
  if (process.env.VERCEL_ENV === 'production') return false;

  return ['1', 'true', 'yes', 'on'].includes(
    String(process.env.BEE_MOCK || '').toLowerCase(),
  );
}

const BOM_24 = {
  mfg: {
    trxno: 'PD00001003',
    trxdate: '2026-12-10T17:00:00Z',
    xrefno: '123qwertyyu',
    wh_id: { label: 'Gudang' },
    bom_id: {
      code: 'BOM01002',
      label: 'Nasi Telur - Barang Hasil Produksi',
    },
    bp_id: { code: '01003', label: 'Customer A (Non Pajak)' },
    branch_id: { label: 'Cabang Surabaya' },
    emp_id: { label: 'Wafiq' },
    note: 'Keterangan',
    note_emp: 'Note',
    created_by_name: 'Aziz',
    cost: 125000,
    created_by: { id: 7, name: 'Aziz' },
    reserved_qty: 2,
    status: 'released',
    isdraft: false,
  },
  detail: {
    mfgmd: [
      {
        dno: 1,
        item_id: { code: '001425', label: 'Nasi - Bahan Baku' },
        qty: 2,
        unit: { label: 'KG' },
        wh_id: { label: 'Gudang' },
        dnote: '',
        cost: 12000,
        reserved_qty: 2,
      },
      {
        dno: 2,
        item_id: { code: '001426', label: 'Telur Ayam - Bahan Baku' },
        qty: 10,
        unit: { label: 'BUTIR' },
        wh_id: { label: 'Gudang' },
        dnote: '',
        cost: 2500,
        reserved_qty: 10,
      },
    ],
    mfgpd: [
      {
        dno: 1,
        item_id: { code: '001427', label: 'Nasi Telur - Barang Hasil Produksi' },
        qty: 2,
        unit: { label: 'PORSI' },
        wh_id: { label: 'Gudang' },
        dnote: '',
        ismainprd: true,
        cost: 62500,
      },
    ],
  },
};

const MANUAL_25 = {
  mfg: {
    trxno: 'PD00001004',
    trxdate: '2026-12-10T17:00:00Z',
    xrefno: '',
    wh_id: { label: 'Gudang Utama' },
    bom_id: null,
    bp_id: null,
    branch_id: null,
    emp_id: null,
    note: null,
    note_emp: null,
    created_by_name: 'Aziz',
    cost: 0,
    created_by: { id: 7, name: 'Aziz' },
    reserved_qty: 0,
    isdraft: false,
  },
  detail: {
    mfgmd: [
      {
        dno: 1,
        item_id: { code: '001425', label: 'Nasi - Bahan Baku' },
        qty: 5,
        unit: { label: 'KG' },
        wh_id: { label: 'Gudang Utama' },
        dnote: 'Bahan utama',
      },
    ],
    mfgpd: [
      {
        dno: 1,
        item_id: { code: '001428', label: 'Nasi Putih - Barang Hasil Produksi' },
        qty: 10,
        unit: { label: 'PORSI' },
        wh_id: { label: 'Gudang Utama' },
        dnote: '',
        ismainprd: true,
      },
    ],
  },
};

const LONG_NAMES = [
  'Beras Premium - Bahan Baku Produksi Makanan',
  'Minyak Goreng Kelapa Sawit - Bahan Baku',
  'Telur Ayam Kampung Segar - Bahan Baku Produksi',
  'Ayam Fillet Potong Dadu - Bahan Baku',
  'Bumbu Rempah Campuran Nasi Goreng Spesial',
  'Sayuran Hijau Segar Campuran - Bahan Baku',
  'Bawang Merah dan Bawang Putih Kupas - Bahan Baku',
  'Saus Tiram dan Kecap Manis - Bahan Pendukung',
];

function buildLongData(manual) {
  const bahan = Array.from({ length: 34 }, (_, index) => ({
    dno: index + 1,
    item_id: {
      code: `10${String(index + 1).padStart(4, '0')}`,
      label: LONG_NAMES[index % LONG_NAMES.length],
    },
    qty: (index % 7) + 1,
    unit: { label: index % 3 === 0 ? 'KG' : index % 3 === 1 ? 'LITER' : 'PCS' },
    wh_id: { label: index % 4 === 0 ? 'Gudang Bahan Baku Utama' : 'Gudang' },
    dnote: index % 6 === 0 ? 'Gunakan bahan dengan kualitas terbaik' : '',
    cost: 1000 + index,
    reserved_qty: (index % 7) + 1,
  }));

  const hasil = Array.from({ length: 22 }, (_, index) => ({
    dno: index + 1,
    item_id: {
      code: `20${String(index + 1).padStart(4, '0')}`,
      label: `Nasi Telur Spesial Box ${index + 1} - Barang Hasil Produksi`,
    },
    qty: (index % 5) + 1,
    unit: { label: 'PORSI' },
    wh_id: { label: 'Gudang Barang Jadi' },
    dnote: '',
    ismainprd: index === 0,
    cost: 25000,
  }));

  return {
    mfg: {
      trxno: manual ? 'PD00009998' : 'PD00009999',
      trxdate: '2026-12-10T17:00:00Z',
      xrefno: 'REF-LONG-DATA-001',
      wh_id: { label: 'Gudang Bahan Baku Utama' },
      bom_id: manual
        ? null
        : {
            code: 'BOM09999',
            label: 'Paket Nasi Telur Spesial - Barang Hasil Produksi',
          },
      bp_id: manual ? null : { code: '09999', label: 'PT Pelanggan Contoh Indonesia' },
      branch_id: manual ? null : { label: 'Cabang Surabaya' },
      emp_id: manual ? null : { label: 'Wafiq' },
      note: 'Produksi untuk pesanan katering dengan jumlah besar.',
      note_emp: 'Pastikan seluruh bahan diperiksa sebelum proses produksi dimulai.',
      created_by_name: 'Aziz',
      cost: 999999,
      created_by: { id: 7, name: 'Aziz' },
      reserved_qty: 99,
      isdraft: false,
    },
    detail: { mfgmd: bahan, mfgpd: hasil },
  };
}

const MOCK_PRODUCTIONS = {
  bom: {
    24: BOM_24,
    100: buildLongData(false),
  },
  manual: {
    25: MANUAL_25,
    101: buildLongData(true),
  },
};

/**
 * Data daftar tambahan untuk menguji paginasi, filter tanggal, dan filter
 * nomor produksi di mode BEE_MOCK. Detail untuk ID ini dibuat dari data
 * contoh utama dengan header yang disesuaikan.
 */
const EXTRA_BOM = Array.from({ length: 12 }, (_, index) => ({
  id: 26 + index,
  trxno: `PD00002${String(index + 1).padStart(3, '0')}`,
  trxdate: [
    '2026-12-01T17:00:00Z',
    '2026-11-15T17:00:00Z',
    '2026-10-20T17:00:00Z',
    '2025-12-31T17:00:00Z',
  ][index % 4],
  wh: index % 3 === 0 ? 'Gudang Bahan Baku' : 'Gudang',
  branch: index % 4 === 0 ? null : 'Cabang Surabaya',
  bp: index % 5 === 0 ? null : { code: `0200${index + 1}`, label: `Customer B${index + 1}` },
}));

const EXTRA_MANUAL = Array.from({ length: 12 }, (_, index) => ({
  id: 38 + index,
  trxno: `PD00003${String(index + 1).padStart(3, '0')}`,
  trxdate: [
    '2026-12-05T17:00:00Z',
    '2026-11-20T17:00:00Z',
    '2026-09-10T17:00:00Z',
    '2025-08-17T17:00:00Z',
  ][index % 4],
  wh: index % 2 === 0 ? 'Gudang Utama' : 'Gudang',
  branch: null,
  bp: null,
}));

function listRowFromHeader(header) {
  return {
    id: header.id,
    trxno: header.trxno,
    trxdate: header.trxdate,
    wh_id: header.wh_id,
    branch_id: header.branch_id,
    bp_id: header.bp_id,
  };
}

const CORE_BOM = [
  { id: 24, ...BOM_24.mfg },
  { id: 100, ...buildLongData(false).mfg },
];
const CORE_MANUAL = [
  { id: 25, ...MANUAL_25.mfg },
  { id: 101, ...buildLongData(true).mfg },
];

const MOCK_LIST = {
  bom: [...CORE_BOM, ...EXTRA_BOM].map((entry) =>
    listRowFromHeader({
      ...entry,
      wh_id: entry.wh_id ?? { label: entry.wh },
      branch_id: entry.branch_id ?? (entry.branch ? { label: entry.branch } : null),
      bp_id: entry.bp_id ?? entry.bp ?? null,
    }),
  ),
  manual: [...CORE_MANUAL, ...EXTRA_MANUAL].map((entry) =>
    listRowFromHeader({
      ...entry,
      wh_id: entry.wh_id ?? { label: entry.wh },
      branch_id: null,
      bp_id: null,
    }),
  ),
};

export function getMockProductionList(type, filter = {}) {
  const rows = MOCK_LIST[type] ?? [];
  if (!filter.startdate || !filter.enddate) return rows;

  const jakartaDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  };

  return rows.filter((row) => {
    const day = jakartaDate(row.trxdate);
    return day >= filter.startdate && day <= filter.enddate;
  });
}

export function getMockProduction(type, id) {
  const direct = MOCK_PRODUCTIONS[type]?.[String(id)];
  if (direct) return direct;

  const entry = MOCK_LIST[type]?.find(
    (row) => String(row.id) === String(id),
  );
  if (!entry) return null;

  const base = JSON.parse(
    JSON.stringify(type === 'bom' ? BOM_24 : MANUAL_25),
  );
  base.mfg.trxno = entry.trxno;
  base.mfg.trxdate = entry.trxdate;
  base.mfg.wh_id = entry.wh_id;
  base.mfg.branch_id = type === 'manual' ? null : entry.branch_id;
  base.mfg.bp_id = type === 'manual' ? null : entry.bp_id;
  if (type === 'manual') {
    base.mfg.bom_id = null;
    base.mfg.emp_id = null;
  }

  return base;
}


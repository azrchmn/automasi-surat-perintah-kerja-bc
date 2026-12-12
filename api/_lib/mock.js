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

export function getMockProduction(type, id) {
  return MOCK_PRODUCTIONS[type]?.[String(id)] ?? null;
}

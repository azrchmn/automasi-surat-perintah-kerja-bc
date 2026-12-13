import assert from 'node:assert/strict';
import test from 'node:test';
import { formatTanggal, mapSpk } from '../api/_lib/mapSpk.js';
import { createSpkResponse } from '../api/spk.js';

const BOM_DATA = {
  mfg: {
    trxno: 'PD00001003',
    trxdate: '2026-12-10T17:00:00Z',
    xrefno: '123qwertyyu',
    wh_id: { label: 'Gudang' },
    bom_id: { code: 'BOM01002', label: 'Nasi Telur - Barang Hasil Produksi' },
    bp_id: { code: '01003', label: 'Customer A (Non Pajak)' },
    branch_id: { label: 'Cabang Surabaya' },
    emp_id: { label: 'Wafiq' },
    note: 'Keterangan',
    note_emp: 'Note',
    created_by_name: 'Aziz',
    cost: 125000,
    created_by: { id: 7, name: 'Aziz' },
    reserved_qty: 2,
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

test('formatTanggal memakai zona Asia/Jakarta', () => {
  assert.equal(formatTanggal('2026-12-10T17:00:00Z'), '11 Desember 2026');
  assert.equal(formatTanggal(null), '-');
  assert.equal(formatTanggal('bukan tanggal'), 'bukan tanggal');
});

test('mapSpk memetakan header dan baris BOM sesuai kontrak', () => {
  const spk = mapSpk(BOM_DATA, 'bom');

  assert.equal(spk.jenis, 'bom');
  assert.equal(spk.nomor, 'PD00001003');
  assert.equal(spk.tanggal, '11 Desember 2026');
  assert.equal(spk.refNo, '123qwertyyu');
  assert.equal(spk.gudang, 'Gudang');
  assert.equal(spk.bom, 'BOM01002 - Nasi Telur - Barang Hasil Produksi');
  assert.equal(spk.customer, '01003 - Customer A (Non Pajak)');
  assert.equal(spk.cabang, 'Cabang Surabaya');
  assert.equal(spk.pic, 'Wafiq');
  assert.equal(spk.keterangan, 'Keterangan');
  assert.equal(spk.catatan, 'Note');
  assert.equal(spk.dibuatOleh, 'Aziz');

  assert.deepEqual(spk.bahan, [
    {
      no: 1,
      kode: '001425',
      nama: 'Nasi - Bahan Baku',
      pid: '-',
      qty: 2,
      satuan: 'KG',
      gudang: 'Gudang',
      ket: '',
    },
  ]);

  assert.equal(spk.hasil[0].ket, 'Utama');
  assert.equal(spk.hasil[0].pid, '-');
  assert.equal(spk.hasil[0].satuan, 'PORSI');
});

test('mapSpk menyembunyikan field manual yang null dan tidak membocorkan data internal', () => {
  const manual = mapSpk(
    {
      mfg: {
        trxno: 'PD00001004',
        trxdate: '2026-12-10T17:00:00Z',
        xrefno: null,
        wh_id: { label: 'Gudang Utama' },
        bom_id: null,
        bp_id: null,
        branch_id: null,
        emp_id: null,
        note: null,
        note_emp: '',
        created_by_name: null,
        cost: 9000,
        created_by: { id: 1, name: 'Rahasia' },
        reserved_qty: 3,
      },
      detail: { mfgmd: [], mfgpd: [] },
    },
    'manual',
  );

  assert.equal(manual.bom, null);
  assert.equal(manual.customer, null);
  assert.equal(manual.cabang, null);
  assert.equal(manual.pic, null);
  assert.equal(manual.refNo, '-');
  assert.equal(manual.keterangan, '-');
  assert.equal(manual.catatan, '-');
  assert.equal(manual.dibuatOleh, '-');

  const serialized = JSON.stringify(manual);
  assert.equal(serialized.includes('"cost"'), false);
  assert.equal(serialized.includes('created_by'), false);
  assert.equal(serialized.includes('reserved_'), false);
});

test('mapSpk tidak menampilkan BOM pada produksi manual', () => {
  const manual = mapSpk(
    {
      mfg: {
        trxno: 'PD00001005',
        bom_id: { code: 'BOM99999', label: 'BOM yang tidak relevan' },
      },
      detail: {},
    },
    'manual',
  );

  assert.equal(manual.bom, null);
});

test('createSpkResponse memvalidasi parameter dan memakai mock saat diminta', async () => {
  await assert.rejects(
    () => createSpkResponse({ type: 'lain', id: '24' }),
    (error) => error.status === 400,
  );

  await assert.rejects(
    () => createSpkResponse({ type: 'bom', id: '24abc' }),
    (error) => error.status === 400,
  );

  process.env.BEE_MOCK = 'true';

  const result = await createSpkResponse({ type: 'bom', id: '24' });
  assert.equal(result.status, 200);
  assert.equal(result.body.nomor, 'PD00001003');
  assert.equal(result.body.tanggal, '11 Desember 2026');

  await assert.rejects(
    () => createSpkResponse({ type: 'bom', id: '999999' }),
    (error) => error.status === 404,
  );

  delete process.env.BEE_MOCK;
});

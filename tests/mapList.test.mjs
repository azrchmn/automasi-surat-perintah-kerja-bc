import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyDetailFields,
  extractListRows,
  mapList,
  mapListRow,
} from '../api/_lib/mapList.js';
import { createSpkListResponse } from '../api/spk-list.js';
import { DEFAULT_START_DATE } from '../api/_lib/dateRange.js';

const ROW_A = {
  id: 24,
  trxno: 'PD00001003',
  trxdate: '2026-12-10T17:00:00Z',
  wh_id: { label: 'Gudang' },
  branch_id: { label: 'Cabang Surabaya' },
  bp_id: { code: '01003', label: 'Customer A (Non Pajak)' },
};

const ROW_B = {
  id: 25,
  trxno: 'PD00001004',
  trxdate: '2026-12-10T17:00:00Z',
  wh_id: { label: 'Gudang Utama' },
  branch_id: null,
  bp_id: null,
};

test('extractListRows menerima beberapa bentuk pembungkusan response', () => {
  assert.deepEqual(extractListRows([ROW_A]), [ROW_A]);
  assert.deepEqual(extractListRows({ data: [ROW_A] }), [ROW_A]);
  assert.deepEqual(extractListRows({ data: { items: [ROW_A] } }), [ROW_A]);
  assert.deepEqual(extractListRows({ data: { rows: [ROW_A] } }), [ROW_A]);
  assert.deepEqual(extractListRows({ items: [ROW_A] }), [ROW_A]);
  assert.deepEqual(extractListRows({ data: {} }), []);
});

test('mapListRow memetakan kolom tabel dan memakai strip untuk field kosong', () => {
  assert.deepEqual(mapListRow(ROW_A), {
    id: '24',
    nomor: 'PD00001003',
    tanggal: '11 Desember 2026',
    gudang: 'Gudang',
    cabang: 'Cabang Surabaya',
    customer: '01003 - Customer A (Non Pajak)',
  });

  assert.deepEqual(mapListRow(ROW_B), {
    id: '25',
    nomor: 'PD00001004',
    tanggal: '11 Desember 2026',
    gudang: 'Gudang Utama',
    cabang: '-',
    customer: '-',
  });
});

test('applyDetailFields memakai header detail untuk gudang, cabang, dan customer', () => {
  const item = mapListRow(ROW_B);

  assert.deepEqual(
    applyDetailFields(item, {
      mfg: {
        wh_id: { label: 'Gudang Detail' },
        branch_id: null,
        bp_id: { code: '02002', label: 'Customer B2' },
      },
    }),
    {
      ...item,
      gudang: 'Gudang Detail',
      cabang: '-',
      customer: '02002 - Customer B2',
    },
  );

  // Detail dengan field kosong tetap menampilkan "-", bukan nilai daftar.
  assert.deepEqual(
    applyDetailFields(item, {
      mfg: { wh_id: null, branch_id: null, bp_id: null },
    }),
    { ...item, gudang: '-', cabang: '-', customer: '-' },
  );

  // Payload detail yang tidak terbungkus `mfg` juga diterima.
  assert.equal(
    applyDetailFields(item, { wh_id: { label: 'Gudang X' } }).gudang,
    'Gudang X',
  );
});

test('mapList memotong halaman di server dan memfilter trxno secara defensif', () => {
  const page1 = mapList([ROW_A, ROW_B], { page: 1, limit: 1 });
  const page2 = mapList([ROW_A, ROW_B], { page: 2, limit: 1 });

  assert.equal(page1.total, 2);
  assert.equal(page1.items.length, 1);
  assert.equal(page1.items[0].nomor, 'PD00001003');
  assert.equal(page2.items[0].nomor, 'PD00001004');

  const filtered = mapList([ROW_A, ROW_B], { trxno: '1004' });
  assert.equal(filtered.total, 1);
  assert.equal(filtered.items[0].nomor, 'PD00001004');
});

test('createSpkListResponse memvalidasi parameter dan memakai mock', async () => {
  await assert.rejects(
    () => createSpkListResponse({ type: 'lain' }),
    (error) => error.status === 400,
  );

  await assert.rejects(
    () =>
      createSpkListResponse({
        type: 'bom',
        startdate: '2026-12-31',
        enddate: '2026-01-01',
      }),
    (error) => error.status === 400,
  );

  process.env.BEE_MOCK = 'true';

  try {
    const result = await createSpkListResponse({
      type: 'bom',
      startdate: '1945-08-17',
      enddate: '2026-12-31',
      page: '1',
      limit: '10',
    });

    assert.equal(result.status, 200);
    assert.equal(result.body.filter.type, 'bom');
    assert.equal(result.body.filter.startdate, '1945-08-17');
    assert.equal(result.body.filter.enddate, '2026-12-31');
    assert.equal(result.body.page, 1);
    assert.equal(result.body.limit, 10);
    assert.equal(result.body.total, 14);
    assert.equal(result.body.items.length, 10);
    assert.equal(result.body.items[0].nomor, 'PD00001003');

    const page2 = await createSpkListResponse({
      type: 'bom',
      startdate: '1945-08-17',
      enddate: '2026-12-31',
      page: '2',
      limit: '10',
    });
    assert.equal(page2.body.items.length, 4);

    const byNumber = await createSpkListResponse({
      type: 'bom',
      startdate: '1945-08-17',
      enddate: '2026-12-31',
      trxno: 'PD00001003',
    });
    assert.equal(byNumber.body.total, 1);
    assert.equal(byNumber.body.items[0].nomor, 'PD00001003');

    const manual = await createSpkListResponse({
      type: 'manual',
      startdate: '1945-08-17',
      enddate: '2026-12-31',
      page: '1',
      limit: '10',
    });
    assert.equal(manual.body.total, 14);
    assert.equal(manual.body.items[0].cabang, '-');
    assert.equal(manual.body.items[0].customer, '-');

    const clamped = await createSpkListResponse({
      type: 'bom',
      startdate: '1945-08-17',
      enddate: '2026-12-31',
      limit: '500',
    });
    assert.equal(clamped.body.limit, 100);

    // Rentang sempit: data contoh tersaring memakai tanggal Asia/Jakarta.
    const ranged = await createSpkListResponse({
      type: 'bom',
      startdate: '2026-12-01',
      enddate: '2026-12-03',
      limit: '50',
    });
    assert.ok(ranged.body.total > 0);
    assert.ok(
      ranged.body.items.every((item) => item.tanggal === '2 Desember 2026'),
    );
    assert.equal(ranged.body.filter.startdate, '2026-12-01');
    assert.equal(ranged.body.filter.enddate, '2026-12-03');

    const defaulted = await createSpkListResponse({ type: 'bom' });
    assert.equal(defaulted.body.filter.startdate, DEFAULT_START_DATE);
  } finally {
    delete process.env.BEE_MOCK;
  }
});

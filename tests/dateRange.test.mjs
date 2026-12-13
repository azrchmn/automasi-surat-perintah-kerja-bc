import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_START_DATE,
  resolveDateFilter,
  sanitizeTrxno,
  todayJakarta,
} from '../api/_lib/dateRange.js';

test('todayJakarta memakai zona Asia/Jakarta', () => {
  assert.equal(
    todayJakarta(new Date('2026-12-13T03:00:00Z')),
    '2026-12-13',
  );
  // 18:00 UTC = 01:00 WIB keesokan harinya.
  assert.equal(
    todayJakarta(new Date('2026-12-13T18:00:00Z')),
    '2026-12-14',
  );
});

test('resolveDateFilter memakai default 17 Agustus 1945 sampai hari ini', () => {
  const filter = resolveDateFilter({}, new Date('2026-12-13T03:00:00Z'));

  assert.deepEqual(filter, {
    startdate: DEFAULT_START_DATE,
    enddate: '2026-12-13',
    trxno: null,
  });
});

test('resolveDateFilter mempertahankan input pengguna', () => {
  assert.deepEqual(
    resolveDateFilter({
      startdate: '2026-01-01',
      enddate: '2026-12-31',
      trxno: '  PD00001003  ',
    }),
    {
      startdate: '2026-01-01',
      enddate: '2026-12-31',
      trxno: 'PD00001003',
    },
  );

  // Hanya tanggal awal: tanggal akhir memakai hari ini.
  assert.equal(
    resolveDateFilter(
      { startdate: '2026-01-01' },
      new Date('2026-12-13T03:00:00Z'),
    ).enddate,
    '2026-12-13',
  );

  // Hanya tanggal akhir: tanggal awal memakai default.
  assert.equal(
    resolveDateFilter({ enddate: '2025-12-31' }).startdate,
    DEFAULT_START_DATE,
  );
});

test('resolveDateFilter menolak tanggal tidak valid dan rentang terbalik', () => {
  assert.throws(
    () => resolveDateFilter({ startdate: '2026-02-31' }),
    (error) => error.status === 400,
  );

  assert.throws(
    () => resolveDateFilter({ startdate: '2026-12-31', enddate: '2026-01-01' }),
    (error) =>
      error.status === 400 &&
      /tidak boleh lebih awal/.test(error.publicMessage),
  );

  assert.throws(
    () => resolveDateFilter({ startdate: '31-12-2026' }),
    (error) => error.status === 400,
  );
});

test('sanitizeTrxno membersihkan dan memvalidasi nomor produksi', () => {
  assert.equal(sanitizeTrxno('  PD00001003 '), 'PD00001003');
  assert.equal(sanitizeTrxno('PD/2026_001-2'), 'PD/2026_001-2');
  assert.equal(sanitizeTrxno(''), null);
  assert.equal(sanitizeTrxno(null), null);

  assert.throws(
    () => sanitizeTrxno('PD 0001'),
    (error) => error.status === 400,
  );

  assert.throws(
    () => sanitizeTrxno('X'.repeat(31)),
    (error) => error.status === 400,
  );
});

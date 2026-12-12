import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseEnvFile, updateEnvFile } from '../api/_lib/credentials.js';

test('parseEnvFile membaca nilai, komentar, dan tanda kutip', () => {
  const source = [
    '# komentar',
    'BEE_CLIENT_ID=abc123',
    'export BEE_UUID="4922-062f"',
    "BEE_CLIENT_SECRET='rahasia#bukan-komentar'",
    'BEE_MOCK=true # aktif hanya di lokal',
    'TANPA_NILAI=',
  ].join('\n');

  assert.deepEqual(parseEnvFile(source), {
    BEE_CLIENT_ID: 'abc123',
    BEE_UUID: '4922-062f',
    BEE_CLIENT_SECRET: 'rahasia#bukan-komentar',
    BEE_MOCK: 'true',
    TANPA_NILAI: '',
  });
});

test('updateEnvFile mengganti key yang ada tanpa mengubah baris lain', () => {
  const source = [
    '# Kredensial Beecloud',
    'BEE_CLIENT_ID=lama',
    'BEE_CLIENT_SECRET=lama-secret',
    '',
    '# catatan lain',
    'BEE_UUID=uuid-lama',
    'BEE_MOCK=true',
  ].join('\n');

  const result = updateEnvFile(source, { BEE_CLIENT_ID: 'baru' });

  assert.equal(
    result,
    [
      '# Kredensial Beecloud',
      'BEE_CLIENT_ID=baru',
      'BEE_CLIENT_SECRET=lama-secret',
      '',
      '# catatan lain',
      'BEE_UUID=uuid-lama',
      'BEE_MOCK=true',
    ].join('\n'),
  );
});

test('updateEnvFile menambahkan key yang belum ada di akhir file', () => {
  const result = updateEnvFile('BEE_MOCK=true\n', { BEE_UUID: 'uuid-baru' });
  assert.equal(result, 'BEE_MOCK=true\n\nBEE_UUID=uuid-baru\n');
});

test('updateEnvFile membuat file baru bila sumber kosong', () => {
  const result = updateEnvFile('', {
    BEE_CLIENT_ID: 'a',
    BEE_CLIENT_SECRET: 'b',
    BEE_UUID: 'c',
  });

  assert.deepEqual(parseEnvFile(result), {
    BEE_CLIENT_ID: 'a',
    BEE_CLIENT_SECRET: 'b',
    BEE_UUID: 'c',
  });
});

test('nilai dengan spasi, tanda kutip, atau # tetap utuh setelah bolak-balik', () => {
  const values = {
    BEE_CLIENT_ID: 'id dengan spasi',
    BEE_CLIENT_SECRET: 'ku"tif#hash\\garis',
    BEE_UUID: 'normal-uuid',
  };

  const result = updateEnvFile('BEE_MOCK=true\n', values);
  assert.deepEqual(parseEnvFile(result), { BEE_MOCK: 'true', ...values });
});

test('updateEnvFile mempertahankan akhir baris CRLF', () => {
  const result = updateEnvFile('A=1\r\nB=2\r\n', { B: '3' });
  assert.equal(result, 'A=1\r\nB=3\r\n');
});

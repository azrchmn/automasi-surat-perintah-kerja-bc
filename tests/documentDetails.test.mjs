import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createEmptyDocumentDetails,
  normalizeDocumentDetails,
} from '../src/lib/documentDetails.js';

test('normalizeDocumentDetails mempertahankan field teks yang dikenal', () => {
  const details = normalizeDocumentDetails({
    companyName: ' PT Contoh Indonesia ',
    companyAddress: 'Jl. Contoh No. 1',
    companyPhone: '(031) 1234567',
    companyEmail: 'admin@contoh.co.id',
    checkedBy: 'Budi',
    approvedBy: 'Sari',
    unknown: 'abaikan',
  });

  assert.equal(details.companyName, ' PT Contoh Indonesia ');
  assert.equal(details.companyAddress, 'Jl. Contoh No. 1');
  assert.equal(details.companyPhone, '(031) 1234567');
  assert.equal(details.companyEmail, 'admin@contoh.co.id');
  assert.equal(details.checkedBy, 'Budi');
  assert.equal(details.approvedBy, 'Sari');
  assert.equal('unknown' in details, false);
});

test('normalizeDocumentDetails menolak data yang tidak valid', () => {
  assert.deepEqual(normalizeDocumentDetails(null), createEmptyDocumentDetails());
  assert.deepEqual(normalizeDocumentDetails('bukan objek'), createEmptyDocumentDetails());

  const details = normalizeDocumentDetails({
    companyName: 42,
    companyLogo: 'javascript:alert(1)',
  });

  assert.equal(details.companyName, '');
  assert.equal(details.companyLogo, '');
});

test('normalizeDocumentDetails menerima logo PNG/JPG sebagai data URL', () => {
  const png = 'data:image/png;base64,iVBORw0KGgo=';
  assert.equal(normalizeDocumentDetails({ companyLogo: png }).companyLogo, png);

  const jpeg = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  assert.equal(normalizeDocumentDetails({ companyLogo: jpeg }).companyLogo, jpeg);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveIdentity } from '../src/components/spk/pdfUtils.js';

const company = {
  name: 'PT Contoh',
  address: 'Jl. Contoh',
  phone: '031123456',
  email: 'admin@contoh.co.id',
  logo: '/logo.png',
};

test('resolveIdentity tidak memakai logo bawaan saat pengguna tidak mengunggah logo', () => {
  const identity = resolveIdentity({}, company);

  assert.equal(identity.logo, '');
});

test('resolveIdentity memakai logo yang diunggah pengguna', () => {
  const logo = 'data:image/png;base64,iVBORw0KGgo=';

  assert.equal(resolveIdentity({ companyLogo: logo }, company).logo, logo);
});

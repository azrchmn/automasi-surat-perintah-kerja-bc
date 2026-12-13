# SPK Generator — Surat Perintah Kerja Beecloud 3.0

Aplikasi web untuk membuat **Surat Perintah Kerja (SPK)** dalam format PDF dari data produksi
Beecloud 3.0. Pengguna memilih jenis produksi **BOM** atau **Manual**, menyaring daftar
berdasarkan rentang tanggal dan/atau nomor produksi, lalu memakai aksi **View**, **Unduh**,
atau **Print** pada baris produksi yang dipilih. Akses publik, tanpa login.

Implementasi mengikuti PRD alur v1.1 (`prd-update-flow.md`) dengan **satu layout A4 potret**
bergaya *Grafik Report* berdasarkan desain referensi di `layout_spk/spk-a4-grafik-report/`.

## Fitur

- Ambil daftar produksi BOM/Manual dari Beecloud 3.0 Open API, lalu ambil detail per produksi
  saat aksi dokumen dijalankan.
- Filter opsional: rentang tanggal dan nomor produksi. Keduanya boleh dikosongkan.
- Default tanggal di backend: `startdate` = `1945-08-17`, `enddate` = hari ini
  (zona **Asia/Jakarta**). Nomor produksi digabung dengan rentang tanggal bila diisi.
- Tabel daftar produksi dengan kolom No, Nomor Produksi, Tanggal, Gudang, Cabang, Customer,
  dan Aksi. Nomor urut berlanjut antar halaman; ukuran halaman 10 / 25 / 50. Gudang, cabang,
  dan customer tiap baris diambil dari endpoint detail per ID produksi.
- Tiga aksi per baris:
  - **View** membuka pop up pratinjau PDF (dapat ditutup lewat tombol, Esc, atau klik di luar).
  - **Unduh** mengunduh PDF otomatis dengan nama `SPK-{trxno}.pdf`.
  - **Print** membuka tab baru berisi tampilan cetak browser. Tab dibuka langsung saat klik
    agar tidak diblokir popup blocker.
- Detail SPK yang sudah diambil disimpan sementara di memori per sesi, sehingga aksi berulang
  pada baris yang sama tidak memanggil API lagi.
- Satu layout PDF A4 potret hitam putih: kop dengan garis ganda, tabel informasi, tabel
  BAHAN BAKU/HASIL PRODUKSI dengan kolom PID, kotak keterangan/catatan, dan blok tanda tangan
  di bagian bawah halaman terakhir.
- Tanggal dikonversi ke zona **Asia/Jakarta** (contoh `2026-12-10T17:00:00Z` → 11 Desember 2026).
- Tabel panjang otomatis berlanjut ke halaman berikutnya, header tabel diulang.
- Footer dengan nomor halaman bila dokumen lebih dari satu halaman.
- Token Beecloud 3.0 di-cache di memori fungsi, login ulang otomatis saat HTTP 401.
- Field kosong/null tampil sebagai `-`; tidak pernah tampil teks "null".
- Form **Identitas dokumen** untuk melengkapi data yang belum ada: nama perusahaan, alamat,
  telepon, email, logo, serta nama "Diperiksa oleh" dan "Disetujui oleh". Data tersimpan
  otomatis di browser (localStorage) dan tidak pernah dikirim ke server.

## Tech stack

| Lapisan  | Teknologi                                                          |
| -------- | ------------------------------------------------------------------ |
| Frontend | React + Vite + Tailwind CSS                                        |
| Backend  | Vercel Serverless Function (`/api/spk.js`, `/api/spk-list.js`)     |
| PDF      | `@react-pdf/renderer` (`PDFViewer`, `pdf().toBlob()`)              |
| Font PDF | Inter (disimpan lokal di `public/fonts`)                           |
| Hosting  | Vercel                                                             |

## Struktur proyek

```
.
├── api/
│   ├── spk.js                  # detail produksi (View / Unduh / Print)
│   ├── spk-list.js             # daftar produksi + filter + paginasi + detail per baris
│   └── _lib/
│       ├── beecloud.js         # login, cache token, retry 401, fetch detail/daftar
│       ├── dateRange.js        # default tanggal, sanitasi trxno, validasi rentang
│       ├── mapSpk.js           # JSON detail Beecloud 3.0 -> objek SPK ringkas
│       ├── mapList.js          # JSON daftar Beecloud 3.0 -> baris tabel ringkas
│       ├── mock.js             # data contoh (hanya mode BEE_MOCK)
│       ├── credentials.js      # baca/tulis kredensial lokal
│       └── envFile.js          # helper baca/tulis .env.local
├── public/
│   ├── logo.png                # placeholder logo perusahaan
│   └── fonts/                  # font Inter untuk PDF
├── layout_spk/                 # desain referensi layout (bukan kode produksi)
├── src/
│   ├── App.jsx                 # state daftar, modal, dan aksi dokumen
│   ├── components/
│   │   ├── AuthSettings.jsx    # panel Authorization
│   │   ├── DocumentSettings.jsx # form identitas kop & tanda tangan
│   │   ├── SearchForm.jsx      # jenis produksi + filter tanggal & nomor
│   │   ├── ProductionList.jsx  # tabel daftar + paginasi + tombol aksi
│   │   ├── SpkModal.jsx        # pop up pratinjau (View)
│   │   ├── SpkDocument.jsx     # dokumen PDF (layout tunggal)
│   │   └── spk/
│   │       ├── pdfUtils.js          # helper format & mesin pagination
│   │       └── layoutGrafikReport.jsx # layout A4 Grafik Report
│   ├── config/company.js       # identitas kop surat bawaan
│   ├── hooks/useSpkList.js     # state filter, loading, error, paginasi
│   ├── lib/
│   │   ├── documentDetails.js  # muat/simpan identitas di localStorage
│   │   └── spkActions.js       # buat PDF blob, unduh, buka tab cetak
│   └── main.jsx
├── tests/
│   ├── credentials.test.mjs
│   ├── dateRange.test.mjs
│   ├── documentDetails.test.mjs
│   ├── mapList.test.mjs
│   └── mapSpk.test.mjs
├── .env.example
├── vercel.json
└── package.json
```

## Menjalankan secara lokal

Prasyarat: Node.js 20+ dan npm.

```bash
npm install
cp .env.example .env.local     # Windows: copy .env.example .env.local
```

Isi `.env.local`:

```dotenv
BEE_CLIENT_ID=...
BEE_CLIENT_SECRET=...
BEE_UUID=...
```

Jalankan:

```bash
npm run dev
```

Vite dev server sudah menyediakan adapter untuk `/api/spk-list`, `/api/spk`, dan
`/api/credentials`, jadi tidak perlu login Vercel. Alternatif lain: `vercel dev`
(memerlukan Vercel CLI).

### Mode data contoh (tanpa kredensial)

Aktifkan `BEE_MOCK=true` di `.env.local` (hanya untuk lokal/pengembangan). Data contoh tersedia:

| ID     | Jenis  | Keterangan                                             |
| ------ | ------ | ------------------------------------------------------ |
| 24     | BOM    | Data contoh PRD (tanggal 11 Desember 2026)             |
| 25     | Manual | Field BOM/customer/cabang/PIC bernilai `null`          |
| 100    | BOM    | 34 bahan + 22 hasil, untuk uji pagination              |
| 101    | Manual | Versi manual data panjang                              |
| 26–37  | BOM    | Baris tambahan untuk uji paginasi & filter             |
| 38–49  | Manual | Baris tambahan untuk uji paginasi & filter             |

Daftar contoh dapat difilter berdasarkan tanggal dan nomor produksi. Mode ini otomatis
dinonaktifkan bila `VERCEL_ENV=production`, agar data contoh tidak pernah tampil di production.

## Konfigurasi environment

| Variable                        | Wajib | Keterangan                                                    |
| ------------------------------- | :---: | ------------------------------------------------------------- |
| `BEE_CLIENT_ID`                 |  ya   | Client ID Beecloud 3.0                                        |
| `BEE_CLIENT_SECRET`             |  ya   | Client Secret Beecloud 3.0                                    |
| `BEE_UUID`                      |  ya   | UUID Beecloud 3.0                                             |
| `BEE_LOGIN_CLIENT_ID_FIELD`     | tidak | Nama field payload login (default `client_id`)                |
| `BEE_LOGIN_CLIENT_SECRET_FIELD` | tidak | Nama field payload login (default `client_secret`)            |
| `BEE_LOGIN_UUID_FIELD`          | tidak | Nama field payload login (default `uuid`)                     |
| `BEE_MOCK`                      | tidak | `true` untuk data contoh di lokal (tidak aktif di production)  |

> Tiga variable `BEE_LOGIN_*_FIELD` disediakan karena nama field payload login Beecloud 3.0 perlu
> diverifikasi saat pengujian dengan kredensial asli. Default mengikuti penamaan snake_case.

### Panel Authorization

Tombol **Authorization** di header membuka panel untuk mengubah `BEE_CLIENT_ID`, `BEE_CLIENT_SECRET`,
dan `BEE_UUID` tanpa mengedit kode. Panel membaca dan menulis langsung ke `.env.local`, jadi:

- Menyimpan dari panel → isi `.env.local` berubah (komentar dan baris lain dipertahankan).
- Mengedit `.env.local` secara manual → nilai baru tampil saat panel dibuka kembali atau ditekan
  **Muat ulang**.

Endpoint `GET/PUT /api/credentials` hanya mengizinkan perubahan di server pengembangan lokal
(`npm run dev`). Di deployment, panel bersifat baca-saja karena kredensial dikelola melalui
environment variable Vercel.

## Mengganti identitas kop surat

Identitas bisa diisi langsung dari aplikasi lewat panel **Identitas dokumen** di samping daftar
produksi. Nilainya menimpa default dan tersimpan di browser pengguna, jadi PDF berikutnya
langsung memakai data tersebut. Logo yang diunggah (PNG/JPG maks. 500 KB) juga disimpan lokal.

Untuk nilai bawaan saat form masih kosong, edit `src/config/company.js`:

```js
export const company = {
  name: 'PT Contoh Indonesia',
  address: 'Jl. Contoh No. 1, Surabaya',
  phone: '(031) 1234567',
  email: 'admin@contoh.co.id',
  logo: '/logo.png',
};
```

Ganti `public/logo.png` dengan logo perusahaan (PNG/JPG). Jika `logo` dikosongkan (`null`),
template PDF menampilkan kotak placeholder logo. Tombol **Hapus data** pada panel identitas
mengembalikan semuanya ke nilai bawaan ini.

## Deployment ke Vercel

1. Hubungkan repository ke Vercel.
2. Framework terdeteksi sebagai **Vite**; build command `npm run build`, output `dist`.
3. Tambahkan environment variable `BEE_CLIENT_ID`, `BEE_CLIENT_SECRET`, dan `BEE_UUID` untuk
   environment Production (dan Preview bila diperlukan).
4. Deploy. Endpoint production:
   - `GET /api/spk-list?type=bom|manual&startdate=&enddate=&trxno=&page=&limit=`
   - `GET /api/spk?type=bom|manual&id={angka}`

`vercel.json` sudah menyetel framework, build command, dan output directory. Pertimbangkan
penyesuaian batas waktu fungsi untuk rentang tanggal yang sangat panjang dan pemasangan
rate limit di Vercel Firewall.

## API internal

### `GET /api/spk-list`

| Parameter   | Wajib | Keterangan                                                          |
| ----------- | :---: | ------------------------------------------------------------------- |
| `type`      |  ya   | `bom` atau `manual`                                                 |
| `startdate` | tidak | `YYYY-MM-DD`; kosong → `1945-08-17`                                 |
| `enddate`   | tidak | `YYYY-MM-DD`; kosong → hari ini (Asia/Jakarta)                      |
| `trxno`     | tidak | Nomor produksi (maks. 30 karakter; huruf, angka, `- _ /`)           |
| `page`      | tidak | Nomor halaman, default `1`                                          |
| `limit`     | tidak | Jumlah per halaman, default `10`, maksimum `100`                    |

Contoh respons 200:

```json
{
  "filter": {
    "type": "bom",
    "startdate": "1945-08-17",
    "enddate": "2026-12-13",
    "trxno": null
  },
  "page": 1,
  "limit": 10,
  "total": 2,
  "items": [
    {
      "id": "24",
      "nomor": "PD00001003",
      "tanggal": "11 Desember 2026",
      "gudang": "Gudang",
      "cabang": "Cabang Surabaya",
      "customer": "01003 - Customer A (Non Pajak)"
    }
  ]
}
```

Response hanya memuat field tabel dan `id` internal untuk aksi; tidak memuat `cost`,
`created_by`, `reserved_*`, atau data audit lainnya.

Untuk setiap baris pada halaman, server mengambil detail produksi lewat
`/v1/produksi/mfg/{bom|manual}/view/{id}` (maks. 10 permintaan bersamaan) guna mengisi
**Gudang**, **Cabang**, dan **Customer** dari header detail. Bila detail satu baris gagal
diambil, baris itu tetap tampil memakai nilai dari response daftar (atau `-`) tanpa
menggagalkan seluruh daftar.

| Status | Arti                                                     |
| ------ | -------------------------------------------------------- |
| 200    | Daftar produksi (dapat kosong)                           |
| 400    | Parameter jenis/tanggal/`trxno`/`page`/`limit` tidak valid |
| 502    | Login / pemanggilan Beecloud 3.0 gagal                   |
| 500    | Kesalahan server                                         |

### `GET /api/spk?type={bom|manual}&id={angka}`

Mengambil detail produksi untuk aksi View, Unduh, dan Print. `id` berasal dari field `id` pada
baris daftar.

| Status | Arti                                              |
| ------ | ------------------------------------------------- |
| 200    | Objek SPK hasil mapping                           |
| 400    | Parameter `type`/`id` tidak valid                 |
| 404    | ID tidak ditemukan di Beecloud 3.0                |
| 502    | Login / pemanggilan Beecloud 3.0 gagal            |
| 500    | Kesalahan server                                  |

Contoh objek sukses:

```json
{
  "jenis": "bom",
  "nomor": "PD00001003",
  "tanggal": "11 Desember 2026",
  "refNo": "123qwertyyu",
  "gudang": "Gudang",
  "bom": "BOM01002 - Nasi Telur - Barang Hasil Produksi",
  "customer": "01003 - Customer A (Non Pajak)",
  "cabang": "Cabang Surabaya",
  "pic": "Wafiq",
  "keterangan": "Keterangan",
  "catatan": "Note",
  "dibuatOleh": "Aziz",
  "bahan": [
    {
      "no": 1,
      "kode": "001425",
      "pid": "-",
      "nama": "Nasi - Bahan Baku",
      "qty": 2,
      "satuan": "KG",
      "gudang": "Gudang",
      "ket": ""
    }
  ],
  "hasil": [
    {
      "no": 1,
      "kode": "001427",
      "pid": "-",
      "nama": "Nasi Telur - Barang Hasil Produksi",
      "qty": 2,
      "satuan": "PORSI",
      "gudang": "Gudang",
      "ket": "Utama"
    }
  ]
}
```

### `GET/PUT /api/credentials`

Dipakai panel Authorization di lingkungan pengembangan lokal. Tidak berubah dari v1.0.

## Pengujian

```bash
npm test
npm run build
```

Test mencakup aturan default tanggal Asia/Jakarta, sanitasi nomor produksi, pemetaan baris daftar,
pemotongan halaman, konversi tanggal, pemetaan BOM, field Manual yang `null`, pembersihan field
internal, serta validasi parameter endpoint.

Pengujian manual yang disarankan:

- BOM/Manual dengan filter kosong → daftar memakai rentang 17 Agustus 1945 – hari ini.
- Filter nomor produksi saja, rentang tanggal saja, dan kombinasi keduanya.
- Tanggal akhir lebih awal dari tanggal awal → pesan validasi, bukan request API.
- Paginasi 10/25/50 → nomor urut berlanjut; halaman 2 dimulai dari nomor setelah halaman 1.
- Hasil kosong → "Tidak ada produksi yang cocok dengan filter."
- View → pop up dapat ditutup lewat tombol, Esc, dan klik di luar.
- Unduh → nama file `SPK-{trxno}.pdf`, isi sama dengan pratinjau.
- Print → tab baru terbuka; jika dialog cetak tidak otomatis, gunakan tombol cetak penampil PDF.
- Data panjang (mode mock ID 100) → header tabel berulang, tanda tangan tidak terpotong,
  footer "Halaman x dari y".

## Catatan keamanan

- `Client ID`, `Client Secret`, `UUID`, dan `access_token` hanya dibaca di server.
- Browser hanya menerima objek SPK hasil mapping dan baris tabel ringkas.
- `trxno` disanitasi dan dibatasi sebelum diteruskan ke Beecloud.
- `limit` daftar dibatasi maksimum 100; paginasi dilakukan di server.
- Pesan error ke pengguna tidak memuat detail internal; detail teknis hanya dicatat di log server.
- `.env` dan `.env.local` sudah masuk `.gitignore`.
- Karena daftar produksi dapat diakses publik, pertimbangkan rate limit di Vercel Firewall
  dan pembatasan akses bila data produksi bersifat sensitif.

## Catatan implementasi PDF

- Hanya ada satu layout: `src/components/spk/layoutGrafikReport.jsx` (A4 potret
  595,28 × 841,89 pt), dipakai langsung oleh `SpkDocument.jsx`.
- Halaman dibuat eksplisit oleh mesin pagination bersama di `pdfUtils.js` agar header tabel
  dapat diulang tepat saat tabel berlanjut dan nomor halaman tetap akurat.
- Estimasi tinggi baris memakai simulasi word-wrap; layout final tetap dihitung oleh react-pdf.
- Tanda tangan ditempatkan di bagian bawah halaman terakhir menggunakan spacer fleksibel.
- Footer hanya menampilkan "Halaman x dari y" bila dokumen lebih dari satu halaman.
- Font Inter didaftarkan dari file WOFF lokal di `public/fonts`.
- Aksi Unduh dan Print membangun PDF yang sama dengan pratinjau melalui `pdf().toBlob()`.

## Hal yang masih perlu diverifikasi dengan kredensial asli

1. Nama field payload login Beecloud 3.0 (gunakan `BEE_LOGIN_*_FIELD` bila berbeda).
2. Bentuk response login, terutama keberadaan masa berlaku token.
3. Bentuk response Beecloud 3.0 saat ID tidak ditemukan.
4. Bentuk response endpoint daftar produksi: format tanggal, mekanisme paginasi, dan keberadaan
   field `id` pada setiap baris. `id` dipakai untuk mengambil gudang/cabang/customer dari
   endpoint detail; pemetaan terpusat di `api/_lib/mapList.js` agar mudah disesuaikan.
5. Apakah parameter `trxno` dicocokkan persis atau sebagian oleh Beecloud.

Penanganan default sudah tersedia: `status: false` atau HTTP 404 dianggap tidak ditemukan, dan
HTTP 401 memicu login ulang sekali.

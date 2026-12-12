# SPK Generator — Surat Perintah Kerja Beecloud 3.0

Aplikasi web untuk membuat **Surat Perintah Kerja (SPK)** dalam format PDF dari data produksi
Beecloud 3.0. Pengguna memilih jenis produksi **BOM** atau **Manual**, memasukkan ID produksi,
memeriksa pratinjau, lalu mengunduh PDF. Akses publik, tanpa login.

Implementasi mengikuti PRD v0.3 dan layout SPK yang disetujui (`layout-spk.png`).

## Fitur

- Ambil data produksi BOM/Manual dari Beecloud 3.0 Open API.
- Pemetaan field terpusat; respons ke browser hanya berisi data yang dibutuhkan SPK.
- Preview PDF A4 langsung di browser dan unduh dengan nama `SPK-{trxno}.pdf`.
- Tanggal dikonversi ke zona **Asia/Jakarta** (contoh `2026-12-10T17:00:00Z` → 11 Desember 2026).
- Tabel panjang otomatis berlanjut ke halaman berikutnya, header tabel diulang.
- Blok tanda tangan tidak terpotong dan menempel di bagian bawah halaman terakhir.
- Footer dengan nomor halaman bila dokumen lebih dari satu halaman.
- Token Beecloud 3.0 di-cache di memori fungsi, login ulang otomatis saat HTTP 401.
- Field kosong/null tampil sebagai `-` atau disembunyikan; tidak pernah tampil teks "null".
- Form **Identitas dokumen** untuk melengkapi data yang belum ada: nama perusahaan, alamat,
  telepon, email, logo, serta nama "Diperiksa oleh" dan "Disetujui oleh". Data tersimpan
  otomatis di browser (localStorage) dan tidak pernah dikirim ke server.

## Tech stack

| Lapisan  | Teknologi                                                        |
| -------- | ---------------------------------------------------------------- |
| Frontend | React + Vite + Tailwind CSS                                      |
| Backend  | Vercel Serverless Function (`/api/spk.js`, Node.js)              |
| PDF      | `@react-pdf/renderer` (`PDFViewer`, `PDFDownloadLink`)           |
| Font PDF | Inter (disimpan lokal di `public/fonts`, fallback ke Helvetica)   |
| Hosting  | Vercel                                                           |

## Struktur proyek

```
.
├── api/
│   ├── spk.js                  # validasi + handler HTTP
│   └── _lib/
│       ├── beecloud.js         # login, cache token, retry 401
│       ├── mapSpk.js           # JSON Beecloud 3.0 -> objek SPK ringkas
│       └── mock.js             # data contoh (hanya mode BEE_MOCK)
├── public/
│   ├── logo.png                # placeholder logo perusahaan
│   └── fonts/                  # font Inter untuk PDF
├── src/
│   ├── App.jsx
│   ├── components/
│   │   ├── DocumentSettings.jsx # form identitas kop & tanda tangan
│   │   ├── SearchForm.jsx
│   │   ├── SpkDocument.jsx     # template PDF sesuai layout
│   │   └── SpkPreview.jsx      # PDFViewer + tombol unduh
│   ├── config/company.js       # identitas kop surat bawaan
│   ├── hooks/useDebouncedValue.js
│   ├── lib/documentDetails.js  # muat/simpan identitas di localStorage
│   └── main.jsx
├── tests/
│   ├── documentDetails.test.mjs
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

Vite dev server sudah menyediakan adapter untuk `/api/spk`, jadi tidak perlu login Vercel.
Alternatif lain: `vercel dev` (memerlukan Vercel CLI).

### Mode data contoh (tanpa kredensial)

Aktifkan `BEE_MOCK=true` di `.env.local` (hanya untuk lokal/pengembangan). Data contoh tersedia:

| ID  | Jenis  | Keterangan                                            |
| --- | ------ | ----------------------------------------------------- |
| 24  | BOM    | Data contoh PRD (tanggal 11 Desember 2026)             |
| 25  | Manual | Field BOM/customer/cabang/PIC bernilai `null`         |
| 100 | BOM    | 34 bahan + 22 hasil, untuk uji pagination             |
| 101 | Manual | Versi manual data panjang                             |

Mode ini otomatis dinonaktifkan bila `VERCEL_ENV=production`, agar data contoh tidak pernah
tampil di production.

## Konfigurasi environment

| Variable                      | Wajib | Keterangan                                                  |
| ----------------------------- | :---: | ----------------------------------------------------------- |
| `BEE_CLIENT_ID`               |  ya   | Client ID Beecloud 3.0                                          |
| `BEE_CLIENT_SECRET`           |  ya   | Client Secret Beecloud 3.0                                      |
| `BEE_UUID`                    |  ya   | UUID Beecloud 3.0                                               |
| `BEE_LOGIN_CLIENT_ID_FIELD`   | tidak | Nama field payload login (default `client_id`)              |
| `BEE_LOGIN_CLIENT_SECRET_FIELD` | tidak | Nama field payload login (default `client_secret`)        |
| `BEE_LOGIN_UUID_FIELD`        | tidak | Nama field payload login (default `uuid`)                   |
| `BEE_MOCK`                    | tidak | `true` untuk data contoh di lokal (tidak aktif di production) |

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

Identitas bisa diisi langsung dari aplikasi lewat panel **Identitas dokumen** di bawah form
pencarian. Nilainya menimpa default dan tersimpan di browser pengguna, jadi PDF berikutnya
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
template PDF menampilkan kotak placeholder "Logo". Tombol **Hapus data** pada panel identitas
mengembalikan semuanya ke nilai bawaan ini.

## Deployment ke Vercel

1. Hubungkan repository ke Vercel.
2. Framework terdeteksi sebagai **Vite**; build command `npm run build`, output `dist`.
3. Tambahkan environment variable `BEE_CLIENT_ID`, `BEE_CLIENT_SECRET`, dan `BEE_UUID` untuk
   environment Production (dan Preview bila diperlukan).
4. Deploy. Endpoint production: `GET /api/spk?type=bom|manual&id={angka}`.

`vercel.json` sudah menyetel framework, build command, dan output directory.

## API internal

`GET /api/spk?type={bom|manual}&id={angka}`

| Status | Arti                                                       |
| ------ | ---------------------------------------------------------- |
| 200    | Objek SPK hasil mapping                                    |
| 400    | Parameter `type`/`id` tidak valid                          |
| 404    | ID tidak ditemukan di Beecloud 3.0                             |
| 502    | Login / pemanggilan Beecloud 3.0 gagal                         |
| 500    | Kesalahan server                                           |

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
      "nama": "Nasi Telur - Barang Hasil Produksi",
      "qty": 2,
      "satuan": "PORSI",
      "gudang": "Gudang",
      "ket": "Utama"
    }
  ]
}
```

Response ini **tidak** memuat `cost`, `created_by`, `reserved_*`, ID internal, atau audit data
lainnya.

## Pengujian

```bash
npm test
```

Test mencakup konversi tanggal Asia/Jakarta, pemetaan BOM, field Manual yang `null`, pembersihan
field internal, serta validasi parameter endpoint.

Pengujian manual yang disarankan:

- BOM ID valid → semua info tampil.
- Manual ID valid → field `null` tidak tampil, tidak ada teks "null".
- ID tidak ditemukan → pesan error jelas, aplikasi tetap stabil.
- Data panjang (mode mock ID 100) → header tabel berulang, tanda tangan tidak terpotong,
  footer "Halaman x dari y".
- Unduh PDF → nama file `SPK-{trxno}.pdf` dan isi sama dengan preview.

## Catatan keamanan

- `Client ID`, `Client Secret`, `UUID`, dan `access_token` hanya dibaca di server.
- Browser hanya menerima objek SPK hasil mapping.
- Pesan error ke pengguna tidak memuat detail internal; detail teknis hanya dicatat di log server.
- `.env` dan `.env.local` sudah masuk `.gitignore`.
- Karena aplikasi publik, pertimbangkan rate limit di Vercel Firewall untuk mencegah penyalahgunaan.

## Catatan implementasi PDF

- Halaman dibuat eksplisit agar header tabel dapat diulang tepat saat tabel berlanjut.
- Estimasi tinggi baris memakai simulasi word-wrap; layout final tetap dihitung oleh react-pdf.
- Tanda tangan ditempatkan di bagian bawah halaman terakhir menggunakan spacer fleksibel.
- Footer hanya menampilkan "Halaman x dari y" bila dokumen lebih dari satu halaman.
- Font Inter didaftarkan dari file WOFF lokal di `public/fonts`.

## Hal yang masih perlu diverifikasi dengan kredensial asli

1. Nama field payload login Beecloud 3.0 (gunakan `BEE_LOGIN_*_FIELD` bila berbeda).
2. Bentuk response login, terutama keberadaan masa berlaku token.
3. Bentuk response Beecloud 3.0 saat ID tidak ditemukan.

Penanganan default sudah tersedia: `status: false` atau HTTP 404 dianggap tidak ditemukan, dan
HTTP 401 memicu login ulang sekali.

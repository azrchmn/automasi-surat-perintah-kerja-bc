# PRD Update Sistem v1.0 — Website Generator PDF Surat Perintah Kerja (SPK)

|                        |                                                               |
| ---------------------- | ------------------------------------------------------------- |
| **Versi**              | 1.0                                                           |
| **Tanggal**            | 13 Desember 2026                                              |
| **Status**             | Diimplementasikan; siap produksi                              |
| **Sumber data**        | Beecloud 3.0 Open API                                         |
| **Dokumen dasar**      | `prd.md` v0.3 (11 Desember 2026)                              |
| **Layout SPK**         | 4 layout: 3 A4 potret + 1 A5 lanskap                          |
| **Referensi desain**   | Gambar layout di `layout_spk/`                                |

**Perubahan dari v0.3:**

1. Layout SPK tidak lagi tunggal A4. Pengguna dapat memilih **4 layout** yang dikelompokkan
   per ukuran kertas: 3 layout A4 potret dan 1 layout A5 lanskap, termasuk pilihan **tanpa
   warna** (Formal Grid).
2. Ukuran halaman PDF mengikuti layout aktif; pilihan layout disimpan di browser dan terpisah
   dari identitas dokumen.
3. Kolom **PID** ditambahkan pada tabel bahan baku dan hasil produksi di semua layout.
4. Identitas kop surat dan nama tanda tangan dapat diisi dari aplikasi (**panel Identitas
   dokumen**) dan disimpan di browser, tanpa mengubah kode.
5. Panel **Authorization** untuk membaca/menulis kredensial Beecloud 3.0 pada `.env.local`
   saat pengembangan lokal.
6. **Mode data contoh** (`BEE_MOCK`) untuk pengujian tanpa kredensial asli.
7. Mesin pagination bersama dengan parameter per layout; layout A5 dirancang **tanpa logo**
   dengan kontak perusahaan satu baris dan mampu memuat data contoh dalam **tepat 1 halaman**.
8. Perbaikan tata letak responsif: jarak antarpanele di desktop dan urutan panel di mobile.

---

## 1. Ringkasan

Aplikasi web untuk membuat dokumen **Surat Perintah Kerja (SPK)** dalam format PDF secara
otomatis. Pengguna memilih jenis produksi (**BOM** atau **Manual**), memasukkan **ID produksi**,
memilih **layout surat**, lalu sistem mengambil data dari Beecloud 3.0, memetakannya ke template
SPK, menampilkan **pratinjau**, dan memungkinkan pengguna **mengunduh PDF**. Aplikasi dapat
diakses siapa saja tanpa login.

Sejak v1.0, aplikasi menyediakan empat pilihan layout (tiga A4 potret dan satu A5 lanskap),
identitas kop surat yang dapat diubah dari antarmuka, serta panel Authorization untuk kebutuhan
pengembangan lokal.

## 2. Latar Belakang & Masalah

- Data produksi sudah ada di Beecloud, tetapi pembuatan SPK masih (diasumsikan) manual:
  menyalin data satu per satu ke dokumen.
- Penyalinan manual rawan salah ketik dan memakan waktu.
- Format SPK perlu seragam di setiap pembuatan.
- Kebutuhan lapangan berbeda-beda: sebagian tim memerlukan SPK A4 untuk arsip, sebagian
  memerlukan A5 ringkas untuk catatan produksi harian.
- Identitas perusahaan (nama, alamat, telepon, email, logo) belum tersedia saat pengembangan
  awal, sehingga perlu dapat diisi tanpa mengubah kode.

## 3. Tujuan & Non-Tujuan

### Tujuan

1. SPK dapat dibuat dari ID produksi Beecloud dalam waktu singkat (target: kurang dari 30 detik
   dari input ID sampai PDF terunduh).
2. Data pada SPK sesuai dengan Beecloud tanpa input ulang.
3. Kredensial dan access token Beecloud tidak pernah terekspos ke browser.
4. Access token diperbarui otomatis tanpa intervensi manual.
5. Pengguna dapat memilih layout SPK sesuai kebutuhan (A4 potret atau A5 lanskap), termasuk
   varian tanpa warna.
6. Pilihan layout tersimpan sehingga konsisten antar sesi tanpa mengubah identitas dokumen.
7. Identitas kop surat dan nama tanda tangan dapat dilengkapi dari aplikasi dan tersimpan lokal.
8. Aplikasi dapat di-deploy ke Vercel.

### Non-Tujuan (versi 1)

- Mengedit atau menulis data kembali ke Beecloud (hanya membaca).
- Menyimpan riwayat SPK atau memakai database sendiri.
- Login / manajemen pengguna.
- Tombol cetak langsung (cukup unduh PDF).
- Tanda tangan digital / alur persetujuan.
- Pembuatan SPK massal dari banyak ID sekaligus.
- Sinkronisasi identitas perusahaan antar perangkat (data identitas hanya tersimpan di browser).

## 4. Pengguna

| Peran                    | Kebutuhan                                                                                       |
| ------------------------ | ----------------------------------------------------------------------------------------------- |
| **Pengguna umum**        | Memilih jenis produksi, memasukkan ID, memilih layout, memeriksa pratinjau, mengunduh SPK. Akses terbuka, tanpa login. |
| **Operator dokumen**     | Mengisi identitas kop surat dan nama "Diperiksa oleh"/"Disetujui oleh" agar PDF siap cetak.     |
| **Administrator sistem** | Membuat API credentials di Beecloud dan mengisinya ke environment variable di Vercel.           |
| **Developer lokal**      | Mengisi kredensial lewat panel Authorization atau memakai mode data contoh tanpa kredensial.    |

## 5. Alur Pengguna

1. Pengguna membuka aplikasi.
2. Memilih jenis produksi: **BOM** atau **Manual**.
3. Memasukkan **ID** produksi lalu menekan **Tampilkan**.
4. Sistem menampilkan _loading_, lalu data dipetakan ke template SPK.
5. Pengguna memilih **layout surat** pada panel **Layout Dokumen**. Pratinjau langsung berubah
   dan ukuran halaman mengikuti layout (A4 potret atau A5 lanskap).
6. Bila perlu, pengguna melengkapi **Identitas dokumen** (nama perusahaan, alamat, telepon,
   email, logo, nama pemeriksa/penyetuju). Perubahan langsung terlihat pada pratinjau.
7. Pengguna memeriksa **pratinjau** SPK.
8. Pengguna menekan **Unduh PDF**.
9. Bila ID tidak ditemukan atau terjadi error, sistem menampilkan pesan yang jelas dan pengguna
   dapat mencoba lagi.

**Alur pengembangan lokal (opsional):**

1. Pengguna menekan tombol **Authorization** di header.
2. Mengisi Client ID, Client Secret, dan UUID, lalu menekan **Simpan**.
3. Sistem menulis nilai ke `.env.local` dan menampilkan konfirmasi keberhasilan.
4. Alternatif tanpa kredensial: aktifkan `BEE_MOCK=true` dan gunakan ID contoh.

## 6. Kebutuhan Fungsional

| ID    | Kebutuhan                                                                                                                  | Prioritas     |
| ----- | -------------------------------------------------------------------------------------------------------------------------- | ------------- |
| FR-01 | Pengguna dapat memilih jenis produksi (BOM / Manual)                                                                       | Wajib         |
| FR-02 | Input ID divalidasi (tidak kosong, hanya angka)                                                                            | Wajib         |
| FR-03 | Sistem mengambil data dari endpoint Beecloud sesuai jenis produksi                                                         | Wajib         |
| FR-04 | Sistem memetakan response JSON ke field template SPK (bagian 11.2)                                                         | Wajib         |
| FR-05 | Sistem menampilkan pratinjau SPK sebelum diunduh                                                                           | Wajib         |
| FR-06 | Pengguna dapat mengunduh SPK sebagai PDF                                                                                   | Wajib         |
| FR-07 | Nama file PDF otomatis: `SPK-{trxno}.pdf` (mis. `SPK-PD00001003.pdf`)                                                      | Wajib         |
| FR-08 | Status _loading_ dan pesan error yang jelas (ID tidak ditemukan, Beecloud bermasalah, jaringan bermasalah)                 | Wajib         |
| FR-09 | Bila data panjang, PDF berlanjut ke halaman berikutnya; header tabel diulang di tiap halaman; blok tanda tangan tidak terpotong | Wajib         |
| FR-10 | Aplikasi dapat diakses tanpa login                                                                                         | Wajib         |
| FR-11 | Access token Beecloud diperbarui otomatis (bagian 9.2)                                                                     | Wajib         |
| FR-12 | Field kosong (`null` / string kosong) tampil sebagai "-" atau disembunyikan, tidak pernah tampil sebagai teks "null"        | Wajib         |
| FR-13 | Nomor halaman "Halaman x dari y" di footer bila SPK lebih dari satu halaman                                                | Sebaiknya ada |
| FR-14 | Pengguna dapat memilih layout SPK yang dikelompokkan per ukuran kertas (A4 / A5)                                           | Wajib         |
| FR-15 | Tersedia 4 layout: Klasik Navy, Formal Grid (tanpa warna), Modern Biru (A4), dan Monospace Kompak (A5)                     | Wajib         |
| FR-16 | Ukuran halaman PDF mengikuti layout aktif (A4 potret 595,28 × 841,89 pt; A5 lanskap 595,28 × 419,53 pt)                    | Wajib         |
| FR-17 | Pilihan layout tersimpan di browser dan tetap sama setelah halaman dimuat ulang                                            | Wajib         |
| FR-18 | Preferensi layout disimpan terpisah dari identitas dokumen, sehingga menghapus identitas tidak mengubah layout             | Wajib         |
| FR-19 | Setiap layout menampilkan kolom **PID** pada tabel bahan baku dan hasil produksi                                           | Wajib         |
| FR-20 | Pengguna dapat mengisi identitas perusahaan (nama, alamat, telepon, email) dan logo; data tersimpan di browser             | Wajib         |
| FR-21 | Pengguna dapat mengisi nama "Diperiksa oleh" dan "Disetujui oleh" untuk blok tanda tangan                                  | Wajib         |
| FR-22 | Panel Authorization membaca/menulis `.env.local` dan hanya mengizinkan perubahan pada server pengembangan lokal             | Wajib         |
| FR-23 | Mode data contoh (`BEE_MOCK`) menyediakan data uji tanpa kredensial dan tidak aktif di production                            | Wajib         |
| FR-24 | Layout A5 tidak menampilkan logo; nama perusahaan dan kontak (alamat · telepon · email) berada pada satu baris              | Wajib         |
| FR-25 | Layout A5 memuat data contoh (2 bahan baku + 1 hasil produksi) dalam tepat 1 halaman                                        | Wajib         |
| FR-26 | Tata letak aplikasi responsif: desktop dua kolom dengan jarak konsisten, mobile berurutan Parameter → Layout → Identitas → Pratinjau | Wajib         |
| FR-27 | Setelah kredensial Authorization disimpan, panel menampilkan konfirmasi keberhasilan dan dapat ditutup tanpa kehilangan data | Sebaiknya ada |
| FR-28 | Data master dari API yang kosong ditampilkan sebagai "-" pada semua field dokumen                                           | Wajib         |

## 7. Kebutuhan Non-Fungsional

**Keamanan**

- `Client ID`, `Client Secret`, `UUID`, dan `access_token` hanya ada di server (environment
  variable / memori fungsi), tidak pernah dikirim ke browser.
- Semua pemanggilan Beecloud dilakukan dari backend.
- Parameter `id` dan `type` divalidasi di backend sebelum membentuk URL.
- Karena aplikasi publik, backend **hanya mengembalikan field yang dibutuhkan SPK** (hasil
  mapping), bukan JSON mentah Beecloud. `cost`, `created_by`, `reserved_*`, dan ID internal tidak
  ikut dikirim.
- Error ke browser tidak membocorkan detail internal.
- Panel Authorization hanya dapat menulis kredensial pada server pengembangan lokal; di
  deployment panel bersifat baca-saja.
- Identitas perusahaan, logo, dan nama tanda tangan hanya disimpan di `localStorage` browser dan
  tidak pernah dikirim ke server.

**Performa**

- Pratinjau muncul di bawah 5 detik pada jaringan normal.
- Token di-_cache_ di memori fungsi agar tidak login di setiap request.
- Perpindahan layout tidak memicu request API baru; hanya merender ulang dokumen dari data yang
  sudah ada.
- Thumbnail layout dimuat statis dari `public/layouts` agar panel pemilih tetap ringan.

**Kompatibilitas & tampilan**

- Browser modern (Chrome, Edge, Firefox, Safari versi terbaru); form tetap dapat dipakai di
  mobile.
- Layout PDF A4 dan A5 menggunakan ukuran halaman yang eksplisit sehingga hasil unduhan sama
  dengan pratinjau.
- Tata letak aplikasi responsif: dua kolom di desktop, satu kolom di mobile.

**Ketahanan data lokal**

- `localStorage` yang penuh atau diblokir tidak membuat aplikasi berhenti; aplikasi tetap
  berjalan dengan data di memori untuk sesi tersebut.
- Logo dibatasi 500 KB dan hanya menerima PNG/JPG.

## 8. Arsitektur & Tech Stack

| Lapisan  | Teknologi                                                                        |
| -------- | -------------------------------------------------------------------------------- |
| Frontend | React + Vite (JavaScript) + Tailwind CSS                                         |
| Backend  | Vercel Serverless Functions (Node.js) di folder `/api`                           |
| PDF      | `@react-pdf/renderer` (`PDFViewer` untuk pratinjau, `PDFDownloadLink` untuk unduh) |
| Font PDF | Inter untuk A4 (lokal di `public/fonts`), Courier untuk A5                       |
| Hosting  | Vercel                                                                           |

**Catatan keputusan:** backend awalnya direncanakan memakai PHP dasar sebagai proxy. Karena
Vercel tidak mendukung PHP secara native, backend memakai Vercel Serverless Functions (Node.js)
dengan peran yang sama. Bila PHP tetap dikehendaki, backend perlu di-hosting terpisah dan CORS
diatur manual.

### Diagram alur

```
Browser (React)
   │  GET /api/spk?type=bom|manual&id=24
   ▼
Vercel Function (/api/spk.js)
   │  1. Ambil token dari cache (atau login bila kosong / hampir habis)
   │  2. GET /v1/produksi/mfg/{type}/view/{id}  (Bearer token)
   │  3. Bila 401 → login ulang sekali → ulangi request
   │  4. mapSpk(): JSON Beecloud → objek SPK ringkas (termasuk pid)
   ▼
Browser: pilih layout → Pratinjau (PDFViewer) → Unduh PDF
```

**Pemisahan tanggung jawab layout:**

```
src/config/layouts.js            → daftar layout, ukuran halaman, pengelompokan A4/A5
src/components/SpkDocument.jsx   → dispatcher: layout aktif → modul layout + jumlah halaman
src/components/spk/layout*.jsx   → gaya visual & kolom tabel per layout
src/components/spk/pdfUtils.js   → format nilai, estimasi tinggi, mesin pagination bersama
```

## 9. Integrasi Beecloud API

### 9.1 Kredensial

Dibuat administrator lewat dashboard Beecloud: Client ID, Client Secret, UUID. Untuk pengembangan
lokal, kredensial dapat diisi melalui panel Authorization (menulis `.env.local`) atau environment
variable.

### 9.2 Autentikasi & Pembaruan Token Otomatis

- **Endpoint:** `POST https://apibc.bee.id/v1/auth/openapi/login`
- **Body (JSON):** Client ID, Client Secret, UUID _(nama field persis mengikuti dokumentasi
  Beecloud; dapat disesuaikan lewat `BEE_LOGIN_*_FIELD`)_
- **Response sukses:** JSON berisi `access_token`

**Strategi refresh:** timer/interval (`setInterval`) tidak cocok untuk Vercel Serverless karena
fungsi hanya hidup saat ada request. Sebagai gantinya dipakai pembaruan _on-demand_:

1. Token dan waktu kedaluwarsanya disimpan di variabel modul (cache memori fungsi).
2. Bila token belum ada, atau sudah/hampir kedaluwarsa (jika response login menyertakan masa
   berlaku), lakukan login ulang.
3. Bila Beecloud membalas **HTTP 401**, hapus cache, login ulang **satu kali**, lalu ulangi
   request.
4. Bila login ulang tetap gagal, kembalikan error 502 ke browser.

### 9.3 Pengambilan Data

| Jenis           | Endpoint                                                    |
| --------------- | ----------------------------------------------------------- |
| Produksi BOM    | `GET https://apibc.bee.id/v1/produksi/mfg/bom/view/{id}`    |
| Produksi Manual | `GET https://apibc.bee.id/v1/produksi/mfg/manual/view/{id}` |

**Header:** `Authorization: Bearer {access_token}`

### 9.4 Struktur Response (ringkas)

```
{ status, message, data: {
    mfg:    { ...header produksi... },
    detail: { mfgmd: [ ...bahan baku... ],
              mfgpd: [ ...hasil produksi... ] } } }
```

Struktur BOM dan Manual **identik**; pada Manual, `bom_id`, `bp_id`, `branch_id`, dan `emp_id`
bernilai `null`.

### 9.5 Penanganan Error (default)

| Kondisi dari Beecloud         | Tindakan backend                   | Pesan ke pengguna                                      |
| ----------------------------- | ---------------------------------- | ------------------------------------------------------ |
| HTTP 401                      | Login ulang sekali, ulangi request | (transparan)                                           |
| HTTP 404 atau `status: false` | Kembalikan 404                     | "Data produksi dengan ID tersebut tidak ditemukan."    |
| Login gagal / timeout / 5xx   | Kembalikan 502                     | "Layanan Beecloud sedang bermasalah. Coba lagi nanti." |

Bentuk response error Beecloud yang sebenarnya diverifikasi saat pengujian; penanganan di atas
bersifat umum sehingga tetap berlaku.

### 9.6 Mode Data Contoh (`BEE_MOCK`)

Untuk pengembangan tanpa kredensial asli, `BEE_MOCK=true` mengaktifkan data contoh di
`api/_lib/mock.js`. Mode ini otomatis dinonaktifkan bila `VERCEL_ENV=production`.

| ID  | Jenis  | Keterangan                                            |
| --- | ------ | ----------------------------------------------------- |
| 24  | BOM    | Data contoh PRD (tanggal 11 Desember 2026)             |
| 25  | Manual | Field BOM/customer/cabang/PIC bernilai `null`         |
| 100 | BOM    | 34 bahan + 22 hasil, untuk uji pagination             |
| 101 | Manual | Versi manual data panjang                             |

### 9.7 Panel Authorization (lokal)

- Endpoint `GET/PUT /api/credentials` membaca dan menulis `.env.local`.
- Hanya aktif pada server pengembangan lokal (`npm run dev`); di deployment panel baca-saja.
- Penulisan mempertahankan komentar dan baris lain pada `.env.local`.
- Setelah penyimpanan, panel menampilkan konfirmasi keberhasilan; menekan **OK** menutup panel.
- Tombol **Muat ulang** memuat ulang nilai terbaru bila file diubah manual.

## 10. Spesifikasi API Internal

### `GET /api/spk?type={bom|manual}&id={angka}`

| Status | Arti                                  |
| ------ | ------------------------------------- |
| 200    | Objek SPK hasil mapping (bagian 11.3) |
| 400    | Parameter tidak valid                 |
| 404    | ID tidak ditemukan di Beecloud        |
| 502    | Login / pemanggilan Beecloud gagal    |
| 500    | Kesalahan server                      |

### `GET /api/credentials` dan `PUT /api/credentials`

| Status | Arti                                                        |
| ------ | ----------------------------------------------------------- |
| 200    | Data kredensial (nilai disamarkan) / penyimpanan berhasil   |
| 403    | Bukan server pengembangan lokal (panel baca-saja)           |
| 400    | Payload tidak valid                                         |
| 500    | Gagal membaca/menulis `.env.local`                          |

## 11. Template & Mapping Data SPK

### 11.1 Layout

Empat layout tersedia dan dikelompokkan berdasarkan ukuran kertas. Referensi visual tersimpan di
`layout_spk/` dan thumbnail di `public/layouts/`.

| ID           | Nama              | Ukuran | Orientasi | Karakter visual                              |
| ------------ | ----------------- | ------ | --------- | -------------------------------------------- |
| `a4-classic` | Klasik Navy       | A4     | Potret    | Kop bergaris navy dengan tabel berwarna      |
| `a4-grid`    | Formal Grid       | A4     | Potret    | Tabel bergaris hitam, **tanpa warna**        |
| `a4-modern`  | Modern Biru       | A4     | Potret    | Aksen biru muda dengan kartu informasi       |
| `a5-compact` | Monospace Kompak  | A5     | Lanskap   | Huruf mesin tik, ringkas untuk A5 lanskap    |

**Ukuran halaman PDF:**

| Ukuran | Orientasi | Lebar × Tinggi (pt) |
| ------ | --------- | ------------------- |
| A4     | Potret    | 595,28 × 841,89     |
| A5     | Lanskap   | 595,28 × 419,53     |

**Urutan blok dari atas ke bawah (berlaku untuk semua layout):**

1. **Kop surat:** logo perusahaan dan identitas (nama, alamat, telepon, email), diikuti garis
   pemisah. Layout A5 **tidak memakai logo**; nama perusahaan diikuti kontak pada satu baris.
2. **Judul:** "SURAT PERINTAH KERJA", di bawahnya "No. {trxno}"; di kanan label "PRODUKSI BOM"
   atau "PRODUKSI MANUAL".
3. **Info umum:** grid dua kolom label–nilai: Tanggal, No. Referensi, Gudang, Cabang, Customer,
   PIC, dan BOM (selebar penuh). Field `null` pada jenis Manual disembunyikan.
4. **BAHAN BAKU:** tabel 8 kolom: No, Kode, PID, Nama Bahan, Qty, Satuan, Gudang, Keterangan.
5. **HASIL PRODUKSI:** tabel 8 kolom dengan susunan sama; kolom Keterangan memuat "Utama" bila
   `ismainprd` bernilai true.
6. **Keterangan** dan **Catatan:** dua kotak bersisian.
7. **Tanda tangan:** tiga kolom (Dibuat oleh, Diperiksa oleh, Disetujui oleh), menempel di bagian
   bawah halaman terakhir. Nama pada "Dibuat oleh" diisi `created_by_name`; "Diperiksa oleh" dan
   "Disetujui oleh" diisi dari panel Identitas dokumen bila tersedia.
8. **Footer:** "Dokumen ini dibuat otomatis dari data Beecloud." (+ nomor halaman bila lebih dari
   satu halaman).

**Kekhususan layout A5 (Monospace Kompak):**

- Orientasi lanskap agar tabel dan kolom tanda tangan tetap terbaca.
- Tanpa logo sama sekali, sesuai desain referensi.
- Nama perusahaan dan kontak (alamat · telepon · email) berada pada **satu baris** untuk menghemat
  tinggi; blok judul diberi `flexShrink: 0` dan blok perusahaan `flexShrink: 1` agar tidak
  bertumpuk.
- Font monospace (Courier) untuk kolom tabel.
- Data contoh (2 bahan baku + 1 hasil produksi) dirender dalam **tepat 1 halaman**; data panjang
  tetap berlanjut ke halaman berikutnya dengan header tabel berulang.
- Parameter pagination A5: `firstHeaderHeight 136`, `continuationHeaderHeight 34`,
  `sectionGap 12`, `sectionHeaderHeight 34`, `rowBaseHeight 6,6`, `rowLineHeight 10,2`,
  `tailHeight 84`, `safety 4`.

**Kekhususan layout A4:**

- Potret dengan margin ±12 mm.
- Font Inter dari `public/fonts`, cadangan Helvetica.
- Klasik Navy memakai aksen biru tua `#1F3A5F`; Formal Grid memakai garis hitam tanpa warna;
  Modern Biru memakai aksen biru muda dan kartu informasi.
- Parameter pagination masing-masing layout diatur di modul layout dan tetap memakai mesin
  pagination bersama di `pdfUtils.js`.

**Pemilihan layout:**

- Panel **Layout Dokumen** menampilkan pilihan per ukuran kertas (A4/A5) beserta thumbnail.
- Pilihan disimpan di `localStorage` dengan kunci `spk-layout-v1`.
- Pilihan layout terpisah dari identitas dokumen (`spk-document-details-v1`), sehingga menghapus
  identitas tidak mengubah layout.

### 11.2 Mapping field

**Header (`data.mfg`)**

| Field di SPK   | Sumber JSON                    | Catatan                                           |
| -------------- | ------------------------------ | ------------------------------------------------- |
| Nomor SPK      | `trxno`                        | mis. `PD00001003`                                 |
| Tanggal        | `trxdate`                      | **Konversi ke zona Asia/Jakarta** (lihat catatan) |
| No. Referensi  | `xrefno`                       | Kosong → "-"                                      |
| Jenis Produksi | parameter `type`               | "PRODUKSI BOM" / "PRODUKSI MANUAL"                |
| Gudang         | `wh_id.label`                  | Kosong → "-"                                      |
| BOM            | `bom_id.code` + `bom_id.label` | Hanya BOM                                         |
| Customer       | `bp_id.code` + `bp_id.label`   | `null` → disembunyikan                            |
| Cabang         | `branch_id.label`              | `null` → disembunyikan                            |
| PIC            | `emp_id.label`                 | `null` → disembunyikan                            |
| Keterangan     | `note`                         | `null` → "-"                                      |
| Catatan        | `note_emp`                     | Kosong → "-"                                      |
| Dibuat oleh    | `created_by_name`              | Kosong → "-"                                      |

> **Zona waktu:** `trxdate` bernilai `2026-12-10T17:00:00Z` (UTC) = **11 Desember 2026, 00:00
> WIB**. Memotong string langsung menghasilkan tanggal salah satu hari. Format tanggal wajib
> memakai `timeZone: 'Asia/Jakarta'`.

**Tabel Bahan Baku (`data.detail.mfgmd[]`)**

| Kolom SPK  | Sumber JSON     | Catatan            |
| ---------- | --------------- | ------------------ |
| No         | `dno`           | Fallback ke urutan |
| Kode       | `item_id.code`  | Kosong → "-"       |
| **PID**    | `pid`           | Kosong → "-"       |
| Nama Bahan | `item_id.label` | Kosong → "-"       |
| Qty        | `qty`           | Format angka id-ID |
| Satuan     | `unit.label`    | Kosong → "-"       |
| Gudang     | `wh_id.label`   | Fallback gudang header, lalu "-" |
| Keterangan | `dnote`         | Kosong → "-"       |

**Tabel Hasil Produksi (`data.detail.mfgpd[]`)**

| Kolom SPK   | Sumber JSON                              | Catatan            |
| ----------- | ---------------------------------------- | ------------------ |
| No          | `dno`                                    | Fallback ke urutan |
| Kode        | `item_id.code`                           | Kosong → "-"       |
| **PID**     | `pid`                                    | Kosong → "-"       |
| Nama Barang | `item_id.label`                          | Kosong → "-"       |
| Qty         | `qty`                                    | Format angka id-ID |
| Satuan      | `unit.label`                             | Kosong → "-"       |
| Gudang      | `wh_id.label`                            | Fallback gudang header, lalu "-" |
| Keterangan  | `dnote`; "Utama" bila `ismainprd` = true |                    |

**Tidak ditampilkan di SPK:** `cost`, `stdcost`, `conv`, `qtyx`, `stdqty`, `stdunit`,
`percentage`, `acc_wip`, `status`, `isdraft`, `reserved_*`, ID internal, dan data audit selain
`created_by_name`.

### 11.3 Objek hasil mapping (kontrak backend → frontend)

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

### 11.4 Identitas dokumen (disimpan lokal)

| Field            | Keterangan                                                        |
| ---------------- | ----------------------------------------------------------------- |
| `companyName`    | Nama perusahaan pada kop; menimpa default `src/config/company.js` |
| `companyAddress` | Alamat perusahaan                                                 |
| `companyPhone`   | Telepon perusahaan                                                |
| `companyEmail`   | Email perusahaan                                                  |
| `companyLogo`    | Data URL PNG/JPG, maks. 500 KB                                    |
| `checkedBy`      | Nama pada kolom "Diperiksa oleh"                                  |
| `approvedBy`     | Nama pada kolom "Disetujui oleh"                                  |

- Disimpan di `localStorage` dengan kunci `spk-document-details-v1`.
- Bila seluruh field perusahaan kosong, kop memakai nilai bawaan `src/config/company.js`
  (termasuk placeholder).
- Tombol **Hapus data** mengembalikan semuanya ke nilai bawaan.
- Data tidak pernah dikirim ke server.

## 12. Struktur Proyek

```
.
├── api/
│   ├── spk.js                  # validasi + handler HTTP
│   ├── credentials.js          # baca/tulis .env.local (lokal)
│   └── _lib/
│       ├── beecloud.js         # login, cache token, retry 401
│       ├── credentials.js      # util baca/tulis kredensial
│       ├── mapSpk.js           # JSON Beecloud 3.0 → objek SPK ringkas (termasuk pid)
│       └── mock.js             # data contoh (hanya mode BEE_MOCK)
├── public/
│   ├── logo.png                # placeholder logo perusahaan
│   ├── layouts/                # thumbnail pilihan layout (A4 & A5)
│   └── fonts/                  # font Inter untuk PDF
├── layout_spk/                 # gambar desain referensi layout
├── src/
│   ├── App.jsx
│   ├── components/
│   │   ├── AuthSettings.jsx     # panel Authorization
│   │   ├── DocumentSettings.jsx # form identitas kop & tanda tangan
│   │   ├── LayoutSettings.jsx   # pemilih layout per ukuran kertas
│   │   ├── SearchForm.jsx
│   │   ├── SpkDocument.jsx      # dispatcher layout PDF + jumlah halaman
│   │   ├── SpkPreview.jsx       # PDFViewer + tombol unduh
│   │   └── spk/
│   │       ├── pdfUtils.js             # helper format & mesin pagination
│   │       ├── layoutClassicNavy.jsx   # A4 Klasik Navy
│   │       ├── layoutFormalGrid.jsx    # A4 Formal Grid
│   │       ├── layoutModernBlue.jsx    # A4 Modern Biru
│   │       └── layoutCompactMonospace.jsx # A5 lanskap Monospace Kompak
│   ├── config/
│   │   ├── company.js          # identitas kop surat bawaan
│   │   └── layouts.js          # daftar layout & ukuran halaman
│   ├── hooks/useDebouncedValue.js
│   ├── lib/
│   │   ├── documentDetails.js  # muat/simpan identitas di localStorage
│   │   └── layoutPreference.js # muat/simpan layout aktif di localStorage
│   └── main.jsx
├── tests/
│   ├── credentials.test.mjs
│   ├── documentDetails.test.mjs
│   └── mapSpk.test.mjs
├── .env.example
├── vercel.json
├── prd.md
├── prd-update-sistem-v1.0.md
└── package.json
```

Identitas kop surat bawaan disimpan di `src/config/company.js` agar mudah diganti tanpa menyentuh
template. Nilai yang diisi pengguna di panel Identitas dokumen menimpa default tersebut.

## 13. Konfigurasi & Deployment

| Environment variable            | Wajib | Keterangan                                                      |
| ------------------------------- | :---: | --------------------------------------------------------------- |
| `BEE_CLIENT_ID`                 |  ya   | Client ID Beecloud 3.0                                          |
| `BEE_CLIENT_SECRET`             |  ya   | Client Secret Beecloud 3.0                                      |
| `BEE_UUID`                      |  ya   | UUID Beecloud 3.0                                               |
| `BEE_LOGIN_CLIENT_ID_FIELD`     | tidak | Nama field payload login (default `client_id`)                  |
| `BEE_LOGIN_CLIENT_SECRET_FIELD` | tidak | Nama field payload login (default `client_secret`)              |
| `BEE_LOGIN_UUID_FIELD`          | tidak | Nama field payload login (default `uuid`)                       |
| `BEE_MOCK`                      | tidak | `true` untuk data contoh di lokal (tidak aktif di production)   |

> Tiga variable `BEE_LOGIN_*_FIELD` disediakan karena nama field payload login Beecloud 3.0 perlu
> diverifikasi saat pengujian dengan kredensial asli. Default mengikuti penamaan snake_case.

- Pengembangan lokal: `npm run dev` (Vite sudah menyediakan adapter `/api/spk`), atau
  `vercel dev`.
- Panel Authorization menulis ke `.env.local` dan hanya aktif di server pengembangan lokal.
- Deployment: hubungkan repository ke Vercel; build command `npm run build`, output directory
  `dist`. Tambahkan environment variable untuk environment Production (dan Preview bila perlu).
- `dist/` adalah hasil build dan tidak di-commit.

## 14. Kriteria Penerimaan

- [ ] BOM + ID valid menampilkan pratinjau sesuai layout, dengan data sesuai Beecloud (BOM,
      customer, cabang, PIC tampil).
- [ ] Manual + ID valid menampilkan pratinjau; bagian yang `null` tidak muncul dan tidak ada teks
      "null".
- [ ] Tanggal benar (ID 24 → 11 Desember 2026, bukan 10).
- [ ] ID tidak ada menampilkan pesan error yang jelas, tanpa aplikasi _crash_.
- [ ] **Unduh PDF** menghasilkan `SPK-{trxno}.pdf` dengan isi identik dengan pratinjau.
- [ ] Data panjang membuat PDF berlanjut ke halaman berikutnya: header tabel berulang, tanda
      tangan tidak terpotong.
- [ ] Saat token tidak valid (disimulasikan), request tetap berhasil karena login ulang otomatis.
- [ ] Client Secret dan access token tidak muncul di kode frontend, tab Network browser, maupun
      repository.
- [ ] Response `/api/spk` tidak memuat `cost`, `created_by`, atau `reserved_*`.
- [ ] Aplikasi berjalan di Vercel production tanpa error CORS.
- [ ] Panel **Layout Dokumen** menampilkan 3 layout A4 dan 1 layout A5, lengkap dengan thumbnail.
- [ ] Memilih layout A4 menghasilkan halaman A4 potret; memilih A5 menghasilkan A5 lanskap.
- [ ] Pilihan layout tetap tersimpan setelah halaman dimuat ulang.
- [ ] Menghapus identitas dokumen tidak mengubah layout yang dipilih.
- [ ] Semua layout menampilkan kolom **PID** pada tabel bahan baku dan hasil produksi, dengan "-"
      bila kosong.
- [ ] Layout A5 tidak menampilkan logo dan kontak perusahaan berada pada satu baris.
- [ ] Layout A5 dengan data contoh (2 bahan baku + 1 hasil produksi) dirender tepat 1 halaman.
- [ ] Data panjang pada A5 tetap berlanjut ke halaman berikutnya dengan header tabel berulang.
- [ ] Identitas perusahaan dan logo yang diisi pengguna muncul di pratinjau dan PDF, tersimpan
      setelah reload, dan tidak dikirim ke server.
- [ ] Logo lebih dari 500 KB atau bukan PNG/JPG ditolak dengan pesan yang jelas.
- [ ] Panel Authorization dapat menyimpan kredensial ke `.env.local` di lokal dan menampilkan
      konfirmasi keberhasilan; di deployment panel baca-saja.
- [ ] `BEE_MOCK=true` menyajikan ID contoh 24, 25, 100, dan 101 tanpa kredensial; mode ini tidak
      aktif di production.
- [ ] Field data master yang kosong tampil "-" di seluruh dokumen.
- [ ] Desktop menampilkan dua kolom dengan jarak konsisten; mobile berurutan Parameter SPK →
      Layout Dokumen → Identitas Dokumen → Pratinjau.
- [ ] `npm run build` dan `npm test` lulus tanpa error.

## 15. Milestone

| Tahap             | Isi                                                                                  | Status |
| ----------------- | ------------------------------------------------------------------------------------ | ------ |
| 1. Setup          | Inisialisasi Vite + Tailwind, struktur folder, konfigurasi Vercel                    | Selesai |
| 2. Backend        | `beecloud.js` (login, cache, retry 401), `mapSpk.js`, `/api/spk`                     | Selesai |
| 3. Frontend dasar | Form input, pemanggilan API, tampilan data hasil mapping                             | Selesai |
| 4. Template SPK   | Template A4 awal, pratinjau, pagination                                              | Selesai |
| 5. Unduh          | Nama file otomatis, penanganan field kosong                                          | Selesai |
| 6. Pengujian      | BOM & Manual, ID tidak valid, token kedaluwarsa, data panjang                        | Selesai |
| 7. Deploy         | Set environment variable, deploy production, uji akhir                               | Selesai |
| 8. Multi-layout   | 4 layout A4/A5, pemilih layout, persistensi, `pid`, pagination per layout            | Selesai |
| 9. Identitas      | Panel Identitas dokumen (kop, logo, tanda tangan), penyimpanan lokal                 | Selesai |
| 10. Operasional   | Panel Authorization lokal, mode `BEE_MOCK`, perbaikan responsif & data kosong        | Selesai |

## 16. Risiko

| Risiko                                             | Dampak                                                          | Mitigasi                                                                                                                     |
| -------------------------------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Aplikasi publik tanpa login; ID dapat ditebak      | Data produksi dapat dilihat orang luar; kuota Beecloud terpakai | Backend hanya mengirim field SPK; pasang _rate limit_ di Vercel Firewall; tambahkan proteksi sederhana bila kelak diperlukan |
| Masa berlaku token tidak diketahui                 | Request gagal sesekali                                          | Retry otomatis saat 401                                                                                                      |
| Cache token tidak dibagi antar instance serverless | Login lebih sering dari perlu                                   | Dapat diterima; login ringan                                                                                                 |
| Data panjang merusak tata letak PDF                | PDF tidak rapi                                                  | Pagination + header tabel berulang; estimasi tinggi per layout                                                               |
| Font Inter tidak tersedia di react-pdf             | Tampilan beda dari mockup                                       | Daftarkan font dari file lokal; cadangan Helvetica                                                                           |
| Font monospace A5 tidak tersedia                   | Tabel A5 berubah tampilan                                       | Gunakan font standar PDF (Courier) yang tersedia di react-pdf                                                                |
| Layout A5 terlalu padat                            | Data contoh melewati 1 halaman                                  | Parameter pagination A5 dikalibrasi; header satu baris; tanpa logo                                                           |
| Beecloud mengubah struktur response                | Mapping rusak                                                   | Mapping terpusat di `mapSpk.js`; nilai tidak ada → "-"                                                                       |
| `localStorage` penuh/diblokir                      | Identitas atau layout tidak tersimpan                           | Operasi dibungkus try/catch; aplikasi tetap berjalan dengan data di memori                                                   |
| Logo terlalu besar                                 | Penyimpanan browser penuh                                       | Batas 500 KB dan validasi tipe PNG/JPG                                                                                       |
| Panel Authorization menulis file yang salah        | Kredensial rusak                                                | Hanya aktif di server lokal; penulisan mempertahankan baris lain; sediakan tombol Muat ulang                                  |

## 17. Keputusan & Pertanyaan Terbuka

### Sudah diputuskan

| Topik                    | Keputusan                                                          |
| ------------------------ | ------------------------------------------------------------------ |
| Contoh JSON BOM & Manual | Tersedia, dipakai untuk mapping                                    |
| Format BOM vs Manual     | Sama; bagian khusus BOM tampil bersyarat                           |
| Akses aplikasi           | Publik, tanpa login                                                |
| Refresh token            | Otomatis (on-demand + retry 401)                                   |
| Nomor SPK                | `trxno` dari Beecloud                                              |
| Output                   | Unduh PDF saja, tanpa tombol cetak                                 |
| Qty bahan                | `qty` + `unit.label` (bukan `conv`/`stdqty`)                       |
| Label catatan            | `note` = "Keterangan", `note_emp` = "Catatan"                      |
| Layout SPK               | 4 layout: 3 A4 potret + 1 A5 lanskap (bagian 11.1)                 |
| Pilihan tanpa warna      | Disediakan melalui layout **Formal Grid**                          |
| Ukuran halaman           | Mengikuti layout aktif; A4 potret, A5 lanskap                      |
| Penyimpanan layout       | `localStorage` kunci `spk-layout-v1`, terpisah dari identitas      |
| Kolom PID                | Ditampilkan di semua layout; kosong → "-"                          |
| Identitas kop surat      | Dapat diisi dari panel Identitas dokumen; default di `company.js`  |
| Logo A5                  | Tidak ditampilkan                                                  |
| Kontak A5                | Satu baris: alamat · telepon · email                               |
| Data identitas           | Hanya di browser, tidak dikirim ke server                          |
| Panel Authorization      | Hanya menulis `.env.local` di server pengembangan lokal            |
| Mode data contoh         | `BEE_MOCK`, tidak aktif di production                              |

### Asumsi default (dapat diubah kapan saja)

- Biaya (`cost`) tidak ditampilkan di SPK.
- Status dokumen (`status`, `isdraft`) tidak ditampilkan; data dengan `isdraft: true` tetap dapat
  dibuat SPK-nya.
- Layout default untuk pengguna baru adalah **Klasik Navy** (`a4-classic`).
- Logo yang diunggah disimpan sebagai data URL di browser, bukan diunggah ke server.

### Masih terbuka

1. **Verifikasi saat pengujian:** bentuk response login (apakah ada masa berlaku token) dan
   response Beecloud untuk ID tidak ditemukan. Tidak menghambat pengembangan karena sudah ada
   penanganan default (bagian 9.5).
2. **Identitas produksi:** nilai bawaan `src/config/company.js` masih placeholder; isi dengan
   identitas resmi sebelum distribusi luas, atau gunakan panel Identitas dokumen.

## 18. Riwayat Versi

| Versi    | Tanggal         | Ringkasan                                                                                                                     |
| -------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 0.3      | 11 Des 2026     | Layout SPK A4 disetujui dan didokumentasikan; asumsi default dirapikan; pertanyaan terbuka dipersempit.                       |
| **1.0**  | 13 Des 2026     | Multi-layout A4/A5 (4 varian), pemilih & persistensi layout, kolom PID, identitas dokumen editable, panel Authorization lokal, mode `BEE_MOCK`, pagination per layout, A5 tanpa logo & 1 halaman untuk data contoh, perbaikan responsif. |

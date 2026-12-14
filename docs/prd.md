# PRD — Website Generator PDF Surat Perintah Kerja (SPK)

|                 |                                                                           |
| --------------- | ------------------------------------------------------------------------- |
| **Versi**       | 1.3 (Diperbarui)                                                          |
| **Tanggal**     | 14 Desember 2026                                                          |
| **Status**      | Diimplementasikan; siap produksi (identitas perusahaan masih dapat diisi)  |
| **Sumber data** | Beecloud 3.0 Open API                                                     |
| **Layout SPK**  | Satu layout A4 potret Grafik Report (`layout_spk/spk-a4-grafik-report/`)   |

**Perubahan dari v0.2:** layout SPK disetujui dan didokumentasikan (bagian 11.1), asumsi default dirapikan, pertanyaan terbuka dipersempit.

**Perubahan dari v0.3:** seluruh update sistem sampai v1.3 sudah digabungkan ke dokumen ini. Ringkasannya ada di bagian 18, riwayat versi di bagian 19, dan rincian lengkapnya di `prd-update-v1.0.md`, `prd-update-v1.2.md`, dan `prd-update-v1.3.md`.

> **Catatan pembacaan:** bagian 1–17 mempertahankan isi PRD dasar v0.3 sebagai acuan historis. Bila ada bagian yang berbeda dengan kondisi sistem sekarang, yang berlaku adalah ringkasan update di bagian 18 serta dokumen update versi terkait.

---

## 1. Ringkasan

Aplikasi web untuk membuat dokumen **Surat Perintah Kerja (SPK)** dalam format PDF secara otomatis. Pengguna memilih jenis produksi (**BOM** atau **Manual**), memasukkan **ID produksi**, lalu sistem mengambil data dari Beecloud, memetakannya ke template SPK, menampilkan **preview**, dan memungkinkan pengguna **mengunduh PDF**. Aplikasi dapat diakses siapa saja tanpa login.

## 2. Latar Belakang & Masalah

- Data produksi sudah ada di Beecloud, tetapi pembuatan SPK masih (diasumsikan) manual: menyalin data satu per satu ke dokumen.
- Penyalinan manual rawan salah ketik dan memakan waktu.
- Format SPK perlu seragam di setiap pembuatan.

## 3. Tujuan & Non-Tujuan

### Tujuan

1. SPK dapat dibuat dari ID produksi Beecloud dalam waktu singkat (target: kurang dari 30 detik dari input ID sampai PDF terunduh).
2. Data pada SPK sesuai dengan Beecloud tanpa input ulang.
3. Kredensial dan access token Beecloud tidak pernah terekspos ke browser.
4. Access token diperbarui otomatis tanpa intervensi manual.
5. Aplikasi dapat di-deploy ke Vercel.

### Non-Tujuan (versi 1)

- Mengedit atau menulis data kembali ke Beecloud (hanya membaca).
- Menyimpan riwayat SPK atau memakai database sendiri.
- Login / manajemen pengguna.
- Tombol cetak langsung (cukup unduh PDF).
- Tanda tangan digital / alur persetujuan.
- Pembuatan SPK massal dari banyak ID sekaligus.

## 4. Pengguna

| Peran                    | Kebutuhan                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------ |
| **Pengguna umum**        | Memasukkan ID, memeriksa preview, mengunduh SPK. Akses terbuka, tanpa login.         |
| **Administrator sistem** | Membuat API credentials di Beecloud dan mengisinya ke environment variable di Vercel |

## 5. Alur Pengguna

1. Pengguna membuka aplikasi.
2. Memilih jenis produksi: **BOM** atau **Manual**.
3. Memasukkan **ID** produksi lalu menekan **Tampilkan**.
4. Sistem menampilkan _loading_, lalu data dipetakan ke template SPK.
5. Pengguna memeriksa **preview** SPK.
6. Pengguna menekan **Unduh PDF**.
7. Bila ID tidak ditemukan atau terjadi error, sistem menampilkan pesan yang jelas dan pengguna dapat mencoba lagi.

## 6. Kebutuhan Fungsional

| ID    | Kebutuhan                                                                                                                       | Prioritas     |
| ----- | ------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| FR-01 | Pengguna dapat memilih jenis produksi (BOM / Manual)                                                                            | Wajib         |
| FR-02 | Input ID divalidasi (tidak kosong, hanya angka)                                                                                 | Wajib         |
| FR-03 | Sistem mengambil data dari endpoint Beecloud sesuai jenis produksi                                                              | Wajib         |
| FR-04 | Sistem memetakan response JSON ke field template SPK (bagian 11.2)                                                              | Wajib         |
| FR-05 | Sistem menampilkan preview SPK sebelum diunduh                                                                                  | Wajib         |
| FR-06 | Pengguna dapat mengunduh SPK sebagai PDF                                                                                        | Wajib         |
| FR-07 | Nama file PDF otomatis: `SPK-{trxno}.pdf` (mis. `SPK-PD00001003.pdf`)                                                           | Wajib         |
| FR-08 | Status _loading_ dan pesan error yang jelas (ID tidak ditemukan, Beecloud bermasalah, jaringan bermasalah)                      | Wajib         |
| FR-09 | Bila data panjang, PDF berlanjut ke halaman berikutnya; header tabel diulang di tiap halaman; blok tanda tangan tidak terpotong | Wajib         |
| FR-10 | Aplikasi dapat diakses tanpa login                                                                                              | Wajib         |
| FR-11 | Access token Beecloud diperbarui otomatis (bagian 9.2)                                                                          | Wajib         |
| FR-12 | Field kosong (`null` / string kosong) tampil sebagai "-" atau disembunyikan, tidak pernah tampil sebagai teks "null"            | Wajib         |
| FR-13 | Nomor halaman "Halaman x dari y" di footer bila SPK lebih dari satu halaman                                                     | Sebaiknya ada |

## 7. Kebutuhan Non-Fungsional

**Keamanan**

- `Client ID`, `Client Secret`, `UUID`, dan `access_token` hanya ada di server (environment variable / memori fungsi), tidak pernah dikirim ke browser.
- Semua pemanggilan Beecloud dilakukan dari backend.
- Parameter `id` dan `type` divalidasi di backend sebelum membentuk URL.
- Karena aplikasi publik, backend **hanya mengembalikan field yang dibutuhkan SPK** (hasil mapping), bukan JSON mentah Beecloud. `cost`, `created_by`, `reserved_*`, dan ID internal tidak ikut dikirim.
- Error ke browser tidak membocorkan detail internal.

**Performa**

- Preview muncul di bawah 5 detik pada jaringan normal.
- Token di-_cache_ di memori fungsi agar tidak login di setiap request.

**Kompatibilitas**

- Browser modern (Chrome, Edge, Firefox, Safari versi terbaru); form tetap dapat dipakai di mobile.

## 8. Arsitektur & Tech Stack

| Lapisan  | Teknologi                                                                        |
| -------- | -------------------------------------------------------------------------------- |
| Frontend | React + Vite (JavaScript) + Tailwind CSS                                         |
| Backend  | Vercel Serverless Functions (Node.js) di folder `/api`                           |
| PDF      | `@react-pdf/renderer` (`PDFViewer` untuk preview, `PDFDownloadLink` untuk unduh) |
| Hosting  | Vercel                                                                           |

**Catatan keputusan:** backend awalnya direncanakan memakai PHP dasar sebagai proxy. Karena Vercel tidak mendukung PHP secara native, backend memakai Vercel Serverless Functions (Node.js) dengan peran yang sama. Bila PHP tetap dikehendaki, backend perlu di-hosting terpisah dan CORS diatur manual.

### Diagram alur

```
Browser (React)
   │  GET /api/spk?type=bom|manual&id=24
   ▼
Vercel Function (/api/spk.js)
   │  1. Ambil token dari cache (atau login bila kosong / hampir habis)
   │  2. GET /v1/produksi/mfg/{type}/view/{id}  (Bearer token)
   │  3. Bila 401 → login ulang sekali → ulangi request
   │  4. mapSpk(): JSON Beecloud → objek SPK ringkas
   ▼
Browser: Preview (PDFViewer) → Unduh PDF
```

## 9. Integrasi Beecloud API

### 9.1 Kredensial

Dibuat administrator lewat dashboard Beecloud: Client ID, Client Secret, UUID.

### 9.2 Autentikasi & Pembaruan Token Otomatis

- **Endpoint:** `POST https://apibc.bee.id/v1/auth/openapi/login`
- **Body (JSON):** Client ID, Client Secret, UUID _(nama field persis mengikuti dokumentasi Beecloud)_
- **Response sukses:** JSON berisi `access_token`

**Strategi refresh:** timer/interval (`setInterval`) tidak cocok untuk Vercel Serverless karena fungsi hanya hidup saat ada request. Sebagai gantinya dipakai pembaruan _on-demand_:

1. Token dan waktu kedaluwarsanya disimpan di variabel modul (cache memori fungsi).
2. Bila token belum ada, atau sudah/hampir kedaluwarsa (jika response login menyertakan masa berlaku), lakukan login ulang.
3. Bila Beecloud membalas **HTTP 401**, hapus cache, login ulang **satu kali**, lalu ulangi request.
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

Struktur BOM dan Manual **identik**; pada Manual, `bom_id`, `bp_id`, `branch_id`, dan `emp_id` bernilai `null`.

### 9.5 Penanganan Error (default)

| Kondisi dari Beecloud         | Tindakan backend                   | Pesan ke pengguna                                      |
| ----------------------------- | ---------------------------------- | ------------------------------------------------------ |
| HTTP 401                      | Login ulang sekali, ulangi request | (transparan)                                           |
| HTTP 404 atau `status: false` | Kembalikan 404                     | "Data produksi dengan ID tersebut tidak ditemukan."    |
| Login gagal / timeout / 5xx   | Kembalikan 502                     | "Layanan Beecloud sedang bermasalah. Coba lagi nanti." |

Bentuk response error Beecloud yang sebenarnya diverifikasi saat pengujian; penanganan di atas bersifat umum sehingga tetap berlaku.

## 10. Spesifikasi API Internal

### `GET /api/spk?type={bom|manual}&id={angka}`

| Status | Arti                                  |
| ------ | ------------------------------------- |
| 200    | Objek SPK hasil mapping (bagian 11.3) |
| 400    | Parameter tidak valid                 |
| 404    | ID tidak ditemukan di Beecloud        |
| 502    | Login / pemanggilan Beecloud gagal    |
| 500    | Kesalahan server                      |

## 11. Template & Mapping Data SPK

### 11.1 Layout (disetujui)

Referensi visual: https://claude.ai/artifact/DnGFDwfMQdZbZnLMQvgbnh

| Aspek              | Spesifikasi                                                                      |
| ------------------ | -------------------------------------------------------------------------------- |
| Ukuran / orientasi | A4 portrait                                                                      |
| Margin             | ±12 mm di semua sisi                                                             |
| Font               | Inter bila dapat didaftarkan di react-pdf; cadangan Helvetica                    |
| Warna              | Biru tua `#1F3A5F` (aksen), teks `#1A1A1A`, label abu `#555555`, garis `#D0D5DB` |
| Ukuran teks        | Judul ±18 pt, isi ±10 pt, label dan catatan kecil ±9 pt                          |

**Urutan blok dari atas ke bawah:**

1. **Kop surat:** kotak logo di kiri; nama perusahaan dan alamat/telepon/email di kanan; garis tebal biru di bawahnya.
2. **Judul:** "SURAT PERINTAH KERJA", di bawahnya "No. {trxno}"; di kanan label "PRODUKSI BOM" atau "PRODUKSI MANUAL".
3. **Info umum:** grid dua kolom label–nilai: Tanggal, No. Referensi, Gudang, Cabang, Customer, PIC, dan BOM (selebar penuh).
4. **BAHAN BAKU:** tabel 7 kolom: No, Kode, Nama Bahan, Qty, Satuan, Gudang, Keterangan.
5. **HASIL PRODUKSI:** tabel 7 kolom dengan susunan sama; kolom Keterangan memuat "Utama" bila `ismainprd` bernilai true.
6. **Keterangan** dan **Catatan:** dua kotak bersisian.
7. **Tanda tangan:** tiga kolom (Dibuat oleh, Diperiksa oleh, Disetujui oleh), menempel di bagian bawah halaman terakhir. Nama pada "Dibuat oleh" diisi `created_by_name`; dua lainnya dikosongkan untuk diisi tangan.
8. **Footer:** "Dokumen ini dibuat otomatis dari data Beecloud." (+ nomor halaman bila lebih dari satu halaman).

Untuk jenis **Manual**, baris BOM, Customer, Cabang, dan PIC disembunyikan bila datanya `null`.

### 11.2 Mapping field

**Header (`data.mfg`)**

| Field di SPK   | Sumber JSON                    | Catatan                                           |
| -------------- | ------------------------------ | ------------------------------------------------- |
| Nomor SPK      | `trxno`                        | mis. `PD00001003`                                 |
| Tanggal        | `trxdate`                      | **Konversi ke zona Asia/Jakarta** (lihat catatan) |
| No. Referensi  | `xrefno`                       | Kosong → "-"                                      |
| Jenis Produksi | parameter `type`               | "PRODUKSI BOM" / "PRODUKSI MANUAL"                |
| Gudang         | `wh_id.label`                  |                                                   |
| BOM            | `bom_id.code` + `bom_id.label` | Hanya BOM                                         |
| Customer       | `bp_id.code` + `bp_id.label`   | `null` → disembunyikan                            |
| Cabang         | `branch_id.label`              | `null` → disembunyikan                            |
| PIC            | `emp_id.label`                 | `null` → disembunyikan                            |
| Keterangan     | `note`                         | `null` → "-"                                      |
| Catatan        | `note_emp`                     | Kosong → "-"                                      |
| Dibuat oleh    | `created_by_name`              |                                                   |

> **Zona waktu:** `trxdate` bernilai `2026-12-10T17:00:00Z` (UTC) = **11 Desember 2026, 00:00 WIB**. Memotong string langsung menghasilkan tanggal salah satu hari. Format tanggal wajib memakai `timeZone: 'Asia/Jakarta'`.

**Tabel Bahan Baku (`data.detail.mfgmd[]`)**

| Kolom SPK  | Sumber JSON     |
| ---------- | --------------- |
| No         | `dno`           |
| Kode       | `item_id.code`  |
| Nama Bahan | `item_id.label` |
| Qty        | `qty`           |
| Satuan     | `unit.label`    |
| Gudang     | `wh_id.label`   |
| Keterangan | `dnote`         |

**Tabel Hasil Produksi (`data.detail.mfgpd[]`)**

| Kolom SPK   | Sumber JSON                              |
| ----------- | ---------------------------------------- |
| No          | `dno`                                    |
| Kode        | `item_id.code`                           |
| Nama Barang | `item_id.label`                          |
| Qty         | `qty`                                    |
| Satuan      | `unit.label`                             |
| Gudang      | `wh_id.label`                            |
| Keterangan  | `dnote`; "Utama" bila `ismainprd` = true |

**Tidak ditampilkan di SPK:** `cost`, `stdcost`, `conv`, `qtyx`, `stdqty`, `stdunit`, `percentage`, `acc_wip`, `status`, `isdraft`, `reserved_*`, ID internal, dan data audit selain `created_by_name`.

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

## 12. Struktur Proyek

```
spk-app/
├── api/
│   ├── spk.js              # handler: validasi, ambil data, mapping
│   └── _lib/
│       ├── beecloud.js     # login, cache token, retry 401
│       └── mapSpk.js       # JSON Beecloud → objek SPK ringkas
├── public/
│   └── logo.png            # logo perusahaan untuk kop SPK
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   ├── config/
│   │   └── company.js      # nama, alamat, telepon, email perusahaan
│   └── components/
│       ├── SearchForm.jsx  # pilih jenis + input ID
│       ├── SpkDocument.jsx # template PDF (react-pdf) sesuai layout 11.1
│       └── SpkPreview.jsx  # PDFViewer + tombol unduh
├── .env.example
├── .gitignore              # wajib memuat .env
├── vercel.json
└── package.json
```

Identitas kop surat disimpan di `src/config/company.js` agar mudah diganti tanpa menyentuh template.

## 13. Konfigurasi & Deployment

| Environment variable | Keterangan             |
| -------------------- | ---------------------- |
| `BEE_CLIENT_ID`      | Client ID Beecloud     |
| `BEE_CLIENT_SECRET`  | Client Secret Beecloud |
| `BEE_UUID`           | UUID Beecloud          |

- Pengembangan lokal: gunakan `vercel dev` agar folder `/api` berjalan.
- Deployment: hubungkan repository ke Vercel; build command `npm run build`, output directory `dist`.

## 14. Kriteria Penerimaan

- [ ] BOM + ID valid menampilkan preview sesuai layout, dengan data sesuai Beecloud (BOM, customer, cabang, PIC tampil).
- [ ] Manual + ID valid menampilkan preview; bagian yang `null` tidak muncul dan tidak ada teks "null".
- [ ] Tanggal benar (ID 24 → 11 Desember 2026, bukan 10).
- [ ] ID tidak ada menampilkan pesan error yang jelas, tanpa aplikasi _crash_.
- [ ] **Unduh PDF** menghasilkan `SPK-{trxno}.pdf` dengan isi identik dengan preview.
- [ ] Data panjang membuat PDF berlanjut ke halaman berikutnya: header tabel berulang, tanda tangan tidak terpotong.
- [ ] Saat token tidak valid (disimulasikan), request tetap berhasil karena login ulang otomatis.
- [ ] Client Secret dan access token tidak muncul di kode frontend, tab Network browser, maupun repository.
- [ ] Response `/api/spk` tidak memuat `cost`, `created_by`, atau `reserved_*`.
- [ ] Aplikasi berjalan di Vercel production tanpa error CORS.

## 15. Milestone

| Tahap             | Isi                                                               |
| ----------------- | ----------------------------------------------------------------- |
| 1. Setup          | Inisialisasi Vite + Tailwind, struktur folder, konfigurasi Vercel |
| 2. Backend        | `beecloud.js` (login, cache, retry 401), `mapSpk.js`, `/api/spk`  |
| 3. Frontend dasar | Form input, pemanggilan API, tampilan data hasil mapping          |
| 4. Template SPK   | `SpkDocument.jsx` sesuai layout 11.1, preview, pagination         |
| 5. Unduh          | Nama file otomatis, penanganan field kosong                       |
| 6. Pengujian      | BOM & Manual, ID tidak valid, token kedaluwarsa, data panjang     |
| 7. Deploy         | Set environment variable, deploy production, uji akhir            |

## 16. Risiko

| Risiko                                             | Dampak                                                          | Mitigasi                                                                                                                     |
| -------------------------------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Aplikasi publik tanpa login; ID dapat ditebak      | Data produksi dapat dilihat orang luar; kuota Beecloud terpakai | Backend hanya mengirim field SPK; pasang _rate limit_ di Vercel Firewall; tambahkan proteksi sederhana bila kelak diperlukan |
| Masa berlaku token tidak diketahui                 | Request gagal sesekali                                          | Retry otomatis saat 401                                                                                                      |
| Cache token tidak dibagi antar instance serverless | Login lebih sering dari perlu                                   | Dapat diterima; login ringan                                                                                                 |
| Data panjang merusak tata letak PDF                | PDF tidak rapi                                                  | Pagination + header tabel berulang                                                                                           |
| Font Inter tidak tersedia di react-pdf             | Tampilan beda dari mockup                                       | Daftarkan font dari file lokal; cadangan Helvetica                                                                           |
| Beecloud mengubah struktur response                | Mapping rusak                                                   | Mapping terpusat di `mapSpk.js`; nilai tidak ada → "-"                                                                       |

## 17. Keputusan & Pertanyaan Terbuka

### Sudah diputuskan

| Topik                    | Keputusan                                     |
| ------------------------ | --------------------------------------------- |
| Contoh JSON BOM & Manual | Tersedia, dipakai untuk mapping               |
| Format BOM vs Manual     | Sama; bagian khusus BOM tampil bersyarat      |
| Akses aplikasi           | Publik, tanpa login                           |
| Refresh token            | Otomatis (on-demand + retry 401)              |
| Nomor SPK                | `trxno` dari Beecloud                         |
| Output                   | Unduh PDF saja, tanpa tombol cetak            |
| Qty bahan                | `qty` + `unit.label` (bukan `conv`/`stdqty`)  |
| Label catatan            | `note` = "Keterangan", `note_emp` = "Catatan" |
| Layout SPK               | Disetujui (bagian 11.1)                       |

### Asumsi default (dapat diubah kapan saja)

- Biaya (`cost`) tidak ditampilkan di SPK.
- Status dokumen (`status`, `isdraft`) tidak ditampilkan; data dengan `isdraft: true` tetap dapat dibuat SPK-nya.

### Masih terbuka

1. **Identitas kop surat:** nama perusahaan, alamat, telepon, email, dan file logo (PNG/JPG). Sebelum ada, kop memakai placeholder.
2. **Verifikasi saat pengujian:** bentuk response login (apakah ada masa berlaku token) dan response Beecloud untuk ID tidak ditemukan. Tidak menghambat pengembangan karena sudah ada penanganan default (bagian 9.5).
3. **Response daftar produksi:** format tanggal, mekanisme paginasi, dan keberadaan field `id` per baris.
4. **Pencocokan nomor produksi:** persis atau sebagian.
5. **Proteksi akses:** aplikasi tetap publik atau diberi pembatas sederhana.

## 18. Update Sistem (v1.0 – v1.3)

Bagian ini mencatat seluruh perubahan yang sudah ada di sistem sekarang, termasuk fitur yang ditambahkan lalu dihapus. Rincian lengkap v1.2 ada di `prd-update-v1.2.md`; update terbaru v1.3 ada di `prd-update-v1.3.md`.

**Alur pencarian dan daftar produksi**

- Input ID produksi dihapus, diganti filter **rentang tanggal** dan **nomor produksi** (keduanya opsional) serta tombol **Tampilkan SPK**.
- Backend menerapkan default tanggal: `startdate` 17 Agustus 1945 dan `enddate` hari ini (Asia/Jakarta). Nomor produksi dikirim sebagai `trxno` dan dapat digabung dengan tanggal.
- Tabel daftar produksi: No, Nomor Produksi, Tanggal, Gudang, Cabang, Customer, Aksi; paginasi 10/25/50 dengan nomor urut berlanjut.
- Kolom **Gudang, Cabang, Customer** diambil dari endpoint detail per ID (`/v1/produksi/mfg/{bom|manual}/view/{id}`), bukan dari response daftar.
- Endpoint baru `GET /api/spk-list`; `GET /api/spk` tetap dipakai untuk detail ketiga aksi.

**Aksi dokumen**

- **View** membuka pop up pratinjau (dapat ditutup dengan tombol, Esc, atau klik di luar) dan menyediakan Unduh/Print.
- **Unduh** mengunduh otomatis `SPK-{trxno}.pdf`.
- **Print** membuka tab baru dengan tampilan cetak browser; tab dibuka sinkron saat klik agar tidak diblokir popup blocker.
- Detail SPK di-cache di memori sesi agar aksi berulang tidak memanggil API lagi.

**Layout dokumen**

- Empat layout lama (Klasik Navy, Formal Grid, Modern Biru A4, Monospace Kompak A5), panel **Layout Dokumen**, preferensi layout `spk-layout-v1`, dan thumbnail `public/layouts/` **dihapus**.
- Sekarang hanya ada **satu layout A4 potret Grafik Report** berdasarkan `layout_spk/spk-a4-grafik-report/` (hitam putih, kop bergaris ganda, judul tengah, tabel informasi, tabel item 7 kolom dengan **PID**, kotak Keterangan/Catatan, tanda tangan 3 kolom, footer bernomor halaman).
- Kolom **Keterangan** pada tabel item dihapus.
- Panel pratinjau tetap (`SpkPreview.jsx`) dihapus; pratinjau hanya di pop up.

**Identitas dokumen dan pengaturan**

- Panel **Identitas Dokumen** (nama perusahaan, alamat, telepon, email, logo maks. 500 KB, nama Diperiksa/Disetujui) tetap tersimpan di `localStorage` (`spk-document-details-v1`) dan tidak dikirim ke server.
- Panel identitas dipindahkan ke dalam kartu **Parameter SPK** agar tabel daftar produksi memakai lebar penuh; isian ditata dua kolom di layar lebar.
- Panel **Authorization** membaca/menulis `.env.local` hanya di server pengembangan lokal.
- Mode data contoh `BEE_MOCK` diperluas: detail ID 24/25/100/101 dan baris daftar tambahan yang dapat difilter/dipaginasi; tidak aktif di production.

**Teknis**

- Mesin pagination tunggal di `pdfUtils.js`; tinggi kop halaman pertama, tinggi baris, dan blok penutup dikalibrasi agar dokumen panjang tidak meluap atau menghasilkan halaman kosong.
- Vite dev server menyediakan adapter untuk `/api/spk-list`, `/api/spk`, dan `/api/credentials`.
- Hook `useDebouncedValue` dihapus karena tidak dipakai lagi.

**Informasi error dan autentikasi (v1.3)**

- Pesan kegagalan pengambilan daftar produksi dipindahkan dari card **Daftar Produksi** ke card **Parameter SPK**.
- Backend memberikan identitas penyebab error dalam field `code`; autentikasi (`AUTH`, `CONFIG`, atau `LOGIN_TOKEN`) menampilkan arahan untuk memeriksa Client key, Secret key, dan UUID pada panel Authorization.
- Kegagalan layanan atau jaringan menampilkan informasi terpisah: jika layanan Beecloud bermasalah, pengguna diberi pesan coba lagi nanti; bila gagal berulang, pengguna juga diarahkan untuk memeriksa autentikasi.
- Error validasi filter tetap tampil di card Parameter SPK dan tidak dicampur dengan error API.
- Kedua respons Vercel/production dan middleware pengembangan Vite menyertakan `code` agar perilaku frontend konsisten di semua lingkungan.

## 19. Riwayat Versi

| Versi   | Tanggal     | Ringkasan                                                                                                                                   |
| ------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.3     | 11 Des 2026 | PRD dasar. Layout SPK A4 disetujui; asumsi default dirapikan; pertanyaan terbuka dipersempit.                                                |
| 1.0     | 13 Des 2026 | Multi-layout A4/A5 (4 varian), pemilih & persistensi layout, kolom PID, identitas dokumen editable, panel Authorization lokal, `BEE_MOCK`, pagination per layout. |
| 1.1     | 13 Des 2026 | Update flow: filter tanggal + nomor produksi menggantikan input ID, tabel daftar produksi, aksi View/Unduh/Print, endpoint `/api/spk-list`.   |
| **1.2** | 13 Des 2026 | **Konsolidasi ke PRD ini:** satu layout A4 Grafik Report (4 layout & panel Layout dihapus), pratinjau pop up (panel tetap dihapus), panel identitas dipindah ke kartu Parameter SPK, kolom tabel daftar dari detail per ID, kalibrasi pagination, tabel lebar penuh. |
| **1.3** | 14 Des 2026 | **Penanganan informasi error:** alert API dipindahkan ke card Parameter SPK; error layanan Beecloud dan autentikasi dibedakan; error respons menyertakan `code` pada production dan Vite dev; pengguna diarahkan memeriksa kredensial pada panel Authorization. |

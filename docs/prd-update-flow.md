# PRD Update Flow v1.1 — Daftar Produksi dengan Filter, Aksi View / Unduh / Print

|                      |                                                                          |
| -------------------- | ------------------------------------------------------------------------ |
| **Versi**            | 1.1 (Draft)                                                              |
| **Tanggal**          | 13 Desember 2026                                                         |
| **Status**           | Draft; endpoint daftar sudah diketahui, menunggu contoh response daftar (bagian 17) |
| **Sumber data**      | Beecloud 3.0 Open API                                                    |
| **Dokumen dasar**    | `prd-update-sistem-v1_0.md` (v1.0, 13 Desember 2026)                     |
| **Cakupan dokumen**  | Hanya alur pencarian dan aksi dokumen. Bagian yang tidak berubah mengacu ke v1.0 (bagian 11) |

**Perubahan dari v1.0:**

1. **Input ID produksi dihapus.** Setelah memilih jenis produksi (BOM / Manual), pengguna mengisi dua form filter yang keduanya **opsional**: **rentang tanggal** dan **nomor produksi**.
2. Tombol **Tampilkan SPK** menampilkan **tabel daftar produksi** dengan kolom: No urut, Nomor Produksi, Tanggal, Gudang, Cabang, Customer, dan Aksi.
3. Setiap baris memiliki tiga aksi: **View** (pop up pratinjau), **Unduh** (PDF diunduh otomatis), dan **Print** (tab baru dengan tampilan cetak browser).
4. **Aturan default tanggal:** bila tidak diisi, `startdate` = **17 Agustus 1945** dan `enddate` = **hari ini**. Bila hanya nomor produksi yang diisi, tanggal memakai default dan ditambah parameter `trxno`.
5. Endpoint internal baru `GET /api/spk-list` untuk daftar produksi. Endpoint `GET /api/spk` (per ID) tetap dipakai sebagai pengambil detail untuk ketiga aksi.
6. Pratinjau tidak lagi menjadi panel tetap di halaman; pratinjau tampil di pop up saat **View** dipilih.

---

## 1. Ringkasan

Aplikasi web untuk membuat dokumen **Surat Perintah Kerja (SPK)** dalam format PDF dari data Beecloud 3.0. Pada v1.1, pengguna **tidak lagi perlu mengetahui ID produksi**. Pengguna memilih jenis produksi (**BOM** atau **Manual**), menyaring daftar dengan rentang tanggal dan/atau nomor produksi (boleh dikosongkan), lalu menekan **Tampilkan SPK**. Hasilnya berupa tabel daftar produksi; dari tabel itu pengguna dapat **melihat**, **mengunduh**, atau **mencetak** SPK untuk produksi yang dipilih. Aplikasi tetap dapat diakses siapa saja tanpa login.

## 2. Latar Belakang & Masalah

- Pada v1.0, pembuatan SPK mengharuskan pengguna memasukkan **ID produksi** (angka internal Beecloud). ID ini tidak mudah diketahui pengguna di lapangan; yang lebih dikenal adalah **nomor produksi** (mis. `PD00001003`) dan **tanggal** produksi _(asumsi)_.
- Pengguna sering perlu melihat beberapa produksi dalam periode tertentu, bukan satu produksi saja.
- Kebutuhan keluaran bervariasi: sekadar melihat, menyimpan PDF, atau langsung mencetak.

## 3. Tujuan & Non-Tujuan

### Tujuan

1. Pengguna dapat menemukan produksi tanpa mengetahui ID, cukup dengan rentang tanggal dan/atau nomor produksi.
2. Pengguna dapat menampilkan daftar produksi dengan satu klik meski semua filter dikosongkan.
3. Dari daftar, pengguna dapat **View**, **Unduh**, dan **Print** SPK tanpa langkah tambahan.
4. Seluruh tujuan v1.0 tetap berlaku (data sesuai Beecloud, kredensial tidak terekspos, token diperbarui otomatis, layout dan identitas dokumen dapat dipilih).
5. Aplikasi dapat di-deploy ke Vercel.

### Non-Tujuan (v1.1)

- Mengedit atau menulis data kembali ke Beecloud (hanya membaca).
- Menyimpan riwayat SPK atau memakai database sendiri.
- Login / manajemen pengguna.
- Pembuatan SPK massal dalam satu klik (aksi dilakukan per baris produksi).
- Tanda tangan digital / alur persetujuan.
- Sinkronisasi identitas perusahaan antar perangkat.
- Filter selain rentang tanggal dan nomor produksi (mis. gudang, cabang, customer).

_Catatan: "Tombol cetak langsung" yang menjadi Non-Tujuan pada v1.0 **dihapus dari daftar tersebut**; aksi **Print** kini termasuk cakupan._

## 4. Pengguna

| Peran                    | Kebutuhan                                                                                                   |
| ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| **Pengguna umum**        | Memilih jenis produksi, menyaring daftar, lalu View / Unduh / Print SPK. Akses terbuka, tanpa login.        |
| **Operator dokumen**     | Mengisi identitas kop surat dan nama penanda tangan; memilih layout sebelum mengunduh atau mencetak.        |
| **Administrator sistem** | Membuat API credentials di Beecloud dan mengisinya ke environment variable di Vercel.                       |
| **Developer lokal**      | Mengisi kredensial lewat panel Authorization atau memakai mode data contoh (`BEE_MOCK`).                    |

## 5. Alur Pengguna

### 5.1 Alur utama

1. Pengguna membuka aplikasi.
2. Memilih jenis produksi: **BOM** atau **Manual**.
3. Dua form filter tampil:
   - **Form rentang tanggal**: Tanggal awal dan Tanggal akhir.
   - **Form nomor produksi**: satu kolom isian.
   - Kedua form **boleh diisi atau dikosongkan**.
4. Pengguna menekan **Tampilkan SPK**.
5. Sistem menampilkan _loading_, lalu **tabel daftar produksi** (bagian 5.3).
6. Pada setiap baris, pengguna memilih salah satu aksi:
   - **View** → pop up pratinjau SPK.
   - **Unduh** → file PDF langsung terunduh.
   - **Print** → tab baru terbuka dengan tampilan cetak browser.
7. Layout dokumen dan identitas dokumen yang sedang aktif berlaku pada ketiga aksi.
8. Bila tidak ada hasil atau terjadi error, sistem menampilkan pesan yang jelas dan pengguna dapat mengubah filter lalu mencoba lagi.

### 5.2 Aturan parameter filter

`startdate` dan `enddate` selalu dikirim ke Beecloud. Bila kosong, nilainya diisi otomatis.

| Kondisi yang diisi pengguna                | `startdate`        | `enddate`          | `trxno`  |
| ------------------------------------------ | ------------------ | ------------------ | -------- |
| Tidak ada (kedua form kosong)              | **17 Agustus 1945**| **hari ini**       | tidak ada |
| Hanya nomor produksi                       | **17 Agustus 1945**| **hari ini**       | diisi    |
| Hanya rentang tanggal (awal dan akhir)     | input pengguna     | input pengguna     | tidak ada |
| Rentang tanggal **dan** nomor produksi     | input pengguna     | input pengguna     | diisi    |
| Hanya Tanggal awal _(asumsi)_              | input pengguna     | hari ini           | tidak ada |
| Hanya Tanggal akhir _(asumsi)_             | 17 Agustus 1945    | input pengguna     | tidak ada |

- "**Hari ini**" dihitung pada zona waktu **Asia/Jakarta** saat tombol **Tampilkan SPK** ditekan.
- Aturan default diterapkan di **backend** (`/api/spk-list`) sebagai satu-satunya sumber kebenaran; frontend cukup mengirim apa yang diisi pengguna dan menampilkan petunjuk "Kosong = semua tanggal (17 Agustus 1945 – hari ini)".
- Format tanggal yang dikirim ke Beecloud **dikonfirmasi dari dokumentasi** (diasumsikan `YYYY-MM-DD`).
- Respons `/api/spk-list` memuat **filter efektif** (nilai akhir `startdate`, `enddate`, `trxno`) agar UI dapat menampilkan "Menampilkan produksi 17 Agustus 1945 – 13 Desember 2026".

### 5.3 Sketsa halaman

```
Jenis produksi:  (•) BOM   ( ) Manual

┌─ Rentang tanggal ─────────────────┐   ┌─ Nomor produksi ──────┐
│ Dari [__________]  s/d [_________]│   │ [____________________]│
└───────────────────────────────────┘   └───────────────────────┘
Kosong = semua tanggal (17 Agustus 1945 – hari ini)      [ Tampilkan SPK ]

Menampilkan produksi 17 Agustus 1945 – 13 Desember 2026   Tampil [10 ▾] per halaman
┌────┬────────────────┬──────────────────┬─────────┬─────────────────┬────────────────────┬────────────────────┐
│ No │ Nomor Produksi │ Tanggal          │ Gudang  │ Cabang          │ Customer           │ Aksi               │
├────┼────────────────┼──────────────────┼─────────┼─────────────────┼────────────────────┼────────────────────┤
│ 1  │ PD00001003     │ 11 Desember 2026 │ Gudang  │ Cabang Surabaya │ 01003 - Customer A │ [View][Unduh][Print]│
│ 2  │ PD00001002     │ 11 Desember 2026 │ Gudang  │ -               │ -                  │ [View][Unduh][Print]│
└────┴────────────────┴──────────────────┴─────────┴─────────────────┴────────────────────┴────────────────────┘
                                                            « Sebelumnya  1  2  3  Berikutnya »
Panel lain di halaman: Layout Dokumen · Identitas Dokumen (tidak berubah dari v1.0)
```

### 5.4 Perilaku tiap aksi

| Aksi      | Perilaku                                                                                                                                                                                                                          |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **View**  | Mengambil detail produksi, lalu membuka **pop up** (modal) berisi pratinjau SPK dengan layout aktif. Pop up dapat ditutup lewat tombol tutup, tombol Esc, atau klik di luar pop up. Di mobile, pop up tampil layar penuh.         |
| **Unduh** | Mengambil detail produksi, membuat PDF, lalu **mengunduhnya otomatis** dengan nama `SPK-{trxno}.pdf`. Tidak membuka pratinjau.                                                                                                    |
| **Print** | Membuka **tab baru** yang menampilkan dokumen dalam tampilan cetak bawaan browser. Tab dibuka **langsung saat tombol diklik** (agar tidak diblokir _popup blocker_), lalu diarahkan ke PDF setelah siap. Sistem berusaha memicu dialog cetak otomatis; bila browser menolak, pengguna memakai tombol cetak pada penampil PDF browser. |

Selama proses, tombol aksi yang sedang berjalan menampilkan _loading_ dan tidak dapat diklik ulang; aksi pada baris lain tetap dapat dipakai. Bila pengambilan detail gagal, tampil pesan error di baris/pop up terkait.

## 6. Kebutuhan Fungsional

### 6.1 Perubahan terhadap kebutuhan v1.0

| ID v1.0 | Status                | Keterangan                                                                                                  |
| ------- | --------------------- | ----------------------------------------------------------------------------------------------------------- |
| FR-02   | **Diganti**           | Input ID dihapus; digantikan FR-29 s.d. FR-34.                                                              |
| FR-05   | **Diubah**            | Pratinjau tampil di pop up lewat aksi **View**, bukan panel tetap.                                          |
| FR-06   | **Diubah**            | Unduh PDF dilakukan lewat aksi **Unduh** pada tiap baris daftar.                                            |
| FR-26   | **Diubah**            | Susunan halaman berubah (bagian 5.3). Mobile berurutan: Filter → Daftar Produksi → Layout Dokumen → Identitas Dokumen. |
| Lainnya | Tetap                 | FR-01, FR-03, FR-04, FR-07 s.d. FR-25, FR-27, FR-28 tidak berubah.                                           |

### 6.2 Kebutuhan baru

| ID    | Kebutuhan                                                                                                                                  | Prioritas     |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------- |
| FR-29 | Setelah jenis produksi dipilih, tampil dua form filter: **rentang tanggal** dan **nomor produksi**; tidak ada lagi input ID                 | Wajib         |
| FR-30 | Kedua form bersifat opsional; pengguna dapat menekan **Tampilkan SPK** dengan semua form kosong                                              | Wajib         |
| FR-31 | Backend menerapkan aturan default tanggal sesuai bagian 5.2 (`startdate` 17 Agustus 1945, `enddate` hari ini zona Asia/Jakarta)               | Wajib         |
| FR-32 | Nomor produksi yang diisi dikirim sebagai parameter `trxno` dan dapat digabung dengan rentang tanggal                                       | Wajib         |
| FR-33 | Validasi filter: tanggal harus valid; Tanggal akhir tidak boleh lebih awal dari Tanggal awal; nomor produksi di-_trim_ dan dibatasi karakternya | Wajib         |
| FR-34 | Tombol **Tampilkan SPK** memanggil `/api/spk-list` dan menampilkan tabel; tersedia status _loading_, _kosong_ ("Tidak ada produksi yang cocok"), dan _error_ | Wajib         |
| FR-35 | Kolom tabel: **No** (urut), **Nomor Produksi**, **Tanggal**, **Gudang**, **Cabang**, **Customer**, **Aksi**                                  | Wajib         |
| FR-36 | Nomor urut berlanjut antar halaman paginasi (halaman 2 dimulai dari nomor setelah halaman 1)                                                 | Wajib         |
| FR-37 | Tabel memakai paginasi dengan pilihan ukuran halaman (default 10; pilihan 10 / 25 / 50)                                                      | Wajib         |
| FR-38 | Field Gudang, Cabang, atau Customer yang kosong ditampilkan "-"; Tanggal diformat "11 Desember 2026" (zona Asia/Jakarta)                     | Wajib         |
| FR-39 | Aksi **View** membuka pop up pratinjau SPK dengan layout dan identitas dokumen yang aktif                                                    | Wajib         |
| FR-40 | Aksi **Unduh** mengunduh PDF otomatis bernama `SPK-{trxno}.pdf` tanpa membuka pratinjau                                                     | Wajib         |
| FR-41 | Aksi **Print** membuka tab baru berisi tampilan cetak browser; tab dibuka sinkron dengan klik pengguna                                       | Wajib         |
| FR-42 | Tombol aksi menampilkan _loading_ selama proses dan menampilkan pesan error yang jelas bila gagal                                            | Wajib         |
| FR-43 | Mengganti jenis produksi mengosongkan tabel hasil; isian filter dipertahankan _(asumsi)_                                                     | Sebaiknya ada |
| FR-44 | Detail SPK yang sudah diambil disimpan sementara di memori selama sesi sehingga View / Unduh / Print berulang pada baris yang sama tidak memanggil API lagi | Sebaiknya ada |
| FR-45 | Pop up View menyediakan tombol **Unduh** dan **Print** untuk dokumen yang sedang dilihat                                                     | Sebaiknya ada |

## 7. Kebutuhan Non-Fungsional

**Keamanan**

- Semua ketentuan keamanan v1.0 tetap berlaku (kredensial dan token hanya di server, validasi parameter, tidak ada JSON mentah ke browser).
- **Risiko paparan data meningkat:** dengan daftar produksi, siapa pun dapat menelusuri seluruh produksi (nomor, tanggal, gudang, cabang, customer) tanpa menebak ID. Karena itu `/api/spk-list` **hanya mengembalikan kolom yang tampil di tabel** (ditambah ID internal untuk aksi), membatasi ukuran halaman maksimum (**100**), dan perlu dipasang _rate limit_ (Vercel Firewall). Lihat risiko di bagian 16.
- Nomor produksi disanitasi sebelum diteruskan ke Beecloud (hanya huruf, angka, dan tanda `- _ /`; maksimum 30 karakter).

**Performa**

- Daftar muncul di bawah 5 detik pada jaringan normal; View / Unduh / Print di bawah 5 detik setelah klik (pengambilan detail + pembuatan PDF).
- Karena default mencakup seluruh riwayat (1945 s.d. hari ini), data **wajib dipaginasi**; aplikasi tidak boleh menarik seluruh data sekaligus ke browser.
- Perpindahan layout tidak memicu request API baru (tetap dari v1.0).

**Kompatibilitas & tampilan**

- Browser modern (Chrome, Edge, Firefox, Safari versi terbaru).
- Aksi **Print** bergantung pada penampil PDF bawaan browser; perilaku dialog cetak dapat berbeda antar browser.
- Tabel daftar dapat digulir horizontal di layar sempit, atau berubah menjadi tampilan kartu di mobile _(keputusan desain UI)_.

## 8. Arsitektur & Tech Stack

Tech stack tidak berubah dari v1.0 (React + Vite + Tailwind CSS, Vercel Serverless Functions Node.js, `@react-pdf/renderer`, hosting Vercel).

### Diagram alur

```
Browser (React)
   │  1. Pilih jenis; isi filter (opsional); klik "Tampilkan SPK"
   │     GET /api/spk-list?type=bom|manual&startdate=&enddate=&trxno=&page=&limit=
   ▼
Vercel Function (/api/spk-list.js)
   │  a. Validasi parameter; terapkan default tanggal (17-08-1945 / hari ini WIB)
   │  b. Token dari cache (login bila perlu; retry 401 sekali)
   │  c. GET /v1/produksi/mfg/{bom|manual}?startdate=&enddate=&trxno=
   │  d. mapList(): JSON Beecloud → baris tabel ringkas + id internal
   ▼
Browser: tabel daftar produksi (paginasi)
   │  2. Aksi pada satu baris (memakai id internal baris tersebut)
   │     GET /api/spk?type=bom|manual&id=24        ← endpoint v1.0, tidak berubah
   ▼
mapSpk() → SpkDocument (layout aktif + identitas dokumen)
   ├── View  → pop up PDFViewer
   ├── Unduh → pdf().toBlob() → unduh otomatis SPK-{trxno}.pdf
   └── Print → pdf().toBlob() → tab baru (dibuka saat klik) → tampilan cetak browser
```

## 9. Integrasi Beecloud API

### 9.1 Kredensial & 9.2 Autentikasi

Tidak berubah dari v1.0 (login `POST https://apibc.bee.id/v1/auth/openapi/login`, cache token, pembaruan on-demand dengan retry 401 sekali).

### 9.3 Pengambilan Data

| Keperluan                    | Endpoint                                                                                                          | Status                      |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------- |
| **Daftar produksi BOM**      | `GET https://apibc.bee.id/v1/produksi/mfg/bom` dengan query `startdate`, `enddate`, `trxno`                       | Diketahui; response perlu diverifikasi |
| **Daftar produksi Manual**   | `GET https://apibc.bee.id/v1/produksi/mfg/manual` dengan query `startdate`, `enddate`, `trxno`                    | Diketahui; response perlu diverifikasi |
| Detail produksi BOM          | `GET https://apibc.bee.id/v1/produksi/mfg/bom/view/{id}`                                                          | Tetap (v1.0)                |
| Detail produksi Manual       | `GET https://apibc.bee.id/v1/produksi/mfg/manual/view/{id}`                                                       | Tetap (v1.0)                |

**Endpoint daftar** sudah diketahui (tabel di atas) dengan parameter query `startdate`, `enddate`, dan `trxno`. Hal yang masih harus dipastikan dari dokumentasi atau contoh response Beecloud:

- Format nilai tanggal (diasumsikan `YYYY-MM-DD`).
- Apakah `trxno` dicocokkan **persis** atau **sebagian** (_contains_).
- Mekanisme paginasi (nama parameter halaman/jumlah, total data) atau apakah semua data dikembalikan sekaligus.
- Apakah setiap baris daftar membawa **`id`** internal (diperlukan untuk memanggil endpoint detail) beserta `trxno`, `trxdate`, gudang, cabang, dan customer.

### 9.4 Struktur Response Daftar _(asumsi, diverifikasi saat integrasi)_

Mengikuti pola response v1.0 (`{ status, message, data }`), dengan `data` berupa larik baris produksi. Field baris diasumsikan sama dengan header detail: `id`, `trxno`, `trxdate`, `wh_id.label`, `branch_id.label`, `bp_id.code` / `bp_id.label`. Pemetaan terpusat di `mapList.js` sehingga perubahan struktur hanya menyentuh satu berkas.

### 9.5 Penanganan Error

| Kondisi dari Beecloud                    | Tindakan backend                      | Pesan ke pengguna                                            |
| ---------------------------------------- | ------------------------------------- | ------------------------------------------------------------ |
| HTTP 401                                 | Login ulang sekali, ulangi request    | (transparan)                                                 |
| Daftar kosong                            | Kembalikan 200 dengan `items: []`     | "Tidak ada produksi yang cocok dengan filter."               |
| Detail: HTTP 404 atau `status: false`    | Kembalikan 404                        | "Data produksi tidak ditemukan." (pada baris/pop up terkait) |
| Login gagal / timeout / 5xx              | Kembalikan 502                        | "Layanan Beecloud sedang bermasalah. Coba lagi nanti."       |
| Filter tidak valid                       | Kembalikan 400                        | Pesan validasi pada form (mis. "Tanggal akhir tidak boleh lebih awal dari tanggal awal.") |

### 9.6 Mode Data Contoh (`BEE_MOCK`) & 9.7 Panel Authorization

Panel Authorization tidak berubah. Mode `BEE_MOCK` **diperluas**: `api/_lib/mock.js` menyediakan juga **data daftar produksi** (minimal produksi contoh ID 24, 25, 100, 101, ditambah data tambahan untuk menguji paginasi dan filter tanggal/`trxno`), tetap tidak aktif di production.

## 10. Spesifikasi API Internal

### `GET /api/spk-list` _(baru)_

| Parameter   | Wajib | Keterangan                                                                              |
| ----------- | :---: | --------------------------------------------------------------------------------------- |
| `type`      | ya    | `bom` atau `manual`                                                                     |
| `startdate` | tidak | Tanggal awal; kosong → `1945-08-17`                                                     |
| `enddate`   | tidak | Tanggal akhir; kosong → hari ini (Asia/Jakarta)                                         |
| `trxno`     | tidak | Nomor produksi; kosong → tidak difilter                                                 |
| `page`      | tidak | Nomor halaman, default `1`                                                              |
| `limit`     | tidak | Jumlah per halaman, default `10`, maksimum `100`                                        |

**Contoh respons 200:**

```json
{
  "filter": { "type": "bom", "startdate": "1945-08-17", "enddate": "2026-12-13", "trxno": null },
  "page": 1,
  "limit": 10,
  "total": 2,
  "items": [
    {
      "id": 24,
      "nomor": "PD00001003",
      "tanggal": "11 Desember 2026",
      "gudang": "Gudang",
      "cabang": "Cabang Surabaya",
      "customer": "01003 - Customer A (Non Pajak)"
    },
    {
      "id": 23,
      "nomor": "PD00001002",
      "tanggal": "11 Desember 2026",
      "gudang": "Gudang",
      "cabang": "-",
      "customer": "-"
    }
  ]
}
```

| Status | Arti                                                    |
| ------ | ------------------------------------------------------- |
| 200    | Daftar produksi (dapat kosong)                          |
| 400    | Parameter tidak valid (jenis, tanggal, `trxno`, `limit`) |
| 502    | Login / pemanggilan Beecloud gagal                      |
| 500    | Kesalahan server                                        |

### `GET /api/spk?type={bom|manual}&id={angka}` _(tidak berubah)_

Mengambil detail untuk aksi View, Unduh, dan Print. `id` berasal dari field `id` pada baris daftar. Status kode dan kontrak response sama dengan v1.0.

### `GET/PUT /api/credentials` _(tidak berubah)_

## 11. Template & Mapping Data SPK

Tidak berubah dari v1.0 kecuali tambahan pemetaan tabel daftar di bawah.

| Bagian                                              | Acuan                                   |
| --------------------------------------------------- | --------------------------------------- |
| Layout SPK (4 layout, ukuran halaman, pemilihan)    | v1.0 bagian 11.1                        |
| Mapping field header, bahan baku, hasil produksi    | v1.0 bagian 11.2                        |
| Objek hasil mapping detail                          | v1.0 bagian 11.3                        |
| Identitas dokumen (disimpan lokal)                  | v1.0 bagian 11.4                        |

### 11.5 Mapping Tabel Daftar Produksi _(baru)_

| Kolom tabel    | Sumber JSON _(diverifikasi)_   | Catatan                                              |
| -------------- | ------------------------------ | ---------------------------------------------------- |
| No             | dihitung                       | `(page − 1) × limit + urutan baris`                  |
| Nomor Produksi | `trxno`                        |                                                      |
| Tanggal        | `trxdate`                      | Konversi ke zona **Asia/Jakarta** (seperti v1.0)     |
| Gudang         | `wh_id.label`                  | Kosong → "-"                                         |
| Cabang         | `branch_id.label`              | `null` → "-" (mis. produksi Manual)                  |
| Customer       | `bp_id.code` + `bp_id.label`   | `null` → "-" (mis. produksi Manual)                  |
| Aksi           | —                              | Tombol View, Unduh, Print; membawa `id` internal baris |

_Urutan default tabel: tanggal terbaru lebih dulu, lalu nomor produksi menurun (asumsi)._

## 12. Struktur Proyek

Struktur v1.0 dipertahankan. Tambahan dan perubahan:

```
├── api/
│   ├── spk-list.js               # BARU: validasi filter + default tanggal + handler
│   └── _lib/
│       ├── mapList.js            # BARU: JSON daftar Beecloud → baris tabel ringkas
│       ├── dateRange.js          # BARU: default 17-08-1945 / hari ini (WIB), validasi rentang
│       └── mock.js               # DIUBAH: tambah data daftar produksi
├── src/
│   ├── components/
│   │   ├── SearchForm.jsx        # DIUBAH: pilih jenis + form tanggal + form nomor produksi
│   │   ├── ProductionList.jsx    # BARU: tabel daftar + paginasi + tombol aksi
│   │   ├── SpkModal.jsx          # BARU: pop up pratinjau (View)
│   │   └── SpkPreview.jsx        # DIUBAH: dipakai di dalam pop up, bukan panel tetap
│   ├── lib/
│   │   └── spkActions.js         # BARU: ambil detail, buat PDF blob, unduh, buka tab cetak
│   └── hooks/
│       └── useSpkList.js         # BARU: state filter, loading, paginasi
└── tests/
    ├── dateRange.test.mjs        # BARU: aturan default tanggal dan validasi
    └── mapList.test.mjs          # BARU: pemetaan baris daftar
```

## 13. Konfigurasi & Deployment

Tidak ada environment variable baru; `BEE_MOCK` dan variabel kredensial tidak berubah. Konstanta tanggal awal default (`1945-08-17`) disimpan di `api/_lib/dateRange.js`. Perlu dipertimbangkan batas waktu eksekusi fungsi Vercel karena pengambilan daftar untuk rentang yang sangat panjang dapat lebih lama.

## 14. Kriteria Penerimaan

**Filter dan daftar**

- [ ] Setelah memilih BOM atau Manual, muncul form rentang tanggal dan form nomor produksi; **tidak ada** input ID.
- [ ] Dengan kedua form kosong, **Tampilkan SPK** menghasilkan daftar dengan `startdate` = 1945-08-17 dan `enddate` = tanggal hari ini (Asia/Jakarta).
- [ ] Dengan hanya nomor produksi diisi, daftar memuat produksi dengan `trxno` tersebut; tanggal tetap default.
- [ ] Dengan rentang tanggal diisi, daftar hanya memuat produksi dalam rentang tersebut.
- [ ] Tanggal akhir lebih awal dari tanggal awal ditolak dengan pesan yang jelas.
- [ ] Tabel memuat kolom: No, Nomor Produksi, Tanggal, Gudang, Cabang, Customer, Aksi.
- [ ] Nomor urut berlanjut di halaman berikutnya; ukuran halaman 10 / 25 / 50 berfungsi.
- [ ] Hasil kosong menampilkan "Tidak ada produksi yang cocok dengan filter."
- [ ] Produksi Manual menampilkan "-" pada Cabang dan Customer, tanpa teks "null".
- [ ] Tanggal pada tabel benar (ID 24 → 11 Desember 2026, bukan 10).

**Aksi**

- [ ] **View** membuka pop up pratinjau dengan layout dan identitas dokumen yang aktif; pop up dapat ditutup lewat tombol, Esc, dan klik di luar.
- [ ] **Unduh** mengunduh `SPK-{trxno}.pdf` secara otomatis, isinya identik dengan pratinjau.
- [ ] **Print** membuka tab baru dengan tampilan cetak browser; tab tidak diblokir _popup blocker_ pada Chrome dan Edge.
- [ ] Tombol aksi menampilkan _loading_ dan tidak dapat diklik ganda; kegagalan menampilkan pesan error.
- [ ] Mengganti layout lalu menjalankan View / Unduh / Print memakai layout yang baru tanpa memanggil ulang API daftar.

**Keamanan dan platform**

- [ ] Respons `/api/spk-list` hanya memuat `id` internal dan kolom tabel; tidak memuat `cost`, `created_by`, atau `reserved_*`.
- [ ] `limit` di atas 100 ditolak atau dipotong menjadi 100.
- [ ] Client Secret dan access token tidak muncul di kode frontend, tab Network browser, maupun repository.
- [ ] Mode `BEE_MOCK=true` menyajikan daftar contoh yang dapat difilter dan dipaginasi tanpa kredensial; tidak aktif di production.
- [ ] Aplikasi berjalan di Vercel production tanpa error CORS; `npm run build` dan `npm test` lulus.

## 15. Milestone

| Tahap                  | Isi                                                                                                | Status |
| ---------------------- | -------------------------------------------------------------------------------------------------- | ------ |
| 1–10                   | Setup hingga operasional (lihat v1.0)                                                              | Selesai |
| 11. Kontrak list       | Endpoint daftar sudah diketahui; verifikasi format tanggal, paginasi, struktur response, dan field `id` dari contoh response | Berjalan |
| 12. Backend list       | `dateRange.js`, `mapList.js`, `/api/spk-list`, perluasan `mock.js`, pengujian                       | Belum  |
| 13. Frontend filter    | Form tanggal dan nomor produksi, `useSpkList`, tabel + paginasi                                     | Belum  |
| 14. Aksi dokumen       | `SpkModal` (View), unduh otomatis, buka tab cetak, status loading/error                             | Belum  |
| 15. Pengujian & deploy | Uji BOM & Manual, filter, paginasi, popup blocker, rentang panjang; set env dan deploy production   | Belum  |

## 16. Risiko

| Risiko                                                                 | Dampak                                                       | Mitigasi                                                                                                   |
| ---------------------------------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Struktur response daftar Beecloud belum diverifikasi (format tanggal, paginasi, field `id`) | Tahap 12 tertunda; mapping harus diubah                      | Minta contoh response (tahap 11); mapping terpusat di `mapList.js`                                         |
| Default 1945 s.d. hari ini menarik data sangat banyak                  | Respons lambat, timeout fungsi, tabel berat                  | Paginasi di sisi Beecloud bila tersedia; batas `limit` 100; pesan _loading_ jelas; rentang default dapat dipersempit bila perlu |
| **Daftar publik memperluas paparan data tanpa login**                  | Semua produksi (nomor, customer, cabang) dapat ditelusuri    | Hanya kolom tabel yang dikirim; batas ukuran halaman; _rate limit_ Vercel Firewall; pertimbangkan proteksi akses sederhana |
| Beecloud tidak menyertakan `id` pada baris daftar                      | Aksi tidak dapat memanggil endpoint detail                   | Cari lewat `trxno` atau minta field `id`; tentukan di tahap 11                                             |
| `trxno` dicocokkan persis, bukan sebagian                              | Pengguna harus mengetik nomor lengkap                        | Tampilkan petunjuk di form; sesuaikan perilaku setelah dikonfirmasi                                        |
| _Popup blocker_ memblokir tab cetak                                    | Aksi Print tidak membuka tab                                 | Buka tab sinkron saat klik; tampilkan pesan bantuan bila gagal                                             |
| Dialog cetak otomatis ditolak browser                                  | Pengguna harus menekan tombol cetak manual                   | Dokumentasikan; penampil PDF browser menyediakan tombol cetak                                              |
| Pembuatan PDF di browser lambat untuk dokumen panjang                  | Aksi terasa lama                                             | Status _loading_ per tombol; cache detail dan blob selama sesi (FR-44)                                      |
| Risiko v1.0 lainnya                                                    | —                                                            | Tetap berlaku (lihat v1.0 bagian 16)                                                                       |

## 17. Keputusan & Pertanyaan Terbuka

### Sudah diputuskan (dari permintaan update)

| Topik                       | Keputusan                                                                                              |
| --------------------------- | ------------------------------------------------------------------------------------------------------ |
| Input ID                    | Dihapus                                                                                                |
| Filter                      | Dua form: rentang tanggal dan nomor produksi; keduanya opsional                                        |
| Default tanggal             | `startdate` 17 Agustus 1945; `enddate` hari ini                                                        |
| Hanya nomor produksi        | Tanggal default + parameter `trxno`                                                                    |
| Rentang diisi               | Menampilkan produksi dalam rentang tersebut                                                            |
| Kolom tabel                 | No urut, Nomor Produksi, Tanggal, Gudang, Cabang, Customer, Aksi                                       |
| Aksi **View**               | Pop up                                                                                                 |
| Aksi **Unduh**              | Unduh otomatis dalam bentuk PDF                                                                        |
| Aksi **Print**              | Tab baru dengan tampilan cetak browser                                                                 |
| Endpoint daftar BOM         | `GET https://apibc.bee.id/v1/produksi/mfg/bom`                                                          |
| Endpoint daftar Manual      | `GET https://apibc.bee.id/v1/produksi/mfg/manual`                                                       |

### Asumsi default (dapat diubah kapan saja)

- Bila hanya satu sisi tanggal diisi, sisi lainnya memakai default sendiri (bagian 5.2).
- Bila rentang tanggal **dan** nomor produksi diisi, keduanya digabung sebagai filter.
- Format tanggal ke Beecloud `YYYY-MM-DD`; "hari ini" memakai zona Asia/Jakarta.
- Ukuran halaman default 10 baris; maksimum 100.
- Urutan default tabel: tanggal terbaru lebih dulu.
- Mengganti jenis produksi mengosongkan tabel tetapi mempertahankan isian filter.
- Tombol berlabel **Tampilkan SPK** (lihat pertanyaan 2).

### Masih terbuka

1. **Contoh response daftar produksi** dari kedua endpoint (data boleh disensor): format tanggal yang diterima, mekanisme paginasi, struktur baris, dan apakah baris membawa `id`. Ini penentu utama tahap 11.
2. **Label tombol:** permintaan menyebut "Tampilkan SK". Dokumen ini memakai **"Tampilkan SPK"**; mohon konfirmasi.
3. **Pencocokan nomor produksi:** persis atau sebagian?
4. **Proteksi akses:** karena daftar membuka seluruh produksi, apakah aplikasi tetap sepenuhnya publik, atau diberi pembatas sederhana (mis. kata sandi bersama atau pembatasan IP)?
5. **Sinkronisasi layout dengan desain terbaru:** v1.0 masih mencantumkan tabel 8 kolom dengan **Keterangan** dan layout A5 lanskap `a5-compact`. Keputusan desain terbaru (kolom Keterangan dihapus, **PID** di samping nama item, serta layout kertas dot matrix 9,5 × 5,5 inci dengan judul di kanan atas dan tanpa logo) **belum tercermin** di v1.0 maupun di dokumen ini. Perlu ditentukan apakah pembaruan itu dimasukkan ke versi ini atau versi berikutnya.
6. **Verifikasi saat pengujian** (dari v1.0): bentuk response login dan response error Beecloud.
7. **Identitas produksi:** nilai bawaan `src/config/company.js` masih placeholder.

## 18. Riwayat Versi

| Versi   | Tanggal     | Ringkasan                                                                                                                                              |
| ------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0.3     | 11 Des 2026 | Layout SPK A4 disetujui; asumsi default dirapikan.                                                                                                     |
| 1.0     | 13 Des 2026 | Multi-layout A4/A5, kolom PID, identitas dokumen, panel Authorization, mode `BEE_MOCK`, pagination per layout.                                        |
| **1.1** | 13 Des 2026 | **Update flow:** input ID diganti filter rentang tanggal + nomor produksi (opsional), tabel daftar produksi, aksi View / Unduh / Print, endpoint `/api/spk-list`, default tanggal 17 Agustus 1945 – hari ini. |

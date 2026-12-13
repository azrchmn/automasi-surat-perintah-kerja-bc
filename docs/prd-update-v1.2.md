# PRD Update Sistem SPK v1.2 (Konsolidasi)

|                        |                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------- |
| **Versi**              | 1.2 (Konsolidasi seluruh update)                                                      |
| **Tanggal**            | 13 Desember 2026                                                                      |
| **Status**             | Diimplementasikan; siap produksi                                                      |
| **Sumber data**        | Beecloud 3.0 Open API                                                                 |
| **Dokumen dasar**      | `prd.md` v0.3 (11 Desember 2026)                                                       |
| **Layout SPK**         | Satu layout A4 potret "Grafik Report"                                                  |
| **Referensi desain**   | `layout_spk/spk-a4-grafik-report/`                                                    |
| **Menggantikan**       | `prd-update-sistem-v1.0.md` (v1.0) dan `prd-update-flow.md` (v1.1)                    |

> **Catatan nama berkas:** berkas ini diminta dengan nama `prd-update-v1.0.md`. Nomor versi di
> dalamnya adalah **1.2** karena menggabungkan update v1.0, v1.1, dan penyesuaian akhir yang
> sudah ada di sistem sekarang. Riwayat lengkapnya ada di bagian 18.

**Perubahan dari v0.3 (ringkas):**

1. **Alur pencarian berubah total.** Input ID produksi dihapus dan diganti filter **rentang
   tanggal** dan **nomor produksi** (keduanya opsional), tombol **Tampilkan SPK**, lalu **tabel
   daftar produksi** dengan paginasi.
2. **Tiga aksi dokumen per baris:** **View** (pop up pratinjau), **Unduh** (PDF otomatis), dan
   **Print** (tab baru dengan tampilan cetak browser).
3. **Pratinjau bukan lagi panel tetap.** `SpkPreview` dihapus; pratinjau hanya tampil di pop up
   aksi View.
4. **Satu layout dokumen.** Empat layout lama (3 A4 potret + 1 A5 lanskap), panel **Layout
   Dokumen**, preferensi layout di `localStorage`, dan thumbnail layout **dihapus seluruhnya**.
   Layout yang dipakai sekarang hanya **A4 potret Grafik Report** sesuai `layout_spk`.
5. **Kolom PID ditambahkan** pada tabel bahan baku dan hasil produksi; kolom **Keterangan**
   pada tabel item dihapus (tabel item menjadi 7 kolom).
6. **Identitas dokumen tetap ada**, tetapi panelnya dipindah ke dalam kartu **Parameter SPK**,
   sehingga tabel daftar produksi memakai lebar penuh.
7. **Kolom Gudang, Cabang, dan Customer pada tabel daftar diambil dari endpoint detail per ID**
   (`/v1/produksi/mfg/{bom|manual}/view/{id}`), bukan dari response daftar.
8. **Endpoint baru `GET /api/spk-list`** untuk daftar produksi; `GET /api/spk` tetap dipakai
   untuk detail ketiga aksi.
9. **Panel Authorization** untuk membaca/menulis kredensial di `.env.local` saat pengembangan
   lokal dan **mode data contoh** (`BEE_MOCK`) yang diperluas untuk daftar produksi.
10. **Mesin pagination tunggal** untuk layout tunggal; estimasi tinggi baris, kop, dan blok
    penutup dikalibrasi agar dokumen panjang tidak meluap atau menghasilkan halaman kosong.

---

## 1. Ringkasan

Aplikasi web untuk membuat dokumen **Surat Perintah Kerja (SPK)** dalam format PDF dari data
produksi Beecloud 3.0. Pengguna memilih jenis produksi (**BOM** atau **Manual**), menyaring daftar
dengan rentang tanggal dan/atau nomor produksi (boleh dikosongkan), lalu menekan **Tampilkan
SPK**. Sistem menampilkan tabel daftar produksi; dari setiap baris pengguna dapat **melihat**,
**mengunduh**, atau **mencetak** SPK. Aplikasi dapat diakses siapa saja tanpa login.

Dokumen SPK memakai satu layout A4 potret bergaya **Grafik Report** (hitam putih) dengan kop
perusahaan, tabel informasi, tabel bahan baku/hasil produksi, kotak keterangan/catatan, dan blok
tanda tangan. Identitas kop surat dan nama penanda tangan dapat diisi dari panel Identitas
Dokumen yang berada di dalam kartu Parameter SPK.

## 2. Latar Belakang & Masalah

- Data produksi sudah ada di Beecloud, tetapi pembuatan SPK masih manual: menyalin data satu per
  satu ke dokumen.
- Penyalinan manual rawan salah ketik dan memakan waktu.
- Format SPK perlu seragam di setiap pembuatan.
- Pengguna di lapangan lebih mengenal **nomor produksi** dan **tanggal** daripada **ID internal**
  Beecloud, sehingga pencarian tidak boleh bergantung pada ID.
- Pengguna sering perlu melihat beberapa produksi dalam satu periode, lalu memilih dokumen mana
  yang akan dilihat, diunduh, atau dicetak.
- Identitas perusahaan dan nama penanda tangan belum tersedia saat pengembangan awal sehingga
  perlu dapat diisi tanpa mengubah kode.
- Kebutuhan tampilan dokumen akhirnya cukup satu format resmi (A4 potret hitam putih), sehingga
  pemilihan layout dianggap menambah kompleksitas tanpa manfaat.

## 3. Tujuan & Non-Tujuan

### Tujuan

1. Menemukan produksi tanpa mengetahui ID, cukup dengan rentang tanggal dan/atau nomor produksi.
2. Menampilkan daftar produksi dengan satu klik meski semua filter dikosongkan.
3. Dari daftar, pengguna dapat **View**, **Unduh**, dan **Print** SPK tanpa langkah tambahan.
4. Data pada SPK sesuai dengan Beecloud tanpa input ulang.
5. Kredensial dan access token Beecloud tidak pernah terekspos ke browser.
6. Access token diperbarui otomatis tanpa intervensi manual.
7. Satu layout dokumen resmi yang konsisten: A4 potret Grafik Report.
8. Identitas kop surat, logo, dan nama tanda tangan dapat dilengkapi dari aplikasi dan tersimpan
   lokal.
9. Aplikasi dapat di-deploy ke Vercel.

### Non-Tujuan

- Mengedit atau menulis data kembali ke Beecloud (hanya membaca).
- Menyimpan riwayat SPK atau memakai database sendiri.
- Login / manajemen pengguna.
- Pembuatan SPK massal dalam satu klik (aksi dilakukan per baris produksi).
- Tanda tangan digital / alur persetujuan.
- Sinkronisasi identitas perusahaan antar perangkat.
- Filter selain rentang tanggal dan nomor produksi (mis. gudang, cabang, customer).
- Pemilihan layout atau ukuran kertas oleh pengguna.

## 4. Pengguna

| Peran                    | Kebutuhan                                                                                                   |
| ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| **Pengguna umum**        | Memilih jenis produksi, menyaring daftar, lalu View / Unduh / Print SPK. Akses terbuka, tanpa login.        |
| **Operator dokumen**     | Mengisi identitas kop surat dan nama penanda tangan agar PDF siap cetak.                                    |
| **Administrator sistem** | Membuat API credentials di Beecloud dan mengisinya ke environment variable di Vercel.                       |
| **Developer lokal**      | Mengisi kredensial lewat panel Authorization atau memakai mode data contoh (`BEE_MOCK`).                    |

## 5. Alur Pengguna

### 5.1 Alur utama

1. Pengguna membuka aplikasi.
2. Memilih jenis produksi: **BOM** atau **Manual**.
3. Mengisi filter (opsional):
   - **Rentang tanggal**: Tanggal awal dan Tanggal akhir.
   - **Nomor produksi**: satu kolom isian.
4. Menekan **Tampilkan SPK**.
5. Sistem menampilkan _loading_, lalu **tabel daftar produksi** (bagian 5.3).
6. Pada setiap baris, pengguna memilih salah satu aksi:
   - **View** → pop up pratinjau SPK.
   - **Unduh** → file PDF langsung terunduh.
   - **Print** → tab baru terbuka dengan tampilan cetak browser.
7. Identitas dokumen yang sedang aktif berlaku pada ketiga aksi.
8. Bila tidak ada hasil atau terjadi error, sistem menampilkan pesan yang jelas dan pengguna dapat
   mengubah filter lalu mencoba lagi.

### 5.2 Aturan parameter filter

`startdate` dan `enddate` selalu dikirim ke Beecloud. Bila kosong, nilainya diisi otomatis.

| Kondisi yang diisi pengguna            | `startdate`         | `enddate`    | `trxno`  |
| -------------------------------------- | ------------------- | ------------ | -------- |
| Tidak ada (kedua form kosong)          | **17 Agustus 1945** | **hari ini** | tidak ada |
| Hanya nomor produksi                   | **17 Agustus 1945** | **hari ini** | diisi    |
| Hanya rentang tanggal (awal dan akhir)  | input pengguna      | input pengguna | tidak ada |
| Rentang tanggal **dan** nomor produksi | input pengguna      | input pengguna | diisi    |
| Hanya Tanggal awal _(asumsi)_          | input pengguna      | hari ini     | tidak ada |
| Hanya Tanggal akhir _(asumsi)_         | 17 Agustus 1945     | input pengguna | tidak ada |

- "**Hari ini**" dihitung pada zona waktu **Asia/Jakarta**.
- Aturan default diterapkan di **backend** (`/api/spk-list`) sebagai satu-satunya sumber kebenaran;
  frontend cukup mengirim apa yang diisi pengguna.
- Format tanggal yang dikirim ke Beecloud: `YYYY-MM-DD`.
- Response `/api/spk-list` memuat **filter efektif** agar UI dapat menampilkan
  "Menampilkan produksi 17 Agustus 1945 – 13 Desember 2026".

### 5.3 Susunan halaman

```
Header: SPK Generator · Akses publik · [Authorization]

┌─ Parameter SPK ─────────────────────────────────────────────────────────────┐
│ Jenis produksi: (•) BOM  ( ) Manual                                           │
│ Dari tanggal [____]  Sampai tanggal [____]  Nomor produksi [____________]     │
│                                            [ Tampilkan SPK ]                 │
│ Kosong = semua tanggal (17 Agustus 1945 – hari ini)                          │
│──────────────────────────────────────────────────────────────────────────────│
│ Identitas Dokumen (dapat dilipat)                                             │
│ Kop surat, logo & nama tanda tangan · Opsional                                │
│ [logo] [Unggah logo]  Nama perusahaan · Alamat · Telepon · Email              │
│ Diperiksa oleh · Disetujui oleh                        [Hapus data]            │
└──────────────────────────────────────────────────────────────────────────────┘

┌─ Daftar Produksi ───────────────────────────────────────── Tampil [10 ▾] ────┐
│ Menampilkan produksi 17 Agustus 1945 – 13 Desember 2026                      │
│ No │ Nomor Produksi │ Tanggal │ Gudang │ Cabang │ Customer │ Aksi            │
│ 1  │ PD00001003     │ ...     │ ...    │ ...    │ ...      │ View/Unduh/Print │
│ « Sebelumnya 1 2 3 Berikutnya »                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

Identitas Dokumen sengaja berada di kartu yang sama dengan Parameter SPK agar tabel daftar
produksi dapat memakai lebar penuh. Di mobile urutannya: Parameter SPK (termasuk identitas) →
Daftar Produksi.

### 5.4 Perilaku tiap aksi

| Aksi      | Perilaku                                                                                                                                                                                                                          |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **View**  | Mengambil detail produksi, lalu membuka **pop up** (modal) berisi pratinjau SPK. Pop up dapat ditutup lewat tombol tutup, tombol Esc, atau klik di luar pop up. Di mobile pop up tampil layar penuh. Pop up juga menyediakan tombol **Unduh** dan **Print**. |
| **Unduh** | Mengambil detail produksi, membuat PDF, lalu **mengunduhnya otomatis** dengan nama `SPK-{trxno}.pdf`. Tidak membuka pratinjau.                                                                                                    |
| **Print** | Membuka **tab baru** yang menampilkan dokumen dalam tampilan cetak bawaan browser. Tab dibuka **langsung saat tombol diklik** (agar tidak diblokir _popup blocker_), lalu diarahkan ke PDF setelah siap. Sistem berusaha memicu dialog cetak otomatis; bila browser menolak, pengguna memakai tombol cetak pada penampil PDF browser. |

Selama proses, tombol aksi yang sedang berjalan menampilkan _loading_ dan tidak dapat diklik
ulang; aksi pada baris lain tetap dapat dipakai. Bila pengambilan detail gagal, tampil pesan error
di area daftar/pop up terkait. Detail yang sudah diambil disimpan sementara di memori per sesi
sehingga aksi berulang pada baris yang sama tidak memanggil API lagi.

## 6. Kebutuhan Fungsional

### 6.1 Daftar kebutuhan terpadu

Status "Dihapus" berarti fitur pernah ada di v1.0/v1.1 tetapi sudah tidak ada di sistem sekarang.

| ID    | Kebutuhan                                                                                                                                  | Status  | Prioritas     |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------- | ------------- |
| FR-01 | Pengguna dapat memilih jenis produksi (BOM / Manual)                                                                                       | Tetap   | Wajib         |
| FR-02 | Input ID produksi divalidasi (tidak kosong, hanya angka)                                                                                    | **Dihapus** | —         |
| FR-03 | Sistem mengambil data detail dari endpoint Beecloud sesuai jenis produksi                                                                   | Tetap   | Wajib         |
| FR-04 | Sistem memetakan response JSON ke field template SPK (bagian 11.2)                                                                          | Tetap   | Wajib         |
| FR-05 | Pratinjau SPK tampil di pop up aksi **View**, bukan panel tetap                                                                              | Diubah  | Wajib         |
| FR-06 | Pengguna dapat mengunduh SPK sebagai PDF melalui aksi **Unduh**                                                                             | Diubah  | Wajib         |
| FR-07 | Nama file PDF otomatis: `SPK-{trxno}.pdf`                                                                                                    | Tetap   | Wajib         |
| FR-08 | Status _loading_ dan pesan error yang jelas (ID tidak ditemukan, Beecloud bermasalah, jaringan bermasalah)                                   | Tetap   | Wajib         |
| FR-09 | Bila data panjang, PDF berlanjut ke halaman berikutnya; header tabel diulang; blok tanda tangan tidak terpotong                              | Tetap   | Wajib         |
| FR-10 | Aplikasi dapat diakses tanpa login                                                                                                           | Tetap   | Wajib         |
| FR-11 | Access token Beecloud diperbarui otomatis (bagian 9.2)                                                                                      | Tetap   | Wajib         |
| FR-12 | Field kosong (`null` / string kosong) tampil "-" atau disembunyikan, tidak pernah "null"                                                      | Tetap   | Wajib         |
| FR-13 | Nomor halaman "Halaman x dari y" di footer bila SPK lebih dari satu halaman                                                                  | Tetap   | Sebaiknya ada |
| FR-14 | Pengguna dapat memilih layout SPK yang dikelompokkan per ukuran kertas (A4/A5)                                                               | **Dihapus** | —         |
| FR-15 | Tersedia 4 layout: Klasik Navy, Formal Grid, Modern Biru (A4), Monospace Kompak (A5)                                                         | **Dihapus** | —         |
| FR-16 | Ukuran halaman PDF mengikuti layout aktif (A4 potret / A5 lanskap)                                                                           | **Dihapus** | —         |
| FR-17 | Pilihan layout tersimpan di browser (`spk-layout-v1`)                                                                                        | **Dihapus** | —         |
| FR-18 | Preferensi layout terpisah dari identitas dokumen                                                                                            | **Dihapus** | —         |
| FR-19 | Tabel bahan baku dan hasil produksi menampilkan kolom **PID**                                                                               | Tetap   | Wajib         |
| FR-20 | Pengguna dapat mengisi identitas perusahaan (nama, alamat, telepon, email) dan logo; tersimpan di browser                                    | Tetap   | Wajib         |
| FR-21 | Pengguna dapat mengisi nama "Diperiksa oleh" dan "Disetujui oleh" untuk blok tanda tangan                                                   | Tetap   | Wajib         |
| FR-22 | Panel Authorization membaca/menulis `.env.local`, hanya pada server pengembangan lokal                                                       | Tetap   | Wajib         |
| FR-23 | Mode data contoh (`BEE_MOCK`) menyediakan data uji tanpa kredensial dan tidak aktif di production                                            | Tetap   | Wajib         |
| FR-24 | Layout A5 tidak menampilkan logo; kontak perusahaan satu baris                                                                                | **Dihapus** | —         |
| FR-25 | Layout A5 memuat data contoh dalam tepat 1 halaman                                                                                            | **Dihapus** | —         |
| FR-26 | Tata letak responsif: panel Parameter SPK (termasuk Identitas Dokumen) di atas, tabel daftar produksi lebar penuh; di mobile satu kolom berurutan | **Diubah** | Wajib      |
| FR-27 | Setelah kredensial Authorization disimpan, panel menampilkan konfirmasi keberhasilan                                                          | Tetap   | Sebaiknya ada |
| FR-28 | Data master dari API yang kosong ditampilkan "-" pada semua field dokumen                                                                     | Tetap   | Wajib         |
| FR-29 | Setelah jenis produksi dipilih, tampil dua form filter: rentang tanggal dan nomor produksi; tidak ada input ID                               | **Baru** | Wajib        |
| FR-30 | Kedua form opsional; pengguna dapat menekan **Tampilkan SPK** dengan semua form kosong                                                        | **Baru** | Wajib        |
| FR-31 | Backend menerapkan default tanggal (17 Agustus 1945 / hari ini Asia/Jakarta)                                                                  | **Baru** | Wajib        |
| FR-32 | Nomor produksi dikirim sebagai `trxno` dan dapat digabung dengan rentang tanggal                                                              | **Baru** | Wajib        |
| FR-33 | Validasi filter: tanggal valid; akhir ≥ awal; nomor produksi di-trim dan dibatasi karakternya                                                | **Baru** | Wajib        |
| FR-34 | **Tampilkan SPK** memanggil `/api/spk-list` dan menampilkan tabel dengan status loading/kosong/error                                          | **Baru** | Wajib        |
| FR-35 | Kolom tabel: No, Nomor Produksi, Tanggal, Gudang, Cabang, Customer, Aksi                                                                      | **Baru** | Wajib        |
| FR-36 | Nomor urut berlanjut antar halaman paginasi                                                                                                   | **Baru** | Wajib        |
| FR-37 | Paginasi dengan pilihan ukuran halaman (default 10; 10 / 25 / 50)                                                                             | **Baru** | Wajib        |
| FR-38 | Field Gudang/Cabang/Customer kosong tampil "-"; tanggal diformat "11 Desember 2026" (Asia/Jakarta)                                             | **Baru** | Wajib        |
| FR-39 | Aksi **View** membuka pop up pratinjau SPK dengan identitas dokumen yang aktif                                                                | **Baru** | Wajib        |
| FR-40 | Aksi **Unduh** mengunduh `SPK-{trxno}.pdf` otomatis tanpa membuka pratinjau                                                                    | **Baru** | Wajib        |
| FR-41 | Aksi **Print** membuka tab baru berisi tampilan cetak browser; tab dibuka sinkron dengan klik                                                | **Baru** | Wajib        |
| FR-42 | Tombol aksi menampilkan loading dan pesan error yang jelas bila gagal                                                                          | **Baru** | Wajib        |
| FR-43 | Mengganti jenis produksi mengosongkan tabel; isian filter dipertahankan                                                                        | **Baru** | Sebaiknya ada |
| FR-44 | Detail SPK disimpan sementara di memori sesi sehingga aksi berulang tidak memanggil API lagi                                                  | **Baru** | Sebaiknya ada |
| FR-45 | Pop up View menyediakan tombol **Unduh** dan **Print**                                                                                         | **Baru** | Sebaiknya ada |
| FR-46 | Hanya tersedia **satu layout**: A4 potret Grafik Report; tidak ada pemilihan layout di UI mana pun                                            | **Baru** | Wajib        |
| FR-47 | Panel Identitas Dokumen berada di dalam kartu Parameter SPK; tabel daftar produksi memakai lebar penuh                                        | **Baru** | Wajib        |
| FR-48 | Kolom Gudang, Cabang, Customer tabel daftar diambil dari endpoint detail per ID (view/{id}), dengan fallback bila gagal                        | **Baru** | Wajib        |
| FR-49 | Tabel item memakai 7 kolom (tanpa Keterangan): No, Kode, Nama, PID, Qty, Satuan, Gudang                                                       | **Baru** | Wajib        |

### 6.2 Fitur yang dihapus

| Fitur lama                                                        | Alasan penghapusan                                                     |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Input ID produksi                                                 | Pengguna tidak mengetahui ID internal; diganti filter tanggal/nomor.   |
| Panel **Layout Dokumen** dan pemilih layout per ukuran kertas      | Satu layout resmi sudah ditetapkan.                                     |
| Layout **Klasik Navy**, **Formal Grid**, **Modern Biru** (A4)       | Digantikan layout Grafik Report.                                        |
| Layout **Monospace Kompak** (A5 lanskap)                            | Ukuran A5 lanskap tidak lagi dipakai.                                    |
| Preferensi layout `spk-layout-v1` di `localStorage`                | Tidak ada layout yang perlu dipilih.                                    |
| Thumbnail layout di `public/layouts/`                               | Panel pemilih layout sudah dihapus.                                      |
| Panel pratinjau tetap (`SpkPreview.jsx`)                            | Pratinjau hanya di pop up View.                                          |
| Hook `useDebouncedValue`                                           | Tidak dipakai lagi setelah alur berubah.                                 |
| Kolom **Keterangan** pada tabel bahan baku/hasil produksi          | Mengikuti desain Grafik Report; diganti PID di samping nama item.       |
| Dispatcher layout (`SpkDocument` memilih modul layout)             | Hanya ada satu modul layout.                                            |
| Unduhan memakai `PDFDownloadLink`                                   | Diganti `pdf().toBlob()` agar Unduh/Print/Preview memakai dokumen sama. |

## 7. Kebutuhan Non-Fungsional

**Keamanan**

- `Client ID`, `Client Secret`, `UUID`, dan `access_token` hanya ada di server (environment
  variable / memori fungsi), tidak pernah dikirim ke browser.
- Semua pemanggilan Beecloud dilakukan dari backend.
- Parameter `type`, `id`, `startdate`, `enddate`, `trxno`, `page`, dan `limit` divalidasi di
  backend sebelum membentuk URL.
- Karena aplikasi publik, backend **hanya mengembalikan field yang dibutuhkan** (hasil mapping),
  bukan JSON mentah Beecloud. `cost`, `created_by`, `reserved_*`, dan ID internal lain tidak ikut
  dikirim (kecuali `id` baris yang diperlukan untuk aksi).
- `/api/spk-list` hanya mengembalikan kolom tabel + `id` internal; `limit` maksimum **100**.
- `trxno` disanitasi (hanya huruf, angka, `- _ /`; maksimum 30 karakter).
- Error ke browser tidak membocorkan detail internal; detail teknis hanya di log server.
- Panel Authorization hanya dapat menulis kredensial pada server pengembangan lokal; di deployment
  panel baca-saja.
- Identitas perusahaan, logo, dan nama tanda tangan hanya disimpan di `localStorage` browser dan
  tidak pernah dikirim ke server.

**Performa**

- Daftar muncul di bawah 5 detik pada jaringan normal; View / Unduh / Print di bawah 5 detik
  setelah klik.
- Karena default mencakup seluruh riwayat (1945 s.d. hari ini), data **wajib dipaginasi**; aplikasi
  tidak menarik seluruh data sekaligus ke browser.
- Token di-_cache_ di memori fungsi agar tidak login di setiap request.
- Detail per baris tabel diambil paralel dengan batas 10 permintaan bersamaan dan di-cache per
  request untuk ID yang sama.
- Detail SPK di browser di-cache di memori sesi sehingga aksi berulang tidak memanggil API lagi.
- Tidak ada lagi request akibat perpindahan layout (layout sudah tunggal).

**Kompatibilitas & tampilan**

- Browser modern (Chrome, Edge, Firefox, Safari versi terbaru).
- Aksi **Print** bergantung pada penampil PDF bawaan browser; perilaku dialog cetak dapat berbeda
  antar browser.
- Tabel daftar dapat digulir horizontal di layar sempit.
- Pop up View tampil layar penuh di mobile.

**Ketahanan data lokal**

- `localStorage` yang penuh atau diblokir tidak membuat aplikasi berhenti; aplikasi tetap berjalan
  dengan data di memori untuk sesi tersebut.
- Logo dibatasi 500 KB dan hanya menerima PNG/JPG.

## 8. Arsitektur & Tech Stack

| Lapisan  | Teknologi                                                              |
| -------- | ---------------------------------------------------------------------- |
| Frontend | React + Vite (JavaScript) + Tailwind CSS                                |
| Backend  | Vercel Serverless Functions (Node.js) di folder `/api`                 |
| PDF      | `@react-pdf/renderer` (`PDFViewer` untuk pratinjau, `pdf().toBlob()` untuk Unduh/Print) |
| Font PDF | Inter lokal di `public/fonts` (400/500/600/700)                         |
| Hosting  | Vercel                                                                  |

**Catatan keputusan:** backend awalnya direncanakan memakai PHP dasar sebagai proxy. Karena Vercel
tidak mendukung PHP secara native, backend memakai Vercel Serverless Functions (Node.js) dengan
peran yang sama.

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
   │  e. Untuk tiap baris halaman: GET /v1/produksi/mfg/{bom|manual}/view/{id}
   │     → Gudang, Cabang, Customer (maks. 10 paralel; gagal → fallback)
   ▼
Browser: tabel daftar produksi (paginasi)
   │  2. Aksi pada satu baris (memakai id internal baris tersebut)
   │     GET /api/spk?type=bom|manual&id=24
   ▼
mapSpk() → SpkDocument (layout Grafik Report + identitas dokumen)
   ├── View  → pop up PDFViewer
   ├── Unduh → pdf().toBlob() → unduh otomatis SPK-{trxno}.pdf
   └── Print → pdf().toBlob() → tab baru (dibuka saat klik) → tampilan cetak browser
```

## 9. Integrasi Beecloud API

### 9.1 Kredensial

Dibuat administrator lewat dashboard Beecloud: Client ID, Client Secret, UUID. Untuk pengembangan
lokal, kredensial dapat diisi melalui panel Authorization (menulis `.env.local`) atau environment
variable.

### 9.2 Autentikasi & Pembaruan Token Otomatis

- **Endpoint:** `POST https://apibc.bee.id/v1/auth/openapi/login`
- **Body (JSON):** Client ID, Client Secret, UUID _(nama field dapat disesuaikan lewat
  `BEE_LOGIN_*_FIELD`)_
- **Response sukses:** JSON berisi `access_token`

**Strategi refresh:** timer/interval tidak cocok untuk Vercel Serverless. Dipakai pembaruan
_on-demand_:

1. Token dan waktu kedaluwarsanya disimpan di variabel modul (cache memori fungsi).
2. Bila token belum ada atau hampir kedaluwarsa, lakukan login ulang.
3. Bila Beecloud membalas **HTTP 401**, hapus cache, login ulang **satu kali**, lalu ulangi request.
4. Bila login ulang tetap gagal, kembalikan error 502 ke browser.
5. Login yang sedang berjalan digabung (`pendingLogin`) agar permintaan paralel tidak memicu
   banyak login sekaligus.

### 9.3 Pengambilan Data

| Keperluan                  | Endpoint                                                                                   | Status       |
| -------------------------- | ------------------------------------------------------------------------------------------ | ------------ |
| **Daftar produksi BOM**    | `GET https://apibc.bee.id/v1/produksi/mfg/bom` dengan query `startdate`, `enddate`, `trxno` | Dipakai      |
| **Daftar produksi Manual** | `GET https://apibc.bee.id/v1/produksi/mfg/manual` dengan query `startdate`, `enddate`, `trxno` | Dipakai    |
| Detail produksi BOM        | `GET https://apibc.bee.id/v1/produksi/mfg/bom/view/{id}`                                    | Dipakai (aksi + kolom tabel) |
| Detail produksi Manual     | `GET https://apibc.bee.id/v1/produksi/mfg/manual/view/{id}`                                 | Dipakai (aksi + kolom tabel) |

**Header:** `Authorization: Bearer {access_token}`

### 9.4 Struktur Response

**Detail (dipakai juga untuk kolom tabel daftar):**

```
{ status, message, data: {
    mfg:    { ...header produksi... },
    detail: { mfgmd: [ ...bahan baku... ],
              mfgpd: [ ...hasil produksi... ] } } }
```

Struktur BOM dan Manual **identik**; pada Manual, `bom_id`, `bp_id`, `branch_id`, dan `emp_id`
bernilai `null`.

**Daftar produksi:** mengikuti pola `{ status, message, data }` dengan `data` berupa larik baris.
Bentuk pastinya belum diverifikasi dengan kredensial asli. Ekstraksi dibuat toleran terhadap
beberapa pembungkusan (`data` array, `data.items`, `data.rows`, `data.list`, `data.records`,
`data.productions`, `data.mfg`, dan sejenisnya). Setiap baris diasumsikan membawa `id`, `trxno`,
`trxdate`, serta field gudang/cabang/customer (yang kemudian ditimpa oleh data detail).

### 9.5 Penanganan Error

| Kondisi dari Beecloud                    | Tindakan backend                      | Pesan ke pengguna                                            |
| ---------------------------------------- | ------------------------------------- | ------------------------------------------------------------ |
| HTTP 401                                 | Login ulang sekali, ulangi request    | (transparan)                                                 |
| Daftar kosong / HTTP 404 pada daftar      | Kembalikan 200 dengan `items: []`     | "Tidak ada produksi yang cocok dengan filter."               |
| Detail: HTTP 404 atau `status: false`     | Kembalikan 404                        | "Data produksi dengan ID tersebut tidak ditemukan." (pada baris/pop up terkait) |
| Login gagal / timeout / 5xx               | Kembalikan 502                        | "Layanan Beecloud sedang bermasalah. Coba lagi nanti."       |
| Filter tidak valid                       | Kembalikan 400                        | Pesan validasi pada form (mis. "Tanggal akhir tidak boleh lebih awal dari tanggal awal.") |

Penanganan detail per baris pada `/api/spk-list`: bila satu baris gagal, baris tetap tampil
memakai nilai dari response daftar atau `-`; kegagalan dicatat di log server.

### 9.6 Mode Data Contoh (`BEE_MOCK`)

`BEE_MOCK=true` mengaktifkan data contoh di `api/_lib/mock.js`. Mode ini otomatis dinonaktifkan bila
`VERCEL_ENV=production`.

| ID       | Jenis  | Keterangan                                             |
| -------- | ------ | ------------------------------------------------------ |
| 24       | BOM    | Data contoh PRD (tanggal 11 Desember 2026)             |
| 25       | Manual | Field BOM/customer/cabang/PIC bernilai `null`          |
| 100      | BOM    | 34 bahan + 22 hasil, untuk uji pagination              |
| 101      | Manual | Versi manual data panjang                             |
| 26–37    | BOM    | Baris tambahan untuk uji paginasi & filter             |
| 38–49    | Manual | Baris tambahan untuk uji paginasi & filter             |

Daftar contoh dapat difilter berdasarkan tanggal dan nomor produksi, dan detail setiap ID
tersedia untuk ketiga aksi.

### 9.7 Panel Authorization (lokal)

- Endpoint `GET/PUT /api/credentials` membaca dan menulis `.env.local`.
- Hanya aktif pada server pengembangan lokal (`npm run dev`); di deployment panel baca-saja.
- Penulisan mempertahankan komentar dan baris lain pada `.env.local`.
- Setelah penyimpanan, panel menampilkan konfirmasi keberhasilan.
- Tombol **Muat ulang** memuat nilai terbaru bila file diubah manual.

## 10. Spesifikasi API Internal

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
    },
    {
      "id": "23",
      "nomor": "PD00001002",
      "tanggal": "11 Desember 2026",
      "gudang": "Gudang",
      "cabang": "-",
      "customer": "-"
    }
  ]
}
```

- Response hanya memuat field tabel dan `id` baris; tidak memuat `cost`, `created_by`, `reserved_*`,
  atau data audit lainnya.
- Untuk setiap baris halaman, server mengambil detail lewat `view/{id}` guna mengisi Gudang,
  Cabang, dan Customer. Bila detail gagal, nilai daftar/`-` dipakai.

| Status | Arti                                                       |
| ------ | ---------------------------------------------------------- |
| 200    | Daftar produksi (dapat kosong)                              |
| 400    | Parameter jenis/tanggal/`trxno`/`page`/`limit` tidak valid |
| 502    | Login / pemanggilan Beecloud 3.0 gagal                     |
| 500    | Kesalahan server                                           |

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

### `GET/PUT /api/credentials`

| Status | Arti                                                        |
| ------ | ----------------------------------------------------------- |
| 200    | Data kredensial (nilai disamarkan) / penyimpanan berhasil   |
| 403    | Bukan server pengembangan lokal (panel baca-saja)           |
| 400    | Payload tidak valid                                         |
| 500    | Gagal membaca/menulis `.env.local`                          |

## 11. Template & Mapping Data

### 11.1 Layout tunggal: Grafik Report (A4 potret)

Referensi visual: `layout_spk/spk-a4-grafik-report/Mono.dc.html`.

| Aspek              | Spesifikasi                                                                 |
| ------------------ | --------------------------------------------------------------------------- |
| Ukuran / orientasi | A4 potret, 595,28 × 841,89 pt                                                |
| Margin             | 36 pt (±12,7 mm) di semua sisi                                               |
| Font               | Inter (400/500/600/700) dari `public/fonts`                                  |
| Warna              | Hitam putih; teks `#000000`, garis tabel hitam 0,6 pt, tanpa isian warna     |
| Header kolom       | Teks tebal, rata tengah untuk kolom No/Qty                                   |
| Lebar kolom item   | No 4%, Kode 15%, Nama 35%, PID 15%, Qty 7%, Satuan 9%, Gudang 15%            |

**Urutan blok dari atas ke bawah:**

1. **Kop surat:** logo (54 × 54 pt) di kiri; nama perusahaan dan meta kontak (alamat · telepon ·
   email) di kanan; garis ganda hitam di bawahnya.
2. **Judul:** "SURAT PERINTAH KERJA" rata tengah, tebal, dengan letter spacing.
3. **Info umum:** tabel bergaris 4 kolom × 5 baris: Nomor SPK/Tanggal, Jenis Produksi/No.
   Referensi, Gudang/Cabang, Customer/PIC, dan BOM selebar penuh.
4. **BAHAN BAKU:** tabel 7 kolom: No, Kode, Nama Bahan, PID, Qty, Satuan, Gudang.
5. **HASIL PRODUKSI:** tabel 7 kolom: No, Kode, Nama Barang, PID, Qty, Satuan, Gudang.
6. **Keterangan** dan **Catatan:** dua kotak bersisian.
7. **Tanda tangan:** tiga kolom (Dibuat oleh, Diperiksa oleh, Disetujui oleh), menempel di bagian
   bawah halaman terakhir. "Dibuat oleh" diisi `created_by_name`; dua lainnya dari panel Identitas
   Dokumen bila tersedia.
8. **Footer:** "Dokumen ini dibuat otomatis dari data Beecloud." (+ "Halaman x dari y" bila lebih
   dari satu halaman).

Tidak ada teks "PRODUKSI BOM/MANUAL" di kanan judul pada layout ini; jenis produksi tampil di
tabel informasi. Kolom Keterangan item tidak ditampilkan. Halaman lanjutan memakai header ringkas:
nama perusahaan di kiri dan "SURAT PERINTAH KERJA · No. {trxno}" di kanan.

**Pagination:** mesin bersama di `pdfUtils.js`; tinggi kop halaman pertama dihitung dari panjang
identitas/nilai, tinggi header bagian 66, tinggi dasar baris 13, tinggi baris teks 16,5, tinggi
blok penutup dinamis, dan _safety_ 11 pt. Tanda tangan selalu utuh di halaman terakhir.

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
| Customer       | `bp_id.code` + `bp_id.label`   | `null` → "-" (di layout selalu tampil)            |
| Cabang         | `branch_id.label`              | `null` → "-"                                      |
| PIC            | `emp_id.label`                 | `null` → "-"                                      |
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
| Nama Bahan | `item_id.label` | Kosong → "-"       |
| **PID**    | `pid`           | Kosong → "-"       |
| Qty        | `qty`           | Format angka id-ID |
| Satuan     | `unit.label`    | Kosong → "-"       |
| Gudang     | `wh_id.label`   | Fallback gudang header, lalu "-" |

**Tabel Hasil Produksi (`data.detail.mfgpd[]`)**

| Kolom SPK   | Sumber JSON                              | Catatan            |
| ----------- | ---------------------------------------- | ------------------ |
| No          | `dno`                                    | Fallback ke urutan |
| Kode        | `item_id.code`                           | Kosong → "-"       |
| Nama Barang | `item_id.label`                          | Kosong → "-"       |
| **PID**     | `pid`                                    | Kosong → "-"       |
| Qty         | `qty`                                    | Format angka id-ID |
| Satuan      | `unit.label`                             | Kosong → "-"       |
| Gudang      | `wh_id.label`                            | Fallback gudang header, lalu "-" |

Field `ket` (dari `dnote` / "Utama") masih dipetakan di backend tetapi tidak ditampilkan pada
layout tunggal.

**Tidak ditampilkan di SPK:** `cost`, `stdcost`, `conv`, `qtyx`, `stdqty`, `stdunit`,
`percentage`, `acc_wip`, `status`, `isdraft`, `reserved_*`, ID internal, dan data audit selain
`created_by_name`.

### 11.3 Objek hasil mapping detail (kontrak backend → frontend)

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
      "pid": "-",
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
      "pid": "-",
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
- Bila seluruh field perusahaan kosong, kop memakai nilai bawaan `src/config/company.js`.
- Tombol **Hapus data** mengembalikan semuanya ke nilai bawaan.
- Data tidak pernah dikirim ke server.
- Panel berada di dalam kartu Parameter SPK; isian ditata dua kolom di layar lebar.

### 11.5 Mapping Tabel Daftar Produksi

| Kolom tabel    | Sumber JSON                                   | Catatan                                        |
| -------------- | --------------------------------------------- | ---------------------------------------------- |
| No             | dihitung                                      | `(page − 1) × limit + urutan baris`             |
| Nomor Produksi | `trxno` (daftar)                              |                                                |
| Tanggal        | `trxdate` (daftar)                            | Konversi ke zona **Asia/Jakarta**               |
| Gudang         | `wh_id.label` (detail `view/{id}`)             | Kosong → "-"                                   |
| Cabang         | `branch_id.label` (detail `view/{id}`)         | `null` → "-" (mis. produksi Manual)             |
| Customer       | `bp_id.code` + `bp_id.label` (detail `view/{id}`) | `null` → "-" (mis. produksi Manual)         |
| Aksi           | —                                             | Tombol View, Unduh, Print; membawa `id` baris   |

Gudang/Cabang/Customer memakai data detail sebagai sumber utama. Bila detail gagal diambil,
baris memakai nilai dari response daftar (atau "-"). Urutan tabel mengikuti urutan response
Beecloud (asumsi: tanggal terbaru lebih dulu).

## 12. Struktur Proyek

```
.
├── api/
│   ├── spk.js                  # detail produksi (View / Unduh / Print)
│   ├── spk-list.js             # daftar + filter + paginasi + detail per baris
│   ├── credentials.js          # baca/tulis .env.local (lokal)
│   └── _lib/
│       ├── beecloud.js         # login, cache token, retry 401, fetch detail/daftar
│       ├── credentials.js      # util baca/tulis kredensial
│       ├── dateRange.js        # default tanggal, sanitasi trxno, validasi rentang
│       ├── envFile.js          # helper baca/tulis .env.local
│       ├── mapSpk.js           # JSON detail Beecloud → objek SPK ringkas (termasuk pid)
│       ├── mapList.js          # JSON daftar → baris tabel; applyDetailFields()
│       └── mock.js             # data contoh (hanya mode BEE_MOCK)
├── public/
│   ├── logo.png                # placeholder logo perusahaan
│   └── fonts/                  # font Inter untuk PDF
├── layout_spk/                 # desain referensi layout (bukan kode produksi)
├── src/
│   ├── App.jsx                 # state daftar, modal, aksi dokumen
│   ├── components/
│   │   ├── AuthSettings.jsx    # panel Authorization
│   │   ├── DocumentSettings.jsx # form identitas kop & tanda tangan (embedded)
│   │   ├── ProductionList.jsx   # tabel daftar + paginasi + tombol aksi
│   │   ├── SearchForm.jsx       # jenis produksi + filter + slot identitas
│   │   ├── SpkDocument.jsx      # dokumen PDF (layout tunggal)
│   │   ├── SpkModal.jsx         # pop up pratinjau (View)
│   │   └── spk/
│   │       ├── pdfUtils.js          # helper format & mesin pagination
│   │       └── layoutGrafikReport.jsx # layout A4 Grafik Report
│   ├── config/company.js       # identitas kop surat bawaan
│   ├── hooks/useSpkList.js      # state filter, loading, error, paginasi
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
├── prd.md
├── prd-update-v1.0.md
└── package.json
```

Tidak ada lagi `src/config/layouts.js`, `src/lib/layoutPreference.js`, `LayoutSettings.jsx`,
`SpkPreview.jsx`, empat modul `layout*.jsx` lama, maupun folder `public/layouts/`.

## 13. Konfigurasi & Deployment

| Environment variable            | Wajib | Keterangan                                                    |
| ------------------------------- | :---: | ------------------------------------------------------------- |
| `BEE_CLIENT_ID`                 |  ya   | Client ID Beecloud 3.0                                        |
| `BEE_CLIENT_SECRET`             |  ya   | Client Secret Beecloud 3.0                                    |
| `BEE_UUID`                      |  ya   | UUID Beecloud 3.0                                             |
| `BEE_LOGIN_CLIENT_ID_FIELD`     | tidak | Nama field payload login (default `client_id`)                |
| `BEE_LOGIN_CLIENT_SECRET_FIELD` | tidak | Nama field payload login (default `client_secret`)            |
| `BEE_LOGIN_UUID_FIELD`          | tidak | Nama field payload login (default `uuid`)                     |
| `BEE_MOCK`                      | tidak | `true` untuk data contoh di lokal (tidak aktif di production)  |

- Pengembangan lokal: `npm run dev`. Vite menyediakan adapter untuk `/api/spk-list`, `/api/spk`,
  dan `/api/credentials` sehingga tidak perlu Vercel CLI.
- Alternatif: `vercel dev`.
- Panel Authorization menulis ke `.env.local` dan hanya aktif di server pengembangan lokal.
- Deployment: hubungkan repository ke Vercel; build command `npm run build`, output directory
  `dist`. Tambahkan environment variable untuk Production (dan Preview bila perlu).
- Pertimbangkan penyesuaian batas waktu fungsi Vercel untuk rentang tanggal sangat panjang dan
  pemasangan rate limit di Vercel Firewall.
- `dist/` adalah hasil build dan tidak di-commit.

## 14. Kriteria Penerimaan

**Filter dan daftar**

- [ ] Setelah memilih BOM atau Manual, muncul form rentang tanggal dan form nomor produksi;
      **tidak ada** input ID.
- [ ] Dengan kedua form kosong, **Tampilkan SPK** menghasilkan daftar dengan `startdate` =
      1945-08-17 dan `enddate` = tanggal hari ini (Asia/Jakarta).
- [ ] Dengan hanya nomor produksi diisi, daftar memuat produksi dengan `trxno` tersebut; tanggal
      tetap default.
- [ ] Dengan rentang tanggal diisi, daftar hanya memuat produksi dalam rentang tersebut.
- [ ] Tanggal akhir lebih awal dari tanggal awal ditolak dengan pesan yang jelas.
- [ ] Tabel memuat kolom: No, Nomor Produksi, Tanggal, Gudang, Cabang, Customer, Aksi.
- [ ] Nomor urut berlanjut di halaman berikutnya; ukuran halaman 10 / 25 / 50 berfungsi.
- [ ] Hasil kosong menampilkan "Tidak ada produksi yang cocok dengan filter."
- [ ] Produksi Manual menampilkan "-" pada Cabang dan Customer, tanpa teks "null".
- [ ] Tanggal pada tabel benar (ID 24 → 11 Desember 2026, bukan 10).
- [ ] Gudang, Cabang, dan Customer tiap baris berasal dari endpoint detail per ID.

**Aksi**

- [ ] **View** membuka pop up pratinjau dengan identitas dokumen yang aktif; pop up dapat ditutup
      lewat tombol, Esc, dan klik di luar.
- [ ] **Unduh** mengunduh `SPK-{trxno}.pdf` secara otomatis, isinya identik dengan pratinjau.
- [ ] **Print** membuka tab baru dengan tampilan cetak browser; tab tidak diblokir _popup blocker_
      pada Chrome dan Edge.
- [ ] Tombol aksi menampilkan _loading_ dan tidak dapat diklik ganda; kegagalan menampilkan pesan
      error.
- [ ] Pop up View menyediakan tombol Unduh dan Print.

**Dokumen**

- [ ] Tabel bahan baku/hasil menampilkan kolom **PID** dengan "-" bila kosong.
- [ ] Tidak ada kolom **Keterangan** pada tabel item.
- [ ] Data panjang berlanjut ke halaman berikutnya: header tabel berulang, tanda tangan tidak
      terpotong, nomor halaman benar, tidak ada halaman kosong.
- [ ] Data contoh BOM dan Manual masing-masing dirender 1 halaman tanpa meluap.
- [ ] Identitas perusahaan dan logo muncul di pratinjau/PDF, tersimpan setelah reload, dan tidak
      dikirim ke server.

**UI**

- [ ] Tidak ada panel **Layout Dokumen** atau pilihan layout di mana pun.
- [ ] Panel Identitas Dokumen berada di dalam kartu Parameter SPK; tabel daftar produksi memakai
      lebar penuh.
- [ ] Di mobile urutan: Parameter SPK (termasuk identitas) → Daftar Produksi.

**Keamanan dan platform**

- [ ] Respons `/api/spk-list` hanya memuat `id` baris dan kolom tabel; tidak memuat `cost`,
      `created_by`, atau `reserved_*`.
- [ ] `limit` di atas 100 ditolak atau dipotong menjadi 100.
- [ ] Client Secret dan access token tidak muncul di kode frontend, tab Network browser, maupun
      repository.
- [ ] Mode `BEE_MOCK=true` menyajikan daftar contoh yang dapat difilter dan dipaginasi tanpa
      kredensial; tidak aktif di production.
- [ ] Aplikasi berjalan di Vercel production tanpa error CORS; `npm run build` dan `npm test`
      lulus.

## 15. Milestone

| Tahap                   | Isi                                                                                                  | Status  |
| ----------------------- | ---------------------------------------------------------------------------------------------------- | ------- |
| 1–7                     | Setup, backend detail, frontend dasar, template A4, unduh, pengujian, deploy                            | Selesai |
| 8. Multi-layout         | 4 layout A4/A5, pemilih layout, persistensi, `pid`, pagination per layout                              | Selesai (kemudian dihapus) |
| 9. Identitas            | Panel Identitas dokumen (kop, logo, tanda tangan), penyimpanan lokal                                   | Selesai |
| 10. Operasional         | Panel Authorization lokal, mode `BEE_MOCK`, perbaikan responsif & data kosong                           | Selesai |
| 11. Kontrak list        | Verifikasi format tanggal, paginasi, struktur response, dan field `id` dari contoh response            | Berjalan (menunggu data asli) |
| 12. Backend list        | `dateRange.js`, `mapList.js`, `/api/spk-list`, perluasan `mock.js`, pengujian                            | Selesai |
| 13. Frontend filter     | Form tanggal dan nomor produksi, `useSpkList`, tabel + paginasi                                        | Selesai |
| 14. Aksi dokumen        | `SpkModal` (View), unduh otomatis, buka tab cetak, status loading/error                                | Selesai |
| 15. Pengujian & deploy  | Uji BOM & Manual, filter, paginasi, popup blocker, rentang panjang; set env dan deploy production        | Selesai (deploy menyesuaikan environment) |
| 16. Layout tunggal      | Grafik Report A4, hapus 4 layout & panel Layout, hapus `SpkPreview`, kalibrasi pagination                | Selesai |
| 17. Penyempurnaan       | Detail per baris untuk kolom tabel, panel identitas ke kartu parameter, tabel lebar penuh, pagination halaman pertama dinamis | Selesai |
| 18. Verifikasi akhir    | `npm test` (24 lulus) dan `npm run build` lulus; uji UI dengan data contoh                              | Selesai |

## 16. Risiko

| Risiko                                                                 | Dampak                                                       | Mitigasi                                                                                                   |
| ---------------------------------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Struktur response daftar Beecloud belum diverifikasi (format tanggal, paginasi, field `id`) | Mapping harus diubah; kolom detail tidak bisa diambil        | Minta contoh response; mapping terpusat di `mapList.js`                                                    |
| Default 1945 s.d. hari ini menarik data sangat banyak                   | Respons lambat, timeout fungsi, tabel berat                  | Paginasi di server; batas `limit` 100; pesan _loading_ jelas; rentang default dapat dipersempit bila perlu  |
| Pengambilan detail per baris (N+1) menambah beban dan waktu             | Daftar lebih lambat; batas rate Beecloud                     | Hanya baris halaman yang diambil; paralel maks. 10; cache per ID; fallback bila gagal                       |
| **Daftar publik memperluas paparan data tanpa login**                   | Semua produksi (nomor, customer, cabang) dapat ditelusuri     | Hanya kolom tabel yang dikirim; batas ukuran halaman; _rate limit_ Vercel Firewall; pertimbangkan proteksi |
| Beecloud tidak menyertakan `id` pada baris daftar                       | Aksi dan pengisian kolom detail tidak dapat dilakukan        | Cari lewat `trxno` atau minta field `id`; tentukan saat verifikasi                                          |
| `trxno` dicocokkan persis, bukan sebagian                               | Pengguna harus mengetik nomor lengkap                         | Tampilkan petunjuk di form; sesuaikan perilaku setelah dikonfirmasi                                          |
| _Popup blocker_ memblokir tab cetak                                     | Aksi Print tidak membuka tab                                 | Buka tab sinkron saat klik; tampilkan pesan bantuan bila gagal                                               |
| Dialog cetak otomatis ditolak browser                                   | Pengguna harus menekan tombol cetak manual                   | Dokumentasikan; penampil PDF browser menyediakan tombol cetak                                               |
| Pembuatan PDF di browser lambat untuk dokumen panjang                   | Aksi terasa lama                                             | Status _loading_ per tombol; cache detail dan blob selama sesi                                              |
| Masa berlaku token tidak diketahui                                      | Request gagal sesekali                                       | Retry otomatis saat 401                                                                                     |
| Cache token tidak dibagi antar instance serverless                      | Login lebih sering dari perlu                               | Dapat diterima; login ringan                                                                               |
| Data panjang merusak tata letak PDF                                     | PDF tidak rapi                                               | Pagination eksplisit + tinggi baris/kop dikalibrasi + header tabel berulang                                  |
| Font Inter tidak tersedia di react-pdf                                  | Tampilan beda dari mockup                                    | Daftarkan font dari file lokal; cadangan Helvetica                                                          |
| Beecloud mengubah struktur response                                     | Mapping rusak                                               | Mapping terpusat di `mapSpk.js`/`mapList.js`; nilai tidak ada → "-"                                         |
| `localStorage` penuh/diblokir                                           | Identitas tidak tersimpan                                    | Operasi dibungkus try/catch; aplikasi tetap berjalan dengan data di memori                                   |
| Logo terlalu besar                                                     | Penyimpanan browser penuh                                    | Batas 500 KB dan validasi tipe PNG/JPG                                                                       |
| Panel Authorization menulis file yang salah                             | Kredensial rusak                                             | Hanya aktif di server lokal; penulisan mempertahankan baris lain; tombol Muat ulang                          |
| Identitas perusahaan masih placeholder                                 | Kop surat tidak resmi                                        | Isi `src/config/company.js` atau panel Identitas Dokumen sebelum distribusi                                  |

## 17. Keputusan & Pertanyaan Terbuka

### Sudah diputuskan

| Topik                       | Keputusan                                                                 |
| --------------------------- | ------------------------------------------------------------------------- |
| Input ID                    | Dihapus; diganti filter tanggal dan nomor produksi                        |
| Filter                      | Dua form opsional: rentang tanggal dan nomor produksi                     |
| Default tanggal             | `startdate` 17 Agustus 1945; `enddate` hari ini (Asia/Jakarta)             |
| Nomor produksi              | Dikirim sebagai `trxno`, dapat digabung dengan tanggal                     |
| Kolom tabel                 | No, Nomor Produksi, Tanggal, Gudang, Cabang, Customer, Aksi                |
| Sumber kolom tabel          | Gudang/Cabang/Customer dari detail `view/{id}`; nomor & tanggal dari daftar |
| Aksi View                   | Pop up pratinjau                                                          |
| Aksi Unduh                  | Unduh otomatis PDF `SPK-{trxno}.pdf`                                       |
| Aksi Print                  | Tab baru dengan tampilan cetak browser                                     |
| Endpoint daftar BOM         | `GET https://apibc.bee.id/v1/produksi/mfg/bom`                              |
| Endpoint daftar Manual      | `GET https://apibc.bee.id/v1/produksi/mfg/manual`                           |
| Layout SPK                  | Satu layout A4 potret Grafik Report                                        |
| Multi-layout & pemilih      | Dihapus                                                                   |
| Pratinjau                   | Hanya di pop up View                                                       |
| Panel identitas             | Digabung ke kartu Parameter SPK                                            |
| Kolom PID                   | Ditampilkan; kosong → "-"                                                   |
| Kolom Keterangan item       | Dihapus dari layout                                                       |
| Identitas kop surat         | Dapat diisi dari panel; default `company.js`; hanya di browser              |
| Panel Authorization         | Hanya menulis `.env.local` di server pengembangan lokal                     |
| Mode data contoh            | `BEE_MOCK`, tidak aktif di production                                      |

### Asumsi default (dapat diubah kapan saja)

- Bila hanya satu sisi tanggal diisi, sisi lainnya memakai default (bagian 5.2).
- Bila rentang tanggal dan nomor produksi diisi, keduanya digabung.
- Format tanggal ke Beecloud `YYYY-MM-DD`; "hari ini" memakai zona Asia/Jakarta.
- Ukuran halaman default 10 baris; maksimum 100.
- Urutan default tabel mengikuti response Beecloud (asumsi: tanggal terbaru lebih dulu).
- Mengganti jenis produksi mengosongkan tabel tetapi mempertahankan isian filter.
- Biaya (`cost`) dan status dokumen tidak ditampilkan; `isdraft: true` tetap dapat dibuat SPK.
- Logo disimpan sebagai data URL di browser, bukan diunggah ke server.

### Masih terbuka

1. **Contoh response daftar produksi** dari kedua endpoint (data boleh disensor): format tanggal,
   mekanisme paginasi, struktur baris, dan apakah baris membawa `id`. Ini penentu verifikasi
   mapping dan pengisian kolom detail.
2. **Pencocokan nomor produksi:** persis atau sebagian?
3. **Proteksi akses:** karena daftar membuka seluruh produksi, apakah aplikasi tetap sepenuhnya
   publik atau diberi pembatas sederhana (kata sandi bersama/pembatasan IP)?
4. **Verifikasi saat pengujian:** bentuk response login (masa berlaku token) dan response
   Beecloud untuk ID tidak ditemukan.
5. **Identitas produksi:** nilai bawaan `src/config/company.js` masih placeholder.

## 18. Riwayat Versi

| Versi   | Tanggal     | Ringkasan                                                                                                                                   |
| ------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.3     | 11 Des 2026 | PRD dasar. Layout SPK A4 disetujui; asumsi default dirapikan; pertanyaan terbuka dipersempit.                                                |
| 1.0     | 13 Des 2026 | Multi-layout A4/A5 (4 varian), pemilih & persistensi layout, kolom PID, identitas dokumen editable, panel Authorization lokal, mode `BEE_MOCK`, pagination per layout. |
| 1.1     | 13 Des 2026 | Update flow: input ID diganti filter tanggal + nomor produksi, tabel daftar, aksi View/Unduh/Print, endpoint `/api/spk-list`, default tanggal. |
| **1.2** | 13 Des 2026 | **Konsolidasi:** satu layout A4 Grafik Report (4 layout & panel Layout dihapus), pratinjau pop up (panel tetap dihapus), panel identitas dipindah ke kartu Parameter SPK, kolom tabel daftar dari detail per ID, kalibrasi pagination, tabel lebar penuh. |

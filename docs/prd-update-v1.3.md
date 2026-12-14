# PRD Update Sistem SPK v1.3

|                  |                                                                               |
| ---------------- | ----------------------------------------------------------------------------- |
| **Versi**        | 1.3                                                                           |
| **Tanggal**      | 14 Desember 2026                                                              |
| **Status**       | Diimplementasikan; siap produksi                                              |
| **Sumber data**  | Beecloud 3.0 Open API                                                         |
| **Dokumen dasar** | `docs/prd.md` v1.2 (13 Desember 2026)                                         |

## 1. Ringkasan Update

Versi 1.3 memperjelas lokasi dan penyebab pesan kegagalan pada pengambilan daftar produksi:

1. Alert error dipindahkan ke dalam card **Parameter SPK**.
2. Kegagalan autentikasi dibedakan dari gangguan layanan Beecloud.
3. Respons API menyertakan kode error agar frontend dapat menampilkan informasi yang tepat.
4. Pengguna diarahkan memeriksa **Client key, Secret key, dan UUID** melalui panel **Authorization** bila autentikasi bermasalah.

Update ini tidak mengubah alur pencarian, struktur tabel, paginasi, atau proses pembuatan SPK.

## 2. Tujuan

1. Pengguna dapat langsung memahami lokasi dan konteks error.
2. Pesan autentikasi tidak keliru sebagai gangguan layanan Beecloud.
3. Pesan gangguan Beecloud tetap informatif dan aman tanpa membocorkan detail teknis.
4. Perilaku informasi error konsisten pada environment production maupun pengembangan lokal.

## 3. Penempatan Pesan Error

Pesan error ditampilkan di dalam card **Parameter SPK**, tepat di bawah area tombol **Tampilkan SPK**.

Pesan tidak lagi ditampilkan sebagai banner terpisah pada card **Daftar Produksi**. Card Daftar Produksi tetap menerima status error untuk:

- Menyembunyikan tampilan data kosong palsu.
- Menentukan bahwa request gagal, bukan bahwa pencarian tidak menemukan hasil.

Jenis pesan yang dapat tampil di card Parameter SPK:

| Jenis | Contoh Kondisi | Pesan Utama |
| --- | --- | --- |
| Validasi filter | Tanggal akhir lebih awal dari tanggal awal | Pesan validasi filter |
| Autentikasi | HTTP 401/403 login, kredensial kosong, atau token tidak diterima | Cek kembali Client key, Secret key, dan UUID pada panel Authorization |
| Layanan Beecloud | Timeout, HTTP 5xx, atau kegagalan request layanan | Layanan Beecloud 3.0 sedang bermasalah. Coba lagi nanti. |
| Jaringan | Browser tidak dapat terhubung ke server aplikasi | Pesan gangguan koneksi atau server |

## 4. Klasifikasi Error Backend

Objek response error API menggunakan:

```json
{
  "error": "Pesan ramah pengguna",
  "code": "AUTH"
}
```

Kode yang digunakan:

| Kode | Penyebab |
| --- | --- |
| `CONFIG` | Salah satu kredensial wajib belum diisi |
| `AUTH` | Login ditolak atau token tetap tidak diterima setelah login ulang |
| `LOGIN_TOKEN` | Response login tidak memuat access token yang valid |
| `LOGIN_REJECTED` | Endpoint login menolak request dengan status selain 401/403 |
| `LOGIN_NETWORK` | Backend gagal menghubungi endpoint login |
| `UPSTREAM` | Layanan atau endpoint Beecloud bermasalah |
| `NETWORK` | Browser tidak dapat terhubung ke server aplikasi |
| `VALIDATION` | Filter form tidak valid |

Kode tidak dibentuk untuk membocorkan nilai rahasia atau detail kredensial. Kode hanya dipakai untuk memilih kategori pesan yang ditampilkan kepada pengguna.

## 5. Aturan Pesan Autentikasi

Saat kode termasuk `AUTH`, `CONFIG`, atau `LOGIN_TOKEN`, frontend menampilkan:

> Autentikasi Beecloud 3.0 bermasalah. Cek kembali Client key, Secret key, dan UUID pada panel Authorization.

Pesan tersebut:

- Tidak menampilkan nilai kredensial.
- Tidak menampilkan secret atau token.
- Mengarahkan pengguna ke panel yang sudah tersedia pada aplikasi.

## 6. Aturan Pesan Layanan Beecloud

Untuk kegagalan layanan umum, frontend mempertahankan pesan:

> Layanan Beecloud 3.0 sedang bermasalah. Coba lagi nanti.

Bila kegagalan berulang dan tidak terklasifikasi sebagai autentikasi, pengguna dapat juga menerima pengingat singkat untuk memeriksa autentikasi atau kredensial pada panel Authorization.

Pesan tidak boleh menyertakan URL internal, stack trace, payload Beecloud mentah, atau detail environment.

## 7. Konsistensi Environment

Perubahan diterapkan pada:

| Jalur | Perlakuan |
| --- | --- |
| `api/spk-list.js` | Menyertakan `error` dan `code` pada respons kegagalan |
| `api/spk.js` | Menyertakan `error` dan `code` pada respons kegagalan |
| `vite.config.js` | Middleware development menyertakan `code` pada respons `/api/spk-list` dan `/api/spk` |
| `useSpkList.js` | Menyimpan `errorCode` bersama status loading/error daftar |
| `App.jsx` | Mengirim error card Parameter SPK berdasarkan error form atau hasil daftar |
| `SearchForm.jsx` | Merender pesan berdasarkan `errorCode` di card Parameter SPK |

## 8. Dampak pada Kebutuhan Fungsional

| ID | Kebutuhan v1.3 |
| --- | --- |
| FR-08 | Status loading dan pesan error harus membedakan validasi, autentikasi, gangguan layanan, dan gangguan jaringan |
| FR-08A | Kegagalan autentikasi wajib mengarahkan pengecekan kredensial pada panel Authorization |
| FR-08B | Kegagalan Beecloud atau server tidak boleh membocorkan kredensial atau detail internal |

## 9. Penerimaan

Fitur dianggap diterima bila:

1. Error pengambilan daftar tidak tampil di card Daftar Produksi.
2. Error tampil di card Parameter SPK.
3. Kredensial kosong atau login 401/403 menampilkan pesan autentikasi.
4. Timeout atau HTTP 5xx menampilkan pesan gangguan Beecloud.
5. Jaringan putus menampilkan pesan koneksi yang sesuai.
6. Pesan validasi filter tetap tampil tepat di atas separator card.
7. Build produksi berhasil.
8. Semua test yang tersedia tetap lulus.

## 10. Riwayat Perubahan

| Versi | Tanggal | Perubahan |
| --- | --- | --- |
| 1.2 | 13 Desember 2026 | Konsolidasi alur SPK, satu layout, tabel daftar, dan identitas panel |
| 1.3 | 14 Desember 2026 | Pemindahan alert ke card Parameter SPK serta pemisahan pesan autentikasi dan layanan Beecloud |

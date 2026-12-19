# PRD — Laporin+

**Product Requirements Document**
Platform Pengaduan dan Pemantauan Masalah Masyarakat Kota Makassar

| Atribut | Keterangan |
|---|---|
| Versi dokumen | 0.1 (Draft perencanaan) |
| Status | Perencanaan. Belum ada fitur yang diimplementasikan. |
| Dokumen terkait | `Architecture.md`, `Design.md`, `Schema.md`, `Agent.md` |

> **Catatan status.** Seluruh isi dokumen ini adalah **rancangan/kebutuhan yang direncanakan**. Tidak ada fitur, endpoint, atau integrasi yang dinyatakan sudah tersedia. Label yang dipakai: **[Wajib]** = kebutuhan versi awal (MVP), **[Rekomendasi]** = saran teknis, **[Konfirmasi]** = keputusan yang masih perlu dikonfirmasi.

---

## Problem Statement

### Latar belakang
Berdasarkan keluhan masyarakat Kota Makassar terhadap aplikasi Lontara+, temuan yang paling sering didapati adalah sistem pengaduan dan transparansi yang masih perlu ditingkatkan. Masyarakat membutuhkan sistem yang tidak hanya memudahkan penyampaian laporan, tetapi juga memberi kepastian tentang status, proses, alasan keterlambatan, dan hasil penyelesaian.

> Dokumen ini tidak memuat data riset kuantitatif (jumlah keluhan, persentase, dsb.) karena data tersebut tidak disediakan. Angka baseline KPI harus diisi setelah ada data riset **[Konfirmasi]**.

### Masalah pada proses pengaduan
| # | Masalah | Gejala yang dirasakan warga |
|---|---|---|
| P1 | Kanal pengaduan terbatas dan tidak seragam | Warga harus mengikuti satu aplikasi tertentu; tidak ada alternatif lewat aplikasi pesan yang sudah dipakai sehari-hari. |
| P2 | Informasi laporan tidak terstruktur | Laporan tanpa kategori, urgensi, atau lokasi yang jelas sulit diprioritaskan petugas. |
| P3 | Alur penanganan tidak jelas | Warga tidak tahu siapa/instansi mana yang menangani. |

### Masalah transparansi dan pelacakan
- Laporan sulit dilacak: tidak ada nomor tiket dan status yang konsisten.
- Tidak ada timeline penanganan yang bisa dilihat pelapor.
- Tidak ada penjelasan ketika laporan belum ditangani atau tertunda.
- Hasil penyelesaian tidak disertai bukti yang dapat diperiksa pelapor.

### Laporan duplikat, keterlambatan respons, dan privasi
- **Laporan duplikat/serupa menumpuk.** Beberapa warga melaporkan masalah yang sama (misalnya jalan berlubang yang sama) sehingga antrean membengkak dan beban verifikasi naik.
- **Respons lambat.** Tidak ada klasifikasi urgensi dan batas waktu respons (SLA) yang terukur.
- **Kekhawatiran privasi.** Pelapor khawatir identitasnya diketahui, sehingga enggan melapor, terutama untuk isu sensitif.

### Dampak terhadap kepercayaan masyarakat
Ketika laporan tidak jelas nasibnya, warga menyimpulkan bahwa melapor tidak berguna. Akibatnya partisipasi menurun, masalah publik terlambat terdeteksi, dan kepercayaan pada layanan digital pemerintah kota melemah. Laporin+ dirancang untuk memutus siklus ini dengan **kepastian status, transparansi alasan, dan perlindungan identitas**.

---

## Goals

### Tujuan utama
Menyediakan platform pelaporan dan pemantauan masalah masyarakat Kota Makassar yang mudah diakses, transparan, dan melindungi pelapor.

### Tujuan peningkatan kualitas layanan
1. Respons pengaduan lebih cepat melalui verifikasi terstruktur dan klasifikasi urgensi.
2. Mengurangi beban laporan duplikat melalui penandaan laporan serupa.
3. Pelaporan anonim untuk melindungi identitas pelapor.

### Tujuan transparansi
1. Setiap laporan memiliki nomor tiket dan status yang konsisten.
2. Timeline lengkap dari laporan masuk hingga selesai.
3. Alasan keterlambatan/penundaan wajib dicatat dan terlihat oleh pelapor.
4. Hasil penyelesaian disertai catatan dan bukti.

### Tujuan integrasi kanal
Satu sistem inti (**Laravel + Inertia.js**) melayani empat kanal: **Website, Android WebView, Bot WhatsApp, Bot Telegram**. Semua laporan dari kanal mana pun masuk ke antrean dan proses yang sama.

### Indikator keberhasilan (KPI)
Target numerik bersifat **usulan** dan perlu dikonfirmasi **[Konfirmasi]**.

| KPI | Definisi | Usulan target awal |
|---|---|---|
| Waktu respons pertama | Selisih `submitted_at` ke status pertama selain *Menunggu* | ≤ 24 jam untuk urgensi Tinggi/Kritis; ≤ 72 jam lainnya |
| Waktu penyelesaian rata-rata | `submitted_at` ke `resolved_at` per kategori | Ditetapkan setelah baseline |
| Persentase laporan berstatus jelas | Laporan dengan timeline ≥ 1 pembaruan dalam SLA | ≥ 90% |
| Laporan tertunda dengan alasan | Laporan *Tertunda* yang punya alasan terisi | 100% |
| Rasio duplikat terdeteksi | Laporan ditandai serupa / total laporan | Dipantau (tanpa target awal) |
| Distribusi kanal | Proporsi laporan per kanal | Dipantau |
| Kepuasan pelapor | Rating 1–5 setelah laporan selesai | ≥ 4,0 **[Rekomendasi]** |
| Adopsi pelaporan anonim | Proporsi laporan anonim | Dipantau |

---

## Target Users

| Peran | Kode peran | Kebutuhan | Tanggung jawab |
|---|---|---|---|
| **Masyarakat** | `citizen` | Melapor dengan mudah dari kanal apa pun, melihat status, alasan keterlambatan, dan hasil. Dapat melapor anonim. | Memberikan informasi laporan yang benar, jelas, dan tidak menyalahgunakan layanan. |
| **Petugas** | `officer` | Antrean laporan yang jelas, informasi lokasi dan bukti, alat memperbarui status. | Memverifikasi, mengklasifikasikan, menangani laporan sesuai kewenangan, mencatat tindak lanjut dan alasan penundaan, mengunggah bukti penyelesaian. |
| **Admin** | `admin` | Gambaran menyeluruh proses pengaduan, kendali distribusi, statistik. | Mengelola akun petugas, kategori, distribusi laporan, memantau proses dan SLA, membuat laporan statistik. |
| **Super Admin** | `super_admin` | Kendali penuh sistem dan keamanan. | Mengelola admin, konfigurasi utama, hak akses tertinggi, memantau aktivitas dan keamanan. |

### Matriks kewenangan ringkas
| Kemampuan | Masyarakat | Petugas | Admin | Super Admin |
|---|:--:|:--:|:--:|:--:|
| Membuat laporan | ✔ | – | – | – |
| Melihat laporan milik sendiri | ✔ | – | – | – |
| Melihat laporan yang ditugaskan / dalam wilayah instansinya | – | ✔ | ✔ (semua) | ✔ (semua) |
| Verifikasi dan klasifikasi | – | ✔ | ✔ | ✔ |
| Memperbarui status | – | ✔ (laporan tugasnya) | ✔ | ✔ |
| Distribusi/penugasan laporan | – | – | ✔ | ✔ |
| Kelola kategori | – | – | ✔ | ✔ |
| Kelola akun petugas | – | – | ✔ | ✔ |
| Kelola admin | – | – | – | ✔ |
| Konfigurasi sistem | – | – | Terbatas | ✔ |
| Melihat identitas pelapor anonim | – | – | – | Tidak seorang pun *(lihat Data Privacy)* |
| Melihat audit log | – | – | ✔ (baca) | ✔ |

> **Keputusan desain privasi [Rekomendasi]:** identitas pelapor anonim **tidak pernah ditampilkan** di antarmuka peran mana pun, termasuk Super Admin. Pengungkapan hanya melalui prosedur hukum di luar aplikasi **[Konfirmasi]**.

---

## User Stories

### Masyarakat
| ID | User story |
|---|---|
| US-C01 | Sebagai masyarakat, saya ingin membuat laporan lewat website atau aplikasi Android, sehingga saya dapat melapor dari mana saja. |
| US-C02 | Sebagai masyarakat, saya ingin melapor melalui WhatsApp atau Telegram, sehingga saya tidak perlu memasang aplikasi baru. |
| US-C03 | Sebagai masyarakat, saya ingin memilih kategori laporan, sehingga laporan saya sampai ke pihak yang tepat. |
| US-C04 | Sebagai masyarakat, saya ingin menandai lokasi kejadian di peta atau membagikan lokasi dari ponsel, sehingga petugas tahu persis tempatnya. |
| US-C05 | Sebagai masyarakat, saya ingin mengunggah foto sebagai bukti, sehingga laporan saya lebih meyakinkan. |
| US-C06 | Sebagai masyarakat, saya ingin melapor secara anonim, sehingga identitas saya terlindungi. |
| US-C07 | Sebagai pelapor anonim, saya ingin tetap dapat melacak laporan dengan kode pelacakan, sehingga saya tahu perkembangannya tanpa membuka identitas. |
| US-C08 | Sebagai masyarakat, saya ingin melihat status dan timeline laporan, sehingga saya mendapat kepastian proses. |
| US-C09 | Sebagai masyarakat, saya ingin melihat alasan ketika laporan tertunda, sehingga saya paham kendalanya. |
| US-C10 | Sebagai masyarakat, saya ingin menerima notifikasi perubahan status, sehingga tidak perlu memeriksa berulang kali. |
| US-C11 | Sebagai masyarakat, saya ingin diberi tahu jika ada laporan serupa di sekitar saya, sehingga saya dapat mendukung laporan itu daripada membuat duplikat. |
| US-C12 | Sebagai masyarakat, saya ingin melihat peta kejadian di sekitar saya, sehingga saya mengetahui kondisi lingkungan. |
| US-C13 | Sebagai masyarakat, saya ingin melihat hasil dan bukti penyelesaian, sehingga saya dapat memastikan masalah benar-benar teratasi. |

### Petugas
| ID | User story |
|---|---|
| US-O01 | Sebagai petugas, saya ingin melihat daftar laporan yang ditugaskan kepada saya, sehingga saya fokus pada pekerjaan saya. |
| US-O02 | Sebagai petugas, saya ingin memverifikasi laporan (valid/ditolak dengan alasan), sehingga hanya laporan layak yang diproses. |
| US-O03 | Sebagai petugas, saya ingin mengoreksi kategori dan urgensi, sehingga prioritas penanganan tepat. |
| US-O04 | Sebagai petugas, saya ingin melihat lokasi di peta beserta laporan serupa di dekatnya, sehingga penanganan efisien. |
| US-O05 | Sebagai petugas, saya ingin menambahkan catatan tindak lanjut, sehingga progres terdokumentasi. |
| US-O06 | Sebagai petugas, saya ingin mencatat alasan ketika laporan tertunda, sehingga pelapor mendapat penjelasan. |
| US-O07 | Sebagai petugas, saya ingin mengunggah bukti penyelesaian, sehingga hasil kerja dapat diverifikasi. |
| US-O08 | Sebagai petugas, saya ingin ringkasan dashboard laporan menurut status dan urgensi, sehingga saya dapat mengatur prioritas. |

### Admin
| ID | User story |
|---|---|
| US-A01 | Sebagai admin, saya ingin mengelola akun dan hak akses petugas, sehingga hanya orang berwenang yang menangani laporan. |
| US-A02 | Sebagai admin, saya ingin mengelola kategori dan instansi terkait, sehingga klasifikasi selalu relevan. |
| US-A03 | Sebagai admin, saya ingin mendistribusikan laporan ke petugas atau instansi, sehingga beban kerja merata. |
| US-A04 | Sebagai admin, saya ingin memantau laporan yang melewati batas SLA, sehingga dapat segera ditindaklanjuti. |
| US-A05 | Sebagai admin, saya ingin menggabungkan atau menautkan laporan duplikat, sehingga antrean bersih. |
| US-A06 | Sebagai admin, saya ingin statistik dan laporan berkala (ekspor), sehingga dapat evaluasi kinerja. |
| US-A07 | Sebagai admin, saya ingin melihat audit aktivitas, sehingga penyalahgunaan dapat ditelusuri. |

### Super Admin
| ID | User story |
|---|---|
| US-S01 | Sebagai super admin, saya ingin mengelola akun admin dan peran tertinggi, sehingga struktur akses terkendali. |
| US-S02 | Sebagai super admin, saya ingin mengatur konfigurasi utama (SLA, kanal, integrasi), sehingga sistem dapat disesuaikan tanpa perubahan kode. |
| US-S03 | Sebagai super admin, saya ingin memantau aktivitas dan keamanan sistem, sehingga ancaman terdeteksi dini. |

---

## Functional Requirements

Prioritas: **M** = Must (MVP), **S** = Should, **C** = Could. Seluruhnya berstatus *direncanakan*.

### FR-AUTH — Registrasi dan autentikasi
| ID | Requirement | Prioritas |
|---|---|---|
| FR-AUTH-01 | Registrasi warga dengan nama, email atau nomor telepon, dan password. | M |
| FR-AUTH-02 | Login/logout berbasis sesi (**Laravel Fortify**). | M |
| FR-AUTH-03 | Reset password. | M |
| FR-AUTH-04 | Verifikasi kontak (email/OTP) untuk akun warga **[Konfirmasi: metode OTP]**. | S |
| FR-AUTH-05 | Autentikasi dua faktor untuk Admin dan Super Admin. | S |
| FR-AUTH-06 | Penautan akun WhatsApp/Telegram ke akun warga secara opsional. | S |

### FR-USER — Manajemen akun dan role
| ID | Requirement | Prioritas |
|---|---|---|
| FR-USER-01 | Empat role: `citizen`, `officer`, `admin`, `super_admin`. | M |
| FR-USER-02 | Admin membuat, menonaktifkan, dan mengatur akun petugas serta instansinya. | M |
| FR-USER-03 | Super Admin mengelola akun admin dan permission. | M |
| FR-USER-04 | Pengguna melihat dan mengubah profil sendiri. | M |
| FR-USER-05 | Akun dinonaktifkan (tidak dihapus permanen) demi integritas histori. | M |

### FR-CMP — Pengaduan masyarakat
| ID | Requirement | Prioritas |
|---|---|---|
| FR-CMP-01 | Warga membuat laporan: judul, deskripsi, kategori, lokasi, bukti. | M |
| FR-CMP-02 | Sistem menghasilkan **nomor tiket** unik (contoh format `LPR-YYYYMM-XXXXXX`). | M |
| FR-CMP-03 | Laporan dapat dibuat dari Website, Android WebView, WhatsApp, Telegram; kanal asal tercatat. | M |
| FR-CMP-04 | Warga melihat daftar dan detail laporan miliknya. | M |
| FR-CMP-05 | Warga dapat membatalkan laporan selama berstatus *Menunggu*. | S |
| FR-CMP-06 | Warga dapat menambahkan informasi tambahan pada laporan miliknya. | S |

### FR-ANON — Pelaporan anonim
| ID | Requirement | Prioritas |
|---|---|---|
| FR-ANON-01 | Laporan dapat dibuat tanpa login dengan opsi anonim. | M |
| FR-ANON-02 | Pelapor anonim menerima **kode pelacakan** (tracking token) acak untuk memantau laporan. | M |
| FR-ANON-03 | Identitas (nama, kontak, ID kanal) tidak ditampilkan kepada Petugas, Admin, maupun publik pada laporan anonim. | M |
| FR-ANON-04 | Kode pelacakan disimpan sebagai hash di basis data. | M |
| FR-ANON-05 | Notifikasi untuk pelapor anonim hanya via kanal yang pelapor pilih sendiri, tanpa mengekspos data ke petugas. **[Konfirmasi]** | S |
| FR-ANON-06 | Metadata yang berpotensi mengidentifikasi (EXIF foto, IP) dibersihkan atau tidak ditampilkan. | M |

### FR-CAT — Kategori dan urgensi
| ID | Requirement | Prioritas |
|---|---|---|
| FR-CAT-01 | Kategori laporan dikelola Admin (contoh: infrastruktur jalan, kebersihan, drainase/banjir, penerangan, layanan publik). Daftar awal perlu dikonfirmasi **[Konfirmasi]**. | M |
| FR-CAT-02 | Setiap kategori dipetakan ke instansi/departemen default. | M |
| FR-CAT-03 | Empat tingkat urgensi: `low`, `medium`, `high`, `critical`. | M |
| FR-CAT-04 | Urgensi awal ditentukan pelapor/aturan kategori, dapat dikoreksi Petugas saat verifikasi. | M |
| FR-CAT-05 | Setiap urgensi memiliki target SLA respons yang dapat dikonfigurasi. | S |
| FR-CAT-06 | Saran urgensi otomatis berbasis aturan kata kunci **[Rekomendasi]**; bukan keputusan akhir. | C |

### FR-LOC — Lokasi dan peta
| ID | Requirement | Prioritas |
|---|---|---|
| FR-LOC-01 | Lokasi disimpan sebagai koordinat (latitude, longitude), alamat teks, dan kelurahan/kecamatan. | M |
| FR-LOC-02 | Pemilihan titik pada peta dan penggunaan geolokasi perangkat. | M |
| FR-LOC-03 | Pengguna WhatsApp/Telegram dapat membagikan *location pin*. | M |
| FR-LOC-04 | Peta menampilkan sebaran laporan (marker, filter status/kategori). | M |
| FR-LOC-05 | Fitur "kejadian di sekitar saya" berdasarkan radius. | S |
| FR-LOC-06 | Peta publik hanya menampilkan data yang aman (tanpa identitas pelapor; koordinat laporan anonim sensitif dapat dikaburkan **[Konfirmasi]**). | M |
| FR-LOC-07 | Validasi bahwa titik berada dalam wilayah Kota Makassar (peringatan jika di luar). | S |

### FR-ATT — Upload foto dan bukti
| ID | Requirement | Prioritas |
|---|---|---|
| FR-ATT-01 | Unggah foto (JPG/PNG/WebP), maksimum jumlah dan ukuran dikonfigurasi (usulan: 5 file, 5 MB/file) **[Konfirmasi]**. | M |
| FR-ATT-02 | Validasi tipe MIME sebenarnya, ukuran, dan pemindaian dasar. | M |
| FR-ATT-03 | Petugas mengunggah bukti penyelesaian, dibedakan dari bukti pelapor. | M |
| FR-ATT-04 | Lampiran dari WhatsApp/Telegram diunduh server dan disimpan di storage sendiri. | M |
| FR-ATT-05 | Video/dokumen sebagai lampiran. | C (Future) |

### FR-DUP — Deteksi atau penandaan laporan serupa
| ID | Requirement | Prioritas |
|---|---|---|
| FR-DUP-01 | Saat laporan dibuat, sistem mencari kandidat serupa: kategori sama, jarak ≤ radius (usulan 100 m), dan rentang waktu (usulan 30 hari) pada laporan yang masih terbuka. | M |
| FR-DUP-02 | Warga diberi saran laporan serupa sebelum mengirim, dengan opsi "tetap kirim" atau "dukung laporan ini". | S |
| FR-DUP-03 | Petugas/Admin dapat menandai laporan sebagai duplikat dan menautkannya ke laporan induk. | M |
| FR-DUP-04 | Laporan duplikat tetap tersimpan; pelapornya tetap menerima pembaruan dari laporan induk. | M |
| FR-DUP-05 | Kesamaan teks (text similarity) untuk memperkaya deteksi. | C (Future) |

### FR-VER — Verifikasi laporan
| ID | Requirement | Prioritas |
|---|---|---|
| FR-VER-01 | Laporan baru berstatus *Menunggu* hingga diverifikasi. | M |
| FR-VER-02 | Petugas/Admin memverifikasi: setuju (→ *Diverifikasi*) atau menolak (→ *Ditolak*) dengan alasan wajib. | M |
| FR-VER-03 | Saat verifikasi, petugas dapat mengubah kategori dan urgensi, dicatat di histori. | M |
| FR-VER-04 | Alasan penolakan terlihat oleh pelapor. | M |

### FR-DST — Distribusi laporan
| ID | Requirement | Prioritas |
|---|---|---|
| FR-DST-01 | Laporan ditugaskan ke instansi dan/atau petugas. | M |
| FR-DST-02 | Penugasan otomatis awal berdasarkan kategori→instansi; Admin dapat menugaskan ulang. | M |
| FR-DST-03 | Setiap penugasan dan penugasan ulang dicatat (siapa, kapan, alasan). | M |
| FR-DST-04 | Petugas hanya melihat laporan dalam kewenangan instansi/penugasannya. | M |

### FR-STS — Manajemen status
Status baku: `pending` (Menunggu), `verified` (Diverifikasi), `in_progress` (Diproses), `on_hold` (Tertunda), `resolved` (Selesai), `rejected` (Ditolak).

| ID | Requirement | Prioritas |
|---|---|---|
| FR-STS-01 | Perubahan status mengikuti aturan transisi (lihat tabel di bawah). | M |
| FR-STS-02 | Status `on_hold` dan `rejected` mewajibkan alasan. | M |
| FR-STS-03 | Laporan `resolved` dapat dibuka kembali (reopen) oleh pelapor dalam jangka waktu tertentu bila dinilai belum tuntas **[Konfirmasi]**. | S |

**Aturan transisi status (usulan):**

| Dari | Ke yang diizinkan |
|---|---|
| `pending` | `verified`, `rejected` |
| `verified` | `in_progress`, `on_hold`, `rejected` |
| `in_progress` | `on_hold`, `resolved` |
| `on_hold` | `in_progress`, `rejected` |
| `resolved` | `in_progress` (reopen) |
| `rejected` | — (final; pelapor dapat membuat laporan baru) |

### FR-TML — Timeline dan riwayat penanganan
| ID | Requirement | Prioritas |
|---|---|---|
| FR-TML-01 | Setiap perubahan status, penugasan, catatan, dan perubahan klasifikasi tercatat sebagai riwayat. | M |
| FR-TML-02 | Pelapor melihat timeline versi publik (tanpa catatan internal). | M |
| FR-TML-03 | Catatan dapat berjenis *publik* (terlihat pelapor) atau *internal* (hanya staf). | M |

### FR-DLY — Informasi keterlambatan
| ID | Requirement | Prioritas |
|---|---|---|
| FR-DLY-01 | Sistem menandai laporan yang melewati batas SLA (*overdue*). | M |
| FR-DLY-02 | Petugas wajib mengisi alasan keterlambatan dan perkiraan tindak lanjut/tanggal target. | M |
| FR-DLY-03 | Alasan dan perkiraan tampil pada halaman pelacakan pelapor dan dikirim sebagai notifikasi. | M |
| FR-DLY-04 | Eskalasi otomatis ke Admin saat laporan melewati SLA tanpa pembaruan. | S |

### FR-RSV — Bukti penyelesaian
| ID | Requirement | Prioritas |
|---|---|---|
| FR-RSV-01 | Status `resolved` mewajibkan catatan penyelesaian dan minimal satu foto bukti **[Konfirmasi: foto wajib atau opsional]**. | M |
| FR-RSV-02 | Pelapor melihat hasil dan dapat memberi rating/umpan balik. | S |

### FR-NTF — Notifikasi
| ID | Requirement | Prioritas |
|---|---|---|
| FR-NTF-01 | Notifikasi in-app untuk setiap peristiwa penting (laporan diterima, diverifikasi, diproses, tertunda, selesai, ditolak). | M |
| FR-NTF-02 | Notifikasi lewat kanal asal (WhatsApp/Telegram) untuk laporan dari kanal tersebut. | M |
| FR-NTF-03 | Notifikasi email **[Konfirmasi: penyedia]**. | S |
| FR-NTF-04 | Notifikasi push untuk Android **[Konfirmasi]** (WebView memerlukan jembatan native atau web push). | C |
| FR-NTF-05 | Notifikasi internal ke petugas saat mendapat penugasan baru atau SLA hampir habis. | S |
| FR-NTF-06 | Pengiriman melalui antrean dengan pencatatan status kirim dan percobaan ulang. | M |

### FR-WA — Bot WhatsApp
| ID | Requirement | Prioritas |
|---|---|---|
| FR-WA-01 | Alur percakapan terpandu: kategori → deskripsi → lokasi → foto → konfirmasi. | M |
| FR-WA-02 | Pilihan melapor anonim di dalam percakapan. | M |
| FR-WA-03 | Cek status dengan nomor tiket/kode pelacakan. | M |
| FR-WA-04 | Menerima *location pin* dan media. | M |
| FR-WA-05 | Pesan notifikasi proaktif memakai template yang disetujui penyedia **[Konfirmasi: kebijakan template WhatsApp Business]**. | M |
| FR-WA-06 | Verifikasi tanda tangan webhook. | M |

### FR-TG — Bot Telegram
| ID | Requirement | Prioritas |
|---|---|---|
| FR-TG-01 | Alur terpandu setara bot WhatsApp (perintah, inline keyboard). | M |
| FR-TG-02 | Pelaporan anonim dan cek status. | M |
| FR-TG-03 | Menerima lokasi dan foto. | M |
| FR-TG-04 | Verifikasi secret token webhook. | M |

### FR-DSH — Dashboard admin dan petugas
| ID | Requirement | Prioritas |
|---|---|---|
| FR-DSH-01 | Dashboard petugas: antrean, jumlah per status, laporan mendekati/melewati SLA, peta tugas. | M |
| FR-DSH-02 | Dashboard admin: ringkasan seluruh laporan, beban kerja petugas, tren, laporan overdue. | M |
| FR-DSH-03 | Dashboard Super Admin: aktivitas sistem, kesehatan integrasi, keamanan. | S |
| FR-DSH-04 | Dashboard warga: laporan saya dan statusnya. | M |

### FR-RPT — Statistik dan laporan
| ID | Requirement | Prioritas |
|---|---|---|
| FR-RPT-01 | Statistik per periode, kategori, wilayah, kanal, status, urgensi. | M |
| FR-RPT-02 | Metrik kinerja: waktu respons, waktu penyelesaian, kepatuhan SLA. | M |
| FR-RPT-03 | Ekspor ke CSV/PDF. | S |
| FR-RPT-04 | Statistik publik teragregasi (transparansi) **[Konfirmasi]**. | C |

### FR-AUD — Audit aktivitas
| ID | Requirement | Prioritas |
|---|---|---|
| FR-AUD-01 | Audit log mencatat aksi sensitif: login, perubahan role, perubahan status, penugasan, akses data, ekspor, perubahan konfigurasi. | M |
| FR-AUD-02 | Audit log bersifat *append-only*; tidak dapat diubah/dihapus lewat aplikasi. | M |
| FR-AUD-03 | Admin/Super Admin dapat memfilter dan mencari audit log. | S |

---

## Non-Functional Requirements

| Aspek | Kebutuhan | Target / Ukuran (usulan) |
|---|---|---|
| **Security** | HTTPS wajib, hashing password (bcrypt/argon2), RBAC, validasi input, rate limiting, proteksi XSS/SQLi/CSRF sesuai arsitektur, verifikasi webhook, validasi upload, pengelolaan secret. Rincian di `Architecture.md`. | Lulus uji keamanan dasar (OWASP Top 10) sebelum produksi |
| **Performance** | API responsif untuk operasi umum; operasi berat (notifikasi, pemrosesan media, bot) berjalan di antrean. | p95 API baca ≤ 500 ms; halaman utama FCP ≤ 3 dtk pada 4G **[Konfirmasi]** |
| **Scalability** | Backend stateless sehingga dapat diskalakan horizontal; queue worker dapat ditambah; indeks database sesuai pola query. | Mendukung lonjakan laporan saat bencana/banjir (angka beban perlu dikonfirmasi) |
| **Availability** | Layanan tersedia untuk warga 24/7; pemeliharaan terjadwal diumumkan. | Usulan 99,5% per bulan **[Konfirmasi]** |
| **Reliability** | Laporan tidak boleh hilang; webhook idempoten; pengiriman notifikasi dengan retry; transaksi untuk perubahan status + histori. | Tidak ada kehilangan data laporan |
| **Maintainability** | Kode modular (Service Layer), konvensi seragam, dokumentasi sebagai Single Source of Truth, cakupan tes memadai, CI. | Cakupan tes logika inti ≥ 70% **[Rekomendasi]** |
| **Usability** | Pelaporan dapat diselesaikan dalam beberapa langkah singkat; bahasa Indonesia sederhana; status mudah dipahami. | Form pengaduan ≤ 5 langkah |
| **Accessibility** | Mengacu WCAG 2.1 AA: kontras, navigasi keyboard, label, ukuran sentuh. Status tidak hanya dibedakan warna. | WCAG 2.1 AA |
| **Compatibility** | Browser modern (Chrome, Safari, Firefox, Edge — 2 versi terakhir); Android WebView (versi minimum **[Konfirmasi]**); desain responsif mobile-first. | Layar ≥ 320 px |
| **Data privacy** | Minimisasi data, pemisahan data identitas pelapor, enkripsi data sensitif, retensi data, kepatuhan UU Pelindungan Data Pribadi (UU PDP) **[Konfirmasi dengan pihak hukum]**. | Pelapor anonim tidak dapat diidentifikasi lewat UI |
| **Backup & recovery** | Backup database terjadwal dan backup file; uji pemulihan berkala. | RPO ≤ 24 jam, RTO ≤ 4 jam **[Konfirmasi]** |

---

## Scope

### In Scope (versi awal / MVP)
- Pelaporan via **Website** (responsif) dan **Android WebView**.
- Bot **WhatsApp** dan **Telegram** untuk membuat laporan dan mengecek status (alur terpandu dasar).
- Akun warga, petugas, admin, super admin dengan RBAC.
- Pelaporan anonim dengan kode pelacakan.
- Kategori, instansi, urgensi, dan SLA dasar.
- Lokasi laporan, peta sebaran, pemilihan titik.
- Upload foto bukti pelapor dan bukti penyelesaian.
- Penandaan laporan serupa (aturan lokasi + kategori + waktu) dan penautan duplikat.
- Verifikasi, distribusi, manajemen status, timeline, alasan keterlambatan.
- Notifikasi in-app dan melalui kanal bot.
- Dashboard warga, petugas, admin; statistik dasar.
- Audit log.

### Out of Scope (versi awal)
- Aplikasi Android native penuh (hanya WebView).
- Aplikasi iOS.
- Integrasi dua arah dengan sistem Lontara+ atau sistem OPD lain.
- Pembayaran, layanan non-pengaduan (perizinan, dsb.).
- Chatbot berbasis AI untuk percakapan bebas.
- Dukungan bahasa daerah.
- Kanal voice/telepon (call center).

### Future Development
- Notifikasi push native/FCM dan aplikasi Android native.
- Deteksi duplikat berbasis kemiripan teks/gambar.
- Klasifikasi kategori dan urgensi berbantuan ML.
- Integrasi API dengan sistem OPD/Lontara+ **[Konfirmasi kemungkinan]**.
- Dashboard transparansi publik dan *open data*.
- Voting/dukungan warga atas laporan (*upvote*).
- Dukungan multibahasa (Bahasa Indonesia, Makassar/Bugis).
- Kanal tambahan (misalnya SMS, Instagram DM).

---

## Asumsi dan Keputusan yang Perlu Dikonfirmasi

| # | Item | Status |
|---|---|---|
| K1 | Daftar awal kategori, instansi, dan pemetaannya | Belum ditentukan |
| K2 | Target SLA per urgensi | Usulan di atas, perlu disahkan |
| K3 | Penyedia WhatsApp (Cloud API resmi atau BSP) dan kebijakan template | Belum ditentukan |
| K4 | Penyedia peta (Google Maps Platform vs. alternatif seperti OpenStreetMap/Leaflet) dan anggaran | Belum ditentukan |
| K5 | Penyedia penyimpanan file (lokal, S3-compatible) | Belum ditentukan |
| K6 | Metode verifikasi akun warga (email/OTP) | Belum ditentukan |
| K7 | Kebijakan retensi data dan kepatuhan UU PDP | Perlu konsultasi hukum |
| K8 | Apakah pelapor anonim boleh menerima notifikasi via kanal (WhatsApp/Telegram) | Usulan: boleh, dengan pemisahan data |
| K9 | Baseline KPI (data riset Lontara+) | Data belum tersedia |
| K10 | Struktur instansi/wilayah kewenangan petugas | Belum ditentukan |

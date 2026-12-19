# Design — Laporin+

**UI/UX Design Document**

| Atribut | Keterangan |
|---|---|
| Versi dokumen | 0.1 (Draft perencanaan) |
| Status | Rancangan. Belum ada antarmuka yang dibangun. Nilai warna, ukuran, dan teks adalah usulan desain yang perlu divalidasi lewat prototipe dan uji pengguna. |
| Dokumen terkait | `PRD.md` (kebutuhan), `Architecture.md` (struktur frontend), `Schema.md` (nilai status/urgensi), `Desaugn.md` (spesifikasi token desain), `Agent.md` |

> Nama status, urgensi, kanal, dan role pada dokumen ini **harus identik** dengan `PRD.md` dan `Schema.md`. Nilai di basis data memakai bahasa Inggris (`pending`, `verified`, `in_progress`, `on_hold`, `resolved`, `rejected`); label tampilan memakai Bahasa Indonesia.

---

## UI/UX Flow

### Prinsip alur
1. **Melapor harus cepat:** pengguna dapat mengirim laporan dengan 5 langkah ringkas atau kurang, tanpa wajib mendaftar (opsi anonim).
2. **Status selalu terlihat:** setiap laporan menampilkan status terkini, posisi pada timeline, dan "apa selanjutnya".
3. **Alasan selalu dijelaskan:** tertunda atau ditolak selalu disertai alasan.
4. **Navigasi berbasis peran:** setiap peran mendapat menu dan dashboard yang berbeda; halaman di luar kewenangan tidak ditampilkan.

### Peta halaman per peran

| Peran | Halaman utama |
|---|---|
| **Publik (belum login)** | Landing page, Login, Registrasi, Lapor Cepat/Anonim, Lacak Laporan, Peta Publik |
| **Masyarakat** | Dashboard, Buat Laporan, Laporan Saya, Detail Laporan (status + timeline), Notifikasi, Profil |
| **Petugas** | Dashboard Petugas, Antrean/Tugas Saya, Tinjau & Verifikasi, Detail Penanganan, Peta Tugas, Notifikasi |
| **Admin** | Dashboard Admin, Semua Laporan, Distribusi, Duplikat, Kelola Petugas, Kelola Kategori/Instansi, Statistik & Laporan, Audit Log |
| **Super Admin** | Dashboard Super Admin, Kelola Admin & Hak Akses, Konfigurasi Sistem, Integrasi (status WhatsApp/Telegram/Peta), Keamanan & Aktivitas |

### Diagram alur: pengguna publik dan masyarakat

```mermaid
flowchart TD
    LP[Landing Page<br/>Lapor · Lacak · Peta] --> CH{Pilih tindakan}
    CH -->|Lapor| LOGIN{Sudah login?}
    CH -->|Lacak| TRK[Lacak Laporan<br/>masukkan nomor tiket / kode]
    CH -->|Lihat peta| PMAP[Peta Publik]

    LOGIN -->|Ya| F1
    LOGIN -->|Belum| OPT{Opsi}
    OPT -->|Masuk| AUTH[Login / Registrasi]
    OPT -->|Lapor anonim| F1
    AUTH --> DASH[Dashboard Masyarakat]
    DASH --> F1

    subgraph FORM["Form Pengaduan (maks. 5 langkah)"]
        F1[1. Kategori & urgensi] --> F2[2. Deskripsi]
        F2 --> F3[3. Lokasi di peta]
        F3 --> F3b{Ada laporan serupa?}
        F3b -->|Ya| SIM[Tampilkan laporan serupa:<br/>Dukung / Tetap kirim]
        F3b -->|Tidak| F4
        SIM --> F4[4. Foto/bukti]
        F4 --> F5[5. Tinjau & kirim<br/>toggle Anonim]
    end

    F5 --> DONE[Konfirmasi: nomor tiket<br/>+ kode pelacakan jika anonim]
    DONE --> DET[Detail Laporan]
    TRK --> DET
    DASH --> LIST[Laporan Saya] --> DET
    DET --> TL[Status + Timeline]
    TL --> DELAY[Alasan keterlambatan<br/>jika Tertunda]
    TL --> RES[Hasil penyelesaian + bukti<br/>+ rating / buka kembali]
```

### Diagram alur: petugas, admin, super admin

```mermaid
flowchart TD
    subgraph OFF["Petugas"]
        O1[Dashboard Petugas<br/>antrean, SLA, peta] --> O2[Daftar tugas<br/>filter status/urgensi]
        O2 --> O3[Detail & tinjau laporan]
        O3 --> O4{Verifikasi}
        O4 -->|Valid| O5[Koreksi kategori/urgensi → Diverifikasi]
        O4 -->|Tidak valid| O6[Isi alasan → Ditolak]
        O4 -->|Duplikat| O7[Tautkan ke laporan induk]
        O5 --> O8[Mulai proses → Diproses]
        O8 --> O9{Kendala?}
        O9 -->|Ya| O10[Isi alasan + target → Tertunda]
        O10 --> O8
        O9 -->|Tidak| O11[Unggah bukti + catatan → Selesai]
    end

    subgraph ADM["Admin"]
        A1[Dashboard Admin<br/>ringkasan, overdue, beban] --> A2[Semua laporan]
        A2 --> A3[Distribusi / tugaskan ulang]
        A1 --> A4[Kelola petugas, kategori, instansi]
        A1 --> A5[Statistik & ekspor]
        A1 --> A6[Audit log]
    end

    subgraph SUP["Super Admin"]
        S1[Dashboard Super Admin] --> S2[Kelola admin & hak akses]
        S1 --> S3[Konfigurasi: SLA, batas upload, kanal]
        S1 --> S4[Status integrasi & keamanan]
    end

    O1 -. eskalasi SLA .-> A1
    A3 --> O1
```

### Rincian per layar (ringkas)

| Layar | Isi utama | Catatan UX |
|---|---|---|
| **Landing page** | Pernyataan nilai, tombol utama "Buat Laporan", "Lacak Laporan", statistik ringkas (opsional), pilihan kanal (QR/tautan WhatsApp & Telegram), peta ringkas. | Tombol utama terlihat tanpa *scroll* di layar 360 px. |
| **Login & registrasi** | Email/telepon + password; tautan "Lapor tanpa akun". | Pesan galat spesifik namun tidak membocorkan keberadaan akun. |
| **Dashboard masyarakat** | Kartu ringkasan (Menunggu/Diproses/Selesai), laporan terbaru, notifikasi, tombol Buat Laporan. | Laporan dengan pembaruan baru diberi penanda. |
| **Form pengaduan** | Stepper 5 langkah; simpan draf otomatis di perangkat. | Satu tugas per layar di mobile. |
| **Kategori & urgensi** | Kartu kategori berikon; pilihan urgensi dengan penjelasan singkat (contoh situasi). | Urgensi "Kritis" memunculkan keterangan "ancaman keselamatan"; penyalahgunaan dapat dikoreksi petugas. |
| **Penentuan lokasi** | Peta dengan pin yang dapat digeser, tombol "Gunakan lokasi saya", pencarian alamat, alamat otomatis dapat disunting. | Jika izin lokasi ditolak, tersedia pencarian manual. Peringatan bila titik di luar Makassar. |
| **Upload bukti** | Pilih/ambil foto, pratinjau, hapus, indikator progres, batas jumlah/ukuran terlihat. | Kompresi di sisi klien sebelum unggah; opsi lanjut tanpa foto. |
| **Pelaporan anonim** | Toggle "Lapor sebagai anonim" dengan penjelasan: apa yang disembunyikan, cara melacak, peringatan kode hilang tidak dapat dipulihkan. | Setelah kirim: layar kode pelacakan dengan tombol salin/unduh. |
| **Detail laporan** | Nomor tiket, status (badge), kategori, urgensi, lokasi (peta mini), foto, deskripsi, instansi penanggung jawab, timeline. | Blok "Apa selanjutnya?" menjelaskan langkah berikut dalam bahasa sederhana. |
| **Tracking status** | Stepper horizontal status (Menunggu → Diverifikasi → Diproses → Selesai) dengan posisi saat ini; cabang Tertunda/Ditolak ditampilkan jelas. | Dapat diakses tanpa login dengan nomor tiket/kode. |
| **Timeline penanganan** | Daftar kronologis: waktu, peristiwa, pelaku (peran/instansi, bukan nama pribadi petugas **[Konfirmasi]**), catatan publik. | Catatan internal tidak pernah tampil ke warga. |
| **Informasi keterlambatan** | Banner kuning pada detail: "Laporan Tertunda", alasan, perkiraan tindak lanjut, kapan pembaruan terakhir. | Bila melewati SLA tanpa alasan, muncul teks netral "Sedang kami periksa" (bukan menyalahkan). |
| **Hasil penyelesaian** | Catatan penyelesaian, foto bukti (sebelum/sesudah), tanggal selesai, rating 1–5, tombol "Belum selesai? Buka kembali". | Rating opsional. |
| **Dashboard petugas** | Antrean menurut urgensi, hitungan per status, penanda SLA hampir/lewat, peta tugas, aktivitas terbaru. | Prioritas visual: Kritis/Tinggi di atas. |
| **Dashboard admin** | KPI (waktu respons, penyelesaian), grafik tren, laporan overdue, beban per petugas/instansi, distribusi kanal, antrean belum didistribusi. | Filter periode dan wilayah. |
| **Dashboard super admin** | Aktivitas login/aksi sensitif, kesehatan integrasi (WhatsApp, Telegram, Peta, Storage, Antrean), peringatan keamanan. | Menampilkan status "belum terhubung/terhubung/galat" per integrasi. |

### Alur percakapan bot (WhatsApp/Telegram)
Pengalaman bot mengikuti urutan yang sama dengan form web: **Menu** (Buat laporan · Cek status · Bantuan) → **Kategori** (tombol/daftar) → **Deskripsi** → **Lokasi** (kirim *location pin*) → **Foto** (opsional) → **Anonim?** (Ya/Tidak) → **Konfirmasi** → **Nomor tiket**. Pesan singkat, satu pertanyaan per giliran, selalu ada perintah "batal" dan "ulang". Detail teknis ada di `Architecture.md`.

---

## Design System

> Token visual di bawah diselaraskan dengan spesifikasi pada `Desaugn.md` (**Laporin+ Civic Service** v1.0.0) dan didefinisikan di `resources/css/app.css` (Tailwind CSS v4).

### Warna utama dan semantik
Karakter: layanan publik yang bersih, tepercaya, tegas, dan mudah dibaca (teal civic + aksen hangat).

| Token | Nama / Peran | Hex | Penggunaan |
|---|---|---|---|
| `primary` | Teal Utama | `#0F766E` | Tombol utama, tautan aktif, elemen aktif, aksen merek |
| `on-primary` | Putih | `#FFFFFF` | Teks kontras tinggi di atas latar `primary` |
| `primary-hover` | Teal Hover | `#11887E` | State hover elemen interaktif utama |
| `secondary` | Amber Gelap | `#855300` | Badge bantu, chip, sorotan sekunder (pemakaian hemat) |
| `accent` | Hijau Aksen | `#16A34A` | Sorotan, *focus ring*, callout |
| `neutral` | Permukaan Netral | `#FAF8FF` | Latar kartu khusus, backdrop modal, kontainer |
| `surface` / `background` | Putih | `#FFFFFF` | Latar halaman utama, kartu, modal, input |
| `surface-dim` | Putih Gading | `#F8FAFC` | Header tabel, latar kartu sekunder |
| `surface-container` | Abu Sangat Muda | `#F1F5F9` | Kontainer cekung, latar input, tombol sekunder |
| `text-primary` | Arang | `#0F172A` | Judul, teks utama |
| `text-secondary` | Abu Tua | `#475569` | Subjudul, teks bantuan |
| `text-muted` | Abu Redup | `#94A3B8` | Placeholder, label nonaktif |
| `border` / `outline` | Abu Muda | `#E2E8F0` | Border kartu, pemisah |
| `border-subtle` | Border Halus | `#F1F5F9` | Border kontainer halus |
| `error` | Merah Galat | `#EF4444` | Aksi destruktif, error validasi |
| `success` | Hijau Sukses | `#10B981` | Konfirmasi status positif |

Teks di atas `primary` (`#0F766E`) dan `secondary` (`#855300`) memakai `#FFFFFF` demi kontras WCAG 2.1 AA. Mode gelap: Future.

### Warna status laporan
Setiap status memiliki **warna + ikon + label teks** sehingga tidak bergantung pada warna semata.

| Nilai (`status`) | Label | Warna aksen | Latar badge | Teks badge | Ikon (Lucide) | Makna |
|---|---|---|---|---|---|---|
| `pending` | Menunggu | `#64748B` (abu-biru) | `#F1F5F9` | `#334155` | `clock` | Diterima, belum ditinjau |
| `verified` | Diverifikasi | `#2563EB` (biru) | `#DBEAFE` | `#1E3A8A` | `badge-check` | Dinyatakan valid, menunggu/siap ditangani |
| `in_progress` | Diproses | `#0891B2` (cyan) | `#CFFAFE` | `#164E63` | `loader` / `wrench` | Sedang ditangani petugas |
| `on_hold` | Tertunda | `#D97706` (amber) | `#FEF3C7` | `#78350F` | `pause-circle` | Ada kendala; **wajib ada alasan** |
| `resolved` | Selesai | `#16A34A` (hijau) | `#DCFCE7` | `#14532D` | `check-circle-2` | Tuntas, ada bukti |
| `rejected` | Ditolak | `#DC2626` (merah) | `#FEE2E2` | `#7F1D1D` | `x-circle` | Tidak diproses; **wajib ada alasan** |

Aturan konsistensi: warna status dipakai identik di badge, timeline, penanda peta, grafik, dan notifikasi. Hijau hanya untuk *selesai*; merah hanya untuk *ditolak* atau galat; amber untuk *tertunda*/peringatan.

### Warna urgensi
| Nilai (`urgency`) | Label | Warna | Ikon |
|---|---|---|---|
| `low` | Rendah | `#64748B` | `arrow-down` |
| `medium` | Sedang | `#2563EB` | `minus` |
| `high` | Tinggi | `#EA580C` | `arrow-up` |
| `critical` | Kritis | `#B91C1C` | `alert-triangle` |

Urgensi ditampilkan sebagai chip bergaris (*outline*) agar berbeda secara visual dari badge status yang berlatar penuh.

### Typography
| Peran | Spesifikasi |
|---|---|
| Font Display & Judul | **Plus Jakarta Sans** (`display-lg` 48px/700/1.2, `display-lg-mobile` 36px/700/1.25, `headline-lg` 32px/700/1.25, `headline-md` 28px/600/1.25, `headline-sm` 24px/600/1.3, `title-lg` 20px/600/1.3). |
| Font Isi & Label | **Inter** (`body-md` 16px/400/1.5, `body-sm` 14px/400/1.5, `label-sm` 12px/500/1.5; fallback `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`). Dimuat swap; subset Latin. |
| Skala | Skala Major Third (1.25): `text-xs` 12 / `sm` 14 / `base` 16 / `xl` 20 / `2xl` 24–28 / `3xl` 32 / `4xl` 36 / `5xl` 48 px |
| Aturan | Teks isi minimum 16 px di mobile; hindari seluruh teks huruf kapital kecuali label singkat; panjang baris maksimum ±70 karakter |

### Spacing
Base grid **8 px** (`xs`=4, `sm`=8, `md`=16, `lg`=24, `xl`=32 px; *canvas shelf spacing* 80 px, *screen margins* 24 px) selaras dengan skala Tailwind. Padding kartu 16 px (mobile) / 24 px (desktop); jarak antar bagian 24–32 px; gutter halaman 16 px (mobile), 24 px (tablet/desktop). Kontainer konten maksimum 1280 px; formulir maksimum 640 px.

### Border radius
`sm` 2 px · `DEFAULT` 4 px (tombol, input) · `md` 6 px · `lg` 8 px (kartu standar) · `xl` 12 px (kartu utama, panel) · `full` 9999 px (badge, avatar, pill).

### Elevation & Depth (Shadow)
| Token | Nilai | Penggunaan |
|---|---|---|
| `shadow-none` | Flat surface | Kanvas halaman dasar dan kartu inline |
| `shadow-sm` / `shadow-md` | Raised surface | Kartu interaktif, menu dropdown, header lengket |
| `shadow-xl` | Overlay surface | Modal, drawer, dan popover melayang |

Bayangan dipakai hemat; batas halus (`border` `#E2E8F0` / `border-subtle` `#F1F5F9`) lebih diutamakan di tabel dan dashboard.

### Motion & Micro-interaction
- **Fast (`150ms ease-out`):** hover tombol, *focus ring*, dan toggle switch.
- **Standard (`250ms ease-in-out`):** transisi drawer, masuknya modal, dan perpindahan tab.
- Hormati `prefers-reduced-motion`.

### Iconography
Pustaka tunggal **Lucide React** **[Rekomendasi]** (gaya garis konsisten, ukuran 16/20/24 px, tebal garis 2). Ikon bermakna selalu disertai label atau `aria-label`. Ikon kategori (jalan, sampah, drainase/banjir, lampu jalan, layanan publik, dll.) mengikuti daftar kategori final **[Konfirmasi]**.

### Responsive breakpoints
Mobile-first (Tailwind default).

| Breakpoint | Lebar | Pola tata letak |
|---|---|---|
| (dasar) | < 640 px | 1 kolom; navigasi bawah (bottom nav) untuk warga; tabel menjadi daftar kartu |
| `sm` | ≥ 640 px | 1–2 kolom, form tetap satu kolom |
| `md` | ≥ 768 px | Sidebar dapat diciutkan; grid 2 kolom |
| `lg` | ≥ 1024 px | Sidebar tetap untuk staf; dashboard 3–4 kolom |
| `xl` | ≥ 1280 px | Kontainer maksimum; panel detail berdampingan |

Target minimum layar: 320 px.

### Accessibility
- Standar target **WCAG 2.1 AA**: kontras teks ≥ 4,5:1 (teks besar ≥ 3:1), komponen UI ≥ 3:1.
- Status tidak hanya dibedakan warna: selalu ikon + teks.
- Area sentuh minimum 44×44 px; jarak antar target cukup.
- Navigasi penuh via keyboard, fokus terlihat jelas (*focus ring* 2 px `primary` `#0F766E`), urutan tab logis, *skip link*.
- Label formulir terhubung ke input; pesan galat berdampingan dengan field dan diumumkan (`aria-live`).
- Atribut ARIA pada modal (fokus terjebak, `Esc` menutup), tab, dan timeline (`<ol>`).
- Peta: alternatif non-visual (daftar lokasi/alamat teks); pin dapat dipindah via input alamat.
- Hormati `prefers-reduced-motion`; hindari animasi berkedip.
- Teks alternatif untuk foto laporan (deskripsi laporan) dan gambar fungsional.
- Bahasa dokumen `lang="id"`.

---

## Components

Komponen reusable berada di `frontend/src/components/` (`ui/`, `features/`) dan layout di `frontend/src/layouts/`, berbasis **shadcn/ui (Radix UI)** dan Tailwind CSS v4 (`frontend/src/styles/app.css`). Seluruh komponen menerima properti tipe TypeScript, mendukung keadaan *disabled/loading/error* bila relevan, dan mengikuti token di atas.

### Layout
| Komponen | Fungsi | Penggunaan |
|---|---|---|
| **Navbar** | Bilah atas: logo, navigasi publik, notifikasi, menu pengguna. | Seluruh halaman; berubah sesuai status login. Di mobile: ikon notifikasi + menu *hamburger*. |
| **Sidebar** | Navigasi utama staf (Petugas/Admin/Super Admin), item sesuai role, dapat diciutkan. | Layout dashboard `lg` ke atas; di bawahnya menjadi *drawer*. |
| **Footer** | Tautan kebijakan privasi, kontak, kanal resmi. | Halaman publik. |

### Dasar UI
| Komponen | Fungsi | Penggunaan |
|---|---|---|
| **Button** | Varian `primary`, `secondary`, `ghost`, `danger`; ukuran `sm/md/lg`; keadaan `loading`. | CTA, aksi form. Satu `primary` per area. |
| **Input** | Teks/angka/password dengan label, bantuan, galat, ikon. | Seluruh form. |
| **Select** | Pilihan tunggal (dan bisa dicari untuk daftar panjang). | Kategori, instansi, filter. |
| **Modal** | Dialog dengan fokus terjebak, judul, aksi. | Konfirmasi aksi (tolak, tunda wajib alasan), pratinjau foto. |
| **Alert** | Pesan `info/success/warning/error` inline. | Banner keterlambatan, galat form, peringatan anonim. |
| **Badge** | Menampilkan **status** dan **urgensi** sesuai token. Props: `type: 'status' \| 'urgency'`, `value`. | Daftar, detail, peta, tabel. Satu sumber pemetaan warna/ikon. |
| **Card** | Pembungkus konten dengan header/aksi. | Ringkasan, daftar laporan di mobile. |

### Data dan navigasi data
| Komponen | Fungsi | Penggunaan |
|---|---|---|
| **Data Table** | Tabel dengan sortir, kolom dapat disembunyikan, pilih baris, *empty/loading state*; responsif menjadi kartu di mobile. | Daftar laporan staf, pengguna, audit log. |
| **Pagination** | Navigasi halaman (server-side) dengan jumlah per halaman. | Di bawah tabel/daftar. |
| **Search Bar** | Pencarian dengan *debounce* (nomor tiket, kata kunci). | Atas daftar laporan. |
| **Filter** | Panel filter status, urgensi, kategori, kanal, tanggal, wilayah; chip filter aktif; tombol reset. | Daftar laporan, laporan statistik. |

### Fitur khusus Laporin+
| Komponen | Fungsi | Penggunaan |
|---|---|---|
| **Map Component** | Dua mode: `picker` (pin dapat digeser, geolokasi, cari alamat) dan `viewer` (marker berklaster dengan warna status, popup ringkas, filter, radius). Dibungkus agar penyedia peta dapat diganti. | Form lokasi, detail laporan, peta publik/tugas. |
| **Upload Component** | Pilih/ambil foto, pratinjau, progres, validasi tipe/ukuran, penghapusan, kompresi klien. | Form laporan, bukti penyelesaian petugas. |
| **Complaint Status Timeline** | Daftar vertikal peristiwa (waktu, status, ikon, catatan publik, alasan). Varian `public` (warga) dan `staff` (menampilkan catatan internal). | Detail laporan, halaman lacak. |
| **Notification Component** | Lonceng dengan jumlah belum dibaca, daftar dropdown/halaman, tandai terbaca, tautan ke laporan; *toast* untuk peristiwa baru. | Navbar, halaman notifikasi. |
| **Dashboard Chart** | Pembungkus grafik (garis tren, batang per kategori, donat status/kanal) berwarna sesuai token; tabel alternatif untuk aksesibilitas. | Dashboard admin/petugas, laporan. |
| **Complaint Card** *(turunan)* | Ringkasan laporan: tiket, judul, Badge status+urgensi, lokasi, waktu pembaruan terakhir. | Daftar warga/petugas di mobile. |
| **Stepper** *(turunan)* | Indikator langkah form 1–5 dan alur status. | Form pengaduan, halaman lacak. |
| **Empty/Error/Loading State** | Tampilan seragam untuk kondisi data kosong, gagal, dan memuat (skeleton). | Seluruh halaman data. |

---

## Design Decisions

| Keputusan | Alasan | Implementasi |
|---|---|---|
| **Kemudahan akses masyarakat** | Warga beragam usia dan literasi digital; hambatan masuk menurunkan pelaporan. | Lapor tanpa akun (anonim), bahasa Indonesia sederhana, langkah singkat, alternatif lewat WhatsApp/Telegram. |
| **Mobile-first & responsif** | Sebagian besar warga mengakses lewat ponsel; Android WebView dan bot juga mobile. | Desain dari 320–360 px, bottom nav, target sentuh besar, tabel→kartu, gambar dikompresi. |
| **Konsistensi tampilan** | Mengurangi beban belajar dan memudahkan pengembangan. | Design token (Tailwind CSS v4 di `resources/css/app.css`), satu pustaka ikon (Lucide React), komponen `Badge` tunggal untuk status/urgensi. |
| **Transparansi status laporan** | Inti masalah yang diangkat riset keluhan Lontara+: kepastian dan kejelasan proses. | Stepper + timeline di setiap detail, blok "Apa selanjutnya?", alasan wajib pada Tertunda/Ditolak, tanggal pembaruan terakhir terlihat. |
| **Kemudahan navigasi** | Peran berbeda butuh tugas berbeda. | Menu berbasis role, dashboard khusus, filter dan pencarian konsisten, *breadcrumb* di halaman staf. |
| **Perlindungan identitas pelapor** | Kekhawatiran privasi menghambat pelaporan. | Toggle anonim yang jelas dengan penjelasan; UI staf tidak memiliki elemen untuk menampilkan identitas anonim; peringatan agar tidak menulis data pribadi; timeline publik menampilkan peran/instansi, bukan nama personal **[Konfirmasi]**. |
| **Aksesibilitas** | Layanan publik harus dapat dipakai semua warga. | WCAG 2.1 AA, status ikon+teks, keyboard, ARIA, alternatif teks untuk peta. |
| **Pengalaman pada Android WebView** | WebView memiliki batasan (izin, unggah berkas, navigasi, penyimpanan). | Hindari `target=_blank` dan *popup*; tangani tombol *back* dengan riwayat Inertia; unggah lewat `<input type="file" accept="image/*" capture>` yang didukung `WebChromeClient`; minta izin lokasi/kamera lewat aplikasi pembungkus dengan penjelasan di UI; *safe-area* dan viewport meta; *pull-to-refresh* dinonaktifkan pada form; autentikasi menggunakan cookie sesi Fortify (`HttpOnly`, `SameSite=Lax`) tanpa menyimpan token rahasia di `localStorage`; deteksi koneksi lambat dengan pesan *offline* dan penyimpanan draf; peta ringan (tile adaptif). |
| **Netralitas bahasa pada keterlambatan** | Menjaga kepercayaan tanpa menyalahkan siapa pun. | Teks siap pakai: "Laporan Anda tertunda karena …, perkiraan tindak lanjut …". |
| **Pengurangan duplikat di sisi pengguna** | Mengurangi beban petugas. | Saran laporan serupa sebelum kirim, tombol "Dukung laporan ini" **[Konfirmasi]** (fitur dukungan = Should/Future). |

### Catatan yang belum ditentukan
- Identitas visual resmi (logo, nama font resmi, warna pemerintah kota) belum tersedia; palet di atas bersifat sementara **[Konfirmasi]**.
- Konten teks (copywriting) final dan daftar kategori belum ditentukan **[Konfirmasi]**.
- Prototipe/wireframe belum dibuat; dokumen ini berisi spesifikasi alur dan sistem desain sebagai dasar pembuatannya.

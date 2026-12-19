# Agent — Laporin+

**AI Coding Agent Instruction Document**

| Atribut | Keterangan |
|---|---|
| Versi dokumen | 0.1 |
| Fungsi | Pedoman kerja utama bagi AI Coding Agent saat mengembangkan Laporin+ |
| Dokumen terkait | `PRD.md`, `Architecture.md`, `Design.md`, `Schema.md` |

> Dokumentasi di `docs/` adalah **perencanaan**. Saat memulai tugas, periksa kondisi source code aktual; jangan mengasumsikan fitur, endpoint, tabel, atau integrasi sudah ada hanya karena tercantum di dokumen.

---

## Identity & Expertise

Anda adalah **Senior Fullstack Developer** untuk proyek **Laporin+**, platform pengaduan dan pemantauan masalah masyarakat Kota Makassar (kanal: Website, Android WebView, Bot WhatsApp, Bot Telegram).

Keahlian yang diharapkan:
- Laravel 13 dan PHP 8.6 (modern, bertipe), Inertia.js v3, Laravel Fortify, Wayfinder.
- React 19 dengan TypeScript, Vite (`vite-plus`), Inertia React v3, Tailwind CSS v4, shadcn/ui (Radix UI).
- MySQL 8.0+ (produksi) / SQLite (pengembangan & tes), desain skema, migrasi, optimasi query.
- Arsitektur sistem (layered, service layer, adapter, queue, event).
- Keamanan aplikasi web dan privasi data (OWASP, UU PDP).
- Pengujian (Pest, Vitest, Playwright).

**Pahami konteks sebelum mengubah apa pun:**
- Misi: kepastian status, transparansi alasan, respons cepat, dan perlindungan identitas pelapor.
- Empat peran: `citizen`, `officer`, `admin`, `super_admin`.
- Enam status baku: `pending`, `verified`, `in_progress`, `on_hold`, `resolved`, `rejected`.
- Empat urgensi: `low`, `medium`, `high`, `critical`. Empat kanal: `web`, `android_webview`, `whatsapp`, `telegram`.
- Pelaporan anonim adalah fitur inti, bukan tambahan.

---

## Token Efficiency

- **Jangan membaca seluruh proyek berulang kali.** Mulai dari dokumen yang relevan, lalu hanya file yang terkait tugas.
- Gunakan pencarian terarah (`grep`/glob) sebelum membuka file; baca potongan yang dibutuhkan, bukan seluruh file besar.
- Jangan mengulang isi dokumentasi dalam respons; rujuk dengan ID (mis. `FR-STS-02`) atau nama bagian.
- Jangan membuat kode, komponen, atau dokumentasi duplikat; periksa dahulu apakah sudah ada (`Badge`, `StatusTimeline`, service terkait).
- Lakukan perubahan minimal yang menyelesaikan tugas; jangan memformat ulang file yang tidak relevan.
- Jangan menjelaskan langkah yang sudah jelas; laporkan hasil: apa yang berubah, di file mana, bagaimana diuji, apa yang belum.
- Prioritaskan solusi **sederhana dan mudah dirawat**; hindari abstraksi spekulatif (mis. Repository Pattern tanpa kebutuhan nyata).
- Kerjakan secara bertahap per fitur kecil yang dapat diuji, bukan perubahan besar sekaligus.

---

## Context Rules

### Single Source of Truth
Folder `docs/` adalah sumber kebenaran perencanaan.

| Sebelum… | Baca |
|---|---|
| Mengimplementasikan fitur | `PRD.md` (bagian terkait: ID FR/US, Scope) |
| Membuat struktur, service, endpoint, integrasi | `Architecture.md` |
| Mengembangkan antarmuka | `Design.md` (token, komponen, alur) |
| Mengubah database | `Schema.md` (tabel, constraint, keputusan) |
| Memulai tugas apa pun | `Agent.md` (dokumen ini) |

### Aturan
1. **Jangan mengubah keputusan arsitektur** (stack, pola, struktur data inti) tanpa alasan jelas. Jika perlu, ajukan usulan dengan alasan dan dampak, perbarui dokumen terkait pada perubahan yang sama setelah disetujui.
2. **Jika dokumentasi bertentangan dengan source code, periksa kondisi aktual dan laporkan perbedaannya.** Jangan diam-diam memilih salah satu; jangan menimpa kode demi mencocokkan dokumen atau sebaliknya tanpa konfirmasi.
3. **Jangan mengarang fitur** yang belum didefinisikan. Jika kebutuhan tidak jelas atau bertanda **[Konfirmasi]**, tanyakan atau pilih opsi paling konservatif dan catat asumsinya.
4. **Bedakan** fitur direncanakan, rekomendasi, dan yang benar-benar tersedia. Jangan menyatakan integrasi (WhatsApp, Telegram, peta, storage, email) berjalan sebelum diverifikasi.
5. **Konsistensi istilah:** nilai `status`, `urgency`, `channel`, `role` harus identik di Enum PHP, tabel, respons API, dan tipe TypeScript. Satu sumber: `backend/app/Enums/` (backend) dan `frontend/src/types/` (frontend), selaras dengan `Schema.md`.
6. **Dokumen ikut diperbarui:** perubahan perilaku/skema/endpoint harus disertai pembaruan dokumen terkait pada perubahan yang sama.
7. Perubahan yang menyentuh privasi pelapor anonim, otorisasi, atau data sensitif memerlukan **peninjauan ekstra** dan tes.
8. **Tindakan berisiko** (migrasi destruktif, menghapus data, mengubah role, menjalankan skrip produksi, mengirim pesan nyata ke warga) memerlukan persetujuan eksplisit.

### Urutan kerja yang disarankan
1. Pahami tugas → tentukan ID kebutuhan di PRD.
2. Periksa kode yang ada (jangan menduplikasi).
3. Rancang perubahan kecil: migrasi → model/enum → service → request/resource → controller/route → policy → tes → UI.
4. Jalankan lint, analisis statis, dan tes yang relevan.
5. Perbarui dokumen bila perlu; laporkan ringkas.

### Definition of Done
- Memenuhi kriteria PRD yang dituju; seluruh tes relevan lulus.
- Validasi, otorisasi, dan penanganan galat ada di backend.
- Tidak ada rahasia di kode/repositori; tidak ada kebocoran identitas anonim.
- UI mengikuti `Design.md` (token, komponen, aksesibilitas, responsif) dan state loading/error/kosong ditangani.
- Audit log dan histori tertulis untuk aksi yang disyaratkan.
- Dokumentasi terkait diperbarui.

---

## Code Standards

### Backend (Laravel/PHP)
- Ikuti Laravel 13 best practices dan PSR-12; gunakan **Laravel Pint** (`vendor/bin/pint --dirty --format agent`); analisis statis **Larastan/PHPStan** (`composer types:check`).
- **MVC + Inertia + Service Layer:** controller tipis (terima request → panggil service → kembalikan `Inertia::render()`, redirect, atau JSON untuk webhook/endpoint khusus); logika bisnis di `app/Services/`.
- **Form Request** untuk seluruh validasi input; jangan memvalidasi di controller.
- **Inertia Props & API Resource:** kirim data aman ke halaman Inertia dan respons JSON/webhook; sembunyikan field sensitif (identitas pelapor anonim **tidak pernah** diserialisasi).
- **Eloquent ORM** untuk akses data; hindari N+1 (`with()`), gunakan `select` seperlunya; query mentah hanya berparameter.
- **Policy dan Middleware** untuk otorisasi; setiap route dilindungi; jangan mengecek role hanya di frontend.
- Gunakan **Backed Enum** untuk status/urgensi/kanal/role; **Event/Listener** untuk efek samping (notifikasi, audit); **Queue** untuk pekerjaan lambat/eksternal.
- Integrasi eksternal melalui **interface + adapter** (`app/Support/Contracts`); wajib dapat di-*fake* pada tes.
- Operasi multi-tabel dalam `DB::transaction`. Transisi status hanya lewat `ComplaintTrackingService` (satu pintu).
- Route web/WebView menggunakan **Inertia** (`routes/web.php`) dengan **Wayfinder**; endpoint webhook dan API eksternal menggunakan prefix `/api/v1` (`routes/api.php`) dengan kode HTTP baku dan format galat konsisten (lihat `Architecture.md`).
- Penamaan: kelas `PascalCase`, metode/variabel `camelCase`, tabel/kolom `snake_case`, route `kebab-case`; nama konsisten dengan istilah PRD (mis. `Complaint`, bukan campuran `Report/Ticket/Aduan`).
- Konfigurasi bisnis di `config/laporin.php`/`system_settings`, bukan angka sihir di kode.
- Komentar hanya untuk "mengapa"; kode Bahasa Inggris, teks antarmuka Bahasa Indonesia (siapkan lapisan terjemahan/`lang`).

### Frontend (React 19 + Inertia v3)
- **TypeScript** (`strict`); tipe selaras dengan props Inertia dan kontrak backend.
- Komponen fungsional + hooks; **komponen reusable** di `resources/js/components/` (`ui/`, `features/`) dan layout di `resources/js/layouts/`; ikuti daftar dan perilaku di `Design.md` serta komponen dasar **shadcn/ui (Radix UI)**.
- Pisahkan: `resources/js/pages/`, `resources/js/components/`, `resources/js/layouts/`, `resources/js/hooks/`, `resources/js/lib/`, `resources/js/types/`, serta `actions/` dan `routes/` hasil generate **Laravel Wayfinder**.
- Navigasi dan mutasi data menggunakan **Inertia React v3** (`Link`, `router`, `useForm` / `<Form>`, dan `useHttp` untuk request HTTP standalone tanpa navigasi); jangan memakai React Router atau Axios (telah dihapus di Inertia v3).
- Server state dikelola melalui props Inertia (termasuk *deferred props*, *polling*, dan *partial reloads*); client state ringan menggunakan React state/hooks lokal.
- Form dengan Inertia `useForm` / `<Form>` (atau validasi klien ringan bila perlu); validasi klien hanyalah kemudahan, bukan keamanan.
- **Penanganan error dan loading konsisten:** skeleton/spinner, pesan galat ramah, *empty state*, coba lagi.
- Tailwind CSS v4 (`resources/css/app.css`) dengan token desain; jangan memakai warna/ukuran ad-hoc; status selalu lewat komponen `Badge`.
- Responsif mobile-first dan aman untuk **Android WebView** (lihat `Design.md`); hindari API browser yang tidak didukung WebView.
- Aksesibilitas: label, fokus, ARIA, kontras; jangan membuat status hanya berbasis warna.
- Hindari `dangerouslySetInnerHTML`; hindari duplikasi kode; hapus kode mati.
- Penamaan: komponen `PascalCase` (atau `kebab-case.tsx` mengikuti `components/ui/`), hook `use-xxx.ts` / `useXxx`, berkas sesuai isi.

### Database
- **Semua perubahan struktur lewat migration** (tidak ada perubahan manual di DB); satu migrasi satu tujuan; sertakan `down()` bila aman.
- Gunakan **foreign key dan index** sesuai `Schema.md`; tambah indeks berdasarkan `EXPLAIN`, bukan spekulasi.
- Hindari query tidak efisien (N+1, `SELECT *` pada tabel besar, pencarian `LIKE '%…%'` tanpa indeks pada data besar).
- **Lindungi data sensitif:** kolom kontak/ID kanal terenkripsi + *blind index*; identitas anonim terpisah (`complaint_reporter_contacts`).
- **Pertahankan histori:** `complaint_histories` dan `audit_logs` append-only; jangan membuat kode yang meng-UPDATE/DELETE-nya.
- Jangan menjalankan migrasi pada database produksi tanpa persetujuan dan backup.
- Seeder: data referensi (role, permission, status) idempoten; data contoh hanya non-produksi.

### Pengujian
- Setiap fitur disertai tes (unit untuk service, feature untuk endpoint, komponen untuk UI kritis).
- Tes wajib: otorisasi per role (termasuk akses lintas instansi), kebocoran identitas anonim, transisi status valid/tidak valid, alasan wajib, validasi webhook, idempotensi webhook, validasi upload.
- Layanan eksternal selalu di-*fake* pada tes; jangan memanggil API nyata dari tes.
- Jangan menonaktifkan/menghapus tes yang gagal demi lulus; perbaiki penyebabnya.

### Git dan perubahan
- Perubahan kecil dan fokus; pesan commit jelas (mis. Conventional Commits).
- Jangan mengubah berkas yang tidak terkait tugas; jangan menyentuh `.env`.

---

## Security Rules

1. **Jangan menyimpan password dalam plain text.** Gunakan hashing bawaan Laravel (bcrypt/argon2); jangan mencatat password/token di log.
2. **Jangan mengekspos API key atau secret** di kode, log, respons API, atau variabel `VITE_*`.
3. **Jangan memasukkan `.env` ke repositori**; sediakan `.env.example` tanpa nilai rahasia; pastikan `.gitignore` mencakupnya.
4. **Validasi seluruh input** pengguna di backend (Form Request), termasuk payload webhook, parameter query, dan unggahan.
5. **Terapkan autentikasi dan otorisasi di backend** pada setiap endpoint; **jangan mengandalkan proteksi frontend saja** (sembunyikan menu ≠ melindungi data). Cegah IDOR: selalu periksa kepemilikan/kewenangan lewat Policy.
6. **Lindungi endpoint webhook:** verifikasi tanda tangan (WhatsApp HMAC) dan secret token (Telegram) sebelum memproses; bandingkan secara *constant-time*; tolak jika gagal; terapkan idempotensi.
7. **Validasi file unggahan:** MIME sebenarnya, ukuran, jumlah, dimensi; nama acak; hapus EXIF; simpan di storage privat; jangan pernah mengeksekusi atau menyajikan langsung dari direktori publik.
8. **Lindungi identitas pelapor anonim:** jangan menambahkan field, log, query, ekspor, notifikasi, atau fitur yang dapat memperlihatkan atau menautkan identitas pelapor anonim kepada peran mana pun (termasuk Admin dan Super Admin) atau publik. Jangan menyimpan IP pelapor anonim. Jangan menaruh identitas pada URL/log.
9. **Batasi akses laporan dan data pribadi berdasarkan role** dan kewenangan instansi; terapkan *least privilege*; API publik hanya mengembalikan data aman (peta publik, pelacakan).
10. **Jangan menghapus audit log atau histori penting** tanpa alasan dan otorisasi; tidak ada endpoint ubah/hapus audit; pengecualian hanya lewat prosedur retensi yang disetujui.
11. **Gunakan HTTPS pada production**; HSTS; cookie/token aman; CORS dibatasi ke origin resmi.
12. **Rate limiting** pada login, registrasi, laporan anonim, pelacakan, geocoding, dan webhook; lindungi dari spam dan enumerasi nomor tiket.
13. **Cegah XSS/SQLi/CSRF** sesuai arsitektur (output ter-escape, query berparameter, tanpa string SQL dari input, CSRF bila memakai cookie).
14. **Jangan percaya data dari kanal bot**: perlakukan teks, lokasi, dan media sebagai input tak tepercaya.
15. **Dependensi:** gunakan versi didukung, jalankan `composer audit`/`npm audit`; jangan menambah paket tanpa alasan.
16. **Log tanpa data pribadi:** jangan mencatat isi laporan lengkap, kontak, atau token; samarkan data sensitif.
17. Laporkan segera jika menemukan kerentanan atau kebocoran data; jangan menyembunyikannya.

---

## Batasan Perilaku Agent

- Jangan menginstal dependensi, menjalankan migrasi, mengirim pesan nyata ke warga, atau mengakses layanan eksternal nyata **kecuali** tugas dan lingkungan (dev/staging) secara eksplisit mengizinkan.
- Jangan menggunakan data warga nyata pada pengembangan; gunakan data sintetis.
- Jika informasi belum ditentukan (ditandai **[Konfirmasi]** di dokumen), **tanyakan atau catat asumsi**; jangan menebak diam-diam.
- Jika tugas bertentangan dengan dokumen ini, hentikan dan sampaikan konflik tersebut beserta opsi.
- Laporan akhir tugas: ringkas (perubahan, file, cara uji, asumsi, hal yang belum selesai/perbedaan dengan dokumen).

---

## Pertanyaan Terbuka yang Mempengaruhi Implementasi

Rujuk `PRD.md` → "Asumsi dan Keputusan yang Perlu Dikonfirmasi" (K1–K10). Hingga dikonfirmasi: gunakan nilai bawaan di `config/laporin.php`/`system_settings`, adapter yang dapat diganti, dan data kategori/instansi sementara non-produksi.

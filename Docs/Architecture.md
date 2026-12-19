# Architecture — Laporin+

**System Architecture Document**
Backend: Laravel 13 (PHP 8.6) REST API (`backend/`) · Frontend: React 19 SPA (`frontend/`) · Database: MySQL 8.0+ (Produksi) / SQLite (Dev & Tes)

| Atribut | Keterangan |
|---|---|
| Versi dokumen | 0.1 (Draft perencanaan) |
| Status | Rancangan. Belum ada komponen yang diimplementasikan atau terhubung. |
| Dokumen terkait | `PRD.md`, `Design.md`, `Schema.md`, `Agent.md` |

> **Label:** **[Ditetapkan]** = keputusan arsitektur dasar dari spesifikasi proyek; **[Rekomendasi]** = saran teknis; **[Konfirmasi]** = perlu keputusan. Semua endpoint, service, dan integrasi di dokumen ini adalah **rancangan**, bukan klaim ketersediaan.

---

## Tech Stack

### Backend
| Teknologi | Fungsi | Alasan pemilihan | Alternatif |
|---|---|---|---|
| **PHP 8.6** | Bahasa backend | Ekosistem matang, *type-safe*, performa tinggi. | – |
| **Laravel 13** (`laravel/framework: ^13.17`) | Framework fullstack & API | Menyediakan routing, Eloquent, queue, validasi, policy, scheduler dalam satu kerangka. | Symfony (tidak dipilih: lebih berat untuk tim kecil) |
| **Inertia.js Laravel v3** (`inertiajs/inertia-laravel: ^3.0`) | Jembatan server-driven SPA | Menghubungkan controller Laravel langsung ke halaman React tanpa boilerplate REST CRUD terpisah. | REST API + React Router terpisah |
| **Laravel Fortify** (`laravel/fortify`) | Autentikasi berbasis sesi & 2FA | Autentikasi siap pakai (login, registrasi, reset password, 2FA) dengan cookie sesi aman; kompatibel dengan `@laravel/passkeys`. | Laravel Sanctum (jika butuh token API mobile native terpisah) |
| **Laravel Wayfinder** (`laravel/wayfinder`) | Generator route/action TypeScript | Menghasilkan fungsi route & controller aman-tipe (`resources/js/actions/`, `resources/js/routes/`). | Ziggy |
| **Eloquent ORM** | Akses data | Relasi ekspresif, soft deletes, scope, `casts()` method. | Query Builder untuk query pelaporan berat |
| **Form Request** | Validasi input | Memisahkan validasi dari controller; error otomatis dipetakan ke Inertia form. | – |
| **Policies & Gates** | Otorisasi | Kontrol akses per resource dan per role. | Paket `spatie/laravel-permission` untuk permission granular **[Rekomendasi]** |
| **Inertia Props & API Resources** | Transformasi data & respons | Kontrak data konsisten, mudah menyembunyikan field sensitif (termasuk identitas anonim). | – |
| **Laravel Queue** | Proses asinkron | Notifikasi, unduh media bot, pemrosesan gambar. Driver: Redis **[Rekomendasi]**; `database` untuk awal. | SQS, RabbitMQ |
| **Laravel Cache** | Cache | Cache data referensi (kategori), rate limiter, statistik. Driver Redis **[Rekomendasi]**; `database` untuk dev. | File cache |
| **Laravel Scheduler** | Tugas terjadwal | Deteksi SLA overdue, eskalasi, pembersihan lampiran/token. | – |
| **OpenAPI/Swagger** *(opsional untuk `/api/v1`)* | Dokumentasi endpoint webhook/API | Berguna bila endpoint eksternal/webhook didokumentasikan terpisah (`dedoc/scramble`). | Postman collection |

### Frontend
| Teknologi | Fungsi | Alasan | Alternatif |
|---|---|---|---|
| **React 19** (`react: ^19.2.0`) + React Compiler | Library UI | Komponen modern dengan optimasi otomatis dari React Compiler (`@vitejs/plugin-react`). | – |
| **TypeScript 5.7+** | Bahasa frontend | Tipe aman untuk props Inertia, Wayfinder routes, dan enum role/status. | JavaScript |
| **Vite (`vite-plus`)** | Build tool & dev server | Cepat, mendukung `@inertiajs/vite`, `@laravel/vite-plugin-wayfinder`, dan `@tailwindcss/vite`. | – |
| **Inertia.js React v3** (`@inertiajs/react: ^3.0.0`) | Routing SPA, form, & HTTP client | Menangani navigasi (`Link`, `router`), form (`useForm`/`<Form>`), *deferred props*, *polling*, serta request standalone (`useHttp`). Tidak memakai React Router maupun Axios. | React Router + Axios + TanStack Query |
| **Tailwind CSS v4** (`@tailwindcss/vite`) | Styling | Konfigurasi CSS-first (`resources/css/app.css`), selaras dengan design tokens (`Design.md`). | – |
| **shadcn/ui (Radix UI)** + **Lucide React** + **Sonner** | Komponen UI, ikon, & toast | Komponen aksesibel berbasis Radix UI (`resources/js/components/ui/`), ikon konsisten, notifikasi toast. | Headless UI |
| **Leaflet + OpenStreetMap tiles** **[Rekomendasi default]** | Peta interaktif | Tanpa biaya lisensi per pemuatan peta; cukup untuk marker, klaster, radius. | Google Maps Platform (kualitas data dan geocoding lebih kaya, berbayar) **[Konfirmasi]** |
| **Recharts** **[Rekomendasi]** | Grafik dashboard | Mudah dipadukan dengan React. | Chart.js, ECharts |

### Database
| Teknologi | Fungsi | Alasan |
|---|---|---|
| **MySQL 8.0+** *(produksi/staging)* / **SQLite** *(dev/tes)* | Database relasional utama | MySQL 8.0+ mendukung tipe `JSON`, spatial index (`POINT SRID 4326`), dan window function untuk produksi. SQLite dipakai default di lokal (`.env.example`) untuk kemudahan pengembangan & tes cepat. |
| Laravel Migration & Seeder | Versi skema dan data awal | Terintegrasi dengan Laravel. |

### Autentikasi
Autentikasi berbasis **sesi cookie HTTP-only** melalui **Laravel Fortify** (termasuk 2FA untuk Admin dan Super Admin) untuk Website dan Android WebView. Warga anonim memakai *tracking code* (bukan sesi login).

### Integrasi Eksternal (semua **belum terhubung**)
| Integrasi | Fungsi | Alternatif / Catatan |
|---|---|---|
| **WhatsApp Business Platform (Cloud API)** | Bot WhatsApp: terima pesan via webhook, kirim balasan dan template notifikasi | Melalui BSP bila diperlukan. Membutuhkan akun bisnis terverifikasi dan template disetujui **[Konfirmasi]** |
| **Telegram Bot API** | Bot Telegram via webhook | Long polling hanya untuk pengembangan lokal |
| **Peta** | Tile + geocoding/reverse geocoding | Leaflet+OSM (+ Nominatim/penyedia geocoding), atau Google Maps Platform **[Konfirmasi]** |
| **Penyimpanan file** | Foto/bukti | Local disk di tahap dev; **S3-compatible object storage** untuk staging/produksi **[Rekomendasi]** |
| **Notifikasi** | In-app (database), email, pesan kanal | Email via SMTP/penyedia transaksional **[Konfirmasi]**; push (FCM) = Future |

### Pemetaan
Koordinat disimpan di MySQL (`DECIMAL`/`POINT`); rendering di klien memakai Leaflet. Pencarian radius memakai rumus Haversine atau fungsi spasial MySQL (`ST_Distance_Sphere`) dengan indeks. Detail di `Schema.md`.

### Penyimpanan file
Disk Laravel Filesystem (`local` → `s3`). File disimpan pada bucket **privat**; akses lewat URL bertanda waktu (*signed URL*) atau endpoint terautorisasi. Nama file diacak (UUID), metadata EXIF dihapus.

### Notifikasi
`Notification Service` menjadi satu pintu; memilih kanal (in-app, kanal bot asal, email) dan mengirim melalui *queue job*.

### Testing
PHPUnit/Pest (backend); Vitest + React Testing Library (frontend); Playwright (E2E). Rincian di bagian Testing.

### Deployment
Docker Compose untuk dev/staging **[Rekomendasi]**; Nginx + PHP-FPM; GitHub Actions untuk CI/CD **[Rekomendasi]**. Rincian di bagian Deployment.

---

## Architecture Pattern

### Pola yang dipilih
1. **Monorepo terpisah (`backend/` dan `frontend/`).** Backend Laravel 13 REST API (`backend/`) dan Frontend React 19 SPA (`frontend/`) berkomunikasi lewat HTTPS + JSON (`/api/v1`). Android WebView memuat SPA yang sama.
2. **Layered architecture dengan Service Layer.**
   `Route → Middleware → FormRequest → Controller (tipis) → Service (logika bisnis) → Model/Eloquent → Database`
4. **Repository Pattern: tidak digunakan secara default [Rekomendasi].** Eloquent sudah menjadi abstraksi data; Repository menambah lapisan tanpa manfaat jelas pada skala ini. Diperkenankan **hanya** untuk query pelaporan/pencarian kompleks (misalnya `ComplaintSearchQuery`) bila terbukti dibutuhkan.
5. **Authorization terpusat:** Middleware (autentikasi, role dasar) + Policy (akses per objek, mis. petugas hanya laporan dalam kewenangannya).
6. **Queue untuk pekerjaan asinkron:** pengiriman notifikasi, unduh media dari WhatsApp/Telegram, pemrosesan gambar, pembuatan ekspor.
7. **Adapter untuk layanan eksternal:** setiap integrasi (WhatsApp, Telegram, Peta, Storage) berada di balik *interface*; implementasi dapat diganti/di-*mock* tanpa mengubah logika bisnis.
8. **Event–Listener** untuk efek samping (mis. `ComplaintStatusChanged` → catat histori, kirim notifikasi, tulis audit).
9. **Webhook idempoten:** setiap pesan masuk dari kanal diproses dengan kunci idempotensi (ID pesan kanal).

### Diagram arsitektur

```mermaid
flowchart TB
    subgraph Clients["Klien"]
        WEB["Website (React + Inertia v3)"]
        AND["Android WebView<br/>(memuat aplikasi Inertia)"]
        WA["Pengguna WhatsApp"]
        TG["Pengguna Telegram"]
    end

    subgraph Edge["Edge"]
        NGINX["Nginx / Reverse Proxy<br/>HTTPS, rate limit dasar"]
    end

    subgraph Backend["Laravel 13 + Inertia.js v3"]
        direction TB
        MW["Middleware<br/>auth, role, throttle, CORS"]
        CTRL["Controllers + Form Requests"]
        SVC["Service Layer"]
        POL["Policies / Gates"]
        EVT["Events & Listeners"]
        MODEL["Eloquent Models"]
        subgraph Adapters["Adapters (interface)"]
            WAA["WhatsApp Adapter"]
            TGA["Telegram Adapter"]
            MAPA["Maps/Geocoding Adapter"]
            STOA["Storage Adapter"]
            MAILA["Mail Adapter"]
        end
        QUEUE["Queue Workers"]
        SCHED["Scheduler"]
    end

    subgraph Data["Data"]
        DB[("MySQL")]
        REDIS[("Redis<br/>cache + queue")]
        OBJ[("Object Storage<br/>(foto/bukti)")]
    end

    subgraph External["Layanan Eksternal (belum terhubung)"]
        WAAPI["WhatsApp Business API"]
        TGAPI["Telegram Bot API"]
        MAPS["Penyedia Peta/Geocoding"]
        MAIL["Layanan Email"]
    end

    WEB --> NGINX
    AND --> NGINX
    WA <--> WAAPI
    TG <--> TGAPI
    WAAPI -- webhook --> NGINX
    TGAPI -- webhook --> NGINX
    NGINX --> MW --> CTRL --> SVC
    CTRL --> POL
    SVC --> MODEL --> DB
    SVC --> EVT --> QUEUE
    SVC --> Adapters
    QUEUE --> Adapters
    SCHED --> SVC
    SVC <--> REDIS
    QUEUE <--> REDIS
    STOA --> OBJ
    WAA --> WAAPI
    TGA --> TGAPI
    MAPA --> MAPS
    MAILA --> MAIL
```

---

## Folder Structure

Proyek menggunakan struktur **monorepo** dengan pemisahan folder `backend/` (Laravel 13 REST API) dan `frontend/` (React 19 + TypeScript + Vite + Tailwind CSS v4 SPA).

### 1. Laravel Backend (`backend/`)

```text
├── app/
│   ├── Actions/Fortify/             # Aksi autentikasi Fortify (CreateNewUser, ResetUserPassword, ...)
│   ├── Console/Commands/            # Perintah artisan (cek SLA, dll.)
│   ├── Enums/                       # ComplaintStatus, Urgency, Channel, RoleName
│   ├── Events/                      # ComplaintCreated, ComplaintStatusChanged, ...
│   ├── Listeners/                   # Catat histori, kirim notifikasi, tulis audit
│   ├── Exceptions/                  # Handler & exception domain
│   ├── Http/
│   │   ├── Controllers/             # Controller Inertia tipis (ComplaintController, Admin/, ...)
│   │   │   └── Api/V1/              # Endpoint JSON & Webhooks/ (WhatsAppWebhookController, TelegramWebhookController)
│   │   ├── Middleware/              # HandleInertiaRequests, EnsureRole, VerifyWhatsAppSignature, VerifyTelegramSecret
│   │   ├── Requests/                # Form Request (validasi)
│   │   └── Resources/               # API Resource / transformasi data aman
│   ├── Jobs/                        # SendNotificationJob, DownloadChannelMediaJob, ...
│   ├── Models/                      # Eloquent models
│   ├── Policies/                    # ComplaintPolicy, UserPolicy, ...
│   ├── Providers/                   # AppServiceProvider, FortifyServiceProvider (binding adapter)
│   ├── Services/                    # Logika bisnis (lihat bagian Services)
│   │   ├── Complaint/ Category/ Location/ Attachment/
│   │   ├── Tracking/ Notification/ Mapping/ Reporting/ Audit/
│   │   └── Channels/                # Bot flow engine, WhatsApp/, Telegram/
│   └── Support/Contracts/           # Interface adapter (MessagingGateway, MapProvider, ...)
├── bootstrap/
│   ├── app.php                      # Registrasi routing, middleware, exception handling (Laravel 13)
│   └── providers.php
├── config/                          # Termasuk fortify.php, inertia.php, laporin.php
├── database/
│   ├── migrations/
│   ├── factories/
│   └── seeders/
├── routes/
│   ├── web.php                      # Route Inertia (web & WebView) + settings.php
│   ├── api.php                      # Route webhook bot & endpoint JSON /api/v1
│   └── console.php                  # Jadwal scheduler
├── storage/
├── tests/
│   ├── Unit/
│   └── Feature/
├── .env.example                     # Tanpa nilai rahasia
└── composer.json
```

| Folder | Fungsi |
|---|---|
| `app/Enums/` | Satu sumber nilai status, urgensi, kanal, role agar konsisten dengan `Schema.md`. |
| `app/Services/` | Tempat logika bisnis; controller hanya memanggil service. |
| `app/Support/Contracts/` | Interface adapter eksternal sehingga mudah di-mock saat tes. |
| `app/Http/Controllers/Api/V1/Webhooks/` | Titik masuk webhook kanal; hanya validasi + dispatch job. |
| `config/laporin.php` | Parameter bisnis yang dapat dikonfigurasi (bukan hard-coded). |

### 2. React 19 SPA Frontend (`frontend/`)

```text
frontend/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts                   # Vite + React + Tailwind CSS v4 + proxy /api
├── .env.example                     # VITE_API_BASE_URL, VITE_MAP_TILE_URL
└── src/
    ├── styles/
    │   └── app.css                  # Tailwind CSS v4 & design tokens (Laporin+ Civic Service)
    ├── layouts/                     # PublicLayout, AppLayout, AuthLayout
    ├── pages/                       # Halaman SPA per rute (React Router)
    ├── components/
    │   ├── ui/                      # Komponen shadcn/ui (Button, Input, Select, Dialog, Badge, Card, ...)
    │   └── features/                # ComplaintBadge, ComplaintCard, ComplaintStatusTimeline, UploadField, StateFeedback
    ├── hooks/                       # Custom hooks
    ├── services/                    # Axios instance (api.ts) & modul API
    ├── lib/                         # Utilitas (cn, complaint-constants.ts)
    ├── types/                       # Tipe TypeScript (complaint.ts, auth.ts, ...)
    ├── App.tsx                      # Konfigurasi React Router
    └── main.tsx                     # Entry point React 19
```

### 3. Dokumentasi
```text
Docs/
├── PRD.md            # Kebutuhan produk
├── Architecture.md   # Dokumen ini
├── Design.md         # UI/UX
├── Schema.md         # Database
└── Agent.md          # Pedoman AI Coding Agent
```

---

## Data Flow

Seluruh kanal bermuara pada `ComplaintService::create()` sehingga aturan bisnis (validasi, nomor tiket, deteksi serupa, histori awal, notifikasi) selalu sama.

### Pelaporan melalui website
1. Warga mengisi form (kategori, deskripsi, lokasi, foto, opsi anonim) pada halaman Inertia (`useForm` / `<Form>`).
2. Klien dapat mengunggah foto sementara via `useHttp` (`POST /api/v1/attachments`) atau langsung bersama payload form ke route Inertia `POST /complaints` (via Wayfinder).
3. Backend memvalidasi lewat Form Request, mengecek laporan serupa, menyimpan laporan + lokasi + histori awal (`pending`) dalam satu transaksi.
4. Event `ComplaintCreated` → notifikasi konfirmasi + audit.
5. Inertia mengarahkan (*redirect* + flash/props) ke halaman konfirmasi/detail yang memuat nomor tiket (dan *tracking code* bila anonim).

### Pelaporan melalui WhatsApp
1. Pesan masuk ke webhook; tanda tangan diverifikasi.
2. Pesan disimpan/di-*dedupe* berdasarkan ID pesan; diproses oleh *Bot Flow Engine* (state percakapan di tabel sesi).
3. Media diunduh via job asinkron dan disimpan lewat `Attachment Service`.
4. Setelah konfirmasi pengguna, `ComplaintService::create()` dipanggil dengan `channel = whatsapp`.
5. Balasan berisi nomor tiket dikirim lewat `WhatsApp Integration Service`.

### Pelaporan melalui Telegram
Sama seperti WhatsApp, dengan verifikasi *secret token* header dan `channel = telegram`; memakai inline keyboard untuk pilihan kategori/urgensi.

### Pelaporan melalui Android WebView
Identik dengan alur website karena WebView memuat aplikasi web Inertia yang sama. Perbedaan: izin lokasi dan kamera diteruskan oleh aplikasi pembungkus (*WebChromeClient*), dan cookie sesi dijaga pada domain resmi dengan HTTPS (`HttpOnly`, `SameSite=Lax`). Notifikasi push native = Future.

### Diagram alur pelaporan multikanal

```mermaid
sequenceDiagram
    autonumber
    actor W as Warga
    participant CH as Kanal (Web/WebView/WA/TG)
    participant API as Laravel API
    participant CS as ComplaintService
    participant DB as MySQL
    participant Q as Queue
    participant NS as NotificationService

    W->>CH: Isi laporan (kategori, lokasi, foto, anonim?)
    CH->>API: Kirim laporan (REST / webhook)
    API->>API: Autentikasi / verifikasi webhook, validasi
    API->>CS: create(data, channel)
    CS->>DB: Cek laporan serupa (kategori + radius + waktu)
    CS->>DB: Simpan laporan, lokasi, histori awal (transaksi)
    CS-->>API: Complaint (ticket_number, tracking_code?)
    CS->>Q: Dispatch ComplaintCreated
    API-->>CH: 201 + nomor tiket
    CH-->>W: Konfirmasi
    Q->>NS: Kirim notifikasi konfirmasi
    NS-->>W: Notifikasi (in-app / kanal asal)
```

### Proses verifikasi laporan
Petugas membuka laporan `pending` → `POST /complaints/{id}/verify` dengan keputusan `approve|reject` (+ alasan wajib bila reject, + opsi koreksi kategori/urgensi). `ComplaintTrackingService` memvalidasi transisi, memperbarui status, menulis `complaint_histories`, memicu event notifikasi dan audit dalam satu transaksi.

### Distribusi laporan kepada petugas
Setelah `verified`, `ComplaintService` menentukan instansi dari kategori (aturan default), Admin dapat menugaskan/menugaskan ulang ke petugas. Tercatat di `complaint_assignments` dan histori; petugas menerima notifikasi.

### Pembaruan status
Petugas memanggil `PATCH /complaints/{id}/status` (`in_progress`, `on_hold` + alasan + target tanggal, `resolved` + catatan + bukti). Aturan transisi ada di PRD (FR-STS).

### Pengiriman notifikasi
Event → Listener membuat record `notifications` → `SendNotificationJob` per kanal (in-app, kanal bot asal, email) → status kirim dicatat; kegagalan diulang dengan *backoff*, lalu ditandai gagal.

### Pemantauan lokasi dan peta
Klien memanggil `GET /locations/map` (filter bbox/status/kategori) atau `GET /locations/nearby?lat&lng&radius`. Backend membatasi field (tanpa identitas pelapor), menerapkan pengaburan koordinat untuk laporan sensitif/anonim bila kebijakan menetapkan **[Konfirmasi]**.

### Penyelesaian laporan
Petugas mengirim bukti dan catatan → status `resolved`, `resolved_at` diisi → notifikasi ke pelapor → pelapor dapat memberi rating atau *reopen* (jika diizinkan).

### Diagram siklus status & distribusi

```mermaid
flowchart LR
    A([Laporan masuk]) --> P[pending<br/>Menunggu]
    P -->|Petugas verifikasi: valid| V[verified<br/>Diverifikasi]
    P -->|Tidak valid + alasan| R[rejected<br/>Ditolak]
    V -->|Admin distribusi + petugas mulai| IP[in_progress<br/>Diproses]
    V -->|Kendala + alasan| H[on_hold<br/>Tertunda]
    IP -->|Kendala + alasan + target| H
    H -->|Dilanjutkan| IP
    H -->|Tidak dapat ditangani + alasan| R
    IP -->|Bukti + catatan| S[resolved<br/>Selesai]
    S -.->|Reopen oleh pelapor| IP

    P -.-> N{{Notifikasi + histori + audit<br/>pada setiap transisi}}
```

---

## Services

Service berada di `app/Services/`. Controller dan listener hanya berinteraksi lewat service.

| Service | Tanggung jawab | Bergantung pada |
|---|---|---|
| **Authentication Service** | Registrasi, login/logout, reset password, penerbitan/pencabutan token, 2FA (Admin), penautan akun kanal. | User Mgmt, Audit |
| **User Management Service** | CRUD pengguna, role/permission, penonaktifan akun, penempatan petugas pada instansi. | Audit |
| **Complaint Service** | Pembuatan laporan (semua kanal), nomor tiket, anonimitas & tracking code, deteksi serupa, penautan duplikat, pembatalan. | Category, Location, Attachment, Tracking, Notification, Audit |
| **Category Service** | CRUD kategori, pemetaan kategori→instansi, aturan urgensi default, cache data referensi. | Audit |
| **Location Service** | Validasi dan normalisasi koordinat, wilayah (kelurahan/kecamatan), pencarian radius, pengaburan koordinat. | Mapping |
| **Attachment Service** | Validasi file, penyimpanan, penghapusan EXIF, pembuatan thumbnail, signed URL, pemisahan tipe (`complaint_evidence`, `resolution_evidence`). | Storage Adapter |
| **Complaint Tracking Service** | Mesin status: validasi transisi, penulisan histori, catatan publik/internal, alasan keterlambatan, SLA overdue, timeline publik vs internal. | Notification, Audit |
| **Notification Service** | Pemilihan kanal, template pesan, antrean pengiriman, pencatatan status kirim, retry. | WhatsApp, Telegram, Mail Adapter |
| **WhatsApp Integration Service** | Verifikasi webhook, parsing pesan, *bot flow*, kirim pesan/template, unduh media. | Complaint, Attachment, Tracking |
| **Telegram Integration Service** | Sama untuk Telegram (perintah, inline keyboard, lokasi, foto). | Complaint, Attachment, Tracking |
| **Mapping Service** | Pembungkus penyedia peta: geocoding/reverse geocoding, data marker teragregasi. | Map Adapter |
| **Reporting and Analytics Service** | Statistik, KPI (waktu respons/selesai, SLA), ekspor CSV/PDF, cache hasil agregat. | Cache |
| **Audit Log Service** | Penulisan log *append-only*, pencarian dan filter, redaksi data sensitif. | – |

### Hubungan antarservice
```mermaid
flowchart LR
    AUTH[Authentication] --> USER[User Management]
    CMP[Complaint] --> CAT[Category]
    CMP --> LOC[Location]
    CMP --> ATT[Attachment]
    CMP --> TRK[Complaint Tracking]
    LOC --> MAP[Mapping]
    TRK --> NTF[Notification]
    CMP --> NTF
    NTF --> WAS[WhatsApp Integration]
    NTF --> TGS[Telegram Integration]
    WAS --> CMP
    TGS --> CMP
    RPT[Reporting & Analytics] --> CMP
    AUTH --> AUD[Audit Log]
    USER --> AUD
    CMP --> AUD
    TRK --> AUD
```

---

## Routing

Seluruh route **adalah rancangan**.
- **Route Web / Inertia (`routes/web.php` & `routes/settings.php`):** dirender lewat `Inertia::render()` dan dipanggil di frontend menggunakan **Laravel Wayfinder** (`@/actions/` atau `@/routes/`). Autentikasi menggunakan **Laravel Fortify** (sesi).
- **Route API & Webhook (`routes/api.php`):** prefix `/api/v1`, mengembalikan JSON untuk webhook bot serta endpoint standalone yang dipanggil klien lewat `useHttp` (misalnya geocode, marker peta, cek laporan serupa, upload sementara).

Singkatan role: **C** = citizen, **O** = officer, **A** = admin, **SA** = super_admin, **Pub** = publik tanpa login.

### Authentication (Laravel Fortify — `routes/web.php`)
| Method | Endpoint | Fungsi | Role | Autentikasi |
|---|---|---|---|---|
| GET/POST | `/register` | Registrasi warga | Pub | Guest (throttle) |
| GET/POST | `/login` | Login sesi Fortify | Pub | Guest (throttle ketat) |
| POST | `/logout` | Logout sesi aktif | C, O, A, SA | Session (`auth`) |
| GET/POST | `/forgot-password` | Minta reset password | Pub | Guest (throttle) |
| GET/POST | `/reset-password` | Setel password baru | Pub | Token reset |
| POST | `/email/verification-notification` | Kirim ulang verifikasi kontak | C | Session (`auth`) |
| GET/POST | `/two-factor-challenge` | Verifikasi 2FA | A, SA | Half-auth Fortify |
| GET | `/user/profile` *(atau `/settings/profile`)* | Profil & preferensi sesi aktif | C, O, A, SA | Session (`auth`) |

> **Catatan autentikasi route:** pada tabel di bawah, label `Sanctum` (legacy) digantikan oleh sesi **Laravel Fortify (`auth` middleware)** untuk route Inertia (`routes/web.php`) maupun endpoint internal web (`useHttp`). Endpoint `/webhooks/*` tetap tanpa sesi (terproteksi tanda tangan/secret token).

### User
| Method | Endpoint | Fungsi | Role | Autentikasi |
|---|---|---|---|---|
| GET | `/users/me` | Lihat profil | C, O, A, SA | Sanctum |
| PATCH | `/users/me` | Ubah profil | C, O, A, SA | Sanctum |
| PATCH | `/users/me/password` | Ganti password | C, O, A, SA | Sanctum |
| POST | `/users/me/channel-links` | Tautkan akun WhatsApp/Telegram | C | Sanctum |
| DELETE | `/users/me/channel-links/{id}` | Putuskan tautan | C | Sanctum |

### Complaints
| Method | Endpoint | Fungsi | Role | Autentikasi |
|---|---|---|---|---|
| POST | `/complaints` | Buat laporan (login) | C | Sanctum |
| POST | `/complaints/anonymous` | Buat laporan anonim, kembalikan tracking code | Pub | Tidak (throttle + captcha **[Rekomendasi]**) |
| GET | `/complaints` | Daftar laporan (terfilter sesuai role/kewenangan) | C (milik sendiri), O (kewenangan), A, SA | Sanctum |
| GET | `/complaints/{id}` | Detail laporan | C (milik), O (kewenangan), A, SA | Sanctum + Policy |
| PATCH | `/complaints/{id}` | Ubah/lengkapi laporan | C (milik, saat `pending`) | Sanctum + Policy |
| POST | `/complaints/{id}/cancel` | Batalkan laporan | C (milik, saat `pending`) | Sanctum + Policy |
| GET | `/complaints/similar` | Cek laporan serupa (kategori + lat/lng) | Pub, C | Opsional |
| POST | `/complaints/{id}/duplicate` | Tandai duplikat + tautkan ke induk | O, A, SA | Sanctum + Policy |
| POST | `/complaints/{id}/verify` | Verifikasi (approve/reject + alasan) | O, A, SA | Sanctum + Policy |
| POST | `/complaints/{id}/assign` | Distribusi/penugasan ulang | A, SA | Sanctum |
| PATCH | `/complaints/{id}/status` | Ubah status (alasan/bukti sesuai aturan) | O (tugasnya), A, SA | Sanctum + Policy |
| POST | `/complaints/{id}/reopen` | Buka kembali laporan selesai | C (milik) | Sanctum + Policy |
| POST | `/complaints/{id}/rating` | Beri rating hasil | C (milik) | Sanctum + Policy |

### Categories
| Method | Endpoint | Fungsi | Role | Autentikasi |
|---|---|---|---|---|
| GET | `/categories` | Daftar kategori aktif | Pub | Tidak (cache) |
| POST | `/admin/categories` | Tambah kategori | A, SA | Sanctum |
| PATCH | `/admin/categories/{id}` | Ubah kategori | A, SA | Sanctum |
| DELETE | `/admin/categories/{id}` | Nonaktifkan/hapus-lunak kategori | A, SA | Sanctum |

### Locations
| Method | Endpoint | Fungsi | Role | Autentikasi |
|---|---|---|---|---|
| GET | `/locations/map` | Data marker peta (filter bbox/status/kategori) | Pub (data aman), O, A, SA (data lengkap) | Opsional |
| GET | `/locations/nearby` | Kejadian di sekitar koordinat/radius | Pub, C | Opsional (throttle) |
| GET | `/locations/geocode` | Pencarian alamat → koordinat | Pub, C | Opsional (throttle) |
| GET | `/locations/reverse` | Koordinat → alamat/kelurahan | Pub, C | Opsional (throttle) |
| GET | `/regions` | Daftar kecamatan/kelurahan | Pub | Tidak (cache) |

### Attachments
| Method | Endpoint | Fungsi | Role | Autentikasi |
|---|---|---|---|---|
| POST | `/attachments` | Unggah file (kembalikan ID sementara) | C, Pub (anonim, throttle) | Opsional |
| POST | `/complaints/{id}/attachments` | Tambah lampiran/bukti penyelesaian | C (milik), O, A, SA | Sanctum + Policy |
| GET | `/attachments/{id}` | Ambil file (signed URL/stream) | Sesuai akses laporan | Sanctum + Policy / signed |
| DELETE | `/attachments/{id}` | Hapus lampiran | Pemilik (saat `pending`), A, SA | Sanctum + Policy |

### Complaint Tracking
| Method | Endpoint | Fungsi | Role | Autentikasi |
|---|---|---|---|---|
| GET | `/tracking/{ticketOrCode}` | Status + timeline publik (kode pelacakan atau nomor tiket + verifikasi) | Pub | Tidak (throttle ketat) |
| GET | `/complaints/{id}/timeline` | Timeline (versi publik untuk C; lengkap untuk staf) | C (milik), O, A, SA | Sanctum + Policy |
| POST | `/complaints/{id}/notes` | Tambah catatan (publik/internal) | O, A, SA | Sanctum + Policy |
| POST | `/complaints/{id}/delay-reason` | Catat alasan keterlambatan + target tanggal | O, A, SA | Sanctum + Policy |

### Notifications
| Method | Endpoint | Fungsi | Role | Autentikasi |
|---|---|---|---|---|
| GET | `/notifications` | Daftar notifikasi in-app | C, O, A, SA | Sanctum |
| PATCH | `/notifications/{id}/read` | Tandai terbaca | C, O, A, SA | Sanctum |
| POST | `/notifications/read-all` | Tandai semua terbaca | C, O, A, SA | Sanctum |
| GET/PATCH | `/notifications/preferences` | Preferensi kanal notifikasi | C | Sanctum |

### Dashboard
| Method | Endpoint | Fungsi | Role | Autentikasi |
|---|---|---|---|---|
| GET | `/dashboard/citizen` | Ringkasan laporan saya | C | Sanctum |
| GET | `/dashboard/officer` | Antrean, SLA, jumlah per status | O | Sanctum |
| GET | `/dashboard/admin` | Ringkasan sistem, overdue, beban petugas | A, SA | Sanctum |
| GET | `/dashboard/super-admin` | Aktivitas sistem, kesehatan integrasi | SA | Sanctum |

### Reports
| Method | Endpoint | Fungsi | Role | Autentikasi |
|---|---|---|---|---|
| GET | `/reports/summary` | Statistik per periode/kategori/wilayah/kanal | A, SA | Sanctum |
| GET | `/reports/performance` | Waktu respons, penyelesaian, kepatuhan SLA | A, SA | Sanctum |
| POST | `/reports/exports` | Minta ekspor CSV/PDF (asinkron) | A, SA | Sanctum |
| GET | `/reports/exports/{id}` | Status/unduh hasil ekspor | A, SA | Sanctum |

### Admin Management
| Method | Endpoint | Fungsi | Role | Autentikasi |
|---|---|---|---|---|
| GET | `/admin/users` | Daftar pengguna (filter role) | A (citizen/officer), SA (semua) | Sanctum |
| POST | `/admin/users` | Buat akun petugas/admin | A (officer), SA (admin) | Sanctum |
| PATCH | `/admin/users/{id}` | Ubah data/role/status akun | A (officer), SA | Sanctum |
| POST | `/admin/users/{id}/deactivate` | Nonaktifkan akun | A (officer), SA | Sanctum |
| GET/POST/PATCH | `/admin/departments` | Kelola instansi | A, SA | Sanctum |
| GET/PATCH | `/admin/settings` | Konfigurasi sistem (SLA, batas upload, radius) | SA (A: baca/terbatas) | Sanctum |
| GET | `/admin/audit-logs` | Pencarian audit log | A (baca), SA | Sanctum |
| GET | `/admin/integrations/status` | Status kesehatan integrasi | SA | Sanctum |
| GET | `/admin/complaints/{id}/audit` | Jejak audit per laporan | A, SA | Sanctum |

### WhatsApp Webhook
| Method | Endpoint | Fungsi | Role | Autentikasi |
|---|---|---|---|---|
| GET | `/webhooks/whatsapp` | Verifikasi langganan webhook (challenge) | Sistem | Verify token |
| POST | `/webhooks/whatsapp` | Terima pesan/status pengiriman | Sistem | Tanda tangan HMAC (`X-Hub-Signature-256`) |

### Telegram Webhook
| Method | Endpoint | Fungsi | Role | Autentikasi |
|---|---|---|---|---|
| POST | `/webhooks/telegram/{secretPath}` | Terima *update* bot | Sistem | Secret token header (`X-Telegram-Bot-Api-Secret-Token`) + path rahasia |

**Konvensi respons:** sukses `{ "data": ..., "meta": ... }`; galat `{ "message": "...", "errors": { field: [..] } }`; kode HTTP baku (401 belum autentikasi, 403 tidak berwenang, 404, 409 transisi status tidak valid, 422 validasi, 429 rate limit).

---

## Security

| Aspek | Rancangan |
|---|---|
| **Authentication** | Sesi **Laravel Fortify** (`HttpOnly`, `Secure`, `SameSite=Lax`); password di-hash (bcrypt/argon2); 2FA Fortify untuk Admin dan Super Admin; dukungan passkey (`@laravel/passkeys`) opsional; throttle login. Warga anonim memakai *tracking code* acak (≥ 128 bit entropi) yang disimpan sebagai hash. |
| **Authorization** | Pemeriksaan di backend pada setiap endpoint; tidak mengandalkan proteksi frontend. |
| **RBAC** | Role `citizen`, `officer`, `admin`, `super_admin` + permission granular. Policy memeriksa kepemilikan/kewenangan instansi. Prinsip *least privilege*. |
| **Input validation** | Form Request pada semua endpoint; whitelist field (`$fillable`/DTO) untuk mencegah *mass assignment*. |
| **Rate limiting** | `throttle` per IP/akun: login, registrasi, laporan anonim, pelacakan, geocode; batas lebih ketat untuk endpoint publik. Limit pelaporan per kanal/pengguna untuk mencegah spam. |
| **CSRF/CORS** | Route Web/Inertia menggunakan sesi cookie sehingga **proteksi CSRF Laravel aktif otomatis** (ditangani langsung oleh Inertia v3). CORS dibatasi ke origin resmi untuk endpoint `/api/v1` bila diakses lintas origin **[Konfirmasi]**. |
| **XSS** | React meng-*escape* output secara default; larang `dangerouslySetInnerHTML` untuk konten pengguna; sanitasi teks bebas di server; header CSP. |
| **SQL Injection** | Eloquent/Query Builder berparameter; larang interpolasi string pada query mentah. |
| **File upload validation** | Validasi MIME sebenarnya (bukan hanya ekstensi), ukuran, jumlah; nama file diacak; hapus EXIF; simpan di bucket privat; tidak dieksekusi; pemindaian antivirus (ClamAV) **[Rekomendasi]**; pembatasan dimensi gambar. |
| **Webhook verification** | WhatsApp: verifikasi HMAC SHA-256 dengan app secret (perbandingan *constant-time*). Telegram: secret token header + path rahasia. Penolakan permintaan tanpa verifikasi; idempotensi berdasarkan ID pesan; *replay window*. |
| **Secure API communication** | HTTPS/TLS 1.2+ wajib dengan HSTS; header keamanan; tanpa data sensitif pada URL/query (kecuali kode pelacakan yang dirancang ber-throttle dan sekali-lihat tidak dicatat di log). |
| **Data encryption** | Enkripsi *in transit* (TLS) dan *at rest* (disk/DB/bucket). Kolom sensitif (kontak pelapor, ID kanal) dienkripsi tingkat aplikasi (`encrypted` cast Laravel) dan, bila perlu pencarian, disimpan juga sebagai *blind index* hash. |
| **Anonymous reporting privacy** | Lihat rincian di bawah. |
| **Audit log** | Aksi sensitif dicatat *append-only* (siapa, apa, kapan, IP, objek); tidak ada endpoint ubah/hapus; akun DB aplikasi tidak diberi hak `UPDATE/DELETE` pada tabel audit **[Rekomendasi]**. |
| **Secret management** | Rahasia di environment variable/secret manager; `.env` tidak masuk repositori; rotasi berkala; secret berbeda per lingkungan. |

### Perlindungan identitas pelapor anonim
1. **Pemisahan data:** pada laporan anonim, `complaints.user_id` bernilai `NULL`. Data kontak kanal (jika pelapor ingin notifikasi) disimpan di tabel terpisah `complaint_reporter_contacts` terenkripsi, **tidak** dimuat oleh query/API Resource peran mana pun. Hanya `Notification Service` (proses backend) yang dapat membacanya untuk mengirim pesan.
2. **API Resource:** field identitas tidak pernah diserialisasi untuk laporan dengan `is_anonymous = true`, termasuk bagi Admin dan Super Admin.
3. **Kode pelacakan:** disimpan sebagai hash; tidak dapat ditampilkan ulang (jika hilang, pelapor tidak dapat memulihkan; peringatan ditampilkan saat dibuat).
4. **Metadata:** EXIF (termasuk GPS foto) dihapus; IP pelapor anonim tidak disimpan pada tabel laporan; log akses disamarkan/diretensi singkat.
5. **Isi laporan:** peringatan ke pelapor untuk tidak menuliskan data pribadi; Petugas dapat menyunting (*redact*) info identitas yang tidak sengaja ditulis pada isi.
6. **Audit:** upaya akses ke data kontak anonim dicatat; tidak tersedia fitur *unmask* di aplikasi **[Rekomendasi; Konfirmasi dengan pihak hukum]**.
7. **Peta publik:** koordinat laporan anonim dapat dikaburkan (pembulatan/offset acak) **[Konfirmasi]**.

---

## Testing

| Jenis | Cakupan | Tools yang direkomendasikan |
|---|---|---|
| **Unit Testing** | Service (transisi status, nomor tiket, deteksi serupa, SLA), Enum, helper. Frontend: util dan hook murni. | **Pest 5** (`vendor/bin/pest`); **Vitest** (opsional untuk unit frontend) |
| **Feature Testing** | Route Inertia (`AssertableInertia`), autentikasi Fortify, validasi, otorisasi per role, alur laporan. | **Pest 5** + `RefreshDatabase`, factory |
| **API & Webhook Testing** | Kontrak respons JSON `/api/v1` dan webhook bot. | Pest 5; Postman/Bruno |
| **Integration Testing** | Adapter dengan *fake* (WhatsApp/Telegram/Storage/Mail); webhook dengan payload contoh; queue (`Queue::fake`, `Bus::fake`). | `Http::fake`, `Storage::fake`, `Notification::fake`; MySQL nyata di CI |
| **Frontend Component Testing** | Komponen UI (Badge status, StatusTimeline, UploadField, form). | **Vitest + React Testing Library** (bila ditambahkan) |
| **End-to-End Testing** | Alur utama: lapor → verifikasi → proses → selesai → warga melihat; alur anonim; di viewport mobile. | **Playwright** |
| **Security Testing** | Uji otorisasi (IDOR, eskalasi role), kebocoran identitas anonim, upload berbahaya, validasi tanda tangan webhook, rate limit; analisis dependensi dan SAST. | OWASP ZAP, `composer audit`, `npm audit`, Larastan (`composer types:check`) |
| **Performance Testing** | Beban endpoint daftar/peta/pelacakan; lonjakan laporan; query lambat. | k6 atau Artillery; Laravel Pail / Debugbar (dev) untuk profil query |

**Kasus uji wajib (prioritas):** (1) petugas tidak dapat melihat laporan di luar kewenangan; (2) respons laporan anonim tidak pernah memuat identitas; (3) transisi status tidak valid ditolak (409); (4) `on_hold` dan `rejected` tanpa alasan ditolak; (5) webhook tanpa tanda tangan valid ditolak; (6) pemrosesan webhook ganda tidak membuat laporan ganda.

**CI gate [Rekomendasi]:** lint (`composer lint:check` / `npm run check`), analisis statis (`composer types:check` / `npm run types:check`), seluruh tes (`composer test`), dan audit dependensi harus lulus sebelum *merge*.

---

## Deployment

### Lingkungan
| Lingkungan | Tujuan | Catatan |
|---|---|---|
| **Development** | Pengembangan lokal | Docker Compose (PHP-FPM, Nginx, MySQL, Redis, Mailpit); layanan eksternal di-*fake*; tunnel (mis. ngrok) hanya untuk uji webhook. |
| **Staging** | Uji integrasi dan UAT | Mirip produksi; akun uji WhatsApp/Telegram terpisah; data sintetis, bukan data warga nyata. |
| **Production** | Layanan nyata | HTTPS, backup, monitoring, secret terpisah. |

Penyedia hosting/cloud belum ditentukan **[Konfirmasi]**. Pertimbangkan kebijakan lokasi data (data center di Indonesia) **[Konfirmasi dengan pihak hukum]**.

### Backend deployment
Nginx + PHP-FPM; `composer install --no-dev --optimize-autoloader`; `php artisan config:cache route:cache event:cache`; migrasi dijalankan sebagai langkah terkontrol pada rilis (`migrate --force`) dengan backup sebelumnya; strategi *zero-downtime* (symlink release atau container rolling) **[Rekomendasi]**.

### Frontend & Asset Deployment
`npm run build` (`vp build`) menghasilkan aset terkompilasi di `public/build/` (serta bundle SSR bila `npm run build:ssr` diaktifkan via `@inertiajs/vite`). Disajikan langsung oleh aplikasi Laravel melalui Nginx + PHP-FPM pada domain yang sama.

### Database deployment
MySQL 8 dikelola (managed) atau mandiri dengan replikasi/backup; akun DB terpisah (aplikasi, migrasi, read-only pelaporan); koneksi TLS; *charset* `utf8mb4`; tidak terbuka ke internet publik.

### Environment variables (contoh; tanpa nilai)
| Kelompok | Variabel |
|---|---|
| Aplikasi | `APP_ENV`, `APP_KEY`, `APP_URL`, `APP_DEBUG=false` (produksi), `FRONTEND_URL` |
| Database | `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` |
| Cache/Queue | `CACHE_STORE`, `QUEUE_CONNECTION`, `REDIS_HOST`, `REDIS_PASSWORD` |
| Sesi & Auth | `SESSION_DRIVER`, `SESSION_LIFETIME`, `SESSION_ENCRYPT` |
| WhatsApp | `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` |
| Telegram | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` |
| Peta | `MAP_PROVIDER`, `MAP_API_KEY` (jika berbayar), `GEOCODER_URL` |
| Storage | `FILESYSTEM_DISK`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_BUCKET`, `AWS_ENDPOINT` |
| Email | `MAIL_MAILER`, `MAIL_HOST`, `MAIL_USERNAME`, `MAIL_PASSWORD` |
| Frontend (`VITE_*`, publik) | `VITE_APP_NAME`, `VITE_MAP_TILE_URL` — **jangan** menaruh rahasia di variabel `VITE_*`. |

### Queue worker
Supervisor/systemd menjalankan `php artisan queue:work --tries=3 --backoff=...`; antrean dipisah (`notifications`, `media`, `default`); *failed jobs* dipantau dan dapat di-*retry*; restart worker saat rilis (`queue:restart`).

### Scheduler
Cron satu baris `* * * * * php artisan schedule:run`. Jadwal: penandaan SLA overdue + eskalasi, pengingat petugas, pembersihan lampiran sementara, kedaluwarsa token reset, agregasi statistik.

### Storage
Bucket privat S3-compatible; kebijakan siklus hidup (hapus lampiran sementara tak terpakai); enkripsi server-side; versi/replikasi untuk ketahanan.

### SSL/HTTPS
Sertifikat otomatis (Let's Encrypt atau dari penyedia); redirect HTTP→HTTPS; HSTS; TLS modern.

### Backup
Backup database harian + *binary log* (point-in-time recovery); backup file objek; salinan di lokasi terpisah; enkripsi backup; **uji pemulihan** berkala. Target RPO/RTO dari PRD **[Konfirmasi]**.

### Monitoring dan logging
Log terstruktur (JSON) tanpa data pribadi/identitas anonim/token; agregasi log; pelacakan error (Sentry atau setara **[Rekomendasi]**); *health check* (`/up`), pemantauan antrean, latensi, error rate, ruang disk; alert untuk kegagalan webhook/integrasi dan lonjakan job gagal; Laravel Telescope hanya di non-produksi.

### CI/CD
GitHub Actions **[Rekomendasi]**: (1) PR → lint, analisis statis, tes backend & frontend, audit dependensi; (2) merge ke `main` → build artefak/image → deploy otomatis ke staging; (3) rilis bertag → deploy produksi dengan persetujuan manual; (4) migrasi terkontrol; (5) *rollback* ke rilis sebelumnya didokumentasikan.

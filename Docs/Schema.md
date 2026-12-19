# Schema — Laporin+

**Database Design Document**
MySQL 8.0+ (Produksi/Staging) / SQLite (Dev & Tes) · Laravel 13 Migration & Eloquent ORM

| Atribut | Keterangan |
|---|---|
| Versi dokumen | 0.1 (Draft perencanaan) |
| Status | Rancangan. Migrasi belum dibuat dan tidak ada database yang dijalankan. |
| Dokumen terkait | `PRD.md`, `Architecture.md`, `Design.md`, `Agent.md` |

> **Konvensi:** nama tabel `snake_case` jamak; PK `id` `BIGINT UNSIGNED AUTO_INCREMENT`; waktu memakai `TIMESTAMP`/`DATETIME` UTC (konversi ke Asia/Makassar di lapisan presentasi **[Rekomendasi]**); `utf8mb4` + `utf8mb4_unicode_ci`; engine InnoDB. Nilai enum disimpan sebagai `VARCHAR` dengan CHECK atau `ENUM` MySQL, dan selalu selaras dengan PHP Backed Enum di `app/Enums/`.

---

## Tables

### Tabel aplikasi
| # | Tabel | Tujuan | Kebutuhan fungsional (PRD) |
|---|---|---|---|
| 1 | `roles` | Daftar role: `citizen`, `officer`, `admin`, `super_admin` | FR-USER |
| 2 | `permissions` | Daftar permission granular | FR-USER |
| 3 | `permission_role` | Pivot role ↔ permission | FR-USER |
| 4 | `departments` | Instansi/OPD penanggung jawab | FR-DST, FR-CAT-02 |
| 5 | `regions` | Kecamatan dan kelurahan (hierarki) | FR-LOC-01, FR-RPT |
| 6 | `users` | Akun pengguna terdaftar (semua role) | FR-AUTH, FR-USER |
| 7 | `user_channel_links` | Tautan akun ke WhatsApp/Telegram | FR-AUTH-06, FR-NTF-02 |
| 8 | `complaint_categories` | Kategori pengaduan | FR-CAT |
| 9 | `complaint_statuses` | Referensi status baku | FR-STS |
| 10 | `complaints` | Data inti laporan | FR-CMP, FR-ANON, FR-DUP |
| 11 | `complaint_reporter_contacts` | Kontak pelapor terenkripsi, dipisahkan dari laporan | FR-ANON, FR-NTF |
| 12 | `complaint_locations` | Titik koordinat dan alamat laporan | FR-LOC |
| 13 | `complaint_attachments` | Foto bukti pelapor & bukti penyelesaian | FR-ATT, FR-RSV |
| 14 | `complaint_histories` | Riwayat/timeline (append-only) | FR-TML, FR-DLY, FR-STS |
| 15 | `complaint_assignments` | Riwayat distribusi/penugasan | FR-DST |
| 16 | `notifications` | Notifikasi lintas kanal + status kirim | FR-NTF |
| 17 | `audit_logs` | Jejak audit (append-only) | FR-AUD |
| 18 | `channel_sessions` | Status percakapan bot per pengguna kanal | FR-WA, FR-TG |
| 19 | `channel_inbound_messages` | Penanda idempotensi pesan webhook | FR-WA-06, FR-TG-04 |
| 20 | `system_settings` | Konfigurasi dinamis (SLA, batas upload, radius) | FR-CAT-05, FR-ATT-01 |
| 21 | `report_exports` | Permintaan ekspor laporan asinkron | FR-RPT-03 |

### Tabel bawaan framework (tidak dijelaskan kolomnya)
`sessions` (sesi web & Fortify), `password_reset_tokens`, `jobs`, `job_batches`, `failed_jobs`, `cache`, `cache_locks`, `passkeys` (opsional, dari `@laravel/passkeys` jika diaktifkan). Kolom 2FA (`two_factor_secret`, `two_factor_recovery_codes`, `two_factor_confirmed_at`) pada `users` disediakan oleh migrasi Fortify.

### Tabel yang sengaja tidak dibuat
- `role_user`: setiap pengguna memiliki **satu** role (`users.role_id`). Bila kelak dibutuhkan multi-role, ditambahkan sebagai perubahan terkontrol **[Konfirmasi]**.
- Tabel duplikat khusus: penautan duplikat cukup `complaints.duplicate_of_id`.
- Tabel rating/catatan terpisah: rating disimpan di `complaints`; catatan disimpan sebagai peristiwa di `complaint_histories`.
- Tabel dukungan/*upvote* laporan: Future Development.

---

## Columns

Legenda: **PK** primary key · **FK** foreign key · **N** nullable · **NN** not null · `—` tidak ada default.

### 1. `roles`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | Identitas role |
| name | VARCHAR(50) | NN | — | UQ | Kode role: `citizen`, `officer`, `admin`, `super_admin` |
| label | VARCHAR(100) | NN | — | | Nama tampilan |
| created_at, updated_at | TIMESTAMP | N | NULL | | Jejak waktu |

### 2. `permissions`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| name | VARCHAR(100) | NN | — | UQ | Contoh: `complaints.verify`, `users.manage_officers` |
| description | VARCHAR(255) | N | NULL | | Penjelasan |
| created_at, updated_at | TIMESTAMP | N | NULL | | |

### 3. `permission_role`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| role_id | BIGINT UNSIGNED | NN | — | PK, FK → roles.id | |
| permission_id | BIGINT UNSIGNED | NN | — | PK, FK → permissions.id | |

### 4. `departments`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| name | VARCHAR(150) | NN | — | | Nama instansi |
| code | VARCHAR(30) | NN | — | UQ | Kode singkat |
| description | TEXT | N | NULL | | |
| contact_email | VARCHAR(150) | N | NULL | | Kontak internal instansi |
| is_active | BOOLEAN (TINYINT(1)) | NN | 1 | | Status aktif |
| created_at, updated_at, deleted_at | TIMESTAMP | N | NULL | | Soft delete |

### 5. `regions`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| parent_id | BIGINT UNSIGNED | N | NULL | FK → regions.id | Kecamatan untuk sebuah kelurahan |
| type | VARCHAR(20) | NN | — | | `kecamatan` atau `kelurahan` |
| name | VARCHAR(100) | NN | — | | Nama wilayah |
| code | VARCHAR(20) | N | NULL | UQ | Kode wilayah resmi bila tersedia |
| created_at, updated_at | TIMESTAMP | N | NULL | | |

### 6. `users`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| role_id | BIGINT UNSIGNED | NN | — | FK → roles.id | Role tunggal pengguna |
| department_id | BIGINT UNSIGNED | N | NULL | FK → departments.id | Instansi petugas (NULL untuk warga/admin pusat) |
| name | VARCHAR(150) | NN | — | | Nama |
| email | VARCHAR(150) | N | NULL | UQ | Email (salah satu dari email/phone wajib) |
| phone | VARCHAR(20) | N | NULL | UQ | Format E.164 |
| email_verified_at | TIMESTAMP | N | NULL | | |
| phone_verified_at | TIMESTAMP | N | NULL | | |
| password | VARCHAR(255) | NN | — | | Hash bcrypt/argon2 |
| is_active | BOOLEAN | NN | 1 | | Akun nonaktif tidak bisa login |
| two_factor_secret | TEXT | N | NULL | | Terenkripsi (Admin/Super Admin) |
| two_factor_confirmed_at | TIMESTAMP | N | NULL | | |
| last_login_at | TIMESTAMP | N | NULL | | |
| remember_token | VARCHAR(100) | N | NULL | | Bila dipakai |
| created_at, updated_at, deleted_at | TIMESTAMP | N | NULL | | Soft delete |

### 7. `user_channel_links`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| user_id | BIGINT UNSIGNED | NN | — | FK → users.id (CASCADE) | Pemilik akun |
| channel | VARCHAR(20) | NN | — | | `whatsapp` / `telegram` |
| external_id | TEXT | NN | — | | ID/nomor kanal, **terenkripsi** |
| external_id_hash | CHAR(64) | NN | — | | HMAC-SHA256 (*blind index*) untuk pencarian |
| verified_at | TIMESTAMP | N | NULL | | Waktu verifikasi tautan |
| created_at, updated_at | TIMESTAMP | N | NULL | | |

### 8. `complaint_categories`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| name | VARCHAR(100) | NN | — | | Nama kategori |
| slug | VARCHAR(120) | NN | — | UQ | Pengenal URL/kanal |
| description | VARCHAR(500) | N | NULL | | |
| icon | VARCHAR(50) | N | NULL | | Nama ikon (Lucide) |
| default_department_id | BIGINT UNSIGNED | N | NULL | FK → departments.id | Instansi default |
| default_urgency | VARCHAR(10) | NN | `medium` | | Urgensi awal sarankan |
| sla_response_hours | SMALLINT UNSIGNED | N | NULL | | Override SLA respons (NULL = pakai setelan global per urgensi) |
| is_active | BOOLEAN | NN | 1 | | |
| sort_order | SMALLINT UNSIGNED | NN | 0 | | Urutan tampil |
| created_at, updated_at, deleted_at | TIMESTAMP | N | NULL | | Soft delete |

### 9. `complaint_statuses`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | TINYINT UNSIGNED | NN | auto | PK | |
| code | VARCHAR(20) | NN | — | UQ | `pending`, `verified`, `in_progress`, `on_hold`, `resolved`, `rejected` |
| label | VARCHAR(50) | NN | — | | Menunggu, Diverifikasi, Diproses, Tertunda, Selesai, Ditolak |
| sort_order | TINYINT UNSIGNED | NN | 0 | | |
| requires_reason | BOOLEAN | NN | 0 | | 1 untuk `on_hold`, `rejected` |
| is_final | BOOLEAN | NN | 0 | | 1 untuk `rejected` (`resolved` dapat dibuka kembali) |

Seed tetap; perubahan hanya lewat migrasi dan harus diikuti pembaruan `Design.md` dan Enum.

### 10. `complaints`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| ticket_number | VARCHAR(20) | NN | — | UQ | Contoh `LPR-202612-A8F3K2` (acak, tidak berurutan agar tidak dapat ditebak) |
| tracking_code_hash | CHAR(64) | N | NULL | UQ | Hash SHA-256 kode pelacakan; hanya laporan anonim |
| user_id | BIGINT UNSIGNED | N | NULL | FK → users.id | Pelapor terdaftar; **NULL untuk laporan anonim** |
| is_anonymous | BOOLEAN | NN | 0 | | Penanda anonim |
| channel | VARCHAR(20) | NN | — | | `web`, `android_webview`, `whatsapp`, `telegram` |
| category_id | BIGINT UNSIGNED | NN | — | FK → complaint_categories.id | |
| department_id | BIGINT UNSIGNED | N | NULL | FK → departments.id | Instansi penanggung jawab saat ini |
| assigned_officer_id | BIGINT UNSIGNED | N | NULL | FK → users.id | Petugas saat ini (denormalisasi dari `complaint_assignments`) |
| status_id | TINYINT UNSIGNED | NN | 1 (`pending`) | FK → complaint_statuses.id | Status terkini |
| urgency | VARCHAR(10) | NN | `medium` | | `low`, `medium`, `high`, `critical` |
| title | VARCHAR(200) | NN | — | | Judul singkat |
| description | TEXT | NN | — | | Isi laporan |
| duplicate_of_id | BIGINT UNSIGNED | N | NULL | FK → complaints.id | Laporan induk jika duplikat |
| status_reason | TEXT | N | NULL | | Alasan terkini untuk `on_hold`/`rejected` |
| expected_resolution_at | DATETIME | N | NULL | | Perkiraan tindak lanjut/target (untuk `on_hold`) |
| submitted_at | TIMESTAMP | NN | CURRENT | | Waktu laporan masuk |
| verified_at | TIMESTAMP | N | NULL | | |
| first_response_at | TIMESTAMP | N | NULL | | Respons pertama (dasar KPI) |
| sla_due_at | TIMESTAMP | N | NULL | | Batas SLA respons berjalan |
| resolved_at | TIMESTAMP | N | NULL | | |
| reopened_count | SMALLINT UNSIGNED | NN | 0 | | |
| rating | TINYINT UNSIGNED | N | NULL | | 1–5 |
| rating_comment | VARCHAR(500) | N | NULL | | |
| rated_at | TIMESTAMP | N | NULL | | |
| created_at, updated_at, deleted_at | TIMESTAMP | N | NULL | | Soft delete |

### 11. `complaint_reporter_contacts`
Berisi data pribadi pelapor yang **tidak** memiliki akun (laporan bot atau tamu) atau kontak notifikasi pelapor anonim. **Tidak pernah diserialisasi ke API**; hanya dibaca oleh `Notification Service`/job pengiriman (dan oleh staf berwenang bila laporan **tidak** anonim dan kebijakan mengizinkan **[Konfirmasi]**).

| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| complaint_id | BIGINT UNSIGNED | NN | — | FK → complaints.id (CASCADE), UQ | Satu kontak per laporan |
| contact_channel | VARCHAR(20) | NN | — | | `whatsapp`, `telegram`, `email` |
| contact_value | TEXT | NN | — | | Nomor/ID/email, **terenkripsi** |
| reporter_name | TEXT | N | NULL | | **Terenkripsi**; NULL untuk anonim |
| created_at, updated_at | TIMESTAMP | N | NULL | | |

### 12. `complaint_locations`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| complaint_id | BIGINT UNSIGNED | NN | — | FK → complaints.id (CASCADE), UQ | Satu lokasi utama per laporan |
| latitude | DECIMAL(10,7) | NN | — | | Koordinat asli (akses staf) |
| longitude | DECIMAL(10,7) | NN | — | | |
| geo_point | POINT SRID 4326 | NN | — | SPATIAL INDEX | Untuk pencarian radius |
| public_latitude | DECIMAL(10,7) | NN | — | | Koordinat untuk peta publik (dikaburkan bila kebijakan menetapkan) |
| public_longitude | DECIMAL(10,7) | NN | — | | |
| is_obscured | BOOLEAN | NN | 0 | | Penanda pengaburan |
| address | VARCHAR(255) | N | NULL | | Alamat teks |
| landmark | VARCHAR(255) | N | NULL | | Patokan lokasi |
| region_id | BIGINT UNSIGNED | N | NULL | FK → regions.id | Kelurahan |
| created_at, updated_at | TIMESTAMP | N | NULL | | |

### 13. `complaint_attachments`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| complaint_id | BIGINT UNSIGNED | N | NULL | FK → complaints.id | NULL selama unggahan sementara (belum diklaim) |
| uploaded_by | BIGINT UNSIGNED | N | NULL | FK → users.id | NULL untuk pelapor anonim/bot |
| purpose | VARCHAR(30) | NN | `complaint_evidence` | | `complaint_evidence` atau `resolution_evidence` |
| disk | VARCHAR(20) | NN | — | | Disk filesystem (`local`, `s3`) |
| path | VARCHAR(500) | NN | — | | Path/kunci objek (nama acak UUID) |
| thumbnail_path | VARCHAR(500) | N | NULL | | |
| mime_type | VARCHAR(100) | NN | — | | Hasil deteksi server |
| size_bytes | INT UNSIGNED | NN | — | | |
| width, height | SMALLINT UNSIGNED | N | NULL | | |
| checksum_sha256 | CHAR(64) | NN | — | | Integritas / deteksi berkas sama |
| claim_token_hash | CHAR(64) | N | NULL | | Hash token klaim unggahan sementara |
| expires_at | TIMESTAMP | N | NULL | | Kedaluwarsa unggahan sementara |
| created_at, updated_at, deleted_at | TIMESTAMP | N | NULL | | Soft delete |

Nama berkas asli **tidak** disimpan (dapat memuat identitas).

### 14. `complaint_histories`  *(append-only)*
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| complaint_id | BIGINT UNSIGNED | NN | — | FK → complaints.id | |
| event_type | VARCHAR(40) | NN | — | | `created`, `status_changed`, `assigned`, `reassigned`, `classification_changed`, `note_added`, `delay_reason_set`, `marked_duplicate`, `attachment_added`, `reopened`, `rated` |
| from_status_id | TINYINT UNSIGNED | N | NULL | FK → complaint_statuses.id | |
| to_status_id | TINYINT UNSIGNED | N | NULL | FK → complaint_statuses.id | |
| actor_id | BIGINT UNSIGNED | N | NULL | FK → users.id | Pelaku; NULL untuk sistem/pelapor anonim |
| actor_type | VARCHAR(20) | NN | — | | `citizen`, `officer`, `admin`, `super_admin`, `system`, `anonymous_reporter` (dipakai pada timeline publik sebagai label peran) |
| visibility | VARCHAR(10) | NN | `public` | | `public` / `internal` |
| note | TEXT | N | NULL | | Catatan tindak lanjut |
| reason | TEXT | N | NULL | | Alasan (tunda/tolak/keterlambatan) |
| expected_resolution_at | DATETIME | N | NULL | | Target tindak lanjut |
| metadata | JSON | N | NULL | | Nilai lama/baru (kategori, urgensi, instansi, ID lampiran) |
| created_at | TIMESTAMP | NN | CURRENT | | Waktu peristiwa (tanpa `updated_at`) |

### 15. `complaint_assignments`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| complaint_id | BIGINT UNSIGNED | NN | — | FK → complaints.id | |
| department_id | BIGINT UNSIGNED | N | NULL | FK → departments.id | Instansi tujuan |
| officer_id | BIGINT UNSIGNED | N | NULL | FK → users.id | Petugas tujuan |
| assigned_by | BIGINT UNSIGNED | N | NULL | FK → users.id | Pemberi tugas; NULL = otomatis oleh sistem |
| reason | VARCHAR(500) | N | NULL | | Alasan penugasan ulang |
| is_current | BOOLEAN | NN | 1 | | Penugasan aktif |
| current_key | BIGINT UNSIGNED | N | generated | UQ | Kolom *generated* `IF(is_current, complaint_id, NULL)` untuk menjamin satu penugasan aktif |
| assigned_at | TIMESTAMP | NN | CURRENT | | |
| unassigned_at | TIMESTAMP | N | NULL | | |
| created_at, updated_at | TIMESTAMP | N | NULL | | |

### 16. `notifications`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| user_id | BIGINT UNSIGNED | N | NULL | FK → users.id | Penerima terdaftar; NULL untuk pelapor anonim (penerima dirujuk lewat `complaint_reporter_contacts` saat kirim) |
| complaint_id | BIGINT UNSIGNED | N | NULL | FK → complaints.id | Laporan terkait |
| channel | VARCHAR(20) | NN | — | | `in_app`, `whatsapp`, `telegram`, `email` |
| type | VARCHAR(60) | NN | — | | Contoh `complaint.received`, `complaint.status_changed`, `complaint.on_hold`, `sla.near_due` |
| title | VARCHAR(150) | NN | — | | |
| body | TEXT | NN | — | | Tanpa data identitas |
| data | JSON | N | NULL | | Parameter tautan |
| delivery_status | VARCHAR(15) | NN | `pending` | | `pending`, `sent`, `delivered`, `failed` |
| attempts | TINYINT UNSIGNED | NN | 0 | | Percobaan kirim |
| last_error | VARCHAR(500) | N | NULL | | |
| sent_at | TIMESTAMP | N | NULL | | |
| read_at | TIMESTAMP | N | NULL | | Untuk `in_app` |
| created_at, updated_at | TIMESTAMP | N | NULL | | |

### 17. `audit_logs`  *(append-only)*
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| actor_id | BIGINT UNSIGNED | N | NULL | FK → users.id | NULL = sistem/tak-terautentikasi |
| actor_role | VARCHAR(20) | N | NULL | | Role saat aksi |
| action | VARCHAR(80) | NN | — | | Contoh `auth.login`, `complaint.status_changed`, `user.role_changed`, `report.exported` |
| auditable_type | VARCHAR(100) | N | NULL | | Model terkait |
| auditable_id | BIGINT UNSIGNED | N | NULL | | |
| old_values | JSON | N | NULL | | Nilai lama (disamarkan untuk data sensitif) |
| new_values | JSON | N | NULL | | |
| context | JSON | N | NULL | | Info tambahan (kanal, alasan) |
| ip_address | VARBINARY(16) | N | NULL | | Hanya aktor staf/terdaftar; **tidak** diisi untuk pelapor anonim |
| user_agent | VARCHAR(255) | N | NULL | | |
| created_at | TIMESTAMP | NN | CURRENT | | Tanpa `updated_at` |

### 18. `channel_sessions`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| channel | VARCHAR(20) | NN | — | UQ (bersama hash) | `whatsapp` / `telegram` |
| external_id | TEXT | NN | — | | ID kanal terenkripsi (diperlukan untuk membalas) |
| external_id_hash | CHAR(64) | NN | — | UQ (bersama channel) | *Blind index* |
| state | VARCHAR(50) | NN | `menu` | | Langkah alur bot |
| payload | JSON | N | NULL | | Draf laporan sementara (terenkripsi tingkat aplikasi bila memuat data pribadi) |
| last_interaction_at | TIMESTAMP | NN | CURRENT | | |
| expires_at | TIMESTAMP | NN | — | | Sesi kedaluwarsa (mis. 24 jam) lalu dihapus |
| created_at, updated_at | TIMESTAMP | N | NULL | | |

### 19. `channel_inbound_messages`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| channel | VARCHAR(20) | NN | — | UQ (bersama message id) | |
| external_message_id | VARCHAR(191) | NN | — | UQ (bersama channel) | ID pesan dari kanal (idempotensi) |
| received_at | TIMESTAMP | NN | CURRENT | | |
| processed_at | TIMESTAMP | N | NULL | | |

Dibersihkan berkala (mis. > 7 hari).

### 20. `system_settings`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| key | VARCHAR(100) | NN | — | UQ | Contoh `sla.response_hours.critical`, `upload.max_files`, `duplicate.radius_m` |
| value | JSON | NN | — | | Nilai |
| description | VARCHAR(255) | N | NULL | | |
| updated_by | BIGINT UNSIGNED | N | NULL | FK → users.id | |
| created_at, updated_at | TIMESTAMP | N | NULL | | |

### 21. `report_exports`
| Kolom | Tipe | Null | Default | Kunci | Fungsi |
|---|---|---|---|---|---|
| id | BIGINT UNSIGNED | NN | auto | PK | |
| requested_by | BIGINT UNSIGNED | NN | — | FK → users.id | |
| type | VARCHAR(50) | NN | — | | Jenis laporan |
| format | VARCHAR(10) | NN | — | | `csv` / `pdf` |
| filters | JSON | N | NULL | | Parameter |
| status | VARCHAR(15) | NN | `pending` | | `pending`, `processing`, `completed`, `failed` |
| file_path | VARCHAR(500) | N | NULL | | |
| completed_at | TIMESTAMP | N | NULL | | |
| expires_at | TIMESTAMP | N | NULL | | Berkas dihapus setelah kedaluwarsa |
| created_at, updated_at | TIMESTAMP | N | NULL | | |

---

## Data Types

| Kebutuhan | Tipe MySQL | Alasan |
|---|---|---|
| Primary/foreign key | `BIGINT UNSIGNED` | Konvensi Laravel (`id()`, `foreignId()`); ruang pertumbuhan besar. |
| Tabel referensi kecil | `TINYINT UNSIGNED` | `complaint_statuses` hanya beberapa baris; hemat indeks pada tabel `complaints` yang besar. |
| Teks pendek berbatas | `VARCHAR(n)` | Nama, kode, alamat, judul; batas eksplisit untuk validasi dan indeks. |
| Teks panjang | `TEXT` | Deskripsi, catatan, alasan. Tidak diindeks biasa (gunakan `FULLTEXT` bila pencarian teks dibutuhkan). |
| Boolean | `BOOLEAN` (`TINYINT(1)`) | Penanda `is_*`. |
| Nilai enumerasi | `VARCHAR` + CHECK atau `ENUM` | Dipetakan ke PHP Backed Enum. `VARCHAR`+CHECK memudahkan penambahan nilai. |
| Tanggal-waktu peristiwa | `TIMESTAMP` (UTC) | Rentang 2038 dapat menjadi batasan; `DATETIME` dipakai untuk tanggal target masa depan (`expected_resolution_at`). |
| Koordinat | `DECIMAL(10,7)` | Presisi ±1 cm tanpa galat pembulatan float. |
| Titik geografis | `POINT SRID 4326` + `SPATIAL INDEX` *(MySQL 8.0+)* | Pencarian radius dengan `ST_Distance_Sphere`/`ST_Within` di MySQL 8 (urutan lintang, bujur). Pada SQLite (dev/tes), gunakan rumus Haversine berbasis kolom `latitude` & `longitude` (`DECIMAL(10,7)`). |
| Hash | `CHAR(64)` | SHA-256/HMAC-SHA256 heksadesimal (panjang tetap). |
| Data sensitif terenkripsi | `TEXT` | Hasil `encrypted` cast Laravel (ciphertext lebih panjang dari plaintext). |
| Data semi-terstruktur | `JSON` | **Hanya** untuk `metadata`, `payload`, `filters`, `context`, nilai konfigurasi, `old/new_values` yang tidak dicari/difilter. Kolom yang sering difilter harus kolom biasa. |
| Alamat IP | `VARBINARY(16)` | Mendukung IPv4/IPv6 secara ringkas. |
| Ukuran berkas | `INT UNSIGNED` | Sampai ±4 GB (lebih dari cukup). |
| Rating | `TINYINT UNSIGNED` + CHECK 1–5 | |
| `DATE` | Tidak dipakai di versi awal | Semua waktu dicatat dengan jam untuk keperluan SLA. |

---

## Constraints

### Primary Key
Seluruh tabel memiliki PK. Pivot `permission_role` memakai PK komposit (`role_id`, `permission_id`).

### Foreign Key
| Dari | Ke | Aksi hapus |
|---|---|---|
| users.role_id | roles.id | RESTRICT |
| users.department_id | departments.id | SET NULL |
| user_channel_links.user_id | users.id | CASCADE |
| complaint_categories.default_department_id | departments.id | SET NULL |
| complaints.user_id | users.id | RESTRICT |
| complaints.category_id | complaint_categories.id | RESTRICT |
| complaints.department_id | departments.id | SET NULL |
| complaints.assigned_officer_id | users.id | SET NULL |
| complaints.status_id | complaint_statuses.id | RESTRICT |
| complaints.duplicate_of_id | complaints.id | SET NULL |
| complaint_reporter_contacts.complaint_id | complaints.id | CASCADE |
| complaint_locations.complaint_id | complaints.id | CASCADE |
| complaint_locations.region_id | regions.id | SET NULL |
| complaint_attachments.complaint_id | complaints.id | RESTRICT |
| complaint_attachments.uploaded_by | users.id | SET NULL |
| complaint_histories.complaint_id | complaints.id | RESTRICT |
| complaint_histories.actor_id | users.id | RESTRICT |
| complaint_assignments.* (complaint/department/officer/assigned_by) | masing-masing | RESTRICT |
| notifications.user_id / complaint_id | users / complaints | CASCADE / SET NULL |
| audit_logs.actor_id | users.id | RESTRICT (pengguna tidak dihapus permanen) |
| system_settings.updated_by, report_exports.requested_by | users.id | SET NULL / RESTRICT |

Prinsip: histori dan audit memakai **RESTRICT** agar tidak ikut hilang; entitas pengguna hanya dinonaktifkan atau di-*soft delete*.

### Unique
`roles.name`; `permissions.name`; `departments.code`; `regions.code`; `users.email`; `users.phone`; `user_channel_links(channel, external_id_hash)`; `complaint_categories.slug`; `complaint_statuses.code`; `complaints.ticket_number`; `complaints.tracking_code_hash`; `complaint_reporter_contacts.complaint_id`; `complaint_locations.complaint_id`; `complaint_assignments.current_key` (satu penugasan aktif per laporan); `channel_sessions(channel, external_id_hash)`; `channel_inbound_messages(channel, external_message_id)`; `system_settings.key`.

### Index (non-unique)
| Tabel | Indeks | Mendukung |
|---|---|---|
| complaints | `(status_id, urgency, submitted_at)` | Antrean petugas/admin |
| complaints | `(department_id, status_id)` | Antrean per instansi |
| complaints | `(assigned_officer_id, status_id)` | Tugas saya |
| complaints | `(user_id, submitted_at)` | Laporan saya |
| complaints | `(category_id, submitted_at)` | Statistik per kategori |
| complaints | `(sla_due_at)` | Deteksi overdue oleh scheduler |
| complaints | `(duplicate_of_id)` | Penelusuran duplikat |
| complaints | `(channel, submitted_at)` | Statistik kanal |
| complaints | `FULLTEXT(title, description)` **[Rekomendasi opsional]** | Pencarian kata kunci |
| complaint_locations | `SPATIAL(geo_point)`; `(region_id)`; `(public_latitude, public_longitude)` | Radius, statistik wilayah, peta publik |
| complaint_histories | `(complaint_id, created_at)`; `(event_type, created_at)` | Timeline, analitik |
| complaint_assignments | `(officer_id, is_current)`; `(department_id, is_current)` | Beban kerja |
| complaint_attachments | `(complaint_id, purpose)`; `(expires_at)` | Lampiran per laporan; pembersihan |
| notifications | `(user_id, read_at)`; `(delivery_status, channel)`; `(complaint_id)` | Daftar notif; antrean kirim ulang |
| audit_logs | `(actor_id, created_at)`; `(auditable_type, auditable_id)`; `(action, created_at)` | Pencarian audit |
| channel_sessions | `(expires_at)` | Pembersihan |
| users | `(role_id, is_active)`; `(department_id)` | Daftar petugas |
| regions | `(parent_id)`; `(type)` | Hierarki |

### Not Null / Default
Ditetapkan per kolom pada bagian **Columns**. Aturan umum: seluruh FK relasi wajib bersifat NN kecuali ketika relasinya memang opsional secara bisnis (mis. `complaints.user_id` untuk anonim).

### Check Constraint (MySQL 8.0.16+)
| Tabel | Aturan |
|---|---|
| users | `email IS NOT NULL OR phone IS NOT NULL` |
| complaints | `is_anonymous = 0 OR user_id IS NULL` (anonim tidak boleh tertaut akun) |
| complaints | `is_anonymous = 0 OR tracking_code_hash IS NOT NULL` |
| complaints | `urgency IN ('low','medium','high','critical')` |
| complaints | `channel IN ('web','android_webview','whatsapp','telegram')` |
| complaints | `rating IS NULL OR rating BETWEEN 1 AND 5` |
| complaint_locations | `latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180` |
| complaint_assignments | `department_id IS NOT NULL OR officer_id IS NOT NULL` |
| complaint_histories | `visibility IN ('public','internal')` |
| notifications | `channel IN ('in_app','whatsapp','telegram','email')` |

Aturan yang tidak dapat dinyatakan dengan CHECK (mis. transisi status valid, alasan wajib pada `on_hold`/`rejected`, bukti wajib pada `resolved`) ditegakkan di **Service Layer** (`Complaint Tracking Service`) di dalam transaksi dan diuji otomatis.

### Soft Deletes
Dipakai pada: `users`, `departments`, `complaint_categories`, `complaints`, `complaint_attachments`.
**Tidak** dipakai (permanen/append-only) pada: `complaint_histories`, `audit_logs`, `complaint_assignments`, tabel referensi tetap. Penghapusan data pribadi sesuai kebijakan retensi dilakukan lewat prosedur terkontrol (anonimisasi), bukan penghapusan histori.

---

## Relationships

### One-to-One
| Relasi | Keterangan |
|---|---|
| `complaints` — `complaint_locations` | Satu laporan memiliki satu lokasi utama |
| `complaints` — `complaint_reporter_contacts` | Opsional (hanya laporan tanpa akun atau kontak notifikasi anonim) |

### One-to-Many
| Induk | Anak | Keterangan |
|---|---|---|
| `roles` | `users` | Satu role banyak pengguna |
| `departments` | `users`, `complaint_categories`, `complaints`, `complaint_assignments` | Instansi memiliki banyak petugas, kategori default, laporan |
| `regions` (kecamatan) | `regions` (kelurahan) | Hierarki wilayah (self-reference `parent_id`) |
| `regions` | `complaint_locations` | Kelurahan lokasi laporan |
| `users` | `complaints` | Pelapor terdaftar → laporan (tidak untuk anonim) |
| `users` | `user_channel_links`, `notifications`, `report_exports`, `audit_logs` | |
| `users` (petugas) | `complaints` (`assigned_officer_id`), `complaint_assignments` | |
| `complaint_categories` | `complaints` | |
| `complaint_statuses` | `complaints`, `complaint_histories` | |
| `complaints` | `complaint_attachments`, `complaint_histories`, `complaint_assignments`, `notifications` | |
| `complaints` (induk) | `complaints` (duplikat) | Self-reference `duplicate_of_id` |

### Many-to-Many
| Relasi | Pivot |
|---|---|
| `roles` ↔ `permissions` | `permission_role` |

(Relasi pengguna ↔ role adalah one-to-many karena satu role per pengguna.)

### ERD

```mermaid
erDiagram
    roles ||--o{ users : "memiliki"
    roles }o--o{ permissions : "permission_role"
    departments ||--o{ users : "menaungi petugas"
    departments ||--o{ complaint_categories : "default instansi"
    departments ||--o{ complaints : "bertanggung jawab"
    departments ||--o{ complaint_assignments : "tujuan"
    regions ||--o{ regions : "kecamatan-kelurahan"
    regions ||--o{ complaint_locations : "wilayah"

    users ||--o{ user_channel_links : "menautkan"
    users |o--o{ complaints : "melapor (non-anonim)"
    users |o--o{ complaints : "menangani (assigned_officer_id)"
    users ||--o{ notifications : "menerima"
    users ||--o{ audit_logs : "melakukan"
    users ||--o{ report_exports : "meminta"
    users |o--o{ complaint_histories : "pelaku"
    users |o--o{ complaint_assignments : "officer / assigned_by"

    complaint_categories ||--o{ complaints : "mengklasifikasikan"
    complaint_statuses ||--o{ complaints : "status terkini"
    complaint_statuses ||--o{ complaint_histories : "from/to"

    complaints ||--|| complaint_locations : "memiliki"
    complaints |o--o| complaint_reporter_contacts : "kontak terpisah"
    complaints ||--o{ complaint_attachments : "melampirkan"
    complaints ||--o{ complaint_histories : "riwayat"
    complaints ||--o{ complaint_assignments : "penugasan"
    complaints |o--o{ notifications : "memicu"
    complaints |o--o{ complaints : "duplicate_of_id"

    users {
        bigint id PK
        bigint role_id FK
        bigint department_id FK
        varchar name
        varchar email UK
        varchar phone UK
        boolean is_active
    }
    roles {
        bigint id PK
        varchar name UK
    }
    permissions {
        bigint id PK
        varchar name UK
    }
    departments {
        bigint id PK
        varchar code UK
        varchar name
    }
    regions {
        bigint id PK
        bigint parent_id FK
        varchar type
        varchar name
    }
    complaint_categories {
        bigint id PK
        varchar slug UK
        bigint default_department_id FK
        varchar default_urgency
    }
    complaint_statuses {
        tinyint id PK
        varchar code UK
    }
    complaints {
        bigint id PK
        varchar ticket_number UK
        char tracking_code_hash UK
        bigint user_id FK
        boolean is_anonymous
        varchar channel
        bigint category_id FK
        bigint department_id FK
        bigint assigned_officer_id FK
        tinyint status_id FK
        varchar urgency
        bigint duplicate_of_id FK
        timestamp submitted_at
        timestamp sla_due_at
        timestamp resolved_at
    }
    complaint_reporter_contacts {
        bigint id PK
        bigint complaint_id FK
        varchar contact_channel
        text contact_value "encrypted"
    }
    complaint_locations {
        bigint id PK
        bigint complaint_id FK
        decimal latitude
        decimal longitude
        point geo_point
        bigint region_id FK
    }
    complaint_attachments {
        bigint id PK
        bigint complaint_id FK
        varchar purpose
        varchar path
        varchar mime_type
    }
    complaint_histories {
        bigint id PK
        bigint complaint_id FK
        varchar event_type
        tinyint from_status_id FK
        tinyint to_status_id FK
        bigint actor_id FK
        varchar visibility
        text reason
    }
    complaint_assignments {
        bigint id PK
        bigint complaint_id FK
        bigint department_id FK
        bigint officer_id FK
        boolean is_current
    }
    notifications {
        bigint id PK
        bigint user_id FK
        bigint complaint_id FK
        varchar channel
        varchar delivery_status
    }
    audit_logs {
        bigint id PK
        bigint actor_id FK
        varchar action
        varchar auditable_type
    }
    user_channel_links {
        bigint id PK
        bigint user_id FK
        varchar channel
        char external_id_hash
    }
    report_exports {
        bigint id PK
        bigint requested_by FK
        varchar status
    }
    channel_sessions {
        bigint id PK
        varchar channel
        char external_id_hash
        varchar state
    }
    channel_inbound_messages {
        bigint id PK
        varchar channel
        varchar external_message_id
    }
    system_settings {
        bigint id PK
        varchar key UK
    }
```

Tabel `channel_sessions`, `channel_inbound_messages`, dan `system_settings` berdiri sendiri (tidak berelasi FK ke tabel domain) secara sengaja.

---

## Database Decisions

### Struktur dan normalisasi
- Skema dinormalisasi hingga **3NF** untuk data master (role, instansi, kategori, status, wilayah).
- **Denormalisasi terkontrol:** `complaints.status_id`, `department_id`, `assigned_officer_id`, `first_response_at`, `resolved_at`, `status_reason`, `sla_due_at`. Keduanya adalah *cache* dari histori/penugasan untuk performa antrean dan dashboard; sumber kebenaran tetap `complaint_histories` dan `complaint_assignments`. Pembaruan dilakukan dalam **satu transaksi** oleh `Complaint Tracking Service`.
- Satu role per pengguna (`users.role_id`) cukup untuk empat peran yang berjenjang; permission granular lewat `permission_role`.
- Tabel `complaint_statuses` sebagai tabel referensi memungkinkan label, urutan, dan aturan (`requires_reason`) dikelola konsisten dengan `Design.md`.

### Penyimpanan riwayat status dan timeline
- **Setiap** perubahan (status, klasifikasi, penugasan, catatan, alasan keterlambatan, duplikat, lampiran, reopen, rating) menambah satu baris `complaint_histories`; **tidak ada** UPDATE/DELETE pada baris histori. Timeline tidak hanya menyimpan status terakhir.
- `visibility` memisahkan catatan **publik** (terlihat pelapor) dan **internal** (staf). API Resource memfilter berdasarkan role/akses.
- `actor_type` memungkinkan timeline publik menampilkan peran/instansi tanpa membuka identitas personal petugas.
- Metrik waktu respons/penyelesaian diturunkan dari timestamp pada `complaints` dan dapat diverifikasi terhadap histori.

### Penyimpanan lokasi geografis
- Koordinat `DECIMAL(10,7)` + `POINT SRID 4326` dengan `SPATIAL INDEX` untuk pencarian radius (deteksi serupa, "di sekitar saya") tanpa memindai seluruh tabel.
- Dipisahkan ke `complaint_locations` agar `complaints` ramping dan lokasi dapat diperluas (mis. banyak titik) tanpa mengubah tabel inti.
- `public_latitude/longitude` menyimpan koordinat tampil publik yang **tetap** (bukan acak per permintaan) agar pengaburan tidak dapat dirata-ratakan untuk memulihkan titik asli.
- `region_id` (kelurahan) mendukung statistik per wilayah tanpa perhitungan spasial berulang. Sumber data batas wilayah belum ditentukan **[Konfirmasi]**.

### Perlindungan data pelapor anonim
1. Laporan anonim: `user_id = NULL` (ditegakkan CHECK), sehingga tidak ada relasi ke akun. Konsekuensi: pelapor anonim tidak melihat laporannya di "Laporan Saya", hanya lewat kode pelacakan; pelapor yang login dan memilih anonim juga diperlakukan demikian (peringatan ditampilkan di UI).
2. Kode pelacakan hanya disimpan sebagai **hash** (`tracking_code_hash`); tidak dapat dipulihkan.
3. Kontak untuk notifikasi (jika diberikan) disimpan **terenkripsi** pada tabel terpisah `complaint_reporter_contacts`, tidak pernah dimuat oleh query daftar/detail untuk staf dan tidak masuk API Resource.
4. IP pelapor anonim tidak disimpan pada `complaints` maupun `audit_logs`; nama berkas asli tidak disimpan; EXIF dihapus saat unggah.
5. ID kanal (WhatsApp/Telegram) dienkripsi dan hanya dicari lewat HMAC (*blind index*).
6. Audit log merekam upaya akses data sensitif tanpa memuat nilainya.

### Integritas data
- FK dengan aksi hapus yang konservatif (RESTRICT untuk histori/audit); entitas dinonaktifkan atau di-*soft delete*, tidak dihapus permanen.
- CHECK constraint untuk invarian sederhana; aturan transisi di Service Layer + tes.
- Transaksi untuk operasi multi-tabel (buat laporan; ubah status + histori + penugasan + audit).
- Nomor tiket acak dan unik (bukan auto-increment) agar sulit ditebak oleh pihak luar.

### Indexing
Indeks dirancang dari pola akses nyata: antrean (status+urgensi+waktu), tugas per petugas/instansi, SLA overdue, statistik kategori/kanal, timeline per laporan, notifikasi belum dibaca, dan pencarian audit. Indeks komposit mengikuti urutan *equality → range/sort*. Indeks tambahan hanya setelah profil query (`EXPLAIN`) menunjukkan kebutuhan, untuk menghindari biaya tulis yang tidak perlu.

### Penggunaan JSON
Hanya untuk data yang bersifat metadata fleksibel dan tidak difilter (`metadata`, `payload`, `filters`, `context`, `value`). Alasan: fleksibilitas tanpa membebani skema; kolom yang dicari tetap kolom relasional.

### Retensi dan keberlanjutan **[Konfirmasi]**
- Unggahan sementara kedaluwarsa dan dihapus terjadwal; `channel_sessions` dan `channel_inbound_messages` dibersihkan berkala.
- Masa simpan laporan, lampiran, kontak pelapor, dan audit log mengikuti kebijakan UU PDP dan peraturan daerah (belum ditentukan).
- Pada skala besar: pertimbangkan partisi `audit_logs`/`complaint_histories` berdasarkan waktu dan arsip data lama.

### Seeder awal
`roles`, `permissions` + `permission_role`, `complaint_statuses` (enam status), `system_settings` bawaan, serta data contoh non-produksi (departments, categories, regions contoh). Daftar kategori, instansi, dan wilayah resmi **belum ditentukan** dan harus dikonfirmasi sebelum seeding produksi **[Konfirmasi]**.

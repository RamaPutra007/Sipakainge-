-- Laporin+ Database Schema & Initial Seed (PostgreSQL 15+ / Vercel Postgres / Neon / Supabase)
-- Paste and run this file in your Neon / Supabase / Vercel Postgres SQL Editor.

BEGIN;

CREATE TABLE IF NOT EXISTS departments (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(30) NOT NULL UNIQUE,
    description TEXT NULL,
    contact_email VARCHAR(150) NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NULL,
    updated_at TIMESTAMPTZ NULL,
    deleted_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS regions (
    id BIGSERIAL PRIMARY KEY,
    parent_id BIGINT NULL REFERENCES regions(id) ON DELETE SET NULL,
    type VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) NULL UNIQUE,
    created_at TIMESTAMPTZ NULL,
    updated_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    role VARCHAR(30) NOT NULL DEFAULT 'citizen',
    department_id BIGINT NULL REFERENCES departments(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(20) NULL UNIQUE,
    email_verified_at TIMESTAMPTZ NULL,
    password VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    two_factor_secret TEXT NULL,
    two_factor_recovery_codes TEXT NULL,
    two_factor_confirmed_at TIMESTAMPTZ NULL,
    remember_token VARCHAR(100) NULL,
    created_at TIMESTAMPTZ NULL,
    updated_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS api_tokens (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL DEFAULT 'spa',
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    last_used_at TIMESTAMPTZ NULL,
    expires_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS complaint_categories (
    id BIGSERIAL PRIMARY KEY,
    department_id BIGINT NULL REFERENCES departments(id) ON DELETE SET NULL,
    name VARCHAR(120) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    description TEXT NULL,
    icon VARCHAR(50) NULL,
    default_urgency VARCHAR(20) NOT NULL DEFAULT 'medium',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NULL,
    updated_at TIMESTAMPTZ NULL,
    deleted_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS system_settings (
    id BIGSERIAL PRIMARY KEY,
    key VARCHAR(100) NOT NULL UNIQUE,
    value TEXT NULL,
    "group" VARCHAR(50) NOT NULL DEFAULT 'general',
    created_at TIMESTAMPTZ NULL,
    updated_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS complaints (
    id BIGSERIAL PRIMARY KEY,
    ticket_number VARCHAR(30) NOT NULL UNIQUE,
    user_id BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
    category_id BIGINT NOT NULL REFERENCES complaint_categories(id),
    department_id BIGINT NULL REFERENCES departments(id) ON DELETE SET NULL,
    assigned_officer_id BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
    duplicate_of_id BIGINT NULL REFERENCES complaints(id) ON DELETE SET NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    urgency VARCHAR(20) NOT NULL DEFAULT 'medium',
    channel VARCHAR(30) NOT NULL DEFAULT 'web',
    is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
    tracking_code_hash VARCHAR(64) NULL UNIQUE,
    is_overdue BOOLEAN NOT NULL DEFAULT FALSE,
    sla_due_at TIMESTAMPTZ NULL,
    submitted_at TIMESTAMPTZ NOT NULL,
    verified_at TIMESTAMPTZ NULL,
    resolved_at TIMESTAMPTZ NULL,
    rating SMALLINT NULL,
    rating_feedback TEXT NULL,
    created_at TIMESTAMPTZ NULL,
    updated_at TIMESTAMPTZ NULL,
    deleted_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_urgency ON complaints(urgency);
CREATE INDEX IF NOT EXISTS idx_complaints_channel ON complaints(channel);

CREATE TABLE IF NOT EXISTS complaint_reporter_contacts (
    id BIGSERIAL PRIMARY KEY,
    complaint_id BIGINT NOT NULL UNIQUE REFERENCES complaints(id) ON DELETE CASCADE,
    channel VARCHAR(30) NOT NULL,
    encrypted_contact TEXT NOT NULL,
    contact_blind_index VARCHAR(64) NULL,
    created_at TIMESTAMPTZ NULL,
    updated_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS complaint_locations (
    id BIGSERIAL PRIMARY KEY,
    complaint_id BIGINT NOT NULL UNIQUE REFERENCES complaints(id) ON DELETE CASCADE,
    region_id BIGINT NULL REFERENCES regions(id) ON DELETE SET NULL,
    latitude NUMERIC(10, 7) NOT NULL,
    longitude NUMERIC(10, 7) NOT NULL,
    public_latitude NUMERIC(10, 7) NULL,
    public_longitude NUMERIC(10, 7) NULL,
    address_text VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NULL,
    updated_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS complaint_attachments (
    id BIGSERIAL PRIMARY KEY,
    complaint_id BIGINT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    uploaded_by_user_id BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
    type VARCHAR(30) NOT NULL,
    disk VARCHAR(30) NOT NULL DEFAULT 'local',
    path VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    size_bytes BIGINT NOT NULL,
    caption VARCHAR(255) NULL,
    created_at TIMESTAMPTZ NULL,
    updated_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS complaint_histories (
    id BIGSERIAL PRIMARY KEY,
    complaint_id BIGINT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    actor_user_id BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
    from_status VARCHAR(30) NULL,
    to_status VARCHAR(30) NOT NULL,
    actor_label VARCHAR(120) NOT NULL,
    visibility VARCHAR(20) NOT NULL DEFAULT 'public',
    note TEXT NULL,
    reason TEXT NULL,
    estimated_follow_up_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS complaint_assignments (
    id BIGSERIAL PRIMARY KEY,
    complaint_id BIGINT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    department_id BIGINT NULL REFERENCES departments(id) ON DELETE SET NULL,
    officer_id BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
    assigned_by_user_id BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
    reason TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    actor_user_id BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    auditable_type VARCHAR(100) NULL,
    auditable_id BIGINT NULL,
    metadata JSONB NULL,
    ip_address VARCHAR(45) NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Reference Seed Data
INSERT INTO departments (name, code, description, is_active, created_at, updated_at) VALUES
    ('Dinas Pekerjaan Umum Kota Makassar', 'DPU', 'Penanganan jalan, jembatan, dan drainase/banjir.', TRUE, NOW(), NOW()),
    ('Dinas Perhubungan Kota Makassar', 'DISHUB', 'Penanganan penerangan jalan umum (PJU) dan lalu lintas.', TRUE, NOW(), NOW()),
    ('Dinas Lingkungan Hidup Kota Makassar', 'DLH', 'Penanganan kebersihan, persampahan, dan ruang terbuka.', TRUE, NOW(), NOW())
ON CONFLICT (code) DO NOTHING;

INSERT INTO complaint_categories (department_id, name, slug, icon, default_urgency, is_active, created_at, updated_at)
SELECT d.id, v.name, v.slug, v.icon, v.default_urgency, TRUE, NOW(), NOW()
FROM (VALUES
    ('DPU', 'Jalan & Jembatan', 'jalan-jembatan', 'construction', 'high'),
    ('DPU', 'Drainase & Banjir', 'drainase-banjir', 'droplets', 'high'),
    ('DISHUB', 'Lampu Jalan (PJU)', 'lampu-jalan', 'lightbulb', 'medium'),
    ('DLH', 'Kebersihan & Sampah', 'kebersihan-sampah', 'trash-2', 'medium')
) AS v(dept_code, name, slug, icon, default_urgency)
JOIN departments d ON d.code = v.dept_code
ON CONFLICT (slug) DO NOTHING;

INSERT INTO system_settings (key, value, "group", created_at, updated_at) VALUES
    ('sla_critical_hours', '24', 'sla', NOW(), NOW()),
    ('sla_high_hours', '24', 'sla', NOW(), NOW()),
    ('sla_medium_hours', '72', 'sla', NOW(), NOW()),
    ('sla_low_hours', '72', 'sla', NOW(), NOW()),
    ('max_upload_files', '5', 'upload', NOW(), NOW()),
    ('max_upload_size_mb', '5', 'upload', NOW(), NOW()),
    ('duplicate_radius_meters', '100', 'duplicate', NOW(), NOW())
ON CONFLICT (key) DO NOTHING;

INSERT INTO regions (parent_id, type, name, created_at, updated_at)
SELECT NULL, 'kecamatan', v.name, NOW(), NOW()
FROM (VALUES
    ('Panakkukang'), ('Tamalanrea'), ('Rappocini'), ('Tamalate'),
    ('Biringkanaya'), ('Ujung Pandang'), ('Makassar'), ('Mariso')
) AS v(name)
WHERE NOT EXISTS (SELECT 1 FROM regions r WHERE r.name = v.name AND r.type = 'kecamatan');

INSERT INTO complaints (ticket_number, category_id, department_id, title, description, status, urgency, channel, is_anonymous, is_overdue, submitted_at, created_at, updated_at)
SELECT v.ticket_number, c.id, c.department_id, v.title, v.description, v.status, v.urgency, v.channel, v.is_anonymous, FALSE, v.submitted_at::timestamptz, NOW(), NOW()
FROM (VALUES
    ('LPR-202612-000089', 'jalan-jembatan', 'Jalan Berlubang Cukup Dalam di Jl. A. P. Pettarani', 'Lubang berdiameter sekitar 1 meter di jalur lambat depan kantor pos, membahayakan pengendara motor.', 'in_progress', 'high', 'web', FALSE, '2026-12-16 08:00:00+08'),
    ('LPR-202612-000084', 'drainase-banjir', 'Saluran Drainase Tersumbat Menimbulkan Genangan di Jl. Boulevard', 'Air meluap hingga 40 cm ke badan jalan setiap kali hujan deras lebih dari 30 menit.', 'on_hold', 'critical', 'whatsapp', TRUE, '2026-12-17 09:00:00+08'),
    ('LPR-202612-000078', 'lampu-jalan', 'Lampu Penerangan Jalan Umum (PJU) Padam di Jl. Penghibur', 'Empat tiang lampu jalan di sekitar Anjungan Pantai Losari padam total pada malam hari.', 'resolved', 'medium', 'telegram', FALSE, '2026-12-18 19:00:00+08'),
    ('LPR-202612-000092', 'kebersihan-sampah', 'Penumpukan Sampah Rumah Tangga di Jl. Perintis Kemerdekaan KM 9', 'Bak kontainer sampah penuh dan meluber ke bahu jalan sejak 2 hari terakhir.', 'verified', 'medium', 'web', TRUE, '2026-12-19 07:30:00+08')
) AS v(ticket_number, cat_slug, title, description, status, urgency, channel, is_anonymous, submitted_at)
JOIN complaint_categories c ON c.slug = v.cat_slug
ON CONFLICT (ticket_number) DO NOTHING;

INSERT INTO complaint_locations (complaint_id, latitude, longitude, public_latitude, public_longitude, address_text, created_at, updated_at)
SELECT cmp.id, v.lat, v.lng, v.pub_lat, v.pub_lng, v.addr, NOW(), NOW()
FROM (VALUES
    ('LPR-202612-000089', -5.1476000, 119.4327000, -5.1476000, 119.4327000, 'Jl. A. P. Pettarani, Panakkukang, Makassar'),
    ('LPR-202612-000084', -5.1582000, 119.4472000, -5.1580000, 119.4470000, 'Jl. Boulevard, Panakkukang, Makassar'),
    ('LPR-202612-000078', -5.1436000, 119.4071000, -5.1436000, 119.4071000, 'Jl. Penghibur, Ujung Pandang, Makassar'),
    ('LPR-202612-000092', -5.1342000, 119.4882000, -5.1340000, 119.4880000, 'Jl. Perintis Kemerdekaan KM 9, Tamalanrea, Makassar')
) AS v(ticket_number, lat, lng, pub_lat, pub_lng, addr)
JOIN complaints cmp ON cmp.ticket_number = v.ticket_number
ON CONFLICT (complaint_id) DO NOTHING;

COMMIT;

-- Laporin+ Database Schema & Initial Seed (MySQL 8.0+ / TiDB Cloud / Aiven / Railway / PlanetScale)
-- Import this file via MySQL CLI, phpMyAdmin, or your cloud MySQL console.

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `departments` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(150) NOT NULL,
    `code` VARCHAR(30) NOT NULL UNIQUE,
    `description` TEXT NULL,
    `contact_email` VARCHAR(150) NULL,
    `is_active` TINYINT(1) NOT NULL DEFAULT 1,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    `deleted_at` TIMESTAMP NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `regions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `parent_id` BIGINT UNSIGNED NULL,
    `type` VARCHAR(20) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `code` VARCHAR(20) NULL UNIQUE,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    CONSTRAINT `fk_regions_parent` FOREIGN KEY (`parent_id`) REFERENCES `regions`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `users` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `role` VARCHAR(30) NOT NULL DEFAULT 'citizen',
    `department_id` BIGINT UNSIGNED NULL,
    `name` VARCHAR(255) NOT NULL,
    `email` VARCHAR(255) NOT NULL UNIQUE,
    `phone` VARCHAR(20) NULL UNIQUE,
    `email_verified_at` TIMESTAMP NULL,
    `password` VARCHAR(255) NOT NULL,
    `is_active` TINYINT(1) NOT NULL DEFAULT 1,
    `two_factor_secret` TEXT NULL,
    `two_factor_recovery_codes` TEXT NULL,
    `two_factor_confirmed_at` TIMESTAMP NULL,
    `remember_token` VARCHAR(100) NULL,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    CONSTRAINT `fk_users_department` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `api_tokens` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `name` VARCHAR(100) NOT NULL DEFAULT 'spa',
    `token_hash` VARCHAR(64) NOT NULL UNIQUE,
    `last_used_at` TIMESTAMP NULL,
    `expires_at` TIMESTAMP NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_api_tokens_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `complaint_categories` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `department_id` BIGINT UNSIGNED NULL,
    `name` VARCHAR(120) NOT NULL,
    `slug` VARCHAR(120) NOT NULL UNIQUE,
    `description` TEXT NULL,
    `icon` VARCHAR(50) NULL,
    `default_urgency` VARCHAR(20) NOT NULL DEFAULT 'medium',
    `is_active` TINYINT(1) NOT NULL DEFAULT 1,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    `deleted_at` TIMESTAMP NULL,
    CONSTRAINT `fk_categories_department` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `system_settings` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `key` VARCHAR(100) NOT NULL UNIQUE,
    `value` TEXT NULL,
    `group` VARCHAR(50) NOT NULL DEFAULT 'general',
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `complaints` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `ticket_number` VARCHAR(30) NOT NULL UNIQUE,
    `user_id` BIGINT UNSIGNED NULL,
    `category_id` BIGINT UNSIGNED NOT NULL,
    `department_id` BIGINT UNSIGNED NULL,
    `assigned_officer_id` BIGINT UNSIGNED NULL,
    `duplicate_of_id` BIGINT UNSIGNED NULL,
    `title` VARCHAR(200) NOT NULL,
    `description` TEXT NOT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'pending',
    `urgency` VARCHAR(20) NOT NULL DEFAULT 'medium',
    `channel` VARCHAR(30) NOT NULL DEFAULT 'web',
    `is_anonymous` TINYINT(1) NOT NULL DEFAULT 0,
    `tracking_code_hash` VARCHAR(64) NULL UNIQUE,
    `is_overdue` TINYINT(1) NOT NULL DEFAULT 0,
    `sla_due_at` TIMESTAMP NULL,
    `submitted_at` TIMESTAMP NOT NULL,
    `verified_at` TIMESTAMP NULL,
    `resolved_at` TIMESTAMP NULL,
    `rating` TINYINT UNSIGNED NULL,
    `rating_feedback` TEXT NULL,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    `deleted_at` TIMESTAMP NULL,
    INDEX `idx_complaints_status` (`status`),
    INDEX `idx_complaints_urgency` (`urgency`),
    INDEX `idx_complaints_channel` (`channel`),
    CONSTRAINT `fk_complaints_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_complaints_category` FOREIGN KEY (`category_id`) REFERENCES `complaint_categories`(`id`),
    CONSTRAINT `fk_complaints_department` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_complaints_officer` FOREIGN KEY (`assigned_officer_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_complaints_duplicate` FOREIGN KEY (`duplicate_of_id`) REFERENCES `complaints`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `complaint_reporter_contacts` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `complaint_id` BIGINT UNSIGNED NOT NULL UNIQUE,
    `channel` VARCHAR(30) NOT NULL,
    `encrypted_contact` TEXT NOT NULL,
    `contact_blind_index` VARCHAR(64) NULL,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    CONSTRAINT `fk_contacts_complaint` FOREIGN KEY (`complaint_id`) REFERENCES `complaints`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `complaint_locations` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `complaint_id` BIGINT UNSIGNED NOT NULL UNIQUE,
    `region_id` BIGINT UNSIGNED NULL,
    `latitude` DECIMAL(10, 7) NOT NULL,
    `longitude` DECIMAL(10, 7) NOT NULL,
    `public_latitude` DECIMAL(10, 7) NULL,
    `public_longitude` DECIMAL(10, 7) NULL,
    `address_text` VARCHAR(255) NOT NULL,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    INDEX `idx_locations_coords` (`latitude`, `longitude`),
    CONSTRAINT `fk_locations_complaint` FOREIGN KEY (`complaint_id`) REFERENCES `complaints`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_locations_region` FOREIGN KEY (`region_id`) REFERENCES `regions`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `complaint_attachments` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `complaint_id` BIGINT UNSIGNED NOT NULL,
    `uploaded_by_user_id` BIGINT UNSIGNED NULL,
    `type` VARCHAR(30) NOT NULL,
    `disk` VARCHAR(30) NOT NULL DEFAULT 'local',
    `path` VARCHAR(255) NOT NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `size_bytes` BIGINT UNSIGNED NOT NULL,
    `caption` VARCHAR(255) NULL,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    CONSTRAINT `fk_attachments_complaint` FOREIGN KEY (`complaint_id`) REFERENCES `complaints`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_attachments_user` FOREIGN KEY (`uploaded_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `complaint_histories` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `complaint_id` BIGINT UNSIGNED NOT NULL,
    `actor_user_id` BIGINT UNSIGNED NULL,
    `from_status` VARCHAR(30) NULL,
    `to_status` VARCHAR(30) NOT NULL,
    `actor_label` VARCHAR(120) NOT NULL,
    `visibility` VARCHAR(20) NOT NULL DEFAULT 'public',
    `note` TEXT NULL,
    `reason` TEXT NULL,
    `estimated_follow_up_at` TIMESTAMP NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_histories_complaint` FOREIGN KEY (`complaint_id`) REFERENCES `complaints`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_histories_user` FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `complaint_assignments` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `complaint_id` BIGINT UNSIGNED NOT NULL,
    `department_id` BIGINT UNSIGNED NULL,
    `officer_id` BIGINT UNSIGNED NULL,
    `assigned_by_user_id` BIGINT UNSIGNED NULL,
    `reason` TEXT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_assignments_complaint` FOREIGN KEY (`complaint_id`) REFERENCES `complaints`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_assignments_department` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_assignments_officer` FOREIGN KEY (`officer_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_assignments_by` FOREIGN KEY (`assigned_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_logs` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `actor_user_id` BIGINT UNSIGNED NULL,
    `action` VARCHAR(100) NOT NULL,
    `auditable_type` VARCHAR(100) NULL,
    `auditable_id` BIGINT UNSIGNED NULL,
    `metadata` JSON NULL,
    `ip_address` VARCHAR(45) NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_audit_action` (`action`),
    CONSTRAINT `fk_audit_user` FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Reference Seed Data
INSERT IGNORE INTO `departments` (`name`, `code`, `description`, `is_active`, `created_at`, `updated_at`) VALUES
    ('Dinas Pekerjaan Umum Kota Makassar', 'DPU', 'Penanganan jalan, jembatan, dan drainase/banjir.', 1, NOW(), NOW()),
    ('Dinas Perhubungan Kota Makassar', 'DISHUB', 'Penanganan penerangan jalan umum (PJU) dan lalu lintas.', 1, NOW(), NOW()),
    ('Dinas Lingkungan Hidup Kota Makassar', 'DLH', 'Penanganan kebersihan, persampahan, dan ruang terbuka.', 1, NOW(), NOW());

INSERT IGNORE INTO `complaint_categories` (`department_id`, `name`, `slug`, `icon`, `default_urgency`, `is_active`, `created_at`, `updated_at`)
SELECT `id`, 'Jalan & Jembatan', 'jalan-jembatan', 'construction', 'high', 1, NOW(), NOW() FROM `departments` WHERE `code` = 'DPU'
UNION ALL
SELECT `id`, 'Drainase & Banjir', 'drainase-banjir', 'droplets', 'high', 1, NOW(), NOW() FROM `departments` WHERE `code` = 'DPU'
UNION ALL
SELECT `id`, 'Lampu Jalan (PJU)', 'lampu-jalan', 'lightbulb', 'medium', 1, NOW(), NOW() FROM `departments` WHERE `code` = 'DISHUB'
UNION ALL
SELECT `id`, 'Kebersihan & Sampah', 'kebersihan-sampah', 'trash-2', 'medium', 1, NOW(), NOW() FROM `departments` WHERE `code` = 'DLH';

INSERT IGNORE INTO `system_settings` (`key`, `value`, `group`, `created_at`, `updated_at`) VALUES
    ('sla_critical_hours', '24', 'sla', NOW(), NOW()),
    ('sla_high_hours', '24', 'sla', NOW(), NOW()),
    ('sla_medium_hours', '72', 'sla', NOW(), NOW()),
    ('sla_low_hours', '72', 'sla', NOW(), NOW()),
    ('max_upload_files', '5', 'upload', NOW(), NOW()),
    ('max_upload_size_mb', '5', 'upload', NOW(), NOW()),
    ('duplicate_radius_meters', '100', 'duplicate', NOW(), NOW());

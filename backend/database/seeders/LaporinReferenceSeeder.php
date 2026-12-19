<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\ComplaintUrgency;
use App\Models\ComplaintCategory;
use App\Models\Department;
use App\Models\Region;
use App\Models\SystemSetting;
use Illuminate\Database\Seeder;

class LaporinReferenceSeeder extends Seeder
{
    /**
     * Seed reference departments, categories, Makassar districts, and default settings.
     */
    public function run(): void
    {
        $dpu = Department::query()->updateOrCreate(
            ['code' => 'DPU'],
            [
                'name' => 'Dinas Pekerjaan Umum Kota Makassar',
                'description' => 'Penanganan jalan, jembatan, dan drainase/banjir.',
                'is_active' => true,
            ],
        );

        $dishub = Department::query()->updateOrCreate(
            ['code' => 'DISHUB'],
            [
                'name' => 'Dinas Perhubungan Kota Makassar',
                'description' => 'Penanganan penerangan jalan umum (PJU) dan lalu lintas.',
                'is_active' => true,
            ],
        );

        $dlh = Department::query()->updateOrCreate(
            ['code' => 'DLH'],
            [
                'name' => 'Dinas Lingkungan Hidup Kota Makassar',
                'description' => 'Penanganan kebersihan, persampahan, dan ruang terbuka.',
                'is_active' => true,
            ],
        );

        $categories = [
            [
                'slug' => 'jalan-jembatan',
                'name' => 'Jalan & Jembatan',
                'department_id' => $dpu->id,
                'default_urgency' => ComplaintUrgency::High,
                'icon' => 'construction',
            ],
            [
                'slug' => 'drainase-banjir',
                'name' => 'Drainase & Banjir',
                'department_id' => $dpu->id,
                'default_urgency' => ComplaintUrgency::High,
                'icon' => 'droplets',
            ],
            [
                'slug' => 'lampu-jalan',
                'name' => 'Lampu Jalan (PJU)',
                'department_id' => $dishub->id,
                'default_urgency' => ComplaintUrgency::Medium,
                'icon' => 'lightbulb',
            ],
            [
                'slug' => 'kebersihan-sampah',
                'name' => 'Kebersihan & Sampah',
                'department_id' => $dlh->id,
                'default_urgency' => ComplaintUrgency::Medium,
                'icon' => 'trash-2',
            ],
        ];

        foreach ($categories as $category) {
            ComplaintCategory::query()->updateOrCreate(
                ['slug' => $category['slug']],
                array_merge($category, ['is_active' => true]),
            );
        }

        $kecamatans = [
            'Panakkukang',
            'Tamalanrea',
            'Rappocini',
            'Tamalate',
            'Biringkanaya',
            'Ujung Pandang',
            'Makassar',
            'Mariso',
        ];

        foreach ($kecamatans as $name) {
            Region::query()->updateOrCreate(
                ['type' => 'kecamatan', 'name' => $name],
                ['parent_id' => null],
            );
        }

        $settings = [
            ['key' => 'sla_critical_hours', 'value' => '24', 'group' => 'sla'],
            ['key' => 'sla_high_hours', 'value' => '24', 'group' => 'sla'],
            ['key' => 'sla_medium_hours', 'value' => '72', 'group' => 'sla'],
            ['key' => 'sla_low_hours', 'value' => '72', 'group' => 'sla'],
            ['key' => 'max_upload_files', 'value' => '5', 'group' => 'upload'],
            ['key' => 'max_upload_size_mb', 'value' => '5', 'group' => 'upload'],
            ['key' => 'duplicate_radius_meters', 'value' => '100', 'group' => 'duplicate'],
        ];

        foreach ($settings as $setting) {
            SystemSetting::query()->updateOrCreate(
                ['key' => $setting['key']],
                ['value' => $setting['value'], 'group' => $setting['group']],
            );
        }
    }
}

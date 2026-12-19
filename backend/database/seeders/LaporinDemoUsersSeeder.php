<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\RoleName;
use App\Models\Department;
use App\Models\User;
use Illuminate\Database\Seeder;

class LaporinDemoUsersSeeder extends Seeder
{
    /**
     * Seed non-production demo users for all four Laporin+ roles.
     */
    public function run(): void
    {
        $dpu = Department::query()->where('code', 'DPU')->first();
        $dlh = Department::query()->where('code', 'DLH')->first();
        $dishub = Department::query()->where('code', 'DISHUB')->first();
        $diskominfo = Department::query()->where('code', 'DISKOMINFO')->first();

        $users = [
            [
                'email' => 'citizen@laporin.test',
                'name' => 'Warga Makassar',
                'role' => RoleName::Citizen,
                'department_id' => null,
            ],
            [
                'email' => 'officer@laporin.test',
                'name' => 'Petugas DPU Makassar',
                'role' => RoleName::Officer,
                'department_id' => $dpu?->id,
            ],
            [
                'email' => 'ahmad.fauzi@laporin.test',
                'name' => 'Ahmad Fauzi',
                'role' => RoleName::Officer,
                'department_id' => $dpu?->id,
            ],
            [
                'email' => 'siti.rahmawati@laporin.test',
                'name' => 'Siti Rahmawati',
                'role' => RoleName::Officer,
                'department_id' => $dlh?->id ?? $dpu?->id,
            ],
            [
                'email' => 'andi.pratama@laporin.test',
                'name' => 'Andi Pratama',
                'role' => RoleName::Officer,
                'department_id' => $dishub?->id ?? $dpu?->id,
            ],
            [
                'email' => 'budi.santoso@laporin.test',
                'name' => 'Budi Santoso',
                'role' => RoleName::Officer,
                'department_id' => $dpu?->id,
            ],
            [
                'email' => 'nurul.hidayah@laporin.test',
                'name' => 'Nurul Hidayah',
                'role' => RoleName::Officer,
                'department_id' => $diskominfo?->id ?? $dpu?->id,
            ],
            [
                'email' => 'admin@laporin.test',
                'name' => 'Admin Pengaduan Kota',
                'role' => RoleName::Admin,
                'department_id' => null,
            ],
            [
                'email' => 'superadmin@laporin.test',
                'name' => 'Super Admin Sistem',
                'role' => RoleName::SuperAdmin,
                'department_id' => null,
            ],
        ];

        foreach ($users as $item) {
            User::query()->updateOrCreate(
                ['email' => $item['email']],
                [
                    'name' => $item['name'],
                    'role' => $item['role'],
                    'department_id' => $item['department_id'],
                    'password' => 'password',
                    'email_verified_at' => now(),
                    'is_active' => true,
                ],
            );
        }
    }
}

<?php

declare(strict_types=1);

use App\Enums\RoleName;
use App\Models\Complaint;
use App\Models\ComplaintCategory;
use Database\Seeders\LaporinDemoUsersSeeder;
use Database\Seeders\LaporinReferenceSeeder;
use Database\Seeders\LaporinSampleComplaintsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->seed(LaporinReferenceSeeder::class);
    $this->seed(LaporinDemoUsersSeeder::class);
    $this->seed(LaporinSampleComplaintsSeeder::class);
});

it('authenticates users and enforces role-based dashboard access', function (): void {
    $loginRes = $this->postJson('/api/v1/auth/login', [
        'identifier' => 'citizen@laporin.test',
        'password' => 'password',
    ])->assertOk();

    $citizenToken = $loginRes->json('data.token');
    expect($loginRes->json('data.user.role'))->toBe(RoleName::Citizen->value);

    $this->withToken($citizenToken)->getJson('/api/v1/dashboard/citizen')->assertOk();
    $this->withToken($citizenToken)->getJson('/api/v1/dashboard/officer')->assertForbidden();
    $this->withToken($citizenToken)->getJson('/api/v1/dashboard/admin')->assertForbidden();
    $this->withToken($citizenToken)->getJson('/api/v1/dashboard/super-admin')->assertForbidden();

    $officerToken = $this->postJson('/api/v1/auth/login', [
        'identifier' => 'officer@laporin.test',
        'password' => 'password',
    ])->json('data.token');

    $this->withToken($officerToken)->getJson('/api/v1/dashboard/officer')->assertOk();
    $this->withToken($officerToken)->getJson('/api/v1/dashboard/admin')->assertForbidden();

    $adminToken = $this->postJson('/api/v1/auth/login', [
        'identifier' => 'admin@laporin.test',
        'password' => 'password',
    ])->json('data.token');

    $this->withToken($adminToken)->getJson('/api/v1/dashboard/admin')->assertOk();
    $this->withToken($adminToken)->getJson('/api/v1/dashboard/super-admin')->assertForbidden();

    $superToken = $this->postJson('/api/v1/auth/login', [
        'identifier' => 'superadmin@laporin.test',
        'password' => 'password',
    ])->json('data.token');

    $this->withToken($superToken)->getJson('/api/v1/dashboard/super-admin')->assertOk();
});

it('allows officers to update complaint status and enforces mandatory reason for on_hold', function (): void {
    $officerToken = $this->postJson('/api/v1/auth/login', [
        'identifier' => 'officer@laporin.test',
        'password' => 'password',
    ])->json('data.token');

    /** @var Complaint $complaint */
    $complaint = Complaint::query()->where('status', 'verified')->firstOrFail();

    $this->withToken($officerToken)
        ->patchJson("/api/v1/complaints/{$complaint->id}/status", [
            'status' => 'on_hold',
            'reason' => '',
        ])
        ->assertUnprocessable();

    $this->withToken($officerToken)
        ->patchJson("/api/v1/complaints/{$complaint->id}/status", [
            'status' => 'in_progress',
            'note' => 'Petugas menuju lokasi.',
        ])
        ->assertUnprocessable();

    $this->withToken($officerToken)
        ->post("/api/v1/complaints/{$complaint->id}/status", [
            '_method' => 'PATCH',
            'status' => 'in_progress',
            'note' => 'Petugas menuju lokasi.',
            'photos' => [UploadedFile::fake()->image('bukti.jpg')],
        ], ['Accept' => 'application/json'])
        ->assertOk()
        ->assertJsonPath('data.status', 'in_progress');
});

it('registers a citizen, creates an authenticated complaint, and shows it on citizen dashboard', function (): void {
    $regRes = $this->postJson('/api/v1/auth/register', [
        'name' => 'Warga Baru',
        'email' => 'wargabaru@laporin.test',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ])->assertCreated();

    $token = $regRes->json('data.token');
    $categoryId = ComplaintCategory::query()->firstOrFail()->id;

    $this->withToken($token)
        ->postJson('/api/v1/complaints', [
            'category_id' => $categoryId,
            'title' => 'Lampu jalan mati di Jl. Racing Centre',
            'description' => 'Lampu penerangan jalan mati total sepanjang 200 meter.',
            'urgency' => 'medium',
            'latitude' => -5.141,
            'longitude' => 119.441,
            'address_text' => 'Jl. Racing Centre, Panakkukang, Makassar',
        ])
        ->assertCreated()
        ->assertJsonPath('data.is_anonymous', false);

    $this->withToken($token)
        ->getJson('/api/v1/dashboard/citizen')
        ->assertOk()
        ->assertJsonPath('data.summary.total', 1);
});

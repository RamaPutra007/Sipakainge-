<?php

declare(strict_types=1);

use App\Enums\ComplaintChannel;
use App\Enums\ComplaintStatus;
use App\Enums\RoleName;
use App\Models\ComplaintCategory;
use App\Models\User;
use App\Services\Complaint\ComplaintService;
use App\Services\Tracking\ComplaintTrackingService;
use Database\Seeders\LaporinReferenceSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->seed(LaporinReferenceSeeder::class);
});

it('creates an anonymous complaint, hashes tracking code, and never leaks reporter identity', function (): void {
    $category = ComplaintCategory::query()->firstOrFail();

    $response = $this->postJson('/api/v1/complaints/anonymous', [
        'category_id' => $category->id,
        'title' => 'Jalan berlubang di depan Pasar Panakkukang',
        'description' => 'Lubang cukup dalam berdiameter 1 meter dan tergenang air saat hujan.',
        'urgency' => 'high',
        'latitude' => -5.1476,
        'longitude' => 119.4327,
        'address_text' => 'Jl. Boulevard, Panakkukang, Makassar',
    ]);

    $response->assertCreated()
        ->assertJsonPath('data.status', 'pending')
        ->assertJsonPath('data.is_anonymous', true)
        ->assertJsonPath('data.reporter', null);

    $trackingCode = $response->json('meta.tracking_code');
    expect($trackingCode)->toStartWith('TRK-');

    $trackResponse = $this->getJson("/api/v1/tracking/{$trackingCode}");
    $trackResponse->assertOk()
        ->assertJsonPath('data.ticket_number', $response->json('data.ticket_number'))
        ->assertJsonPath('data.reporter', null)
        ->assertJsonMissingPath('data.tracking_code_hash');
});

it('enforces valid status transitions and mandatory reasons in ComplaintTrackingService', function (): void {
    $category = ComplaintCategory::query()->firstOrFail();
    $officer = User::factory()->create(['role' => RoleName::Officer]);

    $complaintService = app(ComplaintService::class);
    $trackingService = app(ComplaintTrackingService::class);

    $created = $complaintService->create([
        'category_id' => $category->id,
        'title' => 'Lampu PJU padam di Jl. Penghibur',
        'description' => 'Empat tiang lampu jalan padam total selama tiga malam terakhir.',
        'latitude' => -5.1436,
        'longitude' => 119.4071,
        'address_text' => 'Jl. Penghibur, Ujung Pandang',
    ], null, ComplaintChannel::Web);

    $complaint = $created['complaint'];

    // Invalid transition pending -> resolved must fail with 409 ConflictHttpException
    expect(fn () => $trackingService->transitionStatus(
        $complaint,
        ComplaintStatus::Resolved,
        $officer,
    ))->toThrow(ConflictHttpException::class);

    // Valid transition pending -> verified -> in_progress
    $complaint = $trackingService->transitionStatus(
        $complaint,
        ComplaintStatus::Verified,
        $officer,
        note: 'Laporan valid.',
    );
    expect($complaint->status)->toBe(ComplaintStatus::Verified);

    $complaint = $trackingService->transitionStatus(
        $complaint,
        ComplaintStatus::InProgress,
        $officer,
        note: 'Tim menuju lokasi.',
    );
    expect($complaint->status)->toBe(ComplaintStatus::InProgress);

    // OnHold without reason must fail with 422 UnprocessableEntityHttpException
    expect(fn () => $trackingService->transitionStatus(
        $complaint,
        ComplaintStatus::OnHold,
        $officer,
        reason: '',
    ))->toThrow(UnprocessableEntityHttpException::class);

    // OnHold with reason succeeds
    $complaint = $trackingService->transitionStatus(
        $complaint,
        ComplaintStatus::OnHold,
        $officer,
        reason: 'Menunggu suku cadang lampu LED.',
    );
    expect($complaint->status)->toBe(ComplaintStatus::OnHold);
});

it('exposes public categories, tracking list, map locations, and summary endpoints', function (): void {
    $category = ComplaintCategory::query()->firstOrFail();

    app(ComplaintService::class)->create([
        'category_id' => $category->id,
        'title' => 'Genangan Air di Jalan Protokol',
        'description' => 'Drainase tersumbat menyebabkan air meluap ke badan jalan utama.',
        'latitude' => -5.1582,
        'longitude' => 119.4472,
        'address_text' => 'Jl. Boulevard, Panakkukang, Makassar',
    ], null, ComplaintChannel::Web);

    $this->getJson('/api/v1/categories')->assertOk()->assertJsonStructure(['data']);
    $this->getJson('/api/v1/tracking?q=Boulevard')
        ->assertOk()
        ->assertJsonCount(1, 'data');
    $this->getJson('/api/v1/locations/map?q=Boulevard')
        ->assertOk()
        ->assertJsonCount(1, 'data');
    $this->getJson('/api/v1/reports/summary')->assertOk()->assertJsonStructure([
        'data' => ['total', 'resolved', 'in_progress'],
    ]);
});

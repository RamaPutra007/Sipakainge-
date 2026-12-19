<?php

declare(strict_types=1);

namespace App\Services\Complaint;

use App\Enums\ComplaintChannel;
use App\Enums\ComplaintStatus;
use App\Enums\ComplaintUrgency;
use App\Models\AuditLog;
use App\Models\Complaint;
use App\Models\ComplaintCategory;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ComplaintService
{
    /**
     * Create a new complaint from any channel (authenticated or anonymous).
     *
     * @param  array{
     *     category_id: int,
     *     title: string,
     *     description: string,
     *     urgency?: string|null,
     *     is_anonymous?: bool,
     *     latitude: float,
     *     longitude: float,
     *     address_text: string,
     *     region_id?: int|null
     * }  $data
     * @return array{complaint: Complaint, tracking_code: string|null}
     */
    public function create(array $data, ?User $actor, ComplaintChannel $channel): array
    {
        $isAnonymous = (bool) ($data['is_anonymous'] ?? ($actor === null));

        /** @var ComplaintCategory $category */
        $category = ComplaintCategory::query()->findOrFail($data['category_id']);

        $urgency = isset($data['urgency'])
            ? ComplaintUrgency::from($data['urgency'])
            : $category->default_urgency;

        $plainTrackingCode = $isAnonymous
            ? 'TRK-'.strtoupper(Str::random(16))
            : null;

        /** @var Complaint $complaint */
        $complaint = DB::transaction(function () use (
            $data,
            $actor,
            $channel,
            $isAnonymous,
            $category,
            $urgency,
            $plainTrackingCode,
        ): Complaint {
            $now = now();

            $complaint = Complaint::query()->create([
                'ticket_number' => $this->generateTicketNumber(),
                'user_id' => $isAnonymous ? null : $actor?->id,
                'category_id' => $category->id,
                'department_id' => $category->department_id,
                'title' => $data['title'],
                'description' => $data['description'],
                'status' => ComplaintStatus::Pending,
                'urgency' => $urgency,
                'channel' => $channel,
                'is_anonymous' => $isAnonymous,
                'tracking_code_hash' => $plainTrackingCode !== null
                    ? hash('sha256', $plainTrackingCode)
                    : null,
                'submitted_at' => $now,
            ]);

            $complaint->location()->create([
                'region_id' => $data['region_id'] ?? null,
                'latitude' => $data['latitude'],
                'longitude' => $data['longitude'],
                'public_latitude' => $isAnonymous ? round((float) $data['latitude'], 3) : $data['latitude'],
                'public_longitude' => $isAnonymous ? round((float) $data['longitude'], 3) : $data['longitude'],
                'address_text' => $data['address_text'],
            ]);

            $complaint->histories()->create([
                'actor_user_id' => $isAnonymous ? null : $actor?->id,
                'from_status' => null,
                'to_status' => ComplaintStatus::Pending,
                'actor_label' => 'Sistem ('.$channel->value.')',
                'visibility' => 'public',
                'note' => $isAnonymous
                    ? 'Laporan diterima secara anonim dan masuk antrean verifikasi.'
                    : 'Laporan diterima dan masuk antrean verifikasi.',
                'created_at' => $now,
            ]);

            AuditLog::query()->create([
                'actor_user_id' => $isAnonymous ? null : $actor?->id,
                'action' => 'complaints.created',
                'auditable_type' => Complaint::class,
                'auditable_id' => $complaint->id,
                'metadata' => [
                    'ticket_number' => $complaint->ticket_number,
                    'channel' => $channel->value,
                    'is_anonymous' => $isAnonymous,
                ],
                'created_at' => $now,
            ]);

            return $complaint->load(['category', 'department', 'location', 'histories']);
        });

        return [
            'complaint' => $complaint,
            'tracking_code' => $plainTrackingCode,
        ];
    }

    private function generateTicketNumber(): string
    {
        $prefix = 'LPR-'.now()->format('Ym').'-';

        do {
            $suffix = str_pad((string) random_int(1, 999999), 6, '0', STR_PAD_LEFT);
            $ticket = $prefix.$suffix;
        } while (Complaint::query()->where('ticket_number', $ticket)->exists());

        return $ticket;
    }
}

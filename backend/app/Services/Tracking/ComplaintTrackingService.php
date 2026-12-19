<?php

declare(strict_types=1);

namespace App\Services\Tracking;

use App\Enums\ComplaintStatus;
use App\Models\AuditLog;
use App\Models\Complaint;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

class ComplaintTrackingService
{
    /**
     * Transition a complaint to a new status with validation, history, and audit logging.
     */
    public function transitionStatus(
        Complaint $complaint,
        ComplaintStatus $toStatus,
        User $actor,
        ?string $note = null,
        ?string $reason = null,
        ?Carbon $estimatedFollowUpAt = null,
        string $visibility = 'public',
    ): Complaint {
        $fromStatus = $complaint->status;

        if (! $fromStatus->canTransitionTo($toStatus)) {
            throw new ConflictHttpException(
                "Transisi status dari {$fromStatus->value} ke {$toStatus->value} tidak diizinkan."
            );
        }

        if (in_array($toStatus, [ComplaintStatus::OnHold, ComplaintStatus::Rejected], true) && trim((string) $reason) === '') {
            throw new UnprocessableEntityHttpException(
                "Alasan wajib diisi untuk status {$toStatus->value}."
            );
        }

        return DB::transaction(function () use (
            $complaint,
            $fromStatus,
            $toStatus,
            $actor,
            $note,
            $reason,
            $estimatedFollowUpAt,
            $visibility,
        ): Complaint {
            $now = now();

            $updates = ['status' => $toStatus];

            if ($toStatus === ComplaintStatus::Verified && $complaint->verified_at === null) {
                $updates['verified_at'] = $now;
            }

            if ($toStatus === ComplaintStatus::Resolved) {
                $updates['resolved_at'] = $now;
            }

            $complaint->update($updates);

            $actorLabel = $actor->department !== null
                ? 'Petugas '.$actor->department->name
                : 'Staf Laporin+';

            $complaint->histories()->create([
                'actor_user_id' => $actor->id,
                'from_status' => $fromStatus,
                'to_status' => $toStatus,
                'actor_label' => $actorLabel,
                'visibility' => $visibility,
                'note' => $note,
                'reason' => $reason,
                'estimated_follow_up_at' => $estimatedFollowUpAt,
                'created_at' => $now,
            ]);

            AuditLog::query()->create([
                'actor_user_id' => $actor->id,
                'action' => 'complaints.status_updated',
                'auditable_type' => Complaint::class,
                'auditable_id' => $complaint->id,
                'metadata' => [
                    'from_status' => $fromStatus->value,
                    'to_status' => $toStatus->value,
                ],
                'created_at' => $now,
            ]);

            return $complaint->fresh(['category', 'department', 'location', 'histories']);
        });
    }
}

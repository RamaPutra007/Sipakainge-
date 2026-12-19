<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Complaint;
use App\Models\ComplaintAttachment;
use App\Models\ComplaintHistory;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Complaint
 */
class ComplaintResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $includeInternalHistory = (bool) $request->attributes->get('include_internal_history', false);

        return [
            'id' => $this->id,
            'ticket_number' => $this->ticket_number,
            'title' => $this->title,
            'description' => $this->description,
            'status' => $this->status->value,
            'urgency' => $this->urgency->value,
            'channel' => $this->channel->value,
            'is_anonymous' => $this->is_anonymous,
            'is_overdue' => $this->is_overdue,
            'sla_due_at' => $this->sla_due_at?->toIso8601String(),
            'submitted_at' => $this->submitted_at->toIso8601String(),
            'verified_at' => $this->verified_at?->toIso8601String(),
            'resolved_at' => $this->resolved_at?->toIso8601String(),
            'rating' => $this->rating,
            'rating_feedback' => $this->rating_feedback,
            'duplicate_of_id' => $this->duplicate_of_id,
            'category' => $this->whenLoaded('category', fn (): array => [
                'id' => $this->category->id,
                'name' => $this->category->name,
                'slug' => $this->category->slug,
                'icon' => $this->category->icon,
            ]),
            'department' => $this->whenLoaded('department', fn (): ?array => $this->department ? [
                'id' => $this->department->id,
                'name' => $this->department->name,
                'code' => $this->department->code,
            ] : null),
            'assigned_officer' => $this->whenLoaded('assignedOfficer', fn (): ?array => $this->assignedOfficer ? [
                'id' => $this->assignedOfficer->id,
                'name' => $this->assignedOfficer->name,
            ] : null),
            'location' => $this->whenLoaded('location', fn (): ?array => $this->location ? [
                'id' => $this->location->id,
                'latitude' => $this->is_anonymous
                    ? ($this->location->public_latitude ?? $this->location->latitude)
                    : $this->location->latitude,
                'longitude' => $this->is_anonymous
                    ? ($this->location->public_longitude ?? $this->location->longitude)
                    : $this->location->longitude,
                'address_text' => $this->location->address_text,
            ] : null),
            'histories' => $this->whenLoaded('histories', function () use ($includeInternalHistory): array {
                return $this->histories
                    ->filter(fn (ComplaintHistory $h): bool => $includeInternalHistory || $h->visibility === 'public')
                    ->values()
                    ->map(fn (ComplaintHistory $h): array => [
                        'id' => $h->id,
                        'from_status' => $h->from_status?->value,
                        'to_status' => $h->to_status->value,
                        'actor_label' => $h->actor_label,
                        'visibility' => $h->visibility,
                        'note' => $h->note,
                        'reason' => $h->reason,
                        'estimated_follow_up_at' => $h->estimated_follow_up_at?->toIso8601String(),
                        'created_at' => $h->created_at->toIso8601String(),
                    ])
                    ->all();
            }),
            'attachments' => $this->whenLoaded('attachments', function (): array {
                return $this->attachments
                    ->map(fn (ComplaintAttachment $a): array => [
                        'id' => $a->id,
                        'type' => $a->type->value,
                        'url' => str_starts_with($a->path, '/') || str_starts_with($a->path, 'http')
                            ? $a->path
                            : '/storage/'.ltrim($a->path, '/'),
                        'caption' => $a->caption,
                    ])
                    ->all();
            }),
            // Never serialize reporter identity for anonymous complaints.
            'reporter' => $this->is_anonymous
                ? null
                : $this->whenLoaded('reporter', fn (): ?array => $this->reporter ? [
                    'id' => $this->reporter->id,
                    'name' => $this->reporter->name,
                ] : null),
        ];
    }
}

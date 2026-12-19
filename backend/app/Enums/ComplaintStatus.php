<?php

declare(strict_types=1);

namespace App\Enums;

enum ComplaintStatus: string
{
    case Pending = 'pending';
    case Verified = 'verified';
    case InProgress = 'in_progress';
    case OnHold = 'on_hold';
    case Resolved = 'resolved';
    case Rejected = 'rejected';

    /**
     * Determine whether transitioning from this status to the target status is allowed.
     */
    public function canTransitionTo(self $target): bool
    {
        return match ($this) {
            self::Pending => in_array($target, [self::Verified, self::Rejected], true),
            self::Verified => in_array($target, [self::InProgress, self::OnHold, self::Rejected], true),
            self::InProgress => in_array($target, [self::OnHold, self::Resolved], true),
            self::OnHold => in_array($target, [self::InProgress, self::Rejected], true),
            self::Resolved => $target === self::InProgress,
            self::Rejected => false,
        };
    }
}

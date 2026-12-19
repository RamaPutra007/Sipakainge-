import {
    AlertTriangle,
    ArrowDown,
    ArrowUp,
    BadgeCheck,
    CheckCircle2,
    Clock,
    Loader2,
    Minus,
    PauseCircle,
    XCircle,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
    COMPLAINT_STATUS_META,
    COMPLAINT_URGENCY_META,
} from '@/lib/complaint-constants';
import { cn } from '@/lib/utils';
import type { ComplaintStatus, ComplaintUrgency } from '@/types';

const STATUS_ICONS: Record<ComplaintStatus, LucideIcon> = {
    pending: Clock,
    verified: BadgeCheck,
    in_progress: Loader2,
    on_hold: PauseCircle,
    resolved: CheckCircle2,
    rejected: XCircle,
};

const URGENCY_ICONS: Record<ComplaintUrgency, LucideIcon> = {
    low: ArrowDown,
    medium: Minus,
    high: ArrowUp,
    critical: AlertTriangle,
};

type ComplaintBadgeProps =
    | {
          type: 'status';
          value: ComplaintStatus;
          className?: string;
      }
    | {
          type: 'urgency';
          value: ComplaintUrgency;
          className?: string;
      };

export function ComplaintBadge({
    type,
    value,
    className,
}: ComplaintBadgeProps) {
    if (type === 'status') {
        const meta = COMPLAINT_STATUS_META[value];
        const Icon = STATUS_ICONS[value];

        return (
            <Badge
                variant="outline"
                className={cn(
                    'rounded-full px-2.5 py-0.5 text-xs font-semibold',
                    meta.badgeClassName,
                    className,
                )}
            >
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{meta.label}</span>
            </Badge>
        );
    }

    const meta = COMPLAINT_URGENCY_META[value];
    const Icon = URGENCY_ICONS[value];

    return (
        <Badge
            variant="outline"
            className={cn(
                'rounded-full px-2.5 py-0.5 text-xs font-medium',
                meta.badgeClassName,
                className,
            )}
        >
            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{meta.label}</span>
        </Badge>
    );
}

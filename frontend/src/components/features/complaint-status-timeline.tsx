import { AlertTriangle, Lock } from 'lucide-react';
import { ComplaintBadge } from '@/components/features/complaint-badge';
import {
    COMPLAINT_STATUS_META,
    formatIndonesianDateTime,
} from '@/lib/complaint-constants';
import { cn } from '@/lib/utils';
import type { ComplaintHistoryItem } from '@/types';

type ComplaintStatusTimelineProps = {
    histories: ComplaintHistoryItem[];
    variant?: 'public' | 'staff';
    className?: string;
};

export function ComplaintStatusTimeline({
    histories,
    variant = 'public',
    className,
}: ComplaintStatusTimelineProps) {
    const visibleItems =
        variant === 'staff'
            ? histories
            : histories.filter((item) => item.visibility === 'public');

    if (visibleItems.length === 0) {
        return (
            <p className="text-sm text-muted-foreground">
                Belum ada riwayat pembaruan status.
            </p>
        );
    }

    return (
        <ol
            className={cn('relative space-y-6 border-l-2 border-border pl-6', className)}
            aria-label="Timeline penanganan laporan"
        >
            {visibleItems.map((item, index) => {
                const statusMeta = COMPLAINT_STATUS_META[item.to_status];
                const isLatest = index === 0;

                return (
                    <li key={item.id} className="relative">
                        <span
                            className={cn(
                                'absolute -left-[31px] top-1 flex size-4 items-center justify-center rounded-full border-2 border-background',
                                isLatest ? 'ring-4 ring-primary/15' : '',
                            )}
                            style={{ backgroundColor: statusMeta.dotColor }}
                            aria-hidden="true"
                        />

                        <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <ComplaintBadge
                                        type="status"
                                        value={item.to_status}
                                    />
                                    <span className="text-xs font-medium text-foreground">
                                        {item.actor_label}
                                    </span>
                                    {variant === 'staff' &&
                                        item.visibility === 'internal' && (
                                            <span className="inline-flex items-center gap-1 rounded bg-surface-container px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                                                <Lock
                                                    className="size-3"
                                                    aria-hidden="true"
                                                />
                                                Catatan Internal
                                            </span>
                                        )}
                                </div>
                                <time
                                    dateTime={item.created_at}
                                    className="text-xs text-muted-foreground"
                                >
                                    {formatIndonesianDateTime(item.created_at)}
                                </time>
                            </div>

                            {item.note && (
                                <p className="text-sm leading-relaxed text-foreground">
                                    {item.note}
                                </p>
                            )}

                            {item.reason && (
                                <div className="rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-950">
                                    <div className="flex items-start gap-2">
                                        <AlertTriangle
                                            className="mt-0.5 size-3.5 shrink-0 text-amber-700"
                                            aria-hidden="true"
                                        />
                                        <div className="space-y-0.5">
                                            <p className="font-semibold">
                                                Alasan: {item.reason}
                                            </p>
                                            {item.estimated_follow_up_at && (
                                                <p className="text-amber-800">
                                                    Perkiraan tindak lanjut:{' '}
                                                    {formatIndonesianDateTime(
                                                        item.estimated_follow_up_at,
                                                    )}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}

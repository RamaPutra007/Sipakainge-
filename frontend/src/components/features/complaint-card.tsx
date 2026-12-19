import { Calendar, Folder, MapPin, Shield, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ComplaintBadge } from '@/components/features/complaint-badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
    COMPLAINT_CHANNEL_LABELS,
    formatIndonesianDateTime,
} from '@/lib/complaint-constants';
import { cn } from '@/lib/utils';
import type { Complaint } from '@/types';

type ComplaintCardProps = {
    complaint: Complaint;
    href?: string;
    className?: string;
};

export function ComplaintCard({
    complaint,
    href,
    className,
}: ComplaintCardProps) {
    const firstPhoto = complaint.attachments?.[0];

    const content = (
        <Card
            className={cn(
                'overflow-hidden border-border bg-card transition-shadow hover:shadow-md',
                href && 'cursor-pointer',
                className,
            )}
        >
            {firstPhoto && (
                <div className="h-40 w-full overflow-hidden border-b border-border bg-surface-dim">
                    <img
                        src={firstPhoto.url}
                        alt={firstPhoto.caption ?? complaint.title}
                        className="h-full w-full object-cover"
                    />
                </div>
            )}
            <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-primary">
                            {complaint.ticket_number}
                        </span>
                        {complaint.is_anonymous ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                <Shield className="size-3" aria-hidden="true" />
                                Anonim
                            </span>
                        ) : (
                            complaint.reporter?.name && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                                    <User className="size-3" aria-hidden="true" />
                                    {complaint.reporter.name}
                                </span>
                            )
                        )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <ComplaintBadge type="status" value={complaint.status} />
                        <ComplaintBadge
                            type="urgency"
                            value={complaint.urgency}
                        />
                    </div>
                </div>
                <h3 className="mt-2 font-display text-base font-semibold leading-snug text-foreground line-clamp-2">
                    {complaint.title}
                </h3>
            </CardHeader>
            <CardContent className="space-y-2 pt-0 text-xs text-muted-foreground">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                    {complaint.category && (
                        <span className="inline-flex items-center gap-1.5">
                            <Folder className="size-3.5 shrink-0" aria-hidden="true" />
                            <span>{complaint.category.name}</span>
                        </span>
                    )}
                    {complaint.location && (
                        <span className="inline-flex items-center gap-1.5">
                            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                            <span className="line-clamp-1">
                                {complaint.location.address_text}
                            </span>
                        </span>
                    )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
                    <span className="inline-flex items-center gap-1.5">
                        <Calendar className="size-3.5 shrink-0" aria-hidden="true" />
                        <span>
                            {formatIndonesianDateTime(complaint.submitted_at)}
                        </span>
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground">
                        Kanal: {COMPLAINT_CHANNEL_LABELS[complaint.channel]}
                    </span>
                </div>
            </CardContent>
        </Card>
    );

    if (href) {
        return (
            <Link
                to={href}
                className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
                {content}
            </Link>
        );
    }

    return content;
}

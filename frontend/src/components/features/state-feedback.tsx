import { AlertCircle, FileSearch, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type LoadingStateProps = {
    rows?: number;
    className?: string;
};

export function LoadingState({ rows = 3, className }: LoadingStateProps) {
    return (
        <div
            className={cn('space-y-3', className)}
            role="status"
            aria-label="Memuat data"
        >
            {Array.from({ length: rows }).map((_, index) => (
                <div
                    key={index}
                    className="rounded-xl border border-border bg-card p-4 space-y-3"
                >
                    <div className="flex items-center justify-between gap-4">
                        <Skeleton className="h-4 w-28" />
                        <Skeleton className="h-5 w-20 rounded-full" />
                    </div>
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                </div>
            ))}
        </div>
    );
}

type EmptyStateProps = {
    icon?: ReactNode;
    title: string;
    description: string;
    action?: ReactNode;
    className?: string;
};

export function EmptyState({
    icon,
    title,
    description,
    action,
    className,
}: EmptyStateProps) {
    return (
        <div
            className={cn(
                'flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-dim px-6 py-12 text-center',
                className,
            )}
        >
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-surface-container text-muted-foreground">
                {icon ?? <FileSearch className="size-6" aria-hidden="true" />}
            </div>
            <h3 className="font-display text-base font-semibold text-foreground">
                {title}
            </h3>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
                {description}
            </p>
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}

type ErrorStateProps = {
    title?: string;
    description?: string;
    onRetry?: () => void;
    className?: string;
};

export function ErrorState({
    title = 'Gagal memuat data',
    description = 'Terjadi kendala saat mengambil data. Silakan coba beberapa saat lagi.',
    onRetry,
    className,
}: ErrorStateProps) {
    return (
        <div
            className={cn(
                'flex flex-col items-center justify-center rounded-xl border border-destructive/30 bg-red-50/50 px-6 py-10 text-center',
                className,
            )}
            role="alert"
        >
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-red-100 text-destructive">
                <AlertCircle className="size-6" aria-hidden="true" />
            </div>
            <h3 className="font-display text-base font-semibold text-foreground">
                {title}
            </h3>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
                {description}
            </p>
            {onRetry && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onRetry}
                    className="mt-4 gap-2"
                >
                    <RefreshCw className="size-4" aria-hidden="true" />
                    <span>Coba Lagi</span>
                </Button>
            )}
        </div>
    );
}

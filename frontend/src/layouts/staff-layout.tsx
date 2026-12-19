import {
    BarChart3,
    ClipboardList,
    LogOut,
    Menu,
    Settings,
    ShieldAlert,
    ShieldCheck,
    Users,
} from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/auth-context';
import type { RoleName } from '@/types';

type StaffLayoutProps = PropsWithChildren<{
    role: Exclude<RoleName, 'citizen'>;
    userName?: string;
}>;

const ROLE_LABELS: Record<Exclude<RoleName, 'citizen'>, string> = {
    officer: 'Petugas Lapangan',
    admin: 'Admin Pengaduan',
    super_admin: 'Super Admin',
};

const STAFF_NAV_ITEMS = [
    {
        label: 'Dashboard Petugas',
        href: '/officer',
        icon: ClipboardList,
        roles: ['officer', 'admin', 'super_admin'] as RoleName[],
    },
    {
        label: 'Dashboard Admin',
        href: '/admin',
        icon: BarChart3,
        roles: ['admin', 'super_admin'] as RoleName[],
    },
    {
        label: 'Super Admin & Sistem',
        href: '/superadmin',
        icon: Settings,
        roles: ['super_admin'] as RoleName[],
    },
];

export default function StaffLayout({
    children,
    role,
    userName,
}: StaffLayoutProps) {
    const { pathname } = useLocation();
    const { user } = useAuth();
    const effectiveRole =
        user?.role && user.role !== 'citizen' ? user.role : role;
    const displayName = user?.name ?? userName ?? 'Staf Laporin+';
    const visibleLinks = STAFF_NAV_ITEMS.filter((item) =>
        item.roles.includes(effectiveRole),
    );

    const sidebarNav = (
        <nav aria-label="Navigasi Staf" className="flex flex-col gap-1">
            {visibleLinks.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;

                return (
                    <Link
                        key={item.href}
                        to={item.href}
                        className={cn(
                            'flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                            active
                                ? 'bg-primary text-primary-foreground'
                                : 'text-foreground hover:bg-surface-container',
                        )}
                    >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                    </Link>
                );
            })}
        </nav>
    );

    const sidebarFooter = (
        <div className="space-y-3 border-t border-border pt-4">
            <div className="px-2">
                <p className="truncate text-xs font-semibold text-foreground">
                    {displayName}
                </p>
                <p className="text-[11px] text-muted-foreground">
                    {ROLE_LABELS[effectiveRole]}
                </p>
            </div>
            <Button
                asChild
                variant="outline"
                size="sm"
                className="w-full justify-start gap-2 text-destructive hover:text-destructive"
            >
                <Link to="/keluar">
                    <LogOut className="size-4" aria-hidden="true" />
                    <span>Keluar</span>
                </Link>
            </Button>
        </div>
    );

    return (
        <div className="flex min-h-screen bg-surface-neutral text-foreground antialiased">
            {/* Desktop Sidebar */}
            <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between overflow-y-auto border-r border-border bg-background lg:flex">
                <div>
                    <div className="flex h-16 items-center border-b border-border px-4">
                        <Link to="/" className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                                <ShieldCheck
                                    className="size-5"
                                    aria-hidden="true"
                                />
                            </div>
                            <div>
                                <span className="block font-display text-lg font-bold leading-none text-primary">
                                    Laporin+
                                </span>
                                <span className="mt-0.5 block text-[11px] font-medium text-muted-foreground">
                                    Portal Staf
                                </span>
                            </div>
                        </Link>
                    </div>

                    <div className="p-3">{sidebarNav}</div>
                </div>

                <div className="p-4">{sidebarFooter}</div>
            </aside>

            {/* Main Area */}
            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur lg:px-8">
                    <div className="flex items-center gap-3">
                        <Sheet>
                            <SheetTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Buka menu staf"
                                    className="size-10 lg:hidden"
                                >
                                    <Menu
                                        className="size-5"
                                        aria-hidden="true"
                                    />
                                </Button>
                            </SheetTrigger>
                            <SheetContent
                                side="left"
                                className="flex w-72 flex-col justify-between p-4"
                            >
                                <div>
                                    <SheetHeader>
                                        <SheetTitle className="flex items-center gap-2 font-display text-primary">
                                            <ShieldCheck
                                                className="size-5"
                                                aria-hidden="true"
                                            />
                                            <span>Portal Staf Laporin+</span>
                                        </SheetTitle>
                                    </SheetHeader>
                                    <div className="mt-6">{sidebarNav}</div>
                                </div>
                                {sidebarFooter}
                            </SheetContent>
                        </Sheet>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                            <Users className="size-3.5" aria-hidden="true" />
                            <span>{ROLE_LABELS[effectiveRole]}</span>
                        </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <ShieldAlert
                            className="size-4 text-primary"
                            aria-hidden="true"
                        />
                        <span className="hidden sm:inline">
                            Identitas pelapor anonim terlindungi
                        </span>
                    </div>
                </header>

                <main className="flex-1 p-4 md:p-8">{children}</main>
            </div>
        </div>
    );
}

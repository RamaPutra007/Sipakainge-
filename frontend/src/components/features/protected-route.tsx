import type { PropsWithChildren } from 'react';
import { Navigate } from 'react-router-dom';
import { LoadingState } from '@/components/features/state-feedback';
import { getDashboardPathForRole, useAuth } from '@/contexts/auth-context';
import type { RoleName } from '@/types';

type ProtectedRouteProps = PropsWithChildren<{
    allowedRoles: RoleName[];
}>;

export function ProtectedRoute({
    allowedRoles,
    children,
}: ProtectedRouteProps) {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="mx-auto max-w-[1200px] px-4 py-12">
                <LoadingState rows={3} />
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/masuk" replace />;
    }

    if (!user.role || !allowedRoles.includes(user.role)) {
        return <Navigate to={getDashboardPathForRole(user.role)} replace />;
    }

    return <>{children}</>;
}

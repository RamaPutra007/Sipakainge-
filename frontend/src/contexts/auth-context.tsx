import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    type PropsWithChildren,
} from 'react';
import { api, AUTH_TOKEN_KEY } from '@/services/api';
import type { RoleName, User } from '@/types';

type AuthContextValue = {
    user: User | null;
    loading: boolean;
    login: (identifier: string, password: string) => Promise<User>;
    logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function getDashboardPathForRole(role?: RoleName): string {
    switch (role) {
        case 'officer':
            return '/officer';
        case 'admin':
            return '/admin';
        case 'super_admin':
            return '/superadmin';
        case 'citizen':
        default:
            return '/dashboard';
    }
}

export function AuthProvider({ children }: PropsWithChildren) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState<boolean>(() =>
        Boolean(sessionStorage.getItem(AUTH_TOKEN_KEY)),
    );

    useEffect(() => {
        const handleUnauthorized = () => {
            sessionStorage.removeItem(AUTH_TOKEN_KEY);
            setUser(null);
            setLoading(false);
        };
        window.addEventListener('auth:unauthorized', handleUnauthorized);

        const token = sessionStorage.getItem(AUTH_TOKEN_KEY);
        if (!token) {
            setLoading(false);
            return () => {
                window.removeEventListener(
                    'auth:unauthorized',
                    handleUnauthorized,
                );
            };
        }

        void api
            .get<{ data: User }>('/auth/me')
            .then((res) => setUser(res.data.data))
            .catch(() => {
                sessionStorage.removeItem(AUTH_TOKEN_KEY);
                setUser(null);
            })
            .finally(() => setLoading(false));

        return () => {
            window.removeEventListener('auth:unauthorized', handleUnauthorized);
        };
    }, []);

    const login = useCallback(
        async (identifier: string, password: string): Promise<User> => {
            const res = await api.post<{
                data: { token: string; user: User };
            }>('/auth/login', { identifier, password });

            sessionStorage.setItem(AUTH_TOKEN_KEY, res.data.data.token);
            setUser(res.data.data.user);
            return res.data.data.user;
        },
        [],
    );

    const logout = useCallback(async (): Promise<void> => {
        try {
            await api.post('/auth/logout');
        } catch {
            // Tetap hapus sesi lokal meski endpoint logout mengembalikan error/expired
        } finally {
            sessionStorage.removeItem(AUTH_TOKEN_KEY);
            setUser(null);
        }
    }, []);

    return (
        <AuthContext.Provider value={{ user, loading, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error('useAuth must be used inside AuthProvider');
    }
    return ctx;
}

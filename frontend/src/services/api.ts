import axios from 'axios';

export const AUTH_TOKEN_KEY = 'laporin_auth_token';

function resolveApiBaseUrl(): string {
    const raw =
        import.meta.env.VITE_API_URL ??
        import.meta.env.VITE_API_BASE_URL ??
        '/api/v1';

    const trimmed = raw.replace(/\/+$/, '');
    return trimmed.endsWith('/v1') ? trimmed : `${trimmed}/v1`;
}

export const api = axios.create({
    baseURL: resolveApiBaseUrl(),
    headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    const token = sessionStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
            sessionStorage.removeItem(AUTH_TOKEN_KEY);
            window.dispatchEvent(new CustomEvent('auth:unauthorized'));
        }
        return Promise.reject(error);
    },
);

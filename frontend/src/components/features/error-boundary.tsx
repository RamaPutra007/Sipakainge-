import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from '@/components/features/state-feedback';

type Props = {
    children: ReactNode;
};

type State = {
    hasError: boolean;
    message: string;
};

export class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        message: '',
    };

    public static getDerivedStateFromError(error: Error): State {
        return {
            hasError: true,
            message: error.message || 'Terjadi kesalahan pada tampilan.',
        };
    }

    public componentDidCatch(error: Error, info: ErrorInfo): void {
        console.error('UI ErrorBoundary caught:', error, info);
    }

    public render(): ReactNode {
        if (this.state.hasError) {
            return (
                <div className="mx-auto max-w-xl px-4 py-16">
                    <ErrorState
                        title="Terjadi kendala saat menampilkan halaman"
                        description={this.state.message}
                        onRetry={() => window.location.reload()}
                    />
                </div>
            );
        }

        return this.props.children;
    }
}

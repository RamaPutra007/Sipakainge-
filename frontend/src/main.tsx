import './styles/app.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from '@/App';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AuthProvider } from '@/contexts/auth-context';

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <AuthProvider>
            <TooltipProvider delayDuration={0}>
                <App />
                <Toaster position="top-center" duration={2500} />
            </TooltipProvider>
        </AuthProvider>
    </StrictMode>,
);

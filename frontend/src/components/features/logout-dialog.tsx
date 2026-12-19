import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/contexts/auth-context';

type LogoutDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

export function LogoutDialog({ open, onOpenChange }: LogoutDialogProps) {
    const { logout } = useAuth();
    const [submitting, setSubmitting] = useState(false);

    async function handleConfirmLogout() {
        setSubmitting(true);
        try {
            await logout();
            onOpenChange(false);
            toast.success('Anda telah keluar dari akun.');
            window.location.replace('/');
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-amber-100 text-secondary sm:mx-0">
                        <LogOut className="size-6" aria-hidden="true" />
                    </div>
                    <DialogTitle className="font-display text-lg">
                        Yakin ingin keluar dari akun Laporin+?
                    </DialogTitle>
                    <DialogDescription>
                        Sesi aktif Anda akan diakhiri dan Anda akan diarahkan
                        kembali ke beranda.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="gap-2 sm:gap-0">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={submitting}
                        onClick={() => onOpenChange(false)}
                        className="min-h-[44px]"
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        disabled={submitting}
                        onClick={() => void handleConfirmLogout()}
                        className="min-h-[44px]"
                    >
                        {submitting ? 'Keluar...' : 'Ya, Keluar'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

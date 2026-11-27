import { useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { xsrfToken } from '@/lib/csrf';
import { confirmation } from '@/routes/password';
import { store as confirmStore } from '@/routes/password/confirm';

const jsonHeaders = () => ({
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'X-XSRF-TOKEN': xsrfToken(),
    'X-Requested-With': 'XMLHttpRequest',
});

/**
 * 🔒 actions (docs/admin.md §4) sit behind Laravel's `password.confirm`. Before running one, ask the server
 * whether the password was confirmed recently; if not, ask for it in a dialog, then run the action.
 *
 *   const secure = useSecureAction();
 *   secure.run(() => router.post(...));   …   {secure.dialog}
 */
export function useSecureAction() {
    const { t } = useTranslation();
    const [pending, setPending] = useState<(() => void) | null>(null);
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string>();
    const [busy, setBusy] = useState(false);

    const run = async (action: () => void) => {
        const response = await fetch(confirmation().url, {
            headers: jsonHeaders(),
        }).catch(() => null);
        const confirmed = response?.ok
            ? ((await response.json()) as { confirmed: boolean }).confirmed
            : false;

        if (confirmed) {
            action();
        } else {
            setPassword('');
            setError(undefined);
            setPending(() => action);
        }
    };

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setBusy(true);
        const response = await fetch(confirmStore().url, {
            method: 'POST',
            headers: jsonHeaders(),
            body: JSON.stringify({ password }),
        }).catch(() => null);
        setBusy(false);

        if (response?.ok) {
            const action = pending;
            setPending(null);
            action?.();
        } else {
            setError(
                response?.status === 422
                    ? t('รหัสผ่านไม่ถูกต้อง')
                    : t('ยืนยันไม่สำเร็จ กรุณาลองใหม่อีกครั้ง'),
            );
        }
    };

    const dialog = (
        <Dialog
            open={pending !== null}
            onOpenChange={(open) => !open && setPending(null)}
        >
            <DialogContent className="force-light sm:max-w-md">
                <form onSubmit={submit} className="space-y-4">
                    <DialogHeader>
                        <DialogTitle>{t('ยืนยันรหัสผ่าน')}</DialogTitle>
                        <DialogDescription>
                            {t(
                                'รายการนี้มีผลต่อความปลอดภัยของระบบ กรุณากรอกรหัสผ่านของท่านอีกครั้ง (มีผล 15 นาที)',
                            )}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2">
                        <Label htmlFor="confirm-password">{t('รหัสผ่าน')}</Label>
                        <PasswordInput
                            id="confirm-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="current-password"
                            autoFocus
                        />
                        <InputError message={error} />
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setPending(null)}
                        >
                            {t('ยกเลิก')}
                        </Button>
                        <Button type="submit" disabled={busy || !password}>
                            {busy && <Spinner />} {t('ยืนยัน')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );

    return { run, dialog };
}

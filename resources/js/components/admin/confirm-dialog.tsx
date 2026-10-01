import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

/**
 * "Are you sure?" for risky actions (delete, deactivate, reset password …).
 */
export function ConfirmDialog({
    open,
    onOpenChange,
    title,
    description,
    confirmLabel,
    destructive = false,
    disabled = false,
    onConfirm,
    children,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: ReactNode;
    confirmLabel?: string;
    destructive?: boolean;
    disabled?: boolean;
    onConfirm: () => void;
    children?: ReactNode;
}) {
    const { t } = useTranslation();

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="force-light sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    {description && (
                        <DialogDescription>{description}</DialogDescription>
                    )}
                </DialogHeader>
                {children}
                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        {t('ยกเลิก')}
                    </Button>
                    <Button
                        variant={destructive ? 'destructive' : 'default'}
                        disabled={disabled}
                        onClick={onConfirm}
                    >
                        {confirmLabel ?? t('ยืนยัน')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

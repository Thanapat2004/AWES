import { router, usePage } from '@inertiajs/react';
import { TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSecureAction } from '@/components/admin/confirm-password';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { destroy } from '@/routes/admin/periods';

type Target = {
    id: number;
    name: string;
    academicYear: string | null;
    evaluationCount: number;
};

/**
 * Deleting a round removes its evaluations too: the admin ticks a confirmation, then the password is
 * asked (password.confirm). This dialog closes first, so the password dialog is not stacked under it.
 */
export function DeletePeriodDialog({
    period,
    onClose,
}: {
    period: Target | null;
    onClose: () => void;
}) {
    const { t } = useTranslation();
    const [sure, setSure] = useState(false);
    const secure = useSecureAction();
    const errors = usePage().props.errors as Record<string, string>;

    const close = () => {
        setSure(false);
        onClose();
    };

    const remove = () => {
        if (!period) {
            return;
        }

        const url = destroy(period.id).url;
        close();
        void secure.run(() => router.delete(url, { data: { confirm: true } }));
    };

    return (
        <>
            <Dialog open={period !== null} onOpenChange={(o) => !o && close()}>
                <DialogContent className="force-light sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {t('ลบรอบ {{name}} · ปีการศึกษา {{year}}?', {
                                name: period?.name,
                                year: period?.academicYear,
                            })}
                        </DialogTitle>
                        <DialogDescription>
                            {t('ลบถาวร ไม่สามารถย้อนกลับได้')}
                        </DialogDescription>
                    </DialogHeader>
                    {period && period.evaluationCount > 0 && (
                        <p className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">
                            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                            {t(
                                'แบบประเมินในรอบนี้ {{n}} รายการ พร้อมคะแนน ผลการประเมิน และไฟล์หลักฐาน จะถูกลบไปด้วย',
                                { n: period.evaluationCount },
                            )}
                        </p>
                    )}
                    <label className="flex items-center gap-2 text-sm">
                        <Checkbox
                            checked={sure}
                            onCheckedChange={(v) => setSure(v === true)}
                        />
                        {t('ยืนยันว่าต้องการลบรอบนี้จริง')}
                    </label>
                    <InputError message={errors.confirm} />
                    <DialogFooter>
                        <Button variant="outline" onClick={close}>
                            {t('ยกเลิก')}
                        </Button>
                        <Button
                            variant="destructive"
                            disabled={!sure}
                            onClick={remove}
                        >
                            {t('ลบรอบถาวร')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            {secure.dialog}
        </>
    );
}

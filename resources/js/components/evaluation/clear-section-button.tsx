import { Eraser } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

type Props = {
    sectionName: string;
    onConfirm: () => void;
};

/** "ล้างข้อมูลส่วนนี้" with a confirmation step. */
export function ClearSectionButton({ sectionName, onConfirm }: Props) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:border-destructive/50 hover:bg-error-container hover:text-destructive"
                >
                    <Eraser className="size-4" /> {t('ล้างข้อมูลส่วนนี้')}
                </button>
            </DialogTrigger>
            <DialogContent className="force-light">
                <DialogHeader>
                    <DialogTitle>
                        {t('ล้างข้อมูล “{{name}}” ?', { name: t(sectionName) })}
                    </DialogTitle>
                    <DialogDescription>
                        {t(
                            'คะแนนและข้อความที่กรอกไว้ในส่วนนี้จะถูกล้างออก ไฟล์หลักฐานที่แนบไว้ยังอยู่ (ลบไฟล์ได้ทีละไฟล์ด้วยปุ่มลบข้างไฟล์)',
                        )}
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">{t('ยกเลิก')}</Button>
                    </DialogClose>
                    <Button
                        variant="destructive"
                        onClick={() => {
                            onConfirm();
                            setOpen(false);
                        }}
                    >
                        {t('ล้างข้อมูล')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

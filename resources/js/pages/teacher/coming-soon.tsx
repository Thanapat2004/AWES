import { Head, Link } from '@inertiajs/react';
import { Construction } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { dashboard } from '@/routes/teacher';

export default function ComingSoon({ title }: { title: string }) {
    const { t } = useTranslation();

    return (
        <>
            <Head title={title} />
            <div className="flex flex-col items-center justify-center gap-4 rounded-xl border bg-card px-6 py-24 text-center">
                <Construction className="size-12 text-muted-foreground" />
                <h1 className="page-title text-2xl font-semibold">{title}</h1>
                <p className="text-muted-foreground">{t('หน้านี้อยู่ระหว่างพัฒนา')}</p>
                <Link
                    href={dashboard()}
                    className="text-sm font-medium text-primary hover:underline"
                >
                    {t('กลับสู่หน้าภาพรวม')}
                </Link>
            </div>
        </>
    );
}

import { Head, Link, router } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { logout } from '@/routes';

export default function NoProfile({
    message = 'ไม่พบข้อมูลครูของบัญชีนี้ กรุณาติดต่อผู้ดูแลระบบ',
}: {
    message?: string;
}) {
    const { t } = useTranslation();

    return (
        <>
            <Head title={t('ไม่มีสิทธิ์เข้าใช้งาน')} />
            <div className="flex flex-col items-center gap-4 text-center">
                <p className="text-muted-foreground">{t(message)}</p>
                <Link
                    href={logout()}
                    as="button"
                    onClick={() => router.flushAll()}
                    className="text-sm font-medium text-primary hover:underline"
                >
                    {t('ออกจากระบบ')}
                </Link>
            </div>
        </>
    );
}

NoProfile.layout = { title: 'ไม่มีสิทธิ์เข้าใช้งาน', description: '' };

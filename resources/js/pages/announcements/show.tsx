import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AnnouncementBody } from '@/components/announcements/announcement-body';
import { Button } from '@/components/ui/button';
import { index } from '@/routes/announcements';
import type { AnnouncementDetail } from '@/types/admin';

export default function AnnouncementShow({
    announcement,
}: {
    announcement: AnnouncementDetail;
}) {
    const { t } = useTranslation();

    return (
        <>
            <Head title={announcement.title} />
            <div className="mx-auto max-w-4xl space-y-4">
                <Button variant="outline" size="sm" asChild>
                    <Link href={index()}>
                        <ArrowLeft /> {t('ประกาศทั้งหมด')}
                    </Link>
                </Button>
                <div className="rounded-xl border bg-card p-6">
                    <AnnouncementBody announcement={announcement} />
                </div>
            </div>
        </>
    );
}

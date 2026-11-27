import { Head, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader, selectClass } from '@/components/admin/page-header';
import { Pagination } from '@/components/admin/pagination';
import { AnnouncementCard } from '@/components/announcements/announcement-card';
import { Input } from '@/components/ui/input';
import { index } from '@/routes/announcements';
import type { AnnouncementCardData, Paginated } from '@/types/admin';

export default function Announcements({
    announcements,
    filters,
    categories,
}: {
    announcements: Paginated<AnnouncementCardData>;
    filters: { search: string | null; category: string | null };
    categories: { value: string; label: string }[];
}) {
    const { t } = useTranslation();
    const [search, setSearch] = useState(filters.search ?? '');
    const apply = (next: Partial<typeof filters>) => {
        const query = Object.fromEntries(
            Object.entries({ ...filters, ...next }).filter(([, v]) => v),
        );
        router.get(
            index({ query }).url,
            {},
            { preserveState: true, replace: true },
        );
    };

    return (
        <>
            <Head title={t('ประกาศ')} />
            <PageHeader
                title={t('ประกาศ')}
                description={t('ข่าวสารและประกาศจากโรงเรียน')}
            />

            <div className="mb-4 flex flex-wrap gap-2">
                <form
                    className="relative min-w-56 flex-1"
                    onSubmit={(e) => {
                        e.preventDefault();
                        apply({ search: search || null });
                    }}
                >
                    <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t('ค้นหาประกาศ แล้วกดปุ่ม Enter')}
                        className="pl-9"
                        aria-label={t('ค้นหาประกาศ')}
                    />
                </form>
                <select
                    aria-label={t('หมวด')}
                    className={selectClass}
                    value={filters.category ?? ''}
                    onChange={(e) =>
                        apply({ category: e.target.value || null })
                    }
                >
                    <option value="">{t('ทุกหมวด')}</option>
                    {categories.map((c) => (
                        <option key={c.value} value={c.value}>
                            {c.label}
                        </option>
                    ))}
                </select>
            </div>

            {announcements.data.length === 0 ? (
                <p className="rounded-xl border bg-card p-10 text-center text-muted-foreground">
                    {t('ไม่พบประกาศ')}
                </p>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {announcements.data.map((a) => (
                        <AnnouncementCard key={a.id} announcement={a} />
                    ))}
                </div>
            )}
            <div className="mt-4 overflow-hidden rounded-xl border bg-card empty:hidden">
                {announcements.last_page > 1 && (
                    <Pagination page={announcements} />
                )}
            </div>
        </>
    );
}

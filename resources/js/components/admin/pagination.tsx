import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { Paginated } from '@/types/admin';

/** "แสดง 1–25 จาก 95" + previous / next (keeps the query string — the paginator adds it). */
export function Pagination({ page }: { page: Paginated<unknown> }) {
    const { t } = useTranslation();

    if (page.total === 0) {
        return null;
    }

    const link = (href: string | null, label: string, icon: React.ReactNode) =>
        href ? (
            <Link
                href={href}
                preserveScroll
                className="inline-flex h-9 items-center gap-1 rounded-lg border px-3 text-sm hover:bg-muted"
            >
                {icon}
                {label}
            </Link>
        ) : (
            <span
                className={cn(
                    'inline-flex h-9 items-center gap-1 rounded-lg border px-3 text-sm opacity-40',
                )}
                aria-disabled
            >
                {icon}
                {label}
            </span>
        );

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm text-muted-foreground">
            <span>
                {t(
                    'แสดง {{from}}–{{to}} จาก {{total}} รายการ · หน้า {{page}}/{{last}}',
                    {
                        from: page.from?.toLocaleString('th-TH'),
                        to: page.to?.toLocaleString('th-TH'),
                        total: page.total.toLocaleString('th-TH'),
                        page: page.current_page,
                        last: page.last_page,
                    },
                )}
            </span>
            <span className="flex gap-2">
                {link(
                    page.prev_page_url,
                    t('ก่อนหน้า'),
                    <ChevronLeft className="size-4" />,
                )}
                {link(
                    page.next_page_url,
                    t('ถัดไป'),
                    <ChevronRight className="size-4" />,
                )}
            </span>
        </div>
    );
}

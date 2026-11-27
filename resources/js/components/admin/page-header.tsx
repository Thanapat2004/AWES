import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { dashboard as adminDashboard } from '@/routes/admin';

export function PageHeader({
    title,
    description,
    actions,
    back,
}: {
    title: string;
    description?: ReactNode;
    actions?: ReactNode;
    /** link above the title, e.g. back to the admin overview from a tool page */
    back?: { href: string; label: string };
}) {
    const { t } = useTranslation();

    return (
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
                {back && (
                    <Link
                        href={back.href}
                        className="mb-1 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="size-4" /> {t(back.label)}
                    </Link>
                )}
                <h1 className="page-title text-2xl font-semibold">{title}</h1>
                {description && (
                    <p className="text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            {actions && (
                <div className="flex flex-wrap gap-2 print:hidden">
                    {actions}
                </div>
            )}
        </div>
    );
}

export const ADMIN_OVERVIEW = {
    href: adminDashboard().url,
    label: 'ภาพรวมผู้ดูแลระบบ',
};

export const selectClass =
    'h-9 rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/50';

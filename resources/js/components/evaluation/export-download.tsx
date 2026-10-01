import { FileDown, FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import i18n from '@/i18n';
import { xsrfToken } from '@/lib/csrf';
import { cn } from '@/lib/utils';

export type ExportFormat = 'docx' | 'pdf';

const FORMATS: {
    format: ExportFormat;
    label: string;
    Icon: typeof FileDown;
}[] = [
    { format: 'docx', label: 'Word', Icon: FileDown },
    { format: 'pdf', label: 'PDF', Icon: FileText },
];

/**
 * Download buttons for the official form as Word and PDF (docs/evaluation-export.md). Plain links:
 * the browser saves the file, Inertia is not involved.
 */
export function ExportButtons({
    href,
    label = 'ดาวน์โหลดแบบประเมิน',
    compact = false,
    className,
}: {
    href: (format: ExportFormat) => string;
    label?: string;
    /** Small links for table rows */
    compact?: boolean;
    className?: string;
}) {
    const { t } = useTranslation();

    return (
        <span
            className={cn(
                'inline-flex flex-wrap items-center gap-2 print:hidden',
                className,
            )}
        >
            {!compact && (
                <span className="text-sm text-muted-foreground">
                    {t(label)}
                </span>
            )}
            {FORMATS.map(({ format, label: name, Icon }) => (
                <a
                    key={format}
                    href={href(format)}
                    download
                    aria-label={`${t(label)} (${name})`}
                    className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg border border-primary bg-card font-medium whitespace-nowrap text-primary hover:bg-primary/10',
                        compact ? 'px-2.5 py-1 text-xs' : 'px-4 py-2 text-sm',
                    )}
                >
                    <Icon className={compact ? 'size-3.5' : 'size-4'} /> {name}
                </a>
            ))}
        </span>
    );
}

/**
 * POST the ids and save the returned ZIP. Returns an error message for the page to show, or null.
 */
export async function downloadBatch(
    url: string,
    ids: number[],
    format: ExportFormat,
): Promise<string | null> {
    const response = await fetch(url, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-XSRF-TOKEN': xsrfToken(),
        },
        body: JSON.stringify({ ids, format }),
    });

    if (!response.ok) {
        const body = await response.json().catch(() => null);

        return (
            body?.errors?.ids?.[0] ??
            body?.message ??
            i18n.t('ดาวน์โหลดไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
        );
    }

    const name =
        /filename\*=utf-8''([^;]+)/i.exec(
            response.headers.get('Content-Disposition') ?? '',
        )?.[1] ?? i18n.t('แบบประเมิน.zip');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(await response.blob());
    link.download = decodeURIComponent(name);
    link.click();
    URL.revokeObjectURL(link.href);

    return null;
}

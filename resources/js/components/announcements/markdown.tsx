import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

/**
 * Announcement body. react-markdown never renders raw HTML (it is dropped), so the Markdown is safe to show
 * (docs/admin.md §11 — no dangerouslySetInnerHTML).
 */
export function Markdown({
    children,
    className,
}: {
    children: string;
    className?: string;
}) {
    const { t } = useTranslation();

    return (
        <div
            className={cn(
                'space-y-3 text-sm leading-relaxed break-words',
                '[&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-bold [&_h3]:font-semibold',
                '[&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6',
                '[&_a]:font-medium [&_a]:text-primary [&_a]:underline',
                '[&_blockquote]:border-l-4 [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground',
                '[&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3',
                '[&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:bg-muted [&_th]:px-2 [&_th]:py-1',
                '[&_hr]:my-4',
                className,
            )}
        >
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                skipHtml
                components={{
                    a: ({ href, children: text }) => (
                        <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                        >
                            {text}
                        </a>
                    ),
                    img: ({ alt }) => <span>[{alt || t('รูปภาพ')}]</span>,
                }}
            >
                {children}
            </ReactMarkdown>
        </div>
    );
}

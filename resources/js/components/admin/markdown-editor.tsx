import {
    Bold,
    Heading2,
    Italic,
    Link2,
    List,
    ListOrdered,
    Quote,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Markdown } from '@/components/announcements/markdown';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

type Tool = {
    icon: LucideIcon;
    label: string;
    /** `tr` translates the Thai placeholder text inserted when nothing is selected */
    apply: (selected: string, tr: (key: string) => string) => [string, number?];
};

const wrap =
    (mark: string, placeholder: string) =>
    (s: string, tr: (key: string) => string) =>
        [`${mark}${s || tr(placeholder)}${mark}`] as [string];
const prefixLines =
    (prefix: (i: number) => string, placeholder: string) =>
    (s: string, tr: (key: string) => string) =>
        [
            (s || tr(placeholder))
                .split('\n')
                .map((line, i) => `${prefix(i)}${line}`)
                .join('\n'),
        ] as [string];

const TOOLS: Tool[] = [
    { icon: Bold, label: 'ตัวหนา', apply: wrap('**', 'ข้อความตัวหนา') },
    { icon: Italic, label: 'ตัวเอียง', apply: wrap('_', 'ข้อความตัวเอียง') },
    { icon: Heading2, label: 'หัวข้อ', apply: prefixLines(() => '## ', 'หัวข้อ') },
    {
        icon: List,
        label: 'รายการแบบจุด',
        apply: prefixLines(() => '- ', 'ข้อความรายการ'),
    },
    {
        icon: ListOrdered,
        label: 'รายการตัวเลข',
        apply: prefixLines((i) => `${i + 1}. `, 'ข้อความรายการ'),
    },
    {
        icon: Quote,
        label: 'ข้อความอ้างอิง',
        apply: prefixLines(() => '> ', 'ข้อความ'),
    },
    {
        icon: Link2,
        label: 'ลิงก์',
        apply: (s, tr) => ['[' + (s || tr('ข้อความลิงก์')) + '](https://)'],
    },
];

/**
 * "เขียน / ตัวอย่าง" Markdown editor — the toolbar only inserts syntax, the text stays plain Markdown.
 */
export function MarkdownEditor({
    value,
    onChange,
    invalid,
}: {
    value: string;
    onChange: (value: string) => void;
    invalid?: boolean;
}) {
    const { t } = useTranslation();
    const [tab, setTab] = useState<'write' | 'preview'>('write');
    const ref = useRef<HTMLTextAreaElement>(null);

    const apply = (tool: Tool) => {
        const el = ref.current;

        if (!el) {
            return;
        }

        const { selectionStart: start, selectionEnd: end } = el;
        const [text] = tool.apply(value.slice(start, end), (key) => t(key));
        onChange(value.slice(0, start) + text + value.slice(end));
        requestAnimationFrame(() => {
            el.focus();
            el.setSelectionRange(start, start + text.length);
        });
    };

    return (
        <div
            className={cn(
                'overflow-hidden rounded-lg border',
                invalid && 'border-destructive',
            )}
        >
            <div className="flex flex-wrap items-center gap-1 border-b bg-muted/50 px-2 py-1">
                <div
                    role="tablist"
                    className="mr-2 flex rounded-md bg-background p-0.5 text-sm"
                >
                    {(['write', 'preview'] as const).map((mode) => (
                        <button
                            key={mode}
                            type="button"
                            role="tab"
                            aria-selected={tab === mode}
                            onClick={() => setTab(mode)}
                            className={cn(
                                'rounded px-3 py-1',
                                tab === mode
                                    ? 'bg-primary text-primary-foreground'
                                    : 'hover:bg-muted',
                            )}
                        >
                            {mode === 'write' ? t('เขียน') : t('ตัวอย่าง')}
                        </button>
                    ))}
                </div>
                {tab === 'write' &&
                    TOOLS.map((tool) => (
                        <button
                            key={tool.label}
                            type="button"
                            onClick={() => apply(tool)}
                            title={t(tool.label)}
                            aria-label={t(tool.label)}
                            className="rounded p-1.5 text-muted-foreground hover:bg-background hover:text-foreground"
                        >
                            <tool.icon className="size-4" />
                        </button>
                    ))}
            </div>
            {tab === 'write' ? (
                <Textarea
                    ref={ref}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    rows={12}
                    className="rounded-none border-0 text-sm shadow-none focus-visible:ring-0"
                    placeholder={t(
                        'เขียนเนื้อหาประกาศ (รองรับ Markdown เช่น **ตัวหนา**, - รายการ, [ลิงก์](https://…))',
                    )}
                />
            ) : (
                <div className="min-h-64 p-4">
                    {value.trim() ? (
                        <Markdown>{value}</Markdown>
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            {t('ยังไม่มีเนื้อหา')}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}

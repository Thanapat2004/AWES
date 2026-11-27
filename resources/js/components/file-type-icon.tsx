import { cn } from '@/lib/utils';

/**
 * File icon for uploads and attachments: a page with a picture of its content and a coloured badge with
 * the type (TXT · DOC · PDF · MD · XLS · CSV · ZIP · TAR · PPT · PPTX · JSON · CSS · CODE · PNG · JPG · IMG ·
 * VIDEO). Pass `preview` (an image URL) to show the real picture inside the page instead of the drawing.
 */
type Art =
    | 'lines'
    | 'markdown'
    | 'sheet'
    | 'csv'
    | 'zip'
    | 'slide'
    | 'json'
    | 'css'
    | 'code'
    | 'image'
    | 'video';

type Kind = { label: string; color: string; art: Art };

const KINDS: Record<string, Kind> = {
    txt: { label: 'TXT', color: '#5b6170', art: 'lines' },
    doc: { label: 'DOC', color: '#2563eb', art: 'lines' },
    pdf: { label: 'PDF', color: '#e5132e', art: 'lines' },
    md: { label: 'MD', color: '#3f3f46', art: 'markdown' },
    mdx: { label: 'MDX', color: '#3f3f46', art: 'markdown' },
    xls: { label: 'XLS', color: '#0b8a4a', art: 'sheet' },
    csv: { label: 'CSV', color: '#0b6b55', art: 'csv' },
    zip: { label: 'ZIP', color: '#9b1bf5', art: 'zip' },
    tar: { label: 'TAR', color: '#c2780a', art: 'zip' },
    ppt: { label: 'PPT', color: '#f25a0a', art: 'slide' },
    pptx: { label: 'PPTX', color: '#f25a0a', art: 'slide' },
    json: { label: 'JSON', color: '#e9a20c', art: 'json' },
    css: { label: 'CSS', color: '#1d4ed8', art: 'css' },
    code: { label: 'CODE', color: '#e5390b', art: 'code' },
    png: { label: 'PNG', color: '#3f3f46', art: 'image' },
    jpg: { label: 'JPG', color: '#0f7a3a', art: 'image' },
    img: { label: 'IMG', color: '#e3128a', art: 'image' },
    video: { label: 'VIDEO', color: '#0f6d2c', art: 'video' },
    file: { label: 'FILE', color: '#5b6170', art: 'lines' },
};

const EXT: Record<string, string> = {
    txt: 'txt',
    rtf: 'txt',
    log: 'txt',
    doc: 'doc',
    docx: 'doc',
    odt: 'doc',
    pdf: 'pdf',
    md: 'md',
    mdx: 'mdx',
    xls: 'xls',
    xlsx: 'xls',
    ods: 'xls',
    csv: 'csv',
    zip: 'zip',
    rar: 'zip',
    '7z': 'zip',
    tar: 'tar',
    gz: 'tar',
    tgz: 'tar',
    ppt: 'ppt',
    pptx: 'pptx',
    odp: 'ppt',
    json: 'json',
    css: 'css',
    scss: 'css',
    js: 'code',
    ts: 'code',
    tsx: 'code',
    jsx: 'code',
    php: 'code',
    py: 'code',
    html: 'code',
    xml: 'code',
    sql: 'code',
    png: 'png',
    jpg: 'jpg',
    jpeg: 'jpg',
    gif: 'img',
    webp: 'img',
    svg: 'img',
    heic: 'img',
    bmp: 'img',
    mp4: 'video',
    mov: 'video',
    avi: 'video',
    mkv: 'video',
    webm: 'video',
};

export function fileKindOf(name: string): Kind {
    const ext = name.split('.').pop()?.toLowerCase() ?? '';

    return KINDS[EXT[ext] ?? 'file'];
}

const LINE = '#d4d4d8';
const SOFT = '#ececee';

export function FileTypeIcon({
    name,
    size = 48,
    preview,
    className,
}: {
    /** file name — the extension picks the drawing and the badge */
    name: string;
    /** width in px (the page is 1.27× as tall) */
    size?: number;
    preview?: string | null;
    className?: string;
}) {
    const kind = fileKindOf(name);
    const height = Math.round(size * 1.27);

    return (
        <span
            className={cn('relative inline-block shrink-0', className)}
            style={{ width: size, height }}
            role="img"
            aria-label={kind.label}
        >
            <svg
                viewBox="0 0 116 148"
                width={size}
                height={height}
                aria-hidden
                className="block"
            >
                <rect
                    x="1.5"
                    y="1.5"
                    width="113"
                    height="145"
                    rx="14"
                    fill="#ffffff"
                    stroke="#dcdce0"
                    strokeWidth="2"
                />
                {!preview && <Drawing art={kind.art} />}
            </svg>
            {preview && (
                <img
                    src={preview}
                    alt=""
                    loading="lazy"
                    className="absolute object-cover"
                    style={{
                        left: size * 0.1,
                        top: size * 0.1,
                        width: size * 0.8,
                        height: height * 0.55,
                        borderRadius: size * 0.06,
                    }}
                />
            )}
            <span
                className="absolute font-bold whitespace-nowrap text-white"
                style={{
                    right: -size * 0.12,
                    bottom: size * 0.12,
                    background: kind.color,
                    fontSize: Math.max(8, size * 0.15),
                    lineHeight: 1,
                    padding: `${Math.max(3, size * 0.06)}px ${Math.max(4, size * 0.09)}px`,
                    borderRadius: Math.max(3, size * 0.06),
                    letterSpacing: '0.02em',
                }}
            >
                {kind.label}
            </span>
        </span>
    );
}

/** Content sketches, drawn in the 116×148 page (badge sits bottom-right, so they stay above it). */
function Drawing({ art }: { art: Art }) {
    const bar = (
        x: number,
        y: number,
        w: number,
        fill = LINE,
        h = 5,
        key?: string,
    ) => (
        <rect key={key} x={x} y={y} width={w} height={h} rx={2.5} fill={fill} />
    );

    switch (art) {
        case 'markdown':
            return (
                <g>
                    <text
                        x="16"
                        y="38"
                        fontSize="22"
                        fontWeight="700"
                        fill="#a1a1aa"
                    >
                        #
                    </text>
                    {bar(38, 28, 48, LINE, 5)}
                    {bar(16, 58, 28)}
                    {bar(16, 72, 60)}
                    {bar(16, 86, 66)}
                    {bar(16, 100, 34)}
                    {bar(16, 112, 28)}
                </g>
            );
        case 'sheet':
            return (
                <g>
                    {[0, 1, 2].map((c) => (
                        <rect
                            key={`h${c}`}
                            x={16 + c * 29}
                            y={16}
                            width={25}
                            height={16}
                            rx={2}
                            fill="#d4d4d8"
                        />
                    ))}
                    {[0, 1, 2, 3].map((r) =>
                        [0, 1, 2].map((c) =>
                            r === 3 && c > 0 ? null : (
                                <rect
                                    key={`${r}${c}`}
                                    x={16 + c * 29}
                                    y={38 + r * 20}
                                    width={25}
                                    height={16}
                                    rx={2}
                                    fill={SOFT}
                                />
                            ),
                        ),
                    )}
                </g>
            );
        case 'csv':
            return (
                <g>
                    {[0, 1, 2].map((c) => (
                        <rect
                            key={`h${c}`}
                            x={16 + c * 29}
                            y={18}
                            width={25}
                            height={11}
                            rx={5.5}
                            fill="#d4d4d8"
                        />
                    ))}
                    {[0, 1, 2, 3].map((r) =>
                        [0, 1, 2].map((c) =>
                            r === 3 && c > 0 ? null : (
                                <rect
                                    key={`${r}${c}`}
                                    x={16 + c * 29}
                                    y={42 + r * 18}
                                    width={25}
                                    height={8}
                                    rx={4}
                                    fill={SOFT}
                                />
                            ),
                        ),
                    )}
                </g>
            );
        case 'zip':
            return (
                <g>
                    {Array.from({ length: 9 }, (_, i) => (
                        <g key={i}>
                            <rect
                                x={50}
                                y={18 + i * 12}
                                width={8}
                                height={10}
                                rx={3}
                                fill={i % 2 ? SOFT : '#c4c4c8'}
                            />
                            <rect
                                x={58}
                                y={18 + i * 12}
                                width={8}
                                height={10}
                                rx={3}
                                fill={i % 2 ? '#c4c4c8' : SOFT}
                            />
                        </g>
                    ))}
                </g>
            );
        case 'slide':
            return (
                <g>
                    <rect
                        x="16"
                        y="16"
                        width="84"
                        height="54"
                        rx="5"
                        fill="#f1f1f3"
                        stroke="#d4d4d8"
                        strokeWidth="2"
                    />
                    <circle cx="58" cy="36" r="10" fill="#f6b48c" />
                    {bar(30, 54, 56)}
                    {bar(16, 84, 50)}
                    {bar(72, 84, 26)}
                    {bar(16, 98, 34)}
                    {bar(16, 112, 42)}
                </g>
            );
        case 'json':
            return (
                <g>
                    <text x="16" y="30" fontSize="13" fill="#a1a1aa">
                        {'{'}
                    </text>
                    {bar(30, 40, 26)}
                    {bar(62, 40, 34)}
                    {bar(30, 54, 34, SOFT)}
                    {bar(72, 54, 16, SOFT)}
                    {bar(30, 68, 24, SOFT)}
                    {bar(62, 68, 34, SOFT)}
                    {bar(30, 82, 26, SOFT)}
                    <text x="16" y="110" fontSize="13" fill="#a1a1aa">
                        {'}'}
                    </text>
                </g>
            );
        case 'css':
            return (
                <g>
                    <text x="16" y="30" fontSize="13" fill="#a1a1aa">
                        {'{'}
                    </text>
                    {bar(30, 40, 26, '#7dd3fc', 6)}
                    {bar(62, 40, 34, '#7dd3fc', 6)}
                    {bar(30, 54, 34, '#7dd3fc', 6)}
                    {bar(72, 54, 16, '#7dd3fc', 6)}
                    {bar(30, 68, 24, '#7dd3fc', 6)}
                    {bar(62, 68, 34, '#7dd3fc', 6)}
                    <text x="16" y="100" fontSize="13" fill="#a1a1aa">
                        {'}'}
                    </text>
                </g>
            );
        case 'code':
            return (
                <g fontSize="11" fill="#a1a1aa">
                    <text x="16" y="30">
                        {'<'}
                    </text>
                    {bar(28, 24, 26, '#6ee7b7', 6)}
                    <text x="58" y="30">
                        {'>'}
                    </text>
                    <text x="26" y="52">
                        {'<'}
                    </text>
                    {bar(38, 46, 20, '#7dd3fc', 6)}
                    <text x="62" y="52">
                        {'>'}
                    </text>
                    <text x="26" y="74">
                        {'</'}
                    </text>
                    {bar(44, 68, 22, '#7dd3fc', 6)}
                    <text x="70" y="74">
                        {'>'}
                    </text>
                    <text x="16" y="96">
                        {'<'}
                    </text>
                    <circle cx="33" cy="93" r="3.5" fill="#6ee7b7" />
                    <text x="40" y="96">
                        {'/>'}
                    </text>
                </g>
            );
        case 'image':
            return (
                <g>
                    <rect
                        x="16"
                        y="16"
                        width="84"
                        height="72"
                        rx="6"
                        fill="#f1f1f3"
                        stroke="#d4d4d8"
                        strokeWidth="2"
                    />
                    <circle cx="58" cy="40" r="11" fill="#f5d98a" />
                    {bar(42, 60, 32)}
                    {bar(26, 72, 64)}
                </g>
            );
        case 'video':
            return (
                <g>
                    <rect
                        x="16"
                        y="16"
                        width="84"
                        height="70"
                        rx="6"
                        fill="#f1f1f3"
                        stroke="#d4d4d8"
                        strokeWidth="2"
                    />
                    <path d="M50 28 L68 40 L50 52 Z" fill="#6ee7a0" />
                    {bar(40, 62, 36)}
                    {bar(26, 74, 64)}
                </g>
            );
        default:
            return (
                <g>
                    {bar(16, 18, 42, '#c4c4c8')}
                    {bar(16, 36, 28)}
                    {bar(52, 36, 28)}
                    {bar(16, 52, 42)}
                    {bar(64, 52, 30)}
                    {bar(16, 68, 30)}
                    {bar(52, 68, 26)}
                    {bar(16, 84, 34)}
                    {bar(56, 84, 42)}
                    {bar(16, 100, 26)}
                </g>
            );
    }
}

import type { SVGProps } from 'react';

/** Screwdriver in lucide's style (24 grid, 2px round strokes) — lucide-react has no screwdriver icon. */
export function Screwdriver(props: SVGProps<SVGSVGElement>) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
            {...props}
        >
            {/* drawn upright (handle with grips, ferrule, shaft, flat tip) and turned 45° — handle top-right */}
            <g transform="rotate(45 12 12)">
                <rect x="8.5" y="1" width="7" height="9.5" rx="2.5" />
                <path d="M11 3.75v4" />
                <path d="M13 3.75v4" />
                <path d="M10.5 10.5h3v2.5h-3z" />
                <path d="M12 13v7" />
                <path d="M11 20h2l-.5 2.5h-1z" />
            </g>
        </svg>
    );
}

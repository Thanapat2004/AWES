import { forwardRef, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

/**
 * Scrollable frame of the chart. The content is scaled with CSS `zoom` (not `transform: scale`, which would keep
 * the unscaled scroll area). `ref` is the frame — used for fullscreen and for fitting to the width.
 */
export const OrgCanvas = forwardRef<
    HTMLDivElement,
    {
        zoom: number;
        contentRef: React.RefObject<HTMLDivElement | null>;
        children: ReactNode;
    }
>(function OrgCanvas({ zoom, contentRef, children }, ref) {
    return (
        <div ref={ref} className="org-canvas-wrap">
            <div ref={contentRef} className="org-canvas" style={{ zoom }}>
                {children}
            </div>
        </div>
    );
});

/**
 * The 5 group columns joined by one horizontal bar from the middle of the first column to the middle of the last.
 * The bar is measured after layout and whenever the columns change size.
 */
export function GroupRow({ children }: { children: ReactNode }) {
    const rowRef = useRef<HTMLDivElement>(null);
    const [bar, setBar] = useState<{ left: number; width: number } | null>(
        null,
    );

    useLayoutEffect(() => {
        const row = rowRef.current;

        if (!row) {
            return;
        }

        const measure = () => {
            const cols = row.querySelectorAll<HTMLElement>('.org-col');

            if (cols.length === 0) {
                return;
            }

            const first = cols[0];
            const last = cols[cols.length - 1];
            const left = first.offsetLeft + first.offsetWidth / 2;
            setBar({
                left,
                width: last.offsetLeft + last.offsetWidth / 2 - left,
            });
        };

        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(row);
        void document.fonts?.ready.then(measure);

        return () => observer.disconnect();
    }, []);

    return (
        <div ref={rowRef} className="relative flex justify-center gap-6">
            {bar && (
                <div
                    className="org-branch-bar"
                    style={{ left: bar.left, width: bar.width }}
                />
            )}
            {children}
        </div>
    );
}

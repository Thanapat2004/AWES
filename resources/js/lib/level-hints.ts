import i18n from '@/i18n';

/** Tooltip text for level buttons: meaning (from config level_hints) + the points it gives. */
export function levelLabels(
    hints: Record<string, string> | undefined,
    points: (level: number) => number,
): Record<string, string> {
    return Object.fromEntries(
        Object.entries(hints ?? {}).map(([level, meaning]) => [
            level,
            i18n.t('ระดับ {{level}}: {{meaning}} · ได้ {{points}} คะแนน', {
                level,
                meaning,
                points: Number(points(Number(level)).toFixed(2)),
            }),
        ]),
    );
}

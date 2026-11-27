import { Maximize, Minus, Plus, Printer, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { GroupCode, OrgGroup } from '@/types/org-chart';
import { useTranslation } from 'react-i18next';

const selectClass =
    'h-10 rounded-lg border bg-card px-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';

/**
 * Search, work-group filter, zoom, expand/collapse all, fullscreen and print.
 */
export function OrgToolbar({
    search,
    onSearch,
    hits,
    groups,
    groupFilter,
    onGroupFilter,
    years,
    year,
    onYear,
    zoom,
    onZoom,
    onFit,
    allExpanded,
    onToggleAll,
    onFullscreen,
}: {
    search: string;
    onSearch: (value: string) => void;
    /** Highlighted cards, null when there is no search */
    hits: number | null;
    groups: OrgGroup[];
    groupFilter: GroupCode | '';
    onGroupFilter: (code: GroupCode | '') => void;
    years: string[];
    year: string;
    onYear: (year: string) => void;
    zoom: number;
    onZoom: (zoom: number) => void;
    onFit: () => void;
    allExpanded: boolean;
    onToggleAll: () => void;
    onFullscreen: () => void;
}) {
    const { t } = useTranslation();

    return (
        <div className="flex flex-wrap items-center gap-2 print:hidden">
            <div className="relative max-w-md min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    type="search"
                    value={search}
                    onChange={(e) => onSearch(e.target.value)}
                    placeholder={t('ค้นหาชื่อครู หรือชื่องาน…')}
                    aria-label={t('ค้นหาชื่อครู หรือชื่องาน')}
                    className="h-10 bg-card pr-24 pl-9"
                />
                {hits !== null && (
                    <span
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground"
                        aria-live="polite"
                    >
                        {hits > 0 ? t('{{n}} ตำแหน่ง', { n: hits }) : t('ไม่พบ')}
                    </span>
                )}
            </div>
            <select
                aria-label={t('กลุ่มงาน')}
                value={groupFilter}
                onChange={(e) =>
                    onGroupFilter(e.target.value as GroupCode | '')
                }
                className={selectClass}
            >
                <option value="">{t('ทุกกลุ่มงาน')}</option>
                {groups.map((group) => (
                    <option key={group.code} value={group.code}>
                        {t(group.name)}
                    </option>
                ))}
            </select>
            {years.length > 1 && (
                <select
                    aria-label={t('ปีการศึกษา')}
                    value={year}
                    onChange={(e) => onYear(e.target.value)}
                    className={selectClass}
                >
                    {years.map((y) => (
                        <option key={y} value={y}>
                            {t('ปีการศึกษา {{year}}', { year: y })}
                        </option>
                    ))}
                </select>
            )}
            <div className="flex items-center overflow-hidden rounded-lg border bg-card">
                <button
                    type="button"
                    className="grid size-10 place-items-center hover:bg-muted"
                    aria-label={t('ย่อ')}
                    onClick={() => onZoom(zoom - 0.1)}
                >
                    <Minus className="size-4" />
                </button>
                <button
                    type="button"
                    className="h-10 min-w-[56px] px-2 text-xs hover:bg-muted"
                    aria-label={t('ขนาดจริง (ดับเบิลคลิก = พอดีหน้าจอ)')}
                    title={t('คลิก = ๑๐๐% · ดับเบิลคลิก = พอดีหน้าจอ')}
                    onClick={() => onZoom(1)}
                    onDoubleClick={onFit}
                >
                    {Math.round(zoom * 100)}%
                </button>
                <button
                    type="button"
                    className="grid size-10 place-items-center hover:bg-muted"
                    aria-label={t('ขยาย')}
                    onClick={() => onZoom(zoom + 0.1)}
                >
                    <Plus className="size-4" />
                </button>
            </div>
            <Button variant="outline" className="h-10" onClick={onToggleAll}>
                {allExpanded ? t('ย่อทุกงาน') : t('ขยายทุกงาน')}
            </Button>
            <Button variant="outline" className="h-10" onClick={onFullscreen}>
                <Maximize className="size-4" /> {t('เต็มหน้าจอ')}
            </Button>
            <Button className="h-10" onClick={() => window.print()}>
                <Printer className="size-4" /> {t('พิมพ์ / PDF')}
            </Button>
        </div>
    );
}

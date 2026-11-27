import { Head, router, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { DepartmentBlock } from '@/components/org-chart/department-block';
import {
    GroupColumn,
    SECTIONS_SHOWN,
} from '@/components/org-chart/group-column';
import { GroupRow, OrgCanvas } from '@/components/org-chart/org-canvas';
import {
    GROUP_COLORS,
    OrgChartContext,
} from '@/components/org-chart/org-context';
import { BoxNode, OrgNode } from '@/components/org-chart/org-node';
import { OrgToolbar } from '@/components/org-chart/org-toolbar';
import { PersonSheet } from '@/components/org-chart/person-sheet';
import { orgChart } from '@/routes/supervisor';
import type { GroupCode, OrgChartProps } from '@/types/org-chart';
import { useTranslation } from 'react-i18next';

const ZOOM_MIN = 0.4;
const ZOOM_MAX = 1.5;
const clampZoom = (z: number) =>
    Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 100) / 100));

/**
 * แผนผังโครงสร้างการบริหาร (docs/org-chart.md): board → director (+ associations, dashed) → 5 work groups →
 * sections, with the 10 กลุ่มสาระ under กลุ่มงานวิชาการ.
 */
export default function OrgChart(props: OrgChartProps) {
    const { people, groups, departments, external, director } = props;
    const { t } = useTranslation();
    const school = usePage().props.brand.line2;
    const [search, setSearch] = useState('');
    const [query, setQuery] = useState('');
    const [groupFilter, setGroupFilter] = useState<GroupCode | ''>('');
    const [expanded, setExpanded] = useState<Set<GroupCode>>(new Set());
    const [zoom, setZoom] = useState(1);
    const [personId, setPersonId] = useState<number | null>(null);
    const [hits, setHits] = useState<number | null>(null);
    const frameRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);

    // search: 150ms debounce
    useEffect(() => {
        const timer = setTimeout(() => setQuery(search.trim()), 150);

        return () => clearTimeout(timer);
    }, [search]);

    const matchedPeople = useMemo(
        () =>
            new Set(
                query === ''
                    ? []
                    : Object.values(people)
                          .filter((p) => p.name.includes(query))
                          .map((p) => p.id),
            ),
        [people, query],
    );

    // open groups whose hidden sections match, so every hit is visible
    useEffect(() => {
        if (query === '') {
            return;
        }

        const toOpen = groups
            .filter((g) =>
                g.sections
                    .slice(SECTIONS_SHOWN)
                    .some(
                        (s) =>
                            s.title.includes(query) ||
                            (s.head !== null && matchedPeople.has(s.head)),
                    ),
            )
            .map((g) => g.code);

        if (toOpen.length > 0) {
            setExpanded((open) => new Set([...open, ...toOpen]));
        }
    }, [query, groups, matchedPeople]);

    // count highlighted cards and scroll to the first one
    useEffect(() => {
        if (query === '') {
            setHits(null);

            return;
        }

        const found = contentRef.current?.querySelectorAll('[data-hit]') ?? [];
        setHits(found.length);
        found[0]?.scrollIntoView({
            block: 'center',
            inline: 'center',
            behavior: 'smooth',
        });
    }, [query, matchedPeople, expanded]);

    const fit = useCallback(() => {
        const frame = frameRef.current;
        const content = contentRef.current;

        if (!frame || !content) {
            return;
        }

        // the content box is already zoomed; divide to get its natural width
        const natural = content.getBoundingClientRect().width / zoom;
        setZoom(clampZoom(Math.min(1, (frame.clientWidth - 8) / natural)));
    }, [zoom]);

    // fit to the width when the page opens
    const fitted = useRef(false);
    useEffect(() => {
        if (fitted.current) {
            return;
        }

        fitted.current = true;
        const run = () => fit();
        if (document.fonts) {
            void document.fonts.ready.then(run);
        } else {
            run();
        }
    }, [fit]);

    // print everything
    useEffect(() => {
        const expandAll = () =>
            flushSync(() => setExpanded(new Set(groups.map((g) => g.code))));
        window.addEventListener('beforeprint', expandAll);

        return () => window.removeEventListener('beforeprint', expandAll);
    }, [groups]);

    const allExpanded = groups.every(
        (g) => g.sections.length <= SECTIONS_SHOWN || expanded.has(g.code),
    );
    const sectionTotal = groups.reduce((n, g) => n + g.sections.length, 0);
    const toggle = (code: GroupCode) =>
        setExpanded((open) => {
            const next = new Set(open);

            if (next.has(code)) {
                next.delete(code);
            } else {
                next.add(code);
            }

            return next;
        });

    return (
        <OrgChartContext.Provider
            value={{ people, query, matchedPeople, openPerson: setPersonId }}
        >
            <Head title={t('แผนผังองค์กร')} />
            <div className="org-print-page min-w-0 space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="page-title text-2xl font-semibold">
                            {t('โครงสร้างการบริหารงาน ปีการศึกษา {{year}}', {
                                year: props.year,
                            })}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {props.orderNo
                                ? t('ตามคำสั่ง{{school}} ที่ {{no}}', {
                                      school,
                                      no: props.orderNo,
                                  })
                                : t('ยังไม่มีคำสั่งแต่งตั้งของปีการศึกษานี้')}{' '}
                            · {t('คลิกที่ชื่อเพื่อดูหน้าที่ที่ได้รับมอบหมาย')}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {[
                            [
                                'บุคลากร',
                                t('{{n}} คน', {
                                    n: Object.keys(people).length,
                                }),
                            ],
                            ['กลุ่มงาน', groups.length],
                            ['กลุ่มสาระ', departments.length],
                            ['งานหลัก', sectionTotal],
                        ].map(([label, value]) => (
                            <div
                                key={label}
                                className="rounded-lg border bg-card px-3 py-1.5 text-center"
                            >
                                <p className="text-lg leading-tight font-bold text-primary">
                                    {value}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    {t(label as string)}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                <OrgToolbar
                    search={search}
                    onSearch={setSearch}
                    hits={hits}
                    groups={groups}
                    groupFilter={groupFilter}
                    onGroupFilter={setGroupFilter}
                    years={props.years}
                    year={props.year}
                    onYear={(year) =>
                        router.get(orgChart({ query: { year } }).url)
                    }
                    zoom={zoom}
                    onZoom={(z) => setZoom(clampZoom(z))}
                    onFit={fit}
                    allExpanded={allExpanded}
                    onToggleAll={() =>
                        setExpanded(
                            allExpanded
                                ? new Set()
                                : new Set(groups.map((g) => g.code)),
                        )
                    }
                    onFullscreen={() =>
                        document.fullscreenElement
                            ? document.exitFullscreen()
                            : frameRef.current?.requestFullscreen?.()
                    }
                />

                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    {groups.map((group) => (
                        <span
                            key={group.code}
                            className="inline-flex items-center gap-1.5"
                        >
                            <i
                                className="inline-block size-3 rounded-sm"
                                style={{
                                    background: GROUP_COLORS[group.code]?.main,
                                }}
                            />
                            {t(group.name)}
                        </span>
                    ))}
                    <span className="inline-flex items-center gap-1.5">
                        <i className="inline-block w-5 border-t-2 border-dashed border-[#a99cc7]" />
                        {t('ความร่วมมือ (ไม่ใช่สายบังคับบัญชา)')}
                    </span>
                </div>

                <OrgCanvas ref={frameRef} contentRef={contentRef} zoom={zoom}>
                    <div className="flex flex-col items-center">
                        <BoxNode
                            title={external.board}
                            sub={school}
                            className="w-[340px]"
                        />
                        <div className="org-vline h-6" />
                        <div className="flex items-center">
                            <BoxNode
                                title={external.associations[0]}
                                dashed
                                className="w-[210px]"
                            />
                            <div className="org-dash w-10" />
                            <OrgNode
                                personId={director}
                                role={'ผู้อำนวยการสถานศึกษา'}
                                sub={school}
                                big
                                color="var(--primary)"
                                className="w-[320px]"
                            />
                            <div className="org-dash w-10" />
                            <BoxNode
                                title={external.associations[1]}
                                dashed
                                className="w-[210px]"
                            />
                        </div>
                        <div className="org-vline h-7" />
                    </div>
                    <GroupRow>
                        {groups.map((group) => (
                            <GroupColumn
                                key={group.code}
                                group={group}
                                expanded={expanded.has(group.code)}
                                onToggle={() => toggle(group.code)}
                                dimmed={
                                    groupFilter !== '' &&
                                    groupFilter !== group.code
                                }
                            >
                                {group.code === 'academic' && (
                                    <DepartmentBlock
                                        departments={departments}
                                    />
                                )}
                            </GroupColumn>
                        ))}
                    </GroupRow>
                </OrgCanvas>
            </div>

            <PersonSheet
                personId={personId}
                year={props.year}
                onClose={() => setPersonId(null)}
            />
        </OrgChartContext.Provider>
    );
}

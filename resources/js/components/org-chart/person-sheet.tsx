import { Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { GROUP_COLORS, useOrgChart } from '@/components/org-chart/org-context';
import { firstNameOf } from '@/components/org-chart/org-node';
import { PersonPhoto } from '@/components/person-photo';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { person as personRoute } from '@/routes/supervisor/org-chart';
import type { OrgDuty } from '@/types/org-chart';
import { useTranslation } from 'react-i18next';

type Loaded = { duties: OrgDuty[]; evaluationUrl: string | null };

/**
 * Side panel of one person: photo, position, กลุ่มสาระ, สังกัดหลัก and every duty of the year grouped by
 * work group. Duties are loaded when the panel opens (not sent with the page).
 */
export function PersonSheet({
    personId,
    year,
    onClose,
}: {
    personId: number | null;
    year: string;
    onClose: () => void;
}) {
    const { t } = useTranslation();
    const { people } = useOrgChart();
    const person = personId !== null ? people[personId] : undefined;
    const [data, setData] = useState<{ id: number; loaded: Loaded } | null>(
        null,
    );
    const [error, setError] = useState<number | null>(null);

    useEffect(() => {
        if (personId === null) {
            return;
        }

        const controller = new AbortController();
        fetch(personRoute(personId, { query: { year } }).url, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then((response) =>
                response.ok ? response.json() : Promise.reject(response),
            )
            .then((loaded: Loaded) => setData({ id: personId, loaded }))
            .catch(() => !controller.signal.aborted && setError(personId));

        return () => controller.abort();
    }, [personId, year]);

    const loaded = data?.id === personId ? data.loaded : null;
    const groups = loaded
        ? Object.entries(
              loaded.duties.reduce<Record<string, OrgDuty[]>>((by, duty) => {
                  (by[duty.group] ??= []).push(duty);

                  return by;
              }, {}),
          )
        : [];

    return (
        <Sheet
            open={person !== undefined}
            onOpenChange={(open) => !open && onClose()}
        >
            <SheetContent
                side="right"
                className="force-light w-full gap-0 overflow-hidden p-0 sm:max-w-[420px] print:hidden"
            >
                {person && (
                    <>
                        <SheetHeader className="flex-row items-center gap-4 border-b p-5">
                            <PersonPhoto
                                src={person.avatarUrl}
                                name={person.name}
                                firstName={firstNameOf(person.name)}
                                size={64}
                            />
                            <div className="min-w-0 flex-1">
                                <SheetTitle className="text-lg leading-tight">
                                    {person.name}
                                </SheetTitle>
                                <SheetDescription>
                                    {person.adminTitle
                                        ? t(person.adminTitle)
                                        : t('ตำแหน่ง{{position}}', {
                                              position: t(person.position),
                                          })}
                                </SheetDescription>
                                <p className="text-xs text-muted-foreground">
                                    {[
                                        person.department &&
                                            t('กลุ่มสาระ{{name}}', {
                                                name: t(person.department),
                                            }),
                                        person.workGroup &&
                                            t('สังกัดหลัก {{name}}', {
                                                name: t(person.workGroup),
                                            }),
                                    ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </p>
                            </div>
                        </SheetHeader>
                        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-sm">
                            {!loaded && error !== personId && (
                                <p className="flex items-center gap-2 text-muted-foreground">
                                    <Spinner /> {t('กำลังโหลดข้อมูลหน้าที่…')}
                                </p>
                            )}
                            {error === personId && (
                                <p className="text-destructive">
                                    {t(
                                        'ไม่สามารถโหลดข้อมูลหน้าที่ได้ กรุณาลองใหม่อีกครั้ง',
                                    )}
                                </p>
                            )}
                            {loaded && (
                                <>
                                    <p className="text-muted-foreground">
                                        {t(
                                            'ได้รับมอบหมาย {{n}} หน้าที่ใน {{groups}} กลุ่มงาน',
                                            {
                                                n: loaded.duties.length,
                                                groups: groups.length,
                                            },
                                        )}
                                    </p>
                                    {groups.map(([group, duties]) => (
                                        <div key={group}>
                                            <p className="mb-1 flex items-center gap-2 font-semibold">
                                                <i
                                                    className="inline-block size-2.5 rounded-sm"
                                                    style={{
                                                        background:
                                                            GROUP_COLORS[
                                                                duties[0]
                                                                    .groupCode
                                                            ]?.main,
                                                    }}
                                                />
                                                {t(group)}
                                            </p>
                                            <ul className="space-y-1">
                                                {duties.map((duty, i) => (
                                                    <li
                                                        key={i}
                                                        className="flex min-w-0 justify-between gap-3 border-b border-accent py-1"
                                                    >
                                                        <span className="min-w-0 leading-snug">
                                                            {duty.sectionCode &&
                                                                `${duty.sectionCode}. `}
                                                            {duty.section ??
                                                                duty.group}
                                                        </span>
                                                        <span
                                                            className={cn(
                                                                'h-fit max-w-[50%] rounded-xl px-2 py-0.5 text-right text-xs break-words',
                                                                duty.isKey
                                                                    ? 'bg-primary text-primary-foreground'
                                                                    : 'bg-muted text-muted-foreground',
                                                            )}
                                                        >
                                                            {duty.roleTitle}
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                    {loaded.duties.length === 0 && (
                                        <p className="text-muted-foreground">
                                            {t('ยังไม่มีข้อมูลหน้าที่')}
                                        </p>
                                    )}
                                    {loaded.evaluationUrl && (
                                        <Link
                                            href={loaded.evaluationUrl}
                                            className="inline-flex rounded-lg border border-primary px-4 py-2 font-medium text-primary hover:bg-primary/10"
                                        >
                                            {t('เปิดแบบประเมิน')}
                                        </Link>
                                    )}
                                </>
                            )}
                        </div>
                    </>
                )}
            </SheetContent>
        </Sheet>
    );
}

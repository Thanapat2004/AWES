import type { SarData, SarTemplate } from '@/types/sar';

type Props = {
    template: SarTemplate;
    data: SarData;
};

const RATINGS = ['ดีมาก', 'ดี', 'พอใช้', 'ควรพัฒนา'] as const;

const hasVal = (v?: string | null) =>
    Boolean(v && v.trim() !== '' && v.trim() !== '-');

/**
 * ตัวแสดงผลรายงาน SAR Infographic ขนาด A4 2 หน้า
 * แสดงเฉพาะข้อมูลที่มีอยู่จริงของบุคลากร — หัวข้อใดไม่มีข้อมูลจะถูกซ่อนอัตโนมัติ
 */
export function SarInfographic({ template, data }: Props) {
    if (template.layoutKey === 'infographic-modern') {
        return <ModernLayout template={template} data={data} />;
    }

    if (template.layoutKey === 'infographic-minimal') {
        return <MinimalLayout template={template} data={data} />;
    }

    return <ClassicLayout template={template} data={data} />;
}

/* ============================================================================
 * 1. CLASSIC INFOGRAPHIC LAYOUT (มาตรฐานโรงเรียน 2 หน้า)
 * ============================================================================ */
function ClassicLayout({ template, data }: Props) {
    const theme = template.themeConfig;
    const cardBorder = '1px solid rgba(0,0,0,0.08)';
    const totalTerm1Hours = sumHours(data.term1Teaching);
    const totalTerm2Hours = sumHours(data.term2Teaching);
    const activeDuties = data.specialDuties.filter((g) => g.tasks.length > 0);
    const hasSection3 =
        data.selfDevelopment.length > 0 || data.research.length > 0;
    const hasAchievements =
        data.achievementTerm1.length > 0 || data.achievementTerm2.length > 0;

    return (
        <div className="sar-print-root flex flex-col items-center gap-8 print:block print:gap-0">
            {/* หน้าที่ 1 */}
            <article className="sar-page relative min-h-[297mm] w-[210mm] overflow-hidden bg-white p-[10mm] text-[#1b1c22] shadow-lg print:m-0 print:shadow-none">
                <CornerPattern primary={theme.primary} />
                <SarHeader primary={theme.primary} />

                <section className="relative z-10 mt-3">
                    <SectionPill
                        label="ตอนที่ 1 ข้อมูลเบื้องต้น"
                        bg={theme.pill}
                        color={theme.pill_text}
                    />
                    <div
                        className="mt-1.5 p-3.5"
                        style={{
                            backgroundColor: theme.sec1_bg,
                            border: cardBorder,
                        }}
                    >
                        <ProfileGrid data={data} />
                        <AwardsAndPride data={data} />
                    </div>
                </section>

                <section className="relative z-10 mt-3">
                    <SectionPill
                        label="ตอนที่ 2 การปฏิบัติงานตามที่ได้รับมอบหมาย"
                        bg={theme.pill}
                        color={theme.pill_text}
                    />
                    <div className="mt-1.5 grid grid-cols-2 gap-3">
                        <div
                            className="flex flex-col justify-between p-3 text-[11.5px]"
                            style={{
                                backgroundColor: theme.sec1_bg,
                                border: cardBorder,
                            }}
                        >
                            <div>
                                <p className="font-bold">
                                    2.1 ด้านการจัดการเรียนรู้
                                </p>
                                {data.term1Teaching.length > 0 && (
                                    <TeachingBlock
                                        label={`ภาคเรียนที่ 1 ปฏิบัติการสอนจำนวน ${totalTerm1Hours} คาบ ดังนี้`}
                                        rows={data.term1Teaching}
                                    />
                                )}
                                {data.term2Teaching.length > 0 && (
                                    <TeachingBlock
                                        label={`ภาคเรียนที่ 2 ปฏิบัติการสอนจำนวน ${totalTerm2Hours} คาบ ดังนี้`}
                                        rows={data.term2Teaching}
                                        className="mt-2"
                                    />
                                )}
                            </div>
                            <ActivityPhotosGrid photos={data.activityPhotos} />
                        </div>

                        <div
                            className="flex flex-col justify-between p-3 text-[11.5px]"
                            style={{
                                backgroundColor: theme.sec2_bg,
                                border: cardBorder,
                            }}
                        >
                            <div className="space-y-2">
                                {hasVal(data.advisorClass) && (
                                    <p className="font-bold">
                                        2.2 ครูที่ปรึกษาระดับชั้น {data.advisorClass}
                                    </p>
                                )}
                                {activeDuties.length > 0 && (
                                    <div>
                                        <p className="font-bold">
                                            2.3 งานพิเศษนอกเหนือการปฏิบัติการสอน
                                        </p>
                                        <SpecialDutiesSummaryTable
                                            duties={activeDuties}
                                        />
                                    </div>
                                )}
                                {data.projects.length > 0 && (
                                    <div>
                                        <p className="font-bold">
                                            2.4 งานโครงการ/กิจกรรมที่รับผิดชอบ
                                        </p>
                                        <ProjectsTable
                                            projects={data.projects}
                                        />
                                    </div>
                                )}
                            </div>
                            <div className="mt-2 flex items-center justify-center">
                                <WorkloadDonut chart={data.workloadChart} />
                            </div>
                        </div>
                    </div>
                </section>

                {hasSection3 && (
                    <section className="relative z-10 mt-3">
                        <SectionPill
                            label="ตอนที่ 3 การพัฒนางานและการพัฒนาตนเอง"
                            bg={theme.pill}
                            color={theme.pill_text}
                        />
                        <div
                            className="mt-1.5 p-3 text-[11.5px] leading-snug"
                            style={{
                                backgroundColor: theme.sec3_bg,
                                border: cardBorder,
                            }}
                        >
                            <SelfDevAndResearch data={data} />
                        </div>
                    </section>
                )}
            </article>

            {/* หน้าที่ 2 */}
            <article className="sar-page sar-page-break relative flex min-h-[297mm] w-[210mm] flex-col justify-between overflow-hidden bg-white p-[10mm] text-[#1b1c22] shadow-lg print:m-0 print:shadow-none">
                <CornerPattern primary={theme.primary} />
                <div>
                    <SarHeader primary={theme.primary} />
                    {(hasVal(data.selfEvalText) ||
                        activeDuties.length > 0 ||
                        hasAchievements) && (
                        <section className="relative z-10 mt-3">
                            <SectionPill
                                label="ตอนที่ 4 ผลการปฏิบัติงานตามหน้าที่และภารกิจ"
                                bg={theme.pill}
                                color={theme.pill_text}
                            />
                            <div
                                className={
                                    hasAchievements
                                        ? 'mt-1.5 grid grid-cols-2 gap-3 text-[11.5px] leading-snug'
                                        : 'mt-1.5 text-[11.5px] leading-snug'
                                }
                            >
                                {(hasVal(data.selfEvalText) ||
                                    activeDuties.length > 0) && (
                                    <div
                                        className="space-y-2 p-3.5"
                                        style={{
                                            backgroundColor: theme.sec4_bg,
                                            border: cardBorder,
                                        }}
                                    >
                                        <SelfEvalSummary data={data} />
                                        {activeDuties.length > 0 && (
                                            <>
                                                <p className="pt-1 font-bold">
                                                    4.2 ผลการประเมินการปฏิบัติงานใน
                                                    ปีการศึกษา {data.academicYear}{' '}
                                                    เกี่ยวกับหน้าที่พิเศษ
                                                </p>
                                                {activeDuties.map((g, i) => (
                                                    <DutyRatingBlock
                                                        key={i}
                                                        index={`4.2.${i + 1}`}
                                                        group={g}
                                                    />
                                                ))}
                                            </>
                                        )}
                                    </div>
                                )}

                                {hasAchievements && (
                                    <div>
                                        <SectionPill
                                            label="ตอนที่ 5 ผลสัมฤทธิ์ทางการเรียนและคุณภาพนักเรียน"
                                            bg={theme.pill}
                                            color={theme.pill_text}
                                        />
                                        <div
                                            className="mt-1.5 space-y-3 p-3.5"
                                            style={{
                                                backgroundColor: theme.sec5_bg,
                                                border: cardBorder,
                                            }}
                                        >
                                            {data.achievementTerm1.length >
                                                0 && (
                                                <AchievementTable
                                                    title="ภาคเรียนที่ 1"
                                                    rows={data.achievementTerm1}
                                                    headerBg={theme.sec4_bg}
                                                />
                                            )}
                                            {data.achievementTerm2.length >
                                                0 && (
                                                <AchievementTable
                                                    title="ภาคเรียนที่ 2"
                                                    rows={data.achievementTerm2}
                                                    headerBg={theme.sec4_bg}
                                                />
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </section>
                    )}
                </div>

                <Section6Block data={data} theme={theme} border={cardBorder} />
            </article>
        </div>
    );
}

/* ============================================================================
 * 2. MODERN SIDEBAR INFOGRAPHIC LAYOUT
 * ============================================================================ */
function ModernLayout({ template, data }: Props) {
    const theme = template.themeConfig;
    const totalTerm1Hours = sumHours(data.term1Teaching);
    const totalTerm2Hours = sumHours(data.term2Teaching);
    const activeDuties = data.specialDuties.filter((g) => g.tasks.length > 0);
    const hasAwards =
        data.awardsTerm1.length > 0 || data.awardsTerm2.length > 0;
    const hasSection3 =
        data.selfDevelopment.length > 0 || data.research.length > 0;
    const hasAchievements =
        data.achievementTerm1.length > 0 || data.achievementTerm2.length > 0;

    return (
        <div className="sar-print-root flex flex-col items-center gap-8 print:block print:gap-0">
            {/* หน้าที่ 1 */}
            <article className="sar-page flex min-h-[297mm] w-[210mm] flex-col overflow-hidden bg-white text-[#1b1c22] shadow-lg print:m-0 print:shadow-none">
                <header
                    className="flex items-center justify-between px-6 py-4 text-white"
                    style={{ backgroundColor: theme.primary }}
                >
                    <div className="flex items-center gap-3">
                        <img
                            src="/images/school-emblem.png"
                            alt="ตราโรงเรียนพานพิทยาคม"
                            className="size-14 bg-white object-contain p-1"
                        />
                        <div>
                            <h1 className="text-xl font-bold">
                                รายงานผลการปฏิบัติงาน (Self-Assessment Report)
                            </h1>
                            <p className="text-xs opacity-90">
                                โรงเรียนพานพิทยาคม อำเภอพาน จังหวัดเชียงราย ·
                                ปีการศึกษา {data.academicYear}
                            </p>
                        </div>
                    </div>
                    {hasVal(data.department) && (
                        <div
                            className="px-3 py-1 text-xs font-bold"
                            style={{
                                backgroundColor: theme.pill,
                                color: theme.pill_text,
                            }}
                        >
                            {data.department}
                        </div>
                    )}
                </header>

                <div className="grid flex-1 grid-cols-[68mm_1fr]">
                    {/* Sidebar ซ้าย */}
                    <aside
                        className="flex flex-col justify-between space-y-4 border-r border-black/10 p-4 text-[11.5px]"
                        style={{ backgroundColor: theme.sec1_bg }}
                    >
                        <div className="space-y-3">
                            <div className="flex justify-center">
                                {data.profilePhoto ? (
                                    <img
                                        src={data.profilePhoto}
                                        alt={data.fullName}
                                        className="h-44 w-36 border-2 border-white object-cover shadow"
                                    />
                                ) : (
                                    <div className="flex h-44 w-36 items-center justify-center border border-dashed border-black/25 bg-white text-xs text-muted-foreground">
                                        รูปประจำตัวครู
                                    </div>
                                )}
                            </div>
                            <div className="space-y-1 border-t border-black/10 pt-2.5 leading-snug">
                                <p
                                    className="text-xs font-bold uppercase"
                                    style={{ color: theme.primary }}
                                >
                                    ตอนที่ 1 ข้อมูลเบื้องต้น
                                </p>
                                {hasVal(data.fullName) && (
                                    <p className="text-sm font-bold">
                                        {data.fullName}
                                    </p>
                                )}
                                {hasVal(data.positionTitle) && (
                                    <p>{data.positionTitle}</p>
                                )}
                                {hasVal(data.department) && (
                                    <p>
                                        <strong>กลุ่มสาระฯ:</strong>{' '}
                                        {data.department}
                                    </p>
                                )}
                                {hasVal(data.serviceDuration) && (
                                    <p>
                                        <strong>อายุราชการ:</strong>{' '}
                                        {data.serviceDuration}
                                    </p>
                                )}
                                {hasVal(data.education) && (
                                    <p>
                                        <strong>วุฒิการศึกษา:</strong>{' '}
                                        {data.education}
                                    </p>
                                )}
                                {hasVal(data.major) && (
                                    <p>
                                        <strong>วิชาเอก:</strong> {data.major}
                                    </p>
                                )}
                                {hasVal(data.institution) && (
                                    <p>
                                        <strong>สถาบัน:</strong>{' '}
                                        {data.institution}
                                    </p>
                                )}
                                {hasVal(data.advisorClass) && (
                                    <p>
                                        <strong>ครูที่ปรึกษา:</strong>{' '}
                                        {data.advisorClass}
                                    </p>
                                )}
                            </div>

                            {hasVal(data.pride) && (
                                <div className="border-t border-black/10 pt-2.5">
                                    <p
                                        className="font-bold"
                                        style={{ color: theme.primary }}
                                    >
                                        1.3 ความภาคภูมิใจ
                                    </p>
                                    <p className="mt-1 whitespace-pre-line">
                                        {data.pride}
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="border-t border-black/10 pt-3">
                            <p
                                className="mb-1.5 font-bold"
                                style={{ color: theme.primary }}
                            >
                                สัดส่วนภาระงาน
                            </p>
                            <WorkloadDonut chart={data.workloadChart} />
                        </div>
                    </aside>

                    {/* เนื้อหาหลักขวา */}
                    <div className="flex flex-col justify-between space-y-3 p-4 text-[11.5px]">
                        <div className="space-y-3">
                            {hasAwards && (
                                <div
                                    className="p-3"
                                    style={{ backgroundColor: theme.sec2_bg }}
                                >
                                    <p
                                        className="font-bold"
                                        style={{ color: theme.primary }}
                                    >
                                        1.2 ผลงานและรางวัลที่ได้รับ
                                    </p>
                                    <div className="mt-1 grid grid-cols-2 gap-3">
                                        {data.awardsTerm1.length > 0 && (
                                            <div>
                                                <p className="font-semibold">
                                                    ภาคเรียนที่ 1
                                                </p>
                                                <ul className="list-disc pl-4">
                                                    {data.awardsTerm1.map(
                                                        (a, i) => (
                                                            <li key={i}>{a}</li>
                                                        ),
                                                    )}
                                                </ul>
                                            </div>
                                        )}
                                        {data.awardsTerm2.length > 0 && (
                                            <div>
                                                <p className="font-semibold">
                                                    ภาคเรียนที่ 2
                                                </p>
                                                <ul className="list-disc pl-4">
                                                    {data.awardsTerm2.map(
                                                        (a, i) => (
                                                            <li key={i}>{a}</li>
                                                        ),
                                                    )}
                                                </ul>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="border border-black/10 p-3">
                                <p
                                    className="font-bold"
                                    style={{ color: theme.primary }}
                                >
                                    ตอนที่ 2 การปฏิบัติการสอนและงานที่ได้รับมอบหมาย
                                </p>
                                {(data.term1Teaching.length > 0 ||
                                    data.term2Teaching.length > 0) && (
                                    <div className="mt-1.5 grid grid-cols-2 gap-3">
                                        {data.term1Teaching.length > 0 && (
                                            <TeachingBlock
                                                label={`ภาคเรียนที่ 1 (${totalTerm1Hours} คาบ)`}
                                                rows={data.term1Teaching}
                                            />
                                        )}
                                        {data.term2Teaching.length > 0 && (
                                            <TeachingBlock
                                                label={`ภาคเรียนที่ 2 (${totalTerm2Hours} คาบ)`}
                                                rows={data.term2Teaching}
                                            />
                                        )}
                                    </div>
                                )}
                                {(activeDuties.length > 0 ||
                                    data.projects.length > 0) && (
                                    <div className="mt-2 space-y-1.5">
                                        {activeDuties.length > 0 && (
                                            <div>
                                                <p className="font-semibold">
                                                    2.3
                                                    งานพิเศษนอกเหนือการปฏิบัติการสอน
                                                </p>
                                                <SpecialDutiesSummaryTable
                                                    duties={activeDuties}
                                                />
                                            </div>
                                        )}
                                        {data.projects.length > 0 && (
                                            <div>
                                                <p className="font-semibold">
                                                    2.4
                                                    งานโครงการ/กิจกรรมที่รับผิดชอบ
                                                </p>
                                                <ProjectsTable
                                                    projects={data.projects}
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}
                                <ActivityPhotosGrid
                                    photos={data.activityPhotos}
                                />
                            </div>
                        </div>

                        {hasSection3 && (
                            <div
                                className="p-3"
                                style={{ backgroundColor: theme.sec3_bg }}
                            >
                                <p
                                    className="font-bold"
                                    style={{ color: theme.primary }}
                                >
                                    ตอนที่ 3 การพัฒนางานและการพัฒนาตนเอง
                                </p>
                                <SelfDevAndResearch data={data} />
                            </div>
                        )}
                    </div>
                </div>
            </article>

            {/* หน้าที่ 2 */}
            <article className="sar-page sar-page-break flex min-h-[297mm] w-[210mm] flex-col justify-between overflow-hidden bg-white p-[10mm] text-[#1b1c22] shadow-lg print:m-0 print:shadow-none">
                <div className="space-y-4">
                    <div
                        className="flex items-center justify-between p-4 text-white"
                        style={{ backgroundColor: theme.primary }}
                    >
                        <div>
                            <p className="text-xs opacity-85">
                                ตอนที่ 4 ผลการประเมินการปฏิบัติงาน (ปีการศึกษา{' '}
                                {data.academicYear})
                            </p>
                            <h2 className="text-xl font-bold">
                                สรุปผลการปฏิบัติงานและผลสัมฤทธิ์ทางการเรียน
                            </h2>
                        </div>
                        {hasVal(data.selfEvalText) && (
                            <div
                                className="px-4 py-2 text-center"
                                style={{
                                    backgroundColor: theme.pill,
                                    color: theme.pill_text,
                                }}
                            >
                                <p className="text-[10px]">ระดับผลการประเมิน</p>
                                <p className="text-lg font-bold">
                                    {data.selfEvalText}
                                </p>
                            </div>
                        )}
                    </div>

                    {(activeDuties.length > 0 || hasAchievements) && (
                        <div
                            className={
                                activeDuties.length > 0 && hasAchievements
                                    ? 'grid grid-cols-2 gap-4 text-[11.5px]'
                                    : 'text-[11.5px]'
                            }
                        >
                            {activeDuties.length > 0 && (
                                <div
                                    className="space-y-2.5 p-3.5"
                                    style={{ backgroundColor: theme.sec4_bg }}
                                >
                                    <p
                                        className="text-sm font-bold"
                                        style={{ color: theme.primary }}
                                    >
                                        4.2 ผลการปฏิบัติงานตามหน้าที่พิเศษ
                                    </p>
                                    {activeDuties.map((g, i) => (
                                        <DutyRatingBlock
                                            key={i}
                                            index={`4.2.${i + 1}`}
                                            group={g}
                                        />
                                    ))}
                                </div>
                            )}

                            {hasAchievements && (
                                <div
                                    className="space-y-4 p-3.5"
                                    style={{ backgroundColor: theme.sec5_bg }}
                                >
                                    <p
                                        className="text-sm font-bold"
                                        style={{ color: theme.primary }}
                                    >
                                        ตอนที่ 5 ผลสัมฤทธิ์ทางการเรียนและคุณภาพนักเรียน
                                    </p>
                                    {data.achievementTerm1.length > 0 && (
                                        <AchievementTable
                                            title="ภาคเรียนที่ 1"
                                            rows={data.achievementTerm1}
                                            headerBg={theme.sec4_bg}
                                        />
                                    )}
                                    {data.achievementTerm2.length > 0 && (
                                        <AchievementTable
                                            title="ภาคเรียนที่ 2"
                                            rows={data.achievementTerm2}
                                            headerBg={theme.sec4_bg}
                                        />
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <Section6Block
                    data={data}
                    theme={theme}
                    border="1px solid rgba(0,0,0,0.08)"
                />
            </article>
        </div>
    );
}

/* ============================================================================
 * 3. MINIMAL OFFICIAL LAYOUT
 * ============================================================================ */
function MinimalLayout({ template, data }: Props) {
    const theme = template.themeConfig;
    const border = `1px solid ${theme.primary}`;
    const totalTerm1Hours = sumHours(data.term1Teaching);
    const totalTerm2Hours = sumHours(data.term2Teaching);
    const activeDuties = data.specialDuties.filter((g) => g.tasks.length > 0);
    const hasSection3 =
        data.selfDevelopment.length > 0 || data.research.length > 0;
    const hasAchievements =
        data.achievementTerm1.length > 0 || data.achievementTerm2.length > 0;

    return (
        <div className="sar-print-root flex flex-col items-center gap-8 print:block print:gap-0">
            <article className="sar-page min-h-[297mm] w-[210mm] bg-white p-[12mm] text-[#1b1c22] shadow-lg print:m-0 print:shadow-none">
                <header
                    className="flex items-center justify-between border-b-2 pb-3"
                    style={{ borderColor: theme.primary }}
                >
                    <div className="flex items-center gap-3">
                        <img
                            src="/images/school-emblem.png"
                            alt="ตราโรงเรียน"
                            className="size-14 object-contain"
                        />
                        <div>
                            <h1 className="text-lg font-bold">
                                รายงานผลการปฏิบัติงาน (Self-Assessment Report)
                            </h1>
                            <p className="text-xs text-black/70">
                                โรงเรียนพานพิทยาคม · ปีการศึกษา {data.academicYear}
                            </p>
                        </div>
                    </div>
                    {hasVal(data.department) && (
                        <span
                            className="border px-3 py-1 text-xs font-semibold"
                            style={{ borderColor: theme.primary }}
                        >
                            {data.department}
                        </span>
                    )}
                </header>

                <div className="mt-3 space-y-3 text-[11.5px]">
                    <div className="p-3" style={{ border }}>
                        <p
                            className="mb-2 border-b pb-1 text-xs font-bold"
                            style={{
                                borderColor: theme.primary,
                                color: theme.primary,
                            }}
                        >
                            ตอนที่ 1 ข้อมูลเบื้องต้น
                        </p>
                        <ProfileGrid data={data} />
                        <AwardsAndPride data={data} />
                    </div>

                    <div className="p-3" style={{ border }}>
                        <p
                            className="mb-2 border-b pb-1 text-xs font-bold"
                            style={{
                                borderColor: theme.primary,
                                color: theme.primary,
                            }}
                        >
                            ตอนที่ 2 การปฏิบัติงานตามที่ได้รับมอบหมาย
                            {totalTerm1Hours > 0 &&
                                ` · ภาคเรียนที่ 1: ${totalTerm1Hours} คาบ`}
                            {totalTerm2Hours > 0 &&
                                ` · ภาคเรียนที่ 2: ${totalTerm2Hours} คาบ`}
                            {hasVal(data.advisorClass) &&
                                ` · ครูที่ปรึกษา: ${data.advisorClass}`}
                        </p>
                        <div className="grid grid-cols-2 gap-3">
                            {data.term1Teaching.length > 0 && (
                                <TeachingBlock
                                    label="ภาคเรียนที่ 1"
                                    rows={data.term1Teaching}
                                />
                            )}
                            {data.term2Teaching.length > 0 && (
                                <TeachingBlock
                                    label="ภาคเรียนที่ 2"
                                    rows={data.term2Teaching}
                                />
                            )}
                        </div>
                        {(activeDuties.length > 0 ||
                            data.projects.length > 0) && (
                            <div className="mt-2 grid grid-cols-2 gap-3">
                                {activeDuties.length > 0 && (
                                    <div>
                                        <p className="font-bold">
                                            2.3 หน้าที่พิเศษ
                                        </p>
                                        <SpecialDutiesSummaryTable
                                            duties={activeDuties}
                                        />
                                    </div>
                                )}
                                {data.projects.length > 0 && (
                                    <div>
                                        <p className="font-bold">
                                            2.4 โครงการที่รับผิดชอบ
                                        </p>
                                        <ProjectsTable
                                            projects={data.projects}
                                        />
                                    </div>
                                )}
                            </div>
                        )}
                        <ActivityPhotosGrid photos={data.activityPhotos} />
                    </div>

                    {hasSection3 && (
                        <div className="p-3" style={{ border }}>
                            <p
                                className="mb-1.5 border-b pb-1 text-xs font-bold"
                                style={{
                                    borderColor: theme.primary,
                                    color: theme.primary,
                                }}
                            >
                                ตอนที่ 3 การพัฒนางานและการพัฒนาตนเอง
                            </p>
                            <SelfDevAndResearch data={data} />
                        </div>
                    )}
                </div>
            </article>

            <article className="sar-page sar-page-break flex min-h-[297mm] w-[210mm] flex-col justify-between bg-white p-[12mm] text-[#1b1c22] shadow-lg print:m-0 print:shadow-none">
                <div className="space-y-3 text-[11.5px]">
                    {(hasVal(data.selfEvalText) || activeDuties.length > 0) && (
                        <div className="p-3.5" style={{ border }}>
                            <p
                                className="mb-2 border-b pb-1 text-xs font-bold"
                                style={{
                                    borderColor: theme.primary,
                                    color: theme.primary,
                                }}
                            >
                                ตอนที่ 4 ผลการปฏิบัติงานตามหน้าที่และภารกิจ
                            </p>
                            <SelfEvalSummary data={data} />
                            {activeDuties.length > 0 && (
                                <div className="mt-2 grid grid-cols-2 gap-3">
                                    {activeDuties.map((g, i) => (
                                        <DutyRatingBlock
                                            key={i}
                                            index={`4.2.${i + 1}`}
                                            group={g}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {hasAchievements && (
                        <div className="p-3.5" style={{ border }}>
                            <p
                                className="mb-2 border-b pb-1 text-xs font-bold"
                                style={{
                                    borderColor: theme.primary,
                                    color: theme.primary,
                                }}
                            >
                                ตอนที่ 5 ผลสัมฤทธิ์ทางการเรียนและคุณภาพนักเรียน
                            </p>
                            <div className="grid grid-cols-2 gap-4">
                                {data.achievementTerm1.length > 0 && (
                                    <AchievementTable
                                        title="ภาคเรียนที่ 1"
                                        rows={data.achievementTerm1}
                                        headerBg="#f3f4f6"
                                    />
                                )}
                                {data.achievementTerm2.length > 0 && (
                                    <AchievementTable
                                        title="ภาคเรียนที่ 2"
                                        rows={data.achievementTerm2}
                                        headerBg="#f3f4f6"
                                    />
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <div className="p-4 text-[12.5px]" style={{ border }}>
                    {hasVal(data.improvementPlan) && (
                        <>
                            <p
                                className="mb-1.5 border-b pb-1 text-xs font-bold"
                                style={{
                                    borderColor: theme.primary,
                                    color: theme.primary,
                                }}
                            >
                                ตอนที่ 6 แนวทางการพัฒนาคุณภาพนักเรียน
                            </p>
                            <p className="whitespace-pre-line">
                                {data.improvementPlan}
                            </p>
                        </>
                    )}
                    <p className="mt-4 text-right text-[11px] text-black/65">
                        {theme.footer_credit}
                    </p>
                </div>
            </article>
        </div>
    );
}

/* ============================================================================
 * SHARED SUB-COMPONENTS
 * ============================================================================ */
function sumHours(rows: SarData['term1Teaching']) {
    return rows.reduce((sum, r) => sum + Number(r.hours || 0), 0);
}

function ProfileGrid({ data }: { data: SarData }) {
    return (
        <div className="grid grid-cols-[140px_1fr] gap-4">
            <div className="flex items-start justify-center">
                {data.profilePhoto ? (
                    <img
                        src={data.profilePhoto}
                        alt={data.fullName}
                        className="h-[175px] w-[135px] border border-black/15 bg-white object-cover"
                    />
                ) : (
                    <div className="flex h-[175px] w-[135px] items-center justify-center border border-dashed border-black/25 bg-white/70 text-xs text-muted-foreground">
                        รูปประจำตัวครู
                    </div>
                )}
            </div>
            <div className="space-y-1 text-[13px] leading-snug">
                <p className="font-bold">1.1 ประวัติส่วนตัว</p>
                {hasVal(data.fullName) && (
                    <p>
                        <strong>ชื่อ</strong> {data.fullName}
                    </p>
                )}
                {hasVal(data.positionTitle) && (
                    <p>
                        <strong>ตำแหน่ง</strong> {data.positionTitle}
                    </p>
                )}
                {hasVal(data.serviceDuration) && (
                    <p>
                        <strong>อายุราชการ</strong> {data.serviceDuration}
                    </p>
                )}
                {hasVal(data.education) && (
                    <p>
                        <strong>คุณวุฒิการศึกษา</strong> {data.education}
                    </p>
                )}
                {hasVal(data.major) && (
                    <p>
                        <strong>วิชาเอก/สาขา</strong> {data.major}
                    </p>
                )}
                {hasVal(data.institution) && (
                    <p>
                        <strong>สถาบัน</strong> {data.institution}
                    </p>
                )}
                {hasVal(data.department) && (
                    <p>
                        ปฏิบัติหน้าที่สอนในกลุ่มสาระการเรียนรู้{' '}
                        <strong>{data.department}</strong>
                    </p>
                )}
                <p className="font-medium">
                    โรงเรียนพานพิทยาคม อำเภอพาน จังหวัดเชียงราย
                </p>
            </div>
        </div>
    );
}

function AwardsAndPride({ data }: { data: SarData }) {
    const hasT1 = data.awardsTerm1.length > 0;
    const hasT2 = data.awardsTerm2.length > 0;
    const hasPride = hasVal(data.pride);

    if (!hasT1 && !hasT2 && !hasPride) {
        return null;
    }

    return (
        <div className="mt-3 grid grid-cols-3 gap-3 border-t border-black/10 pt-2.5 text-[11.5px] leading-snug">
            {hasT1 && (
                <div>
                    <p className="font-bold">
                        1.2 ผลงานและรางวัลที่ได้รับ (ภาคเรียนที่ 1)
                    </p>
                    <ol className="mt-1 list-decimal space-y-0.5 pl-4">
                        {data.awardsTerm1.map((item, i) => (
                            <li key={i}>{item}</li>
                        ))}
                    </ol>
                </div>
            )}
            {hasT2 && (
                <div>
                    <p className="font-bold">ผลงานและรางวัล (ภาคเรียนที่ 2)</p>
                    <ol className="mt-1 list-decimal space-y-0.5 pl-4">
                        {data.awardsTerm2.map((item, i) => (
                            <li key={i}>{item}</li>
                        ))}
                    </ol>
                </div>
            )}
            {hasPride && (
                <div>
                    <p className="font-bold">
                        1.3 ความภาคภูมิใจในปีการศึกษา {data.academicYear}
                    </p>
                    <p className="mt-1 whitespace-pre-line">{data.pride}</p>
                </div>
            )}
        </div>
    );
}

function TeachingBlock({
    label,
    rows,
    className = '',
}: {
    label: string;
    rows: SarData['term1Teaching'];
    className?: string;
}) {
    return (
        <div className={className}>
            <p className="mt-0.5 font-semibold">{label}</p>
            <table className="mt-1 w-full border-collapse border border-black/40 bg-white/80 text-[11px]">
                <tbody>
                    {rows.map((row, idx) => (
                        <tr key={idx}>
                            <td className="border border-black/30 px-2 py-0.5">
                                - {row.subject}
                                {row.hours > 0 ? ` จำนวน ${row.hours} คาบ` : ''}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function SpecialDutiesSummaryTable({
    duties,
}: {
    duties: SarData['specialDuties'];
}) {
    return (
        <table className="mt-1 w-full border-collapse border border-black/40 bg-white/70 text-[11px]">
            <tbody>
                {duties.map((g, i) => (
                    <tr key={i}>
                        <td className="border border-black/30 px-2 py-0.5">
                            - {g.category}: {g.tasks.join(', ')}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

function ProjectsTable({ projects }: { projects: string[] }) {
    return (
        <table className="mt-1 w-full border-collapse border border-black/40 bg-white/70 text-[11px]">
            <tbody>
                {projects.map((p, i) => (
                    <tr key={i}>
                        <td className="border border-black/30 px-2 py-0.5">
                            - {p}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

function ActivityPhotosGrid({ photos }: { photos: string[] }) {
    if (photos.length === 0) {
        return null;
    }
    return (
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            {photos.slice(0, 3).map((photo, idx) => (
                <img
                    key={idx}
                    src={photo}
                    alt={`กิจกรรม ${idx + 1}`}
                    className="h-20 w-full border border-black/20 bg-white object-cover"
                />
            ))}
        </div>
    );
}

function SelfDevAndResearch({ data }: { data: SarData }) {
    return (
        <div className="space-y-2">
            {data.selfDevelopment.length > 0 && (
                <div>
                    <p className="font-bold">3.1 การพัฒนาตนเอง</p>
                    <ul className="mt-0.5 list-disc space-y-0.5 pl-5">
                        {data.selfDevelopment.map((item, i) => (
                            <li key={i}>{item}</li>
                        ))}
                    </ul>
                </div>
            )}
            {data.research.length > 0 && (
                <div>
                    <p className="font-bold">3.2 งานวิจัยและงานวิจัยในชั้นเรียน</p>
                    <ul className="mt-0.5 list-disc space-y-0.5 pl-5">
                        {data.research.map((item, i) => (
                            <li key={i}>{item}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

function SelfEvalSummary({ data }: { data: SarData }) {
    if (!hasVal(data.selfEvalText)) {
        return null;
    }

    return (
        <div>
            <p className="font-bold">
                4.1 ผลการประเมินตนเองเกี่ยวกับการปฏิบัติงานใน ปีการศึกษา{' '}
                {data.academicYear}
            </p>
            <p className="mt-0.5">
                เกี่ยวกับกระบวนการจัดการเรียนการสอนที่เน้นผู้เรียนเป็นสำคัญในระดับ{' '}
                <strong className="text-[13px]">{data.selfEvalText}</strong>
            </p>
        </div>
    );
}

function Section6Block({
    data,
    theme,
    border,
}: {
    data: SarData;
    theme: SarTemplate['themeConfig'];
    border: string;
}) {
    return (
        <section className="relative z-10 mt-3">
            {hasVal(data.improvementPlan) && (
                <SectionPill
                    label="ตอนที่ 6 แนวทางการพัฒนาคุณภาพนักเรียน"
                    bg={theme.pill}
                    color={theme.pill_text}
                />
            )}
            <div
                className={
                    hasVal(data.improvementPlan)
                        ? 'mt-1.5 grid grid-cols-[1.5fr_1fr] gap-3'
                        : 'mt-1.5'
                }
            >
                {hasVal(data.improvementPlan) && (
                    <div
                        className="p-4 text-[13px] leading-relaxed"
                        style={{ backgroundColor: theme.sec6_bg, border }}
                    >
                        <p className="font-medium whitespace-pre-line">
                            {data.improvementPlan}
                        </p>
                    </div>
                )}
                <div
                    className="flex flex-col justify-between p-3 text-[11px]"
                    style={{
                        backgroundColor: theme.pill,
                        color: theme.pill_text,
                    }}
                >
                    <div>
                        <p className="font-bold">รายละเอียด</p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4">
                            <li>ผลสัมฤทธิ์ทางการเรียนและคุณภาพนักเรียน</li>
                            <li>
                                ผลการประเมินตนเองเกี่ยวกับการปฏิบัติงานในปีการศึกษา{' '}
                                {data.academicYear}
                            </li>
                            <li>รายละเอียดการพัฒนาตนเอง</li>
                        </ul>
                    </div>
                    <p className="mt-2 border-t border-white/25 pt-1.5 text-center text-[10.5px] font-medium">
                        {theme.footer_credit || 'จัดทำโดย งานประกันคุณภาพการศึกษา'}
                    </p>
                </div>
            </div>
        </section>
    );
}

function SarHeader({ primary }: { primary: string }) {
    return (
        <header
            className="relative z-10 flex items-center justify-center gap-4 border-b-2 pb-2"
            style={{ borderColor: primary }}
        >
            <img
                src="/images/school-emblem.png"
                alt="ตราโรงเรียนพานพิทยาคม"
                className="size-16 object-contain"
            />
            <div className="text-center leading-tight">
                <h1 className="text-[22px] font-bold tracking-tight text-[#111]">
                    รายงานผลการปฏิบัติงาน
                </h1>
                <p className="text-[19px] font-bold text-[#111]">
                    Self-Assessment Report
                </p>
            </div>
        </header>
    );
}

function SectionPill({
    label,
    bg,
    color,
}: {
    label: string;
    bg: string;
    color: string;
}) {
    return (
        <div
            className="inline-block px-4 py-1 text-[13px] font-bold"
            style={{ backgroundColor: bg, color }}
        >
            {label}
        </div>
    );
}

function DutyRatingBlock({
    index,
    group,
}: {
    index: string;
    group: SarData['specialDuties'][number];
}) {
    return (
        <div className="space-y-1">
            <p className="font-bold">
                {index} {group.category}
            </p>
            <ul className="space-y-0.5 pl-2">
                {group.tasks.map((task, idx) => (
                    <li key={idx}>- {task}</li>
                ))}
            </ul>
            <p className="pt-0.5 text-[11px]">เมื่อประเมินด้วยตนเองแล้วอยู่ในระดับ</p>
            <div className="flex flex-wrap gap-3 pt-0.5 text-[11px]">
                {RATINGS.map((r) => (
                    <span key={r} className="inline-flex items-center gap-1">
                        <span className="inline-flex size-4 items-center justify-center border border-black bg-white text-[10px] font-bold">
                            {group.rating === r ? '✓' : ''}
                        </span>
                        {r}
                    </span>
                ))}
            </div>
        </div>
    );
}

function AchievementTable({
    title,
    rows,
    headerBg,
}: {
    title: string;
    rows: SarData['achievementTerm1'];
    headerBg: string;
}) {
    return (
        <div>
            <p className="mb-1 text-[13px] font-semibold">{title}</p>
            <table className="w-full border-collapse border border-black text-center text-[11px]">
                <thead>
                    <tr style={{ backgroundColor: headerBg }}>
                        <th className="border border-black px-2 py-1">
                            รหัสวิชา
                        </th>
                        <th className="border border-black px-2 py-1">
                            จำนวน (คน)
                        </th>
                        <th className="border border-black px-2 py-1">
                            ผลการเรียนระดับ 3 ขึ้นไป (ร้อยละ)
                        </th>
                        <th className="border border-black px-2 py-1">
                            ไม่ผ่านเกณฑ์ (ร้อยละ)
                        </th>
                    </tr>
                </thead>
                <tbody className="bg-white">
                    {rows.map((r, i) => (
                        <tr key={i}>
                            <td className="border border-black px-2 py-1 font-medium">
                                {r.code}
                            </td>
                            <td className="border border-black px-2 py-1 tabular-nums">
                                {r.students}
                            </td>
                            <td className="border border-black px-2 py-1 tabular-nums">
                                {Number(r.pass3Up).toFixed(2)}
                            </td>
                            <td className="border border-black px-2 py-1 tabular-nums">
                                {Number(r.fail).toFixed(2)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function WorkloadDonut({ chart }: { chart: SarData['workloadChart'] }) {
    const items = [
        { label: 'ปฏิบัติการสอน', value: chart.teaching, color: '#22d3ee' },
        { label: 'ครูที่ปรึกษา', value: chart.advisor, color: '#60a5fa' },
        { label: 'งานพิเศษ', value: chart.special, color: '#818cf8' },
    ];
    const total = Math.max(
        1,
        items.reduce((s, x) => s + Number(x.value || 0), 0),
    );
    const C = 60;
    const R = 48;
    const IN = 28;
    let angle = 0;
    const pt = (a: number, r: number) =>
        `${C + r * Math.sin(a)} ${C - r * Math.cos(a)}`;

    return (
        <div className="flex items-center gap-3">
            <svg viewBox="0 0 120 120" className="size-24 shrink-0">
                {items.map((item) => {
                    const val = Number(item.value || 0);
                    if (val <= 0) {
                        return null;
                    }
                    const sweep = (val / total) * Math.PI * 2;
                    const a0 = angle;
                    angle += sweep;
                    const a1 = angle - 0.02;
                    const large = a1 - a0 > Math.PI ? 1 : 0;
                    const d = [
                        `M ${pt(a0, R)}`,
                        `A ${R} ${R} 0 ${large} 1 ${pt(a1, R)}`,
                        `L ${pt(a1, IN)}`,
                        `A ${IN} ${IN} 0 ${large} 0 ${pt(a0, IN)}`,
                        'Z',
                    ].join(' ');
                    return <path key={item.label} d={d} fill={item.color} />;
                })}
            </svg>
            <ul className="space-y-1 text-[10.5px]">
                {items.map((item) => (
                    <li key={item.label} className="flex items-center gap-1.5">
                        <span
                            className="inline-block size-2.5 shrink-0"
                            style={{ backgroundColor: item.color }}
                        />
                        <span>
                            {item.label} ({item.value})
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function CornerPattern({ primary }: { primary: string }) {
    return (
        <>
            <svg
                className="pointer-events-none absolute top-0 left-0 size-28 opacity-25"
                viewBox="0 0 100 100"
                aria-hidden
            >
                <polygon points="0,0 50,0 0,50" fill={primary} />
                <polygon
                    points="50,0 100,0 50,50"
                    fill={primary}
                    opacity="0.5"
                />
                <polygon
                    points="0,50 50,50 0,100"
                    fill={primary}
                    opacity="0.65"
                />
            </svg>
            <svg
                className="pointer-events-none absolute right-0 bottom-0 size-28 opacity-25"
                viewBox="0 0 100 100"
                aria-hidden
            >
                <polygon points="100,100 50,100 100,50" fill={primary} />
                <polygon
                    points="50,100 0,100 50,50"
                    fill={primary}
                    opacity="0.5"
                />
                <polygon
                    points="100,50 50,50 100,0"
                    fill={primary}
                    opacity="0.65"
                />
            </svg>
        </>
    );
}

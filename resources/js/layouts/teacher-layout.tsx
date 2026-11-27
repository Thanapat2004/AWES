import { Link, usePage } from '@inertiajs/react';
import { BookOpen, TriangleAlert, UserRoundCog } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LocaleSync } from '@/components/language-switcher';
import { TeacherSidebar } from '@/components/teacher/teacher-sidebar';
import { TeacherTopbar } from '@/components/teacher/teacher-topbar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { leave as leaveImpersonation } from '@/routes/admin/impersonate';
import { displayYear } from '@/i18n';
import { manual } from '@/routes';
import { edit as passwordEdit } from '@/routes/teacher/password';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetTitle,
} from '@/components/ui/sheet';

/**
 * Sidebar + topbar shell for every teacher page. Always light — dark mode is not designed yet.
 */
export default function TeacherLayout({ children }: { children: ReactNode }) {
    const { t } = useTranslation();
    const [menuOpen, setMenuOpen] = useState(false);
    const { props } = usePage();
    const { isCurrentUrl } = useCurrentUrl();
    const periodName = (
        props.currentPeriod as { name: string } | null | undefined
    )?.name;
    // "กรุณาอ่านคู่มือ" bar: until this user closes it (remembered in this browser); not on the manual itself
    // and not while an admin is signed in as someone else (that bar takes the top)
    const noticeKey = `manual-notice-dismissed:${props.auth.user.id}`;
    const [noticeDismissed, setNoticeDismissed] = useState(true);
    useEffect(() => {
        try {
            setNoticeDismissed(window.localStorage.getItem(noticeKey) === '1');
        } catch {
            setNoticeDismissed(false);
        }
    }, [noticeKey]);
    const showNotice =
        !noticeDismissed && !props.auth.impersonator && !isCurrentUrl(manual());
    const dismissNotice = () => {
        setNoticeDismissed(true);
        try {
            window.localStorage.setItem(noticeKey, '1');
        } catch {
            // blocked storage: the bar simply shows again next visit
        }
    };
    const mustChangePassword =
        props.auth.user.must_change_password === true &&
        !props.auth.impersonator &&
        !isCurrentUrl(passwordEdit());

    return (
        <div
            className="force-light min-h-screen bg-background pt-(--bar-h) text-foreground [color-scheme:light] print:pt-0"
            style={
                {
                    '--bar-h': props.auth.impersonator ? '2.5rem' : '0px',
                } as CSSProperties
            }
        >
            <LocaleSync />
            {props.auth.impersonator && (
                <div className="fixed inset-x-0 top-0 z-[60] flex h-(--bar-h) items-center justify-center gap-3 overflow-hidden bg-amber-400 px-4 text-sm font-medium text-amber-950 print:hidden">
                    <UserRoundCog className="size-4" />
                    {t(
                        'กำลังใช้งานในนาม {{name}} (โดย {{admin}}) — ไม่สามารถเปลี่ยนรหัสผ่านและส่งแบบประเมินได้',
                        {
                            name: props.auth.user.name,
                            admin: props.auth.impersonator,
                        },
                    )}
                    <Link
                        href={leaveImpersonation()}
                        as="button"
                        className="rounded-md bg-amber-950 px-3 py-1 text-xs font-semibold text-amber-50 hover:bg-amber-900"
                    >
                        {t('กลับสู่บัญชีผู้ดูแลระบบ')}
                    </Link>
                </div>
            )}
            <aside className="fixed top-(--bar-h) bottom-0 left-0 z-50 hidden w-[300px] border-r shadow-[var(--shadow-bar)] lg:block print:hidden">
                <TeacherSidebar />
            </aside>

            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                <SheetContent side="left" className="force-light w-[300px] p-0">
                    <SheetTitle className="sr-only">{t('เมนู')}</SheetTitle>
                    <SheetDescription className="sr-only">
                        {t('เมนูหลักของครู')}
                    </SheetDescription>
                    <TeacherSidebar onNavigate={() => setMenuOpen(false)} />
                </SheetContent>
            </Sheet>

            <main className="flex min-h-screen flex-col lg:ml-[300px] print:ml-0">
                <TeacherTopbar
                    title={periodName ?? props.brand.full}
                    onMenuClick={() => setMenuOpen(true)}
                />
                <section className="flex-1 p-4 lg:p-6">
                    {mustChangePassword && (
                        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-amber-500 bg-amber-400 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between print:hidden">
                            <span className="flex items-center gap-2">
                                <TriangleAlert className="size-5 shrink-0" />
                                {t(
                                    'บัญชีนี้ยังใช้รหัสผ่านเริ่มต้น กรุณาเปลี่ยนรหัสผ่านเพื่อความปลอดภัย',
                                )}
                            </span>
                            <Link
                                href={passwordEdit()}
                                className="shrink-0 rounded-lg bg-amber-950 px-4 py-2 text-center font-medium text-white hover:bg-amber-900"
                            >
                                {t('เปลี่ยนรหัสผ่าน')}
                            </Link>
                        </div>
                    )}
                    {children}
                </section>
                <SchoolFooter />
                {showNotice && (
                    <div
                        role="status"
                        className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-5xl flex-col gap-3 rounded-xl border bg-card px-5 py-4 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.25)] sm:flex-row sm:items-center sm:justify-between lg:left-[calc(300px+1rem)] print:hidden"
                    >
                        <p className="flex items-center gap-3 text-sm">
                            <BookOpen className="size-5 shrink-0 text-primary" />
                            {t('กรุณาอ่านคู่มือการใช้งานก่อนเริ่มใช้งานระบบ')}
                        </p>
                        <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
                            <Link
                                href={manual()}
                                className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background hover:bg-black"
                            >
                                {t('เปิดคู่มือการใช้งาน')}
                            </Link>
                            <button
                                type="button"
                                onClick={dismissNotice}
                                className="rounded-lg border bg-card px-4 py-2 text-sm font-medium hover:bg-accent"
                            >
                                {t('ปิด')}
                            </button>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}

/** Small school line at the bottom of every signed-in page (the sign-in pages have their own). */
function SchoolFooter() {
    const { school } = usePage().props;

    return (
        <footer className="border-t px-4 py-4 text-center text-xs text-muted-foreground lg:px-6 print:hidden">
            © {displayYear()} {school.name} {school.address}
        </footer>
    );
}

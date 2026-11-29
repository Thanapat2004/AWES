import { Head, Link, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { login } from '@/routes';

type Props = {
    email?: string | null;
    reason?: string | null;
};

export default function GoogleUnauthorized({ email, reason }: Props) {
    const { t } = useTranslation();
    const { school } = usePage().props;

    return (
        <>
            <Head title={t('ไม่สามารถเข้าใช้งานระบบได้')} />

            <div className="space-y-6 text-base leading-relaxed text-foreground">
                <p className="text-center text-lg text-muted-foreground">
                    {reason ||
                        t(
                            'ระบบไม่สามารถตรวจสอบสิทธิ์การเข้าใช้งานของบัญชี Google ที่ท่านเลือกได้ เนื่องจากไม่พบอีเมลนี้ในฐานข้อมูลผู้มีสิทธิ์เข้าใช้งานระบบ',
                        )}
                </p>

                <div className="grid gap-6 border-t border-border pt-6 md:grid-cols-[1.5fr_1fr]">
                    <div className="space-y-4">
                        {email && (
                            <div className="border-l-4 border-destructive bg-red-50 px-5 py-4">
                                <p className="text-sm font-medium text-red-900">
                                    {t('บัญชี Google ที่ใช้เข้าสู่ระบบ:')}
                                </p>
                                <p className="mt-1 text-lg font-semibold break-all text-destructive">
                                    {email}
                                </p>
                            </div>
                        )}

                        <div className="space-y-2">
                            <h2 className="text-lg font-semibold text-foreground">
                                {t('ข้อกำหนดการเข้าใช้งาน')}
                            </h2>
                            <p className="indent-8 text-base leading-relaxed text-muted-foreground">
                                {t(
                                    'ระบบประเมินภาระงานครูโรงเรียนพานพิทยาคม กำหนดให้เข้าใช้งานได้เฉพาะบัญชี Google ของบุคลากรที่ได้รับการลงทะเบียนและกำหนดสิทธิ์ไว้ในข้อมูลของโรงเรียนเท่านั้น กรุณาติดต่อเจ้าหน้าที่',
                                )}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col justify-between gap-5 border border-border bg-muted/40 p-5">
                        <div className="space-y-1.5">
                            <h2 className="text-sm font-semibold text-muted-foreground">
                                {t('หน่วยงานผู้รับผิดชอบ')}
                            </h2>
                            {school.support_name && (
                                <p className="text-lg font-semibold text-foreground">
                                    {school.support_name}
                                </p>
                            )}
                            {school.support_email && (
                                <p className="text-base text-muted-foreground">
                                    {t('อีเมลติดต่อ:')}{' '}
                                    <a
                                        href={`mailto:${school.support_email}`}
                                        className="font-medium text-primary hover:underline"
                                    >
                                        {school.support_email}
                                    </a>
                                </p>
                            )}
                            <p className="pt-2 text-base font-medium text-muted-foreground">
                                {t('ขออภัยในความไม่สะดวกมา ณ โอกาสนี้')}
                            </p>
                        </div>

                        <Link
                            href={login()}
                            className="inline-flex h-12 w-full items-center justify-center rounded-none bg-primary px-6 text-base font-semibold text-primary-foreground transition-colors hover:bg-[#4c1d95] focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
                        >
                            {t('กลับไปหน้าเข้าสู่ระบบ')}
                        </Link>
                    </div>
                </div>
            </div>
        </>
    );
}

GoogleUnauthorized.layout = {
    title: 'ไม่สามารถเข้าใช้งานระบบได้',
    description: '',
    wide: true,
};

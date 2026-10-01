import { Form, Head, usePage } from '@inertiajs/react';
import { ArrowRight, Eye, EyeOff, Lock, User } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

const fieldClass =
    'h-12 w-full rounded-xl border border-input bg-[#f8fafc] pr-4 pl-11 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10 aria-invalid:border-destructive';

export default function Login({ status, canResetPassword }: Props) {
    const { t } = useTranslation();
    const [showPassword, setShowPassword] = useState(false);
    const domain = usePage().props.school.email_domain;

    return (
        <>
            <Head title={t('เข้าสู่ระบบ')} />

            {status && (
                <div className="mb-4 rounded-lg bg-green-50 px-4 py-2 text-center text-sm font-medium text-green-700">
                    {status}
                </div>
            )}

            <Form {...store.form()} resetOnSuccess={['password']}>
                {({ processing, errors }) => (
                    <div className="grid gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="email" className="font-semibold">
                                {t('อีเมลหรือชื่อผู้ใช้')}
                            </Label>
                            <div className="relative">
                                <User className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    id="email"
                                    type="text"
                                    name="email"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="username"
                                    placeholder={t('ชื่อ@{{domain}}', { domain })}
                                    aria-invalid={!!errors.email}
                                    className={fieldClass}
                                />
                            </div>
                            <InputError message={errors.email} />
                        </div>

                        <div className="grid gap-2">
                            <div className="flex items-center">
                                <Label
                                    htmlFor="password"
                                    className="font-semibold"
                                >
                                    {t('รหัสผ่าน')}
                                </Label>
                                {canResetPassword && (
                                    <TextLink
                                        href={request()}
                                        className="ml-auto text-sm font-medium text-primary no-underline"
                                        tabIndex={5}
                                    >
                                        {t('ลืมรหัสผ่าน?')}
                                    </TextLink>
                                )}
                            </div>
                            <div className="relative">
                                <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    id="password"
                                    name="password"
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    tabIndex={2}
                                    autoComplete="current-password"
                                    placeholder={t('รหัสผ่าน')}
                                    aria-invalid={!!errors.password}
                                    className={cn(fieldClass, 'pr-12')}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((v) => !v)}
                                    aria-label={
                                        showPassword
                                            ? t('ซ่อนรหัสผ่าน')
                                            : t('แสดงรหัสผ่าน')
                                    }
                                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:text-foreground"
                                    tabIndex={-1}
                                >
                                    {showPassword ? (
                                        <EyeOff className="size-5" />
                                    ) : (
                                        <Eye className="size-5" />
                                    )}
                                </button>
                            </div>
                            <InputError message={errors.password} />
                        </div>

                        <label className="flex items-center gap-3 text-sm">
                            <Checkbox
                                id="remember"
                                name="remember"
                                tabIndex={3}
                            />
                            {t('จดจำการเข้าสู่ระบบในอุปกรณ์นี้')}
                        </label>

                        <button
                            type="submit"
                            tabIndex={4}
                            disabled={processing}
                            data-test="login-button"
                            className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1e2a78] to-primary text-base font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
                        >
                            {processing && <Spinner />}
                            {t('เข้าสู่ระบบ')}
                            <ArrowRight className="size-5" />
                        </button>
                    </div>
                )}
            </Form>
        </>
    );
}

Login.layout = {
    // no title: the layout shows brand.full + "Academic Workload Evaluation System (AWES)"
    title: '',
    description: 'เข้าสู่ระบบด้วยอีเมลโรงเรียน (@phanphit.ac.th) หรือชื่อผู้ใช้',
};

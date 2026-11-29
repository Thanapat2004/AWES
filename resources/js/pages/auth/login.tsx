import { Form, Head, usePage } from '@inertiajs/react';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import InputError from '@/components/input-error';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { store } from '@/routes/login';
import { google as googleOauth } from '@/routes/oauth';

type Props = {
    status?: string;
};

// Microsoft-style underline field: no box, a bottom rule that turns purple (and thicker) on focus
const fieldClass =
    'h-10 w-full border-0 border-b border-[#8a8886] bg-transparent px-0 text-[0.95rem] outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground hover:border-foreground focus:border-primary focus:shadow-[inset_0_-1px_0_0_var(--primary)] aria-invalid:border-destructive';

export default function Login({ status }: Props) {
    const { t } = useTranslation();
    const [showPassword, setShowPassword] = useState(false);
    const domain = usePage().props.school.email_domain;

    return (
        <>
            <Head title={t('เข้าสู่ระบบ')} />

            {status && (
                <div className="mb-6 rounded-none border-l-4 border-green-600 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
                    {status}
                </div>
            )}

            <Form {...store.form()} resetOnSuccess={['password']}>
                {({ processing, errors }) => (
                    <div className="flex flex-col">
                        <div>
                            <Label htmlFor="email" className="sr-only">
                                {t('อีเมลหรือชื่อผู้ใช้')}
                            </Label>
                            <input
                                id="email"
                                type="text"
                                name="email"
                                required
                                autoFocus
                                tabIndex={1}
                                autoComplete="username"
                                placeholder={t('อีเมลหรือชื่อผู้ใช้')}
                                aria-invalid={!!errors.email}
                                aria-describedby="email-hint"
                                className={fieldClass}
                            />
                            <p
                                id="email-hint"
                                className="mt-1.5 text-xs text-muted-foreground"
                            >
                                {t('ตัวอย่าง: ชื่อ@{{domain}}', { domain })}
                            </p>
                            <InputError
                                message={errors.email}
                                className="mt-1.5"
                            />
                        </div>

                        <div className="mt-6">
                            <Label htmlFor="password" className="sr-only">
                                {t('รหัสผ่าน')}
                            </Label>
                            <div className="relative">
                                <input
                                    id="password"
                                    name="password"
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    tabIndex={2}
                                    autoComplete="current-password"
                                    placeholder={t('รหัสผ่าน')}
                                    aria-invalid={!!errors.password}
                                    className={cn(fieldClass, 'pr-10')}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((v) => !v)}
                                    aria-label={
                                        showPassword
                                            ? t('ซ่อนรหัสผ่าน')
                                            : t('แสดงรหัสผ่าน')
                                    }
                                    className="absolute top-1/2 right-0 -translate-y-1/2 p-1.5 text-muted-foreground hover:text-foreground"
                                    tabIndex={-1}
                                >
                                    {showPassword ? (
                                        <EyeOff className="size-5" />
                                    ) : (
                                        <Eye className="size-5" />
                                    )}
                                </button>
                            </div>
                            <InputError
                                message={errors.password}
                                className="mt-1.5"
                            />
                        </div>

                        <div className="mt-6 flex flex-col gap-4 text-sm">
                            <label className="flex items-center gap-3">
                                <Checkbox
                                    id="remember"
                                    name="remember"
                                    tabIndex={3}
                                    className="rounded-none"
                                />
                                {t('จดจำการเข้าสู่ระบบในอุปกรณ์นี้')}
                            </label>
                        </div>

                        <div className="mt-8">
                            <button
                                type="submit"
                                tabIndex={4}
                                disabled={processing}
                                data-test="login-button"
                                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-none bg-primary px-8 text-sm font-semibold text-primary-foreground transition-colors hover:bg-[#4c1d95] focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
                            >
                                {processing && <Spinner />}
                                {t('เข้าสู่ระบบ')}
                            </button>
                        </div>

                        <div className="relative my-6 flex items-center">
                            <div className="grow border-t border-border" />
                            <span className="mx-3 shrink-0 text-xs text-muted-foreground">
                                {t('หรือ')}
                            </span>
                            <div className="grow border-t border-border" />
                        </div>

                        <a
                            href={googleOauth.url()}
                            tabIndex={6}
                            data-test="google-login-button"
                            className="inline-flex h-10 w-full items-center justify-center gap-2.5 rounded-none border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
                        >
                            <svg
                                className="size-4 shrink-0"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                            >
                                <path
                                    fill="#4285F4"
                                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                />
                                <path
                                    fill="#34A853"
                                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                />
                                <path
                                    fill="#FBBC05"
                                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                />
                                <path
                                    fill="#EA4335"
                                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                />
                            </svg>
                            {t('เข้าสู่ระบบด้วย Google')}
                        </a>
                    </div>
                )}
            </Form>
        </>
    );
}

Login.layout = {
    // no title: the card heading is "เข้าสู่ระบบ" under the school emblem + brand.full + "… (AWES)"
    title: '',
    description: 'เข้าสู่ระบบด้วยอีเมลโรงเรียน (@phanphit.ac.th) หรือชื่อผู้ใช้',
};

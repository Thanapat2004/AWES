import { Form, Head, usePage } from '@inertiajs/react';
import { Eye, EyeOff } from 'lucide-react';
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

// Microsoft-style underline field: no box, a bottom rule that turns purple (and thicker) on focus
const fieldClass =
    'h-10 w-full border-0 border-b border-[#8a8886] bg-transparent px-0 text-[0.95rem] outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground hover:border-foreground focus:border-primary focus:shadow-[inset_0_-1px_0_0_var(--primary)] aria-invalid:border-destructive';

export default function Login({ status, canResetPassword }: Props) {
    const { t } = useTranslation();
    const [showPassword, setShowPassword] = useState(false);
    const domain = usePage().props.school.email_domain;

    return (
        <>
            <Head title={t('เข้าสู่ระบบ')} />

            {status && (
                <div className="mb-6 rounded-lg border-l-4 border-green-600 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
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
                                />
                                {t('จดจำการเข้าสู่ระบบในอุปกรณ์นี้')}
                            </label>
                            {canResetPassword && (
                                <TextLink
                                    href={request()}
                                    className="w-fit text-sm text-primary no-underline hover:underline"
                                    tabIndex={5}
                                >
                                    {t('ลืมรหัสผ่าน?')}
                                </TextLink>
                            )}
                        </div>

                        <div className="mt-8 flex justify-end">
                            <button
                                type="submit"
                                tabIndex={4}
                                disabled={processing}
                                data-test="login-button"
                                className="inline-flex h-10 min-w-[120px] items-center justify-center gap-2 rounded-lg bg-primary px-8 text-sm font-semibold text-primary-foreground transition-colors hover:bg-[#4c1d95] focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
                            >
                                {processing && <Spinner />}
                                {t('เข้าสู่ระบบ')}
                            </button>
                        </div>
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

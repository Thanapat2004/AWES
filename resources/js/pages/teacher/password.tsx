import { Form, Head, router } from '@inertiajs/react';
import { KeyRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SecurityController from '@/actions/App/Http/Controllers/Settings/SecurityController';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { dashboard } from '@/routes/teacher';

/**
 * Password change inside the teacher layout. Asks for the current password once —
 * no separate "confirm password" screen.
 */
export default function TeacherPassword() {
    const { t } = useTranslation();

    return (
        <>
            <Head title={t('เปลี่ยนรหัสผ่าน')} />
            <div className="mx-auto max-w-lg rounded-xl border bg-card p-6">
                <div className="mb-6 flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <KeyRound className="size-5" />
                    </div>
                    <div>
                        <h1 className="page-title text-xl font-semibold">
                            {t('เปลี่ยนรหัสผ่าน')}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {t('รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร')}
                        </p>
                    </div>
                </div>

                <Form
                    {...SecurityController.update.form()}
                    options={{ preserveScroll: true }}
                    resetOnError={[
                        'password',
                        'password_confirmation',
                        'current_password',
                    ]}
                    resetOnSuccess
                    onSuccess={() => router.visit(dashboard())}
                    className="space-y-5"
                >
                    {({ errors, processing }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="current_password">
                                    {t('รหัสผ่านปัจจุบัน')}
                                </Label>
                                <PasswordInput
                                    id="current_password"
                                    name="current_password"
                                    autoComplete="current-password"
                                    autoFocus
                                />
                                <InputError message={errors.current_password} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="password">
                                    {t('รหัสผ่านใหม่')}
                                </Label>
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    autoComplete="new-password"
                                />
                                <InputError message={errors.password} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="password_confirmation">
                                    {t('ยืนยันรหัสผ่านใหม่')}
                                </Label>
                                <PasswordInput
                                    id="password_confirmation"
                                    name="password_confirmation"
                                    autoComplete="new-password"
                                />
                                <InputError
                                    message={errors.password_confirmation}
                                />
                            </div>
                            <Button disabled={processing} className="w-full">
                                {t('บันทึกรหัสผ่านใหม่')}
                            </Button>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}

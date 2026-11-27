import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save, TriangleAlert } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader, selectClass } from '@/components/admin/page-header';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import {
    index,
    show,
    signature as signatureRoute,
    store,
    update,
} from '@/routes/admin/users';
import type { AdminUserRow, UserFormOptions } from '@/types/admin';

type TeacherFields = {
    prefix: string;
    first_name: string;
    last_name: string;
    position: string;
    academic_rank: string;
    academic_standing: string;
    administrative_title: string;
    department: string;
    is_department_head: boolean;
    work_category_id: string;
    phone_number: string;
};

type EditableUser = AdminUserRow & {
    teacher: Record<
        keyof TeacherFields,
        string | boolean | number | null
    > | null;
    hasSignature: boolean;
    isSelf: boolean;
};

type Props = { user: EditableUser | null; options: UserFormOptions };

const EMPTY_TEACHER: TeacherFields = {
    prefix: '',
    first_name: '',
    last_name: '',
    position: 'ครู', // i18n-ignore
    academic_rank: '',
    academic_standing: '',
    administrative_title: '',
    department: '',
    is_department_head: false,
    work_category_id: '',
    phone_number: '',
};

export default function UserForm({ user, options }: Props) {
    const { t } = useTranslation();
    const teacherDefaults: TeacherFields = user?.teacher
        ? (Object.fromEntries(
              Object.entries(EMPTY_TEACHER).map(([key, empty]) => {
                  const value = user.teacher?.[key as keyof TeacherFields];

                  return [
                      key,
                      typeof empty === 'boolean'
                          ? Boolean(value)
                          : value === null || value === undefined
                            ? ''
                            : String(value),
                  ];
              }),
          ) as TeacherFields)
        : EMPTY_TEACHER;

    const form = useForm({
        name: user?.name ?? '',
        username: user?.username ?? '',
        email: user?.email ?? '',
        role_id: String(
            user?.roleId ??
                options.roles.find((r) => r.name === 'teacher')?.id ??
                '',
        ),
        is_active: user?.isActive ?? true,
        must_change_password: user?.mustChangePassword ?? true,
        password: '',
        keep_teacher: true,
        confirm_head_transfer: false,
        teacher: teacherDefaults,
        avatar: null as File | null,
        remove_avatar: false,
        signature: null as File | null,
    });
    const { data, setData, errors, processing } = form;
    const role = options.roles.find((r) => String(r.id) === data.role_id)?.name;
    const needsTeacher = role === 'teacher' || role === 'supervisor';
    const e = errors as Record<string, string | undefined>;

    const setTeacher = <K extends keyof TeacherFields>(
        key: K,
        value: TeacherFields[K],
    ) => setData('teacher', { ...data.teacher, [key]: value });

    const submit = (event?: FormEvent, confirmHead = false) => {
        event?.preventDefault();
        form.transform((d) => {
            const payload: Record<string, unknown> = {
                ...d,
                confirm_head_transfer: confirmHead || d.confirm_head_transfer,
            };

            if (user) {
                delete payload.password;
                payload._method = 'put';
            }

            return payload as typeof d;
        });
        form.post(user ? update(user.id).url : store().url, {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    const title = user
        ? t('แก้ไขผู้ใช้ — {{name}}', { name: user.name })
        : t('เพิ่มผู้ใช้');

    return (
        <>
            <Head title={title} />
            <PageHeader
                title={title}
                description={
                    user
                        ? t('ชื่อผู้ใช้ {{username}}', { username: user.username })
                        : t(
                              'บัญชีใหม่ใช้รหัสผ่านเริ่มต้นของโรงเรียน และต้องเปลี่ยนรหัสผ่านเมื่อเข้าสู่ระบบครั้งแรก',
                          )
                }
                actions={
                    <Button variant="outline" asChild>
                        <Link href={user ? show(user.id) : index()}>
                            <ArrowLeft /> {t('กลับ')}
                        </Link>
                    </Button>
                }
            />

            <form onSubmit={submit} className="max-w-4xl space-y-6">
                {e.user && (
                    <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                        {e.user}
                    </p>
                )}

                <Section title={t('ข้อมูลบัญชี')}>
                    <Field label={t('บทบาท')} error={e.role_id}>
                        <select
                            className={cn(selectClass, 'w-full')}
                            value={data.role_id}
                            disabled={user?.isSelf}
                            onChange={(ev) =>
                                setData('role_id', ev.target.value)
                            }
                        >
                            {options.roles.map((r) => (
                                <option key={r.id} value={r.id}>
                                    {r.label}
                                </option>
                            ))}
                        </select>
                        {user?.isSelf && (
                            <p className="text-xs text-muted-foreground">
                                {t('ไม่สามารถเปลี่ยนบทบาทของบัญชีตนเองได้')}
                            </p>
                        )}
                    </Field>
                    <Field
                        label={t('ชื่อผู้ใช้ (สำหรับเข้าสู่ระบบ)')}
                        error={e.username}
                    >
                        <Input
                            value={data.username}
                            onChange={(ev) =>
                                setData(
                                    'username',
                                    ev.target.value.toLowerCase(),
                                )
                            }
                            autoComplete="off"
                            placeholder={t('เช่น somchai')}
                            required
                        />
                    </Field>
                    <Field
                        label={t('อีเมล')}
                        error={e.email}
                        hint={
                            role === 'admin'
                                ? undefined
                                : t('ต้องลงท้ายด้วย @{{domain}}', {
                                      domain: options.emailDomain,
                                  })
                        }
                    >
                        <Input
                            type="email"
                            value={data.email}
                            onChange={(ev) => setData('email', ev.target.value)}
                            required
                        />
                    </Field>
                    {!needsTeacher && (
                        <Field label={t('ชื่อที่แสดง')} error={e.name}>
                            <Input
                                value={data.name}
                                onChange={(ev) =>
                                    setData('name', ev.target.value)
                                }
                            />
                        </Field>
                    )}
                    {!user && (
                        <Field
                            label={t('รหัสผ่าน (ไม่บังคับ)')}
                            error={e.password}
                            hint={t('เว้นว่าง = ใช้รหัสผ่านเริ่มต้นของโรงเรียน')}
                        >
                            <PasswordInput
                                value={data.password}
                                onChange={(ev) =>
                                    setData('password', ev.target.value)
                                }
                                autoComplete="new-password"
                            />
                        </Field>
                    )}
                    <div className="flex flex-col gap-3 sm:col-span-2">
                        <CheckField
                            label={t('เปิดใช้งานบัญชี')}
                            checked={data.is_active}
                            disabled={user?.isSelf}
                            onChange={(v) => setData('is_active', v)}
                        />
                        {user && (
                            <CheckField
                                label={t('บังคับเปลี่ยนรหัสผ่านเมื่อเข้าสู่ระบบครั้งถัดไป')}
                                checked={data.must_change_password}
                                onChange={(v) =>
                                    setData('must_change_password', v)
                                }
                            />
                        )}
                        {user?.hasTeacher && !needsTeacher && (
                            <div className="rounded-lg border border-amber-500 bg-amber-400 p-3 text-sm text-amber-950">
                                <p className="mb-2 flex items-center gap-2 font-semibold">
                                    <TriangleAlert className="size-4" />
                                    {t('บัญชีนี้มีข้อมูลครูอยู่')}
                                </p>
                                <CheckField
                                    label={t(
                                        'เก็บข้อมูลครูไว้ (แนะนำ — แบบประเมินเดิมยังเชื่อมโยงกับข้อมูลนี้)',
                                    )}
                                    checked={data.keep_teacher}
                                    onChange={(v) => setData('keep_teacher', v)}
                                />
                            </div>
                        )}
                    </div>
                </Section>

                {needsTeacher && (
                    <Section
                        title={
                            role === 'supervisor'
                                ? t('ข้อมูลผู้บริหาร')
                                : t('ข้อมูลครู')
                        }
                    >
                        <Field label={t('คำนำหน้า')} error={e['teacher.prefix']}>
                            <SelectInput
                                value={data.teacher.prefix}
                                onChange={(v) => setTeacher('prefix', v)}
                                options={options.prefixes}
                                placeholder={t('เลือกคำนำหน้า')}
                                translate={false}
                            />
                        </Field>
                        <div />
                        <Field label={t('ชื่อ')} error={e['teacher.first_name']}>
                            <Input
                                value={data.teacher.first_name}
                                onChange={(ev) =>
                                    setTeacher('first_name', ev.target.value)
                                }
                                required
                            />
                        </Field>
                        <Field
                            label={t('นามสกุล')}
                            error={e['teacher.last_name']}
                        >
                            <Input
                                value={data.teacher.last_name}
                                onChange={(ev) =>
                                    setTeacher('last_name', ev.target.value)
                                }
                                required
                            />
                        </Field>
                        <Field
                            label={t('ตำแหน่ง')}
                            error={e['teacher.position']}
                        >
                            <SelectInput
                                value={data.teacher.position}
                                onChange={(v) => setTeacher('position', v)}
                                options={options.positions}
                            />
                        </Field>
                        <Field
                            label={t('ตำแหน่งทางการบริหาร')}
                            error={e['teacher.administrative_title']}
                        >
                            <Input
                                value={data.teacher.administrative_title}
                                onChange={(ev) =>
                                    setTeacher(
                                        'administrative_title',
                                        ev.target.value,
                                    )
                                }
                                placeholder={t('เช่น รองผู้อำนวยการกลุ่มงานวิชาการ')}
                            />
                        </Field>
                        <Field
                            label={t('อันดับ')}
                            error={e['teacher.academic_rank']}
                        >
                            <SelectInput
                                value={data.teacher.academic_rank}
                                onChange={(v) => setTeacher('academic_rank', v)}
                                options={options.academicRanks}
                                placeholder={t('ไม่มี')}
                                allowEmpty
                            />
                        </Field>
                        <Field
                            label={t('วิทยฐานะ')}
                            error={e['teacher.academic_standing']}
                            hint={t('มีผลต่อแบบฟอร์มที่ใช้ประเมิน')}
                        >
                            <SelectInput
                                value={data.teacher.academic_standing}
                                onChange={(v) =>
                                    setTeacher('academic_standing', v)
                                }
                                options={options.academicStandings}
                                placeholder={t('ไม่มี')}
                                allowEmpty
                            />
                        </Field>
                        <Field
                            label={t('กลุ่มสาระ')}
                            error={e['teacher.department']}
                        >
                            <SelectInput
                                value={data.teacher.department}
                                onChange={(v) => setTeacher('department', v)}
                                options={options.departments}
                                placeholder={t('เลือกกลุ่มสาระ')}
                            />
                        </Field>
                        <Field
                            label={t('สังกัดกลุ่มงานหลัก')}
                            error={e['teacher.work_category_id']}
                        >
                            <select
                                className={cn(selectClass, 'w-full')}
                                value={data.teacher.work_category_id}
                                onChange={(ev) =>
                                    setTeacher(
                                        'work_category_id',
                                        ev.target.value,
                                    )
                                }
                            >
                                <option value="">{t('ไม่ระบุ')}</option>
                                {options.workGroups.map((w) => (
                                    <option key={w.id} value={w.id}>
                                        {t(w.name)}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field
                            label={t('เบอร์โทร')}
                            error={e['teacher.phone_number']}
                        >
                            <Input
                                value={data.teacher.phone_number}
                                onChange={(ev) =>
                                    setTeacher('phone_number', ev.target.value)
                                }
                                inputMode="tel"
                            />
                        </Field>
                        <div className="flex items-end">
                            <CheckField
                                label={t('เป็นหัวหน้ากลุ่มสาระ')}
                                checked={data.teacher.is_department_head}
                                onChange={(v) =>
                                    setTeacher('is_department_head', v)
                                }
                            />
                        </div>
                        {e.confirm_head_transfer && (
                            <div className="rounded-lg border border-amber-500 bg-amber-400 p-3 text-sm text-amber-950 sm:col-span-2">
                                <p className="mb-2">
                                    {e.confirm_head_transfer}
                                </p>
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => submit(undefined, true)}
                                >
                                    {t('ยืนยันการเปลี่ยนหัวหน้ากลุ่มสาระและบันทึก')}
                                </Button>
                            </div>
                        )}

                        <Field
                            label={t('รูปประจำตัว')}
                            error={e.avatar}
                            hint={t(
                                'JPG / PNG / WebP ไม่เกิน 5 MB · ระบบจะตัดภาพเป็นสี่เหลี่ยมจัตุรัสขนาด 160×160',
                            )}
                        >
                            <div className="flex items-center gap-3">
                                {user?.avatarUrl && !data.remove_avatar && (
                                    <img
                                        src={
                                            data.avatar
                                                ? URL.createObjectURL(
                                                      data.avatar,
                                                  )
                                                : user.avatarUrl
                                        }
                                        alt=""
                                        className="size-14 rounded-full object-cover"
                                    />
                                )}
                                <Input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(ev) =>
                                        setData(
                                            'avatar',
                                            ev.target.files?.[0] ?? null,
                                        )
                                    }
                                />
                            </div>
                            {user?.avatarUrl && (
                                <CheckField
                                    label={t('ลบรูป')}
                                    checked={data.remove_avatar}
                                    onChange={(v) =>
                                        setData('remove_avatar', v)
                                    }
                                />
                            )}
                        </Field>
                        {role === 'supervisor' && (
                            <Field
                                label={t('ลายเซ็น (ใช้ในเอกสารส่งออก)')}
                                error={e.signature}
                                hint={t('PNG พื้นโปร่งใส หรือ JPG ไม่เกิน 1 MB')}
                            >
                                {user?.hasSignature && (
                                    <img
                                        src={signatureRoute(user.id).url}
                                        alt={t('ลายเซ็นปัจจุบัน')}
                                        className="mb-2 h-14 rounded border bg-white object-contain p-1"
                                    />
                                )}
                                <Input
                                    type="file"
                                    accept="image/png,image/jpeg"
                                    onChange={(ev) =>
                                        setData(
                                            'signature',
                                            ev.target.files?.[0] ?? null,
                                        )
                                    }
                                />
                            </Field>
                        )}
                    </Section>
                )}

                <div className="flex gap-2">
                    <Button type="submit" disabled={processing}>
                        {processing ? <Spinner /> : <Save />} {t('บันทึก')}
                    </Button>
                    <Button variant="outline" asChild>
                        <Link href={user ? show(user.id) : index()}>
                            {t('ยกเลิก')}
                        </Link>
                    </Button>
                </div>
            </form>
        </>
    );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="rounded-xl border bg-card p-5">
            <h2 className="mb-4 font-semibold">{title}</h2>
            <div className="grid gap-4 sm:grid-cols-2">{children}</div>
        </section>
    );
}

function Field({
    label,
    error,
    hint,
    children,
}: {
    label: string;
    error?: string;
    hint?: string;
    children: ReactNode;
}) {
    return (
        <div className="space-y-1.5">
            <Label>{label}</Label>
            {children}
            {hint && !error && (
                <p className="text-xs text-muted-foreground">{hint}</p>
            )}
            <InputError message={error} />
        </div>
    );
}

function CheckField({
    label,
    checked,
    disabled,
    onChange,
}: {
    label: string;
    checked: boolean;
    disabled?: boolean;
    onChange: (value: boolean) => void;
}) {
    return (
        <label className="flex items-center gap-2 text-sm">
            <Checkbox
                checked={checked}
                disabled={disabled}
                onCheckedChange={(v) => onChange(v === true)}
            />
            {label}
        </label>
    );
}

function SelectInput({
    value,
    onChange,
    options,
    placeholder,
    allowEmpty = false,
    translate = true,
}: {
    value: string;
    onChange: (value: string) => void;
    options: string[];
    placeholder?: string;
    allowEmpty?: boolean;
    /** fixed vocabulary (position, rank, …) is shown translated; name prefixes are not */
    translate?: boolean;
}) {
    const { t } = useTranslation();

    return (
        <select
            className={cn(selectClass, 'w-full')}
            value={value}
            onChange={(ev) => onChange(ev.target.value)}
        >
            {(allowEmpty || value === '') && (
                <option value="">{placeholder ?? '—'}</option>
            )}
            {options.map((o) => (
                <option key={o} value={o}>
                    {translate ? t(o) : o}
                </option>
            ))}
        </select>
    );
}

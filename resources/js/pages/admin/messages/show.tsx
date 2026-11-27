import { Form, Head, Link, router } from '@inertiajs/react';
import { Reply, Trash2, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { PageHeader, selectClass } from '@/components/admin/page-header';
import { AccountStatus, RoleBadge } from '@/components/admin/role-badge';
import { MessageStatus } from '@/components/contact/message-status';
import type { ContactMessage } from '@/components/contact/message-status';
import InputError from '@/components/input-error';
import { firstNameOf } from '@/components/org-chart/org-node';
import { PersonPhoto } from '@/components/person-photo';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { formatThaiDateTime } from '@/lib/thai-date';
import { destroy, index, update } from '@/routes/admin/messages';
import { show as userShow } from '@/routes/admin/users';

type Props = {
    message: ContactMessage;
    sender: {
        id: number;
        name: string;
        username: string | null;
        email: string;
        role: string | null;
        department: string | null;
        position: string | null;
        isActive: boolean;
        avatarUrl: string | null;
    } | null;
    statuses: Record<string, string>;
};

/** One ติดต่อผู้ดูแลระบบ message: read it, reply, set the status (docs/admin.md §14). */
export default function MessageShow({ message, sender, statuses }: Props) {
    const { t } = useTranslation();
    const [deleting, setDeleting] = useState(false);

    return (
        <>
            <Head title={message.subject} />
            <PageHeader
                back={{ href: index().url, label: 'ข้อความจากผู้ใช้' }}
                title={message.subject}
                description={
                    <span className="flex flex-wrap items-center gap-2">
                        <MessageStatus
                            status={message.status}
                            label={message.statusLabel}
                        />
                        {message.categoryLabel} ·{' '}
                        {formatThaiDateTime(message.createdAt)}
                    </span>
                }
                actions={
                    <Button
                        variant="outline"
                        className="text-destructive"
                        onClick={() => setDeleting(true)}
                    >
                        <Trash2 /> {t('ลบข้อความ')}
                    </Button>
                }
            />

            <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
                <div className="flex flex-col gap-4">
                    <section className="rounded-xl border bg-card p-5">
                        <p className="mb-2 text-sm font-semibold text-muted-foreground">
                            {t('ข้อความ')}
                        </p>
                        <p className="whitespace-pre-line">{message.body}</p>
                    </section>

                    <section className="rounded-xl border bg-card p-5">
                        <h2 className="mb-3 flex items-center gap-2 font-semibold">
                            <Reply className="size-5 text-primary" />
                            {t('ตอบกลับ')}
                        </h2>
                        {message.reply && (
                            <p className="mb-3 text-xs text-muted-foreground">
                                {t('ตอบล่าสุดโดย {{name}} เมื่อ {{date}}', {
                                    name: message.repliedBy ?? '—',
                                    date: formatThaiDateTime(message.repliedAt),
                                })}
                            </p>
                        )}
                        <Form
                            {...update.form(message.id)}
                            options={{ preserveScroll: true }}
                            className="grid gap-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div className="grid gap-2">
                                        <Label htmlFor="reply">
                                            {t('คำตอบถึงผู้ส่ง')}
                                        </Label>
                                        <Textarea
                                            id="reply"
                                            name="reply"
                                            rows={6}
                                            maxLength={3000}
                                            defaultValue={message.reply ?? ''}
                                            placeholder={t(
                                                'กรอกคำตอบ — ผู้ส่งจะเห็นคำตอบในหน้าติดต่อผู้ดูแลระบบ พร้อมการแจ้งเตือนที่เมนู',
                                            )}
                                            aria-invalid={!!errors.reply}
                                        />
                                        <InputError message={errors.reply} />
                                    </div>
                                    <div className="flex flex-wrap items-end gap-3">
                                        <div className="grid gap-2">
                                            <Label htmlFor="status">
                                                {t('สถานะ')}
                                            </Label>
                                            <select
                                                id="status"
                                                name="status"
                                                defaultValue={
                                                    message.status === 'new'
                                                        ? 'in_progress'
                                                        : message.status
                                                }
                                                className={selectClass}
                                            >
                                                {Object.entries(statuses).map(
                                                    ([key, label]) => (
                                                        <option
                                                            key={key}
                                                            value={key}
                                                        >
                                                            {label}
                                                        </option>
                                                    ),
                                                )}
                                            </select>
                                        </div>
                                        <Button
                                            type="submit"
                                            disabled={processing}
                                        >
                                            {processing && <Spinner />}
                                            {t('บันทึก')}
                                        </Button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </section>
                </div>

                <aside className="self-start rounded-xl border bg-card p-5 text-sm">
                    <p className="mb-3 flex items-center gap-2 font-semibold">
                        <UserRound className="size-4 text-primary" />
                        {t('ผู้ส่ง')}
                    </p>
                    {sender ? (
                        <dl className="grid gap-2">
                            <div className="flex items-center gap-3">
                                <PersonPhoto
                                    src={sender.avatarUrl}
                                    name={sender.name}
                                    firstName={firstNameOf(sender.name)}
                                    size={56}
                                    className="border-2 border-primary/20"
                                />
                                <div className="min-w-0">
                                    <dt className="text-xs text-muted-foreground">
                                        {t('ชื่อ')}
                                    </dt>
                                    <dd className="font-medium">
                                        {sender.name}
                                    </dd>
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <RoleBadge role={sender.role} />
                                <AccountStatus
                                    isActive={sender.isActive}
                                    mustChangePassword={false}
                                />
                            </div>
                            {sender.position && (
                                <div>
                                    <dt className="text-xs text-muted-foreground">
                                        {t('ตำแหน่ง · กลุ่มสาระ')}
                                    </dt>
                                    <dd>
                                        {[sender.position, sender.department]
                                            .filter((v): v is string => !!v)
                                            .map((v) => t(v))
                                            .join(' · ')}
                                    </dd>
                                </div>
                            )}
                            <div>
                                <dt className="text-xs text-muted-foreground">
                                    {t('ชื่อผู้ใช้ · อีเมล')}
                                </dt>
                                <dd className="break-all">
                                    {[sender.username, sender.email]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </dd>
                            </div>
                            <Link
                                href={userShow(sender.id)}
                                className="mt-1 text-sm font-medium text-primary hover:underline"
                            >
                                {t('เปิดหน้าผู้ใช้')}
                            </Link>
                        </dl>
                    ) : (
                        <p className="text-muted-foreground">
                            {t('บัญชีผู้ส่งถูกลบแล้ว')}
                        </p>
                    )}
                </aside>
            </div>

            <ConfirmDialog
                open={deleting}
                onOpenChange={setDeleting}
                title={t('ลบข้อความนี้?')}
                description={t('ข้อความและคำตอบจะถูกลบถาวร ผู้ส่งจะไม่เห็นข้อความนี้อีก')}
                confirmLabel={t('ลบข้อความ')}
                destructive
                onConfirm={() => router.delete(destroy(message.id).url)}
            />
        </>
    );
}

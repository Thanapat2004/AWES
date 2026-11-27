import { Form, Head } from '@inertiajs/react';
import { Inbox, MessageSquareText, Send } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { selectClass } from '@/components/admin/page-header';
import {
    MessageStatus,
    NewReplyChip,
} from '@/components/contact/message-status';
import type { ContactMessage } from '@/components/contact/message-status';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { formatThaiDateTime } from '@/lib/thai-date';
import { store } from '@/routes/contact';

type Props = {
    messages: (ContactMessage & { isNewReply: boolean })[];
    categories: { key: string; label: string }[];
};

const BODY_MAX = 3000;

/** ติดต่อผู้ดูแลระบบ — send a message to the admins and follow their replies (docs/admin.md §14). */
export default function Contact({ messages, categories }: Props) {
    const { t } = useTranslation();
    const [length, setLength] = useState(0);

    return (
        <>
            <Head title={t('ติดต่อผู้ดูแลระบบ')} />
            <div className="mx-auto max-w-6xl">
                <div className="mb-6">
                    <h1 className="page-title text-2xl font-semibold">
                        {t('ติดต่อผู้ดูแลระบบ')}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        {t(
                            'แจ้งปัญหาการใช้งาน ขอแก้ไขข้อมูล หรือสอบถามเกี่ยวกับระบบ — ผู้ดูแลระบบจะตอบกลับทางหน้านี้',
                        )}
                    </p>
                </div>

                <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                    <section className="self-start rounded-xl border bg-card p-5">
                        <h2 className="mb-4 flex items-center gap-2 font-semibold">
                            <MessageSquareText className="size-5 text-primary" />
                            {t('ส่งข้อความใหม่')}
                        </h2>
                        <Form
                            {...store.form()}
                            resetOnSuccess
                            onSuccess={() => setLength(0)}
                            className="grid gap-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div className="grid gap-2">
                                        <Label htmlFor="category">
                                            {t('หัวข้อ')}
                                        </Label>
                                        <select
                                            id="category"
                                            name="category"
                                            defaultValue=""
                                            required
                                            aria-invalid={!!errors.category}
                                            className={selectClass}
                                        >
                                            <option value="" disabled>
                                                {t('— เลือกหัวข้อ —')}
                                            </option>
                                            {categories.map((c) => (
                                                <option
                                                    key={c.key}
                                                    value={c.key}
                                                >
                                                    {c.label}
                                                </option>
                                            ))}
                                        </select>
                                        <InputError message={errors.category} />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="subject">
                                            {t('เรื่อง')}
                                        </Label>
                                        <Input
                                            id="subject"
                                            name="subject"
                                            maxLength={150}
                                            required
                                            placeholder={t(
                                                'เช่น ไม่สามารถเข้าแบบประเมินได้, ขอแก้ไขกลุ่มสาระ',
                                            )}
                                            aria-invalid={!!errors.subject}
                                        />
                                        <InputError message={errors.subject} />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="body">
                                            {t('รายละเอียด')}
                                        </Label>
                                        <Textarea
                                            id="body"
                                            name="body"
                                            rows={7}
                                            maxLength={BODY_MAX}
                                            required
                                            onChange={(e) =>
                                                setLength(e.target.value.length)
                                            }
                                            placeholder={t(
                                                'กรุณาอธิบายปัญหาหรือสิ่งที่ต้องการโดยละเอียด เช่น ขั้นตอนที่ดำเนินการ ปัญหาที่พบ และหน้าที่ใช้งาน',
                                            )}
                                            aria-invalid={!!errors.body}
                                        />
                                        <div className="flex justify-between gap-2">
                                            <InputError message={errors.body} />
                                            <span className="ml-auto text-xs text-muted-foreground">
                                                {length}/{BODY_MAX}
                                            </span>
                                        </div>
                                    </div>

                                    <Button
                                        type="submit"
                                        disabled={processing}
                                        className="justify-self-start"
                                    >
                                        {processing ? <Spinner /> : <Send />}
                                        {t('ส่งข้อความ')}
                                    </Button>
                                </>
                            )}
                        </Form>
                    </section>

                    <section>
                        <h2 className="mb-3 flex items-center gap-2 font-semibold">
                            <Inbox className="size-5 text-primary" />
                            {t('ข้อความของท่าน')}
                            <span className="text-sm font-normal text-muted-foreground">
                                ({messages.length})
                            </span>
                        </h2>
                        {messages.length === 0 ? (
                            <p className="rounded-xl border border-dashed bg-card p-10 text-center text-sm text-muted-foreground">
                                {t('ยังไม่มีข้อความ')}
                            </p>
                        ) : (
                            <ul className="flex flex-col gap-3">
                                {messages.map((m) => (
                                    <MessageCard key={m.id} message={m} />
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            </div>
        </>
    );
}

function MessageCard({
    message: m,
}: {
    message: ContactMessage & { isNewReply: boolean };
}) {
    const { t } = useTranslation();

    return (
        <li className="rounded-xl border bg-card p-4">
            <div className="mb-1 flex flex-wrap items-center gap-2">
                <MessageStatus status={m.status} label={m.statusLabel} />
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
                    {m.categoryLabel}
                </span>
                <span className="ml-auto text-xs text-muted-foreground">
                    {formatThaiDateTime(m.createdAt)}
                </span>
            </div>
            <p className="font-semibold">{m.subject}</p>
            <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">
                {m.body}
            </p>

            {m.reply ? (
                <div className="mt-3 rounded-lg border-l-4 border-primary bg-primary/5 px-4 py-3">
                    <p className="mb-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-primary">
                        {t('คำตอบจากผู้ดูแลระบบ')}
                        {m.isNewReply && <NewReplyChip />}
                        <span className="font-normal text-muted-foreground">
                            {[m.repliedBy, formatThaiDateTime(m.repliedAt)]
                                .filter(Boolean)
                                .join(' · ')}
                        </span>
                    </p>
                    <p className="text-sm whitespace-pre-line">{m.reply}</p>
                </div>
            ) : (
                m.status !== 'resolved' && (
                    <p className="mt-3 text-xs text-muted-foreground">
                        {t('รอการตอบกลับจากผู้ดูแลระบบ')}
                    </p>
                )
            )}
        </li>
    );
}

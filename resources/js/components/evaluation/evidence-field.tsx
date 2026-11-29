import { Loader2, Paperclip, X, Eye, Download } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useEvaluation } from '@/components/evaluation/evaluation-context';
import { EvidencePreview } from '@/components/evaluation/evidence-preview';
import { FieldError } from '@/components/evaluation/fields';
import { xsrfToken } from '@/lib/csrf';
import { FileTypeIcon } from '@/components/file-type-icon';
import { cn } from '@/lib/utils';
import EvidenceController from '@/actions/App/Http/Controllers/Teacher/EvidenceController';
import type { Evidence } from '@/types/evaluation';

const ACCEPT = '.pdf,.jpg,.jpeg,.png,.docx,.xlsx';
const MAX_BYTES = 10 * 1024 * 1024;

function formatSize(bytes: number): string {
    return bytes >= 1024 * 1024
        ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
        : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

const isImage = (name: string) => /\.(jpe?g|png)$/i.test(name);

const evidenceUrl = (evaluationId: number, path: string) => {
    const file = path.split('/').pop() ?? '';
    return EvidenceController.show({ evaluation: evaluationId, file }).url;
};

type Props = {
    files: Evidence[];
    onChange: (files: Evidence[]) => void;
    required?: boolean;
    /** Error key from EvaluationCompleteness, e.g. c1.part1.0.evidence */
    name: string;
    hint?: string;
};

export function EvidenceField({
    files,
    onChange,
    required = false,
    name,
    hint,
}: Props) {
    const { t } = useTranslation();
    const { evaluation, readOnly, saveNow } = useEvaluation();
    const inputRef = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [dragging, setDragging] = useState(false);
    const [preview, setPreview] = useState<number | null>(null);

    const upload = async (list: FileList | null) => {
        if (!list?.length) {
            return;
        }

        setError(null);
        const added: Evidence[] = [];

        for (const file of Array.from(list)) {
            if (file.size > MAX_BYTES) {
                setError(
                    t('{{name}}: ไฟล์ต้องมีขนาดไม่เกิน 10 MB', {
                        name: file.name,
                    }),
                );
                continue;
            }

            setUploading((n) => n + 1);

            try {
                const body = new FormData();
                body.append('file', file);
                const response = await fetch(
                    EvidenceController.store(evaluation.id).url,
                    {
                        method: 'POST',
                        body,
                        headers: {
                            Accept: 'application/json',
                            'X-XSRF-TOKEN': xsrfToken(),
                        },
                    },
                );
                const json = await response.json();

                if (!response.ok) {
                    setError(
                        json.errors?.file?.[0] ??
                            json.message ??
                            t('อัปโหลดไม่สำเร็จ'),
                    );
                    continue;
                }

                added.push(json as Evidence);
            } catch {
                setError(t('อัปโหลดไม่สำเร็จ กรุณาลองใหม่'));
            } finally {
                setUploading((n) => n - 1);
            }
        }

        if (added.length) {
            onChange([...files, ...added]);
            saveNow();
        }
    };

    const remove = async (file: Evidence) => {
        onChange(files.filter((f) => f.path !== file.path));
        saveNow();

        await fetch(EvidenceController.destroy(evaluation.id).url, {
            method: 'DELETE',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-XSRF-TOKEN': xsrfToken(),
            },
            body: JSON.stringify({ path: file.path }),
        }).catch(() => undefined);
    };

    const download = (file: Evidence) => {
        const url = evidenceUrl(evaluation.id, file.path);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        a.click();
    };

    return (
        <div data-error-for={name} className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
                {files.map((file, index) => (
                    <span
                        key={file.path}
                        className="inline-flex max-w-full items-center gap-1.5 rounded-lg border bg-muted p-1.5 pr-2 text-xs"
                    >
                        {/* the whole chip (thumbnail + name) opens the viewer */}
                        <button
                            type="button"
                            onClick={() => setPreview(index)}
                            title={t('เปิดดู {{name}}', { name: file.name })}
                            className="flex min-w-0 items-center gap-2 rounded-md text-left hover:bg-card focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <FileTypeIcon
                                name={file.name}
                                preview={
                                    isImage(file.name)
                                        ? evidenceUrl(evaluation.id, file.path)
                                        : null
                                }
                                size={readOnly ? 44 : 32}
                                className="mr-1"
                            />
                            <span className="min-w-0">
                                <span className="block max-w-[14rem] truncate font-medium text-primary underline-offset-2 hover:underline">
                                    {file.name}
                                </span>
                                <span className="text-muted-foreground">
                                    {formatSize(file.size)} · {t('กดเพื่อเปิดดู')}
                                </span>
                            </span>
                        </button>
                        {!readOnly && (
                            <button
                                type="button"
                                onClick={() => remove(file)}
                                aria-label={t('ลบ {{name}}', {
                                    name: file.name,
                                })}
                                className="rounded p-0.5 text-muted-foreground hover:bg-error-container hover:text-destructive"
                            >
                                <X className="size-3.5" />
                            </button>
                        )}
                    </span>
                ))}
                {required && files.length === 0 && (
                    <span className="inline-flex items-center gap-1 rounded bg-error-container px-2 py-1 text-xs font-semibold text-destructive">
                        <Paperclip className="size-3" />
                        {t('ต้องแนบ')}
                    </span>
                )}
                {readOnly && files.length === 0 && !required && (
                    <span className="text-xs text-muted-foreground">
                        {t('ไม่มีไฟล์แนบ')}
                    </span>
                )}
            </div>

            {!readOnly && (
                <div
                    onDragOver={(e) => {
                        e.preventDefault();
                        setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                        e.preventDefault();
                        setDragging(false);
                        void upload(e.dataTransfer.files);
                    }}
                    className={cn(
                        'flex items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground transition-colors',
                        dragging && 'border-primary bg-primary/5',
                    )}
                >
                    {uploading > 0 ? (
                        <Loader2 className="size-4 animate-spin text-primary" />
                    ) : (
                        <Paperclip className="size-4" />
                    )}
                    <span>
                        {hint ?? t('ลากไฟล์มาวาง หรือ')}{' '}
                        <button
                            type="button"
                            onClick={() => inputRef.current?.click()}
                            className="font-medium text-primary hover:underline"
                        >
                            {t('เลือกไฟล์')}
                        </button>{' '}
                        (PDF, JPG, PNG, DOCX, XLSX ≤ 10 MB)
                    </span>
                    <input
                        ref={inputRef}
                        type="file"
                        multiple
                        accept={ACCEPT}
                        className="hidden"
                        onChange={(e) => {
                            void upload(e.target.files);
                            e.target.value = '';
                        }}
                    />
                </div>
            )}
            {error && <p className="text-xs text-destructive">{error}</p>}
            <FieldError name={name} />
            <EvidencePreview
                files={files}
                index={preview}
                onIndexChange={setPreview}
            />
        </div>
    );
}

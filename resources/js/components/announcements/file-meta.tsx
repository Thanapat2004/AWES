import {
    File,
    FileArchive,
    FileImage,
    FileSpreadsheet,
    FileText,
    Presentation,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export function formatBytes(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(0)} KB`;
    }

    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function fileIcon(name: string, kind: string): LucideIcon {
    const ext = name.split('.').pop()?.toLowerCase();

    if (kind === 'image') {
        return FileImage;
    }

    if (kind === 'pdf' || ext === 'docx') {
        return FileText;
    }

    if (ext === 'xlsx') {
        return FileSpreadsheet;
    }

    if (ext === 'pptx') {
        return Presentation;
    }

    if (ext === 'zip') {
        return FileArchive;
    }

    return File;
}

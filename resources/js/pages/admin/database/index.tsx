import { Head, Link } from '@inertiajs/react';
import { DatabaseBackup, ExternalLink, Table2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_OVERVIEW, PageHeader } from '@/components/admin/page-header';
import { formatBytes } from '@/components/announcements/file-meta';
import { TablePanel } from '@/components/table-panel';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { download as backupDownload } from '@/routes/admin/backup';
import { table as tableRoute } from '@/routes/admin/database';

type TableSummary = {
    name: string;
    label: string;
    mode: 'crud' | 'read' | 'read_delete' | 'count';
    warn: boolean;
    rows: number;
    bytes: number | null;
    screen: string | null;
};

const MODES: Record<TableSummary['mode'], string> = {
    crud: 'แก้ไขได้',
    read: 'อ่านอย่างเดียว',
    read_delete: 'อ่าน / ลบ',
    count: 'นับจำนวนเท่านั้น',
};

export default function DatabaseIndex({ tables }: { tables: TableSummary[] }) {
    const { t } = useTranslation();
    const totalRows = tables.reduce((sum, tbl) => sum + tbl.rows, 0);

    return (
        <>
            <Head title={t('ฐานข้อมูล')} />
            <PageHeader
                back={ADMIN_OVERVIEW}
                title={t('ฐานข้อมูล')}
                description={t(
                    'ดูและแก้ไขข้อมูลได้เฉพาะตารางที่อนุญาต · คอลัมน์ข้อมูลลับ (รหัสผ่าน, token, 2FA) จะไม่แสดงและไม่สามารถแก้ไขได้ · ไม่มีช่องสำหรับกรอกคำสั่ง SQL · ทุกการแก้ไขจะถูกบันทึกใน Log และต้องยืนยันรหัสผ่าน',
                )}
            />
            <p className="mb-4 rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-sm text-sky-900">
                {t(
                    'ไฟล์สำรองประกอบด้วย CSV ของทุกตารางในรายการนี้ (ไม่รวมรหัสผ่าน) · หากต้องการสำรองข้อมูลเต็มรูปแบบ (รวมไฟล์แนบ) กรุณาใช้ Backup Manager ของ Plesk',
                )}
            </p>
            <TablePanel
                title={t('รายการตาราง')}
                meta={[
                    t('{{n}} ตาราง', { n: tables.length }),
                    t('รวม {{n}} แถว', {
                        n: totalRows.toLocaleString('th-TH'),
                    }),
                ]}
                actions={
                    <Button variant="outline" asChild>
                        <a href={backupDownload().url}>
                            <DatabaseBackup /> {t('สำรองข้อมูล (ZIP)')}
                        </a>
                    </Button>
                }
            >
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t('ตาราง')}</TableHead>
                            <TableHead className="text-right">
                                {t('จำนวนแถว')}
                            </TableHead>
                            <TableHead className="text-right">
                                {t('ขนาด')}
                            </TableHead>
                            <TableHead>{t('สิทธิ์')}</TableHead>
                            <TableHead>{t('หน้าจัดการเฉพาะ')}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {tables.map((tbl) => (
                            <TableRow key={tbl.name}>
                                <TableCell>
                                    {tbl.mode === 'count' ? (
                                        <span className="flex items-center gap-2">
                                            <Table2 className="size-4 text-muted-foreground" />
                                            <span>
                                                <span className="block font-medium">
                                                    {tbl.label}
                                                </span>
                                                <code className="text-xs text-muted-foreground">
                                                    {tbl.name}
                                                </code>
                                            </span>
                                        </span>
                                    ) : (
                                        <Link
                                            href={tableRoute(tbl.name)}
                                            className="flex items-center gap-2 hover:underline"
                                        >
                                            <Table2 className="size-4 text-muted-foreground" />
                                            <span>
                                                <span className="block font-medium">
                                                    {tbl.label}
                                                </span>
                                                <code className="text-xs text-muted-foreground">
                                                    {tbl.name}
                                                </code>
                                            </span>
                                        </Link>
                                    )}
                                </TableCell>
                                <TableCell className="text-right tabular-nums">
                                    {tbl.rows.toLocaleString('th-TH')}
                                </TableCell>
                                <TableCell className="text-right text-xs text-muted-foreground tabular-nums">
                                    {tbl.bytes !== null
                                        ? formatBytes(tbl.bytes)
                                        : '—'}
                                </TableCell>
                                <TableCell className="text-xs">
                                    {t(MODES[tbl.mode])}
                                    {tbl.warn && (
                                        <span className="ml-1 rounded bg-amber-400 px-1 text-amber-950">
                                            {t('ข้อควรระวัง')}
                                        </span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    {tbl.screen && (
                                        <Link
                                            href={tbl.screen}
                                            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                                        >
                                            <ExternalLink className="size-3" />{' '}
                                            {t('เปิดหน้าจัดการ')}
                                        </Link>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TablePanel>
        </>
    );
}

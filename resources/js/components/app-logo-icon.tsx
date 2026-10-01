import { GraduationCap } from 'lucide-react';

/** โลโก้ระบบประเมินภาระงานครูโรงเรียนพานพิทยาคม — ไอคอนเดียวกับ sidebar */
export default function AppLogoIcon({ className }: { className?: string }) {
    return (
        <span className="flex size-14 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <GraduationCap className={className ?? 'size-8'} />
        </span>
    );
}

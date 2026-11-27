import { usePage } from '@inertiajs/react';
import { cn } from '@/lib/utils';

/** ตราโรงเรียนพานพิทยาคม (public/images/school-emblem.*) — the system logo everywhere. Size via className. */
export default function AppLogoIcon({ className }: { className?: string }) {
    const { school } = usePage().props;

    return (
        <picture
            className={cn('inline-block shrink-0', className ?? 'size-14')}
        >
            <source srcSet="/images/school-emblem.webp" type="image/webp" />
            <img
                src="/images/school-emblem.png"
                alt={school.name}
                width={192}
                height={192}
                className="size-full rounded-full object-contain drop-shadow-sm"
            />
        </picture>
    );
}

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

const LEADING_VOWELS = /^[เแโใไ]/u;

/** First consonant of the Thai first name (skips leading vowels such as เ in เมธัส). */
export function thaiInitial(firstName: string): string {
    return Array.from(firstName.replace(LEADING_VOWELS, ''))[0] ?? '';
}

/**
 * Round photo of a person (docs/avatars.md §3); falls back to the Thai initial when there is no photo
 * or it fails to load. `size` is in CSS px so it does not grow with the 112.5% root font size.
 */
export function PersonPhoto({
    src,
    name,
    firstName,
    size,
    className,
}: {
    src: string | null | undefined;
    /** ชื่อ-สกุล — used as alt text */
    name: string;
    firstName: string;
    size: number;
    className?: string;
}) {
    return (
        <Avatar
            className={cn('shrink-0', className)}
            style={{ width: size, height: size, fontSize: size * 0.4 }}
        >
            {src && (
                <AvatarImage
                    src={src}
                    alt={name}
                    width={size}
                    height={size}
                    loading="lazy"
                    className="object-cover"
                />
            )}
            <AvatarFallback className="bg-primary/10 font-semibold text-primary">
                {thaiInitial(firstName)}
            </AvatarFallback>
        </Avatar>
    );
}

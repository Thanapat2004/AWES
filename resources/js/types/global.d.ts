import type { Auth } from '@/types/auth';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            locale: 'th' | 'en' | 'zh';
            locales: Record<string, string>;
            brand: {
                full: string;
                line1: string;
                line2: string;
                name_en: string;
                acronym: string;
            };
            school: {
                name: string;
                name_en: string;
                initials: string;
                address: string;
                email_domain: string;
                support_name: string;
                support_phone: string | null;
            };
            currentTerm: string | null;
            auth: Auth;
            sidebarOpen: boolean;
            [key: string]: unknown;
        };
    }
}

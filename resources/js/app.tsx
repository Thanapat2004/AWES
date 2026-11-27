import '@/i18n';
import { createInertiaApp } from '@inertiajs/react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import AdminLayout from '@/layouts/admin-layout';
import AuthLayout from '@/layouts/auth-layout';
import TeacherLayout from '@/layouts/teacher-layout';
import i18n, { applyLocale } from '@/i18n';

const appName =
    import.meta.env.VITE_APP_NAME || 'ระบบประเมินภาระงานครูโรงเรียนพานพิทยาคม';

void createInertiaApp({
    title: (title) =>
        title ? `${title} - ${i18n.t(appName)}` : i18n.t(appName),
    layout: (name) => {
        switch (true) {
            case name.startsWith('auth/'):
            case name === 'teacher/no-profile':
                return AuthLayout;
            case name.startsWith('admin/'):
                return AdminLayout;
            default:
                return TeacherLayout;
        }
    },
    strictMode: true,
    withApp(app, { page }) {
        // SSR renders each request with its own language; the browser starts in the page's language
        applyLocale(page.props.locale);

        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#4B5563',
    },
});

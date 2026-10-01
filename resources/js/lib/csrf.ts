/** Laravel's XSRF-TOKEN cookie, for fetch() calls made outside Inertia. */
export function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/);

    return match ? decodeURIComponent(match[1]) : '';
}

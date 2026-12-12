import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/settings/license')({
	component: lazyRouteComponent(() => import('@/admin/pages/settings/LicenseSettings')),
});

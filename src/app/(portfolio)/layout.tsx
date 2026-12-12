import { RouteGuard, SiteShell } from '@/app/components';

export default function PortfolioLayout({ children }: { children: React.ReactNode }) {
	return (
		<SiteShell>
			<RouteGuard>
				{children}
			</RouteGuard>
		</SiteShell>
	);
}

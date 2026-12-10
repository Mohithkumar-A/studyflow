import { cn } from '@/lib/utils';

export function Skeleton({ className }: { className?: string }) {
	return <div className={cn('animate-pulse rounded-xl bg-gray-800/80', className)} />;
}

export function EmptyState({
	title,
	description,
	action,
}: {
	title: string;
	description: string;
	action?: React.ReactNode;
}) {
	return (
		<div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-800 bg-gray-900/40 px-6 py-12 text-center">
			<p className="text-base font-medium text-gray-200">{title}</p>
			<p className="mt-1 max-w-md text-sm text-gray-400">{description}</p>
			{action && <div className="mt-4">{action}</div>}
		</div>
	);
}


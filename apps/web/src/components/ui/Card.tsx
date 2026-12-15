import * as React from 'react';
import { cn } from '@/lib/utils';

export function Card({
	className,
	...props
}: React.HTMLAttributes<HTMLDivElement>) {
	return (
		<div
			className={cn(
				'rounded-2xl border border-gray-800 bg-gray-900/90 p-4 shadow-sm sm:p-5',
				className,
			)}
			{...props}
		/>
	);
}

export function CardHeader({
	className,
	...props
}: React.HTMLAttributes<HTMLDivElement>) {
	return <div className={cn('mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-4 sm:gap-3', className)} {...props} />;
}

export function CardTitle({
	className,
	...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
	return <h3 className={cn('text-base font-semibold text-white', className)} {...props} />;
}


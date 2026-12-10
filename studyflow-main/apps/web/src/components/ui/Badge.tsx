import * as React from 'react';
import { cn } from '@/lib/utils';

const VARIANT_MAP = {
	default: 'bg-gray-800 text-gray-300 border-gray-700',
	blue: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
	green: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
	amber: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
	red: 'bg-red-500/15 text-red-400 border-red-500/30',
	purple: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
} as const;

export function Badge({
	variant = 'default',
	className,
	...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: keyof typeof VARIANT_MAP }) {
	return (
		<span
			className={cn(
				'inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-medium',
				VARIANT_MAP[variant],
				className,
			)}
			{...props}
		/>
	);
}


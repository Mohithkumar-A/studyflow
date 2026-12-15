import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
	className,
	children,
	title,
	...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & { title?: string }) {
	return (
		<DialogPrimitive.Portal>
			<DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
			<DialogPrimitive.Content
				className={cn(
					'fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-2xl border border-gray-800 bg-gray-900 p-4 shadow-2xl focus:outline-none sm:w-[calc(100%-2rem)] sm:p-6',
					className,
				)}
				{...props}
			>
				{title && (
					<div className="mb-4 flex items-center justify-between">
						<DialogPrimitive.Title className="text-lg font-semibold text-white">
							{title}
						</DialogPrimitive.Title>
						<DialogPrimitive.Close
							aria-label="Close dialog"
							className="rounded-lg p-1 text-gray-400 hover:bg-gray-800 hover:text-white"
						>
							<X className="h-4 w-4" />
						</DialogPrimitive.Close>
					</div>
				)}
				{children}
			</DialogPrimitive.Content>
		</DialogPrimitive.Portal>
	);
}


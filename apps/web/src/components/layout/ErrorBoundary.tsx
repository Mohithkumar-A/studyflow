import React from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface State {
	hasError: boolean;
	message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
	override state: State = { hasError: false, message: '' };

	static getDerivedStateFromError(error: Error): State {
		return { hasError: true, message: error.message };
	}

	override render() {
		if (this.state.hasError) {
			return (
				<div className="flex min-h-[50vh] items-center justify-center p-6">
					<Card className="max-w-md text-center">
						<h2 className="text-lg font-semibold text-white">Something went wrong</h2>
						<p className="mt-2 text-sm text-gray-400">{this.state.message}</p>
						<Button className="mt-4" onClick={() => window.location.reload()}>
							Reload page
						</Button>
					</Card>
				</div>
			);
		}
		return this.props.children;
	}
}


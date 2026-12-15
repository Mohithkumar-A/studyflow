import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Sparkles, Plus, Timer } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { CURATED_QUOTES, getTimeGreeting } from '../dashboardHelpers';

interface GreetingCardProps {
	userName: string;
	pendingCount: number;
	todayClassCount: number;
}

export function GreetingCard({ userName, pendingCount, todayClassCount }: GreetingCardProps) {
	const now = new Date();
	const greeting = getTimeGreeting(now.getHours());
	const formattedDate = new Intl.DateTimeFormat('en-IN', {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
	}).format(now);

	return (
		<Card className="border-blue-500/20 bg-gradient-to-r from-gray-900 via-blue-950/25 to-gray-900">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div className="min-w-0">
					<p className="text-xs font-medium uppercase tracking-wider text-blue-400">
						{formattedDate}
					</p>
					<h1 className="mt-1 truncate text-xl font-bold text-white sm:text-2xl">
						{greeting}, {userName}
					</h1>
					<p className="mt-1 text-xs text-gray-400 sm:text-sm">
						{pendingCount} pending {pendingCount === 1 ? 'task' : 'tasks'} · {todayClassCount}{' '}
						{todayClassCount === 1 ? 'class' : 'classes'} today
					</p>
				</div>

				<div className="flex flex-wrap items-center gap-2">
					<Link
						to="/dashboard/tasks"
						className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-500"
					>
						<Plus className="h-3.5 w-3.5" />
						<span>Manage Tasks</span>
					</Link>
					<Link
						to="/dashboard/productivity"
						className="inline-flex items-center gap-1.5 rounded-xl border border-gray-700 bg-gray-800/80 px-3 py-2 text-xs font-medium text-gray-200 transition-colors hover:bg-gray-700"
					>
						<Timer className="h-3.5 w-3.5 text-purple-400" />
						<span>Focus Timer</span>
					</Link>
				</div>
			</div>
		</Card>
	);
}

interface QuoteBannerProps {
	pinnedQuote?: { text: string; author: string; category: string } | null;
}

export function QuoteBanner({ pinnedQuote }: QuoteBannerProps) {
	const defaultIdx = new Date().getDate() % CURATED_QUOTES.length;
	const [idx, setIdx] = useState(defaultIdx);
	const [usePinned, setUsePinned] = useState(Boolean(pinnedQuote));

	const activeQuote =
		usePinned && pinnedQuote ? pinnedQuote : CURATED_QUOTES[idx % CURATED_QUOTES.length]!;

	const handleRefresh = () => {
		setUsePinned(false);
		setIdx((prev) => (prev + 1) % CURATED_QUOTES.length);
	};

	return (
		<Card className="relative border-amber-500/20 bg-gradient-to-r from-gray-900 via-amber-950/20 to-gray-900">
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0 flex-1">
					<div className="mb-2 flex flex-wrap items-center gap-2">
						<Badge variant="amber" className="gap-1">
							<Sparkles className="h-3 w-3" />
							{activeQuote.category || 'Daily Quote'}
						</Badge>
						<Link
							to="/dashboard/quotes"
							className="text-xs text-amber-400/80 transition-colors hover:text-amber-300 hover:underline"
						>
							Quotes &amp; Notes
						</Link>
					</div>
					<p className="text-sm font-light italic leading-relaxed text-gray-100 sm:text-base lg:text-lg">
						&ldquo;{activeQuote.text}&rdquo;
					</p>
					{activeQuote.author && (
						<p className="mt-2 text-xs font-semibold text-amber-400">
							— {activeQuote.author}
						</p>
					)}
				</div>

				<button
					type="button"
					onClick={handleRefresh}
					title="Next quote"
					aria-label="Next quote"
					className="shrink-0 rounded-xl p-2 text-gray-400 transition-colors hover:bg-gray-800 hover:text-amber-400"
				>
					<RefreshCw className="h-4 w-4" />
				</button>
			</div>
		</Card>
	);
}

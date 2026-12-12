import { useQuery } from '@tanstack/react-query';
import { generateSwotReport } from '@studyflow/academic-engine';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/features/auth/AuthContext';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';

export function SwotPage() {
	const { user } = useAuth();
	const userId = user?.id ?? '';

	const { data: subjects = [] } = useQuery({
		queryKey: queryKeys.subjects(userId),
		queryFn: async () => {
			const [{ data: s }, { data: a }] = await Promise.all([
				supabase.from('subjects').select('*').eq('user_id', userId),
				supabase.from('assessments').select('*').eq('user_id', userId),
			]);
			const aMap = new Map((a ?? []).map((row) => [row.subject_id, row]));
			return (s ?? []).map((sub) => {
				const assess = aMap.get(sub.id);
				return {
					name: sub.name,
					totalScore: assess ? Number(assess.total_score) : null,
					grade: assess?.grade ?? 'N/A',
				};
			});
		},
		enabled: Boolean(userId),
	});

	const swot = generateSwotReport(subjects, []);
	const hasAny =
		swot.strengths.length +
			swot.weaknesses.length +
			swot.opportunities.length +
			swot.threats.length >
		0;

	const quadrants = [
		{ title: 'Strengths (>= 80%)', items: swot.strengths, badge: 'green' as const },
		{ title: 'Opportunities (60% - 79%)', items: swot.opportunities, badge: 'blue' as const },
		{ title: 'Weaknesses (< 60%)', items: swot.weaknesses, badge: 'amber' as const },
		{ title: 'Threats (< 50%)', items: swot.threats, badge: 'red' as const },
	];

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-2xl font-bold text-white">Academic SWOT Analysis</h1>
				<p className="text-sm text-gray-400">
					Deterministic strength, weakness, opportunity, and threat breakdown
				</p>
			</div>

			{!hasAny ? (
				<EmptyState
					title="No scored subjects yet"
					description="Enter marks in Grades or sync CA marks from eCampus to generate your SWOT report."
				/>
			) : (
				<div className="grid gap-6 md:grid-cols-2">
					{quadrants.map((q) => (
						<Card key={q.title}>
							<CardHeader>
								<CardTitle>{q.title}</CardTitle>
								<Badge variant={q.badge}>{q.items.length}</Badge>
							</CardHeader>
							{q.items.length === 0 ? (
								<p className="text-xs text-gray-500">No subjects in this quadrant.</p>
							) : (
								<ul className="space-y-2.5">
									{q.items.map((item) => (
										<li
											key={item.subject}
											className="rounded-xl border border-gray-800 bg-gray-950/70 p-3 text-sm"
										>
											<div className="flex items-center justify-between">
												<span className="font-medium text-white">{item.subject}</span>
												<Badge variant={q.badge}>
													{item.score.toFixed(1)}% ({item.grade})
												</Badge>
											</div>
											<p className="mt-1 text-xs text-gray-400">{item.recommendation}</p>
										</li>
									))}
								</ul>
							)}
						</Card>
					))}
				</div>
			)}
		</div>
	);
}


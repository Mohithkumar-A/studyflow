import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/features/auth/AuthContext';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { EChart } from '@/components/ui/EChart';
import { EmptyState } from '@/components/ui/EmptyState';

export function AnalyticsPage() {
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
			return (s ?? []).map((sub) => ({ ...sub, assessment: aMap.get(sub.id) ?? null }));
		},
		enabled: Boolean(userId),
	});

	const { data: results = [] } = useQuery({
		queryKey: queryKeys.results(userId),
		queryFn: async () => {
			const { data } = await supabase
				.from('semester_results')
				.select('*')
				.eq('user_id', userId)
				.order('semester_index', { ascending: true });
			return data ?? [];
		},
		enabled: Boolean(userId),
	});

	const gradeCounts = new Map<string, number>();
	for (const s of subjects) {
		if (s.credits === 0) continue;
		const status = s.assessment?.assessment_status;
		const g = status === 'pending' || !s.assessment ? 'Pending' : s.assessment.grade;
		gradeCounts.set(g, (gradeCounts.get(g) ?? 0) + 1);
	}

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-2xl font-bold text-white">Academic Analytics</h1>
				<p className="text-sm text-gray-400">Powered by Apache ECharts using live Supabase data</p>
			</div>

			{subjects.length === 0 && results.length === 0 ? (
				<EmptyState
					title="Insufficient academic data"
					description="Add subjects or sync your eCampus portal to visualize performance trends."
				/>
			) : (
				<div className="grid gap-6 lg:grid-cols-2">
					<Card>
						<CardHeader>
							<CardTitle>Subject Total Scores</CardTitle>
						</CardHeader>
						<EChart
							ariaLabel="Subject performance bar chart"
							option={{
								tooltip: { trigger: 'axis' },
								xAxis: {
									type: 'category',
									data: subjects.map((s) => s.code || s.name.slice(0, 12)),
									axisLabel: { color: '#9ca3af' },
								},
								yAxis: { type: 'value', max: 100, axisLabel: { color: '#9ca3af' } },
								series: [
									{
										type: 'bar',
										data: subjects.map((s) => Number(s.assessment?.total_score ?? 0)),
										itemStyle: { color: '#6366f1', borderRadius: [6, 6, 0, 0] },
									},
								],
							}}
						/>
					</Card>

					<Card>
						<CardHeader>
							<CardTitle>Grade Distribution</CardTitle>
						</CardHeader>
						<EChart
							ariaLabel="Grade distribution donut chart"
							option={{
								tooltip: { trigger: 'item' },
								series: [
									{
										type: 'pie',
										radius: ['45%', '72%'],
										data: [...gradeCounts.entries()].map(([name, value]) => ({ name, value })),
										label: { color: '#e5e7eb' },
									},
								],
							}}
						/>
					</Card>

					{results.length > 0 && (
						<Card className="lg:col-span-2">
							<CardHeader>
								<CardTitle>Semester-wise GPA Trend</CardTitle>
							</CardHeader>
							<EChart
								ariaLabel="Semester GPA trend line chart"
								option={{
									tooltip: { trigger: 'axis' },
									xAxis: {
										type: 'category',
										data: results.map((r) => `Sem ${r.semester_index}`),
										axisLabel: { color: '#9ca3af' },
									},
									yAxis: { type: 'value', min: 0, max: 10, axisLabel: { color: '#9ca3af' } },
									series: [
										{
											type: 'line',
											smooth: true,
											data: results.map((r) => Number(r.sem_cgpa ?? 0)),
											lineStyle: { color: '#10b981', width: 3 },
											itemStyle: { color: '#10b981' },
										},
									],
								}}
							/>
						</Card>
					)}
				</div>
			)}
		</div>
	);
}


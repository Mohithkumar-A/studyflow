import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/features/auth/AuthContext';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';

export function ResultsPage() {
	const { user } = useAuth();
	const userId = user?.id ?? '';

	const { data: semesters = [] } = useQuery({
		queryKey: queryKeys.results(userId),
		queryFn: async () => {
			const [{ data: semRows, error }, { data: subRows }] = await Promise.all([
				supabase
					.from('semester_results')
					.select('*')
					.eq('user_id', userId)
					.order('semester_index', { ascending: true }),
				supabase.from('subject_results').select('*').eq('user_id', userId),
			]);
			if (error) throw error;
			return semRows.map((s) => ({
				...s,
				subjects: (subRows ?? []).filter((r) => r.semester_result_id === s.id),
			}));
		},
		enabled: Boolean(userId),
	});

	const cumulativeCGPA = semesters[semesters.length - 1]?.cumulative_cgpa ?? null;

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold text-white">Past Semester Results</h1>
					<p className="text-sm text-gray-400">Official historical grades synced from eCampus</p>
				</div>
				{cumulativeCGPA !== null && (
					<Badge variant="green" className="px-3 py-1 text-sm">
						Cumulative CGPA: {Number(cumulativeCGPA).toFixed(2)}
					</Badge>
				)}
			</div>

			{semesters.length === 0 ? (
				<EmptyState
					title="No past results synced"
					description="Connect your eCampus portal to fetch historical semester results."
				/>
			) : (
				<div className="space-y-4">
					{semesters.map((sem) => (
						<Card key={sem.id}>
							<CardHeader>
								<CardTitle>Semester {sem.semester_index}</CardTitle>
								<div className="flex gap-2">
									<Badge variant="blue">GPA: {sem.sem_cgpa ?? 'N/A'}</Badge>
									<Badge>{sem.total_credits} credits</Badge>
								</div>
							</CardHeader>
							<div className="overflow-x-auto">
								<table className="w-full min-w-[540px] text-left text-sm">
									<thead className="border-b border-gray-800 text-xs text-gray-400">
										<tr>
											<th className="py-2 pr-4">Code</th>
											<th className="py-2 pr-4">Subject</th>
											<th className="py-2 pr-4">Credits</th>
											<th className="py-2 pr-4">Grade</th>
											<th className="py-2">Points</th>
										</tr>
									</thead>
									<tbody className="divide-y divide-gray-800">
										{sem.subjects.map((sub) => (
											<tr key={sub.id}>
												<td className="py-2 pr-4 text-gray-400">{sub.code}</td>
												<td className="py-2 pr-4 text-white">{sub.name}</td>
												<td className="py-2 pr-4 text-gray-300">{sub.credits}</td>
												<td className="py-2 pr-4">
													<Badge variant="blue">{sub.grade ?? '-'}</Badge>
												</td>
												<td className="py-2 text-gray-300">{sub.grade_points ?? '-'}</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						</Card>
					))}
				</div>
			)}
		</div>
	);
}


export const queryKeys = {
	profile: (userId: string) => ['profile', userId] as const,
	tasks: (userId: string) => ['tasks', userId] as const,
	habits: (userId: string) => ['habits', userId] as const,
	timetable: (userId: string) => ['timetable', userId] as const,
	exams: (userId: string) => ['exams', userId] as const,
	subjects: (userId: string, semester?: number) => ['subjects', userId, semester ?? 'all'] as const,
	distractions: (userId: string) => ['distractions', userId] as const,
	studySessions: (userId: string) => ['studySessions', userId] as const,
	productivityLogs: (userId: string) => ['productivityLogs', userId] as const,
	notes: (userId: string) => ['notes', userId] as const,
	portalStatus: (userId: string) => ['portalStatus', userId] as const,
	portalSnapshot: (userId: string) => ['portalSnapshot', userId] as const,
	syncHistory: (userId: string) => ['syncHistory', userId] as const,
	results: (userId: string) => ['results', userId] as const,
};


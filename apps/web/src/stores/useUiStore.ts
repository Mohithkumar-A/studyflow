import { create } from 'zustand';

interface UiState {
	sidebarOpen: boolean;
	selectedSemester: number;
	studyTimerRunning: boolean;
	studyTimerSeconds: number;
	studyTimerSubject: string;
	setSidebarOpen: (open: boolean) => void;
	toggleSidebar: () => void;
	setSelectedSemester: (sem: number) => void;
	startTimer: (subject: string) => void;
	pauseTimer: () => void;
	resetTimer: () => void;
	tickTimer: () => void;
}

export const useUiStore = create<UiState>((set) => ({
	sidebarOpen: false,
	selectedSemester: 1,
	studyTimerRunning: false,
	studyTimerSeconds: 0,
	studyTimerSubject: 'General',
	setSidebarOpen: (open) => set({ sidebarOpen: open }),
	toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
	setSelectedSemester: (sem) => set({ selectedSemester: sem }),
	startTimer: (subject) => set({ studyTimerRunning: true, studyTimerSubject: subject }),
	pauseTimer: () => set({ studyTimerRunning: false }),
	resetTimer: () => set({ studyTimerRunning: false, studyTimerSeconds: 0 }),
	tickTimer: () =>
		set((s) => (s.studyTimerRunning ? { studyTimerSeconds: s.studyTimerSeconds + 1 } : s)),
}));


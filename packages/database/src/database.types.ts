export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
	public: {
		Tables: {
			profiles: {
				Row: {
					id: string;
					name: string;
					email: string;
					roll_no: string;
					program: string;
					current_semester: number;
					portal_connected: boolean;
					timezone: string;
					onboarding_completed: boolean;
					onboarding_completed_at: string | null;
					primary_goal: string | null;
					preferred_focus: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					id: string;
					name: string;
					email: string;
					roll_no?: string;
					program?: string;
					current_semester?: number;
					portal_connected?: boolean;
					timezone?: string;
					onboarding_completed?: boolean;
					onboarding_completed_at?: string | null;
					primary_goal?: string | null;
					preferred_focus?: string | null;
				};
				Update: {
					name?: string;
					roll_no?: string;
					program?: string;
					current_semester?: number;
					portal_connected?: boolean;
					timezone?: string;
					onboarding_completed?: boolean;
					onboarding_completed_at?: string | null;
					primary_goal?: string | null;
					preferred_focus?: string | null;
				};
				Relationships: [];
			};
			subjects: {
				Row: {
					id: string;
					user_id: string;
					semester_id: string | null;
					semester: number;
					name: string;
					code: string;
					credits: number;
					faculty: string;
					is_lab: boolean;
					course_type: 'theory' | 'lab' | 'completion';
					source: 'manual' | 'portal' | 'system';
					created_at: string;
					updated_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					semester_id?: string | null;
					semester?: number;
					name: string;
					code?: string;
					credits?: number;
					faculty?: string;
					is_lab?: boolean;
					course_type?: 'theory' | 'lab' | 'completion';
					source?: 'manual' | 'portal' | 'system';
				};
				Update: {
					semester?: number;
					name?: string;
					code?: string;
					credits?: number;
					faculty?: string;
					is_lab?: boolean;
					course_type?: 'theory' | 'lab' | 'completion';
				};
				Relationships: [];
			};
			assessments: {
				Row: {
					id: string;
					user_id: string;
					subject_id: string;
					mid1: number | null;
					mid2: number | null;
					ca1_max: number;
					ca2_max: number;
					tut1: number | null;
					tut2: number | null;
					project: number | null;
					lt1: number | null;
					lt2: number | null;
					lab_remaining: number | null;
					assignment: number | null;
					presentation: number | null;
					final_exam: number | null;
					official_internal: number | null;
					official_grade: string | null;
					official_grade_points: number | null;
					assessment_status: 'not_conducted' | 'pending' | 'partial' | 'finalized' | 'absent' | 'not_applicable';
					internal_total: number;
					internal_converted: number;
					final_converted: number;
					total_score: number;
					grade: string;
					grade_points: number;
					source: 'manual' | 'portal' | 'system';
					created_at: string;
					updated_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					subject_id: string;
					mid1?: number | null;
					mid2?: number | null;
					ca1_max?: number;
					ca2_max?: number;
					tut1?: number | null;
					tut2?: number | null;
					project?: number | null;
					lt1?: number | null;
					lt2?: number | null;
					lab_remaining?: number | null;
					assignment?: number | null;
					presentation?: number | null;
					final_exam?: number | null;
					official_internal?: number | null;
					official_grade?: string | null;
					official_grade_points?: number | null;
					assessment_status?: 'not_conducted' | 'pending' | 'partial' | 'finalized' | 'absent' | 'not_applicable';
					internal_total?: number;
					internal_converted?: number;
					final_converted?: number;
					total_score?: number;
					grade?: string;
					grade_points?: number;
					source?: 'manual' | 'portal' | 'system';
				};
				Update: {
					mid1?: number | null;
					mid2?: number | null;
					ca1_max?: number;
					ca2_max?: number;
					tut1?: number | null;
					tut2?: number | null;
					project?: number | null;
					lt1?: number | null;
					lt2?: number | null;
					lab_remaining?: number | null;
					assignment?: number | null;
					presentation?: number | null;
					final_exam?: number | null;
					official_internal?: number | null;
					official_grade?: string | null;
					official_grade_points?: number | null;
					assessment_status?: 'not_conducted' | 'pending' | 'partial' | 'finalized' | 'absent' | 'not_applicable';
					internal_total?: number;
					internal_converted?: number;
					final_converted?: number;
					total_score?: number;
					grade?: string;
					grade_points?: number;
				};
				Relationships: [];
			};
			tasks: {
				Row: {
					id: string;
					user_id: string;
					task_name: string;
					description: string;
					subject: string;
					due_date: string | null;
					due_time: string;
					reminder_frequency: 'once' | 'daily' | 'weekly' | 'custom' | 'none';
					completed: boolean;
					ignored: boolean;
					priority: 'high' | 'medium' | 'low';
					created_at: string;
					updated_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					task_name: string;
					description?: string;
					subject?: string;
					due_date?: string | null;
					due_time?: string;
					reminder_frequency?: 'once' | 'daily' | 'weekly' | 'custom' | 'none';
					completed?: boolean;
					ignored?: boolean;
					priority?: 'high' | 'medium' | 'low';
				};
				Update: {
					task_name?: string;
					description?: string;
					subject?: string;
					due_date?: string | null;
					due_time?: string;
					reminder_frequency?: 'once' | 'daily' | 'weekly' | 'custom' | 'none';
					completed?: boolean;
					ignored?: boolean;
					priority?: 'high' | 'medium' | 'low';
				};
				Relationships: [];
			};
			habits: {
				Row: {
					id: string;
					user_id: string;
					name: string;
					frequency: 'Daily' | 'Weekdays' | 'Weekends' | 'Weekly';
					streak: number;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					name: string;
					frequency?: 'Daily' | 'Weekdays' | 'Weekends' | 'Weekly';
					streak?: number;
				};
				Update: {
					name?: string;
					frequency?: 'Daily' | 'Weekdays' | 'Weekends' | 'Weekly';
					streak?: number;
				};
				Relationships: [];
			};
			habit_completions: {
				Row: {
					id: string;
					user_id: string;
					habit_id: string;
					completed_date: string;
					completed: boolean;
					created_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					habit_id: string;
					completed_date: string;
					completed?: boolean;
				};
				Update: {
					completed?: boolean;
				};
				Relationships: [];
			};
			study_sessions: {
				Row: {
					id: string;
					user_id: string;
					subject: string;
					session_date: string;
					duration_minutes: number;
					notes: string;
					created_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					subject?: string;
					session_date?: string;
					duration_minutes: number;
					notes?: string;
				};
				Update: {
					subject?: string;
					session_date?: string;
					duration_minutes?: number;
					notes?: string;
				};
				Relationships: [];
			};
			distractions: {
				Row: {
					id: string;
					user_id: string;
					category: 'YouTube' | 'Instagram' | 'Gaming' | 'Social Media' | 'Other';
					minutes: number;
					logged_at: string;
					created_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					category: 'YouTube' | 'Instagram' | 'Gaming' | 'Social Media' | 'Other';
					minutes: number;
					logged_at?: string;
				};
				Update: {
					category?: 'YouTube' | 'Instagram' | 'Gaming' | 'Social Media' | 'Other';
					minutes?: number;
				};
				Relationships: [];
			};
			productivity_logs: {
				Row: {
					id: string;
					user_id: string;
					log_date: string;
					tasks_score: number;
					habits_score: number;
					study_score: number;
					total_score: number;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					log_date: string;
					tasks_score?: number;
					habits_score?: number;
					study_score?: number;
					total_score?: number;
				};
				Update: {
					tasks_score?: number;
					habits_score?: number;
					study_score?: number;
					total_score?: number;
				};
				Relationships: [];
			};
			sticky_notes: {
				Row: {
					id: string;
					user_id: string;
					text: string;
					author: string;
					category: string;
					color_idx: number;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					text: string;
					author?: string;
					category?: string;
					color_idx?: number;
				};
				Update: {
					text?: string;
					author?: string;
					category?: string;
					color_idx?: number;
				};
				Relationships: [];
			};
			timetable_entries: {
				Row: {
					id: string;
					user_id: string;
					day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
					period: number;
					time_slot: string;
					subject: string;
					code: string;
					classroom: string;
					faculty: string;
					is_lab: boolean;
					is_continuation: boolean;
					source: 'manual' | 'portal';
					created_at: string;
					updated_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
					period?: number;
					time_slot?: string;
					subject: string;
					code?: string;
					classroom?: string;
					faculty?: string;
					is_lab?: boolean;
					is_continuation?: boolean;
					source?: 'manual' | 'portal';
				};
				Update: {
					day?: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
					period?: number;
					time_slot?: string;
					subject?: string;
					code?: string;
					classroom?: string;
					faculty?: string;
					is_lab?: boolean;
					course_type?: 'theory' | 'lab' | 'completion';
				};
				Relationships: [];
			};
			exam_schedules: {
				Row: {
					id: string;
					user_id: string;
					exam_name: string;
					subject: string;
					code: string;
					exam_date: string;
					time_slot: string;
					venue: string;
					slot_no: string;
					notes: string;
					source: 'manual' | 'portal';
					created_at: string;
					updated_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					exam_name: string;
					subject?: string;
					code?: string;
					exam_date: string;
					time_slot?: string;
					venue?: string;
					slot_no?: string;
					notes?: string;
					source?: 'manual' | 'portal';
				};
				Update: {
					exam_name?: string;
					subject?: string;
					code?: string;
					exam_date?: string;
					time_slot?: string;
					venue?: string;
					notes?: string;
				};
				Relationships: [];
			};
			semester_results: {
				Row: {
					id: string;
					user_id: string;
					semester_index: number;
					sem_cgpa: number | null;
					total_credits: number;
					cumulative_cgpa: number | null;
					scraped_at: string;
					source: 'manual' | 'portal' | 'system';
					created_at: string;
					updated_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					semester_index: number;
					sem_cgpa?: number | null;
					total_credits?: number;
					cumulative_cgpa?: number | null;
					scraped_at?: string;
					source?: 'manual' | 'portal' | 'system';
				};
				Update: {
					sem_cgpa?: number | null;
					total_credits?: number;
					cumulative_cgpa?: number | null;
					scraped_at?: string;
				};
				Relationships: [];
			};
			subject_results: {
				Row: {
					id: string;
					user_id: string;
					semester_result_id: string;
					code: string;
					name: string;
					credits: number;
					grade: string | null;
					grade_points: number | null;
					total: number | null;
					created_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					semester_result_id: string;
					code?: string;
					name: string;
					credits?: number;
					grade?: string | null;
					grade_points?: number | null;
					total?: number | null;
				};
				Update: never;
				Relationships: [];
			};
			portal_accounts: {
				Row: {
					id: string;
					user_id: string;
					encrypted_username: string;
					encrypted_password: string;
					encryption_version: number;
					session_cookie: string | null;
					session_expires_at: string | null;
					last_login_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					encrypted_username: string;
					encrypted_password: string;
					encryption_version?: number;
					session_cookie?: string | null;
					session_expires_at?: string | null;
					last_login_at?: string | null;
				};
				Update: {
					encrypted_username?: string;
					encrypted_password?: string;
					encryption_version?: number;
					session_cookie?: string | null;
					session_expires_at?: string | null;
					last_login_at?: string | null;
				};
				Relationships: [];
			};
			portal_snapshots: {
				Row: {
					id: string;
					user_id: string;
					last_synced: string | null;
					sync_status: 'idle' | 'syncing' | 'success' | 'error';
					student_info: Json;
					ca_marks: Json;
					raw_subjects: Json;
					raw_timetable: Json;
					raw_exams: Json;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					last_synced?: string | null;
					sync_status?: 'idle' | 'syncing' | 'success' | 'error';
					student_info?: Json;
					ca_marks?: Json;
					raw_subjects?: Json;
					raw_timetable?: Json;
					raw_exams?: Json;
				};
				Update: {
					last_synced?: string | null;
					sync_status?: 'idle' | 'syncing' | 'success' | 'error';
					student_info?: Json;
					ca_marks?: Json;
					raw_subjects?: Json;
					raw_timetable?: Json;
					raw_exams?: Json;
				};
				Relationships: [];
			};
			sync_jobs: {
				Row: {
					id: string;
					user_id: string;
					trigger_type: 'manual' | 'scheduled' | 'connect';
					status: 'pending' | 'processing' | 'completed' | 'failed';
					attempts: number;
					max_attempts: number;
					next_run_at: string;
					locked_at: string | null;
					locked_by: string | null;
					error_message: string | null;
					records_fetched: number;
					started_at: string | null;
					completed_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					trigger_type?: 'manual' | 'scheduled' | 'connect';
					status?: 'pending' | 'processing' | 'completed' | 'failed';
					attempts?: number;
					max_attempts?: number;
					next_run_at?: string;
					error_message?: string | null;
					records_fetched?: number;
				};
				Update: {
					status?: 'pending' | 'processing' | 'completed' | 'failed';
					attempts?: number;
					next_run_at?: string;
					locked_at?: string | null;
					locked_by?: string | null;
					error_message?: string | null;
					records_fetched?: number;
					completed_at?: string | null;
				};
				Relationships: [];
			};
			sync_history: {
				Row: {
					id: string;
					user_id: string;
					job_id: string | null;
					status: 'success' | 'error' | 'partial';
					message: string;
					records_fetched: number;
					duration_ms: number;
					created_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					job_id?: string | null;
					status: 'success' | 'error' | 'partial';
					message?: string;
					records_fetched?: number;
					duration_ms?: number;
				};
				Update: never;
				Relationships: [];
			};
		};
		Views: Record<string, never>;
		Functions: {
			enqueue_portal_sync: {
				Args: {
					p_user_id: string;
					p_trigger?: string;
					p_delay_seconds?: number;
				};
				Returns: string;
			};
			claim_next_sync_job: {
				Args: {
					p_worker_id: string;
					p_visibility_timeout_secs?: number;
				};
				Returns: Database['public']['Tables']['sync_jobs']['Row'][];
			};
		};
		Enums: Record<string, never>;
		CompositeTypes: Record<string, never>;
	};
}


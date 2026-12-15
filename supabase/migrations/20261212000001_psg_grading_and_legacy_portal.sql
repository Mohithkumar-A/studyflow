-- StudyFlow 2.0 — PSG Tech Authoritative Grading Schema & Nullable Pending Marks
-- Additive, non-destructive migration preserving all existing data.

alter table public.subjects
	add column if not exists course_type text not null default 'theory'
		check (course_type in ('theory', 'lab', 'completion'));

update public.subjects
set course_type = case
	when credits = 0 then 'completion'
	when is_lab = true then 'lab'
	else 'theory'
end
where course_type = 'theory' and (is_lab = true or credits = 0);

-- Allow null for pending/missing marks ('*' in eCampus must never be coerced to 0)
alter table public.assessments
	alter column mid1 drop not null,
	alter column mid1 drop default,
	alter column mid2 drop not null,
	alter column mid2 drop default,
	alter column tut1 drop not null,
	alter column tut1 drop default,
	alter column tut2 drop not null,
	alter column tut2 drop default,
	alter column project drop not null,
	alter column project drop default,
	alter column final_exam drop not null,
	alter column final_exam drop default;

alter table public.assessments
	add column if not exists ca1_max numeric(5,2) not null default 30 check (ca1_max in (30, 40)),
	add column if not exists ca2_max numeric(5,2) not null default 30 check (ca2_max in (30, 40)),
	add column if not exists lt1 numeric(6,2) check (lt1 is null or (lt1 >= 0 and lt1 <= 30)),
	add column if not exists lt2 numeric(6,2) check (lt2 is null or (lt2 >= 0 and lt2 <= 30)),
	add column if not exists lab_remaining numeric(6,2) check (lab_remaining is null or (lab_remaining >= 0 and lab_remaining <= 40)),
	add column if not exists official_internal numeric(6,2),
	add column if not exists official_grade text,
	add column if not exists official_grade_points numeric(4,2),
	add column if not exists assessment_status text not null default 'pending'
		check (assessment_status in ('not_conducted', 'pending', 'partial', 'finalized', 'absent', 'not_applicable'));

-- Update default PSG Tech institutional grade scale on grading_schemes
alter table public.grading_schemes
	alter column grade_scale set default '[{"min":91,"grade":"O","points":10},{"min":81,"grade":"A+","points":9},{"min":71,"grade":"A","points":8},{"min":61,"grade":"B+","points":7},{"min":56,"grade":"B","points":6},{"min":50,"grade":"C","points":5},{"min":0,"grade":"RA","points":0}]'::jsonb;

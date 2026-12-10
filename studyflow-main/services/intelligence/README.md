# StudyFlow Intelligence Service (Future Extension)

This directory reserves the boundary for an optional, independent **Python + FastAPI** academic intelligence service.

## Intended Scope (Future)
- Statistical & ML grade forecasting (`FuturePrediction` replacement)
- Personalized study-hour & schedule optimization
- Procrastination pattern clustering & risk scoring
- Academic knowledge retrieval & agentic study assistance

## Integration Contract
- **Authentication:** Verifies Supabase JWTs or internal service tokens; never accesses eCampus credentials directly.
- **Data Access:** Reads normalized academic & productivity records from Supabase PostgreSQL (`subjects`, `assessments`, `semester_results`, `tasks`, `habits`, `study_sessions`, `productivity_logs`) scoped to `user_id`.
- **Core Independence:** StudyFlow 2.0's core web app, Fastify API, and scraping worker operate with zero dependency on this service.


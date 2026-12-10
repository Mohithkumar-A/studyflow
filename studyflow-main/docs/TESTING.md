# StudyFlow 2.0 — Testing Guide

## 1. Unit & Integration Tests (Vitest)
Run all workspace unit tests:
```powershell
pnpm test
```

### Covered Suites
- **`packages/academic-engine/src/academic-engine.test.ts`:**
  - Derived mark calculations (`calculateDerivedMarks`)
  - Credit-weighted CGPA & hypothetical CGPA simulation
  - Unclamped target grade feasibility (`calculateMinimumRequiredFinal`) — regression test for impossible targets (`rawRequired > 100`)
  - Habit streak calculation (`calculateHabitStreak`) — regression tests for active streaks ending yesterday and `Weekdays` frequency
  - Weighted productivity scoring (`calculateProductivityScore`)
  - SWOT generation with missing attendance (`null` vs `< 70%`)
- **`apps/api/src/security/encrypt.test.ts`:**
  - AES-256-GCM unique 96-bit random nonce per encryption
  - Ciphertext tampering detection
- **`apps/worker/src/parsers/parsers.test.ts`:**
  - Cheerio HTML parsers for CA marks, courseplan subjects, CA test timetable, colspan lab timetable, and past semester results

## 2. End-to-End Tests (Playwright)
Located in `tests/e2e/studyflow.spec.ts` (configured via `playwright.config.ts`).
```powershell
pnpm test:e2e
```
Note: Playwright tests run against the Vite dev server and do not hit the live `ecampus.psgtech.ac.in` portal.


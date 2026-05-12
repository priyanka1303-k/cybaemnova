## HR & Recruitment Module — Enterprise ATS Upgrade

Enhance the existing HR & Recruitment workspace in place. No new module, no route changes. Work is split into DB additions, shared hooks/components, and tab-by-tab UI upgrades.

---

### 1. Database (single migration)

New tables (all `tenant_id` scoped, RLS via `has_role` for admin/hr_manager + recruiter-owns-record):

- `client_submissions` — candidate_id, application_id, client_id, client_name, recruiter_id, submission_date, status (submitted/under_review/shortlisted/rejected/selected), feedback, remarks, rounds_completed
- `interview_feedback` — interview_id, candidate_id, panelist_id, round_type (hr/technical/client), rating (1-5), strengths, weaknesses, recommendation (hire/no_hire/maybe), notes
- `recruiter_performance` (view) — aggregated per recruiter: candidates_sourced, submissions, interviews, offers, joins, conversion %
- `candidate_stages` (lookup) — stage_key, label, order, color (seed Applied→Joined/Rejected)
- `candidate_duplicates` — primary_candidate_id, duplicate_candidate_id, match_type (mobile/email/resume), similarity_score, status (pending/merged/dismissed)

Extend `hr_candidates` (only if columns missing): `current_salary`, `expected_salary`, `notice_period_days`, `preferred_locations text[]`, `skills_tags text[]`, `source_detail`.

### 2. Shared utilities

- `src/hooks/useClientSubmissions.ts` — CRUD + list by application/candidate
- `src/hooks/useInterviewFeedback.ts` — CRUD + aggregated rating
- `src/hooks/useRecruiterPerformance.ts` — fetch view
- `src/hooks/useCandidateDuplicates.ts` — detect (mobile/email exact, fuzzy name) + merge
- `src/lib/hr/exportEngine.ts` — Excel/CSV/PDF export with filter dimensions
- `src/lib/hr/resumeParser.ts` — wraps existing `parse-resume` edge function, maps to candidate fields

### 3. Tab enhancements (existing `src/pages/HRRecruitment.tsx` + `src/components/hr/*`)

**Dashboard** — KPI cards (Open positions, Pipeline, Interviews today, Offers pending, Joining this month) + charts (hiring trend line, recruiter bar, source pie, joining ratio donut) using recharts.

**Candidates** — Profile card grid + list toggle, sticky filter bar (Job, Client, Recruiter, Status, Stage, Source, Skills, Experience, Notice period, Salary range, Location), Quick Preview drawer with resume embed, skills tags, salary fields. Reuse `useHRCandidates`.

**Applications** — Table with columns Candidate / Position / Recruiter / Stage / Client Submission / Interview Progress. Bulk select toolbar: assign recruiter, change stage, export. Inline client-submission badge with popover.

**Pipeline** — Replace existing `CandidatePipelineKanban` stages with the 8-stage spec (Applied, Screening, Shortlisted, Interview, Client Round, Offered, Joined, Rejected). Drag-drop already wired; add quick-action menu (assign recruiter, schedule interview, submit to client, reject) on each card.

**Interviews** — Add Calendar view (month/week) alongside list. Panel assignment multi-select. Feedback dialog (round type, 1-5 rating, recommendation, notes) writing to `interview_feedback`. Average rating badge per candidate.

**Reports** — Export builder: pick dimension (Candidate / Recruitment), sub-grouping (skills, experience, notice / post, recruiter, client, source, interview), date filter (applied/interview/joining), format (xlsx/csv/pdf). Preview row count, then download via `exportEngine`.

**Offers / Onboarding / Employees / HR Tasks / Job Openings** — leave existing logic intact; only minor UI polish (sticky headers, consistent badge styles) if low-risk.

### 4. Cross-cutting

- **Duplicate detection**: `useCandidateDuplicates` runs on candidate create/update (client side check) → `DuplicateWarningDialog` (reuse existing) → option to merge or proceed.
- **Resume parser**: "Parse Resume" button on candidate create/edit dialog; uploads to storage, calls `parse-resume`, prefills form.
- **Role-based access**: Use `useUnifiedAccess` + `has_role`. Admin/HR Manager see all tenant records (RLS); recruiter sees own (`assigned_to = auth.uid()` or created_by). Implemented in RLS policies + `useHRCandidates` filter pass-through.
- **Automation**: Extend existing `check-reminders` edge function to cover interview T-1h and offer T-24h reminders writing to notifications.

### 5. UI/UX

Sticky filter rails, saved-search chips (localStorage per tab), candidate quick-preview Sheet, Plus Jakarta Sans, Indigo/Purple/Navy palette, mobile responsive (filters collapse to bottom-sheet).

---

### Technical notes

- Pipeline stages are stored as `recruitment_status` enum on `hr_candidates`; map the 8 spec stages onto existing enum (`application_received → Applied`, `resume_screening → Screening`, `candidate_selected → Shortlisted`, etc.). Keep enum unchanged to avoid breaking other code; map labels in `PIPELINE_STAGES` constant.
- Client submission status is separate from candidate stage — surfaced as a column/badge.
- Export PDF uses existing branded PDF helpers (`getActiveBrand` + `applyBrandHeader/Footer`).
- All new tables get tenant-scoped RLS using `tenant_id = get_user_tenant_id()` with role gates via `has_role(auth.uid(), 'admin'|'tenant_admin'|'founder'|'hr_manager')` for write; recruiters can read/write rows where `recruiter_id = auth.uid()`.
- No changes to routes — all enhancements live in existing `HRRecruitment` page and its child components.

### Delivery order

1. Migration (tables + RLS + seed stages + extend hr_candidates)
2. Shared hooks + export engine
3. Pipeline + Applications upgrades (highest visible value)
4. Candidates filters + preview drawer + duplicate/parser wiring
5. Interviews calendar + feedback
6. Reports export builder
7. Dashboard KPIs + charts

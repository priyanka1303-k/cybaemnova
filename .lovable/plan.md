# Self-Appraisal & Performance Management Module

A large module. I'll build it in 3 phases so each ships working, then layer depth. Confirm phasing before I start.

## Scope (full vision)
Appraisal cycles → department templates → 10-section self-appraisal → Manager → Dept Head → HR → CEO approval → final score, increment & promotion recommendation, signed PDF, history & analytics.

---

## Phase 1 — Core Appraisal Engine (ship first)

**Backend (Lovable Cloud)**
- `appraisal_cycles` — name, period_start/end, status (draft/active/closed), department scope
- `appraisal_templates` — per department; JSON sections config (Sections 1–10 toggles & competency lists)
- `appraisals` — cycle_id, employee_id, manager_id, dept_head_id, status (draft→self_submitted→manager_reviewed→dept_head_reviewed→hr_reviewed→final_approved→acknowledged), current_stage, final_score, final_rating
- `appraisal_responses` — appraisal_id, section_key, item_key, self_rating, self_comment, manager_rating, manager_comment, evidence_urls[]
- `appraisal_goals` — KRA, target, achievement, completion_pct, business_impact, evidence, manager_rating
- `appraisal_signatures` — role (employee/manager/dept_head/hr/ceo), signed_at, signature_url
- `appraisal_activity_log` — full audit trail
- Storage bucket `appraisal-evidence` (private, RLS)
- All tables: tenant_id, RLS via `useTenantFilter` + role gating (employee sees own, manager sees team, HR sees all)
- GRANTs on every public table

**Frontend**
- `/hr/appraisals` — HR cycle management (create cycle, assign templates, monitor progress)
- `/hr/appraisals/templates` — Template builder (pick sections, configure competencies per department)
- `/my-appraisals` — Employee list of own appraisals + active self-appraisal form
- `/team-appraisals` — Manager review queue
- 10-section wizard form with auto-save drafts (Goals/KRA, Responsibilities, Tech Competencies by dept, Behavioural, Achievements, Challenges, Training, Innovation, Customer Feedback, Future Goals)
- Sidebar: add "Performance Appraisal" under HRMS workspace + employee entry under Personal

**Scoring**
- Weighted score: Self 20 / Mgr 40 / DH 20 / HR 10 / Attendance 5 / Learning 5 → final 0–100
- Stored on appraisal row, recomputed on each stage submit

## Phase 2 — Workflow, Signatures, PDF, Notifications
- Stage transitions with role guards & validation
- Digital signature (reuse `SignaturePad`) per stage
- PDF export of completed appraisal (reuse `pdfEngine`)
- Email notifications & reminders (reuse branded email)
- Promotion / increment recommendation fields on Manager + HR review
- PIP record creation hook into existing `pip_records`
- Acknowledgement step

## Phase 3 — Analytics, 360°, AI
- Employee / Manager / HR dashboards (rating distribution, skill gaps, HiPo, attrition risk, completion %)
- Historical comparison & trend charts
- 360° feedback (peer reviewers table + anonymous responses)
- AI summary + AI training recommendations (Lovable AI Gateway)
- Succession planning matrix (9-box)
- Export to CSV/PDF

---

## Technical notes
- Uses existing patterns: `useTenantFilter`, `useUnifiedAccess` for role gates, `FieldGuard` for HR-only fields, `useOptimisticMutation` for saves
- Templates stored as JSONB so HR can customize per department without schema changes
- Reuses HR module (`hr_employees`, `hr_designations`, `hr_reporting_lines`) for org data
- Reuses `pip_records` for PIP flow
- All evidence uploads via signed URLs (7-day expiry like existing pattern)

## What I need from you
1. **Confirm Phase 1 first?** (~core engine; usable end-to-end self → manager → HR final approval, no PDF/360°/AI yet)
2. **Who creates cycles?** HR only, or also Dept Heads?
3. **Mandatory signatures at each stage**, or only employee + final HR?

Reply "go phase 1" and I'll build it.
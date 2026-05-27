## Customer Classification & Meeting Intelligence System

A large, multi-area feature spanning DB schema, hooks, UI panels across Prospects/Leads/Deals/Clients, and an upgraded Meeting workspace. Presenting a plan before implementation.

### Scope

**1. Customer Classification (centralized)**
- New table `customer_classifications` with `entity_type` (prospect|lead|deal|client) + `entity_id` + tenant_id
- Fields: `customer_size`, `revenue_potential`, `relationship_status`, `industry_type`, `support_priority`
- Reusable `<ClassificationPanel entityType entityId />` component (read+edit) embedded in Prospect / Lead / Deal / Client detail sheets
- Color-coded badges (e.g. Platinum = gold, Enterprise = indigo)

**2. Meeting Intelligence**
- Extend existing `meetings` table with: `objective`, `agenda`, `conclusion`, `engagement_score_weight`
- New tables:
  - `meeting_participants` — name, role, company, email, phone, participant_type (internal/client/vendor/external), user_id (nullable)
  - `meeting_notes` — discussion notes (rich text + author + timestamp, threaded)
  - `meeting_mom` — point_type (discussion|decision|risk|concern|commitment), content, owner
  - `meeting_actions` — title, assigned_user_id, due_date, priority, status; auto-creates row in `tasks` via trigger
  - `meeting_attachments` — file_name, file_url, size, uploaded_by
- Link to: prospect, lead, deal, proposal, project, ticket via existing `entity_type` + `entity_id`

**3. Meeting Workspace UI**
- New `MeetingWorkspaceDialog` with tabs: Overview · Agenda · Participants · Notes · MOM · Action Items · Attachments
- Replaces current simple meeting create/edit
- Timeline view of all meetings for an entity in `EntityMeetingsPanel`

**4. CRM Linkage**
- "Meetings" tab added to Prospect / Lead / Deal / Client detail views
- Each meeting references parent entity for filtering

**5. Relationship Intelligence**
- DB view `v_customer_engagement` computing per-entity:
  - meeting_count (last 90d)
  - follow_up_completion_rate
  - engagement_score (weighted: meetings + completed actions − overdue actions)
- Surfaced on classification panel + entity dashboards

**6. AI-Ready Structure**
- `meeting_mom.ai_generated` flag + `meeting_notes.raw_transcript` column (no AI calls yet, just schema scaffolding)

**7. Dashboard & Reporting**
- New `RelationshipIntelligenceDashboard` widget on main dashboard:
  - Meetings scheduled (this week / month)
  - Pending follow-ups (count + by owner)
  - Key accounts list (relationship_status = Key Account / Strategic)
  - Top engaged customers

### Technical Details

- All tables: tenant-scoped RLS via `useTenantFilter` pattern + `has_role`-based admin overrides
- Soft delete via `deleted_at`
- GRANTs added for `authenticated` + `service_role` (no anon)
- Trigger `trg_meeting_action_to_task` auto-inserts task row on action creation
- Trigger `trg_recalc_engagement` updates a denormalized score on `customer_classifications`
- Indexes on `(tenant_id, entity_type, entity_id)` for all classification + meeting lookups
- Reuses existing `MultiSelect`, `Tabs`, `Dialog`, `tenantUsers` filtering (excluding deleted users — already established pattern)

### Files to Create

- `supabase/migrations/<ts>_classification_meeting_intel.sql`
- `src/hooks/useCustomerClassification.ts`
- `src/hooks/useMeetingWorkspace.ts` (participants, notes, mom, actions, attachments)
- `src/hooks/useEngagementMetrics.ts`
- `src/components/classification/ClassificationPanel.tsx`
- `src/components/classification/ClassificationBadges.tsx`
- `src/components/meetings/MeetingWorkspaceDialog.tsx`
- `src/components/meetings/tabs/AgendaTab.tsx`
- `src/components/meetings/tabs/ParticipantsTab.tsx`
- `src/components/meetings/tabs/NotesTab.tsx`
- `src/components/meetings/tabs/MOMTab.tsx`
- `src/components/meetings/tabs/ActionItemsTab.tsx`
- `src/components/meetings/tabs/AttachmentsTab.tsx`
- `src/components/meetings/EntityMeetingsPanel.tsx`
- `src/components/dashboard/RelationshipIntelligenceWidget.tsx`

### Files to Edit

- `src/components/clients/ClientDetailSheet.tsx` — add Classification + Meetings tabs
- Equivalent Prospect / Lead / Deal detail sheets — add same two tabs
- `src/pages/Meetings.tsx` — wire new workspace dialog
- `src/pages/Dashboard.tsx` — add intelligence widget

### Out of Scope (this round)

- Actual AI summarization calls (schema-ready only)
- Email/WhatsApp escalation pipelines for overdue actions (uses existing notification framework hooks only)
- Migration of historical `meetings` rows to new participant table (kept backward compatible via legacy `participants` jsonb)

Approve to proceed and I'll execute everything in one shot (migration → hooks → components → wiring).

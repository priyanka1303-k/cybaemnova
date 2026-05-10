# Technician Mobile PWA — Phase 1

A mobile-first technician web app at `/m/*` (installable to home screen), reusing existing auth, RLS, tenants, tickets, assets, and AI infrastructure.

## Heads-up on PWA in Lovable
Service workers don't run inside the Lovable editor preview — install + offline behavior only activates on the **published** URL (or after "Add to Home Screen"). I'll guard SW registration so it never runs in the iframe preview.

## Architecture

```text
/m                       → Technician shell (bottom nav, top bar, offline indicator)
  /dashboard             → My day: assigned, SLA, visits, approvals
  /tickets               → List (filter: mine/team/all)
  /tickets/:id           → Detail, timeline, notes, attachments, signature
  /tickets/new           → Quick create (camera + voice + AI categorize)
  /visits                → Today's field visits + check-in/out
  /visits/:id            → Geo check-in, signature, photo proof, complete
  /scan                  → Camera QR/barcode → asset detail or link to ticket
  /approvals             → Pending approvals (1-tap approve/reject + reason)
  /kb                    → Knowledge base (cached)
  /chat                  → Internal threads
  /me                    → Profile, attendance, sync status
```

## Modules (Phase 1)

### 1. Mobile shell + install
- `src/m/layout/MobileShell.tsx` — sticky top bar, bottom nav (5 tabs), offline banner, sync badge.
- `public/manifest.json` (standalone, brand colors, icons) + apple-touch icons.
- `vite-plugin-pwa` with `devOptions.enabled=false` and iframe/preview guard in `main.tsx`.
- Workbox: `NetworkFirst` for HTML, runtime cache for `/rest/v1/` GETs (1h), `navigateFallbackDenylist: [/^\/~oauth/, /^\/(?!m).*/]`.

### 2. Dashboard + Tickets + Field Visits + QR scan
- Hooks: reuse `useItsmTickets`, `useTicketCategories`, `useAssets`, plus new `useTechnicianDashboard`, `useFieldVisits`, `useAssetScan`.
- New table `field_visits` (tenant_id, ticket_id, technician_id, asset_id, scheduled_at, checked_in_at/lat/lng, checked_out_at/lat/lng, signature_url, photo_urls[], summary, status).
- QR scan via `@zxing/browser` (no native deps).
- Camera capture using `<input type="file" accept="image/*" capture>`.
- Voice notes via `MediaRecorder` → upload to `technician-uploads` bucket.

### 3. Offline + sync queue
- `src/m/offline/db.ts` — IndexedDB (`idb`) stores: `tickets`, `visits`, `kb_articles`, `mutations`.
- `src/m/offline/syncQueue.ts` — queue mutations (create/update ticket, check-in/out, complete visit), retry with backoff, conflict resolution (server-wins with local backup snapshot).
- `useOfflineQuery` wrapper — read from IDB first, then network, write-through.
- Online/offline indicator in shell; `navigator.onLine` + ping probe.

### 4. Push + Approvals + Signature/Photo proof
- New table `push_subscriptions` (tenant_id, user_id, endpoint, p256dh, auth, user_agent).
- Edge function `send-push` (Web Push via VAPID keys stored as secrets) — triggered on ticket assign / SLA breach / approval needed via DB triggers + `pg_net` (or invoked from existing hooks).
- New table `mobile_approvals` (tenant_id, request_type, requester_id, approver_id, payload, status, decided_at, reason).
- `SignaturePad.tsx` — canvas, exports PNG → uploads to bucket → stored on visit/ticket.
- Photo proof: multi-image picker, EXIF-stripped, compressed client-side.

### 5. AI assistant + KB + Chat
- Edge function `technician-ai-assist` (Lovable AI, `google/gemini-2.5-flash`):
  - `categorize` (title+desc → category/subcategory/priority)
  - `suggest_resolution` (ticket context + similar resolved tickets → steps)
  - `summarize` (timeline → 3-line summary)
  - `voice_to_ticket` (transcript → structured ticket draft)
- Web Speech API for voice capture (fallback to file upload).
- KB: reuse existing knowledge_base tables; add IDB cache + offline search by title/tags.
- Chat: new tables `tech_chat_threads` + `tech_chat_messages` (tenant-scoped, RLS), Supabase Realtime channel per thread.

## Database (single migration)
- `field_visits`, `push_subscriptions`, `mobile_approvals`, `tech_chat_threads`, `tech_chat_messages`, `technician_attendance`.
- RLS: tenant_id + (own rows OR manager role via `isManagerRole` helper).
- Storage bucket `technician-uploads` (private, signed URLs).
- Triggers: on ticket assign → enqueue push; on SLA breach → enqueue push; on visit checkout → set ticket status `pending_review`.

## Secrets needed
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (for Web Push) — I'll request these after migration approval.

## What stays for Phase 2
- Biometric auth (WebAuthn), MFA enforcement on /m, advanced geo-fencing zones, monitoring alert ack from mobile, attendance reports dashboard, dark mode polish, PDF work-order export from mobile.

## Files (estimated)
- 1 migration, 1 edge function (+ extend ai-assist), ~14 new components, ~6 new hooks, manifest + vite config update, ~2 edits to App.tsx and main.tsx.

Approve to proceed and I'll run the migration first, then implement the UI in one pass.
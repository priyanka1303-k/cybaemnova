# AI Marketing Studio for Marketing Module

This is a very large scope (15+ subsystems). I recommend building it in **phases** so each phase is shippable and testable, rather than one mega-PR that risks breaking the existing Marketing module. Below is the full architecture and a proposed phasing.

## Architecture overview

**New section under `/marketing/studio/*`** added to the existing Marketing sidebar (no removal of current pages).

```text
/marketing/studio                → Studio Home (recent assets + quick generate)
/marketing/studio/generate       → AI Image Generator (prompt + form)
/marketing/studio/library        → Marketing Asset Library (filters, grid)
/marketing/studio/brand-kits     → Brand Kit Management
/marketing/studio/copy           → AI Marketing Assistant (text-only: ad copy, captions, hashtags, emails)
/marketing/studio/editor/:id     → Post-generation Image Editor
/marketing/studio/approvals      → Review & Approval workflow
/marketing/studio/analytics      → Creative usage & performance
```

## Backend (Lovable Cloud)

New tables (all `tenant_id` scoped, RLS via `useTenantFilter` + `has_role`):

- `marketing_brand_kits` — logo_url, colors[], fonts[], guidelines, social_handles, website, is_default
- `marketing_assets` — prompt, image_url, thumbnail_url, type, platform, dimensions, brand_kit_id, campaign_id, variants[], status (draft/pending/approved/published), created_by, version
- `marketing_asset_versions` — asset_id, version_no, image_url, edits_json
- `marketing_asset_comments` — asset_id, user_id, comment, resolved
- `marketing_asset_approvals` — asset_id, approver_id, status, notes
- `marketing_copy_generations` — type (caption/ad_copy/headline/email/etc), prompt, output, language, asset_id?
- `marketing_publish_schedule` — asset_id, platform, scheduled_at, status, social_account_id
- `marketing_studio_analytics` — asset_id, metric (views/clicks/conversions), value, captured_at

Edge functions:

- `marketing-studio-generate-image` — calls Lovable AI Gateway (`google/gemini-3.1-flash-image-preview` default, `openai/gpt-image-2` option), supports N variants, applies brand kit (logo/colors injected into prompt), streams via SSE
- `marketing-studio-suggest-prompt` — Smart Prompt Assistant (Gemini text → enriched prompt)
- `marketing-studio-generate-copy` — captions/hashtags/ad copy/email/CTA via Gemini
- `marketing-studio-edit-image` — image editing (replace logo, change text, bg removal) via Gemini flash-image-preview
- `marketing-studio-publish` — schedules/posts to connected social accounts (reuses existing Meta/LinkedIn integration)

Storage bucket: `marketing-studio-assets` (public read, tenant-scoped write).

## Frontend

Use existing design system tokens (Notion Warm palette). Components:

- `StudioGeneratorForm.tsx` — all input fields (prompt, business type, brand, objective, industry, audience, platform, style, language, size, optional logo/product/colors)
- `PlatformPresets.ts` — dimension presets (FB feed 1200×630, IG square 1080×1080, IG story 1080×1920, LinkedIn 1200×627, X 1600×900, WhatsApp 1080×1080, YT thumb 1280×720, etc.)
- `VariantGallery.tsx` — 4/8/12 variants grid with streaming previews (blur on partials, sharpen on completed — per ai-image-generation knowledge)
- `ImageEditorCanvas.tsx` — fabric.js-based editor for text/logo/colors/crop/CTA/QR/watermark
- `BrandKitManager.tsx` — CRUD + default selector
- `AssetLibrary.tsx` — filters (campaign/date/creator/dept/platform/brand), bulk export
- `ApprovalWorkflow.tsx` — comments, version diff, approve/reject
- `CopyStudio.tsx` — text generation tabs
- `PublishScheduler.tsx` — multi-platform scheduling
- `ExportDialog.tsx` — PNG/JPG/SVG/PDF + quality (web/HD/print 300dpi)

## Role-based access

Extend `useUnifiedAccess` with new permission keys: `marketing_studio.generate`, `.edit`, `.approve`, `.publish`, `.export`. Mapped to existing roles (Marketing Executive, Designer, Campaign Manager, Marketing Head, Admin).

## Recommended phasing

| Phase | Scope | Why |
|---|---|---|
| **1 (MVP — ~this PR)** | DB schema + Brand Kits + AI Image Generator (single + variants, streaming) + Asset Library + Copy Studio + Smart Prompt Assistant + basic export (PNG/JPG) + role gating | Delivers the core "type prompt → get branded creative" value. Everything else builds on this. |
| **2** | Image Editor (text/logo/colors/crop/CTA/QR/watermark) + PDF/SVG export + HD/print quality | Editing is heavy (canvas lib) — separate phase keeps Phase 1 stable. |
| **3** | Approval workflow + comments + versioning + team collaboration | Layered on top of assets — independent of generation. |
| **4** | Social Publishing + scheduling (reuses existing Meta/LinkedIn connectors) + Campaign linking | Depends on existing social integrations being healthy. |
| **5** | Analytics dashboard + AI automation triggers (new campaign / festival / launch auto-generate) | Needs data from phases 1–4 to be meaningful. |

## Estimated effort

- Phase 1 alone: ~25–35 files, 1 migration, 3 edge functions. This is already a large change.
- Full scope (all 5 phases): ~80–120 files, multiple migrations, 6+ edge functions.

## Recommendation

**Build Phase 1 now.** It delivers the headline feature (AI-generated branded creatives with copy) and is self-contained. Phases 2–5 are valuable extensions you can request once Phase 1 is in your hands and you've validated the UX.

Confirm one of:
1. **"Go phase 1"** — I build Phase 1 (image generator + brand kits + library + copy + smart prompt + export PNG/JPG + roles).
2. **"Go full"** — I build all 5 phases in one shot (slower, larger blast radius, harder to QA).
3. **"Adjust phases"** — tell me which features to move in/out of Phase 1.

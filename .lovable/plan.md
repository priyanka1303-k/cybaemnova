# Marketing Campaign Management Platform — Delivery Plan

Building this in one message would produce a broken half-finished product. Delivering across 6 phases, each independently useful. You approve, I ship Phase 1 in this turn.

## Architecture (applies to all phases)

**Multi-platform from day 1.** Single `ad_campaigns` table with `platform` enum (`google_ads`, `meta`, `linkedin`, `microsoft`, `x`, `tiktok`, `youtube`). Same UI shell renders each platform via a tab switcher. Same wizard, same table, same detail drawer — platform-specific fields live in a JSONB `platform_config` column.

**Tables to create:**
- `ad_platform_connections` — OAuth tokens per platform per tenant (encrypted refresh tokens)
- `ad_accounts` — connected ad accounts (Google MCC, Meta ad account, etc.)
- `ad_campaigns` — unified campaign row
- `ad_groups` — ad groups / ad sets
- `ad_keywords` — keywords + negative keywords + quality score
- `ad_creatives` — headlines, descriptions, images, videos, extensions
- `ad_audiences` — targeting definitions
- `ad_conversions` — conversion events + values
- `ad_daily_metrics` — daily spend/clicks/impressions/conv per campaign (for charts)
- `ad_campaign_activity` — audit log
- `ad_budget_alerts` — threshold notifications

**Route structure:**
```
/marketing/ads                            → Platform dashboard (Google default)
/marketing/ads/:platform                  → Platform-specific dashboard
/marketing/ads/:platform/campaigns        → Campaign list
/marketing/ads/:platform/campaigns/new    → 8-step wizard
/marketing/ads/:platform/campaigns/:id    → Campaign workspace (14 tabs)
/marketing/ads/:platform/keywords         → Keyword workspace
/marketing/ads/:platform/audiences        → Audience manager
/marketing/ads/:platform/reports          → Reports
/marketing/ads/integrations               → OAuth connections
/marketing/ads/settings                   → Rules, mappings, notifications
```

Old `/marketing/google-ads` webhook page kept as legacy fallback for existing customers with data flowing through it; new UI is the default.

---

## Phase 1 — Dashboard shell + Campaign list + Detail scaffold (THIS TURN)

- Migration: all 11 tables above with RLS + GRANTs
- `/marketing/ads/:platform` route with 15 KPI cards (using mock data + real values where webhook data exists)
- 10 charts (Recharts): daily spend, campaign performance, clicks vs conv, revenue trend, keyword perf, audience, device, location, hourly, budget usage
- Campaign list table with search, filters, saved views, column chooser, bulk actions, pagination, export
- Campaign detail workspace with all 14 tabs (Overview + placeholders)
- Platform tab switcher across the top (Google active, others "Coming soon" chips)
- Nova design system: KPI cards, skeleton loaders, empty states

## Phase 2 — Campaign Creation Wizard (8 steps)

All 8 steps as described, with AI Campaign Score in the Review step using Lovable AI. Publishes to `ad_campaigns` in DB; syncs to Google Ads API in Phase 3.

## Phase 3 — Google Ads OAuth + Live Sync

- OAuth via `oauth-google-ads-connect` + `oauth-google-ads-callback` edge functions
- Requires: **Google Ads Developer Token** (you apply at ads.google.com/aw/apicenter — 24-48hr approval) + **Google Cloud OAuth Client ID/Secret**
- `google-ads-sync` scheduled edge function pulls campaigns, ad groups, keywords, daily metrics
- Multi-account / MCC support
- Existing webhook lead ingestion kept working

## Phase 4 — Keywords, Ads, Audiences, Budgets

- Keyword workspace with add/remove/negative, quality score, AI suggestions via Lovable AI
- Ads management with AI Ad Generator (headlines/descriptions), A/B testing framework, extensions
- Audience manager (age, gender, interests, remarketing, customer match, lookalike)
- Budget management with auto-pause/resume rules and alerts

## Phase 5 — AI Campaign Assistant + Analytics

- Nova AI edge function using Lovable AI for: keyword suggestions, headlines, negative keyword recommendations, budget optimization, health score
- Executive/Campaign/Keyword/Audience/Device/Revenue/Conversion/ROI dashboards
- Report builder with Excel/PDF/CSV export + scheduled email reports

## Phase 6 — Additional Platforms + Polish

- Meta Ads OAuth + sync (Facebook Marketing API)
- LinkedIn Ads OAuth + sync
- Microsoft Ads OAuth + sync
- Full CRM/Contact/Territory/Pipeline auto-assignment for every ad lead (unified across platforms)
- Notifications engine (budget alert, low CTR, high CPC, exceeded budget, new lead, failed sync)
- Dark mode audit, micro-animations pass

---

## Credentials I'll need from you (Phase 3 gate)

- Google Ads Developer Token
- Google Cloud OAuth Client ID + Secret (Web application, with the redirect URI I'll give you)
- Google Ads Manager (MCC) account access (for multi-account)

I'll request these via secure form when Phase 3 starts. Phase 1 and 2 need nothing from you.

---

## Technical notes

- Platform switcher stored as URL param — same components render for all 7 platforms
- `platform_config` JSONB per campaign holds platform-specific fields (Google's bid strategy, Meta's placements, etc.) so we don't need per-platform tables
- All charts use existing Recharts setup, same tokens as rest of Nova
- Every lead from any platform flows through existing `google-ads-webhook` pattern (rename to `ad-platform-webhook`) mirroring into both `leads` and `marketing_leads` with full GCLID/UTM attribution
- Feature-gated by role: Marketing Admin, Marketing Manager, Campaign Manager, Performance Marketer, Sales Manager, Sales Executive (read-only campaigns), Read Only, Administrator

## What I ship in this turn if you approve

Phase 1 only — the visible foundation: migration, dashboard, campaign list, campaign detail shell, platform switcher, sidebar entry. You'll see the enterprise-grade UI immediately, then I extend it phase by phase across follow-up messages.

Approve to proceed, or tell me to reorder / cut / expand any phase.

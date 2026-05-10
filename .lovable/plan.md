# White Label Branding for Customer Portal

This is a large scope (18 areas). I'll deliver it in 3 build phases so each one ships a working, testable slice instead of one giant unverifiable change.

---

## Phase A — Branding Engine + MSP Admin Panel (this build)

**Database** (new tables, all `tenant_id` scoped + RLS via `useTenantFilter` rules and `has_role`):

- `client_brands` — id, tenant_id, client_id, name, slug, logo_url, favicon_url, login_bg_url, primary_color, secondary_color, accent_color, font_family, theme_mode (light/dark/auto), button_radius, sidebar_style, footer_text, support_email, support_phone, address, social_links jsonb, is_active, is_default
- `client_brand_domains` — id, brand_id, tenant_id, domain, type (custom/subdomain), verification_token, dns_status (pending/verified/failed), ssl_status, verified_at
- `client_brand_email_templates` — id, brand_id, tenant_id, key (ticket_created, ticket_updated, sla_breach, password_reset, invoice, approval), subject, html_body, variables jsonb, signature_html, is_active
- `client_brand_assets` — id, brand_id, tenant_id, kind (logo/favicon/login_bg/banner/watermark), storage_path, public_url, mime, size_bytes
- Storage bucket `client-branding` (public read, tenant-folder write via RLS)

**Edge function**: `resolve-brand` — accepts host/clientId/tenantId, returns brand + theme JSON for unauthenticated portal load (cached).

**MSP Admin Panel** at `/itsm/admin/branding`:
- List of client brands (search, filter, active toggle)
- Brand editor dialog with tabs: Identity • Theme • Domains • Email Templates • Login Page • Preview
- Logo / favicon / login-bg uploader → storage bucket
- Color pickers + live theme preview iframe
- Domain manager: add custom domain, show DNS records (CNAME / TXT verification token), "Check DNS" action
- Email template editor (Monaco/textarea) with variable picker and live HTML preview
- Brand compliance checker (contrast ratios, missing assets) + AI palette suggest button (Lovable AI Gateway, gemini-2.5-flash)

**Access**: Founder, Admin, Tenant Admin only (per Analytics Access Policy pattern).

---

## Phase B — Dynamic Theme Loader across portals (next build)

- `useResolvedBrand()` hook + `BrandProvider` that injects CSS variables on `:root` from resolved brand
- Apply to: customer portal login, forgot-password, portal dashboard, ticket portal, KB, reports, notifications
- Domain → brand resolution at app boot (Host header → `client_brand_domains` → brand)
- Fallback chain: domain → tenant default brand → platform default
- Dark/light mode toggle wired to brand `theme_mode`

---

## Phase C — Branded Outputs (final build)

- PDF branding (jsPDF): inject brand logo/colors/footer/watermark into ticket, AMC, SLA, audit, invoice, service report PDFs (extend existing `pdf-generation-engine`)
- Branded transactional emails: route `send-transactional-email` through `client_brand_email_templates` lookup by tenant+key with fallback to defaults
- Mobile PWA `/m` branding: read brand from `useResolvedBrand`, apply to splash/manifest/colors at runtime (manifest cannot be per-user, but in-app theme + logo + name can)
- Tenant isolation hardening + security scan

---

## Technical Notes

- All tables use `tenant_id uuid` + RLS using `useTenantFilter` patterns and `has_role(auth.uid(), 'admin'|'tenant_admin'|'founder')` for write
- Storage policies: public read on `client-branding`, write restricted to tenant admin role
- No client-side admin checks — all enforced in RLS
- AI palette generation uses Lovable AI Gateway (no user API key required)
- Custom domain SSL is documented via existing Lovable custom-domain flow; `client_brand_domains.dns_status` is informational

---

## Phase A deliverables (this build)

1. Migration for the 4 brand tables + storage bucket + RLS
2. `supabase/functions/resolve-brand/index.ts`
3. `src/hooks/useBranding.ts` (CRUD + queries)
4. `src/pages/itsm/admin/BrandingAdmin.tsx` (list)
5. `src/components/branding/*` — BrandEditorDialog, IdentityTab, ThemeTab, DomainsTab, EmailTemplatesTab, LoginPageTab, BrandPreview, AssetUploader, ColorPaletteAI
6. Sidebar entry + route in `src/App.tsx`

Phases B and C will follow once you approve Phase A output.

# Document & Template Management System — Finance & Billing

A premium, white-label, AI-assisted document engine for all 17 finance document types, built on the existing React + Tailwind + Lovable Cloud stack (no NestJS/Next.js — those don't fit this project; equivalent capabilities ship via Edge Functions + Postgres + Redis-style pgmq queues we already use).

## 1. Architecture Overview

```text
┌─────────────────────────────────────────────────────────┐
│  DocumentBuilder UI  (drag-drop, live preview, AI)      │
└──────────────┬──────────────────────────────────────────┘
               │ saves JSON schema
┌──────────────▼──────────────────────────────────────────┐
│  document_templates  (versioned, multi-brand, i18n)     │
└──────────────┬──────────────────────────────────────────┘
               │ resolves variables
┌──────────────▼──────────────────────────────────────────┐
│  Variable Resolver  (typed {{tokens}}, computed fields) │
└──────────────┬──────────────────────────────────────────┘
               │ HTML render
┌──────────────▼──────────────────────────────────────────┐
│  Render Engine: jsPDF+html2canvas (client) │ Edge fn    │
│  for batch / signed / password / watermark              │
└──────────────┬──────────────────────────────────────────┘
               │
        ┌──────┴──────┬─────────┬──────────┬───────────┐
        ▼             ▼         ▼          ▼           ▼
     PDF/Print     Email     WhatsApp   Portal     Storage
                  (queue)    deep-link  (signed)   (Supabase)
```

## 2. Database Schema (migration)

- `document_templates` — id, tenant_id, doc_type, name, theme, layout_json, css_overrides, locale, brand_id, version, status (draft/published/archived), is_default, created_by
- `document_template_versions` — snapshot history with diff + restore
- `document_brands` — tenant_id, name, logo_url, color_primary, color_accent, font_family, footer_text, signature_url, gst_number, address, region
- `document_instances` — id, tenant_id, doc_type, source_id (invoice/quote/etc), template_id, brand_id, rendered_html, pdf_url, status (draft→reviewed→approved→sent→viewed→signed→paid), expires_at, share_token
- `document_events` — instance_id, event (created/sent/viewed/downloaded/signed/paid), actor, ip, user_agent, metadata (audit log)
- `document_signatures` — instance_id, signer_role, signer_name, signature_data (svg/png), signed_at, ip, otp_verified
- `document_share_links` — instance_id, token, expires_at, password_hash, max_views, view_count
- `email_templates_finance` — separate from system emails; per doc_type with handlebars-style vars

All RLS scoped by `tenant_id` via `useTenantFilter` pattern.

## 3. Template Builder UI

`src/pages/finance/templates/`
- `TemplateList.tsx` — grid by doc_type, theme thumbnail, version chip, default toggle
- `TemplateBuilder.tsx` — 3-pane: **Blocks palette** (Header, Customer, Items, Tax, Payment, Notes, Terms, Signature, Footer) | **Canvas** (drag-reorder via @dnd-kit, resizable, inline-edit) | **Inspector** (variable picker, styling, conditions)
- `TemplatePreview.tsx` — toggle Desktop / Mobile 375px / Print A4 / Email; live re-render on edit
- `BrandManager.tsx` — multi-company brands, logo upload to Storage, theme tokens

Themes preset: Corporate, Minimal, Modern SaaS, Elegant, Dark PDF, Premium Enterprise — each a JSON theme of tokens (colors, fonts, spacing, table style).

## 4. Dynamic Variables

`src/lib/finance/templateVars.ts` — registry per doc_type with type, label, sample value, formatter. Supports:
- Scalars: `{{company_name}}`, `{{invoice_number}}`, `{{grand_total}}`
- Computed: `{{amount_in_words}}`, `{{aging_bucket}}`, `{{days_overdue}}`
- Loops: `{{#line_items}}...{{/line_items}}`
- Conditionals: `{{#if has_discount}}...{{/if}}`
- Assets: `{{company_logo}}`, `{{qr_code}}`, `{{authorized_signature}}`, `{{payment_link}}`

Resolver runs server-side for shared/email PDFs (deterministic), client-side for live preview.

## 5. Document Type Templates

Each doc_type ships with 3 starter templates (Modern, Compact, Premium):
Quotation, Proforma, Sales Order, Tax Invoice, GST Invoice, Subscription Invoice, AMC Invoice, Credit Note, Debit Note, Payment Receipt, Delivery Challan, Purchase Order, Vendor Bill, Customer Statement, Revenue Report, Expense Report, Tax Summary Report.

Each has: status badge, QR (UPI/verification), payment link, signature block, watermark slot, multilingual labels (en/hi/ar).

## 6. PDF Engine

`src/lib/finance/pdfEngine.ts` — wraps existing jsPDF + html2canvas standards (60% page-height threshold, 2.5x scale, 8-row chunking, 8.5–11pt fonts, 18–22mm margins, alternating row colors). Adds:
- Password protection (qpdf-style via pdf-lib)
- Watermark overlay (DRAFT, PAID, CANCELLED, custom)
- Digital signature embed
- Batch export → ZIP via JSZip
- Landscape/portrait per template

Edge function `render-document-pdf` for server-side rendering used by email queue & scheduled exports.

## 7. Export Engine

Single `exportDocument(instanceId, format)` API — pdf | xlsx | csv | docx | html | zip. Bulk export uses background job written to `document_exports` table with progress.

## 8. Sharing & Communication

- **Email**: reuses branded email engine; per-doc-type templates with AI-drafted body
- **WhatsApp**: `wa.me/?text=` deep-link with short share-token URL + PDF attachment via storage signed URL
- **Secure share link**: `/p/d/:token` page with optional password, view tracking, expiry, watermark overlay for unauth views
- **Customer Portal**: existing portal lists all shared docs

## 9. Digital Signature

`SignatureModal.tsx` — canvas drawing + typed + upload. Workflow: request → email link → OTP verify → sign → audit log → final PDF re-render with signature embedded.

## 10. QR & Payment Links

`src/lib/finance/qrcode.ts` — qrcode lib generates UPI string `upi://pay?pa=...&am=...&tn=invoice_no`, Stripe/Razorpay link via existing connectors, verification QR encoding `/verify/:token`.

## 11. AI Assist (Lovable AI Gateway)

Edge function `finance-doc-ai`:
- Generate Terms & Conditions per doc_type + industry
- Draft proposal notes from quotation context
- Summarize document for AI follow-up
- Suggest best template based on customer history
- Recommend follow-up action when invoice unpaid > N days

Uses `google/gemini-2.5-flash` for cost; `gpt-5-mini` for proposal copy.

## 12. Workflow State Machine

`document_instances.status`: draft → review → approved → sent → viewed → signed → paid/completed. Transitions logged to `document_events`. Triggers fire emails/notifications via existing unified workflow engine.

## 13. Audit & Security

Every action (view, download, sign, share, password attempt) writes to `document_events`. Share links expire, support max-view, password, IP allowlist. Append-only RLS, tenant-isolated, signed URLs only.

## 14. Mobile UX

Uses existing `MobileBottomNav` + `MobileCardView`. Builder is desktop-only (≥1024px) with read-only preview on mobile. Generated PDFs render in mobile viewer with download/share sheet.

## 15. Routes & Navigation

Add under `/finance/templates`:
- `/finance/templates` — list
- `/finance/templates/:docType/:id` — builder
- `/finance/templates/brands` — brand manager
- `/finance/documents/:id` — instance preview + actions
- `/p/d/:token` — public secure share

Sidebar group "Documents & Templates" added to `FinanceLayout.tsx`.

## Implementation Order

This plan is large. I'll ship it in 4 phases — each shippable on its own:

1. **Phase A — Foundations** (this run): DB schema (templates, brands, instances, events, signatures, share links), `templateVars.ts` registry, `BrandManager.tsx`, `TemplateList.tsx`, route wiring, sidebar entry.
2. **Phase B — Builder & Render**: `TemplateBuilder.tsx` (drag-drop blocks, inspector, live preview), starter themes, 6 starter templates (Quotation, GST Invoice, Proforma, Sales Order, Receipt, Statement), `pdfEngine.ts` enhancements (watermark, password).
3. **Phase C — Sharing, Signature, Workflow**: secure share links page, signature modal + workflow, email + WhatsApp dispatch, document workflow state machine, audit timeline UI.
4. **Phase D — AI, Reports, Bulk**: AI edge function, remaining 11 templates, report templates with charts, batch ZIP export, scheduled exports.

Confirm to proceed with **Phase A** (schema + foundations).

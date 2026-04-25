
-- ── Branding columns on settings ─────────────────────────────────────
ALTER TABLE public.hr_application_settings
  ADD COLUMN IF NOT EXISTS company_name text,
  ADD COLUMN IF NOT EXISTS tagline text,
  ADD COLUMN IF NOT EXISTS logo_url text,
  ADD COLUMN IF NOT EXISTS banner_url text,
  ADD COLUMN IF NOT EXISTS primary_color text DEFAULT '#6366F1',
  ADD COLUMN IF NOT EXISTS accent_color text DEFAULT '#8B5CF6',
  ADD COLUMN IF NOT EXISTS font_family text DEFAULT 'Inter';

-- Allow anon read of branding fields (settings table already has policies for tenant members).
-- Public apply page needs to read settings without auth.
DROP POLICY IF EXISTS "public_read_settings_branding" ON public.hr_application_settings;
CREATE POLICY "public_read_settings_branding" ON public.hr_application_settings
  FOR SELECT TO anon, authenticated USING (true);

-- ── AI scoring fields on applications ────────────────────────────────
ALTER TABLE public.hr_applications
  ADD COLUMN IF NOT EXISTS ai_score numeric(5,2),
  ADD COLUMN IF NOT EXISTS ai_band text,
  ADD COLUMN IF NOT EXISTS ai_insights text,
  ADD COLUMN IF NOT EXISTS ai_keywords_matched jsonb DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_hr_applications_ai_score ON public.hr_applications(ai_score);

-- ── Question bank seed ───────────────────────────────────────────────
DO $$
DECLARE
  t record;
  r record;
  q jsonb;
  i int;
  bank jsonb := jsonb_build_object(
    'digital_marketing', jsonb_build_array(
      jsonb_build_object('s','Fundamentals','t','What is SEO and how does it differ from SEM?','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','Explain the difference between organic and paid traffic.','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','What KPIs do you track for a paid ad campaign?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','Which marketing tools have you used? (Google Ads, Meta Ads, GA4, SEMrush, etc.)','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you generate qualified leads on a limited budget?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','Walk us through how you would set up a Google Ads search campaign.','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','A campaign has high CTR but very low conversions — what would you check?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','Describe a successful marketing campaign you ran (channel, budget, result).','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','How would you improve the SEO of an existing website in 30 days?','y','textarea','r',true),
      jsonb_build_object('s','About You','t','Which marketing channel do you enjoy the most and why?','y','text','r',false),
      jsonb_build_object('s','About You','t','Share a portfolio / Behance / dashboard link (optional)','y','text','r',false)
    ),
    'it_support', jsonb_build_array(
      jsonb_build_object('s','Fundamentals','t','Explain the difference between TCP and UDP.','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','What is DNS and how does the resolution process work?','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','How would you troubleshoot "no internet access" on a Windows laptop?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','Which ticketing systems have you used (Freshdesk, Jira, ServiceNow, etc.)?','y','text','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you handle Active Directory user / group management?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','Describe how you set up a new joiner — laptop, accounts, software.','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','A user reports their email is not syncing on Outlook. Walk us through your steps.','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','How do you prioritize tickets when 10 come in at once?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','Describe a tough technical issue you solved.','y','textarea','r',true),
      jsonb_build_object('s','About You','t','Any IT certifications? (CompTIA, MCSA, CCNA, etc.)','y','text','r',false),
      jsonb_build_object('s','About You','t','Years of experience in IT support','y','text','r',true)
    ),
    'sales', jsonb_build_array(
      jsonb_build_object('s','Fundamentals','t','Walk us through your typical sales process from lead to close.','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','How do you qualify a lead? (BANT / MEDDIC / your own)','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','What CRM tools have you used (HubSpot, Salesforce, Zoho, etc.)?','y','text','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you handle the objection "It''s too expensive"?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you handle the objection "Send me an email, I will get back"?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','What is your closing technique?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','Describe the biggest deal you closed — value, cycle, your role.','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','How do you keep a pipeline healthy when the month is slow?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','How do you prepare for a discovery call with a new prospect?','y','textarea','r',true),
      jsonb_build_object('s','About You','t','Average monthly target you have carried in your last role','y','text','r',true),
      jsonb_build_object('s','About You','t','Industries you have sold into','y','text','r',false)
    ),
    'marketing', jsonb_build_array(
      jsonb_build_object('s','Fundamentals','t','How do you build a go-to-market plan for a new product?','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','How do you measure brand awareness vs. performance marketing?','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','Walk us through a marketing funnel you have built.','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','Which content channels work best for B2B vs B2C in your view?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you collaborate with sales to align on quality leads?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','Describe a marketing automation flow you have set up.','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','Your CAC is rising — what are the first 3 things you investigate?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','Describe a campaign that did NOT work and what you learned.','y','textarea','r',true),
      jsonb_build_object('s','About You','t','Your favourite brand and why?','y','text','r',false),
      jsonb_build_object('s','About You','t','Share a portfolio link (optional)','y','text','r',false)
    ),
    'graphic_designer', jsonb_build_array(
      jsonb_build_object('s','Fundamentals','t','Walk us through your design process from brief to delivery.','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','What makes a design "good" — beyond just looking nice?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','Which tools do you use? (Figma, Photoshop, Illustrator, After Effects, etc.)','y','text','r',true),
      jsonb_build_object('s','Skills & Tools','t','How comfortable are you with design systems and component libraries?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you approach typography choices for a brand?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','A stakeholder rejects your design 3 times — how do you handle it?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','Describe one project you are most proud of and why.','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','How do you balance brand guidelines with creative experimentation?','y','textarea','r',true),
      jsonb_build_object('s','About You','t','Portfolio URL (Behance, Dribbble, personal site)','y','text','r',true),
      jsonb_build_object('s','About You','t','Years of design experience','y','text','r',true)
    ),
    'software_developer', jsonb_build_array(
      jsonb_build_object('s','Fundamentals','t','Explain REST APIs and the difference between GET, POST, PUT, DELETE.','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','What is database normalization and when would you de-normalize?','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','Difference between authentication and authorization.','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','Explain the difference between SQL and NoSQL — when do you pick which?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','Which languages, frameworks and databases are you most comfortable with?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you approach writing tests for a new feature?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','Walk us through how you would design a URL shortener.','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','Describe a hard bug you fixed and how you debugged it.','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','How would you handle a sudden 10x traffic spike on a service you own?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','Walk through a project you built end-to-end (stack, your role, outcome).','y','textarea','r',true),
      jsonb_build_object('s','About You','t','GitHub / portfolio URL','y','text','r',true),
      jsonb_build_object('s','About You','t','Years of professional development experience','y','text','r',true)
    ),
    'network_engineer', jsonb_build_array(
      jsonb_build_object('s','Fundamentals','t','Explain the OSI model with a real-world example for each layer.','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','Difference between routing and switching.','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','What is VLAN and when would you use it?','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','Explain how a 3-way TCP handshake works.','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','Which vendors / devices have you worked with? (Cisco, Juniper, Fortinet, etc.)','y','text','r',true),
      jsonb_build_object('s','Skills & Tools','t','Describe how you would design a network for a 100-person office.','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you monitor network performance? Which tools?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','Users report intermittent slowness on the office WiFi — how do you troubleshoot?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','Describe a network outage you resolved.','y','textarea','r',true),
      jsonb_build_object('s','About You','t','Networking certifications (CCNA, CCNP, etc.)','y','text','r',false)
    ),
    'system_admin', jsonb_build_array(
      jsonb_build_object('s','Fundamentals','t','Difference between Linux and Windows server administration.','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','Explain how you manage users, groups and permissions on Linux.','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','What is the difference between a process and a thread?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','Which scripting languages do you use to automate tasks (Bash, PowerShell, Python)?','y','text','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you handle backups and disaster recovery?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','Have you worked with virtualization (VMware, Hyper-V) or containers (Docker, K8s)?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','A production server CPU is at 100% — walk us through your investigation.','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','How would you secure a newly provisioned Linux server?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','Describe an outage you handled end-to-end.','y','textarea','r',true),
      jsonb_build_object('s','About You','t','Years of sysadmin experience','y','text','r',true)
    ),
    'hr_executive', jsonb_build_array(
      jsonb_build_object('s','Fundamentals','t','Walk us through your end-to-end recruitment process.','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','How do you screen resumes effectively?','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','Which HRMS / ATS tools have you used?','y','text','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you handle a candidate ghosting after offer?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you manage onboarding for a new joiner?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you handle a difficult conversation with an underperformer?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','Describe how you closed a hard-to-fill role.','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','How would you reduce attrition in the first 90 days?','y','textarea','r',true),
      jsonb_build_object('s','About You','t','Years of HR experience','y','text','r',true),
      jsonb_build_object('s','About You','t','Roles you have hired for most','y','textarea','r',false)
    ),
    'hr_admin', jsonb_build_array(
      jsonb_build_object('s','Fundamentals','t','How do you maintain employee records and ensure data accuracy?','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','Walk us through monthly payroll inputs you handle.','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','Which compliances (PF, ESI, PT, gratuity) have you handled?','y','text','r',true),
      jsonb_build_object('s','Skills & Tools','t','Which HRMS tools have you used (Zoho People, Keka, Darwinbox, etc.)?','y','text','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you manage attendance, leaves and timesheets?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you handle confidential employee documents?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','An employee disputes their salary — how do you handle it?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','Describe an HR ops process you improved.','y','textarea','r',true),
      jsonb_build_object('s','About You','t','Years of HR operations experience','y','text','r',true)
    ),
    'hr_recruiter', jsonb_build_array(
      jsonb_build_object('s','Fundamentals','t','Which sourcing channels do you use beyond Naukri / LinkedIn?','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','How do you write a JD that attracts the right candidates?','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','How many roles do you typically run in parallel?','y','text','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you do Boolean searches on LinkedIn?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you keep candidates engaged through a long interview process?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you handle salary negotiation between candidate and hiring manager?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','Describe a niche role you closed and the strategy you used.','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','How do you handle a hiring manager who keeps rejecting profiles?','y','textarea','r',true),
      jsonb_build_object('s','About You','t','Average closures per month','y','text','r',true),
      jsonb_build_object('s','About You','t','Domains you have recruited for','y','textarea','r',false)
    ),
    'accounts', jsonb_build_array(
      jsonb_build_object('s','Fundamentals','t','Explain GST basics — CGST, SGST, IGST.','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','Walk us through the invoice-to-payment cycle.','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','Difference between accounts payable and accounts receivable.','y','textarea','r',true),
      jsonb_build_object('s','Fundamentals','t','Explain TDS and when it is deducted.','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','Which accounting tools have you used (Tally, Zoho Books, QuickBooks, SAP)?','y','text','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you do bank reconciliation?','y','textarea','r',true),
      jsonb_build_object('s','Skills & Tools','t','How do you prepare monthly financial reports?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','A vendor disputes an invoice — how do you handle it?','y','textarea','r',true),
      jsonb_build_object('s','Scenario','t','How would you close month-end books in 5 days?','y','textarea','r',true),
      jsonb_build_object('s','About You','t','Years of accounting experience','y','text','r',true),
      jsonb_build_object('s','About You','t','Highest qualification (B.Com, M.Com, CA Inter, CA, etc.)','y','text','r',true)
    )
  );
BEGIN
  FOR t IN SELECT id FROM public.tenants LOOP
    FOR r IN
      SELECT id, slug, name FROM public.hr_application_roles WHERE tenant_id = t.id
    LOOP
      -- only seed if role has 4 or fewer questions (i.e. only the original starters)
      IF (SELECT count(*) FROM public.hr_application_questions WHERE role_id = r.id) > 4 THEN
        CONTINUE;
      END IF;

      -- wipe existing starters
      DELETE FROM public.hr_application_questions WHERE role_id = r.id;

      IF bank ? r.slug THEN
        i := 1;
        FOR q IN SELECT * FROM jsonb_array_elements(bank->r.slug) LOOP
          INSERT INTO public.hr_application_questions
            (tenant_id, role_id, section, question_key, question_text, type, is_required, sort_order, enabled)
          VALUES (
            t.id, r.id,
            q->>'s',
            'q_' || i || '_' || substring(md5(coalesce(q->>'t','')), 1, 6),
            q->>'t',
            coalesce(q->>'y','textarea'),
            coalesce((q->>'r')::boolean, false),
            i,
            true
          );
          i := i + 1;
        END LOOP;
      END IF;
    END LOOP;
  END LOOP;
END $$;

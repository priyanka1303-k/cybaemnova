
# Cybaem Tech CRM - Comprehensive Documentation Plan

## Document Overview
Create a detailed technical and user documentation covering every module, feature, functionality, and input field within the Cybaem Tech CRM platform.

---

## Document Structure

### 1. Introduction & Platform Overview
- **Purpose**: Enterprise-grade SaaS for managing IT services across multiple industries
- **Technology Stack**: React 18, Vite, TypeScript, Tailwind CSS, Supabase (Lovable Cloud)
- **Target Users**: IT service companies managing sales, delivery, and client relationships
- **Multi-tenant Architecture**: Support for multiple organizations with isolated data

### 2. User Roles & Access Control

Document all 5 system roles:

| Role | Description | Access Scope |
|------|-------------|--------------|
| **Admin** | Full system control | All modules, settings, user management |
| **Founder** | Business owner view | Revenue metrics, team management, strategic insights |
| **Branch Manager** | Regional oversight | Branch-level data, team performance, limited settings |
| **Sales Executive** | Sales operations | Leads, closures, calling, personal performance |
| **Delivery Team** | Project execution | Assigned deliveries only, no financial data visibility |
| **Client** | External portal | Own project status, document submission |

Include:
- Role-based navigation visibility rules
- Permission matrix by module
- Lifecycle states (onboarding, active, on_pip, notice_period, exited, disabled)

### 3. Authentication & Security

Document:
- **Login/Signup Flow**: Email-based authentication with email verification
- **Session Management**: Supabase Auth integration
- **Lifecycle State Blocking**: Automatic access revocation for exited/disabled users
- **Row-Level Security (RLS)**: Data isolation enforcement at database level

---

## Module Documentation

### 4. Dashboard Module

**Route**: `/dashboard`

**Role-Based Views**:

| View | Available To | Content |
|------|-------------|---------|
| Sales Dashboard | Sales Executive | Today's deals, revenue, daily target progress, monthly incentive |
| Admin Dashboard | Admin | Organization-wide metrics, efficiency scores, SLA status, heatmaps |
| Delivery Dashboard | Delivery Team | Pending/completed deliveries, SLA breaches |

**Components**:
- ProfileCompletionWidget
- EfficiencyScoresCard
- ServiceSlaComparisonCard
- SalesHeatmap / DeliveryHeatmap / ServiceDelayHeatmap
- SalesPerformanceTable
- DeliveryPerformanceTable
- AIPredictionCard
- AICoachingCard
- SlaAlertsCard
- CommissionSummaryCard / CSATNPSSummaryCard

**Input Fields**: None (display only)

### 5. AI Research Module

**Route**: `/ai-research`

**Access Control**: Requires `ai_research` permission (Admin auto-granted)

**Features**:
- AI Workspace for natural language queries
- Context-aware business intelligence
- Research summaries and recommendations

**Components**:
- AIWorkspace

### 6. AI Prospects Module

**Route**: `/ai-prospects`

**Access Control**: Requires `ai_prospecting` permission

**Tabs**:
1. **Prospects Directory**
   - AI-enriched prospect list with lead scores (0-100)
   - Classifications: Hot (80+), Warm (40-79), Cold (0-39)
   - Intent levels: Low, Medium, High
   - Status flow: New → Enriched → Contacted → Qualified → Converted

2. **LinkedIn Import**
   - Sales Navigator URL import
   - Automatic enrichment via AI

3. **AI Search**
   - Natural language prospect search
   - Semantic matching

4. **Lookalikes**
   - Similar company discovery based on closed deals

5. **Intent Signals**
   - Hiring signals
   - Tech adoption indicators
   - Funding news
   - Cloud/DevOps investments

6. **Workflows**
   - Automated prospect processing rules

**Input Fields**:
- Search query (text)
- Classification filter (dropdown: all/hot/warm/cold)
- Intent level filter (dropdown: all/high/medium/low)
- Status filter (dropdown: all/new/enriched/contacted/qualified)
- City filter (text)
- Employee size filter (dropdown)

**Actions**:
- Add Prospect (manual)
- Import from CSV
- Bulk Enrich
- Convert to Lead

### 7. Prospect List (Pre-Calling)

**Route**: `/prospects`

**Purpose**: Pre-calling control layer for batching contacts before entering Leads system

**Features**:
- Call list creation and management
- Attempt controls (max calls per prospect)
- Round-robin assignment to sales executives
- Duplicate detection

**Input Fields (Add Prospect)**:
- Business Name (required)
- Contact Person
- Mobile (required)
- Email
- City
- Industry (dropdown)
- Notes

**Status Flow**: New → Contacted → Interested → Converted to Lead

### 8. Daily Calling Tracker

**Route**: `/calling`

**Purpose**: Log and track sales calls with outcome-based conversion

**Stats Cards**:
- Total Calls Today
- Interested
- Callbacks
- Not Reachable

**Target Progress**:
- Daily call target (configurable)
- Interested target (10% of daily)

**Input Fields (Add Call)**:
- Business Name (required)
- Contact Person
- Mobile (required)
- City
- Call Outcome (dropdown): Not Reachable, Busy, Call Back, Interested, Not Interested
- Callback DateTime (if call_back selected)
- Remarks

**Call Log Table Columns**:
- Time, Business, Contact, Mobile, City, Outcome, Attempt #, Actions

**Actions**:
- Convert to Lead
- Convert to Deal (direct)
- Edit Call
- View History

### 9. Leads Module

**Route**: `/leads`

**Access**: Admin, Sales Executive

**Table Columns**:
- ID, Date, Business, Contact, Source, Category, Status, Actions

**Input Fields (Add/Edit Lead)**:
- Business Name (required)
- Contact Person (required)
- Mobile (required)
- Email
- City
- Industry (dropdown)
- Lead Source (dropdown): Google Ads, Meta, Telecalling, WhatsApp, Referral, Calling Tracker
- Client Category (dropdown): Local Service, Clinic, Real Estate, Restaurant, Coaching, Manufacturer
- Call Status (dropdown): Not Connected, Interested, Call Back, Closed, Lost
- Expected Amount (currency)
- Next Follow-up Date
- Remarks
- Sales Executive Assignment (Admin only)
- Secondary User Assignment
- Reference Details:
  - Reference Type (dropdown)
  - Reference Name
  - Reference Mobile
  - Reference Email
  - Internal Referrer (user dropdown)

**Actions**:
- Edit Lead
- Convert to Deal (Closure)

### 10. Closures (Deals) Module

**Route**: `/closures`

**Access**: Admin, Sales Executive, Delivery (limited view)

**Table Columns**:
- Deal #, Date, Business, Category, Amount*, Payment Status*, Actions
(*Hidden for Delivery role)

**Input Fields (Add/Edit Closure)**:
- Business Name (required)
- Mobile (required)
- Client Email
- Client Category (dropdown)
- Selected Services (multi-select)
- Deal Amount (required, currency)
- Payment Status (dropdown): Pending, Received
- Payment Mode (dropdown): UPI, Bank Transfer, Cash
- Website URL
- Wrong Commitment (toggle)
- Remarks
- Lead Reference (if converted from lead)
- Delivery Owner Assignment

**Actions**:
- Make Payment (PaymentDialog)
- Generate Invoice (InvoiceDialog)
- Send Email (EmailComposer)
- Assign to Delivery
- Edit Closure

### 11. Clients Module

**Route**: `/clients`

**Features**:
- Client Lifetime Value (CLV) tracking
- Duplicate detection
- AI recommendations

**Tabs**:
1. All Clients - Full client list with CLV metrics
2. Top CLV - Ranked by customer lifetime value
3. Duplicates (Admin) - Merge potential duplicates

**CLV Metrics**:
- Total Revenue Collected
- CLV Actual (3-year projection)
- CLV Trend (up/down/stable)
- Total Deals Count
- Average Deal Size
- Purchase Frequency
- Payment Reliability Score

**Input Fields**: Clients are auto-created from Closures

**Actions**:
- View Details
- AI Insights
- Merge Duplicates (Admin)

### 12. Delivery SLA Module

**Route**: `/delivery`

**Access**: Admin, Delivery, Branch Manager, Sales Executive

**Role-Based Views**:
- Delivery sees only assigned projects (no financial data)
- Admin/Manager sees all with full data

**Table Columns**:
- Deal, Client, Payment (Admin only), Details Received, Deadline, SLA Status, Delivery Status, Actions

**SLA Status Types**:
- Pending (yellow)
- On Time (green)
- Delayed (red)

**Delivery Status Options**:
- Pending, In Progress, On Hold, Completed

**Actions**:
- View Client Details
- Add/Edit Notes (Delivery)
- Mark Details Received
- Mark Website Live (triggers WhatsApp notification)
- Update Delivery Status

### 13. Tasks Module

**Route**: `/tasks`

**Stats Cards**:
- Total Tasks, Open, In Progress, Overdue, Completed

**Input Fields (Create Task)**:
- Title (required)
- Description
- Due Date (datetime)
- Priority (dropdown): Low, Medium, High, Urgent
- Assign To (user dropdown)

**Task Properties**:
- Status: Open, In Progress, Done, Overdue, Cancelled
- Linked Entity: Lead, Closure, Delivery, Prospect
- Auto-created flag (from call outcomes, delivery assignments)

**Filters**:
- Search (text)
- Status (dropdown)
- Priority (dropdown)

### 14. Support / Service Execution Module

**Route**: `/support`

**ITIL-Compliant Service Management**

**Tabs**:
1. All Items
2. Support
3. Delivery
4. SLA At Risk
5. Escalated
6. Analytics
7. Config (Escalation Matrix)

**Work Item Types**:
- Support Issue
- Delivery Task
- Client Request
- Internal Follow-up
- SLA Milestone

**Severity Levels (ITIL)**:
- Sev 1: Critical (30-min escalation)
- Sev 2: High (2-hour SLA)
- Sev 3: Medium (8-hour SLA)
- Sev 4: Low (24-hour SLA)

**Input Fields (Create Work Item)**:
- Type (dropdown)
- Title (required)
- Description
- Client (dropdown)
- Service (dropdown)
- Severity (selector)
- Priority (dropdown): Low, Medium, High, Critical
- Assign To (user dropdown)

**Features**:
- SLA countdown timers
- Escalation automation
- RCA (Root Cause Analysis) forms for high-severity
- CSAT surveys on completion
- NPS tracking

### 15. Incentives Module

**Route**: `/incentives`

**Access**: Admin, Sales Executive, Branch Manager

**Tabs**:
1. My Incentives - Personal sales dashboard
2. Approvals (Admin/Manager) - Pending incentive approvals
3. Leaderboards - Gamification rankings
4. Teams - Team performance
5. Badges - Achievement badges
6. History - Payout records

**Key Metrics**:
- Base Incentive per Deal (₹500)
- Team Incentives Total
- Period Bonuses (Quarterly/Yearly)
- Pending Approvals Count

**Features**:
- Commission calculations
- Achievement percentage tracking
- Payout status: Calculated → Approved → Paid
- Gamification: Leaderboards, Badges

### 16. Performance Module

**Route**: `/performance`

Document performance tracking and target management features.

### 17. Integrations Module

**Route**: `/integrations`

**Tabs**:
1. Payments - Razorpay, PayPal, UPI configuration
2. Email - Gmail, Outlook, SMTP setup
3. Zoho Books - Accounting sync
4. All Logs - Sync activity logs

**Input Fields (SMTP Config)**:
- SMTP Host
- SMTP Port
- Username
- Password (encrypted)
- From Email
- From Name
- Enable TLS (toggle)

**Actions**:
- Configure
- Test Connection
- Sync Now
- Disconnect
- View Logs
- Retry Failed Syncs

### 18. Lead Integrations Module

**Route**: `/lead-integrations`

Webhook integrations for automated lead capture:
- Google Ads webhooks
- Meta (Facebook) Ads webhooks
- Website form generator
- Custom API endpoint

### 19. Automations Module

**Route**: `/automations`

Workflow automation builder for:
- Lead assignment rules
- Follow-up sequences
- Notification triggers
- SLA alerts

---

## Settings Module (Admin Only)

**Route**: `/settings`

### 20. Settings Tabs Documentation

| Tab | Purpose | Key Input Fields |
|-----|---------|------------------|
| **Organization** | Company details | Name, Address, Currency, GST Number |
| **Appearance** | Theme & branding | Primary Color, Dark Mode, Font Family, Sidebar Style |
| **Services** | Service catalog | Name, SLA Hours, Base Price, Is Active |
| **Industries (Client Categories)** | Industry list | Name, Is Active |
| **Calling & Telephony** | Call settings | Daily Target, Max Attempts, Telephony Provider |
| **Incentives & Gamification** | Reward config | Per-Deal Amount, Team Bonus %, Leaderboard Enable |
| **AI Configuration** | AI engine settings | Model Selection, Usage Limits, Priority Queuing |
| **Chrome Extension** | Extension settings | API Keys, Capture Preferences |
| **LinkedIn** | LinkedIn integration | Rate Limits, Features Enable/Disable |
| **Custom Fields** | Dynamic fields | Field Name, Type, Entity, Required, Options |
| **Users** | User management | Invite, Role Assignment, Status Toggle |
| **Access Control** | Permission matrix | Module Access by Role, Feature Permissions |
| **AI Access Control** | AI permissions | AI Prospecting/Research Enable by Role/User |
| **Data Management** | Backup & restore | See detailed section below |

### 21. Data Management (Enterprise Feature)

**Sub-tabs**:

1. **Backups**
   - Create manual backups
   - Module selection (Clients, Leads, Deals, Tasks, etc.)
   - Download/Restore/Delete actions

2. **Schedule**
   - Enable automated backups
   - Frequency: Daily/Weekly/Monthly
   - Retention period: 7-90 days
   - Include audit logs toggle

3. **Demo Reset**
   - One-click reset to clean state
   - Clears transactional data
   - Preserves: Users, Roles, Services, Workflows, Integrations, Theme

4. **Anonymize**
   - Replace PII with demo placeholders
   - Field selection (Names, Emails, Phones, Addresses)
   - For demos and training environments

5. **Cloud**
   - AWS S3 / Azure Blob configuration
   - Bucket/Container settings
   - Access credentials (encrypted)
   - Auto-upload after backup

6. **Environment**
   - Label: Production / Staging / Demo
   - Cross-environment restore rules
   - Promotion workflows

7. **Clear Data**
   - Transactional only OR Full reset
   - Type-to-confirm safety: "DELETE ALL DATA"
   - Backup requirement before clear

8. **Audit Log**
   - All backup/restore/clear operations logged
   - User, timestamp, action, records affected

---

## Founder Mode

**Routes**: `/founder`, `/founder/team`, `/founder/targets`

Special executive view for business owners:

### Founder Dashboard
- Total Revenue / Cash Collected
- Salary % of Revenue
- RED Alerts (Team + SLA)
- Pod Summary (India / Global)
- Hot Lead Intelligence
- AI Business Insights

### Founder Team
- Full team management
- Salary visibility
- Pod assignment (India/Global)
- Employee status (Active, PIP, Exit)
- Reporting structure
- Services owned

### Founder Targets
- Revenue targets by period
- Achievement tracking
- Branch comparisons

---

## Client Portal

**Routes**: `/client/login`, `/client/dashboard`, `/client/submit-details`

External client-facing portal:
- OTP-based login (no password)
- Project status visibility
- Document/details submission
- CSAT survey responses

---

## Chat System

**Component**: `ChatPanel` (global)

**Features**:
- Entity-linked chat rooms (Lead, Deal, Delivery, Ticket, Task)
- Internal/External message toggle
- @mentions with user notifications
- File attachments
- AI thread summarization
- Action buttons (Create Task, Add Note)
- Real-time updates with optimistic UI

**Input Fields**:
- Message content (text area)
- Visibility toggle: Internal Only / Client Visible
- File attachment

---

## Edge Functions (Backend)

Document 37 Supabase Edge Functions:

| Function | Purpose |
|----------|---------|
| ai-business-insights | Generate business intelligence |
| ai-call-prediction | Predict optimal call times |
| ai-faq | AI-powered FAQ responses |
| ai-incentive-optimizer | Optimize incentive structures |
| ai-prospect-enrichment | Enrich prospect data with AI |
| ai-router | Route AI requests to appropriate models |
| ai-sales-coach | Sales coaching suggestions |
| automation-engine | Execute workflow automations |
| backup-export | Generate backup archives |
| check-sla-alerts | Monitor SLA breaches |
| client-otp | Generate/verify client OTPs |
| client-portal | Client portal API |
| create-user | User creation with role assignment |
| custom-lead-api | Public lead capture API |
| data-anonymize | PII anonymization |
| data-clear | Safe data deletion |
| data-restore | Restore from backup |
| extension-auth | Chrome extension authentication |
| extension-capture | Capture data from extension |
| extension-ai | Extension AI features |
| google-ads-webhook | Google Ads lead capture |
| internal-alerts | Internal notification system |
| linkedin-enrichment | LinkedIn profile enrichment |
| linkedin-webhook | LinkedIn lead capture |
| meta-webhook | Facebook Ads lead capture |
| password-reset | Password reset flow |
| process-email-queue | Async email sending |
| process-payment | Payment processing |
| send-email | Direct email sending |
| send-whatsapp | WhatsApp message triggers |
| sync-integration | Integration data sync |
| telephony-call | Click-to-call integration |
| test-integration | Integration testing |
| user-invite | User invitation system |
| website-lead | Website form submissions |
| whatsapp-followup | Automated WhatsApp follow-ups |
| zoho-sync | Zoho Books sync |

---

## Chrome Extension

Located in `/chrome-extension/`

Features:
- LinkedIn profile capture
- Quick prospect creation
- Authentication with main CRM
- AI-powered insights

---

## Data Types & Constants

### Lead Sources
- Google Ads, Meta, Telecalling, WhatsApp, Referral, Calling Tracker

### Client Categories
- Local Service, Clinic, Real Estate, Restaurant, Coaching, Manufacturer

### Call Statuses
- Not Connected, Interested, Call Back, Closed, Lost

### Payment Statuses
- Pending, Received

### Payment Modes
- UPI, Bank Transfer, Cash

### SLA Statuses
- Pending, On Time, Delayed

### Currencies Supported
- INR (₹), USD ($), AED, EUR (€), GBP (£)

---

## Implementation Plan

1. **Create Documentation File**: `/docs/CYBAEM_CRM_DOCUMENTATION.md`

2. **Structure**:
   - Executive Summary
   - Quick Start Guide
   - Module-by-Module Reference
   - API Reference (Edge Functions)
   - Database Schema Reference
   - Configuration Guide
   - Troubleshooting

3. **Format**:
   - Markdown with tables
   - Screenshots placeholders
   - Code examples for API calls
   - Input field specifications with types and validation rules

4. **Maintenance Notes**:
   - Version tracking
   - Last updated timestamps
   - Change log section

---

## Technical Notes for Documentation

- All dates use `date-fns` formatting
- Currency formatting via `formatCurrency()` utility
- Phone formatting via `formatPhone()` utility
- All tables use shadcn/ui Table components
- Forms use react-hook-form with Zod validation
- State management via TanStack Query (React Query)
- Real-time updates via Supabase Realtime subscriptions


# Comprehensive Synthetic Data Generation Plan

## Objective
Generate 50 sample records for each major entity across the Cybaem Tech CRM platform to validate all tabs, input fields, and AI functionality.

---

## Phase 1: Foundation Data (Prerequisites)

### 1.1 Users/Profiles
Use the existing 5 users in the system as the base for assignments:
- `ae6890af-f456-44b4-b5af-20aa05bfd43c` (rohan@cybaemtech.com)
- Plus 4 other existing users

No new users will be created (requires auth.users which we can't insert into directly).

### 1.2 Reference Data (Already Exists)
- **Services**: 12 active services (Website Design, Cloud Services, Cybersecurity, etc.)
- **Industries**: 16 active industries (Healthcare, Real Estate, IT & SaaS, etc.)

---

## Phase 2: Core Transactional Data (50 records each)

### 2.1 Clients Table
50 synthetic clients with:
- Indian company names (e.g., "Sharma Enterprises", "Tech Innovators Pvt Ltd")
- Mobile numbers (91xxxxxxxxxx format)
- Email addresses
- Cities across India (Mumbai, Bangalore, Delhi, Chennai, Hyderabad, Pune, Kolkata)
- Random industry assignments
- CLV metrics (total_revenue, deal_counts, clv_actual)
- Payment reliability scores (70-100)

### 2.2 AI Prospects Table
50 AI-enriched prospects with:
- Company names with tech/IT focus
- Lead scores (20-95 range, with 10 HOT prospects scoring 80+)
- Lead classifications (cold/warm/hot distribution: 20/20/10)
- Intent levels (low/medium/high)
- AI research summaries (realistic IT service needs)
- Primary contact details (name, email, phone, LinkedIn)
- Employee size ranges (10-50, 50-200, 200-500, 500+)
- Revenue ranges
- Tech stack data (AWS, Azure, WordPress, Shopify, etc.)
- Status distribution: new(15), enriched(20), contacted(10), qualified(5)

### 2.3 AI Prospect Intent Signals
100+ intent signals linked to prospects:
- Signal types: hiring, tech_adoption, expansion, cloud_devops, cybersecurity, funding
- Signal strengths (40-95)
- Detection dates within last 30 days
- Sources (LinkedIn, job boards, news, company website)

### 2.4 AI Prospect Decision Makers
75 decision makers across prospects:
- Roles: CTO, IT Manager, Head of Infrastructure, CEO, Director of Technology
- Email patterns with confidence scores
- LinkedIn URLs

### 2.5 Leads Table
50 leads with:
- Business names from various industries
- Contact persons and mobile numbers
- Cities across India
- Industry and service interest assignments
- Lead sources: telecalling(20), referral(10), website(10), google_ads(5), linkedin(5)
- Call statuses: not_connected(15), interested(15), call_back(10), closed(5), lost(5)
- Lead scores (10-90)
- Expected amounts (₹15,000 - ₹5,00,000)
- Sales executive assignments (round-robin across existing users)

### 2.6 Closures/Deals Table
50 deals with:
- Deal amounts (₹25,000 - ₹10,00,000)
- Selected services array
- Payment statuses: pending(20), received(30)
- Payment modes: upi, bank, cash
- Client categories: local_service, clinic, real_estate, restaurant, coaching, manufacturer
- Linked to clients
- Deal numbers auto-generated
- Various stages of completion

### 2.7 Delivery SLA Records
30 SLA records (linked to closures with received payments):
- SLA hours based on service type
- Delivery statuses: pending(10), in_progress(10), completed(10)
- Start times and deadlines
- Assigned delivery users
- SLA status: pending, on_time, delayed

---

## Phase 3: Activity & Interaction Data

### 3.1 Daily Call Logs
100 call logs with:
- Call outcomes: not_reachable(30), busy(15), call_back(20), interested(25), not_interested(10)
- Call types: cold_call(50), follow_up(40), reference(10)
- Call durations (0-15 minutes)
- Dates spread over last 30 days
- Sales executive assignments
- Some with callback_datetime set

### 3.2 Tasks
50 tasks with:
- Task titles relevant to sales/delivery
- Priorities: low(10), medium(20), high(15), urgent(5)
- Statuses: open(15), in_progress(15), done(15), overdue(5)
- Due dates (past 7 days to next 14 days)
- Linked to leads/closures/delivery
- Mix of auto-created and manual

### 3.3 Service Work Items
50 work items with:
- Types: support_issue(20), delivery_task(15), sla_milestone(5), client_request(10)
- Priorities: low(10), medium(20), high(15), critical(5)
- Statuses: open(15), in_progress(15), waiting(5), escalated(5), completed(10)
- ITIL severities: sev_4(20), sev_3(15), sev_2(10), sev_1(5)
- SLA deadlines and risk levels
- Linked to clients and deals

---

## Phase 4: AI & Analytics Data

### 4.1 AI Insights
30 AI insights with:
- Insight types: sales_performance, service_profitability, pipeline_risk, exit_risk, weekly_summary
- Confidence scores (65-95%)
- Recommendations in JSON format
- Status: generated(10), viewed(10), actioned(10)

### 4.2 AI Coaching Suggestions
10 coaching suggestion records per user:
- Suggestions with specific sales improvement tips
- Generated within last 7 days

### 4.3 AI Performance Predictions
20 prediction records with:
- Predicted metrics for next month
- Confidence intervals
- Trend indicators (up/down/stable)

---

## Phase 5: Incentives & Performance Data

### 5.1 Incentive Calculations
30 incentive records with:
- Period ranges (last 3 months)
- Base amounts (₹5,000 - ₹50,000)
- Achievement percentages (50-150%)
- Payout statuses: calculated(10), approved(10), paid(10)

### 5.2 Performance Targets
15 targets with:
- Target types: revenue, leads, closures
- Target values and achieved values
- Performance status: green/amber/red

---

## Phase 6: Communication & Chat Data

### 6.1 Chat Rooms
10 internal chat rooms with:
- Entity-linked chats (leads, closures)
- Team discussions

### 6.2 Chat Messages
100 chat messages across rooms:
- Realistic sales/delivery discussions
- Timestamps over last 30 days
- Read/unread status

---

## Technical Implementation

### Database Migration Approach
Create a single migration file that:
1. Uses `gen_random_uuid()` for IDs
2. Uses arrays and `unnest()` for bulk inserts
3. References existing users and configuration data
4. Maintains proper foreign key relationships
5. Uses realistic Indian business data

### Data Generation Strategy
```sql
-- Example pattern for generating 50 clients
INSERT INTO clients (id, business_name, mobile, email, city, industry_id, ...)
SELECT 
  gen_random_uuid(),
  'Company ' || n || ' ' || 
    (ARRAY['Pvt Ltd', 'Solutions', 'Technologies', 'Enterprises', 'Services'])[1 + (n % 5)],
  '91' || (7000000000 + n * 12345)::text,
  'contact' || n || '@example.com',
  (ARRAY['Mumbai', 'Bangalore', 'Delhi', 'Chennai', 'Pune', 'Hyderabad'])[1 + (n % 6)],
  (SELECT id FROM industries ORDER BY random() LIMIT 1),
  ...
FROM generate_series(1, 50) AS n;
```

### Validation Points
After insertion, verify:
- Dashboard shows populated metrics
- Leads page displays 50 leads with filters working
- Closures/Deals page shows deals across statuses
- AI Prospects page shows prospects with intent signals
- Support page shows work items with ITIL severity
- Calling tracker shows call history
- Incentives page shows calculations
- Tasks page shows task distribution

---

## Summary of Records to Create

| Entity | Count | Key Fields |
|--------|-------|------------|
| Clients | 50 | business_name, mobile, industry, CLV metrics |
| AI Prospects | 50 | company_name, lead_score, intent_level, AI research |
| AI Intent Signals | 100 | signal_type, strength, detected_at |
| AI Decision Makers | 75 | full_name, role_title, email |
| Leads | 50 | business_name, contact_person, call_status |
| Closures/Deals | 50 | amount, payment_status, services |
| Delivery SLA | 30 | sla_hours, delivery_status |
| Daily Call Logs | 100 | call_outcome, call_type, duration |
| Tasks | 50 | title, priority, status |
| Service Work Items | 50 | work_item_type, severity, priority |
| AI Insights | 30 | insight_type, confidence, recommendations |
| Incentive Calculations | 30 | base_amount, achievement_percentage |
| Chat Messages | 100 | content, timestamps |

**Total: ~715 records across all tables**

This comprehensive data set will enable full validation of all CRM functionality including AI features, ITIL governance, sales pipeline, and delivery tracking.

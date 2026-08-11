# Fast Track CRM

Build a web-based CRM called “Website Sales CRM – 6 Hour Delivery”.

Purpose:
Manage high-volume sales of a standardized website product with 6-hour delivery SLA.

User Roles:
1. Sales Executive
2. Admin / Manager
3. Delivery Team

ROLE RULES:
- Sales Exec: manage own leads & closures only
- Admin: full access + dashboards + incentives
- Delivery: view closed deals, manage SLA only

MODULES:

1) Leads
Fields:
Lead ID (auto), Date, Sales Executive, Lead Source (Google Ads, Meta, Telecalling, WhatsApp, Referral),
Client Category (Local Service, Clinic, Real Estate, Restaurant, Coaching, Manufacturer),
Business Name, Contact Person, Mobile, City,
Call Status (Not Connected, Interested, Call Back, Closed, Lost),
Next Follow-up Date, Remarks

2) Closures
Fields:
Deal ID (auto), Date, Sales Executive, Client Category,
Business Name, Mobile,
Amount (in rupees),
Payment Status (Pending/Received),
Payment Mode (UPI/Bank/Cash),
Wrong Commitment (Yes/No), Remarks

Rules:
- Deal moves to Delivery ONLY if Payment Status = Received
- Amount cannot be edited

3) Delivery SLA
Fields:
Deal ID (linked),
Payment Received (Yes/No),
Details Received (Yes/No),
Start Time (auto when both Yes),
Deadline (Start + 6 hours),
Website Live Time,
SLA Status (On Time / Delayed – auto)

4) Performance
Auto-calc per Sales Exec:
Deals Closed,
Daily Revenue = Deals × 15000,
Target Met = Yes if Deals ≥ 4

5) Incentives
Logic:
₹500 per closed deal
Monthly incentive auto-calculated
Editable by Admin only

DASHBOARDS:
- Sales Exec: Today’s deals, revenue, target status
- Admin: Deals per exec, revenue per exec, SLA compliance, daily revenue trend

STRICT RULES:
- No discounts
- No custom pricing
- Role-based access mandatory

Build clean SaaS UI, mobile responsive, production-ready.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://cybaemnova.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/7cd94ed7-fc88-489e-b0f7-3a0c9d25acf0).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

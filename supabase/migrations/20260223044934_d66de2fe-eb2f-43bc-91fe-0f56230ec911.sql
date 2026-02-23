
ALTER TYPE public.call_status ADD VALUE IF NOT EXISTS 'new';
ALTER TYPE public.call_status ADD VALUE IF NOT EXISTS 'contacted';
ALTER TYPE public.call_status ADD VALUE IF NOT EXISTS 'qualified';
ALTER TYPE public.call_status ADD VALUE IF NOT EXISTS 'follow_up';
ALTER TYPE public.call_status ADD VALUE IF NOT EXISTS 'proposal_sent';
ALTER TYPE public.call_status ADD VALUE IF NOT EXISTS 'negotiation';
ALTER TYPE public.call_status ADD VALUE IF NOT EXISTS 'won';

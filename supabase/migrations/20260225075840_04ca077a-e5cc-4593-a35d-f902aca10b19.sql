-- Add new values to project_status enum
ALTER TYPE project_status ADD VALUE IF NOT EXISTS 'draft' BEFORE 'active';
ALTER TYPE project_status ADD VALUE IF NOT EXISTS 'at_risk' AFTER 'on_hold';
ALTER TYPE project_status ADD VALUE IF NOT EXISTS 'delayed' AFTER 'at_risk';
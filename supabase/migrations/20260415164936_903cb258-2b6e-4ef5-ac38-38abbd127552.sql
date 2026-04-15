
-- Create payment type enum
DO $$ BEGIN
  CREATE TYPE public.payment_type_enum AS ENUM ('one_time', 'monthly', 'quarterly', 'yearly', 'custom');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Add columns to closures
ALTER TABLE public.closures
  ADD COLUMN IF NOT EXISTS payment_type public.payment_type_enum,
  ADD COLUMN IF NOT EXISTS start_date date,
  ADD COLUMN IF NOT EXISTS end_date date,
  ADD COLUMN IF NOT EXISTS billing_cycle integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS custom_cycle_count integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS total_value numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS mrr numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS arr numeric DEFAULT 0;

-- Add columns to sub_deals
ALTER TABLE public.sub_deals
  ADD COLUMN IF NOT EXISTS payment_type public.payment_type_enum,
  ADD COLUMN IF NOT EXISTS start_date date,
  ADD COLUMN IF NOT EXISTS end_date date,
  ADD COLUMN IF NOT EXISTS billing_cycle integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS custom_cycle_count integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS total_value numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS mrr numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS arr numeric DEFAULT 0;

-- Add columns to leads
ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS payment_type public.payment_type_enum,
  ADD COLUMN IF NOT EXISTS estimated_amount numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS start_date date,
  ADD COLUMN IF NOT EXISTS end_date date;

-- Create auto-calculation function
CREATE OR REPLACE FUNCTION public.calculate_payment_values()
RETURNS TRIGGER AS $$
DECLARE
  v_amount numeric;
  v_months numeric;
  v_cycles numeric;
BEGIN
  v_amount := COALESCE(NEW.amount, 0);
  
  -- Calculate billing cycles based on dates and payment type
  IF NEW.payment_type IS NULL OR NEW.payment_type = 'one_time' THEN
    NEW.billing_cycle := 1;
    NEW.total_value := v_amount;
    NEW.mrr := 0;
    NEW.arr := 0;
  ELSE
    -- Calculate months between start and end
    IF NEW.start_date IS NOT NULL AND NEW.end_date IS NOT NULL AND NEW.end_date > NEW.start_date THEN
      v_months := GREATEST(1, EXTRACT(YEAR FROM age(NEW.end_date, NEW.start_date)) * 12 
                  + EXTRACT(MONTH FROM age(NEW.end_date, NEW.start_date)));
    ELSE
      v_months := 12; -- default 1 year
    END IF;

    CASE NEW.payment_type
      WHEN 'monthly' THEN
        NEW.billing_cycle := v_months;
        NEW.total_value := v_amount * v_months;
        NEW.mrr := v_amount;
        NEW.arr := v_amount * 12;
      WHEN 'quarterly' THEN
        v_cycles := GREATEST(1, CEIL(v_months / 3.0));
        NEW.billing_cycle := v_cycles;
        NEW.total_value := v_amount * v_cycles;
        NEW.mrr := ROUND(v_amount / 3.0, 2);
        NEW.arr := ROUND(v_amount / 3.0, 2) * 12;
      WHEN 'yearly' THEN
        v_cycles := GREATEST(1, CEIL(v_months / 12.0));
        NEW.billing_cycle := v_cycles;
        NEW.total_value := v_amount * v_cycles;
        NEW.mrr := ROUND(v_amount / 12.0, 2);
        NEW.arr := v_amount;
      WHEN 'custom' THEN
        v_cycles := COALESCE(NEW.custom_cycle_count, 1);
        NEW.billing_cycle := v_cycles;
        NEW.total_value := v_amount * v_cycles;
        NEW.mrr := ROUND(v_amount * v_cycles / GREATEST(v_months, 1), 2);
        NEW.arr := NEW.mrr * 12;
    END CASE;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Trigger for closures
DROP TRIGGER IF EXISTS trg_calculate_closure_payment ON public.closures;
CREATE TRIGGER trg_calculate_closure_payment
  BEFORE INSERT OR UPDATE OF amount, payment_type, start_date, end_date, custom_cycle_count
  ON public.closures
  FOR EACH ROW
  EXECUTE FUNCTION public.calculate_payment_values();

-- Trigger for sub_deals
DROP TRIGGER IF EXISTS trg_calculate_subdeal_payment ON public.sub_deals;
CREATE TRIGGER trg_calculate_subdeal_payment
  BEFORE INSERT OR UPDATE OF amount, payment_type, start_date, end_date, custom_cycle_count
  ON public.sub_deals
  FOR EACH ROW
  EXECUTE FUNCTION public.calculate_payment_values();

-- Function to sync parent deal totals from sub-deals
CREATE OR REPLACE FUNCTION public.sync_deal_from_subdeals()
RETURNS TRIGGER AS $$
BEGIN
  -- Only sync if parent deal is in auto calc mode
  IF EXISTS (
    SELECT 1 FROM public.closures 
    WHERE id = COALESCE(NEW.parent_deal_id, OLD.parent_deal_id) 
    AND amount_calc_mode = 'auto'
  ) THEN
    UPDATE public.closures SET
      amount = sub.total_amount,
      total_value = sub.total_value,
      mrr = sub.total_mrr,
      arr = sub.total_arr
    FROM (
      SELECT 
        parent_deal_id,
        COALESCE(SUM(amount), 0) as total_amount,
        COALESCE(SUM(total_value), 0) as total_value,
        COALESCE(SUM(mrr), 0) as total_mrr,
        COALESCE(SUM(arr), 0) as total_arr
      FROM public.sub_deals
      WHERE parent_deal_id = COALESCE(NEW.parent_deal_id, OLD.parent_deal_id)
      GROUP BY parent_deal_id
    ) sub
    WHERE closures.id = sub.parent_deal_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trg_sync_deal_subdeals ON public.sub_deals;
CREATE TRIGGER trg_sync_deal_subdeals
  AFTER INSERT OR UPDATE OR DELETE ON public.sub_deals
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_deal_from_subdeals();

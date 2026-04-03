CREATE OR REPLACE FUNCTION notify_purchase_request_update()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    IF NEW.requested_by IS NOT NULL THEN
      PERFORM create_notification(
        NEW.requested_by,
        'purchase_approved',
        'Purchase Request ' || NEW.status,
        'Your purchase request "' || COALESCE(NEW.item_name, '') || '" is now ' || NEW.status,
        'purchase',
        'purchase_request',
        NEW.id,
        NEW.tenant_id
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
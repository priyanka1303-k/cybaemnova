DELETE FROM public.support_tickets
WHERE subject = 'Test ticket validation after scalar fix'
  AND description = 'Temporary validation from Lovable'
  AND source = 'portal'
  AND tenant_id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
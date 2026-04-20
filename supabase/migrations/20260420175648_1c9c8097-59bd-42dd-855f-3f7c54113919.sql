-- Test rake distribution end-to-end
DO $$
DECLARE
  _pool_id uuid := 'c36fde87-166a-4ba8-9cc3-535ff852d781';
BEGIN
  UPDATE public.pools SET status = 'active' WHERE id = _pool_id;
  UPDATE public.pools SET status = 'completed', winnings = 200, ended_at = now() WHERE id = _pool_id;
END $$;
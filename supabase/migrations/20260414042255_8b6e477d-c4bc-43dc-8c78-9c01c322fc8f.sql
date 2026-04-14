
-- Update join_pool to silently reject shadow-banned users
CREATE OR REPLACE FUNCTION public.join_pool(_pool_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  pool_record record;
  member_count integer;
  current_balance numeric;
  is_banned boolean;
BEGIN
  -- Check shadow ban silently
  SELECT is_shadow_banned INTO is_banned FROM public.profiles WHERE user_id = auth.uid();
  IF is_banned THEN
    RETURN; -- Silently do nothing
  END IF;

  SELECT buy_in, max_players, status INTO pool_record
  FROM public.pools WHERE id = _pool_id;

  IF pool_record IS NULL THEN
    RAISE EXCEPTION 'Pool not found';
  END IF;

  IF pool_record.status != 'open' THEN
    RAISE EXCEPTION 'Pool is not open for joining';
  END IF;

  SELECT COUNT(*) INTO member_count FROM public.pool_members WHERE pool_id = _pool_id;
  IF member_count >= pool_record.max_players THEN
    RAISE EXCEPTION 'Pool is full';
  END IF;

  IF EXISTS (SELECT 1 FROM public.pool_members WHERE pool_id = _pool_id AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Already a member of this pool';
  END IF;

  SELECT balance INTO current_balance FROM public.profiles WHERE user_id = auth.uid();
  IF current_balance < pool_record.buy_in THEN
    RAISE EXCEPTION 'Insufficient balance. Need S$% but have S$%', pool_record.buy_in, current_balance;
  END IF;

  INSERT INTO public.pool_members (pool_id, user_id, buy_in)
  VALUES (_pool_id, auth.uid(), pool_record.buy_in);

  UPDATE public.pools SET total_pot = total_pot + pool_record.buy_in WHERE id = _pool_id;
END;
$$;

-- Trigger to silently block shadow-banned users from creating transactions
CREATE OR REPLACE FUNCTION public.block_shadow_banned_transactions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  is_banned boolean;
BEGIN
  SELECT is_shadow_banned INTO is_banned FROM public.profiles WHERE user_id = NEW.user_id;
  IF is_banned THEN
    RETURN NULL; -- Silently prevent insert
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER check_shadow_ban_on_transaction
BEFORE INSERT ON public.transactions
FOR EACH ROW
EXECUTE FUNCTION public.block_shadow_banned_transactions();

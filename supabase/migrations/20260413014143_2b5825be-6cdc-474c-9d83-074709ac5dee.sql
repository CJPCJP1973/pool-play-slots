
-- Admin function to set any user's balance directly
CREATE OR REPLACE FUNCTION public.admin_set_balance(_user_id uuid, _new_balance numeric)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  IF _new_balance < 0 THEN
    RAISE EXCEPTION 'Balance cannot be negative';
  END IF;
  UPDATE public.profiles SET balance = _new_balance WHERE user_id = _user_id;
END;
$$;

-- Admin function to remove a member from a pool (and refund buy-in)
CREATE OR REPLACE FUNCTION public.admin_remove_member(_member_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _member record;
BEGIN
  IF NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  SELECT * INTO _member FROM public.pool_members WHERE id = _member_id;
  IF _member IS NULL THEN
    RAISE EXCEPTION 'Member not found';
  END IF;
  -- Refund buy-in
  UPDATE public.profiles SET balance = balance + _member.buy_in WHERE user_id = _member.user_id;
  -- Update pool pot
  UPDATE public.pools SET total_pot = total_pot - _member.buy_in WHERE id = _member.pool_id;
  -- Remove member
  DELETE FROM public.pool_members WHERE id = _member_id;
END;
$$;

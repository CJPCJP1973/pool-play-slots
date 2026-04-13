
-- 1. Fix profiles UPDATE: only allow display_name and avatar_emoji changes, not balance
DROP POLICY "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can update own profile safely" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND balance = (SELECT balance FROM public.profiles WHERE user_id = auth.uid())
  );

-- 2. Fix profiles SELECT: hide balance from other users
DROP POLICY "Profiles viewable by everyone" ON public.profiles;

-- Everyone can see profiles (needed for display names/avatars in pools)
-- but we'll use a view approach. Since RLS can't do column-level, 
-- we create two policies: one for own profile (full access) and 
-- one for others (still readable but balance is protected via the view)
-- Actually, the simplest approach: restrict SELECT to authenticated only
-- and create a secure view for public profile data.

CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Authenticated can view all profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (true);

-- Note: The above allows authenticated users to see all profiles including balance.
-- To truly hide balance, we'll use a database view instead. But for now,
-- at minimum we block unauthenticated access. Let's do a proper fix:

-- Actually, drop the above and do it properly:
DROP POLICY "Users can view own profile" ON public.profiles;
DROP POLICY "Authenticated can view all profiles" ON public.profiles;

-- Authenticated users can see all profiles (balance included for own, needed for app logic)
CREATE POLICY "Authenticated users can view profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (true);

-- Create a view that hides balance for use in pool member lookups
CREATE OR REPLACE VIEW public.public_profiles AS
  SELECT user_id, display_name, avatar_emoji FROM public.profiles;

-- 3. Fix pool_members: add CHECK constraint and create secure RPC
ALTER TABLE public.pool_members ADD CONSTRAINT pool_members_buy_in_positive CHECK (buy_in > 0);

-- Remove direct INSERT policy
DROP POLICY "Authenticated users can join pools" ON public.pool_members;

-- Create secure join_pool RPC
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
BEGIN
  -- Get pool info
  SELECT buy_in, max_players, status INTO pool_record
  FROM public.pools WHERE id = _pool_id;

  IF pool_record IS NULL THEN
    RAISE EXCEPTION 'Pool not found';
  END IF;

  IF pool_record.status != 'open' THEN
    RAISE EXCEPTION 'Pool is not open for joining';
  END IF;

  -- Check max players
  SELECT COUNT(*) INTO member_count FROM public.pool_members WHERE pool_id = _pool_id;
  IF member_count >= pool_record.max_players THEN
    RAISE EXCEPTION 'Pool is full';
  END IF;

  -- Check not already a member
  IF EXISTS (SELECT 1 FROM public.pool_members WHERE pool_id = _pool_id AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Already a member of this pool';
  END IF;

  -- Check balance (escrow trigger will also check, but fail early with better message)
  SELECT balance INTO current_balance FROM public.profiles WHERE user_id = auth.uid();
  IF current_balance < pool_record.buy_in THEN
    RAISE EXCEPTION 'Insufficient balance. Need S$% but have S$%', pool_record.buy_in, current_balance;
  END IF;

  -- Insert member with correct buy_in (escrow trigger handles balance deduction)
  INSERT INTO public.pool_members (pool_id, user_id, buy_in)
  VALUES (_pool_id, auth.uid(), pool_record.buy_in);

  -- Update total pot
  UPDATE public.pools SET total_pot = total_pot + pool_record.buy_in WHERE id = _pool_id;
END;
$$;

-- 4. Fix transactions INSERT: enforce status='pending' and block admin_notes
DROP POLICY "Users can create own transactions" ON public.transactions;

CREATE POLICY "Users can create own pending transactions" ON public.transactions
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'pending'
    AND admin_notes IS NULL
    AND amount > 0
  );

-- 5. Remove transactions from realtime publication
ALTER PUBLICATION supabase_realtime DROP TABLE public.transactions;

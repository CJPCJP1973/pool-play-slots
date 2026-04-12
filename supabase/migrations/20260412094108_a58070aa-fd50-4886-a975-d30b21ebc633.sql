
-- Trigger function: deduct buy-in from balance when joining a pool (escrow lock)
CREATE OR REPLACE FUNCTION public.escrow_lock_buyin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_balance numeric;
BEGIN
  SELECT balance INTO current_balance FROM public.profiles WHERE user_id = NEW.user_id;
  
  IF current_balance IS NULL OR current_balance < NEW.buy_in THEN
    RAISE EXCEPTION 'Insufficient SlotzDollarz balance. You need S$% but have S$%', NEW.buy_in, COALESCE(current_balance, 0);
  END IF;

  UPDATE public.profiles SET balance = balance - NEW.buy_in WHERE user_id = NEW.user_id;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_escrow_lock_buyin
BEFORE INSERT ON public.pool_members
FOR EACH ROW
EXECUTE FUNCTION public.escrow_lock_buyin();

-- Trigger function: distribute winnings when pool status changes to completed
CREATE OR REPLACE FUNCTION public.escrow_distribute_winnings()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  member_count integer;
  share numeric;
  member_record record;
BEGIN
  IF NEW.status = 'completed' AND OLD.status = 'active' THEN
    SELECT COUNT(*) INTO member_count FROM public.pool_members WHERE pool_id = NEW.id;
    
    IF member_count > 0 THEN
      share := NEW.winnings / member_count;
      
      FOR member_record IN SELECT user_id FROM public.pool_members WHERE pool_id = NEW.id
      LOOP
        UPDATE public.profiles SET balance = balance + share WHERE user_id = member_record.user_id;
      END LOOP;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_escrow_distribute_winnings
AFTER UPDATE ON public.pools
FOR EACH ROW
EXECUTE FUNCTION public.escrow_distribute_winnings();

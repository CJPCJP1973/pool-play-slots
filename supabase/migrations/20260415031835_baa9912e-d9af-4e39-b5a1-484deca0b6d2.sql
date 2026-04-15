
CREATE OR REPLACE FUNCTION public.escrow_distribute_winnings()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  member_count integer;
  rake numeric;
  distributable numeric;
  share numeric;
  member_record record;
BEGIN
  IF NEW.status = 'completed' AND OLD.status = 'active' THEN
    SELECT COUNT(*) INTO member_count FROM public.pool_members WHERE pool_id = NEW.id;
    
    IF member_count > 0 AND NEW.winnings > 0 THEN
      -- 5% rake
      rake := ROUND(NEW.winnings * 0.05, 2);
      distributable := NEW.winnings - rake;
      share := distributable / member_count;
      
      FOR member_record IN SELECT user_id FROM public.pool_members WHERE pool_id = NEW.id
      LOOP
        UPDATE public.profiles SET balance = balance + share WHERE user_id = member_record.user_id;
      END LOOP;

      -- Log the rake
      INSERT INTO public.admin_activity_log (admin_id, action, details)
      VALUES (
        NEW.creator_id,
        'rake_collected',
        jsonb_build_object('pool_id', NEW.id, 'total_winnings', NEW.winnings, 'rake_amount', rake, 'distributed', distributable, 'per_player', share, 'destination', '$fishkillerzstaking')
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

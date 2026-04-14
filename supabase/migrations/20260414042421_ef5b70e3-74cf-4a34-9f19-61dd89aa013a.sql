
-- Admin activity log table
CREATE TABLE public.admin_activity_log (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_id uuid NOT NULL,
  action text NOT NULL,
  target_user_id uuid,
  details jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_activity_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view activity log"
ON public.admin_activity_log FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert activity log"
ON public.admin_activity_log FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX idx_admin_activity_log_created_at ON public.admin_activity_log(created_at DESC);

-- Helper function to log admin actions
CREATE OR REPLACE FUNCTION public.log_admin_action(_action text, _target_user_id uuid DEFAULT NULL, _details jsonb DEFAULT '{}'::jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.admin_activity_log (admin_id, action, target_user_id, details)
  VALUES (auth.uid(), _action, _target_user_id, _details);
END;
$$;

-- Update admin_set_balance to log
CREATE OR REPLACE FUNCTION public.admin_set_balance(_user_id uuid, _new_balance numeric)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _old_balance numeric;
BEGIN
  IF NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  IF _new_balance < 0 THEN
    RAISE EXCEPTION 'Balance cannot be negative';
  END IF;
  SELECT balance INTO _old_balance FROM public.profiles WHERE user_id = _user_id;
  UPDATE public.profiles SET balance = _new_balance WHERE user_id = _user_id;
  PERFORM log_admin_action('balance_change', _user_id, jsonb_build_object('old_balance', _old_balance, 'new_balance', _new_balance));
END;
$$;

-- Update admin_toggle_shadow_ban to log
CREATE OR REPLACE FUNCTION public.admin_toggle_shadow_ban(_user_id uuid, _banned boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  UPDATE public.profiles SET is_shadow_banned = _banned WHERE user_id = _user_id;
  PERFORM log_admin_action(CASE WHEN _banned THEN 'shadow_ban' ELSE 'shadow_unban' END, _user_id, '{}'::jsonb);
END;
$$;

-- Update admin_remove_member to log
CREATE OR REPLACE FUNCTION public.admin_remove_member(_member_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
  UPDATE public.profiles SET balance = balance + _member.buy_in WHERE user_id = _member.user_id;
  UPDATE public.pools SET total_pot = total_pot - _member.buy_in WHERE id = _member.pool_id;
  DELETE FROM public.pool_members WHERE id = _member_id;
  PERFORM log_admin_action('remove_member', _member.user_id, jsonb_build_object('pool_id', _member.pool_id, 'refund', _member.buy_in));
END;
$$;

-- Update process_transaction to log approvals/rejections
CREATE OR REPLACE FUNCTION public.process_transaction()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'approved' AND OLD.status = 'pending' THEN
    IF NEW.type = 'deposit' THEN
      UPDATE public.profiles SET balance = balance + NEW.amount WHERE user_id = NEW.user_id;
    ELSIF NEW.type = 'withdrawal' THEN
      IF (SELECT balance FROM public.profiles WHERE user_id = NEW.user_id) < NEW.amount THEN
        RAISE EXCEPTION 'Insufficient balance';
      END IF;
      UPDATE public.profiles SET balance = balance - NEW.amount WHERE user_id = NEW.user_id;
    END IF;
    INSERT INTO public.admin_activity_log (admin_id, action, target_user_id, details)
    VALUES (auth.uid(), NEW.type || '_approved', NEW.user_id, jsonb_build_object('amount', NEW.amount, 'transaction_id', NEW.id));
  ELSIF NEW.status = 'rejected' AND OLD.status = 'pending' THEN
    INSERT INTO public.admin_activity_log (admin_id, action, target_user_id, details)
    VALUES (auth.uid(), NEW.type || '_rejected', NEW.user_id, jsonb_build_object('amount', NEW.amount, 'transaction_id', NEW.id));
  END IF;
  RETURN NEW;
END;
$$;

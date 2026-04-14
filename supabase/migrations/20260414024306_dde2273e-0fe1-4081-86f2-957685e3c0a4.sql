ALTER TABLE public.profiles ADD COLUMN is_shadow_banned boolean NOT NULL DEFAULT false;

-- Admin function to toggle shadow ban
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
END;
$$;
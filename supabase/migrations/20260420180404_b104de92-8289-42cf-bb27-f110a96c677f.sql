ALTER TABLE public.pools ADD COLUMN IF NOT EXISTS description text;

CREATE OR REPLACE FUNCTION public.validate_pool_description()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.description IS NOT NULL AND length(NEW.description) > 500 THEN
    RAISE EXCEPTION 'Description must be 500 characters or fewer';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_pool_description_trigger ON public.pools;
CREATE TRIGGER validate_pool_description_trigger
BEFORE INSERT OR UPDATE ON public.pools
FOR EACH ROW EXECUTE FUNCTION public.validate_pool_description();
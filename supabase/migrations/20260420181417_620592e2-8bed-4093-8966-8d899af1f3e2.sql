
-- 1. Helper: check pool membership without recursive RLS
CREATE OR REPLACE FUNCTION public.is_pool_member(_pool_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.pool_members
    WHERE pool_id = _pool_id AND user_id = _user_id
  )
$$;

-- 2. Restrict pool_members SELECT
DROP POLICY IF EXISTS "Authenticated users can view pool members" ON public.pool_members;

CREATE POLICY "Members and admins can view pool members"
ON public.pool_members
FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id
  OR public.is_pool_member(pool_id, auth.uid())
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

-- 3. Restrict session_screenshots SELECT to pool members + admins
DROP POLICY IF EXISTS "Authenticated users can view screenshots" ON public.session_screenshots;

CREATE POLICY "Pool members and admins can view screenshots"
ON public.session_screenshots
FOR SELECT
TO authenticated
USING (
  public.is_pool_member(pool_id, auth.uid())
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

-- 4. Force agent_requests to insert with status='pending'
DROP POLICY IF EXISTS "Authenticated users can request agents" ON public.agent_requests;

CREATE POLICY "Authenticated users can request agents"
ON public.agent_requests
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = requested_by
  AND status = 'pending'
);

-- 5. Make screenshots bucket private
UPDATE storage.buckets SET public = false WHERE id = 'screenshots';

-- 6. Storage policies on screenshots bucket
DROP POLICY IF EXISTS "Anyone can view screenshots" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated can view screenshots" ON storage.objects;
DROP POLICY IF EXISTS "Pool members can view screenshots" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload screenshots" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated can upload screenshots" ON storage.objects;

-- Uploader-owned uploads only (file path must start with the user's UID)
CREATE POLICY "Users can upload own screenshots"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'screenshots'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Read access: uploader, pool members of any related screenshot, or admin
CREATE POLICY "Pool members and admins can read screenshots"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'screenshots'
  AND (
    auth.uid()::text = (storage.foldername(name))[1]
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR EXISTS (
      SELECT 1 FROM public.session_screenshots ss
      WHERE ss.image_url LIKE '%' || name
        AND public.is_pool_member(ss.pool_id, auth.uid())
    )
  )
);

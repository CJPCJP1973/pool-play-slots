
-- 1. Fix profiles: restrict SELECT to own profile only, keep public_profiles view for lookups
DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Admins can view all profiles
CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 2. Fix session_screenshots: restrict to authenticated users
DROP POLICY IF EXISTS "Pool members can view screenshots" ON public.session_screenshots;
CREATE POLICY "Authenticated users can view screenshots"
  ON public.session_screenshots FOR SELECT TO authenticated
  USING (true);

-- 3. Fix pool_members: restrict to authenticated users
DROP POLICY IF EXISTS "Pool members viewable by everyone" ON public.pool_members;
CREATE POLICY "Authenticated users can view pool members"
  ON public.pool_members FOR SELECT TO authenticated
  USING (true);

-- 4. Fix screenshots storage: scope INSERT to uploader, add DELETE for owner
DROP POLICY IF EXISTS "Authenticated users can upload screenshots" ON storage.objects;
CREATE POLICY "Authenticated users can upload screenshots"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'screenshots' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users can delete own screenshots"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'screenshots' AND (storage.foldername(name))[1] = auth.uid()::text);

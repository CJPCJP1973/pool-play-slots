
-- 1. Block direct inserts into pool_members (force use of join_pool RPC which is SECURITY DEFINER)
CREATE POLICY "Block direct pool_members inserts"
ON public.pool_members
FOR INSERT
TO authenticated
WITH CHECK (false);

-- 2. Remove pool_members from realtime publication to prevent membership/buy-in leaks
ALTER PUBLICATION supabase_realtime DROP TABLE public.pool_members;

-- 3. Storage screenshots: add UPDATE policy (uploader or admin only)
CREATE POLICY "Uploader or admin can update screenshots"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'screenshots' AND (
    owner = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role)
  )
)
WITH CHECK (
  bucket_id = 'screenshots' AND (
    owner = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role)
  )
);

-- 4. Lock down SECURITY DEFINER admin functions: revoke from anon/authenticated
REVOKE EXECUTE ON FUNCTION public.admin_remove_member(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_set_balance(uuid, numeric) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_toggle_shadow_ban(uuid, boolean) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.log_admin_action(text, uuid, jsonb) FROM PUBLIC, anon, authenticated;

-- Re-grant to authenticated only (admin check is enforced inside the function)
GRANT EXECUTE ON FUNCTION public.admin_remove_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_balance(uuid, numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_toggle_shadow_ban(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_admin_action(text, uuid, jsonb) TO authenticated;

-- has_role and is_pool_member are helpers used in RLS; revoke from anon
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_pool_member(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_pool_member(uuid, uuid) TO authenticated;

-- join_pool: only authenticated users
REVOKE EXECUTE ON FUNCTION public.join_pool(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_pool(uuid) TO authenticated;

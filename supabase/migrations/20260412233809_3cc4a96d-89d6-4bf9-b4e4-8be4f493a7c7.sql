-- Agent requests table
CREATE TABLE public.agent_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  requested_by uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  admin_notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.agent_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view approved agents" ON public.agent_requests
  FOR SELECT USING (status = 'approved' OR auth.uid() = requested_by OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated users can request agents" ON public.agent_requests
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = requested_by);

CREATE POLICY "Admins can update agent requests" ON public.agent_requests
  FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete agent requests" ON public.agent_requests
  FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

-- Session screenshots table
CREATE TABLE public.session_screenshots (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  pool_id uuid NOT NULL,
  uploaded_by uuid NOT NULL,
  type text NOT NULL CHECK (type IN ('start', 'end')),
  image_url text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.session_screenshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Pool members can view screenshots" ON public.session_screenshots
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can upload screenshots" ON public.session_screenshots
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = uploaded_by);

-- Storage bucket for screenshots
INSERT INTO storage.buckets (id, name, public) VALUES ('screenshots', 'screenshots', true);

CREATE POLICY "Anyone can view screenshots" ON storage.objects
  FOR SELECT USING (bucket_id = 'screenshots');

CREATE POLICY "Authenticated users can upload screenshots" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'screenshots');

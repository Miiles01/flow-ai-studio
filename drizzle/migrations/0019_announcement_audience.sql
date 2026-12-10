ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS audience text NOT NULL DEFAULT 'all' CHECK (audience IN ('all','current'));
DROP POLICY IF EXISTS "Published announcements readable" ON public.announcements;
CREATE POLICY "Published announcements readable" ON public.announcements FOR SELECT TO authenticated
  USING (published_at IS NOT NULL AND published_at <= now() AND (expires_at IS NULL OR expires_at > now())
    AND (audience = 'all' OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = (select auth.uid()) AND p.created_at <= announcements.published_at)));
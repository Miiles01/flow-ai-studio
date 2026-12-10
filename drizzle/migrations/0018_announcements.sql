CREATE TABLE public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  image_url text,
  link_url text,
  link_label text,
  featured boolean NOT NULL DEFAULT false,
  lang text CHECK (lang IS NULL OR lang IN ('es','en','pt','fr')),
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published announcements readable" ON public.announcements FOR SELECT TO authenticated
  USING (published_at IS NOT NULL AND published_at <= now() AND (expires_at IS NULL OR expires_at > now()));
CREATE INDEX announcements_published_idx ON public.announcements (published_at DESC);
CREATE TRIGGER update_announcements_updated_at BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.announcement_reads (
  user_id uuid NOT NULL,
  announcement_id uuid NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, announcement_id)
);
ALTER TABLE public.announcement_reads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own reads select" ON public.announcement_reads FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Own reads insert" ON public.announcement_reads FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Own reads update" ON public.announcement_reads FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE INDEX announcement_reads_announcement_idx ON public.announcement_reads (announcement_id);

CREATE POLICY "Announcement images public read" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'announcements');
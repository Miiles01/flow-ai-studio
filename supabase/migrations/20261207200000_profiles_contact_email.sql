-- Contacto directo del onboarding: la persona elige número (phone) o correo.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS contact_email text;

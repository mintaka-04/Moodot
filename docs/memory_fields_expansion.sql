-- Reference migration: adds day_segment, weather, and encrypted with_whom_text fields to memories.
-- Apply once against the target Postgres database (Supabase SQL editor, psql, etc.) when ready.

ALTER TABLE public.memories
  ADD COLUMN IF NOT EXISTS day_segment text,
  ADD COLUMN IF NOT EXISTS weather text,
  ADD COLUMN IF NOT EXISTS with_whom_text_ciphertext text,
  ADD COLUMN IF NOT EXISTS with_whom_text_iv text,
  ADD COLUMN IF NOT EXISTS with_whom_text_key_version smallint NOT NULL DEFAULT 1;

COMMENT ON COLUMN public.memories.day_segment IS
  'Time-of-day segment at memory_at (Late Night | Dawn | Morning | Afternoon | Dusk | Night)';

COMMENT ON COLUMN public.memories.weather IS
  'Weather condition at memory location (Clear | Cloudy | Foggy | Rainy | Snowy)';

COMMENT ON COLUMN public.memories.with_whom_text_ciphertext IS
  'Encrypted companion name/note payload (AES-256-GCM ciphertext + auth tag, base64 encoded)';

COMMENT ON COLUMN public.memories.with_whom_text_iv IS
  'AES-256-GCM IV for encrypted with_whom_text (base64 encoded)';

COMMENT ON COLUMN public.memories.with_whom_text_key_version IS
  'Server-side with_whom_text encryption key version';

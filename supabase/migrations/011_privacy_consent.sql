-- ============================================================
-- Data Privacy Act (RA 10173) consent at submission — FR-2.9.
-- The submit dialog now requires the applicant to tick a consent
-- box; the time consent was given is stored on the application
-- (privacyConsentAt in the app, mapped in remoteDb.js).
-- Additive and idempotent: nullable column, no backfill (drafts
-- and applications submitted before this change have no consent
-- record, which is accurate).
-- Depends on 002, 004.
-- ============================================================

ALTER TABLE public.promotion_applications
  ADD COLUMN IF NOT EXISTS privacy_consent_at TIMESTAMPTZ;

COMMENT ON COLUMN public.promotion_applications.privacy_consent_at IS
  'When the applicant gave Data Privacy Act (RA 10173) consent on submission.';

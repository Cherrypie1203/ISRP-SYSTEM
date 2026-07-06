-- ============================================================
-- Document workflow + role permissions
-- Adds per-criterion document linking and reviewer verification
-- columns to promotion_documents, replaces the legacy 'dept'
-- role with 'chair'/'dean' everywhere it's checked, and rewrites
-- the RLS policies on promotion_applications / promotion_documents
-- so chair/dean are scoped to their own department/college,
-- OVCAA has full read+flag access, and CAPP/APC/BOR are
-- read-only on documents (matches src/lib/workflow.js
-- canReviewDocuments / canVerifyDocuments and the client-side
-- scopeFilter chair/dean logic in the app).
-- Depends on 001, 002, 004.
-- ============================================================

-- ============================================
-- users: allow chair/dean (the 004 constraint predates the
-- dept -> chair/dean split); keep 'dept' too for any rows that
-- haven't been migrated by the app's local migrate() yet.
-- ============================================
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('admin', 'faculty', 'dept', 'chair', 'dean', 'ovcaa', 'capp', 'apc', 'bor', 'evaluator'));

-- ============================================
-- Storage bucket: documentService.js uploads to and reads public URLs
-- from a 'promotion_documents' bucket that was never actually created
-- by any migration — uploads would 404 without this. Public so
-- getPublicUrl() (used for viewing/downloading) works as coded; only
-- authenticated users may write. Faculty documents are visible to
-- anyone with the URL, matching the app's current (documented, not
-- silently changed here) design — revisit with signed URLs if these
-- documents need to stay private end-to-end.
-- ============================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('promotion_documents', 'promotion_documents', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS promotion_documents_storage_read ON storage.objects;
CREATE POLICY promotion_documents_storage_read ON storage.objects FOR SELECT
  USING (bucket_id = 'promotion_documents');

DROP POLICY IF EXISTS promotion_documents_storage_write ON storage.objects;
CREATE POLICY promotion_documents_storage_write ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'promotion_documents');

DROP POLICY IF EXISTS promotion_documents_storage_delete ON storage.objects;
CREATE POLICY promotion_documents_storage_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'promotion_documents');

-- ============================================
-- promotion_documents: per-criterion linking + verification trail
-- ============================================
ALTER TABLE promotion_documents
  ADD COLUMN IF NOT EXISTS item_id VARCHAR(100),
  ADD COLUMN IF NOT EXISTS item_label VARCHAR(500),
  ADD COLUMN IF NOT EXISTS verified_by UUID REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMP;

CREATE INDEX IF NOT EXISTS idx_promotion_documents_item_id ON promotion_documents(item_id);

-- ============================================
-- Scope helpers: current signed-in user's department and college,
-- mirroring getUserCollege()/scopeFilter() in src/lib/workflow.js.
-- ============================================
CREATE OR REPLACE FUNCTION current_app_dept_id()
RETURNS UUID AS $$
  SELECT dept_id FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION current_app_college()
RETURNS VARCHAR AS $$
  SELECT d.college FROM public.users u JOIN public.departments d ON d.id = u.dept_id WHERE u.id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- ============================================
-- promotion_applications: replace the blanket "any reviewer role
-- sees everything" policy from 004 with per-role scoping.
-- ============================================
DROP POLICY IF EXISTS applications_reviewers ON promotion_applications;

CREATE POLICY applications_admin ON promotion_applications FOR ALL TO authenticated
  USING (current_app_role() = 'admin') WITH CHECK (current_app_role() = 'admin');

-- Chair: read/endorse applications from their own department only.
CREATE POLICY applications_chair ON promotion_applications FOR ALL TO authenticated
  USING (current_app_role() = 'chair' AND dept_id = current_app_dept_id())
  WITH CHECK (current_app_role() = 'chair' AND dept_id = current_app_dept_id());

-- Dean: read/endorse applications from any department in their college.
CREATE POLICY applications_dean ON promotion_applications FOR ALL TO authenticated
  USING (current_app_role() = 'dean' AND college = current_app_college())
  WITH CHECK (current_app_role() = 'dean' AND college = current_app_college());

-- OVCAA: full read/write access across all colleges (completeness checks).
CREATE POLICY applications_ovcaa ON promotion_applications FOR ALL TO authenticated
  USING (current_app_role() = 'ovcaa') WITH CHECK (current_app_role() = 'ovcaa');

-- CAPP: reads everything (needed to see the full queue) but only ever
-- writes rows it's actively scoring; app-level logic gates the stage
-- transition, this just grants the DB access the client-side flow needs.
CREATE POLICY applications_capp ON promotion_applications FOR ALL TO authenticated
  USING (current_app_role() = 'capp') WITH CHECK (current_app_role() = 'capp');

-- APC/USAPP and BOR: read + advance rows at their own stage.
CREATE POLICY applications_apc ON promotion_applications FOR ALL TO authenticated
  USING (current_app_role() = 'apc') WITH CHECK (current_app_role() = 'apc');
CREATE POLICY applications_bor ON promotion_applications FOR ALL TO authenticated
  USING (current_app_role() = 'bor') WITH CHECK (current_app_role() = 'bor');

-- Legacy 'evaluator' role kept from the 001/004 schema for compatibility.
CREATE POLICY applications_evaluator ON promotion_applications FOR ALL TO authenticated
  USING (current_app_role() = 'evaluator') WITH CHECK (current_app_role() = 'evaluator');

-- ============================================
-- promotion_documents: same scoping as applications, but CAPP/APC/BOR
-- are read-only here (spec: "CAPP Evaluators: read-only access to all
-- supporting documents") — they never verify/flag, only view.
-- ============================================
DROP POLICY IF EXISTS documents_rw ON promotion_documents;

CREATE POLICY documents_admin ON promotion_documents FOR ALL TO authenticated
  USING (current_app_role() = 'admin') WITH CHECK (current_app_role() = 'admin');

CREATE POLICY documents_faculty ON promotion_documents FOR ALL TO authenticated
  USING (application_id IN (SELECT id FROM promotion_applications WHERE faculty_id = auth.uid()))
  WITH CHECK (application_id IN (SELECT id FROM promotion_applications WHERE faculty_id = auth.uid()));

CREATE POLICY documents_chair ON promotion_documents FOR ALL TO authenticated
  USING (
    current_app_role() = 'chair'
    AND application_id IN (SELECT id FROM promotion_applications WHERE dept_id = current_app_dept_id())
  )
  WITH CHECK (
    current_app_role() = 'chair'
    AND application_id IN (SELECT id FROM promotion_applications WHERE dept_id = current_app_dept_id())
  );

CREATE POLICY documents_dean ON promotion_documents FOR ALL TO authenticated
  USING (
    current_app_role() = 'dean'
    AND application_id IN (SELECT id FROM promotion_applications WHERE college = current_app_college())
  )
  WITH CHECK (
    current_app_role() = 'dean'
    AND application_id IN (SELECT id FROM promotion_applications WHERE college = current_app_college())
  );

-- OVCAA: full read/write (flag missing or invalid documents) across all colleges.
CREATE POLICY documents_ovcaa ON promotion_documents FOR ALL TO authenticated
  USING (current_app_role() = 'ovcaa') WITH CHECK (current_app_role() = 'ovcaa');

-- CAPP / APC / BOR: read-only.
CREATE POLICY documents_read_only_reviewers ON promotion_documents FOR SELECT TO authenticated
  USING (current_app_role() IN ('capp', 'apc', 'bor', 'evaluator'));

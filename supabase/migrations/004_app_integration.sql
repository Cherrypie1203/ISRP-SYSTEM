-- ============================================================
-- App integration: aligns the 001 schema with the ISRP app's
-- data model, adds the auth trigger that creates profile rows,
-- secures the 001 tables with RLS, and seeds departments.
-- Depends on 001 and 002.
-- ============================================================

-- ============================================
-- users: app roles + profile fields
-- ============================================
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('admin', 'faculty', 'dept', 'ovcaa', 'capp', 'apc', 'bor', 'evaluator'));

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS dept_id UUID REFERENCES departments(id),
  ADD COLUMN IF NOT EXISTS position VARCHAR(255),
  ADD COLUMN IF NOT EXISTS employee_id VARCHAR(100),
  -- accounts provisioned by the admin start with a default password
  -- and must set their own on first login
  ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT false;

-- ============================================
-- departments: college grouping used by the app
-- ============================================
ALTER TABLE departments
  ADD COLUMN IF NOT EXISTS college VARCHAR(255);

INSERT INTO departments (id, name, college) VALUES
  ('a1000000-0000-4000-8000-000000000001', 'Department of Information Sciences', 'College of Information and Computing Sciences'),
  ('a1000000-0000-4000-8000-000000000002', 'Department of Computer Science',     'College of Information and Computing Sciences'),
  ('a1000000-0000-4000-8000-000000000003', 'Department of Mathematics',          'College of Natural Sciences and Mathematics'),
  ('a1000000-0000-4000-8000-000000000004', 'Department of English',              'College of Social Sciences and Humanities')
ON CONFLICT (name) DO UPDATE SET college = EXCLUDED.college;

-- ============================================
-- promotion_applications: app-shaped columns
-- faculty_id now references users directly (the app has no
-- separate faculty-profile concept).
-- ============================================
ALTER TABLE promotion_applications DROP CONSTRAINT IF EXISTS promotion_applications_faculty_id_fkey;
ALTER TABLE promotion_applications
  ADD CONSTRAINT promotion_applications_faculty_id_fkey
  FOREIGN KEY (faculty_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE promotion_applications DROP CONSTRAINT IF EXISTS promotion_applications_application_status_check;
ALTER TABLE promotion_applications ALTER COLUMN promotion_type DROP NOT NULL;

ALTER TABLE promotion_applications
  ADD COLUMN IF NOT EXISTS stage VARCHAR(40) DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS previous_points NUMERIC(10,4) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS previous_by_criterion JSONB,
  ADD COLUMN IF NOT EXISTS criteria JSONB,
  ADD COLUMN IF NOT EXISTS documents JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS history JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS evaluator_comments JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS bor_resolution JSONB,
  ADD COLUMN IF NOT EXISTS faculty_name VARCHAR(255),
  ADD COLUMN IF NOT EXISTS employee_id VARCHAR(100),
  ADD COLUMN IF NOT EXISTS college VARCHAR(255),
  ADD COLUMN IF NOT EXISTS dept_id UUID REFERENCES departments(id);

CREATE INDEX IF NOT EXISTS idx_promotion_applications_stage ON promotion_applications(stage);

-- ============================================
-- audit_logs: display name used by the app's audit trail
-- ============================================
ALTER TABLE audit_logs
  ADD COLUMN IF NOT EXISTS user_name VARCHAR(255);

-- ============================================
-- Auto-create a profile row when an auth user signs up.
-- Role and profile fields come from signup metadata.
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER SET search_path = public
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, role, status, dept_id, position, employee_id, must_change_password)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'role', 'faculty'),
    'active',
    NULLIF(NEW.raw_user_meta_data->>'dept_id', '')::uuid,
    NEW.raw_user_meta_data->>'position',
    NEW.raw_user_meta_data->>'employee_id',
    COALESCE((NEW.raw_user_meta_data->>'must_change_password')::boolean, false)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- Row Level Security for the 001 tables
-- (current_app_role() comes from migration 002)
-- ============================================
ALTER TABLE users                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments           ENABLE ROW LEVEL SECURITY;
ALTER TABLE promotion_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE promotion_documents   ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications         ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs            ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluators            ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluations           ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_workflows    ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_config         ENABLE ROW LEVEL SECURITY;

-- users: everyone signed-in can read the directory (names shown across
-- the app); only the user themself or an admin can update.
CREATE POLICY users_read   ON users FOR SELECT TO authenticated USING (true);
CREATE POLICY users_update ON users FOR UPDATE TO authenticated
  USING (id = auth.uid() OR current_app_role() = 'admin')
  WITH CHECK (id = auth.uid() OR current_app_role() = 'admin');

-- departments: readable by all; managed by admin
CREATE POLICY departments_read  ON departments FOR SELECT TO authenticated USING (true);
CREATE POLICY departments_admin ON departments FOR ALL TO authenticated
  USING (current_app_role() = 'admin') WITH CHECK (current_app_role() = 'admin');

-- applications: faculty own their rows; reviewer roles see and update all
CREATE POLICY applications_faculty ON promotion_applications FOR ALL TO authenticated
  USING (faculty_id = auth.uid())
  WITH CHECK (faculty_id = auth.uid());
CREATE POLICY applications_reviewers ON promotion_applications FOR ALL TO authenticated
  USING (current_app_role() IN ('admin', 'dept', 'ovcaa', 'capp', 'apc', 'bor', 'evaluator'))
  WITH CHECK (current_app_role() IN ('admin', 'dept', 'ovcaa', 'capp', 'apc', 'bor', 'evaluator'));

-- documents metadata table (unused by the app for now; keep locked to same rule)
CREATE POLICY documents_rw ON promotion_documents FOR ALL TO authenticated
  USING (
    current_app_role() IN ('admin', 'dept', 'ovcaa', 'capp', 'apc', 'bor', 'evaluator')
    OR application_id IN (SELECT id FROM promotion_applications WHERE faculty_id = auth.uid())
  )
  WITH CHECK (
    current_app_role() IN ('admin', 'dept', 'ovcaa', 'capp', 'apc', 'bor', 'evaluator')
    OR application_id IN (SELECT id FROM promotion_applications WHERE faculty_id = auth.uid())
  );

-- notifications: read/update own; any signed-in user may create one
-- (submitting an application notifies the reviewers)
CREATE POLICY notifications_own ON notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY notifications_update ON notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY notifications_insert ON notifications FOR INSERT TO authenticated
  WITH CHECK (true);

-- audit: append-only for everyone signed in; only admin reads
CREATE POLICY audit_insert ON audit_logs FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY audit_read   ON audit_logs FOR SELECT TO authenticated
  USING (current_app_role() = 'admin');

-- remaining 001 tables: admin only until the app uses them
CREATE POLICY evaluators_admin ON evaluators FOR ALL TO authenticated
  USING (current_app_role() = 'admin') WITH CHECK (current_app_role() = 'admin');
CREATE POLICY evaluations_admin ON evaluations FOR ALL TO authenticated
  USING (current_app_role() = 'admin') WITH CHECK (current_app_role() = 'admin');
CREATE POLICY workflows_admin ON approval_workflows FOR ALL TO authenticated
  USING (current_app_role() = 'admin') WITH CHECK (current_app_role() = 'admin');
CREATE POLICY config_admin ON system_config FOR ALL TO authenticated
  USING (current_app_role() = 'admin') WITH CHECK (current_app_role() = 'admin');

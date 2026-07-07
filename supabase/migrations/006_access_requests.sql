-- ============================================================
-- Access requests: self-registration (faculty/chair/dean/ovcaa/
-- capp/apc/bor request access at /request-access; an admin
-- reviews and assigns the actual role on approval). Matches the
-- shape written by addAccessRequest/updateAccessRequest in
-- src/lib/db.js and read/written by RequestAccessPage.jsx /
-- AccessRequestsPage.jsx.
-- Depends on 001, 004 (current_app_role(), departments).
-- ============================================================

CREATE TABLE IF NOT EXISTS access_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('faculty', 'chair', 'dean', 'ovcaa', 'capp', 'apc', 'bor')),
  college VARCHAR(255),
  dept_id UUID REFERENCES departments(id),
  employee_id VARCHAR(100),
  details TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'deferred', 'approved', 'rejected')),
  reason TEXT,
  reviewed_by VARCHAR(255),
  reviewed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_access_requests_email ON access_requests(email);
CREATE INDEX IF NOT EXISTS idx_access_requests_status ON access_requests(status);

ALTER TABLE access_requests ENABLE ROW LEVEL SECURITY;

-- /request-access is a public, pre-login page — the submitter has no
-- session, so this must be open to the 'anon' role. WITH CHECK keeps it
-- to a fresh, unreviewed 'pending' row only: a visitor can file a request
-- but can't self-approve, backdate a review, or plant a rejection reason.
CREATE POLICY access_requests_insert ON access_requests FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL AND reason IS NULL);

-- Only admins may read or act on requests (applicant PII: name, email,
-- employee ID) — mirrors AccessRequestsPage.jsx's own admin-only guard.
CREATE POLICY access_requests_admin ON access_requests FOR ALL TO authenticated
  USING (current_app_role() = 'admin') WITH CHECK (current_app_role() = 'admin');

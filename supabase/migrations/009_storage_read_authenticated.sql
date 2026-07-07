-- ============================================================
-- Restrict the promotion_documents Storage bucket's read policy
-- to signed-in users. It previously had no role restriction at
-- all (FOR SELECT USING (bucket_id = ...), no TO authenticated),
-- so anyone — including an unauthenticated visitor — could list
-- and download every uploaded file (TORs, diplomas, certificates)
-- if they could guess/enumerate storage paths. Per-document
-- authorization is still enforced at the table level (the
-- documents_* policies on promotion_documents from 005) and the
-- app prefers signed URLs for viewing; this closes the anon gap
-- at the Storage layer itself.
-- Depends on 005.
-- ============================================================
DROP POLICY IF EXISTS promotion_documents_storage_read ON storage.objects;
CREATE POLICY promotion_documents_storage_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'promotion_documents');

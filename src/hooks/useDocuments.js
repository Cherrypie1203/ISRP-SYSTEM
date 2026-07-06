import { useCallback } from 'react';
import documentService from '../services/documentService';

// Stateless wrapper: callers manage local UI state and the authoritative
// documents array lives on the application object (JSONB). These helpers
// return a { success, data?, error? } shape to match existing callers.
export const useDocuments = () => {
  const uploadDocument = useCallback(async (file, applicationId, documentType, uploaderId, itemId = null, itemLabel = null) => {
    // Use the combined operation that uploads and inserts the DB row.
    try {
      const { data, error } = await documentService.uploadAndRecordDocument(file, applicationId, documentType, uploaderId, itemId, itemLabel);
      if (error) return { success: false, error };
      return { success: true, data };
    } catch (err) {
      return { success: false, error: err.message || String(err) };
    }
  }, []);

  const verifyDocument = useCallback(async (documentId, isVerified, verificationNotes, verifiedBy = null) => {
    try {
      const { data, error } = await documentService.verifyDocument(documentId, isVerified, verificationNotes, verifiedBy);
      if (error) return { success: false, error };
      return { success: true, data: data[0] };
    } catch (err) {
      return { success: false, error: err.message || String(err) };
    }
  }, []);

  const deleteDocument = useCallback(async (documentId, filePath) => {
    try {
      const res = await documentService.deleteDocument(documentId, filePath);
      if (res.error) return { success: false, error: res.error };
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message || String(err) };
    }
  }, []);

  return { uploadDocument, verifyDocument, deleteDocument };
};

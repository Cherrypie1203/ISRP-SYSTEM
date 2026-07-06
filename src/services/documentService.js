import { supabase } from './supabaseClient';

class DocumentService {
  static sanitizePathSegment(value) {
    return String(value || '')
      .trim()
      .toLowerCase()
      .replace(/\/+/g, '-')
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-_\.]/g, '')
      .replace(/\.{2,}/g, '.')
      .replace(/(^[\-\.]+|[\-\.]+$)/g, '')
      .slice(0, 50) || 'unknown';
  }

  /**
   * Upload a document to Supabase storage
   */
  async uploadDocument(file, applicationId, documentType) {
    if (!supabase) {
      return { data: null, error: 'Supabase storage is not configured.' };
    }

    try {
      // A filename with no dot (e.g. "evil/../../etc") would otherwise pass
      // straight through split('.').pop() unchanged, embedding slashes/
      // relative-path segments into the Storage path. Keep only a short,
      // safe extension; fall back to "bin" if nothing sane is found.
      const rawExt = file.name.includes('.') ? file.name.split('.').pop() : '';
      const fileExt = /^[a-zA-Z0-9]{1,10}$/.test(rawExt) ? rawExt.toLowerCase() : 'bin';
      const safeType = DocumentService.sanitizePathSegment(documentType || 'other');
      const safeName = DocumentService.sanitizePathSegment(file.name.replace(/\.[^/.]+$/, ''))
      const fileName = `${applicationId}/${safeType}/${Date.now()}-${safeName}.${fileExt}`;
      const filePath = `promotion-documents/${fileName}`;

      const { data, error } = await supabase.storage
        .from('promotion_documents')
        .upload(filePath, file);

      if (error) throw error;

      // Prefer generating a signed URL (safer for private buckets). Fallback
      // to public URL if signed URLs are not available.
      let fileUrl = null
      try {
        const { data: signed } = await supabase.storage
          .from('promotion_documents')
          .createSignedUrl(filePath, 60 * 60) // 1 hour
        fileUrl = signed?.signedUrl || null
      } catch (e) {
        fileUrl = null
      }
      if (!fileUrl) {
        const { data: publicUrlData } = supabase.storage
          .from('promotion_documents')
          .getPublicUrl(filePath);
        fileUrl = publicUrlData?.publicUrl || null
      }

      return { data: { ...data, fileUrl, storagePath: filePath }, error: null };
    } catch (error) {
      return { data: null, error: error.message };
    }
  }

  /**
   * Create document record in database
   */
  async createDocumentRecord(applicationId, documentType, documentName, fileUrl, fileSize, uploaderId, itemId = null, itemLabel = null) {
    if (!supabase) {
      return { data: null, error: 'Supabase storage is not configured.' };
    }

    try {
      const { data, error } = await supabase
        .from('promotion_documents')
        .insert([
          {
            application_id: applicationId,
            document_type: documentType,
            document_name: documentName,
            file_url: fileUrl,
            file_size: fileSize,
            uploader_id: uploaderId,
            item_id: itemId,
            item_label: itemLabel,
          },
        ])
        .select();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error: error.message };
    }
  }

  /**
   * Upload a file to Storage and create its promotion_documents row as one
   * operation. Doing these as two separate calls (the old
   * uploadDocument()/createDocumentRecord() pair, still available above
   * for callers that need the steps split) risked an orphaned Storage
   * object if the DB insert failed after the upload succeeded — nothing
   * referenced the file, but nothing cleaned it up either. This rolls the
   * upload back on a failed insert instead.
   */
  async uploadAndRecordDocument(file, applicationId, documentType, uploaderId, itemId = null, itemLabel = null) {
    const uploadResult = await this.uploadDocument(file, applicationId, documentType);
    if (uploadResult.error) return { data: null, error: uploadResult.error };

    const recordResult = await this.createDocumentRecord(
      applicationId, documentType, file.name, uploadResult.data.fileUrl, file.size, uploaderId, itemId, itemLabel
    );
    if (recordResult.error) {
      try {
        await supabase.storage.from('promotion_documents').remove([uploadResult.data.storagePath]);
      } catch {
        // Best-effort cleanup — surface the original insert error either way.
      }
      return { data: null, error: recordResult.error };
    }

    return {
      data: { ...recordResult.data[0], storagePath: uploadResult.data.storagePath, fileUrl: uploadResult.data.fileUrl },
      error: null,
    };
  }

  /**
   * A time-limited URL for a file in a *private* bucket. Not used by
   * default — the promotion_documents Storage bucket is currently public
   * (migration 005) and getPublicUrl() above works for it. Available for
   * when/if that bucket is switched to private, without requiring every
   * caller to change at once.
   */
  async getSignedUrl(filePath, expiresInSeconds = 3600) {
    if (!supabase) {
      return { url: null, error: 'Supabase storage is not configured.' };
    }
    try {
      const { data, error } = await supabase.storage
        .from('promotion_documents')
        .createSignedUrl(filePath, expiresInSeconds);
      if (error) throw error;
      return { url: data.signedUrl, error: null };
    } catch (error) {
      return { url: null, error: error.message };
    }
  }

  /**
   * Get documents for an application
   */
  async getApplicationDocuments(applicationId) {
    if (!supabase) {
      return { data: null, error: 'Supabase storage is not configured.' };
    }

    try {
      const { data, error } = await supabase
        .from('promotion_documents')
        .select('*')
        .eq('application_id', applicationId)
        .order('upload_date', { ascending: false });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error: error.message };
    }
  }

  /**
   * Delete a document
   */
  async deleteDocument(documentId, filePath) {
    if (!supabase) {
      return { error: 'Supabase storage is not configured.' };
    }

    try {
      // Delete from storage
      const { error: storageError } = await supabase.storage
        .from('promotion_documents')
        .remove([filePath]);

      if (storageError) throw storageError;

      // Delete from database
      const { error: dbError } = await supabase
        .from('promotion_documents')
        .delete()
        .eq('id', documentId);

      if (dbError) throw dbError;
      return { error: null };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Verify (or flag) a document
   */
  async verifyDocument(documentId, isVerified, verificationNotes, verifiedBy = null) {
    if (!supabase) {
      return { data: null, error: 'Supabase storage is not configured.' };
    }

    try {
      const { data, error } = await supabase
        .from('promotion_documents')
        .update({
          is_verified: isVerified,
          verification_notes: verificationNotes,
          verified_by: verifiedBy,
          verified_at: new Date().toISOString(),
        })
        .eq('id', documentId)
        .select();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error: error.message };
    }
  }
}

export default new DocumentService();

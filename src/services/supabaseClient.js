// Re-export of the app's single Supabase client (created in lib/remoteDb.js),
// kept so existing imports of this module keep working.
import { supabase } from '../lib/remoteDb.js'

export { supabase }
export const HAS_SUPABASE = !!supabase

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// True only when BOTH env vars are present.
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

if (!isSupabaseConfigured) {
  console.error(
    'Missing Supabase env vars. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY ' +
      'in your .env file (local) or Netlify environment variables (production), ' +
      'then redeploy.',
  )
}

// Only create the client when configured. Passing undefined values to
// createClient throws synchronously and crashes the whole app (the dreaded
// blank/blue screen with no UI). Guarding here lets App.jsx render a helpful
// message instead.
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

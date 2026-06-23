import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  // Helps you catch a missing .env / Netlify env var early instead of a cryptic runtime error.
  console.error(
    'Missing Supabase env vars. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY ' +
      'in your .env file (local) or Netlify environment variables (production).',
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

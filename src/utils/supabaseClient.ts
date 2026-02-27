import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Read environment variables from the Next.js runtime. These must be set in
// `.env.local` at the root of your project. See `.env.example` for details.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const createBrowserClient = (): SupabaseClient => {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Supabase env vars are missing. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.');
  }
  return createClient(supabaseUrl, supabaseAnonKey);
};

// Create the client only in the browser to avoid build-time SSR failures.
export const supabase: SupabaseClient =
  typeof window === 'undefined' ? (null as unknown as SupabaseClient) : createBrowserClient();

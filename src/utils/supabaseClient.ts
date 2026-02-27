import { createClient } from '@supabase/supabase-js';

// Read environment variables from the Next.js runtime. These must be set in
// `.env.local` at the root of your project. See `.env.example` for details.
const supabaseUrl: string = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey: string = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

// Create a single Supabase client for interacting with your database.
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

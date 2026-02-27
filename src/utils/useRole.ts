import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import jwtDecode from 'jwt-decode';

export type Role = 'customer' | 'admin' | 'owner' | null;

/**
 * Custom hook to determine the role of the currently signed‑in user. This version
 * reads the `user_role` custom claim from the signed in user's JWT access token.
 * The claim is injected via a Supabase custom access token hook. If no user is
 * signed in, or no claim is present, it returns `null`.
 */
export function useRole(): Role {
  const [role, setRole] = useState<Role>(null);

  useEffect(() => {
    /**
     * Helper to extract the `user_role` claim from a JWT. If the token
     * does not contain the claim or parsing fails, returns null.
     */
    const parseRoleFromToken = (token: string | null | undefined): Role => {
      if (!token) return null;
      try {
        const payload: any = jwtDecode(token);
        return (payload as any)?.user_role ?? null;
      } catch (_err) {
        return null;
      }
    };

    // Initial load: check the current session and decode its access token
    const fetchInitialRole = async () => {
      const { data } = await supabase.auth.getSession();
      const accessToken = data.session?.access_token;
      const decodedRole = parseRoleFromToken(accessToken);
      setRole(decodedRole);
    };
    fetchInitialRole();

    // Listen for auth state changes to update the role when the session changes
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const token = session?.access_token;
      const decodedRole = parseRoleFromToken(token);
      setRole(decodedRole);
    });
    return () => {
      sub.subscription?.unsubscribe();
    };
  }, []);
  return role;
}
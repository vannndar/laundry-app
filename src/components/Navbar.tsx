'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { supabase } from '../utils/supabaseClient';
import { useRole } from '../utils/useRole';

/*
 * The Navbar component is responsible for rendering the top navigation bar
 * throughout the application.  It adapts its menu items based on the
 * currently authenticated user's role (customer, admin or owner) and
 * highlights the active page.  It also displays the signed‑in user's
 * email and role for added context.  Navigation logic and Supabase auth
 * handling are encapsulated here instead of scattering across pages.
 */

interface NavItem {
  href: string;
  label: string;
}

/**
 * A simple navigation bar that shows different links depending on whether the
 * user is signed in. It uses Supabase auth on the client to detect the
 * current user and tailwind classes for styling.
 */
export default function Navbar() {
  // Track the full user object instead of just the ID so we can display the email.
  const [user, setUser] = useState<any | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const role = useRole();

  // Check for an existing session on mount and subscribe to auth changes.
  useEffect(() => {
    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (mounted) setUser(data.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Perform sign‑out then redirect to the login page.
  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    router.push('/login');
  };

  // Define all potential links. They will be filtered based on the current role.
  // Define the core navigation links.  The Customers page has been removed
  // because each customer now has their own account and can view their
  // orders from the “My Dashboard” page.  Admins/owners no longer need a
  // dedicated customers list page, so the link is omitted entirely.
  const commonLinks: NavItem[] = [
    { href: '/', label: 'Dashboard' },
    { href: '/customer', label: 'My Dashboard' },
    { href: '/orders', label: 'Orders' },
    { href: '/orders/new', label: 'New Order' },
    { href: '/todo', label: 'To‑Do' },
    { href: '/inventory', label: 'Inventory' },
    // Removed: { href: '/customers', label: 'Customers' },
    { href: '/users', label: 'Users' },
    { href: '/analytics', label: 'Analytics' },
  ];

  const authLinks: NavItem[] = user
    ? []
    : [
        { href: '/login', label: 'Login' },
        { href: '/signup', label: 'Sign Up' },
      ];

  return (
    <nav className="bg-indigo-600 text-white">
      <div className="max-w-6xl mx-auto flex items-center justify-between p-4">
        <div className="flex space-x-4 items-center">
          {commonLinks
            .filter((item) => {
              // Do not render anything until we know the role
              if (!role) return false;
              if (role === 'customer') {
                // Customers only see their personal dashboard
                return item.href === '/customer';
              }
              if (role === 'admin') {
                // Admins cannot access analytics or user management and do not need the customer page
                return item.href !== '/analytics' && item.href !== '/users' && item.href !== '/customer';
              }
              // Owners see everything except the customer dashboard
              return item.href !== '/customer';
            })
            .map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-2 py-1 rounded hover:underline ${active ? 'bg-indigo-700 font-semibold' : ''}`}
                >
                  {item.label}
                </Link>
              );
            })}
        </div>
        <div className="flex items-center space-x-4">
          {/* Show user info */}
          {user && role && (
            <span className="text-sm hidden sm:block">
              {user.email} ({role})
            </span>
          )}
          {authLinks.map((item) => (
            <Link key={item.href} href={item.href} className="hover:underline">
              {item.label}
            </Link>
          ))}
          {user && (
            <button
              onClick={handleLogout}
              className="bg-indigo-500 hover:bg-indigo-400 text-white px-3 py-1 rounded"
            >
              Logout
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}

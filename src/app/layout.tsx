import './globals.css';
import type { ReactNode } from 'react';
import Navbar from '../components/Navbar';

/**
 * This layout wraps all pages with a navigation bar and global styling. It also
 * defines basic metadata for the application.
 */
export const metadata = {
  title: 'Laundry App',
  description: 'A simple laundry management app built with Next.js and Supabase',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-4xl mx-auto w-full p-4">
          {children}
        </main>
      </body>
    </html>
  );
}

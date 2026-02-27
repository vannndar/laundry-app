"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '../../utils/supabaseClient';

/**
 * The sign‑up page allows new users to register for an account. On successful
 * registration, the user is redirected to the orders page. If an error occurs
 * (for example, if the email is already registered), it is displayed below
 * the form.
 */
export default function SignUpPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // Additional fields to capture customer details upon sign‑up
  const [nama, setNama] = useState('');
  const [nomer, setNomer] = useState('');
  const [alamat, setAlamat] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    // Create the auth user account
    const { error } = await supabase.auth.signUp({
      email,
      password,
    });
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    // Immediately sign in the user after successful sign up so we can obtain the user ID
    const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
    if (loginError) {
      setErrorMsg(loginError.message);
      return;
    }

    // Retrieve the currently signed in user to get their unique ID
    const { data: userData } = await supabase.auth.getUser();
    const newUser = userData.user;
    if (!newUser) {
      setErrorMsg('Unable to retrieve newly created user.');
      return;
    }

    // Call RPC to assign the default role 'customer'.  This ensures the user
    // has at least the customer role.  Errors are ignored so that the
    // application can still function if the RPC is not installed.
    try {
      await supabase.rpc('assign_default_role');
    } catch (_e) {
      // Silently ignore; role will default to null and treated as customer by the hook.
    }

    // Insert a corresponding entry into the customers table using the
    // user ID.  This creates a one‑to‑one mapping between auth.users and
    // customers so that orders can reference customers by ID.  We also
    // populate the name, phone number and address from the sign‑up form.
    const { error: insertError } = await supabase.from('customers').insert({
      id: newUser.id,
      nama,
      nomer,
      alamat,
      number_of_order: 0,
      order_in_process: 0,
    });
    if (insertError) {
      // If insertion fails, display the error but allow the user to continue
      setErrorMsg(insertError.message);
      return;
    }

    // Redirect to the customer dashboard by default
    router.push('/customer');
  };

  return (
    <div className="max-w-md mx-auto bg-white rounded-lg shadow p-6 mt-10">
      <h1 className="text-2xl font-semibold mb-4 text-center">Create an Account</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700">
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700">
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        {/* Customer details fields */}
        <div>
          <label htmlFor="nama" className="block text-sm font-medium text-gray-700">
            Name
          </label>
          <input
            id="nama"
            type="text"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            required
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        <div>
          <label htmlFor="nomer" className="block text-sm font-medium text-gray-700">
            Phone
          </label>
          <input
            id="nomer"
            type="tel"
            value={nomer}
            onChange={(e) => setNomer(e.target.value)}
            required
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        <div>
          <label htmlFor="alamat" className="block text-sm font-medium text-gray-700">
            Address
          </label>
          <input
            id="alamat"
            type="text"
            value={alamat}
            onChange={(e) => setAlamat(e.target.value)}
            required
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        {errorMsg && <p className="text-red-600 text-sm">{errorMsg}</p>}
        <button
          type="submit"
          className="w-full bg-indigo-600 text-white py-2 px-4 rounded hover:bg-indigo-500"
        >
          Sign Up
        </button>
      </form>
      <p className="mt-4 text-center text-sm">
        Already have an account?{' '}
        <Link href="/login" className="text-indigo-600 hover:underline">
          Sign In
        </Link>
      </p>
    </div>
  );
}

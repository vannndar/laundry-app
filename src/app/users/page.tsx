"use client";

import { useEffect, useState } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { useRouter } from 'next/navigation';
import { useRole } from '../../utils/useRole';

interface UserRoleRow {
  id: number;
  user_id: string;
  role: 'customer' | 'admin' | 'owner';
}

/**
 * Users management page (Owner only)
 *
 * Menampilkan daftar pengguna berdasarkan peran dan memungkinkan owner
 * untuk mengganti peran mereka.  Halaman ini menggunakan tabel
 * `user_roles` untuk mengambil informasi peran; email pengguna tidak
 * ditampilkan karena tabel auth.users tidak diakses secara langsung.
 */
export default function UsersPage() {
  const router = useRouter();
  const role = useRole();
  const [userRoles, setUserRoles] = useState<UserRoleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Redirect non‑owners
  useEffect(() => {
    if (!role) return;
    if (role !== 'owner') {
      router.push('/');
    }
  }, [role, router]);

  // Fetch all user roles.  Only owners are allowed to view this table.
  const fetchUserRoles = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('user_roles').select('id, user_id, role');
    if (error) {
      console.error('Error fetching user roles', error);
      setErrorMsg(error.message);
      setUserRoles([]);
    } else {
      setUserRoles((data as UserRoleRow[]) ?? []);
      setErrorMsg(null);
    }
    setLoading(false);
  };

  // Fetch roles only when the current user has the owner role.
  useEffect(() => {
    // Wait until the role is known
    if (!role) return;
    // Redirect non‑owners away and avoid querying the table which would
    // otherwise trigger a permission error.  The redirect is handled in the
    // first effect above; early return here avoids the query.
    if (role !== 'owner') return;
    fetchUserRoles();
  }, [role]);

  // Handle role change for a specific user
  const handleRoleChange = async (row: UserRoleRow, newRole: UserRoleRow['role']) => {
    // Avoid updates if role is unchanged
    if (row.role === newRole) return;
    const { error } = await supabase
      .from('user_roles')
      .update({ role: newRole })
      .eq('id', row.id);
    if (error) {
      alert(error.message);
      return;
    }
    fetchUserRoles();
  };

  // Group user_roles by role
  const grouped = userRoles.reduce<Record<string, UserRoleRow[]>>((acc, ur) => {
    if (!acc[ur.role]) acc[ur.role] = [];
    acc[ur.role].push(ur);
    return acc;
  }, {});

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Users Management</h1>
      {loading ? (
        <p>Loading users…</p>
      ) : (
        <div className="space-y-8">
          {['owner', 'admin', 'customer'].map((r) => (
            <div key={r} className="bg-white rounded shadow p-4">
              <h2 className="text-lg font-semibold mb-2 capitalize">
                {r}s ({grouped[r]?.length ?? 0})
              </h2>
              {grouped[r] && grouped[r].length > 0 ? (
                <table className="min-w-full border divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        User ID
                      </th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Role
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {grouped[r].map((row) => (
                      <tr key={row.id} className="hover:bg-gray-50">
                        <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">
                          {row.user_id.slice(0, 8)}…
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">
                          <select
                            value={row.role}
                            onChange={(e) => handleRoleChange(row, e.target.value as any)}
                            className="border border-gray-300 rounded-md px-2 py-1 text-sm"
                          >
                            <option value="customer">customer</option>
                            <option value="admin">admin</option>
                            <option value="owner">owner</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-sm text-gray-500">No users in this role.</p>
              )}
            </div>
          ))}
        </div>
      )}
      {errorMsg && <p className="text-red-600 mt-4">{errorMsg}</p>}
    </div>
  );
}
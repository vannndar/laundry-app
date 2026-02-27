import { supabase } from '../utils/supabaseClient';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

/**
 * Order represents a single laundry order record in the database. It contains
 * basic metadata about the order along with its status and a free‑form list
 * of items. Feel free to extend this interface with additional fields from
 * your Supabase table (e.g. price, pickup time, etc.).
 */
// The order data structure reflects the columns defined in the requirements
// document. Many of these fields are optional because not every order will
// necessarily specify every attribute. You can extend this interface further
// based on your database schema.
export interface Order {
  id: string;
  items?: string;
  tipe?: string;
  delivery?: boolean;
  berat?: number;
  harga?: number;
  promo?: number;
  harga_akhir?: number;
  payment?: string;
  cuci_req?: boolean;
  setrika_req?: boolean;
  handle_by?: string;
  id_customer?: string;
  status: string;
  created_at: string;
}

interface OrderCardProps {
  order: Order;
}

/**
 * A presentational component to render a single order. It includes a button to
 * mark the order as complete, which triggers an update via Supabase. After
 * updating, it refreshes the current route to show the latest data.
 */
export default function OrderCard({ order }: OrderCardProps) {
  const router = useRouter();
  // Local state for editing and messaging
  const [editing, setEditing] = useState(false);
  const [editValues, setEditValues] = useState({
    items: order.items || '',
    tipe: order.tipe || '',
    berat: order.berat ?? '',
    status: order.status,
  });
  const [message, setMessage] = useState<string | null>(null);

  // confirm before marking complete
  const markComplete = async () => {
    if (!confirm('Mark this order as completed?')) return;
    try {
      await supabase.from('orders').update({ status: 'completed' }).eq('id', order.id);
      setMessage('Order marked as completed');
      // refresh route to update list
      router.refresh();
    } catch (error) {
      console.error('Error updating order', error);
    }
  };

  const deleteOrder = async () => {
    if (!confirm('Delete this order?')) return;
    try {
      await supabase.from('orders').delete().eq('id', order.id);
      setMessage('Order deleted');
      router.refresh();
    } catch (error) {
      console.error('Error deleting order', error);
    }
  };

  const saveEdit = async () => {
    try {
      await supabase
        .from('orders')
        .update({
          items: editValues.items,
          tipe: editValues.tipe,
          berat: editValues.berat === '' ? null : editValues.berat,
          status: editValues.status,
        })
        .eq('id', order.id);
      setEditing(false);
      setMessage('Order updated');
      router.refresh();
    } catch (error) {
      console.error('Error updating order', error);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-4 mb-4">
      {message && (
        <div className="mb-2 p-2 bg-green-100 text-green-800 rounded text-sm">
          {message}
        </div>
      )}
      {editing ? (
        <div className="space-y-2">
          <div>
            <label className="block text-sm font-medium">Items</label>
            <textarea
              value={editValues.items}
              onChange={(e) => setEditValues({ ...editValues, items: e.target.value })}
              rows={2}
              className="mt-1 w-full border rounded px-2 py-1 text-sm"
            ></textarea>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-sm font-medium">Type</label>
              <select
                value={editValues.tipe}
                onChange={(e) => setEditValues({ ...editValues, tipe: e.target.value })}
                className="mt-1 w-full border rounded px-2 py-1 text-sm"
              >
                <option value="CK">CK</option>
                <option value="CKS">CKS</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">Weight (kg)</label>
              <input
                type="number"
                value={editValues.berat as any}
                onChange={(e) =>
                  setEditValues({ ...editValues, berat: e.target.value === '' ? '' : parseFloat(e.target.value) })
                }
                className="mt-1 w-full border rounded px-2 py-1 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium">Status</label>
            <select
              value={editValues.status}
              onChange={(e) => setEditValues({ ...editValues, status: e.target.value })}
              className="mt-1 w-full border rounded px-2 py-1 text-sm"
            >
              <option value="pending">Pending</option>
              <option value="washing">Washing</option>
              <option value="drying">Drying</option>
              <option value="ironing">Ironing</option>
              <option value="delivery">Delivery</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div className="flex space-x-2 pt-2">
            <button
              type="button"
              onClick={saveEdit}
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1 rounded"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-3 py-1 rounded"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <h3 className="font-semibold text-lg">Order #{order.id}</h3>
            <p className="text-sm text-gray-600">
              Created: {new Date(order.created_at).toLocaleString()}
            </p>
            {order.tipe && (
              <p>
                <span className="font-semibold">Type:</span> {order.tipe}
              </p>
            )}
            {order.berat !== undefined && (
              <p>
                <span className="font-semibold">Weight:</span> {order.berat} kg
              </p>
            )}
            {order.harga_akhir !== undefined && (
              <p>
                <span className="font-semibold">Final Price:</span> Rp {order.harga_akhir}
              </p>
            )}
            {order.items && (
              <p>
                <span className="font-semibold">Items:</span> {order.items}
              </p>
            )}
            <p>
              <span className="font-semibold">Status:</span>{' '}
              <span
                className={
                  order.status === 'completed'
                    ? 'text-green-600'
                    : order.status === 'in progress'
                    ? 'text-yellow-600'
                    : 'text-blue-600'
                }
              >
                {order.status}
              </span>
            </p>
          </div>
          <div className="mt-4 md:mt-0 flex flex-col md:flex-row md:items-center md:space-x-2 space-y-2 md:space-y-0">
            {order.status !== 'completed' && (
              <button
                onClick={markComplete}
                className="bg-green-500 hover:bg-green-400 text-white px-3 py-1 rounded"
              >
                Complete
              </button>
            )}
            <button
              onClick={() => setEditing(true)}
              className="bg-yellow-500 hover:bg-yellow-400 text-white px-3 py-1 rounded"
            >
              Edit
            </button>
            <button
              onClick={deleteOrder}
              className="bg-red-500 hover:bg-red-400 text-white px-3 py-1 rounded"
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import { listUsers, createUser, updateUser, deleteUser } from '../api/admin';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/shared/Modal';
import ConfirmDialog from '../components/shared/ConfirmDialog';

export default function AdminPage() {
  const { user: self } = useAuth();
  const [users, setUsers] = useState([]);
  const [createModal, setCreateModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({ email: '', password: '', name: '', role: 'user' });
  const [editForm, setEditForm] = useState({ name: '', role: 'user', password: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { load(); }, []);

  async function load() {
    const data = await listUsers().catch(() => []);
    setUsers(data);
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = { email: form.email, password: form.password, role: form.role };
      if (form.name) payload.name = form.name;
      await createUser(payload);
      setCreateModal(false);
      setForm({ email: '', password: '', name: '', role: 'user' });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create user');
    } finally { setSaving(false); }
  }

  async function handleEdit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = { role: editForm.role };
      if (editForm.name) payload.name = editForm.name;
      if (editForm.password) payload.password = editForm.password;
      await updateUser(editTarget.id, payload);
      setEditTarget(null);
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update user');
    } finally { setSaving(false); }
  }

  function openEdit(u) {
    setEditForm({ name: u.name || '', role: u.role, password: '' });
    setError('');
    setEditTarget(u);
  }

  return (
    <div className="px-4 pt-4 pb-4">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold text-gray-900">User Management</h1>
        <button
          onClick={() => { setError(''); setCreateModal(true); }}
          className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700"
        >
          + New User
        </button>
      </div>

      <div className="space-y-2">
        {users.map(u => (
          <div key={u.id} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-900">{u.name || u.email}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.role === 'admin' ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-600'}`}>
                    {u.role}
                  </span>
                  {u.id === self?.id && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">you</span>
                  )}
                </div>
                <div className="text-sm text-gray-500 mt-0.5">{u.email}</div>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => openEdit(u)}
                  className="text-sm px-2 py-1 rounded border border-gray-200 text-gray-600 hover:bg-gray-50"
                >
                  Edit
                </button>
                {u.id !== self?.id && (
                  <button
                    onClick={() => setDeleteTarget(u)}
                    className="text-sm px-2 py-1 rounded border border-red-200 text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
        {users.length === 0 && (
          <p className="text-center text-gray-400 py-8">No users found.</p>
        )}
      </div>

      {/* Create user modal */}
      <Modal open={createModal} onClose={() => setCreateModal(false)} title="Create User">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input type="email" required value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="user@example.com" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name (optional)</label>
            <input type="text" value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Display name" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input type="password" required value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Min 8 characters" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Role</label>
            <div className="flex gap-2">
              {[['user', '👤 User'], ['admin', '🛡 Admin']].map(([val, label]) => (
                <button key={val} type="button" onClick={() => setForm(f => ({ ...f, role: val }))}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${form.role === val ? 'bg-indigo-600 text-white border-indigo-600' : 'border-gray-300 text-gray-700 hover:border-indigo-400'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
          <button type="submit" disabled={saving}
            className="w-full py-2.5 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50">
            {saving ? 'Creating…' : 'Create User'}
          </button>
        </form>
      </Modal>

      {/* Edit user modal */}
      <Modal open={!!editTarget} onClose={() => setEditTarget(null)} title={`Edit: ${editTarget?.email}`}>
        <form onSubmit={handleEdit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input type="text" value={editForm.name}
              onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New Password (leave blank to keep current)</label>
            <input type="password" value={editForm.password}
              onChange={e => setEditForm(f => ({ ...f, password: e.target.value }))}
              placeholder="Min 8 characters"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Role</label>
            <div className="flex gap-2">
              {[['user', '👤 User'], ['admin', '🛡 Admin']].map(([val, label]) => (
                <button key={val} type="button" onClick={() => setEditForm(f => ({ ...f, role: val }))}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${editForm.role === val ? 'bg-indigo-600 text-white border-indigo-600' : 'border-gray-300 text-gray-700 hover:border-indigo-400'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
          <button type="submit" disabled={saving}
            className="w-full py-2.5 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50">
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await deleteUser(deleteTarget.id).catch(() => {});
          setDeleteTarget(null);
          load();
        }}
        title="Delete user"
        message={`Delete "${deleteTarget?.name || deleteTarget?.email}"? This removes all their data permanently.`}
        confirmLabel="Delete"
        danger
      />
    </div>
  );
}

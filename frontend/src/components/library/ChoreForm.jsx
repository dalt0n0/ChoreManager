import { useState } from 'react';
import Modal from '../shared/Modal';
import RecurrenceSelector from './RecurrenceSelector';
import { createChore, updateChore } from '../../api/chores';

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f97316', '#f59e0b', '#10b981', '#06b6d4', '#3b82f6', '#64748b'];
const CATEGORIES = ['General', 'Cleaning', 'Cooking', 'Errands', 'Admin', 'Home', 'Health'];

export default function ChoreForm({ open, onClose, chore, onSaved }) {
  const isEdit = !!chore;
  const [form, setForm] = useState({
    name: chore?.name || '',
    estimatedMinutes: chore?.estimatedMinutes || 30,
    category: chore?.category || 'General',
    energyLevel: chore?.energyLevel || 'medium',
    colorTag: chore?.colorTag || '#6366f1',
    notes: chore?.notes || '',
    rrule: chore?.rrule || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (isEdit) await updateChore(chore.id, form);
      else await createChore(form);
      onSaved();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save');
    } finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Chore' : 'New Chore'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
          <input value={form.name} onChange={e => set('name', e.target.value)} required
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="e.g. Vacuum living room" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Est. Minutes</label>
            <input type="number" min="1" max="480" value={form.estimatedMinutes}
              onChange={e => set('estimatedMinutes', parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select value={form.category} onChange={e => set('category', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Energy Level</label>
          <div className="flex gap-2">
            {[['low', '😌 Low'], ['medium', '⚡ Medium'], ['high', '🔥 High']].map(([val, label]) => (
              <button key={val} type="button" onClick={() => set('energyLevel', val)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${form.energyLevel === val ? 'bg-indigo-600 text-white border-indigo-600' : 'border-gray-300 text-gray-700 hover:border-indigo-400'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Color</label>
          <div className="flex gap-2 flex-wrap">
            {COLORS.map(c => (
              <button key={c} type="button" onClick={() => set('colorTag', c)}
                className={`w-8 h-8 rounded-full border-2 transition-transform ${form.colorTag === c ? 'border-gray-900 scale-110' : 'border-transparent'}`}
                style={{ backgroundColor: c }} />
            ))}
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Repeat</label>
          <RecurrenceSelector value={form.rrule} onChange={v => set('rrule', v)} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
          <textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            placeholder="Any notes…" />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={saving}
          className="w-full py-2.5 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50">
          {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Chore'}
        </button>
      </form>
    </Modal>
  );
}

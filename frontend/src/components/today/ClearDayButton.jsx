import { useState } from 'react';
import ConfirmDialog from '../shared/ConfirmDialog';
import { clearAndReschedule } from '../../api/schedule';

export default function ClearDayButton({ date, onRefresh }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleConfirm() {
    setLoading(true);
    try {
      await clearAndReschedule(date);
      onRefresh();
    } finally { setLoading(false); }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        disabled={loading}
        className="mx-4 mt-4 w-[calc(100%-2rem)] py-3 rounded-xl border-2 border-red-200 text-red-600 font-semibold hover:bg-red-50 transition-colors text-sm"
      >
        🔄 Clear Day & Reschedule
      </button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={handleConfirm}
        title="Clear & Reschedule"
        message="Pending tasks will be removed and rescheduled. Completed tasks are kept. Ready?"
        confirmLabel="Clear & Reschedule"
        danger
      />
    </>
  );
}

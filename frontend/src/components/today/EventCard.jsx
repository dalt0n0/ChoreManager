import { useState } from 'react';
import { setEventStatus } from '../../api/schedule';

function minuteToTime(m) {
  const h = Math.floor(m / 60);
  const min = m % 60;
  const ampm = h >= 12 ? 'pm' : 'am';
  return `${h % 12 || 12}:${String(min).padStart(2, '0')} ${ampm}`;
}

export default function EventCard({ scheduledEvent, onRefresh }) {
  const { event, id, startMinute, endMinute, status } = scheduledEvent;
  const [loading, setLoading] = useState(false);
  const isDone = status === 'done';

  async function handleToggle() {
    setLoading(true);
    try {
      await setEventStatus(id, isDone ? 'pending' : 'done');
      onRefresh();
    } finally { setLoading(false); }
  }

  return (
    <div
      className={`mx-4 mb-3 rounded-xl overflow-hidden shadow-sm border transition-all ${isDone ? 'opacity-60' : ''}`}
      style={{ borderLeftWidth: 4, borderLeftColor: event.colorTag, borderColor: event.colorTag + '40' }}
    >
      <div className="p-4" style={{ backgroundColor: event.colorTag + '15' }}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold" style={{ color: event.colorTag }}>EVENT</span>
              <span className={`font-semibold text-gray-900 ${isDone ? 'line-through text-gray-400' : ''}`}>{event.name}</span>
            </div>
            <div className="text-sm text-gray-500 mt-0.5">
              {minuteToTime(startMinute)} – {minuteToTime(endMinute)} · {event.category}
            </div>
          </div>
          <button
            onClick={handleToggle}
            disabled={loading}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${isDone ? 'border-gray-300 text-gray-600 hover:bg-gray-50' : 'text-white hover:opacity-90'}`}
            style={isDone ? {} : { backgroundColor: event.colorTag }}
          >
            {isDone ? 'Undo' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}

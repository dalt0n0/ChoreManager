import { format } from 'date-fns';
import { useState } from 'react';
import { useToday } from '../hooks/useToday';
import { autoSchedule } from '../api/schedule';
import TaskCard from '../components/today/TaskCard';
import EventCard from '../components/today/EventCard';
import FunTimeBlock from '../components/today/FunTimeBlock';
import ClearDayButton from '../components/today/ClearDayButton';

export default function TodayPage() {
  const today = format(new Date(), 'yyyy-MM-dd');
  const { data, loading, refresh } = useToday(today);
  const [scheduling, setScheduling] = useState(false);
  const [unscheduled, setUnscheduled] = useState([]);

  async function handleAutoSchedule() {
    setScheduling(true);
    try {
      const result = await autoSchedule(today);
      setUnscheduled(result.unscheduled || []);
      refresh();
    } finally { setScheduling(false); }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-gray-400 text-sm">Loading your day…</div>
      </div>
    );
  }

  const hasTasks = (data?.scheduledChores?.length || 0) + (data?.scheduledEvents?.length || 0) > 0;

  // Merge all items and sort by startMinute
  const allItems = [
    ...(data?.scheduledChores || []).map(sc => ({ ...sc, _type: 'chore' })),
    ...(data?.scheduledEvents || []).map(se => ({ ...se, _type: 'event' })),
  ].sort((a, b) => a.startMinute - b.startMinute);

  return (
    <div className="pb-4">
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {format(new Date(), 'EEEE, MMM d')}
            </h1>
            <p className="text-sm text-gray-500">
              {data?.stats?.total > 0
                ? `${data.stats.done} of ${data.stats.total} tasks complete`
                : 'No tasks scheduled yet'}
            </p>
          </div>
          <button
            onClick={handleAutoSchedule}
            disabled={scheduling}
            className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 shadow-sm"
          >
            {scheduling ? '⏳' : '✨'} {scheduling ? 'Scheduling…' : 'Auto-Schedule'}
          </button>
        </div>
      </div>

      {unscheduled.length > 0 && (
        <div className="mx-4 mb-3 p-3 bg-amber-50 border border-amber-200 rounded-xl">
          <p className="text-sm font-medium text-amber-800">
            ⚠️ {unscheduled.length} task{unscheduled.length > 1 ? 's' : ''} couldn't fit today:
          </p>
          <p className="text-xs text-amber-600 mt-0.5">
            {unscheduled.map(c => c.name).join(', ')}
          </p>
        </div>
      )}

      {!hasTasks ? (
        <div className="mx-4 py-12 text-center">
          <div className="text-4xl mb-3">🌅</div>
          <p className="text-gray-500 font-medium">Your day is clear</p>
          <p className="text-sm text-gray-400 mt-1">Tap Auto-Schedule to plan your day</p>
        </div>
      ) : (
        <div>
          {allItems.map(item =>
            item._type === 'chore' ? (
              <TaskCard key={item.id} scheduledChore={item} onRefresh={refresh} />
            ) : (
              <EventCard key={item.id} scheduledEvent={item} onRefresh={refresh} />
            )
          )}
          {data?.funTimeBlock && <FunTimeBlock block={data.funTimeBlock} />}
        </div>
      )}

      {hasTasks && <ClearDayButton date={today} onRefresh={refresh} />}
    </div>
  );
}

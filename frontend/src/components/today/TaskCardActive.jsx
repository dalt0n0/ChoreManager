import { useState } from 'react';
import { stopSession } from '../../api/sessions';
import { setChoreStatus } from '../../api/schedule';
import { useTimer } from '../../context/TimerContext';
import { useTimerClock } from '../../hooks/useTimerClock';
import EnergyBadge from '../shared/EnergyBadge';

export default function TaskCardActive({ scheduledChore, session, onDone, onRefresh }) {
  const { chore, id } = scheduledChore;
  const { setActiveSession } = useTimer();
  const { display } = useTimerClock(session?.startedAt);
  const [loading, setLoading] = useState(false);

  async function handleStop() {
    setLoading(true);
    try {
      await stopSession(session.id);
      setActiveSession(null);
      onRefresh();
    } finally { setLoading(false); }
  }

  return (
    <div
      className="mx-4 mb-3 rounded-xl overflow-hidden shadow-md border-2 border-indigo-400"
      style={{ borderLeftWidth: 4, borderLeftColor: chore.colorTag }}
    >
      <div className="p-4 bg-indigo-50">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="animate-pulse text-indigo-600 font-bold">▶</span>
              <span className="font-semibold text-base text-gray-900">{chore.name}</span>
              <EnergyBadge level={chore.energyLevel} />
            </div>
            <div className="text-2xl font-mono font-bold text-indigo-700 mt-2">{display}</div>
            <div className="text-xs text-gray-500 mt-0.5">Est. {chore.estimatedMinutes} min</div>
          </div>
          <div className="flex flex-col gap-2 shrink-0">
            <button
              onClick={onDone}
              disabled={loading}
              className="px-3 py-1.5 rounded-lg bg-green-500 text-white text-sm font-semibold hover:bg-green-600 shadow-sm"
            >
              Done ✓
            </button>
            <button
              onClick={handleStop}
              disabled={loading}
              className="px-3 py-1.5 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50"
            >
              Pause
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

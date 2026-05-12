import { useState } from 'react';
import EnergyBadge from '../shared/EnergyBadge';
import { startSession, stopSession } from '../../api/sessions';
import { setChoreStatus } from '../../api/schedule';
import TaskCardActive from './TaskCardActive';
import { useTimer } from '../../context/TimerContext';

function minuteToTime(m) {
  const h = Math.floor(m / 60);
  const min = m % 60;
  const ampm = h >= 12 ? 'pm' : 'am';
  return `${h % 12 || 12}:${String(min).padStart(2, '0')} ${ampm}`;
}

export default function TaskCard({ scheduledChore, onRefresh }) {
  const { chore, id, startMinute, status } = scheduledChore;
  const { activeSession, setActiveSession } = useTimer();
  const [loading, setLoading] = useState(false);

  const isThisActive = activeSession?.scheduledChoreId === id;

  async function handleStart() {
    setLoading(true);
    try {
      const session = await startSession(id);
      setActiveSession(session);
      onRefresh();
    } finally { setLoading(false); }
  }

  async function handleDone() {
    setLoading(true);
    try {
      if (isThisActive) {
        await stopSession(activeSession.id);
        setActiveSession(null);
      }
      await setChoreStatus(id, 'done');
      onRefresh();
    } finally { setLoading(false); }
  }

  async function handleSkip() {
    setLoading(true);
    try {
      await setChoreStatus(id, 'skipped');
      onRefresh();
    } finally { setLoading(false); }
  }

  async function handleUndo() {
    setLoading(true);
    try {
      await setChoreStatus(id, 'pending');
      onRefresh();
    } finally { setLoading(false); }
  }

  if (isThisActive) {
    return <TaskCardActive scheduledChore={scheduledChore} session={activeSession} onDone={handleDone} onRefresh={onRefresh} />;
  }

  const isDone = status === 'done';
  const isSkipped = status === 'skipped';

  return (
    <div
      className={`mx-4 mb-3 rounded-xl overflow-hidden shadow-sm border transition-all ${isDone ? 'opacity-60 border-green-200' : isSkipped ? 'opacity-40 border-gray-200' : 'border-gray-200'}`}
      style={{ borderLeftWidth: 4, borderLeftColor: chore.colorTag }}
    >
      <div className="p-4" style={{ backgroundColor: chore.colorTag + '0d' }}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`font-semibold text-base text-gray-900 ${isDone ? 'line-through text-gray-500' : ''}`}>
                {isDone ? '✓ ' : ''}{chore.name}
              </span>
              <EnergyBadge level={chore.energyLevel} />
            </div>
            <div className="text-sm text-gray-500 mt-1">
              {minuteToTime(startMinute)} · {chore.estimatedMinutes} min · {chore.category}
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            {isDone || isSkipped ? (
              <button onClick={handleUndo} disabled={loading} className="text-xs px-3 py-1.5 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 font-medium">
                Undo
              </button>
            ) : (
              <>
                <button onClick={handleStart} disabled={loading || !!activeSession} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 shadow-sm">
                  Start
                </button>
                <button onClick={handleDone} disabled={loading} className="px-3 py-1.5 rounded-lg bg-green-500 text-white text-sm font-semibold hover:bg-green-600 shadow-sm">
                  Done
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { format, addDays, startOfWeek } from 'date-fns';
import { getWeek, autoSchedule } from '../api/schedule';
import { listBlocks, createBlock, deleteBlock } from '../api/timeBlocks';
import { exportDay } from '../api/ical';
import Modal from '../components/shared/Modal';

function minuteToTime(m) {
  if (m == null) return '';
  const h = Math.floor(m / 60);
  const min = m % 60;
  const ampm = h >= 12 ? 'pm' : 'am';
  return `${h % 12 || 12}:${String(min).padStart(2, '0')}${ampm}`;
}
function timeInputToMinute(t) {
  if (!t) return 0;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}
function minuteToInput(m) {
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

const BLOCK_TYPE_COLORS = {
  unavailable: 'bg-gray-200 text-gray-600',
  work: 'bg-blue-100 text-blue-700',
  leisure: 'bg-green-100 text-green-700',
  break: 'bg-amber-100 text-amber-700',
};

export default function SchedulePage() {
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [weekData, setWeekData] = useState([]);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [blocks, setBlocks] = useState([]);
  const [blockModal, setBlockModal] = useState(false);
  const [blockForm, setBlockForm] = useState({ label: '', blockType: 'unavailable', startTime: '09:00', endTime: '10:00' });
  const [scheduling, setScheduling] = useState(false);

  useEffect(() => { loadWeek(); }, [weekStart]);
  useEffect(() => { loadBlocks(); }, [selectedDate]);

  async function loadWeek() {
    const data = await getWeek(format(weekStart, 'yyyy-MM-dd'));
    setWeekData(data);
  }

  async function loadBlocks() {
    const b = await listBlocks({ date: selectedDate });
    setBlocks(b);
  }

  async function handleAddBlock(e) {
    e.preventDefault();
    await createBlock({
      date: selectedDate,
      startMinute: timeInputToMinute(blockForm.startTime),
      endMinute: timeInputToMinute(blockForm.endTime),
      label: blockForm.label || 'Blocked',
      blockType: blockForm.blockType,
    });
    setBlockModal(false);
    loadBlocks();
  }

  async function handleScheduleDay() {
    setScheduling(true);
    try {
      await autoSchedule(selectedDate);
      loadWeek();
    } finally { setScheduling(false); }
  }

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <div>
      <div className="px-4 pt-4 pb-2">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-xl font-bold text-gray-900">Schedule</h1>
          <div className="flex gap-2">
            <button onClick={() => setWeekStart(d => addDays(d, -7))} className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50">←</button>
            <button onClick={() => setWeekStart(d => addDays(d, 7))} className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50">→</button>
          </div>
        </div>

        {/* Week strip */}
        <div className="flex gap-1 mb-4">
          {weekDays.map(day => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const dayData = weekData.find(d => d.date === dateStr);
            const pct = dayData?.stats?.completionPct || 0;
            const isSelected = dateStr === selectedDate;
            const isToday = dateStr === format(new Date(), 'yyyy-MM-dd');
            return (
              <button key={dateStr} onClick={() => setSelectedDate(dateStr)}
                className={`flex-1 flex flex-col items-center py-2 px-1 rounded-xl text-xs font-medium transition-all ${isSelected ? 'bg-indigo-600 text-white' : isToday ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}>
                <span>{format(day, 'EEE')}</span>
                <span className={`font-bold mt-0.5 ${isSelected ? 'text-white' : ''}`}>{format(day, 'd')}</span>
                {dayData?.stats?.total > 0 && (
                  <div className={`mt-1 w-4 h-1 rounded-full ${isSelected ? 'bg-white/40' : 'bg-gray-200'}`}>
                    <div className="h-full rounded-full bg-green-400" style={{ width: `${pct}%` }} />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected day detail */}
      <div className="px-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-800">{format(new Date(selectedDate + 'T12:00:00'), 'EEEE, MMMM d')}</h2>
          <div className="flex gap-2">
            <button onClick={handleScheduleDay} disabled={scheduling}
              className="px-2.5 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50">
              {scheduling ? '…' : '✨ Schedule'}
            </button>
            <button onClick={() => setBlockModal(true)}
              className="px-2.5 py-1.5 text-xs font-semibold border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
              + Block time
            </button>
            <a href={exportDay(selectedDate)} download className="px-2.5 py-1.5 text-xs font-semibold border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
              📅 Export
            </a>
          </div>
        </div>

        {blocks.length > 0 && (
          <div className="mb-3 space-y-1.5">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Blocked time</p>
            {blocks.map(b => (
              <div key={b.id} className={`flex items-center justify-between px-3 py-2 rounded-lg ${BLOCK_TYPE_COLORS[b.blockType]}`}>
                <span className="text-sm font-medium">{b.label} · {minuteToTime(b.startMinute)}–{minuteToTime(b.endMinute)}</span>
                <button onClick={async () => { await deleteBlock(b.id); loadBlocks(); }} className="text-xs opacity-60 hover:opacity-100">✕</button>
              </div>
            ))}
          </div>
        )}

        {(() => {
          const dayData = weekData.find(d => d.date === selectedDate);
          const items = [
            ...(dayData?.scheduledChores || []).map(sc => ({ ...sc, _type: 'chore' })),
            ...(dayData?.scheduledEvents || []).map(se => ({ ...se, _type: 'event' })),
          ].sort((a, b) => a.startMinute - b.startMinute);
          if (items.length === 0) return <p className="text-center text-gray-400 py-6 text-sm">No tasks scheduled. Use ✨ Schedule to plan this day.</p>;
          return (
            <div className="space-y-1.5">
              {items.map(item => (
                <div key={item.id} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-100 shadow-sm">
                  <div className="w-1 h-10 rounded-full shrink-0"
                    style={{ backgroundColor: item._type === 'chore' ? item.chore?.colorTag : item.event?.colorTag }} />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-900 text-sm truncate">
                      {item._type === 'chore' ? item.chore?.name : item.event?.name}
                    </div>
                    <div className="text-xs text-gray-500">{minuteToTime(item.startMinute)}–{minuteToTime(item.endMinute)}</div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${item.status === 'done' ? 'bg-green-100 text-green-700' : item.status === 'skipped' ? 'bg-gray-100 text-gray-500' : 'bg-indigo-50 text-indigo-600'}`}>
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          );
        })()}
      </div>

      <Modal open={blockModal} onClose={() => setBlockModal(false)} title="Block Time">
        <form onSubmit={handleAddBlock} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Label</label>
            <input value={blockForm.label} onChange={e => setBlockForm(f => ({ ...f, label: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="e.g. Doctor appointment" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start</label>
              <input type="time" value={blockForm.startTime} onChange={e => setBlockForm(f => ({ ...f, startTime: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End</label>
              <input type="time" value={blockForm.endTime} onChange={e => setBlockForm(f => ({ ...f, endTime: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
            <div className="flex gap-2">
              {[['unavailable', '🚫 Unavailable'], ['work', '💼 Work'], ['leisure', '🎮 Leisure']].map(([val, label]) => (
                <button key={val} type="button" onClick={() => setBlockForm(f => ({ ...f, blockType: val }))}
                  className={`flex-1 py-2 rounded-lg text-xs font-medium border transition-colors ${blockForm.blockType === val ? 'bg-indigo-600 text-white border-indigo-600' : 'border-gray-300 text-gray-700'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" className="w-full py-2.5 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700">
            Add Block
          </button>
        </form>
      </Modal>
    </div>
  );
}

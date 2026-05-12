import { useState, useEffect } from 'react';
import { listChores, archiveChore } from '../api/chores';
import { listEvents, archiveEvent } from '../api/events';
import ChoreForm from '../components/library/ChoreForm';
import EventForm from '../components/library/EventForm';
import EnergyBadge from '../components/shared/EnergyBadge';
import ConfirmDialog from '../components/shared/ConfirmDialog';

function rruleHuman(rrule) {
  if (!rrule) return 'One-off';
  if (rrule === 'FREQ=DAILY') return 'Daily';
  if (rrule === 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR') return 'Weekdays';
  if (rrule === 'FREQ=MONTHLY') return 'Monthly';
  const match = rrule.match(/BYDAY=([^;]+)/);
  if (match) return match[1].split(',').join(', ');
  return rrule;
}

export default function LibraryPage() {
  const [tab, setTab] = useState('chores');
  const [chores, setChores] = useState([]);
  const [events, setEvents] = useState([]);
  const [choreForm, setChoreForm] = useState({ open: false, chore: null });
  const [eventForm, setEventForm] = useState({ open: false, event: null });
  const [deleteDialog, setDeleteDialog] = useState({ open: false, item: null, type: null });

  useEffect(() => { loadAll(); }, []);

  async function loadAll() {
    const [c, e] = await Promise.all([listChores(), listEvents()]);
    setChores(c);
    setEvents(e);
  }

  async function handleDelete() {
    if (!deleteDialog.item) return;
    if (deleteDialog.type === 'chore') await archiveChore(deleteDialog.item.id);
    else await archiveEvent(deleteDialog.item.id);
    loadAll();
  }

  return (
    <div>
      <div className="px-4 pt-4 pb-2 flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Library</h1>
        <button
          onClick={() => tab === 'chores' ? setChoreForm({ open: true, chore: null }) : setEventForm({ open: true, event: null })}
          className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700"
        >
          + Add {tab === 'chores' ? 'Chore' : 'Event'}
        </button>
      </div>

      <div className="flex mx-4 rounded-lg bg-gray-100 p-1 mb-4">
        {[['chores', '📋 Chores'], ['events', '📅 Events']].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`flex-1 py-1.5 rounded-md text-sm font-medium transition-all ${tab === key ? 'bg-white shadow text-gray-900' : 'text-gray-500'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'chores' && (
        <div className="space-y-2 px-4">
          {chores.length === 0 && <p className="text-center text-gray-400 py-8">No chores yet. Add one!</p>}
          {chores.map(chore => (
            <div key={chore.id} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm"
              style={{ borderLeftWidth: 4, borderLeftColor: chore.colorTag }}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-gray-900">{chore.name}</span>
                    <EnergyBadge level={chore.energyLevel} />
                  </div>
                  <div className="text-sm text-gray-500 mt-1">
                    {chore.estimatedMinutes} min · {chore.category} · {rruleHuman(chore.rrule)}
                  </div>
                </div>
                <div className="flex gap-2 ml-2">
                  <button onClick={() => setChoreForm({ open: true, chore })}
                    className="text-sm px-2 py-1 rounded border border-gray-200 text-gray-600 hover:bg-gray-50">Edit</button>
                  <button onClick={() => setDeleteDialog({ open: true, item: chore, type: 'chore' })}
                    className="text-sm px-2 py-1 rounded border border-red-200 text-red-600 hover:bg-red-50">Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'events' && (
        <div className="space-y-2 px-4">
          {events.length === 0 && <p className="text-center text-gray-400 py-8">No recurring events. Add gym, therapy, etc.!</p>}
          {events.map(event => (
            <div key={event.id} className="bg-white rounded-xl border p-4 shadow-sm"
              style={{ borderLeftWidth: 4, borderLeftColor: event.colorTag }}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-900">{event.name}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: event.colorTag }}>
                      {event.category}
                    </span>
                  </div>
                  <div className="text-sm text-gray-500 mt-1">
                    {event.durationMinutes} min · {rruleHuman(event.rrule)}
                    {event.startMinute != null && ` · starts ${Math.floor(event.startMinute / 60)}:${String(event.startMinute % 60).padStart(2, '0')}`}
                  </div>
                </div>
                <div className="flex gap-2 ml-2">
                  <button onClick={() => setEventForm({ open: true, event })}
                    className="text-sm px-2 py-1 rounded border border-gray-200 text-gray-600 hover:bg-gray-50">Edit</button>
                  <button onClick={() => setDeleteDialog({ open: true, item: event, type: 'event' })}
                    className="text-sm px-2 py-1 rounded border border-red-200 text-red-600 hover:bg-red-50">Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ChoreForm {...choreForm} onClose={() => setChoreForm({ open: false, chore: null })} onSaved={loadAll} />
      <EventForm {...eventForm} onClose={() => setEventForm({ open: false, event: null })} onSaved={loadAll} />
      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, item: null, type: null })}
        onConfirm={handleDelete}
        title="Archive item"
        message="This will remove the item from your library. Existing scheduled entries are unaffected."
        confirmLabel="Archive"
        danger
      />
    </div>
  );
}

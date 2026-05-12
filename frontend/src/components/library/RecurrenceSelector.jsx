const DAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function RecurrenceSelector({ value, onChange }) {
  const preset = detectPreset(value);

  function setPreset(p) {
    const map = {
      none: '',
      daily: 'FREQ=DAILY',
      weekdays: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
      weekly: 'FREQ=WEEKLY',
      monthly: 'FREQ=MONTHLY',
    };
    if (p !== 'custom') onChange(map[p] || '');
  }

  function toggleDay(day) {
    const current = parseWeeklyDays(value);
    const next = current.includes(day) ? current.filter(d => d !== day) : [...current, day];
    onChange(next.length > 0 ? `FREQ=WEEKLY;BYDAY=${next.join(',')}` : '');
  }

  const isWeeklyCustom = preset === 'weekly_custom' || (preset === 'weekly' && value.includes('BYDAY'));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {[['none', 'None'], ['daily', 'Daily'], ['weekdays', 'Weekdays'], ['monthly', 'Monthly'], ['custom', 'Custom days']].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setPreset(key)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              (key === 'none' && !value) || (key === 'daily' && value === 'FREQ=DAILY') || (key === 'weekdays' && value === 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR') || (key === 'monthly' && value === 'FREQ=MONTHLY') || (key === 'custom' && isWeeklyCustom)
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'border-gray-300 text-gray-700 hover:border-indigo-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {isWeeklyCustom && (
        <div className="flex gap-1">
          {DAYS.map((day, i) => {
            const selected = parseWeeklyDays(value).includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${selected ? 'bg-indigo-600 text-white border-indigo-600' : 'border-gray-200 text-gray-500 hover:border-indigo-400'}`}
              >
                {DAY_LABELS[i]}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function detectPreset(rrule) {
  if (!rrule) return 'none';
  if (rrule === 'FREQ=DAILY') return 'daily';
  if (rrule === 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR') return 'weekdays';
  if (rrule === 'FREQ=MONTHLY') return 'monthly';
  if (rrule.startsWith('FREQ=WEEKLY')) return 'weekly_custom';
  return 'none';
}

function parseWeeklyDays(rrule) {
  if (!rrule) return [];
  const match = rrule.match(/BYDAY=([^;]+)/);
  return match ? match[1].split(',') : [];
}

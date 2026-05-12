function minuteToTime(m) {
  const h = Math.floor(m / 60);
  const min = m % 60;
  const ampm = h >= 12 ? 'pm' : 'am';
  return `${h % 12 || 12}:${String(min).padStart(2, '0')} ${ampm}`;
}

export default function FunTimeBlock({ block }) {
  if (!block) return null;
  return (
    <div className="mx-4 mb-3 rounded-xl overflow-hidden border-2 border-dashed border-amber-300 bg-amber-50 p-4">
      <div className="flex items-center gap-3">
        <span className="text-2xl">🎉</span>
        <div>
          <div className="font-semibold text-amber-800">Fun Time!</div>
          <div className="text-sm text-amber-600">{minuteToTime(block.startMinute)} – {minuteToTime(block.endMinute)}</div>
        </div>
      </div>
    </div>
  );
}

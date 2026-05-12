const map = {
  high: { label: 'High energy', cls: 'bg-red-100 text-red-700' },
  medium: { label: 'Medium', cls: 'bg-yellow-100 text-yellow-700' },
  low: { label: 'Low energy', cls: 'bg-green-100 text-green-700' },
};

export default function EnergyBadge({ level }) {
  const { label, cls } = map[level] || map.medium;
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${cls}`}>{label}</span>
  );
}

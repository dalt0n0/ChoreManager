import { useEffect, useState } from 'react';
import { getDailyMetrics } from '../../api/metrics';
import { format } from 'date-fns';

export default function ProgressBar() {
  const [stats, setStats] = useState({ total: 0, done: 0, completionPct: 0 });
  const today = format(new Date(), 'yyyy-MM-dd');

  useEffect(() => {
    getDailyMetrics(today).then(setStats).catch(() => {});
    const id = setInterval(() => {
      getDailyMetrics(today).then(setStats).catch(() => {});
    }, 30000);
    return () => clearInterval(id);
  }, [today]);

  const pct = stats.completionPct || 0;
  const color = pct === 100 ? 'bg-green-500' : pct >= 50 ? 'bg-indigo-500' : 'bg-indigo-400';

  return (
    <div className="sticky top-0 z-40 bg-white border-b border-gray-100 px-4 py-2">
      <div className="flex items-center justify-between text-sm text-gray-600 mb-1">
        <span className="font-semibold text-gray-800">
          {pct === 100 ? '🎉 All done!' : `${stats.done} of ${stats.total} tasks done`}
        </span>
        <span className="font-bold text-indigo-600">{pct}%</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

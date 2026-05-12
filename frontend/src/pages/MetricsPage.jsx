import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { getDailyMetrics, getStreak, getAccuracy } from '../api/metrics';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function MetricsPage() {
  const [daily, setDaily] = useState(null);
  const [streak, setStreak] = useState(0);
  const [accuracy, setAccuracy] = useState([]);
  const today = format(new Date(), 'yyyy-MM-dd');

  useEffect(() => {
    const p = [
      getDailyMetrics(today).then(setDaily).catch(() => {}),
      getStreak().then(d => setStreak(d.streak)).catch(() => {}),
      getAccuracy().then(setAccuracy).catch(() => {}),
    ];
    Promise.all(p);
  }, [today]);

  const chartData = accuracy.slice(-14).map(d => ({
    date: format(new Date(d.date + 'T12:00:00'), 'MMM d'),
    Estimated: d.estimated,
    Actual: d.actual,
  }));

  return (
    <div className="px-4 pt-4 pb-4">
      <h1 className="text-xl font-bold text-gray-900 mb-4">Stats</h1>

      {/* Top stats row */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-white rounded-xl border border-gray-200 p-3 text-center shadow-sm">
          <div className="text-3xl font-bold text-indigo-600">{daily?.completionPct ?? 0}%</div>
          <div className="text-xs text-gray-500 mt-1">Today</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-3 text-center shadow-sm">
          <div className="text-3xl font-bold text-amber-500">🔥 {streak}</div>
          <div className="text-xs text-gray-500 mt-1">Day streak</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-3 text-center shadow-sm">
          <div className="text-3xl font-bold text-green-600">{daily?.done ?? 0}/{daily?.total ?? 0}</div>
          <div className="text-xs text-gray-500 mt-1">Tasks done</div>
        </div>
      </div>

      {/* Completion ring */}
      {daily && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-3">Today's Progress</h2>
          <div className="flex items-center gap-4">
            <div className="relative w-20 h-20 shrink-0">
              <svg viewBox="0 0 36 36" className="w-20 h-20 -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e5e7eb" strokeWidth="3" />
                <circle cx="18" cy="18" r="15.9" fill="none"
                  stroke={daily.completionPct === 100 ? '#22c55e' : '#6366f1'}
                  strokeWidth="3"
                  strokeDasharray={`${daily.completionPct} ${100 - daily.completionPct}`}
                  strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-sm font-bold text-gray-800">{daily.completionPct}%</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                <span className="text-sm text-gray-600">{daily.done} completed</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-gray-300"></div>
                <span className="text-sm text-gray-600">{daily.skipped ?? 0} skipped</span>
              </div>
              {daily.actualMinutes > 0 && (
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-indigo-400"></div>
                  <span className="text-sm text-gray-600">{daily.actualMinutes} min tracked</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Time accuracy chart */}
      {chartData.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-1">Time Accuracy (last 14 days)</h2>
          <p className="text-xs text-gray-400 mb-3">Estimated vs actual minutes spent</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="Estimated" fill="#c7d2fe" radius={[2, 2, 0, 0]} />
              <Bar dataKey="Actual" fill="#6366f1" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {chartData.length === 0 && (
        <div className="text-center py-12 text-gray-400">
          <div className="text-4xl mb-2">📊</div>
          <p>Complete tasks with the timer to see time accuracy stats here.</p>
        </div>
      )}
    </div>
  );
}

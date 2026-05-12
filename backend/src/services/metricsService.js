const prisma = require('../config/database');

async function getDailyMetrics(userId, date) {
  const scheduled = await prisma.scheduledChore.findMany({ where: { userId, date }, include: { chore: true } });
  const total = scheduled.length;
  const done = scheduled.filter(s => s.status === 'done').length;
  const skipped = scheduled.filter(s => s.status === 'skipped').length;
  const completionPct = total > 0 ? Math.round((done / total) * 100) : 0;

  const withActual = scheduled.filter(s => s.actualMinutes && s.chore);
  const estimated = withActual.reduce((sum, s) => sum + (s.chore?.estimatedMinutes || 0), 0);
  const actual = withActual.reduce((sum, s) => sum + (s.actualMinutes || 0), 0);

  return { date, total, done, skipped, completionPct, estimatedMinutes: estimated, actualMinutes: actual };
}

async function getStreak(userId) {
  const today = new Date().toISOString().slice(0, 10);
  let streak = 0;
  let checkDate = new Date();

  for (let i = 0; i < 365; i++) {
    const dateStr = checkDate.toISOString().slice(0, 10);
    const scheduled = await prisma.scheduledChore.findMany({ where: { userId, date: dateStr } });
    if (scheduled.length === 0) {
      if (dateStr === today) { checkDate.setUTCDate(checkDate.getUTCDate() - 1); continue; }
      break;
    }
    const allDone = scheduled.every(s => s.status === 'done' || s.status === 'skipped');
    if (!allDone) {
      if (dateStr === today) { checkDate.setUTCDate(checkDate.getUTCDate() - 1); continue; }
      break;
    }
    streak++;
    checkDate.setUTCDate(checkDate.getUTCDate() - 1);
  }
  return streak;
}

async function getAccuracy(userId) {
  const end = new Date();
  const start = new Date();
  start.setUTCDate(start.getUTCDate() - 29);

  const records = await prisma.scheduledChore.findMany({
    where: {
      userId,
      status: 'done',
      date: { gte: start.toISOString().slice(0, 10), lte: end.toISOString().slice(0, 10) },
      actualMinutes: { not: null },
    },
    include: { chore: true },
    orderBy: { date: 'asc' },
  });

  const byDate = {};
  for (const r of records) {
    if (!byDate[r.date]) byDate[r.date] = { date: r.date, estimated: 0, actual: 0 };
    byDate[r.date].estimated += r.chore?.estimatedMinutes || 0;
    byDate[r.date].actual += r.actualMinutes || 0;
  }
  return Object.values(byDate);
}

module.exports = { getDailyMetrics, getStreak, getAccuracy };

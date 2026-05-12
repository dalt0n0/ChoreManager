const express = require('express');
const prisma = require('../config/database');
const auth = require('../middleware/auth');
const { autoSchedule } = require('../services/scheduler');

const router = express.Router();
router.use(auth);

// GET /api/schedule/week/:startDate
router.get('/week/:startDate', async (req, res) => {
  const { startDate } = req.params;
  const userId = req.user.userId;
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(startDate);
    d.setUTCDate(d.getUTCDate() + i);
    days.push(d.toISOString().slice(0, 10));
  }
  const data = await Promise.all(days.map(date => buildDayView(userId, date)));
  res.json(data);
});

// GET /api/schedule/:date
router.get('/:date', async (req, res) => {
  const { date } = req.params;
  const view = await buildDayView(req.user.userId, date);
  res.json(view);
});

// POST /api/schedule/:date/auto
router.post('/:date/auto', async (req, res) => {
  const { date } = req.params;
  const choreIds = req.body.choreIds || null;
  const result = await autoSchedule(req.user.userId, date, choreIds);
  res.json(result);
});

// DELETE /api/schedule/:date — clears pending tasks only
router.delete('/:date', async (req, res) => {
  const { date } = req.params;
  await prisma.scheduledChore.deleteMany({
    where: { userId: req.user.userId, date, status: 'pending' },
  });
  res.status(204).end();
});

// POST /api/schedule/:date/clear-and-reschedule
router.post('/:date/clear-and-reschedule', async (req, res) => {
  const { date } = req.params;
  await prisma.scheduledChore.deleteMany({
    where: { userId: req.user.userId, date, status: 'pending' },
  });
  const result = await autoSchedule(req.user.userId, date, null);
  res.json(result);
});

// PATCH /api/schedule/chores/:id/status
router.patch('/chores/:id/status', async (req, res) => {
  const { status } = req.body;
  const allowed = ['pending', 'done', 'skipped', 'active'];
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' });

  const sc = await prisma.scheduledChore.findFirst({
    where: { id: req.params.id, userId: req.user.userId },
  });
  if (!sc) return res.status(404).json({ error: 'Not found' });

  const data = { status };
  if (status === 'done') {
    data.completedAt = new Date();
    // sum elapsed seconds from timer sessions
    const sessions = await prisma.timerSession.findMany({
      where: { scheduledChoreId: sc.id },
    });
    const totalSeconds = sessions.reduce((s, sess) => s + sess.elapsedSeconds, 0);
    if (totalSeconds > 0) data.actualMinutes = Math.round(totalSeconds / 60);
  }

  const updated = await prisma.scheduledChore.update({
    where: { id: req.params.id },
    data,
    include: { chore: true },
  });
  res.json(updated);
});

// PATCH /api/schedule/events/:id/status
router.patch('/events/:id/status', async (req, res) => {
  const { status } = req.body;
  const allowed = ['pending', 'done', 'skipped'];
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' });

  const se = await prisma.scheduledEvent.findFirst({
    where: { id: req.params.id, userId: req.user.userId },
  });
  if (!se) return res.status(404).json({ error: 'Not found' });

  const updated = await prisma.scheduledEvent.update({
    where: { id: req.params.id },
    data: { status, completedAt: status === 'done' ? new Date() : null },
    include: { event: true },
  });
  res.json(updated);
});

async function buildDayView(userId, date) {
  const [scheduledChores, scheduledEvents, timeBlocks, prefs] = await Promise.all([
    prisma.scheduledChore.findMany({
      where: { userId, date },
      include: { chore: true },
      orderBy: { startMinute: 'asc' },
    }),
    prisma.scheduledEvent.findMany({
      where: { userId, date },
      include: { event: true },
      orderBy: { startMinute: 'asc' },
    }),
    prisma.timeBlock.findMany({
      where: { userId, date },
      orderBy: { startMinute: 'asc' },
    }),
    prisma.userPreferences.findUnique({ where: { userId } }),
  ]);

  const total = scheduledChores.length;
  const done = scheduledChores.filter(s => s.status === 'done').length;
  const completionPct = total > 0 ? Math.round((done / total) * 100) : 0;

  return { date, scheduledChores, scheduledEvents, timeBlocks, prefs, stats: { total, done, completionPct } };
}

module.exports = router;

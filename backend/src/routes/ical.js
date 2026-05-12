const express = require('express');
const prisma = require('../config/database');
const auth = require('../middleware/auth');
const { buildCalendar, parseIcalToBlocks } = require('../services/icalService');

const router = express.Router();
router.use(auth);

router.get('/export/day/:date', async (req, res) => {
  const { date } = req.params;
  const userId = req.user.userId;
  const [scheduledChores, scheduledEvents] = await Promise.all([
    prisma.scheduledChore.findMany({ where: { userId, date }, include: { chore: true } }),
    prisma.scheduledEvent.findMany({ where: { userId, date }, include: { event: true } }),
  ]);
  const cal = buildCalendar(date, scheduledChores, scheduledEvents);
  res.setHeader('Content-Type', 'text/calendar');
  res.setHeader('Content-Disposition', `attachment; filename="chores-${date}.ics"`);
  res.send(cal.toString());
});

router.get('/export/week/:startDate', async (req, res) => {
  const { startDate } = req.params;
  const userId = req.user.userId;
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(startDate);
    d.setUTCDate(d.getUTCDate() + i);
    days.push(d.toISOString().slice(0, 10));
  }
  const allChores = [];
  const allEvents = [];
  for (const date of days) {
    const [sc, se] = await Promise.all([
      prisma.scheduledChore.findMany({ where: { userId, date }, include: { chore: true } }),
      prisma.scheduledEvent.findMany({ where: { userId, date }, include: { event: true } }),
    ]);
    allChores.push(...sc);
    allEvents.push(...se);
  }
  const cal = buildCalendar(startDate, allChores, allEvents);
  res.setHeader('Content-Type', 'text/calendar');
  res.setHeader('Content-Disposition', `attachment; filename="chores-week-${startDate}.ics"`);
  res.send(cal.toString());
});

router.post('/import', express.text({ type: '*/*', limit: '1mb' }), async (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ error: 'date query param required' });
  const blocks = await parseIcalToBlocks(req.body, date, req.user.userId);
  const created = await prisma.timeBlock.createMany({ data: blocks, skipDuplicates: true });
  res.json({ created: created.count, blocks });
});

module.exports = router;

const express = require('express');
const { z } = require('zod');
const prisma = require('../config/database');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();
router.use(auth);

const eventSchema = z.object({
  name: z.string().min(1),
  durationMinutes: z.number().int().min(1).max(480),
  startMinute: z.number().int().min(0).max(1439).optional(),
  category: z.string().default('Personal'),
  colorTag: z.string().default('#10b981'),
  notes: z.string().optional(),
  rrule: z.string().optional(),
});

router.get('/', async (req, res) => {
  const archived = req.query.archived === 'true';
  const events = await prisma.event.findMany({
    where: { userId: req.user.userId, isArchived: archived },
    orderBy: { createdAt: 'desc' },
  });
  res.json(events);
});

router.post('/', validate(eventSchema), async (req, res) => {
  const event = await prisma.event.create({
    data: { ...req.body, userId: req.user.userId },
  });
  res.status(201).json(event);
});

router.get('/:id', async (req, res) => {
  const event = await prisma.event.findFirst({
    where: { id: req.params.id, userId: req.user.userId },
  });
  if (!event) return res.status(404).json({ error: 'Not found' });
  res.json(event);
});

router.put('/:id', validate(eventSchema.partial()), async (req, res) => {
  const event = await prisma.event.findFirst({
    where: { id: req.params.id, userId: req.user.userId },
  });
  if (!event) return res.status(404).json({ error: 'Not found' });
  const updated = await prisma.event.update({
    where: { id: req.params.id },
    data: req.body,
  });
  res.json(updated);
});

router.delete('/:id', async (req, res) => {
  const event = await prisma.event.findFirst({
    where: { id: req.params.id, userId: req.user.userId },
  });
  if (!event) return res.status(404).json({ error: 'Not found' });
  await prisma.event.update({
    where: { id: req.params.id },
    data: { isArchived: true },
  });
  res.status(204).end();
});

module.exports = router;

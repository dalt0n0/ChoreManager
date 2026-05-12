const express = require('express');
const { z } = require('zod');
const prisma = require('../config/database');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();
router.use(auth);

const choreSchema = z.object({
  name: z.string().min(1),
  estimatedMinutes: z.number().int().min(1).max(480),
  category: z.string().default('General'),
  energyLevel: z.enum(['low', 'medium', 'high']).default('medium'),
  colorTag: z.string().default('#6366f1'),
  notes: z.string().optional(),
  rrule: z.string().optional(),
});

router.get('/', async (req, res) => {
  const archived = req.query.archived === 'true';
  const chores = await prisma.chore.findMany({
    where: { userId: req.user.userId, isArchived: archived },
    orderBy: { createdAt: 'desc' },
  });
  res.json(chores);
});

router.post('/', validate(choreSchema), async (req, res) => {
  const chore = await prisma.chore.create({
    data: { ...req.body, userId: req.user.userId },
  });
  res.status(201).json(chore);
});

router.get('/:id', async (req, res) => {
  const chore = await prisma.chore.findFirst({
    where: { id: req.params.id, userId: req.user.userId },
  });
  if (!chore) return res.status(404).json({ error: 'Not found' });
  res.json(chore);
});

router.put('/:id', validate(choreSchema.partial()), async (req, res) => {
  const chore = await prisma.chore.findFirst({
    where: { id: req.params.id, userId: req.user.userId },
  });
  if (!chore) return res.status(404).json({ error: 'Not found' });
  const updated = await prisma.chore.update({
    where: { id: req.params.id },
    data: req.body,
  });
  res.json(updated);
});

router.delete('/:id', async (req, res) => {
  const chore = await prisma.chore.findFirst({
    where: { id: req.params.id, userId: req.user.userId },
  });
  if (!chore) return res.status(404).json({ error: 'Not found' });
  await prisma.chore.update({
    where: { id: req.params.id },
    data: { isArchived: true },
  });
  res.status(204).end();
});

module.exports = router;

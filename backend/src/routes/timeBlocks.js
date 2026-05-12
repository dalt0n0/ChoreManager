const express = require('express');
const { z } = require('zod');
const prisma = require('../config/database');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();
router.use(auth);

const blockSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startMinute: z.number().int().min(0).max(1439),
  endMinute: z.number().int().min(1).max(1440),
  label: z.string().default('Blocked'),
  blockType: z.enum(['unavailable', 'work', 'leisure', 'break']).default('unavailable'),
});

router.get('/', async (req, res) => {
  const { date, startDate, endDate } = req.query;
  const where = { userId: req.user.userId };
  if (date) where.date = date;
  else if (startDate && endDate) where.date = { gte: startDate, lte: endDate };
  const blocks = await prisma.timeBlock.findMany({ where, orderBy: { startMinute: 'asc' } });
  res.json(blocks);
});

router.post('/', validate(blockSchema), async (req, res) => {
  const block = await prisma.timeBlock.create({
    data: { ...req.body, userId: req.user.userId },
  });
  res.status(201).json(block);
});

router.put('/:id', validate(blockSchema.partial()), async (req, res) => {
  const block = await prisma.timeBlock.findFirst({
    where: { id: req.params.id, userId: req.user.userId },
  });
  if (!block) return res.status(404).json({ error: 'Not found' });
  const updated = await prisma.timeBlock.update({ where: { id: req.params.id }, data: req.body });
  res.json(updated);
});

router.delete('/:id', async (req, res) => {
  const block = await prisma.timeBlock.findFirst({
    where: { id: req.params.id, userId: req.user.userId },
  });
  if (!block) return res.status(404).json({ error: 'Not found' });
  await prisma.timeBlock.delete({ where: { id: req.params.id } });
  res.status(204).end();
});

module.exports = router;

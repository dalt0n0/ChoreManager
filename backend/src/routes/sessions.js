const express = require('express');
const { z } = require('zod');
const prisma = require('../config/database');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();
router.use(auth);

router.get('/active', async (req, res) => {
  const session = await prisma.timerSession.findFirst({
    where: { userId: req.user.userId, stoppedAt: null },
    include: { scheduledChore: { include: { chore: true } } },
  });
  res.json(session);
});

router.post('/', validate(z.object({ scheduledChoreId: z.string() })), async (req, res) => {
  const { scheduledChoreId } = req.body;

  const sc = await prisma.scheduledChore.findFirst({
    where: { id: scheduledChoreId, userId: req.user.userId },
  });
  if (!sc) return res.status(404).json({ error: 'Scheduled chore not found' });

  // Stop any running session first
  const running = await prisma.timerSession.findFirst({
    where: { userId: req.user.userId, stoppedAt: null },
  });
  if (running) {
    const elapsed = Math.round((Date.now() - running.startedAt.getTime()) / 1000);
    await prisma.timerSession.update({
      where: { id: running.id },
      data: { stoppedAt: new Date(), elapsedSeconds: running.elapsedSeconds + elapsed },
    });
  }

  const session = await prisma.timerSession.create({
    data: { userId: req.user.userId, scheduledChoreId, startedAt: new Date() },
    include: { scheduledChore: { include: { chore: true } } },
  });

  // Mark the chore as active
  await prisma.scheduledChore.update({
    where: { id: scheduledChoreId },
    data: { status: 'active' },
  });

  res.status(201).json(session);
});

router.patch('/:id/stop', async (req, res) => {
  const session = await prisma.timerSession.findFirst({
    where: { id: req.params.id, userId: req.user.userId },
  });
  if (!session) return res.status(404).json({ error: 'Not found' });
  if (session.stoppedAt) return res.json(session);

  const elapsed = Math.round((Date.now() - session.startedAt.getTime()) / 1000);
  const updated = await prisma.timerSession.update({
    where: { id: req.params.id },
    data: { stoppedAt: new Date(), elapsedSeconds: session.elapsedSeconds + elapsed },
    include: { scheduledChore: { include: { chore: true } } },
  });

  // Revert chore to pending if stopped without marking done
  await prisma.scheduledChore.update({
    where: { id: session.scheduledChoreId },
    data: { status: 'pending' },
  });

  res.json(updated);
});

module.exports = router;

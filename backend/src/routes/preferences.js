const express = require('express');
const { z } = require('zod');
const prisma = require('../config/database');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();
router.use(auth);

const preferencesSchema = z.object({
  workStartMinute: z.number().int().min(0).max(1439).optional(),
  workEndMinute: z.number().int().min(0).max(1439).optional(),
  breakDurationMinutes: z.number().int().min(0).max(60).optional(),
  breakAfterMinutes: z.number().int().min(15).max(240).optional(),
  funTimeEnabled: z.boolean().optional(),
  funTimeMinutes: z.number().int().min(0).max(120).optional(),
  energyProfile: z.enum(['morning_high', 'flat']).optional(),
});

router.get('/', async (req, res) => {
  const prefs = await prisma.userPreferences.findUnique({
    where: { userId: req.user.userId },
  });
  res.json(prefs);
});

router.put('/', validate(preferencesSchema), async (req, res) => {
  const prefs = await prisma.userPreferences.upsert({
    where: { userId: req.user.userId },
    update: req.body,
    create: { userId: req.user.userId, ...req.body },
  });
  res.json(prefs);
});

module.exports = router;

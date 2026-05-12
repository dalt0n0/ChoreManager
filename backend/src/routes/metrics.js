const express = require('express');
const auth = require('../middleware/auth');
const { getDailyMetrics, getStreak, getAccuracy } = require('../services/metricsService');

const router = express.Router();
router.use(auth);

router.get('/daily/:date', async (req, res) => {
  const metrics = await getDailyMetrics(req.user.userId, req.params.date);
  res.json(metrics);
});

router.get('/streak', async (req, res) => {
  const streak = await getStreak(req.user.userId);
  res.json({ streak });
});

router.get('/accuracy', async (req, res) => {
  const data = await getAccuracy(req.user.userId);
  res.json(data);
});

module.exports = router;

const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const prisma = require('../config/database');
const auth = require('../middleware/auth');
const adminOnly = require('../middleware/adminOnly');
const validate = require('../middleware/validate');

const router = express.Router();
router.use(auth, adminOnly);

const createSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().optional(),
  role: z.enum(['user', 'admin']).default('user'),
});

const updateSchema = z.object({
  name: z.string().optional(),
  role: z.enum(['user', 'admin']).optional(),
  password: z.string().min(8).optional(),
});

// List all users
router.get('/users', async (req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  });
  res.json(users);
});

// Create a new user
router.post('/users', validate(createSchema), async (req, res) => {
  const { email, password, name, role } = req.body;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return res.status(409).json({ error: 'Email already registered' });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { email, passwordHash, name, role },
    select: { id: true, email: true, name: true, role: true, createdAt: true },
  });
  await prisma.userPreferences.create({ data: { userId: user.id } });
  res.status(201).json(user);
});

// Update a user (name, role, or reset password)
router.patch('/users/:id', validate(updateSchema), async (req, res) => {
  const { password, ...rest } = req.body;

  // Prevent demoting the last admin
  if (rest.role === 'user') {
    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (target?.role === 'admin') {
      const adminCount = await prisma.user.count({ where: { role: 'admin' } });
      if (adminCount <= 1) {
        return res.status(400).json({ error: 'Cannot demote the only admin account' });
      }
    }
  }

  const data = { ...rest };
  if (password) data.passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.update({
    where: { id: req.params.id },
    data,
    select: { id: true, email: true, name: true, role: true, createdAt: true },
  });
  res.json(user);
});

// Delete a user
router.delete('/users/:id', async (req, res) => {
  if (req.params.id === req.user.userId) {
    return res.status(400).json({ error: 'Cannot delete your own account' });
  }

  const target = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!target) return res.status(404).json({ error: 'User not found' });

  if (target.role === 'admin') {
    const adminCount = await prisma.user.count({ where: { role: 'admin' } });
    if (adminCount <= 1) {
      return res.status(400).json({ error: 'Cannot delete the only admin account' });
    }
  }

  await prisma.user.delete({ where: { id: req.params.id } });
  res.status(204).end();
});

module.exports = router;

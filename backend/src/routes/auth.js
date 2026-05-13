const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const prisma = require('../config/database');
const { sign } = require('../config/jwt');
const auth = require('../middleware/auth');
const adminOnly = require('../middleware/adminOnly');
const validate = require('../middleware/validate');

const router = express.Router();

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().optional(),
  role: z.enum(['user', 'admin']).default('user'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

// Public registration is disabled — accounts are created by admins only.
// This endpoint exists for the setup script (bypassed when no users exist yet)
// and is otherwise restricted to admins.
router.post('/register', auth, adminOnly, validate(createUserSchema), async (req, res) => {
  const { email, password, name, role } = req.body;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return res.status(409).json({ error: 'Email already registered' });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { email, passwordHash, name, role },
  });
  await prisma.userPreferences.create({ data: { userId: user.id } });

  res.status(201).json({ user: { id: user.id, email: user.email, name: user.name, role: user.role } });
});

router.post('/login', validate(loginSchema), async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

  const token = sign({ userId: user.id, email: user.email, role: user.role });
  res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
});

router.get('/me', auth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.userId },
    select: { id: true, email: true, name: true, role: true, createdAt: true },
  });
  res.json(user);
});

module.exports = router;

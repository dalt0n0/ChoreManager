#!/usr/bin/env node
'use strict';

/**
 * ChoreManager first-time setup script.
 * Run from the repo root: node scripts/setup.js
 *
 * What it does:
 *  1. Creates backend/.env if it doesn't exist (generates a random JWT secret)
 *  2. Installs npm dependencies
 *  3. Runs Prisma migrations
 *  4. Creates the first admin user (skips if one already exists)
 *  5. Optionally seeds sample chores and events for that admin
 */

const { createInterface } = require('readline/promises');
const { execSync, spawnSync } = require('child_process');
const { existsSync, writeFileSync, readFileSync } = require('fs');
const { randomBytes } = require('crypto');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BACKEND = path.join(ROOT, 'backend');
const ENV_FILE = path.join(BACKEND, '.env');
const ENV_EXAMPLE = path.join(BACKEND, '.env.example');

const rl = createInterface({ input: process.stdin, output: process.stdout });

// ── helpers ──────────────────────────────────────────────────────────────────

function run(cmd, cwd = ROOT) {
  const result = spawnSync(cmd, { shell: true, cwd, stdio: 'inherit' });
  if (result.status !== 0) {
    console.error(`\n✖  Command failed: ${cmd}`);
    process.exit(1);
  }
}

function banner(text) {
  const line = '─'.repeat(text.length + 4);
  console.log(`\n┌${line}┐`);
  console.log(`│  ${text}  │`);
  console.log(`└${line}┘`);
}

function ok(msg) { console.log(`  ✓ ${msg}`); }
function info(msg) { console.log(`  → ${msg}`); }

async function ask(prompt, defaultVal) {
  const suffix = defaultVal ? ` [${defaultVal}]` : '';
  const raw = await rl.question(`  ${prompt}${suffix}: `);
  return raw.trim() || defaultVal || '';
}

async function askSecret(prompt) {
  process.stdout.write(`  ${prompt}: `);
  // Hide input on supported terminals
  if (process.stdin.isTTY) process.stdin.setRawMode?.(true);
  const val = await new Promise(resolve => {
    let buf = '';
    const handler = chunk => {
      for (const ch of chunk.toString()) {
        if (ch === '\r' || ch === '\n') { process.stdin.removeListener('data', handler); resolve(buf); }
        else if (ch === '\x7f') { buf = buf.slice(0, -1); }
        else { buf += ch; }
      }
    };
    process.stdin.on('data', handler);
  });
  if (process.stdin.isTTY) process.stdin.setRawMode?.(false);
  console.log();
  return val.trim();
}

// ── step 1: .env ─────────────────────────────────────────────────────────────

function ensureEnv() {
  if (existsSync(ENV_FILE)) {
    ok('.env already exists — skipping');
    return;
  }

  info('Creating backend/.env …');
  const secret = randomBytes(32).toString('hex');
  const example = existsSync(ENV_EXAMPLE) ? readFileSync(ENV_EXAMPLE, 'utf8') : '';
  const env = example
    .replace(/JWT_SECRET=.*/, `JWT_SECRET="${secret}"`)
    .replace(/DATABASE_URL=.*/, 'DATABASE_URL="file:./dev.db"');

  writeFileSync(ENV_FILE, env.trim() + '\n');
  ok('.env created with a generated JWT secret');
}

// ── step 2: install + migrate ─────────────────────────────────────────────────

function installAndMigrate() {
  info('Installing dependencies …');
  run('npm install');
  ok('Dependencies installed');

  info('Running database migrations …');
  run('npx prisma migrate deploy', BACKEND);
  ok('Database ready');
}

// ── step 3: admin user ────────────────────────────────────────────────────────

async function createAdminUser() {
  // Load Prisma client after install/migrate
  const { PrismaClient } = require(path.join(ROOT, 'node_modules', '@prisma', 'client'));
  const bcrypt = require(path.join(ROOT, 'node_modules', 'bcryptjs'));

  // Dot-env the backend .env so DATABASE_URL is set
  require(path.join(ROOT, 'node_modules', 'dotenv')).config({ path: ENV_FILE });

  const prisma = new PrismaClient();

  try {
    const existingAdmin = await prisma.user.findFirst({ where: { role: 'admin' } });
    if (existingAdmin) {
      ok(`Admin already exists: ${existingAdmin.email} — skipping`);
      return { prisma, bcrypt, adminId: existingAdmin.id };
    }

    console.log('\n  No admin account found. Let\'s create one.\n');
    const email = await ask('Admin email', 'admin@example.com');
    const name  = await ask('Admin name (optional)', '');

    let password;
    while (true) {
      password = await askSecret('Admin password (min 8 chars)');
      if (password.length >= 8) break;
      console.log('  ✖  Password must be at least 8 characters. Try again.');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, passwordHash, name: name || null, role: 'admin' },
    });
    await prisma.userPreferences.create({ data: { userId: user.id } });

    ok(`Admin created: ${email}`);
    console.log('\n  ┌─ Login credentials ───────────────────────────┐');
    console.log(`  │  Email   : ${email.padEnd(36)}│`);
    console.log('  │  Password: (the one you just entered)          │');
    console.log('  └───────────────────────────────────────────────┘');

    return { prisma, bcrypt, adminId: user.id };
  } catch (err) {
    await prisma.$disconnect();
    throw err;
  }
}

// ── step 4: optional seed ────────────────────────────────────────────────────

async function seedSampleData(prisma, adminId) {
  const answer = await ask('\n  Add sample chores and events to the admin account? (y/n)', 'y');
  if (answer.toLowerCase() !== 'y') return;

  const chores = [
    { name: 'Vacuum living room',  estimatedMinutes: 20, category: 'Cleaning', energyLevel: 'medium', colorTag: '#6366f1' },
    { name: 'Wash dishes',         estimatedMinutes: 15, category: 'Cleaning', energyLevel: 'low',    colorTag: '#8b5cf6' },
    { name: 'Do laundry',          estimatedMinutes: 30, category: 'Cleaning', energyLevel: 'low',    colorTag: '#a78bfa', rrule: 'FREQ=WEEKLY;BYDAY=MO,TH' },
    { name: 'Grocery run',         estimatedMinutes: 45, category: 'Errands',  energyLevel: 'medium', colorTag: '#f59e0b' },
    { name: 'Pay bills',           estimatedMinutes: 20, category: 'Admin',    energyLevel: 'high',   colorTag: '#ef4444', rrule: 'FREQ=MONTHLY;BYMONTHDAY=1' },
    { name: 'Meal prep',           estimatedMinutes: 60, category: 'Cooking',  energyLevel: 'medium', colorTag: '#10b981', rrule: 'FREQ=WEEKLY;BYDAY=SU' },
    { name: 'Clean bathroom',      estimatedMinutes: 25, category: 'Cleaning', energyLevel: 'medium', colorTag: '#06b6d4' },
    { name: 'Take out trash',      estimatedMinutes: 10, category: 'Cleaning', energyLevel: 'low',    colorTag: '#64748b', rrule: 'FREQ=WEEKLY;BYDAY=WE' },
    { name: 'Water plants',        estimatedMinutes: 10, category: 'Home',     energyLevel: 'low',    colorTag: '#22c55e', rrule: 'FREQ=WEEKLY;BYDAY=MO,WE,FR' },
    { name: 'Budget review',       estimatedMinutes: 30, category: 'Admin',    energyLevel: 'high',   colorTag: '#f97316', rrule: 'FREQ=WEEKLY;BYDAY=SU' },
  ];

  const events = [
    { name: 'Gym',           durationMinutes: 60, startMinute: 420,  category: 'Fitness',  colorTag: '#ec4899', rrule: 'FREQ=WEEKLY;BYDAY=MO,WE,FR' },
    { name: 'Therapy',       durationMinutes: 50, startMinute: 600,  category: 'Health',   colorTag: '#14b8a6', rrule: 'FREQ=WEEKLY;BYDAY=TU' },
    { name: 'Team standup',  durationMinutes: 15, startMinute: 570,  category: 'Work',     colorTag: '#3b82f6', rrule: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR' },
    { name: 'Evening walk',  durationMinutes: 30, startMinute: 1080, category: 'Fitness',  colorTag: '#84cc16', rrule: 'FREQ=DAILY' },
  ];

  for (const c of chores) await prisma.chore.create({ data: { ...c, userId: adminId } });
  for (const e of events) await prisma.event.create({ data: { ...e, userId: adminId } });

  ok('Sample chores and events added');
}

// ── main ─────────────────────────────────────────────────────────────────────

async function main() {
  banner('ChoreManager Setup');
  console.log();

  ensureEnv();

  banner('Installing & migrating');
  installAndMigrate();

  banner('Admin account');
  const { prisma, adminId } = await createAdminUser();

  await seedSampleData(prisma, adminId);
  await prisma.$disconnect();

  banner('Setup complete!');
  console.log();
  console.log('  Start the app with:');
  console.log();
  console.log('    # Terminal 1 — backend');
  console.log('    cd backend && npm run dev');
  console.log();
  console.log('    # Terminal 2 — frontend');
  console.log('    cd frontend && npm run dev');
  console.log();
  console.log('  Then open http://localhost:5173');
  console.log();
}

main().catch(err => {
  console.error('\n✖  Setup failed:', err.message);
  process.exit(1);
}).finally(() => rl.close());

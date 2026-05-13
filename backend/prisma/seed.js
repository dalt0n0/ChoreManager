const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10);
  const user = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: { role: 'admin', name: 'Demo Admin' },
    create: { email: 'demo@example.com', passwordHash, name: 'Demo Admin', role: 'admin' },
  });

  await prisma.userPreferences.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id, workStartMinute: 480, workEndMinute: 1080, funTimeEnabled: true, funTimeMinutes: 45 },
  });

  const chores = [
    { name: 'Vacuum living room', estimatedMinutes: 20, category: 'Cleaning', energyLevel: 'medium', colorTag: '#6366f1' },
    { name: 'Wash dishes', estimatedMinutes: 15, category: 'Cleaning', energyLevel: 'low', colorTag: '#8b5cf6' },
    { name: 'Do laundry', estimatedMinutes: 30, category: 'Cleaning', energyLevel: 'low', colorTag: '#a78bfa', rrule: 'FREQ=WEEKLY;BYDAY=MO,TH' },
    { name: 'Grocery run', estimatedMinutes: 45, category: 'Errands', energyLevel: 'medium', colorTag: '#f59e0b' },
    { name: 'Pay bills', estimatedMinutes: 20, category: 'Admin', energyLevel: 'high', colorTag: '#ef4444', rrule: 'FREQ=MONTHLY;BYMONTHDAY=1' },
    { name: 'Meal prep', estimatedMinutes: 60, category: 'Cooking', energyLevel: 'medium', colorTag: '#10b981', rrule: 'FREQ=WEEKLY;BYDAY=SU' },
    { name: 'Clean bathroom', estimatedMinutes: 25, category: 'Cleaning', energyLevel: 'medium', colorTag: '#06b6d4' },
    { name: 'Take out trash', estimatedMinutes: 10, category: 'Cleaning', energyLevel: 'low', colorTag: '#64748b', rrule: 'FREQ=WEEKLY;BYDAY=WE' },
    { name: 'Water plants', estimatedMinutes: 10, category: 'Home', energyLevel: 'low', colorTag: '#22c55e', rrule: 'FREQ=WEEKLY;BYDAY=MO,WE,FR' },
    { name: 'Budget review', estimatedMinutes: 30, category: 'Admin', energyLevel: 'high', colorTag: '#f97316', rrule: 'FREQ=WEEKLY;BYDAY=SU' },
  ];

  for (const chore of chores) {
    await prisma.chore.create({ data: { ...chore, userId: user.id } });
  }

  const events = [
    { name: 'Gym', durationMinutes: 60, startMinute: 420, category: 'Fitness', colorTag: '#ec4899', rrule: 'FREQ=WEEKLY;BYDAY=MO,WE,FR' },
    { name: 'Therapy', durationMinutes: 50, startMinute: 600, category: 'Health', colorTag: '#14b8a6', rrule: 'FREQ=WEEKLY;BYDAY=TU' },
    { name: 'Team standup', durationMinutes: 15, startMinute: 570, category: 'Work', colorTag: '#3b82f6', rrule: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR' },
    { name: 'Evening walk', durationMinutes: 30, startMinute: 1080, category: 'Fitness', colorTag: '#84cc16', rrule: 'FREQ=DAILY' },
  ];

  for (const event of events) {
    await prisma.event.create({ data: { ...event, userId: user.id } });
  }

  console.log('Seeded demo user (demo@example.com / password123) with chores and events');
}

main().catch(console.error).finally(() => prisma.$disconnect());

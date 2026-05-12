const prisma = require('../config/database');
const { occursOn } = require('./recurrence');

function subtractSlots(available, occupied) {
  const result = [];
  for (const slot of available) {
    let cursor = slot.startMinute;
    for (const occ of occupied) {
      if (occ.endMinute <= cursor || occ.startMinute >= slot.endMinute) continue;
      if (occ.startMinute > cursor) {
        result.push({ startMinute: cursor, endMinute: occ.startMinute });
      }
      cursor = Math.max(cursor, occ.endMinute);
    }
    if (cursor < slot.endMinute) {
      result.push({ startMinute: cursor, endMinute: slot.endMinute });
    }
  }
  return result.filter(s => s.endMinute - s.startMinute >= 5);
}

async function autoSchedule(userId, date, choreIds) {
  const prefs = await prisma.userPreferences.findUnique({ where: { userId } });
  const {
    workStartMinute: workStart,
    workEndMinute: workEnd,
    breakDurationMinutes: breakLen,
    breakAfterMinutes: breakEvery,
    funTimeEnabled,
    funTimeMinutes,
    energyProfile,
  } = prefs || {
    workStartMinute: 540,
    workEndMinute: 1080,
    breakDurationMinutes: 10,
    breakAfterMinutes: 60,
    funTimeEnabled: true,
    funTimeMinutes: 30,
    energyProfile: 'morning_high',
  };

  const timeBlocks = await prisma.timeBlock.findMany({ where: { userId, date } });

  // Expand recurring events and create ScheduledEvent records for today
  const allEvents = await prisma.event.findMany({ where: { userId, isArchived: false } });
  const existingScheduledEvents = await prisma.scheduledEvent.findMany({ where: { userId, date } });
  const scheduledEventIds = new Set(existingScheduledEvents.map(e => e.eventId));

  const newEvents = [];
  for (const event of allEvents) {
    if (scheduledEventIds.has(event.id)) continue;
    let occurs = false;
    if (event.rrule) {
      occurs = occursOn(event.rrule, date);
    } else if (event.nextOccurrence) {
      const occDate = new Date(event.nextOccurrence).toISOString().slice(0, 10);
      occurs = occDate === date;
    }
    if (occurs) newEvents.push(event);
  }

  const createdEvents = [];
  for (const event of newEvents) {
    const startMinute = event.startMinute ?? workStart;
    const endMinute = startMinute + event.durationMinutes;
    const se = await prisma.scheduledEvent.create({
      data: { userId, eventId: event.id, date, startMinute, endMinute, status: 'pending' },
      include: { event: true },
    });
    createdEvents.push(se);
  }

  const allScheduledEvents = [...existingScheduledEvents, ...createdEvents];

  // Build occupied slots from time blocks + scheduled events
  const occupied = [
    ...timeBlocks.map(b => ({ startMinute: b.startMinute, endMinute: b.endMinute })),
    ...allScheduledEvents.map(e => ({ startMinute: e.startMinute, endMinute: e.endMinute })),
  ].sort((a, b) => a.startMinute - b.startMinute);

  let freeSlots = subtractSlots([{ startMinute: workStart, endMinute: workEnd }], occupied);

  // Reserve fun time from end of last free slot
  let funTimeBlock = null;
  if (funTimeEnabled && funTimeMinutes > 0) {
    const totalFree = freeSlots.reduce((s, sl) => s + (sl.endMinute - sl.startMinute), 0);
    if (totalFree > funTimeMinutes) {
      const last = freeSlots[freeSlots.length - 1];
      if (last && (last.endMinute - last.startMinute) >= funTimeMinutes) {
        funTimeBlock = { startMinute: last.endMinute - funTimeMinutes, endMinute: last.endMinute };
        last.endMinute -= funTimeMinutes;
        freeSlots = freeSlots.filter(s => s.endMinute - s.startMinute >= 5);
      }
    }
  }

  // Load chores to schedule
  let choresToSchedule;
  if (choreIds && choreIds.length > 0) {
    choresToSchedule = await prisma.chore.findMany({
      where: { id: { in: choreIds }, userId, isArchived: false },
    });
  } else {
    const existing = await prisma.scheduledChore.findMany({ where: { userId, date } });
    const alreadyScheduledIds = new Set(existing.map(s => s.choreId));
    const allChores = await prisma.chore.findMany({ where: { userId, isArchived: false } });
    choresToSchedule = allChores.filter(c => {
      if (alreadyScheduledIds.has(c.id)) return false;
      if (c.rrule) return occursOn(c.rrule, date);
      if (!c.nextDueDate) return true; // one-off, always available
      return new Date(c.nextDueDate).toISOString().slice(0, 10) <= date;
    });
  }

  // Sort by energy level then size (bin-packing)
  const energyOrder = { high: 0, medium: 1, low: 2 };
  if (energyProfile === 'morning_high') {
    choresToSchedule.sort((a, b) => {
      const eDiff = energyOrder[a.energyLevel] - energyOrder[b.energyLevel];
      return eDiff !== 0 ? eDiff : b.estimatedMinutes - a.estimatedMinutes;
    });
  } else {
    choresToSchedule.sort((a, b) => b.estimatedMinutes - a.estimatedMinutes);
  }

  // Greedy first-fit with automatic breaks
  const scheduled = [];
  const unscheduled = [];
  let minutesSinceBreak = 0;

  for (const chore of choresToSchedule) {
    let placed = false;
    for (const slot of freeSlots) {
      let slotCursor = slot.startMinute;

      // Insert break gap if needed
      if (minutesSinceBreak >= breakEvery && slotCursor < slot.endMinute) {
        slotCursor += breakLen;
        minutesSinceBreak = 0;
      }

      const choreEnd = slotCursor + chore.estimatedMinutes;
      if (choreEnd <= slot.endMinute) {
        scheduled.push({
          choreId: chore.id,
          userId,
          date,
          startMinute: slotCursor,
          endMinute: choreEnd,
          status: 'pending',
        });
        slot.startMinute = choreEnd;
        minutesSinceBreak += chore.estimatedMinutes;
        placed = true;
        break;
      }
    }
    if (!placed) unscheduled.push(chore);
  }

  // Upsert scheduled chores
  const results = [];
  for (const s of scheduled) {
    const result = await prisma.scheduledChore.upsert({
      where: { userId_choreId_date: { userId: s.userId, choreId: s.choreId, date: s.date } },
      update: { startMinute: s.startMinute, endMinute: s.endMinute, status: 'pending' },
      create: s,
      include: { chore: true },
    });
    results.push(result);
  }

  return { scheduled: results, unscheduled, funTimeBlock, events: allScheduledEvents };
}

module.exports = { autoSchedule };

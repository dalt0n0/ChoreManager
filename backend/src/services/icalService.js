const ical = require('ical-generator');
const nodeIcal = require('node-ical');

function minutesToTime(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return { h, m };
}

function buildCalendar(date, scheduledChores, scheduledEvents) {
  const cal = ical.default({ name: 'ChoreManager' });
  const [y, mo, d] = date.split('-').map(Number);

  for (const sc of scheduledChores) {
    const start = minutesToTime(sc.startMinute);
    const end = minutesToTime(sc.endMinute);
    cal.createEvent({
      start: new Date(y, mo - 1, d, start.h, start.m),
      end: new Date(y, mo - 1, d, end.h, end.m),
      summary: sc.chore?.name || 'Task',
      description: `Energy: ${sc.chore?.energyLevel} | Est: ${sc.chore?.estimatedMinutes}min`,
      categories: [{ name: sc.chore?.category || 'Chore' }],
    });
  }

  for (const se of scheduledEvents) {
    const start = minutesToTime(se.startMinute);
    const end = minutesToTime(se.endMinute);
    cal.createEvent({
      start: new Date(y, mo - 1, d, start.h, start.m),
      end: new Date(y, mo - 1, d, end.h, end.m),
      summary: se.event?.name || 'Event',
      description: se.event?.notes || '',
      categories: [{ name: se.event?.category || 'Event' }],
    });
  }

  return cal;
}

async function parseIcalToBlocks(fileContent, date, userId) {
  const events = await nodeIcal.async.parseICS(fileContent);
  const blocks = [];
  const [y, mo, d] = date.split('-').map(Number);
  const dayStart = new Date(y, mo - 1, d, 0, 0, 0);
  const dayEnd = new Date(y, mo - 1, d, 23, 59, 59);

  for (const event of Object.values(events)) {
    if (event.type !== 'VEVENT') continue;
    const start = new Date(event.start);
    const end = new Date(event.end);
    if (start > dayEnd || end < dayStart) continue;

    const startMin = Math.max(0, Math.floor((start - dayStart) / 60000));
    const endMin = Math.min(1440, Math.floor((end - dayStart) / 60000));

    blocks.push({
      userId,
      date,
      startMinute: startMin,
      endMinute: endMin,
      label: event.summary || 'Imported',
      blockType: 'unavailable',
      icalUid: event.uid,
    });
  }
  return blocks;
}

module.exports = { buildCalendar, parseIcalToBlocks };

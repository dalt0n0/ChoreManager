const { RRule, RRuleSet } = require('rrule');

function occursOn(rruleString, dateStr) {
  try {
    const rule = RRule.fromString(rruleString);
    const [y, m, d] = dateStr.split('-').map(Number);
    const dayStart = new Date(Date.UTC(y, m - 1, d, 0, 0, 0));
    const dayEnd = new Date(Date.UTC(y, m - 1, d, 23, 59, 59));
    const occurrences = rule.between(dayStart, dayEnd, true);
    return occurrences.length > 0;
  } catch {
    return false;
  }
}

function nextOccurrence(rruleString, afterDateStr) {
  try {
    const rule = RRule.fromString(rruleString);
    const [y, m, d] = afterDateStr.split('-').map(Number);
    const after = new Date(Date.UTC(y, m - 1, d, 0, 0, 0));
    return rule.after(after, false);
  } catch {
    return null;
  }
}

module.exports = { occursOn, nextOccurrence };

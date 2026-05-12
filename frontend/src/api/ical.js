import client from './client';
export const exportDay = date => `/api/ical/export/day/${date}`;
export const exportWeek = startDate => `/api/ical/export/week/${startDate}`;
export const importIcal = (date, fileContent) =>
  client.post(`/ical/import?date=${date}`, fileContent, {
    headers: { 'Content-Type': 'text/calendar' },
  }).then(r => r.data);

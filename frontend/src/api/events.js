import client from './client';
export const listEvents = (archived = false) => client.get(`/events?archived=${archived}`).then(r => r.data);
export const createEvent = d => client.post('/events', d).then(r => r.data);
export const updateEvent = (id, d) => client.put(`/events/${id}`, d).then(r => r.data);
export const archiveEvent = id => client.delete(`/events/${id}`);

import client from './client';
export const getDay = date => client.get(`/schedule/${date}`).then(r => r.data);
export const getWeek = startDate => client.get(`/schedule/week/${startDate}`).then(r => r.data);
export const autoSchedule = (date, choreIds) => client.post(`/schedule/${date}/auto`, { choreIds }).then(r => r.data);
export const clearDay = date => client.delete(`/schedule/${date}`);
export const clearAndReschedule = date => client.post(`/schedule/${date}/clear-and-reschedule`).then(r => r.data);
export const setChoreStatus = (id, status) => client.patch(`/schedule/chores/${id}/status`, { status }).then(r => r.data);
export const setEventStatus = (id, status) => client.patch(`/schedule/events/${id}/status`, { status }).then(r => r.data);

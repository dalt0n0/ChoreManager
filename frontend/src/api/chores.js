import client from './client';
export const listChores = (archived = false) => client.get(`/chores?archived=${archived}`).then(r => r.data);
export const createChore = d => client.post('/chores', d).then(r => r.data);
export const updateChore = (id, d) => client.put(`/chores/${id}`, d).then(r => r.data);
export const archiveChore = id => client.delete(`/chores/${id}`);

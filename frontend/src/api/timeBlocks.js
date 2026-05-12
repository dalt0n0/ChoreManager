import client from './client';
export const listBlocks = params => client.get('/time-blocks', { params }).then(r => r.data);
export const createBlock = d => client.post('/time-blocks', d).then(r => r.data);
export const updateBlock = (id, d) => client.put(`/time-blocks/${id}`, d).then(r => r.data);
export const deleteBlock = id => client.delete(`/time-blocks/${id}`);

import client from './client';
export const getActive = () => client.get('/sessions/active').then(r => r.data);
export const startSession = scheduledChoreId => client.post('/sessions', { scheduledChoreId }).then(r => r.data);
export const stopSession = id => client.patch(`/sessions/${id}/stop`).then(r => r.data);

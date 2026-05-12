import client from './client';
export const getDailyMetrics = date => client.get(`/metrics/daily/${date}`).then(r => r.data);
export const getStreak = () => client.get('/metrics/streak').then(r => r.data);
export const getAccuracy = () => client.get('/metrics/accuracy').then(r => r.data);

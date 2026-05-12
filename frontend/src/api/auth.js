import client from './client';
export const register = d => client.post('/auth/register', d).then(r => r.data);
export const login = d => client.post('/auth/login', d).then(r => r.data);
export const me = () => client.get('/auth/me').then(r => r.data);

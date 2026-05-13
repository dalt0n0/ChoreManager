import client from './client';

export const listUsers = () => client.get('/admin/users').then(r => r.data);

export const createUser = data => client.post('/admin/users', data).then(r => r.data);

export const updateUser = (id, data) => client.patch(`/admin/users/${id}`, data).then(r => r.data);

export const deleteUser = id => client.delete(`/admin/users/${id}`);

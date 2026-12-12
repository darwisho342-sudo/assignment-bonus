import request from './request.js';

const path = '/api/tasks';

export function listTasks({ page, status, course }) {
  const params = new URLSearchParams({ page });
  if (status) params.set('status', status);
  if (course) params.set('course', course);
  return request(`${path}?${params}`);
}

export const createTask = (body) => request(path, { method: 'POST', body });
export const updateTask = (id, body) =>
  request(`${path}/${encodeURIComponent(id)}`, { method: 'PATCH', body });
export const deleteTask = (id) =>
  request(`${path}/${encodeURIComponent(id)}`, { method: 'DELETE' });

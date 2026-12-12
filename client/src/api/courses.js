import request from './request.js';

const path = '/api/courses';

export const listCourses = () => request(path);
export const getCourse = (id) => request(`${path}/${encodeURIComponent(id)}`);
export const createCourse = (body) => request(path, { method: 'POST', body });
export const updateCourse = (id, body) =>
  request(`${path}/${encodeURIComponent(id)}`, { method: 'PATCH', body });
export const deleteCourse = (id) =>
  request(`${path}/${encodeURIComponent(id)}`, { method: 'DELETE' });

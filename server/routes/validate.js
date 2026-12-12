import mongoose from 'mongoose';
import HttpError from '../middleware/HttpError.js';

export function validateId(id) {
  if (typeof id !== 'string' || !mongoose.isObjectIdOrHexString(id)) {
    throw new HttpError(400, 'Invalid id');
  }
}

export function readFields(body, fields) {
  if (!body || Array.isArray(body) || typeof body !== 'object') {
    throw new HttpError(400, 'A JSON object is required');
  }

  const data = {};
  for (const field of fields) {
    if (!Object.hasOwn(body, field)) continue;
    const value = body[field];
    if (typeof value !== 'string' && !(field === 'dueDate' && value === null)) {
      throw new HttpError(400, 'Validation failed', [{ field, message: 'Expected a string' }]);
    }
    data[field] = value;
  }
  return data;
}

export function readUpdate(body, fields) {
  const data = readFields(body, fields);
  if (Object.keys(data).length === 0) {
    throw new HttpError(400, 'Provide at least one editable field');
  }
  return data;
}

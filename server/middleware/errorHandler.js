import mongoose from 'mongoose';
import HttpError from './HttpError.js';

export default function errorHandler(error, _req, res, next) {
  if (res.headersSent) return next(error);

  let status = 500;
  let message = 'Internal server error';
  let details = [];

  if (error instanceof HttpError && error.status < 500) {
    ({ status, message, details } = error);
  } else if (error instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = 'Validation failed';
    details = Object.values(error.errors).map(({ path, message }) => ({ field: path, message }));
  } else if (error instanceof mongoose.Error.CastError) {
    status = 400;
    message = error.path === '_id' ? 'Invalid id' : 'Invalid value';
  } else if (error.code === 11000) {
    status = 409;
    message = 'Duplicate value';
  } else if (error.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON';
  } else if (error.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large';
  } else if (error.status === 415) {
    status = 415;
    message = 'Unsupported request body encoding';
  } else if (error.status === 400) {
    status = 400;
    message = 'Invalid request';
  }

  if (status === 500) console.error(error);
  res.status(status).json({ error: { status, message, details } });
}

import { AppError, ValidationError } from '../utils/errors.js';
import { env } from '../config/environment.js';

export function errorHandler(err, req, res, next) {
  if (err?.code === 11000) {
    return res.status(409).json({
      status: 'error',
      message: 'A record with that unique identifier already exists.'
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
      ...(err instanceof ValidationError && { errors: err.errors })
    });
  }

  if (env.nodeEnv !== 'test') {
    console.error('[Error]', err);
  }

  return res.status(500).json({
    status: 'error',
    message: env.nodeEnv === 'production' ? 'Internal server error' : err.message
  });
}

import { ZodError } from 'zod';
import { ValidationError } from '../utils/errors.js';

export const validate = (schema) => async (req, res, next) => {
  try {
    const parsed = await schema.parseAsync({
      body: req.body,
      query: req.query,
      params: req.params
    });
    if (parsed.body) req.body = parsed.body;
    next();
  } catch (err) {
    if (err instanceof ZodError) {
      const details = err.errors.map((e) => ({ field: e.path.join('.'), message: e.message }));
      return next(new ValidationError('Request validation failed', details));
    }
    return next(err);
  }
};

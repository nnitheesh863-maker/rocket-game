import jwt from 'jsonwebtoken';
import { env } from '../config/environment.js';
import { UnauthorizedError } from '../utils/errors.js';

export function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw new UnauthorizedError('Authentication token required');

    const decoded = jwt.verify(token, env.jwtSecret);
    req.user = { userId: decoded.userId, email: decoded.email, username: decoded.username };
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired token'));
  }
}

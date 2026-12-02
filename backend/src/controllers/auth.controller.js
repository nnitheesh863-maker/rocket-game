import { registerUser, loginUser } from '../services/auth.service.js';
import { asyncHandler } from '../utils/errors.js';

export const register = asyncHandler(async (req, res) => {
  const result = await registerUser(req.body);
  res.status(201).json({ status: 'success', data: result });
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body);
  res.status(200).json({ status: 'success', data: result });
});

export const logout = asyncHandler(async (req, res) => {
  res.status(200).json({ status: 'success', message: 'Signed out cleanly' });
});

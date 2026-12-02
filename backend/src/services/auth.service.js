import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { PlayerProgress } from '../models/PlayerProgress.js';
import { Leaderboard } from '../models/Leaderboard.js';
import { env } from '../config/environment.js';
import { ConflictError, UnauthorizedError } from '../utils/errors.js';

function signToken(user) {
  return jwt.sign(
    { userId: user._id.toString(), email: user.email, username: user.username },
    env.jwtSecret,
    { expiresIn: '7d' }
  );
}

export async function registerUser({ username, email, password, guestMigration }) {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ConflictError('An engineer account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    username,
    email: email.toLowerCase(),
    passwordHash
  });

  // Safe capped guest migration
  const initialCredits = guestMigration?.credits ? Math.min(8000, Math.max(1500, guestMigration.credits)) : 1500;
  const completedMissions = Array.isArray(guestMigration?.completedMissions)
    ? guestMigration.completedMissions.filter((id) => id >= 1 && id <= 5)
    : [];
  const unlockedMission = Math.min(5, Math.max(1, guestMigration?.unlockedMission || 1));

  const progress = await PlayerProgress.create({
    playerId: user._id,
    credits: initialCredits,
    completedMissions,
    unlockedMission,
    level: Math.max(1, completedMissions.length + 1)
  });

  await Leaderboard.create({
    playerId: user._id,
    username: user.username,
    totalScore: 0,
    completedMissions: completedMissions.length
  });

  return {
    token: signToken(user),
    user: { id: user._id, username: user.username, email: user.email },
    progress
  };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    throw new UnauthorizedError('Invalid email or password');
  }

  let progress = await PlayerProgress.findOne({ playerId: user._id });
  if (!progress) {
    progress = await PlayerProgress.create({ playerId: user._id });
  }

  return {
    token: signToken(user),
    user: { id: user._id, username: user.username, email: user.email },
    progress
  };
}

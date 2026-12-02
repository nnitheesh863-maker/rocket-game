import { Router } from 'express';
import { register, login, logout } from '../controllers/auth.controller.js';
import {
  getHealth,
  getProfile,
  updateProfile,
  getMissions,
  getMissionById,
  completeMission,
  getRockets,
  createRocket,
  updateRocket,
  deleteRocket,
  getUpgrades,
  buyUpgrade,
  getHistory,
  getLeaderboard
} from '../controllers/game.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { authLimiter } from '../middleware/rateLimit.middleware.js';
import {
  registerSchema,
  loginSchema,
  profileUpdateSchema,
  completeMissionSchema,
  rocketSchema,
  purchaseUpgradeSchema
} from '../validators/schemas.js';

const router = Router();

router.get('/', getHealth);
router.get('/health', getHealth);

router.post('/auth/register', authLimiter, validate(registerSchema), register);
router.post('/auth/login', authLimiter, validate(loginSchema), login);
router.post('/auth/logout', logout);

router.get('/player/profile', authenticate, getProfile);
router.put('/player/profile', authenticate, validate(profileUpdateSchema), updateProfile);

router.get('/missions', getMissions);
router.get('/missions/:id', getMissionById);
router.post('/missions/complete', authenticate, validate(completeMissionSchema), completeMission);

router.get('/rockets', authenticate, getRockets);
router.post('/rockets', authenticate, validate(rocketSchema), createRocket);
router.put('/rockets/:id', authenticate, validate(rocketSchema), updateRocket);
router.delete('/rockets/:id', authenticate, deleteRocket);

router.get('/upgrades', getUpgrades);
router.post('/upgrades/purchase', authenticate, validate(purchaseUpgradeSchema), buyUpgrade);

router.get('/history', authenticate, getHistory);
router.get('/leaderboard', getLeaderboard);

export default router;

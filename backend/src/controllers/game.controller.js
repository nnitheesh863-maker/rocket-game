import { User } from '../models/User.js';
import { PlayerProgress } from '../models/PlayerProgress.js';
import { RocketConfiguration } from '../models/RocketConfiguration.js';
import { Mission } from '../models/Mission.js';
import { Leaderboard } from '../models/Leaderboard.js';
import { MISSION_CATALOG, UPGRADES_CATALOG } from '../services/missionCatalog.js';
import { recordMissionCompletion, purchaseUpgrade, listRockets } from '../services/game.service.js';
import { isDatabaseConnected } from '../config/database.js';
import { asyncHandler, NotFoundError } from '../utils/errors.js';

export const getHealth = asyncHandler(async (req, res) => {
  res.json({
    status: 'ok',
    service: 'rocket-engineer-g0184-backend',
    database: isDatabaseConnected() ? 'connected' : 'disconnected',
    uptimeSec: Math.round(process.uptime())
  });
});

export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId).select('username email createdAt').lean();
  if (!user) throw new NotFoundError('User not found');
  const progress = await PlayerProgress.findOne({ playerId: req.user.userId }).lean();
  res.json({ status: 'success', data: { user: { id: user._id, ...user }, progress } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.username) updates.username = req.body.username;

  const user = await User.findByIdAndUpdate(req.user.userId, { $set: updates }, { new: true })
    .select('username email createdAt')
    .lean();
  if (!user) throw new NotFoundError('User not found');

  if (updates.username) {
    await Leaderboard.findOneAndUpdate(
      { playerId: req.user.userId },
      { $set: { username: updates.username } }
    );
  }
  res.json({ status: 'success', data: { user: { id: user._id, ...user } } });
});

export const getMissions = asyncHandler(async (req, res) => {
  res.json({ status: 'success', data: MISSION_CATALOG });
});

export const getMissionById = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const mission = MISSION_CATALOG.find((m) => m.id === id);
  if (!mission) throw new NotFoundError('Mission not found');
  res.json({ status: 'success', data: mission });
});

export const completeMission = asyncHandler(async (req, res) => {
  const io = req.app.get('io');
  const result = await recordMissionCompletion(req.user.userId, req.body, io);
  res.json({ status: 'success', data: result });
});

export const getRockets = asyncHandler(async (req, res) => {
  const rockets = await listRockets(req.user.userId);
  res.json({ status: 'success', data: rockets });
});

export const createRocket = asyncHandler(async (req, res) => {
  const doc = await RocketConfiguration.create({
    playerId: req.user.userId,
    ...req.body
  });
  res.status(201).json({ status: 'success', data: doc });
});

export const updateRocket = asyncHandler(async (req, res) => {
  const doc = await RocketConfiguration.findOneAndUpdate(
    { _id: req.params.id, playerId: req.user.userId },
    { $set: req.body },
    { new: true }
  );
  if (!doc) throw new NotFoundError('Rocket configuration not found');
  res.json({ status: 'success', data: doc });
});

export const deleteRocket = asyncHandler(async (req, res) => {
  const doc = await RocketConfiguration.findOneAndDelete({
    _id: req.params.id,
    playerId: req.user.userId
  });
  if (!doc) throw new NotFoundError('Rocket configuration not found');
  res.json({ status: 'success', message: 'Rocket configuration deleted' });
});

export const getUpgrades = asyncHandler(async (req, res) => {
  res.json({
    status: 'success',
    data: UPGRADES_CATALOG.map((u) => ({
      id: u.id,
      name: u.name,
      maxLevel: u.maxLevel,
      nextCosts: Array.from({ length: u.maxLevel }, (_, i) => u.getCost(i))
    }))
  });
});

export const buyUpgrade = asyncHandler(async (req, res) => {
  const result = await purchaseUpgrade(req.user.userId, req.body.upgradeId);
  res.json({ status: 'success', data: result });
});

export const getHistory = asyncHandler(async (req, res) => {
  const records = await Mission.find({ playerId: req.user.userId })
    .sort({ completedAt: -1 })
    .limit(30)
    .lean();
  res.json({ status: 'success', data: records });
});

export const getLeaderboard = asyncHandler(async (req, res) => {
  const top = await Leaderboard.find()
    .sort({ totalScore: -1, completedMissions: -1 })
    .limit(20)
    .lean();
  res.json({ status: 'success', data: top });
});

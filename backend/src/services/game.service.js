import { PlayerProgress } from '../models/PlayerProgress.js';
import { Mission } from '../models/Mission.js';
import { Leaderboard } from '../models/Leaderboard.js';
import { User } from '../models/User.js';
import { RocketConfiguration } from '../models/RocketConfiguration.js';
import { MISSION_CATALOG, UPGRADES_CATALOG } from './missionCatalog.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';

export function computeServerRewards(mission, telemetry) {
  if (!telemetry.success) {
    return {
      score: Math.round(Math.min(180, (telemetry.maxAltitude || 0) / 150)),
      credits: 100,
      fuelEfficiency: 0
    };
  }

  // Server-authoritative validation against mission targets
  if (mission.id === 1 && telemetry.maxAltitude < 4900) {
    throw new ValidationError('Telemetry altitude below Level 1 minimum threshold');
  }
  if (mission.id === 2 && telemetry.maxAltitude < 49000) {
    throw new ValidationError('Telemetry altitude below Level 2 minimum threshold');
  }

  const fuelEfficiency = Math.max(0, Math.min(100, Math.round(telemetry.remainingFuelPct || 0)));
  const stabilityScore = Math.max(0, Math.min(100, Math.round(telemetry.integrityPct || 100)));
  const landingPrecision = telemetry.landingVelocity !== undefined
    ? Math.max(0, Math.round(100 - telemetry.landingVelocity * 6))
    : 85;
  const timeFactor = Math.max(0.65, Math.min(1.25, 1.2 - (telemetry.durationSec || 60) / 400));

  const score = Math.round((mission.baseScore + fuelEfficiency * 6 + stabilityScore * 4 + landingPrecision * 3) * timeFactor);
  const credits = Math.round(mission.baseCredits + fuelEfficiency * 5 + stabilityScore * 2);
  return { score, credits, fuelEfficiency };
}

export async function recordMissionCompletion(playerId, { missionId, telemetrySummary }, io = null) {
  const mission = MISSION_CATALOG.find((m) => m.id === missionId);
  if (!mission) throw new NotFoundError('Mission not found');

  const progress = await PlayerProgress.findOne({ playerId });
  if (!progress) throw new NotFoundError('Player progress not found');

  if (missionId <= 5 && missionId > progress.unlockedMission) {
    throw new ValidationError('Mission is currently locked for this engineer');
  }

  const rewards = computeServerRewards(mission, telemetrySummary);

  await Mission.create({
    missionId: mission.id,
    missionName: mission.name,
    playerId,
    status: telemetrySummary.success ? 'completed' : 'failed',
    score: rewards.score,
    creditsAwarded: rewards.credits,
    fuelEfficiency: rewards.fuelEfficiency,
    maxAltitude: telemetrySummary.maxAltitude,
    flightStats: telemetrySummary
  });

  const completedSet = new Set(progress.completedMissions);
  if (telemetrySummary.success) {
    completedSet.add(mission.id);
    if (mission.id < 5 && progress.unlockedMission <= mission.id) {
      progress.unlockedMission = mission.id + 1;
    }
  }

  progress.completedMissions = Array.from(completedSet);
  progress.credits += rewards.credits;
  progress.totalScore += rewards.score;
  progress.totalMissions += 1;
  if (telemetrySummary.success) progress.successfulMissions += 1;
  else progress.failedLaunches += 1;
  progress.highestAltitude = Math.max(progress.highestAltitude, telemetrySummary.maxAltitude || 0);
  progress.level = Math.max(progress.level, completedSet.size + 1);
  await progress.save();

  const user = await User.findById(playerId).select('username').lean();
  await Leaderboard.findOneAndUpdate(
    { playerId },
    {
      $set: {
        username: user?.username || 'Engineer',
        totalScore: progress.totalScore,
        completedMissions: completedSet.size,
        bestAchievements: progress.achievements,
        updatedAt: new Date()
      }
    },
    { upsert: true, new: true }
  );

  if (io) {
    const top = await Leaderboard.find().sort({ totalScore: -1, completedMissions: -1 }).limit(15).lean();
    io.emit('leaderboard:update', top);
  }

  return { progress, rewards };
}

export async function purchaseUpgrade(playerId, upgradeId) {
  const upgrade = UPGRADES_CATALOG.find((u) => u.id === upgradeId);
  if (!upgrade) throw new NotFoundError('Upgrade not found');

  const progress = await PlayerProgress.findOne({ playerId });
  if (!progress) throw new NotFoundError('Player progress not found');

  const currentLvl = progress.upgrades[upgradeId] || 0;
  if (currentLvl >= upgrade.maxLevel) {
    throw new ValidationError('Upgrade already at maximum level');
  }

  const cost = upgrade.getCost(currentLvl);
  if (progress.credits < cost) {
    throw new ValidationError('Insufficient credits for upgrade');
  }

  progress.credits -= cost;
  progress.upgrades[upgradeId] = currentLvl + 1;
  await progress.save();
  return { progress, cost, newLevel: currentLvl + 1 };
}

export async function listRockets(playerId) {
  return RocketConfiguration.find({ playerId }).sort({ updatedAt: -1 }).limit(25).lean();
}

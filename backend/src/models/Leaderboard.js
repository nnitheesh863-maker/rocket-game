import mongoose from 'mongoose';

const leaderboardSchema = new mongoose.Schema({
  playerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  username: { type: String, required: true },
  totalScore: { type: Number, default: 0 },
  completedMissions: { type: Number, default: 0 },
  bestAchievements: { type: [String], default: [] },
  updatedAt: { type: Date, default: Date.now }
});

leaderboardSchema.index({ totalScore: -1, completedMissions: -1 });

export const Leaderboard = mongoose.model('Leaderboard', leaderboardSchema);

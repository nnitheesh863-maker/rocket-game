import mongoose from 'mongoose';

const missionSchema = new mongoose.Schema({
  missionId: { type: Number, required: true },
  missionName: { type: String, required: true },
  playerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['completed', 'failed'], required: true },
  score: { type: Number, required: true, min: 0 },
  creditsAwarded: { type: Number, default: 0 },
  fuelEfficiency: { type: Number, default: 0 },
  maxAltitude: { type: Number, default: 0 },
  flightStats: { type: mongoose.Schema.Types.Mixed, default: {} },
  completedAt: { type: Date, default: Date.now }
});

missionSchema.index({ playerId: 1, completedAt: -1 });

export const Mission = mongoose.model('Mission', missionSchema);

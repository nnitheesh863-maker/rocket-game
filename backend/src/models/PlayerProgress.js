import mongoose from 'mongoose';

const playerProgressSchema = new mongoose.Schema({
  playerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  level: { type: Number, default: 1 },
  unlockedMission: { type: Number, default: 1 },
  completedMissions: { type: [Number], default: [] },
  credits: { type: Number, default: 1500, min: 0 },
  totalScore: { type: Number, default: 0, min: 0 },
  totalMissions: { type: Number, default: 0 },
  successfulMissions: { type: Number, default: 0 },
  failedLaunches: { type: Number, default: 0 },
  highestAltitude: { type: Number, default: 0 },
  longestDistance: { type: Number, default: 0 },
  upgrades: {
    engine_efficiency: { type: Number, default: 0 },
    cryo_tanks: { type: Number, default: 0 },
    composite_airframe: { type: Number, default: 0 },
    thermal_coatings: { type: Number, default: 0 },
    avionics_pid: { type: Number, default: 0 }
  },
  achievements: { type: [String], default: [] }
}, { timestamps: true });

export const PlayerProgress = mongoose.model('PlayerProgress', playerProgressSchema);

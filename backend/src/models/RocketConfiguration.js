import mongoose from 'mongoose';

const rocketConfigSchema = new mongoose.Schema({
  playerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true, maxlength: 60 },
  components: { type: mongoose.Schema.Types.Mixed, required: true },
  fuelCapacity: { type: Number, default: 0 },
  engineConfig: { type: mongoose.Schema.Types.Mixed, default: {} },
  calculatedSpecs: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });

rocketConfigSchema.index({ playerId: 1, updatedAt: -1 });

export const RocketConfiguration = mongoose.model('RocketConfiguration', rocketConfigSchema);

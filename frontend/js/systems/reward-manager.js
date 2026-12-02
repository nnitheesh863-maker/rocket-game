export function computeMissionRewards(mission, telemetry) {
  if (!telemetry.success) {
    return {
      score: Math.round(Math.min(180, (telemetry.maxAltitude || 0) / 150)),
      credits: 100,
      fuelEfficiency: 0,
      breakdown: {
        completion: 0,
        fuelBonus: 0,
        stabilityBonus: 0,
        precisionBonus: 0
      }
    };
  }

  const baseScore = mission.baseScore || 1000;
  const baseCredits = mission.baseCredits || 500;

  const fuelEfficiency = Math.max(0, Math.min(100, Math.round(telemetry.remainingFuelPct || 0)));
  const stabilityScore = Math.max(0, Math.min(100, Math.round(telemetry.integrityPct || 100)));
  const landingPrecision = telemetry.landingVelocity !== undefined
    ? Math.max(0, Math.round(100 - telemetry.landingVelocity * 6))
    : 85;

  const timeFactor = Math.max(0.65, Math.min(1.25, 1.2 - (telemetry.durationSec || 60) / 400));

  const completionPts = baseScore;
  const fuelPts = Math.round(fuelEfficiency * 6);
  const stabilityPts = Math.round(stabilityScore * 4);
  const precisionPts = Math.round(landingPrecision * 3);

  const totalScore = Math.round((completionPts + fuelPts + stabilityPts + precisionPts) * timeFactor);
  const totalCredits = Math.round(baseCredits + fuelEfficiency * 5 + stabilityScore * 2);

  return {
    score: totalScore,
    credits: totalCredits,
    fuelEfficiency,
    breakdown: {
      completion: completionPts,
      fuelBonus: fuelPts,
      stabilityBonus: stabilityPts,
      precisionBonus: precisionPts
    }
  };
}

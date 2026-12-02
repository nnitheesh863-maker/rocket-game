export function evaluateParachuteDeployment({
  hasParachute,
  alreadyDeployed,
  altitudeMeters,
  dynamicPressure,
  bodyId
}) {
  if (!hasParachute) {
    return { ok: false, reason: 'No parachute equipped on vehicle' };
  }
  if (alreadyDeployed) {
    return { ok: false, reason: 'Parachute already deployed' };
  }
  if (bodyId === 'moon') {
    return { ok: false, reason: 'Cannot deploy parachute in lunar vacuum' };
  }
  if (altitudeMeters > 18000) {
    return { ok: false, reason: 'Too high for parachute deployment (< 18 km required)' };
  }
  if (dynamicPressure > 24000) {
    return { ok: false, reason: 'Dynamic pressure too high (> 24 kPa) — slow down first' };
  }
  return { ok: true };
}

export function evaluateSurfaceContact({
  altitudeMeters,
  verticalVelocity,
  horizontalSpeed,
  tiltDeg,
  legsDeployed,
  maxLegLandingVel
}) {
  if (altitudeMeters > 0.15) {
    return { contacted: false };
  }

  const impactSpeed = Math.hypot(verticalVelocity, horizontalSpeed);
  const safeLimit = legsDeployed ? maxLegLandingVel : 4.5;
  const upright = tiltDeg <= 18;

  if (impactSpeed <= safeLimit && upright) {
    return {
      contacted: true,
      crashed: false,
      impactSpeed
    };
  }

  return {
    contacted: true,
    crashed: true,
    impactSpeed,
    reason: !upright
      ? `Excessive tilt on touchdown (${tiltDeg.toFixed(1)}°)`
      : `Hard impact at ${impactSpeed.toFixed(1)} m/s (limit ${safeLimit.toFixed(1)} m/s)`
  };
}

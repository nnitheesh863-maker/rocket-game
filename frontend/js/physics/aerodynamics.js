import { getBody } from './gravity.js';

export function computeAtmosphericDensity(altitudeMeters, bodyId = 'earth') {
  const body = getBody(bodyId);
  if (body.surfaceDensity <= 0 || altitudeMeters > body.atmosphereLimit) return 0;
  const h = Math.max(0, altitudeMeters);
  if (bodyId === 'earth') {
    // Layered scale-height approximation for Earth troposphere -> thermosphere
    const scale = h < 11000 ? 8500 : h < 50000 ? 7200 : 9200;
    return body.surfaceDensity * Math.exp(-h / scale);
  }
  return body.surfaceDensity * Math.exp(-h / body.scaleHeight);
}

export function computeAmbientPressure(altitudeMeters, bodyId = 'earth') {
  const body = getBody(bodyId);
  if (body.surfacePressure <= 0 || altitudeMeters > body.atmosphereLimit) return 0;
  const ratio = computeAtmosphericDensity(altitudeMeters, bodyId) / body.surfaceDensity;
  return body.surfacePressure * ratio;
}

export function computeWindVelocity(altitudeMeters, timeSec, bodyId = 'earth') {
  if (bodyId === 'moon' || altitudeMeters < 120 || altitudeMeters > 45000) {
    return { x: 0, y: 0, z: 0 };
  }
  // Smooth altitude-varying wind shear (m/s)
  const band = Math.sin(altitudeMeters * 0.0004) * 6.5;
  const gust = Math.cos(timeSec * 0.35 + altitudeMeters * 0.0002) * 3.0;
  return {
    x: band + gust,
    y: 0,
    z: Math.sin(timeSec * 0.22) * 2.5
  };
}

/**
 * Computes aerodynamic drag vector D = -0.5 * rho * |v_rel| * v_rel * (Cd * A)
 * and dynamic pressure Q = 0.5 * rho * |v_rel|^2
 */
export function computeAerodynamics({
  velocity,
  altitudeMeters,
  timeSec,
  bodyId = 'earth',
  dragCd = 0.25,
  dragArea = 3.2,
  chuteCdArea = 0
}) {
  const rho = computeAtmosphericDensity(altitudeMeters, bodyId);
  const pressure = computeAmbientPressure(altitudeMeters, bodyId);
  if (rho <= 0) {
    return {
      density: 0,
      pressure: 0,
      dynamicPressure: 0,
      dragMagnitude: 0,
      dragForce: { x: 0, y: 0, z: 0 }
    };
  }

  const wind = computeWindVelocity(altitudeMeters, timeSec, bodyId);
  const relVx = velocity.x - wind.x;
  const relVy = velocity.y - wind.y;
  const relVz = velocity.z - wind.z;
  const speedSq = relVx * relVx + relVy * relVy + relVz * relVz;
  const speed = Math.sqrt(speedSq);

  const dynamicPressure = 0.5 * rho * speedSq;
  const totalCdA = dragCd * dragArea + chuteCdArea;
  const dragMagnitude = dynamicPressure * totalCdA;

  if (speed < 1e-5) {
    return {
      density: rho,
      pressure,
      dynamicPressure,
      dragMagnitude: 0,
      dragForce: { x: 0, y: 0, z: 0 }
    };
  }

  const invSpeed = 1 / speed;
  return {
    density: rho,
    pressure,
    dynamicPressure,
    dragMagnitude,
    dragForce: {
      x: -dragMagnitude * relVx * invSpeed,
      y: -dragMagnitude * relVy * invSpeed,
      z: -dragMagnitude * relVz * invSpeed
    }
  };
}

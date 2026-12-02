export const G0 = 9.80665;

export const CELESTIAL_BODIES = {
  earth: {
    id: 'earth',
    name: 'Earth',
    radius: 6371000, // m
    mu: 3.986004418e14, // m^3 / s^2
    surfaceDensity: 1.225, // kg / m^3
    surfacePressure: 101325, // Pa
    scaleHeight: 8500, // m
    atmosphereLimit: 140000 // m
  },
  moon: {
    id: 'moon',
    name: 'Moon',
    radius: 1737400,
    mu: 4.9048695e12,
    surfaceDensity: 0,
    surfacePressure: 0,
    scaleHeight: 1,
    atmosphereLimit: 0
  },
  mars: {
    id: 'mars',
    name: 'Mars',
    radius: 3389500,
    mu: 4.282837e13,
    surfaceDensity: 0.020,
    surfacePressure: 610,
    scaleHeight: 11100,
    atmosphereLimit: 110000
  }
};

export function getBody(bodyId = 'earth') {
  return CELESTIAL_BODIES[bodyId] || CELESTIAL_BODIES.earth;
}

/**
 * Local gravitational acceleration g = GM / (R + h)^2
 */
export function computeGravity(altitudeMeters, bodyId = 'earth') {
  const body = getBody(bodyId);
  const r = body.radius + Math.max(0, altitudeMeters);
  return body.mu / (r * r);
}

/**
 * Engine nozzle & heat shield thermal simulation in Kelvin (displayed in °C).
 * Includes regenerative propellant cooling while fuel is flowing.
 */
export function updateThermalSystem({
  engineTempK,
  shieldTempK,
  engineIgnited,
  throttle,
  hasFuel,
  atmosphericDensity,
  speed,
  maxEngineTempK,
  maxShieldTempK,
  dt
}) {
  const ambientK = 293.15; // 20 °C baseline

  // Engine heating scales with throttle^1.9; regenerative propellant + air + radiation cool it
  const activeBurn = engineIgnited && hasFuel;
  const heatPower = activeBurn ? Math.pow(Math.max(0.05, throttle), 1.9) * 145 : 0;
  const regenCool = activeBurn ? 0.105 * (engineTempK - ambientK) : 0;
  const airflowCool = (0.02 + atmosphericDensity * 0.12) * (engineTempK - ambientK);
  const radCool = 0.02 * (engineTempK - ambientK);
  const nextEngineK = Math.max(ambientK, engineTempK + (heatPower - regenCool - airflowCool - radCool) * dt);

  // Aerothermal entry heating proportional to rho * v^3
  const aeroHeatFlux = atmosphericDensity * Math.pow(speed, 3) * 0.000018;
  const shieldCool = 0.14 * (shieldTempK - ambientK);
  const nextShieldK = Math.max(ambientK, shieldTempK + (aeroHeatFlux - shieldCool) * dt);

  return {
    engineTempK: nextEngineK,
    engineTempC: nextEngineK - 273.15,
    shieldTempK: nextShieldK,
    shieldTempC: nextShieldK - 273.15,
    engineOverheat: nextEngineK > maxEngineTempK,
    shieldOverheat: nextShieldK > maxShieldTempK,
    engineTempRatio: (nextEngineK - ambientK) / Math.max(1, maxEngineTempK - ambientK)
  };
}

import { G0 } from './gravity.js';

export function consumeFuel(stageState, rocketSpecs, throttle, ambientPressure, dt) {
  let consumedTotal = 0;

  if (stageState.currentStage === 0) {
    const effThrottle = Math.max(0.05, Math.min(1, throttle));
    const atmRatio = Math.max(0, Math.min(1, ambientPressure / 101325));

    if (stageState.coreFuel > 0) {
      const isp = (stageState.coreIspVac || 310) - atmRatio * ((stageState.coreIspVac || 310) - (stageState.coreIspSL || 275));
      const coreT = (rocketSpecs.mainThrust || 0) * effThrottle * (isp / (stageState.coreIspSL || 275));
      const burn = Math.min(stageState.coreFuel, (coreT / (isp * G0)) * dt);
      stageState.coreFuel -= burn;
      consumedTotal += burn;
    }

    if (stageState.srbFuel > 0 && rocketSpecs.srbThrust > 0) {
      const srbIsp = 248 + (1 - atmRatio) * 24;
      const burn = Math.min(stageState.srbFuel, (rocketSpecs.srbThrust / (srbIsp * G0)) * dt);
      stageState.srbFuel -= burn;
      consumedTotal += burn;
    }

    if (stageState.lrbFuel > 0 && rocketSpecs.lrbThrust > 0) {
      const lrbIsp = 295 + (1 - atmRatio) * 32;
      const burn = Math.min(stageState.lrbFuel, ((rocketSpecs.lrbThrust * effThrottle) / (lrbIsp * G0)) * dt);
      stageState.lrbFuel -= burn;
      consumedTotal += burn;
    }
  } else if (stageState.upperFuel > 0) {
    const effThrottle = Math.max(0.02, Math.min(1, throttle));
    const isp = stageState.upperIsp || 340;
    const upperT = (rocketSpecs.upperThrust || 75000) * effThrottle;
    const burn = Math.min(stageState.upperFuel, (upperT / (isp * G0)) * dt);
    stageState.upperFuel -= burn;
    consumedTotal += burn;
  }

  return consumedTotal;
}

export function getFuelSummary(stageState) {
  const activeFuel = stageState.currentStage === 0
    ? stageState.coreFuel + stageState.srbFuel + stageState.lrbFuel
    : stageState.upperFuel;
  const activeMax = stageState.currentStage === 0
    ? stageState.initialCoreFuel + stageState.initialSrbFuel + stageState.initialLrbFuel
    : stageState.initialUpperFuel;

  const totalRemaining = stageState.coreFuel + stageState.srbFuel + stageState.lrbFuel + stageState.upperFuel;
  const totalInitial = Math.max(1, stageState.initialTotalFuel);

  return {
    activeFuelKg: activeFuel,
    activeFuelPct: activeMax > 0 ? (activeFuel / activeMax) * 100 : 0,
    totalRemainingKg: totalRemaining,
    totalRemainingPct: (totalRemaining / totalInitial) * 100
  };
}

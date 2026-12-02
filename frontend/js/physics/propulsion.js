import { G0, getBody } from './gravity.js';

/**
 * Computes effective Isp and thrust in Newtons at current ambient pressure,
 * plus propellant mass flow rate in kg/s.
 */
export function computePropulsion({
  engineIgnited,
  throttle,
  ambientPressure,
  bodyId = 'earth',
  stageState,
  rocketSpecs
}) {
  if (!engineIgnited) {
    return {
      thrustNewtons: 0,
      massFlowKgPerSec: 0,
      effectiveIsp: 0
    };
  }

  const body = getBody(bodyId);
  const seaLevelP = body.surfacePressure || 101325;
  const atmRatio = Math.max(0, Math.min(1, ambientPressure / seaLevelP));

  let totalThrust = 0;
  let totalMassFlow = 0;
  let weightedIsp = 0;

  if (stageState.currentStage === 0) {
    // Stage 1: Core main engine + active solid/liquid boosters
    const effThrottle = Math.max(0.05, Math.min(1, throttle));
    if (stageState.coreFuel > 0) {
      const isp = (stageState.coreIspVac || 310) - atmRatio * ((stageState.coreIspVac || 310) - (stageState.coreIspSL || 275));
      const coreT = (rocketSpecs.mainThrust || 0) * effThrottle * (isp / (stageState.coreIspSL || 275));
      const coreFlow = coreT / (isp * G0);
      totalThrust += coreT;
      totalMassFlow += coreFlow;
      weightedIsp = isp;
    }

    // Solid Rocket Boosters always burn at 100% once ignited until depleted
    if (stageState.srbFuel > 0 && rocketSpecs.srbThrust > 0) {
      const srbIsp = 248 + (1 - atmRatio) * 24;
      const srbT = rocketSpecs.srbThrust;
      totalThrust += srbT;
      totalMassFlow += srbT / (srbIsp * G0);
    }

    // Liquid Rocket Boosters throttle with core
    if (stageState.lrbFuel > 0 && rocketSpecs.lrbThrust > 0) {
      const lrbIsp = 295 + (1 - atmRatio) * 32;
      const lrbT = rocketSpecs.lrbThrust * effThrottle;
      totalThrust += lrbT;
      totalMassFlow += lrbT / (lrbIsp * G0);
    }
  } else {
    // Upper stage engine
    const effThrottle = Math.max(0.02, Math.min(1, throttle));
    if (stageState.upperFuel > 0) {
      const isp = stageState.upperIsp || 340;
      const upperT = (rocketSpecs.upperThrust || 75000) * effThrottle;
      totalThrust += upperT;
      totalMassFlow += upperT / (isp * G0);
      weightedIsp = isp;
    }
  }

  return {
    thrustNewtons: totalThrust,
    massFlowKgPerSec: totalMassFlow,
    effectiveIsp: weightedIsp
  };
}

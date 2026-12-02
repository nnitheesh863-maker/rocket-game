export function createStageState(rocketConfig, rocketSpecs) {
  const coreFuel = rocketSpecs.coreFuel || 0;
  const srbFuel = rocketSpecs.srbFuel || 0;
  const lrbFuel = rocketSpecs.lrbFuel || 0;
  const upperFuel = rocketSpecs.upperFuel || 0;

  const totalDry = Math.max(300, rocketSpecs.totalDryMass || 1000);
  const stage1Dry = upperFuel > 0 ? totalDry * 0.56 : totalDry;
  const stage2Dry = upperFuel > 0 ? totalDry * 0.44 : 0;

  return {
    currentStage: 0,
    totalStages: upperFuel > 0 ? 2 : 1,
    hasSeparated: false,
    stage1DryMass: stage1Dry,
    stage2DryMass: stage2Dry,
    coreFuel,
    srbFuel,
    lrbFuel,
    upperFuel,
    initialCoreFuel: coreFuel,
    initialSrbFuel: srbFuel,
    initialLrbFuel: lrbFuel,
    initialUpperFuel: upperFuel,
    initialTotalFuel: Math.max(1, coreFuel + srbFuel + lrbFuel + upperFuel),
    coreIspSL: rocketConfig.mainEngine?.ispSL || 275,
    coreIspVac: rocketConfig.mainEngine?.ispVac || 310,
    upperIsp: rocketConfig.rocketBody?.upperIsp || 340
  };
}

export function performStageSeparation(stageState) {
  if (stageState.currentStage >= stageState.totalStages - 1) {
    return { separated: false, reason: 'No upper stage remaining' };
  }
  stageState.currentStage += 1;
  stageState.hasSeparated = true;
  // Drop remaining Stage 1 propellants with the jettisoned booster
  stageState.coreFuel = 0;
  stageState.srbFuel = 0;
  stageState.lrbFuel = 0;
  return { separated: true, newStage: stageState.currentStage };
}

export function computeCurrentMass(stageState) {
  if (stageState.currentStage === 0) {
    return (
      stageState.stage1DryMass +
      stageState.stage2DryMass +
      stageState.coreFuel +
      stageState.srbFuel +
      stageState.lrbFuel +
      stageState.upperFuel
    );
  }
  return stageState.stage2DryMass + stageState.upperFuel;
}

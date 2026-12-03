export const COMPONENT_CATALOG = {
  noseCone: [
    { id: 'nc-standard', name: 'Conical Fairing Mk-I', slot: 'noseCone', dryMass: 180, dragCd: 0.24, maxTemp: 1350, cost: 200, unlockLevel: 1, desc: 'Standard aluminum-lithium aerodynamic nose cone.' },
    { id: 'nc-ogive', name: 'Tangent Ogive Shroud', slot: 'noseCone', dryMass: 220, dragCd: 0.16, maxTemp: 1650, cost: 450, unlockLevel: 2, desc: 'Low-wave-drag supersonic nose cone for high-Q ascent.' },
    { id: 'nc-composite', name: 'Carbon Composite Fairing', slot: 'noseCone', dryMass: 145, dragCd: 0.13, maxTemp: 2100, cost: 850, unlockLevel: 3, desc: 'Lightweight orbital fairing rated for interplanetary departure.' }
  ],
  rocketBody: [
    { id: 'rb-light', name: 'Al-2195 Monocoque Hull', slot: 'rocketBody', dryMass: 650, maxStressPa: 48000, upperFuelCap: 1600, upperDryMass: 240, upperThrust: 58000, upperIsp: 315, dragArea: 3.1, cost: 350, unlockLevel: 1, desc: 'Lightweight upper airframe and orbital maneuvering stage.' },
    { id: 'rb-reinforced', name: 'Isogrid Reinforced Stage', slot: 'rocketBody', dryMass: 880, maxStressPa: 82000, upperFuelCap: 3400, upperDryMass: 360, upperThrust: 96000, upperIsp: 342, dragArea: 3.3, cost: 720, unlockLevel: 2, desc: 'High-Max-Q airframe with second-stage vacuum propulsion.' },
    { id: 'rb-cryo', name: 'Cryo-Transfer Interstage', slot: 'rocketBody', dryMass: 1050, maxStressPa: 105000, upperFuelCap: 6800, upperDryMass: 450, upperThrust: 135000, upperIsp: 378, dragArea: 3.4, cost: 1350, unlockLevel: 3, desc: 'Deep-space hydrolox upper stage for orbital/lunar/Mars burns.' }
  ],
  fuelTank: [
    { id: 'ft-kero-s', name: 'RP-1/LOX Core Tank S', slot: 'fuelTank', dryMass: 420, fuelCapacity: 3800, fuelType: 'RP-1/LOX', structuralStrength: 55000, cost: 300, unlockLevel: 1, desc: 'Compact kerosene/liquid oxygen core tank for suborbital flights.' },
    { id: 'ft-kero-m', name: 'RP-1/LOX Extended Tank M', slot: 'fuelTank', dryMass: 760, fuelCapacity: 9200, fuelType: 'RP-1/LOX', structuralStrength: 78000, cost: 650, unlockLevel: 2, desc: 'High-capacity first-stage tank for atmospheric and orbital ascent.' },
    { id: 'ft-methalox', name: 'Methalox Heavy Core L', slot: 'fuelTank', dryMass: 1120, fuelCapacity: 16800, fuelType: 'CH4/LOX', structuralStrength: 102000, cost: 1200, unlockLevel: 3, desc: 'Subcooled methane/LOX heavy tank for orbital and deep-space missions.' },
    { id: 'ft-titan', name: 'Interplanetary Cryo Tank XL', slot: 'fuelTank', dryMass: 1580, fuelCapacity: 25500, fuelType: 'LH2/LOX', structuralStrength: 120000, cost: 1900, unlockLevel: 4, desc: 'Ultra-high-capacity cryogenic tank for Lunar & Mars trajectories.' }
  ],
  mainEngine: [
    { id: 'eng-kestrel', name: 'Kestrel-1 Gas Generator', slot: 'mainEngine', dryMass: 380, maxThrust: 115000, ispSL: 268, ispVac: 305, maxTemp: 1180, nozzles: 1, gimbalRange: 5, cost: 400, unlockLevel: 1, desc: 'Reliable single-bell kerolox booster engine.' },
    { id: 'eng-meridian', name: 'Meridian-3 Cluster', slot: 'mainEngine', dryMass: 690, maxThrust: 265000, ispSL: 286, ispVac: 324, maxTemp: 1320, nozzles: 3, gimbalRange: 7, cost: 850, unlockLevel: 2, desc: 'Triple-nozzle cluster delivering high thrust-to-weight.' },
    { id: 'eng-helios', name: 'Helios Staged-Combustion', slot: 'mainEngine', dryMass: 980, maxThrust: 440000, ispSL: 312, ispVac: 356, maxTemp: 1480, nozzles: 3, gimbalRange: 8, cost: 1550, unlockLevel: 3, desc: 'Full-flow staged combustion cluster for heavy orbital lift.' },
    { id: 'eng-vanguard', name: 'Vanguard-5 Deep-Space', slot: 'mainEngine', dryMass: 1280, maxThrust: 660000, ispSL: 325, ispVac: 378, maxTemp: 1620, nozzles: 5, gimbalRange: 9, cost: 2400, unlockLevel: 4, desc: 'Five-bell heavy lift assembly engineered for Lunar & Mars launch.' }
  ],
  solidBoosters: [
    { id: 'srb-none', name: 'No Solid Boosters', slot: 'solidBoosters', dryMass: 0, fuelCapacity: 0, maxThrust: 0, ispSL: 240, cost: 0, unlockLevel: 1, desc: 'Clean core configuration without strap-on SRBs.' },
    { id: 'srb-twin', name: 'Twin APCP Solid Boosters', slot: 'solidBoosters', dryMass: 520, fuelCapacity: 2600, maxThrust: 130000, ispSL: 248, burnTime: 45, cost: 450, unlockLevel: 2, desc: 'High initial liftoff thrust; burns at fixed 100% throttle.' }
  ],
  liquidBoosters: [
    { id: 'lrb-none', name: 'No Liquid Boosters', slot: 'liquidBoosters', dryMass: 0, fuelCapacity: 0, maxThrust: 0, ispSL: 280, cost: 0, unlockLevel: 1, desc: 'Standard single-core launch configuration.' },
    { id: 'lrb-heavy', name: 'Twin Throttleable LRBs', slot: 'liquidBoosters', dryMass: 840, fuelCapacity: 6200, maxThrust: 210000, ispSL: 295, cost: 1100, unlockLevel: 3, desc: 'Throttleable strap-on liquid cores for heavy orbital payloads.' }
  ],
  stabilizers: [
    { id: 'stab-none', name: 'No Aero Fins', slot: 'stabilizers', dryMass: 0, stabilityBonus: 0, dragAdd: 0, cost: 0, unlockLevel: 1, desc: 'Relies purely on engine gimbal.' },
    { id: 'stab-delta', name: '4x Titanium Delta Fins', slot: 'stabilizers', dryMass: 110, stabilityBonus: 28, dragAdd: 0.03, cost: 180, unlockLevel: 1, desc: 'Passive aerodynamic weathercock stability during atmospheric ascent.' },
    { id: 'stab-grid', name: 'Active Grid Stabilizers', slot: 'stabilizers', dryMass: 150, stabilityBonus: 42, dragAdd: 0.02, cost: 480, unlockLevel: 3, desc: 'High-authority control fins effective during ascent and entry.' }
  ],
  landingLegs: [
    { id: 'legs-none', name: 'No Landing Legs', slot: 'landingLegs', dryMass: 0, maxLandingVel: 4, cost: 0, unlockLevel: 1, desc: 'Expendable flight profile.' },
    { id: 'legs-carbon', name: '4x Telescoping Carbon Struts', slot: 'landingLegs', dryMass: 190, maxLandingVel: 11.5, cost: 380, unlockLevel: 1, desc: 'Crush-core shock absorbers for upright powered touchdown.' }
  ],
  parachutes: [
    { id: 'para-none', name: 'No Parachute System', slot: 'parachutes', dryMass: 0, chuteCdArea: 0, cost: 0, unlockLevel: 1, desc: 'Ballistic or purely propulsive recovery.' },
    { id: 'para-drogue', name: 'Supersonic Drogue + Main Ring', slot: 'parachutes', dryMass: 130, chuteCdArea: 145, cost: 260, unlockLevel: 1, desc: 'Slows atmospheric descent safely on Earth and Mars.' }
  ],
  heatShield: [
    { id: 'hs-none', name: 'No Thermal Shield', slot: 'heatShield', dryMass: 0, thermalRating: 1100, cost: 0, unlockLevel: 1, desc: 'Not rated for orbital or Mars atmospheric entry.' },
    { id: 'hs-pica', name: 'PICA-X Ablative Shield', slot: 'heatShield', dryMass: 280, thermalRating: 3200, cost: 540, unlockLevel: 2, desc: 'Phenolic-impregnated carbon ablator for high-speed reentry.' }
  ],
  payload: [
    { id: 'pay-telemetry', name: 'Sounding Telemetry Pod', slot: 'payload', dryMass: 180, type: 'probe', cost: 100, unlockLevel: 1, desc: 'Atmospheric pressure & telemetry package.' },
    { id: 'pay-sat', name: 'LEO Comms Satellite (420 kg)', slot: 'payload', dryMass: 420, type: 'satellite', cost: 450, unlockLevel: 3, desc: 'Deployable orbital relay satellite for Level 3+.' },
    { id: 'pay-rover', name: 'Mars Pathfinder Rover (680 kg)', slot: 'payload', dryMass: 680, type: 'rover', cost: 900, unlockLevel: 4, desc: 'Autonomous surface exploration rover with sample suite.' }
  ],
  guidanceModule: [
    { id: 'guid-basic', name: 'IMU Inertial Ring Mk-I', slot: 'guidanceModule', dryMass: 90, controlAuthority: 1.0, stabilityBonus: 18, cost: 160, unlockLevel: 1, desc: 'Basic 3-axis gyroscope and flight computer.' },
    { id: 'guid-orbital', name: 'Star-Tracker Avionics Mk-II', slot: 'guidanceModule', dryMass: 115, controlAuthority: 1.35, stabilityBonus: 32, cost: 520, unlockLevel: 3, desc: 'Precision orbital attitude hold and prograde tracking.' },
    { id: 'guid-deep', name: 'Autonomous Interplanetary Core', slot: 'guidanceModule', dryMass: 135, controlAuthority: 1.65, stabilityBonus: 45, cost: 980, unlockLevel: 4, desc: 'Deep-space navigation, entry guidance, and powered landing PID.' }
  ]
};

export const SLOT_LABELS = {
  mainEngine: 'Main Engine',
  fuelTank: 'Core Fuel Tank',
  rocketBody: 'Upper Stage',
  noseCone: 'Nose Cone',
  solidBoosters: 'Solid Boosters',
  liquidBoosters: 'Liquid Boosters',
  stabilizers: 'Stabilizers',
  guidanceModule: 'Guidance Module',
  payload: 'Payload Bay',
  heatShield: 'Heat Shield',
  parachutes: 'Parachutes',
  landingLegs: 'Landing Legs'
};

export function createDefaultRocketConfig(missionId = 1) {
  const base = {
    name: 'Ares-I Prototype',
    noseCone: COMPONENT_CATALOG.noseCone[0],
    rocketBody: COMPONENT_CATALOG.rocketBody[0],
    fuelTank: COMPONENT_CATALOG.fuelTank[0],
    mainEngine: COMPONENT_CATALOG.mainEngine[0],
    solidBoosters: COMPONENT_CATALOG.solidBoosters[0],
    liquidBoosters: COMPONENT_CATALOG.liquidBoosters[0],
    stabilizers: COMPONENT_CATALOG.stabilizers[1],
    landingLegs: COMPONENT_CATALOG.landingLegs[1],
    parachutes: COMPONENT_CATALOG.parachutes[1],
    heatShield: COMPONENT_CATALOG.heatShield[0],
    payload: COMPONENT_CATALOG.payload[0],
    guidanceModule: COMPONENT_CATALOG.guidanceModule[0]
  };

  if (missionId === 2) {
    base.name = 'Stratos-II Dual Stage';
    base.noseCone = COMPONENT_CATALOG.noseCone[1];
    base.rocketBody = COMPONENT_CATALOG.rocketBody[1];
    base.fuelTank = COMPONENT_CATALOG.fuelTank[1];
    base.mainEngine = COMPONENT_CATALOG.mainEngine[1];
    base.heatShield = COMPONENT_CATALOG.heatShield[1];
  } else if (missionId === 3) {
    base.name = 'Orbital-III Carrier';
    base.noseCone = COMPONENT_CATALOG.noseCone[2];
    base.rocketBody = COMPONENT_CATALOG.rocketBody[2];
    base.fuelTank = COMPONENT_CATALOG.fuelTank[2];
    base.mainEngine = COMPONENT_CATALOG.mainEngine[2];
    base.solidBoosters = COMPONENT_CATALOG.solidBoosters[1];
    base.payload = COMPONENT_CATALOG.payload[1];
    base.guidanceModule = COMPONENT_CATALOG.guidanceModule[1];
    base.heatShield = COMPONENT_CATALOG.heatShield[1];
  } else if (missionId === 4) {
    base.name = 'Selene-IV Lunar Transfer';
    base.noseCone = COMPONENT_CATALOG.noseCone[2];
    base.rocketBody = COMPONENT_CATALOG.rocketBody[2];
    base.fuelTank = COMPONENT_CATALOG.fuelTank[3];
    base.mainEngine = COMPONENT_CATALOG.mainEngine[3];
    base.liquidBoosters = COMPONENT_CATALOG.liquidBoosters[1];
    base.payload = COMPONENT_CATALOG.payload[1];
    base.guidanceModule = COMPONENT_CATALOG.guidanceModule[2];
    base.heatShield = COMPONENT_CATALOG.heatShield[1];
  } else if (missionId >= 5) {
    base.name = 'Valkyrie-V Mars Explorer';
    base.noseCone = COMPONENT_CATALOG.noseCone[2];
    base.rocketBody = COMPONENT_CATALOG.rocketBody[2];
    base.fuelTank = COMPONENT_CATALOG.fuelTank[3];
    base.mainEngine = COMPONENT_CATALOG.mainEngine[3];
    base.solidBoosters = COMPONENT_CATALOG.solidBoosters[1];
    base.liquidBoosters = COMPONENT_CATALOG.liquidBoosters[1];
    base.stabilizers = COMPONENT_CATALOG.stabilizers[2];
    base.payload = COMPONENT_CATALOG.payload[2];
    base.guidanceModule = COMPONENT_CATALOG.guidanceModule[2];
    base.heatShield = COMPONENT_CATALOG.heatShield[1];
    base.parachutes = COMPONENT_CATALOG.parachutes[1];
    base.landingLegs = COMPONENT_CATALOG.landingLegs[1];
  }
  return base;
}

export function calculateRocketSpecs(config, upgradeModifiers = {}) {
  const g0 = 9.80665;
  const thrustMult = upgradeModifiers.thrustMultiplier || 1;
  const tankMult = upgradeModifiers.fuelCapacityMultiplier || 1;
  const massMult = upgradeModifiers.dryMassMultiplier || 1;
  const thermalMult = upgradeModifiers.thermalMultiplier || 1;
  const guidanceMult = upgradeModifiers.guidanceMultiplier || 1;

  const slots = Object.keys(SLOT_LABELS);
  let totalDryMass = 0;
  let totalCost = 0;
  for (const slot of slots) {
    const comp = config[slot];
    if (!comp) continue;
    totalDryMass += (comp.dryMass || 0) * massMult;
    totalCost += comp.cost || 0;
  }

  const coreFuel = (config.fuelTank?.fuelCapacity || 0) * tankMult;
  const srbFuel = (config.solidBoosters?.fuelCapacity || 0) * tankMult;
  const lrbFuel = (config.liquidBoosters?.fuelCapacity || 0) * tankMult;
  const upperFuel = (config.rocketBody?.upperFuelCap || 0) * tankMult;
  const totalFuelMass = coreFuel + srbFuel + lrbFuel + upperFuel;

  const wetMass = totalDryMass + totalFuelMass;
  const mainThrust = (config.mainEngine?.maxThrust || 0) * thrustMult;
  const srbThrust = (config.solidBoosters?.maxThrust || 0) * thrustMult;
  const lrbThrust = (config.liquidBoosters?.maxThrust || 0) * thrustMult;
  const launchThrust = mainThrust + srbThrust + lrbThrust;

  const twr = wetMass > 0 ? launchThrust / (wetMass * g0) : 0;
  const maxAccel = totalDryMass > 0 ? (launchThrust / Math.max(1, totalDryMass)) - g0 : 0;

  // Two-stage Tsiolkovsky delta-V estimate
  const stage1Prop = coreFuel + srbFuel + lrbFuel;
  const stage1Isp = config.mainEngine?.ispSL || 280;
  const stage2Prop = upperFuel;
  const stage2Isp = config.rocketBody?.upperIsp || 320;
  const stage2Wet = Math.max(400, totalDryMass * 0.42 + stage2Prop);
  const stage2Dry = Math.max(300, totalDryMass * 0.42);
  const dv1 = stage1Prop > 0 ? stage1Isp * g0 * Math.log(wetMass / Math.max(1, wetMass - stage1Prop)) : 0;
  const dv2 = stage2Prop > 0 ? stage2Isp * g0 * Math.log(stage2Wet / stage2Dry) : 0;
  const totalDeltaV = dv1 + dv2;

  const stabilityBase = 35
    + (config.stabilizers?.stabilityBonus || 0)
    + (config.guidanceModule?.stabilityBonus || 0) * guidanceMult
    + (twr >= 1.25 ? 12 : -15);
  const stabilityScore = Math.max(10, Math.min(100, Math.round(stabilityBase)));

  const maxTempK = (config.mainEngine?.maxTemp || 1200) * thermalMult;
  const heatShieldK = (config.heatShield?.thermalRating || 1100) * thermalMult;
  const landingMultiplier = upgradeModifiers.landingMultiplier || 1;

  const dragCd = (config.noseCone?.dragCd || 0.28) + (config.stabilizers?.dragAdd || 0);
  const dragArea = config.rocketBody?.dragArea || 3.2;

  return {
    totalDryMass: Math.round(totalDryMass),
    totalFuelMass: Math.round(totalFuelMass),
    wetMass: Math.round(wetMass),
    coreFuel: Math.round(coreFuel),
    srbFuel: Math.round(srbFuel),
    lrbFuel: Math.round(lrbFuel),
    upperFuel: Math.round(upperFuel),
    launchThrust: Math.round(launchThrust),
    mainThrust: Math.round(mainThrust),
    srbThrust: Math.round(srbThrust),
    lrbThrust: Math.round(lrbThrust),
    upperThrust: Math.round((config.rocketBody?.upperThrust || 60000) * thrustMult),
    twr,
    maxAccel,
    totalDeltaV: Math.round(totalDeltaV),
    stabilityScore,
    maxTempK: Math.round(maxTempK),
    heatShieldK: Math.round(heatShieldK),
    landingMultiplier,
    dragCd,
    dragArea,
    totalCost,
    stageCount: upperFuel > 0 ? (srbFuel > 0 || lrbFuel > 0 ? 3 : 2) : 1
  };
}

export function validateRocketForMission(config, specs, mission) {
  const warnings = [];
  let canLaunch = true;

  if (specs.twr < 1.05) {
    warnings.push({ level: 'critical', text: `TWR ${specs.twr.toFixed(2)} is below 1.05 — rocket cannot lift off from launchpad.` });
    canLaunch = false;
  } else if (specs.twr < 1.25) {
    warnings.push({ level: 'warn', text: `Low TWR (${specs.twr.toFixed(2)}). Gravity losses will be high; add boosters or stronger engine.` });
  }

  if (specs.stabilityScore < 55) {
    warnings.push({ level: 'warn', text: `Low aerodynamic stability (${specs.stabilityScore}%). Add stabilizers or upgrade guidance.` });
  }

  const reqDv = mission?.requiredDeltaV || 600;
  if (specs.totalDeltaV < reqDv * 0.85) {
    warnings.push({ level: 'critical', text: `Estimated Δv (${specs.totalDeltaV} m/s) is insufficient for ${mission.name} (~${reqDv} m/s needed).` });
    canLaunch = false;
  } else if (specs.totalDeltaV < reqDv) {
    warnings.push({ level: 'warn', text: `Tight Δv margin (${specs.totalDeltaV} / ${reqDv} m/s). Careful throttle & gravity turn required.` });
  }

  if (mission?.id === 3 && config.payload?.type !== 'satellite' && config.payload?.type !== 'rover') {
    warnings.push({ level: 'warn', text: 'Orbital Mission expects a deployable Satellite Payload in the Payload Bay.' });
  }

  if (mission?.id === 5) {
    if (config.heatShield?.id === 'hs-none') {
      warnings.push({ level: 'critical', text: 'Mars atmospheric entry requires an Ablative Heat Shield.' });
      canLaunch = false;
    }
    if (config.parachutes?.id === 'para-none') {
      warnings.push({ level: 'warn', text: 'No parachute equipped — Mars descent will require high powered-landing Δv.' });
    }
    if (config.landingLegs?.id === 'legs-none') {
      warnings.push({ level: 'critical', text: 'Mars rover landing requires deployable Landing Legs.' });
      canLaunch = false;
    }
  }

  if (warnings.length === 0) {
    warnings.push({ level: 'ok', text: 'All structural, propulsion, and mission checks nominal.' });
  }

  const capability = specs.totalDeltaV >= 7800
    ? 'Interplanetary Mars & Lunar Transfer Capable'
    : specs.totalDeltaV >= 5500
      ? 'Lunar Injection Capable'
      : specs.totalDeltaV >= 3200
        ? 'Low Earth Orbit Capable'
        : specs.totalDeltaV >= 1400
          ? 'High-Altitude Suborbital Capable'
          : 'Short-Range Suborbital Test';

  return { canLaunch, warnings, capability };
}

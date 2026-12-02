export const UPGRADE_CATALOG = [
  {
    id: 'engine_efficiency',
    name: 'Turbopump Injector Optimization',
    category: 'Propulsion',
    maxLevel: 5,
    baseCost: 450,
    costStep: 350,
    effectPerLevel: '+6% Engine Thrust & Specific Impulse',
    getCost: (lvl) => 450 + lvl * 350
  },
  {
    id: 'cryo_tanks',
    name: 'Subcooled Propellant Densification',
    category: 'Propellant',
    maxLevel: 5,
    baseCost: 400,
    costStep: 320,
    effectPerLevel: '+8% Fuel Tank Capacity',
    getCost: (lvl) => 400 + lvl * 320
  },
  {
    id: 'composite_airframe',
    name: 'Carbon-Lithium Structural Milling',
    category: 'Structures',
    maxLevel: 5,
    baseCost: 500,
    costStep: 380,
    effectPerLevel: '-5% Vehicle Dry Mass',
    getCost: (lvl) => 500 + lvl * 380
  },
  {
    id: 'thermal_coatings',
    name: 'Regenerative Nozzle & Ceramic TPS',
    category: 'Thermal',
    maxLevel: 5,
    baseCost: 420,
    costStep: 340,
    effectPerLevel: '+10% Thermal Tolerance',
    getCost: (lvl) => 420 + lvl * 340
  },
  {
    id: 'avionics_pid',
    name: 'Kalman Attitude Guidance Computer',
    category: 'Avionics',
    maxLevel: 5,
    baseCost: 380,
    costStep: 300,
    effectPerLevel: '+10% Guidance Authority & Stability',
    getCost: (lvl) => 380 + lvl * 300
  }
];

export function computeUpgradeModifiers(upgradeLevels = {}) {
  return {
    thrustMultiplier: 1 + (upgradeLevels.engine_efficiency || 0) * 0.06,
    fuelCapacityMultiplier: 1 + (upgradeLevels.cryo_tanks || 0) * 0.08,
    dryMassMultiplier: Math.max(0.72, 1 - (upgradeLevels.composite_airframe || 0) * 0.05),
    thermalMultiplier: 1 + (upgradeLevels.thermal_coatings || 0) * 0.10,
    guidanceMultiplier: 1 + (upgradeLevels.avionics_pid || 0) * 0.10
  };
}

export const MISSION_CATALOG = [
  { id: 1, code: 'L01', name: 'First Flight', difficulty: 'Easy', targetAltitudeM: 5000, baseScore: 1000, baseCredits: 600 },
  { id: 2, code: 'L02', name: 'Atmospheric Challenge', difficulty: 'Medium', targetAltitudeM: 50000, baseScore: 1600, baseCredits: 950 },
  { id: 3, code: 'L03', name: 'Orbital Mission', difficulty: 'Hard', targetAltitudeM: 120000, baseScore: 2400, baseCredits: 1450 },
  { id: 4, code: 'L04', name: 'Lunar Transfer', difficulty: 'Very Hard', targetAltitudeM: 110000, baseScore: 3400, baseCredits: 2100 },
  { id: 5, code: 'L05', name: 'Mars Explorer', difficulty: 'Expert', targetAltitudeM: 120000, baseScore: 5000, baseCredits: 3200 },
  { id: 6, code: 'B01', name: 'Emergency Satellite Rescue', difficulty: 'Hard', targetAltitudeM: 160000, baseScore: 2800, baseCredits: 1600 },
  { id: 7, code: 'B02', name: 'Space Station Docking', difficulty: 'Very Hard', targetAltitudeM: 180000, baseScore: 3100, baseCredits: 1800 },
  { id: 8, code: 'B03', name: 'Lunar Cargo Delivery', difficulty: 'Very Hard', targetAltitudeM: 0, baseScore: 3300, baseCredits: 1950 },
  { id: 9, code: 'B04', name: 'Reusable Rocket Landing', difficulty: 'Very Hard', targetAltitudeM: 15000, baseScore: 3200, baseCredits: 1900 },
  { id: 10, code: 'B05', name: 'Deep Space Probe Deployment', difficulty: 'Expert', targetAltitudeM: 220000, baseScore: 4200, baseCredits: 2500 }
];

export const UPGRADES_CATALOG = [
  { id: 'engine_efficiency', name: 'Turbopump Injector Optimization', maxLevel: 5, getCost: (lvl) => 450 + lvl * 350 },
  { id: 'cryo_tanks', name: 'Subcooled Propellant Densification', maxLevel: 5, getCost: (lvl) => 400 + lvl * 320 },
  { id: 'composite_airframe', name: 'Carbon-Lithium Structural Milling', maxLevel: 5, getCost: (lvl) => 500 + lvl * 380 },
  { id: 'thermal_coatings', name: 'Regenerative Nozzle & Ceramic TPS', maxLevel: 5, getCost: (lvl) => 420 + lvl * 340 },
  { id: 'avionics_pid', name: 'Kalman Attitude Guidance Computer', maxLevel: 5, getCost: (lvl) => 380 + lvl * 300 }
];

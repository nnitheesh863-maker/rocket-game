export const CORE_MISSIONS = [
  {
    id: 1,
    code: 'L01',
    name: 'First Flight',
    difficulty: 'Easy',
    environment: 'Earth Launch Facility',
    startBody: 'earth',
    requiredDeltaV: 650,
    targetAltitudeM: 5000,
    baseScore: 1000,
    baseCredits: 600,
    summary: 'Assemble a suborbital test rocket, control throttle and stability, and climb past 5.0 km altitude.',
    objectives: [
      'Complete workshop engineering check',
      'Ignite main engine after countdown',
      'Reach 5,000 m altitude with structural integrity intact'
    ],
    rewardsText: '600+ Credits · Unlocks Level 2 & Meridian Engine'
  },
  {
    id: 2,
    code: 'L02',
    name: 'Atmospheric Challenge',
    difficulty: 'Medium',
    environment: 'Earth Atmosphere',
    startBody: 'earth',
    requiredDeltaV: 1900,
    targetAltitudeM: 50000,
    baseScore: 1600,
    baseCredits: 950,
    summary: 'Design a two-stage vehicle, throttle through Max-Q, manage engine temperature, separate Stage 1, and reach 50 km.',
    objectives: [
      'Manage Max-Q dynamic pressure and engine thermal load',
      'Perform successful Stage 1 separation',
      'Reach 50,000 m altitude with payload intact'
    ],
    rewardsText: '950+ Credits · Unlocks Level 3 & Methalox Tank'
  },
  {
    id: 3,
    code: 'L03',
    name: 'Orbital Mission',
    difficulty: 'Hard',
    environment: 'Low Earth Orbit',
    startBody: 'earth',
    requiredDeltaV: 4200,
    targetAltitudeM: 120000,
    baseScore: 2400,
    baseCredits: 1450,
    summary: 'Execute a gravity turn to build horizontal orbital velocity, insert into stable LEO, cut off engines, and deploy satellite.',
    objectives: [
      'Climb above 120 km and execute gravity turn',
      'Achieve orbital velocity (> 7,400 m/s) in stable LEO',
      'Cut off engine and deploy Comms Satellite'
    ],
    rewardsText: '1,450+ Credits · Unlocks Level 4 & Star-Tracker Avionics'
  },
  {
    id: 4,
    code: 'L04',
    name: 'Lunar Transfer',
    difficulty: 'Very Hard',
    environment: 'Earth to Moon',
    startBody: 'earth',
    requiredDeltaV: 6200,
    targetAltitudeM: 110000,
    baseScore: 3400,
    baseCredits: 2100,
    summary: 'Achieve Earth parking orbit, execute Translunar Injection, enter lunar gravity, and capture into stable lunar orbit.',
    objectives: [
      'Reach Earth parking orbit (> 110 km, > 7,300 m/s)',
      'Execute Translunar Injection burn (> 9,600 m/s)',
      'Capture into stable Lunar Orbit preserving >= 10% fuel'
    ],
    rewardsText: '2,100+ Credits · Unlocks Level 5 & Vanguard Heavy Engine'
  },
  {
    id: 5,
    code: 'L05',
    name: 'Mars Explorer',
    difficulty: 'Expert',
    environment: 'Earth -> Interplanetary Space -> Mars',
    startBody: 'earth',
    requiredDeltaV: 7600,
    targetAltitudeM: 120000,
    baseScore: 5000,
    baseCredits: 3200,
    summary: 'Launch multi-stage interplanetary stack, inject toward Mars, survive atmospheric entry, deploy parachute, and land the rover.',
    objectives: [
      'Reach parking orbit and execute Trans-Mars Injection',
      'Enter Mars atmosphere with Ablative Heat Shield intact',
      'Deploy parachute & landing legs and land rover (< 11.5 m/s)'
    ],
    rewardsText: '3,200+ Credits · Mars Explorer Badge & Bonus Ops Unlock'
  }
];

export const BONUS_MISSIONS = [
  {
    id: 6,
    code: 'B01',
    name: 'Emergency Satellite Rescue',
    difficulty: 'Hard',
    environment: 'High Earth Orbit',
    startBody: 'earth',
    requiredDeltaV: 4400,
    targetAltitudeM: 160000,
    baseScore: 2800,
    baseCredits: 1600,
    summary: 'Rendezvous with a drifting relay satellite at 160 km orbit and stabilize orbital velocity.',
    objectives: ['Reach 160 km altitude', 'Match orbital speed > 7,500 m/s', 'Hold zero thrust for stabilization'],
    isBonus: true
  },
  {
    id: 7,
    code: 'B02',
    name: 'Space Station Docking',
    difficulty: 'Very Hard',
    environment: 'Low Earth Orbit',
    startBody: 'earth',
    requiredDeltaV: 4600,
    targetAltitudeM: 180000,
    baseScore: 3100,
    baseCredits: 1800,
    summary: 'Reach 180 km station altitude, achieve orbital insertion, and align attitude within 5 degrees.',
    objectives: ['Reach 180 km LEO', 'Achieve stable orbit', 'Null relative drift with engine cutoff'],
    isBonus: true
  },
  {
    id: 8,
    code: 'B03',
    name: 'Lunar Cargo Delivery',
    difficulty: 'Very Hard',
    environment: 'Moon Surface',
    startBody: 'moon',
    requiredDeltaV: 2200,
    targetAltitudeM: 0,
    baseScore: 3300,
    baseCredits: 1950,
    summary: 'Descend from lunar approach altitude and execute a precision powered touchdown on the Moon.',
    objectives: ['Activate landing legs', 'Perform powered retro-descent', 'Land safely at < 10 m/s'],
    isBonus: true
  },
  {
    id: 9,
    code: 'B04',
    name: 'Reusable Rocket Landing',
    difficulty: 'Very Hard',
    environment: 'Earth Recovery Pad',
    startBody: 'earth',
    requiredDeltaV: 2100,
    targetAltitudeM: 15000,
    baseScore: 3200,
    baseCredits: 1900,
    summary: 'Ascend past 15 km altitude, cut engines, deploy legs, and return for an upright propulsive landing.',
    objectives: ['Climb above 15 km', 'Deploy parachute or retro-burn', 'Touch down upright < 11 m/s'],
    isBonus: true
  },
  {
    id: 10,
    code: 'B05',
    name: 'Deep Space Probe Deployment',
    difficulty: 'Expert',
    environment: 'Escape Trajectory',
    startBody: 'earth',
    requiredDeltaV: 6800,
    targetAltitudeM: 220000,
    baseScore: 4200,
    baseCredits: 2500,
    summary: 'Accelerate past Earth escape velocity (> 10,800 m/s) above 220 km to launch a deep-space probe.',
    objectives: ['Climb above 220 km', 'Exceed Earth escape velocity', 'Confirm probe separation'],
    isBonus: true
  }
];

export const ALL_MISSIONS = [...CORE_MISSIONS, ...BONUS_MISSIONS];

export function getMissionById(id) {
  return ALL_MISSIONS.find((m) => m.id === Number(id)) || CORE_MISSIONS[0];
}

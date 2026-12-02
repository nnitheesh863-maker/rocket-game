import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { env } from '../config/environment.js';
import { User } from '../models/User.js';
import { PlayerProgress } from '../models/PlayerProgress.js';
import { RocketConfiguration } from '../models/RocketConfiguration.js';
import { Mission } from '../models/Mission.js';
import { Leaderboard } from '../models/Leaderboard.js';

const DEMO_ENGINEERS = [
  {
    username: 'ElenaVance',
    email: 'elena.vance@g0184.space',
    password: 'DemoPassword123!',
    level: 6,
    unlockedMission: 5,
    completedMissions: [1, 2, 3, 4, 5],
    credits: 4850,
    totalScore: 18420,
    totalMissions: 6,
    successfulMissions: 5,
    failedLaunches: 1,
    highestAltitude: 138400,
    longestDistance: 4250000,
    upgrades: { engine_efficiency: 3, cryo_tanks: 3, composite_airframe: 2, thermal_coatings: 3, avionics_pid: 3 },
    achievements: ['first_liftoff', 'max_q_survivor', 'orbital_engineer', 'lunar_navigator', 'mars_explorer', 'fuel_saver']
  },
  {
    username: 'MarcusChen',
    email: 'marcus.chen@g0184.space',
    password: 'DemoPassword123!',
    level: 5,
    unlockedMission: 5,
    completedMissions: [1, 2, 3, 4],
    credits: 2900,
    totalScore: 12150,
    totalMissions: 5,
    successfulMissions: 4,
    failedLaunches: 1,
    highestAltitude: 126200,
    longestDistance: 1640000,
    upgrades: { engine_efficiency: 2, cryo_tanks: 2, composite_airframe: 1, thermal_coatings: 2, avionics_pid: 2 },
    achievements: ['first_liftoff', 'max_q_survivor', 'orbital_engineer', 'lunar_navigator']
  },
  {
    username: 'AriaPatel',
    email: 'aria.patel@g0184.space',
    password: 'DemoPassword123!',
    level: 4,
    unlockedMission: 4,
    completedMissions: [1, 2, 3],
    credits: 1750,
    totalScore: 7840,
    totalMissions: 3,
    successfulMissions: 3,
    failedLaunches: 0,
    highestAltitude: 122800,
    longestDistance: 790000,
    upgrades: { engine_efficiency: 1, cryo_tanks: 1, composite_airframe: 1, thermal_coatings: 1, avionics_pid: 1 },
    achievements: ['first_liftoff', 'max_q_survivor', 'orbital_engineer']
  }
];

const DEMO_ROCKETS = [
  {
    name: 'Ares-I Sounding Test',
    fuelCapacity: 3800,
    components: {
      noseCone: { id: 'nc-standard', name: 'Conical Fairing Mk-I' },
      fuelTank: { id: 'ft-kero-s', name: 'RP-1/LOX Core Tank S', fuelCapacity: 3800 },
      mainEngine: { id: 'eng-kestrel', name: 'Kestrel-1 Gas Generator', maxThrust: 115000 }
    },
    engineConfig: { id: 'eng-kestrel', maxThrust: 115000, ispSL: 268 },
    calculatedSpecs: { totalDeltaV: 1940, twr: 2.15, wetMass: 5450 }
  },
  {
    name: 'Orbital-III Comms Carrier',
    fuelCapacity: 26200,
    components: {
      noseCone: { id: 'nc-composite', name: 'Carbon Composite Fairing' },
      fuelTank: { id: 'ft-methalox', name: 'Methalox Heavy Core L', fuelCapacity: 16800 },
      mainEngine: { id: 'eng-helios', name: 'Helios Staged-Combustion', maxThrust: 440000 },
      solidBoosters: { id: 'srb-twin', name: 'Twin APCP Solid Boosters', maxThrust: 130000 },
      payload: { id: 'pay-sat', name: 'LEO Comms Satellite (420 kg)' }
    },
    engineConfig: { id: 'eng-helios', maxThrust: 440000, ispSL: 312 },
    calculatedSpecs: { totalDeltaV: 6210, twr: 1.98, wetMass: 31645 }
  },
  {
    name: 'Valkyrie-V Mars Explorer',
    fuelCapacity: 41100,
    components: {
      noseCone: { id: 'nc-composite', name: 'Carbon Composite Fairing' },
      fuelTank: { id: 'ft-titan', name: 'Interplanetary Cryo Tank XL', fuelCapacity: 25500 },
      mainEngine: { id: 'eng-vanguard', name: 'Vanguard-5 Deep-Space', maxThrust: 660000 },
      heatShield: { id: 'hs-pica', name: 'PICA-X Ablative Shield' },
      parachutes: { id: 'para-drogue', name: 'Supersonic Drogue + Main Ring' },
      landingLegs: { id: 'legs-carbon', name: '4x Telescoping Carbon Struts' },
      payload: { id: 'pay-rover', name: 'Mars Pathfinder Rover (680 kg)' }
    },
    engineConfig: { id: 'eng-vanguard', maxThrust: 660000, ispSL: 325 },
    calculatedSpecs: { totalDeltaV: 8420, twr: 2.04, wetMass: 47965 }
  }
];

async function seed() {
  await connectDatabase(env.mongoUri);
  console.log('[Seed] Connected to MongoDB');

  const passwordHash = await bcrypt.hash('DemoPassword123!', 10);

  for (const eng of DEMO_ENGINEERS) {
    const user = await User.findOneAndUpdate(
      { email: eng.email },
      { $setOnInsert: { username: eng.username, email: eng.email, passwordHash } },
      { upsert: true, new: true }
    );

    await PlayerProgress.findOneAndUpdate(
      { playerId: user._id },
      {
        $set: {
          level: eng.level,
          unlockedMission: eng.unlockedMission,
          completedMissions: eng.completedMissions,
          credits: eng.credits,
          totalScore: eng.totalScore,
          totalMissions: eng.totalMissions,
          successfulMissions: eng.successfulMissions,
          failedLaunches: eng.failedLaunches,
          highestAltitude: eng.highestAltitude,
          longestDistance: eng.longestDistance,
          upgrades: eng.upgrades,
          achievements: eng.achievements
        }
      },
      { upsert: true, new: true }
    );

    await Leaderboard.findOneAndUpdate(
      { playerId: user._id },
      {
        $set: {
          username: user.username,
          totalScore: eng.totalScore,
          completedMissions: eng.completedMissions.length,
          bestAchievements: eng.achievements,
          updatedAt: new Date()
        }
      },
      { upsert: true, new: true }
    );

    const existingRockets = await RocketConfiguration.countDocuments({ playerId: user._id });
    if (existingRockets === 0) {
      await RocketConfiguration.insertMany(
        DEMO_ROCKETS.map((r) => ({ ...r, playerId: user._id }))
      );
    }

    const existingMissions = await Mission.countDocuments({ playerId: user._id });
    if (existingMissions === 0) {
      const missionNames = {
        1: 'First Flight',
        2: 'Atmospheric Challenge',
        3: 'Orbital Mission',
        4: 'Lunar Transfer',
        5: 'Mars Explorer'
      };
      await Mission.insertMany(
        eng.completedMissions.map((mId, idx) => ({
          missionId: mId,
          missionName: missionNames[mId],
          playerId: user._id,
          status: 'completed',
          score: 1200 + mId * 650,
          creditsAwarded: 600 + mId * 350,
          fuelEfficiency: 24 + idx * 4,
          maxAltitude: mId === 1 ? 5420 : mId === 2 ? 52400 : 124000 + mId * 2500,
          flightStats: { maxSpeed: 380 + mId * 1850, durationSec: 45 + mId * 35 }
        }))
      );
    }
  }

  const [usersCount, progressCount, rocketsCount, missionsCount, lbCount] = await Promise.all([
    User.countDocuments(),
    PlayerProgress.countDocuments(),
    RocketConfiguration.countDocuments(),
    Mission.countDocuments(),
    Leaderboard.countDocuments()
  ]);

  console.log('[Seed] Seed complete:', {
    usersCount,
    progressCount,
    rocketsCount,
    missionsCount,
    lbCount
  });

  await disconnectDatabase();
}

seed().catch(async (err) => {
  console.error('[Seed] Failed:', err);
  await disconnectDatabase();
  process.exit(1);
});

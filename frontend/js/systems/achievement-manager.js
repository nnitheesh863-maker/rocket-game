export const ACHIEVEMENTS = [
  { id: 'first_liftoff', name: 'Liftoff Confirmed', desc: 'Complete Level 1: First Flight' },
  { id: 'max_q_survivor', name: 'Max-Q Master', desc: 'Complete Level 2 without structural failure' },
  { id: 'orbital_engineer', name: 'Orbital Mechanics Engineer', desc: 'Insert a satellite into stable Earth orbit' },
  { id: 'lunar_navigator', name: 'Selene Navigator', desc: 'Enter lunar orbit in Level 4' },
  { id: 'mars_explorer', name: 'Mars Explorer', desc: 'Land the rover safely on Mars in Level 5' },
  { id: 'fuel_saver', name: 'Propellant Economist', desc: 'Complete any mission with > 25% fuel remaining' }
];

export function evaluateAchievements(progress, missionId, telemetry) {
  const earned = new Set(progress.achievements || []);
  const newlyUnlocked = [];
  const grant = (id) => {
    if (!earned.has(id)) {
      earned.add(id);
      const item = ACHIEVEMENTS.find((a) => a.id === id);
      if (item) newlyUnlocked.push(item);
    }
  };

  if (telemetry.success) {
    if (missionId === 1) grant('first_liftoff');
    if (missionId === 2) grant('max_q_survivor');
    if (missionId === 3) grant('orbital_engineer');
    if (missionId === 4) grant('lunar_navigator');
    if (missionId === 5) grant('mars_explorer');
    if ((telemetry.remainingFuelPct || 0) >= 25) grant('fuel_saver');
  }

  return {
    achievements: Array.from(earned),
    newlyUnlocked
  };
}

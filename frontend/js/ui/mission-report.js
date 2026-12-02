import { gameState } from '../game-state.js';
import { getMissionById } from '../missions/mission-config.js';

export function mountMissionReport(rootEl, router) {
  const rep = gameState.lastReport;
  if (!rep) {
    router.navigate('main-menu');
    return;
  }

  const mission = getMissionById(rep.missionId);
  const badge = rootEl.querySelector('#report-outcome-badge');
  badge.textContent = rep.success ? 'MISSION ACCOMPLISHED' : 'MISSION FAILED';
  badge.className = `badge ${rep.success ? 'badge-sage' : 'badge-red'}`;

  rootEl.querySelector('#report-title').textContent = `${mission.code}: ${mission.name}`;
  rootEl.querySelector('#report-subtitle').textContent = rep.success
    ? 'Telemetry validated and recorded to flight manifest.'
    : 'Anomaly recorded. Review telemetry and refine rocket design.';

  rootEl.querySelector('#report-summary-banner').innerHTML = `
    <strong>${rep.success ? 'Flight Outcome' : 'Failure Diagnosis'}:</strong>
    <p style="margin-top:4px;">${rep.summary}</p>
  `;

  rootEl.querySelector('#rep-max-alt').textContent = `${(rep.maxAltitude / 1000).toFixed(2)} km`;
  rootEl.querySelector('#rep-max-vel').textContent = `${Math.round(rep.maxSpeed)} m/s`;
  rootEl.querySelector('#rep-fuel-eff').textContent = `${rep.fuelEfficiency}%`;
  rootEl.querySelector('#rep-score').textContent = rep.score.toLocaleString();
  rootEl.querySelector('#rep-credits').textContent = `+${rep.credits.toLocaleString()} CR`;
  rootEl.querySelector('#rep-duration').textContent = `${Math.round(rep.durationSec)} s`;

  const unlocksEl = rootEl.querySelector('#report-unlocks');
  const unlockedMsgs = [];
  if (rep.success && rep.nextUnlocked) {
    unlockedMsgs.push(`<span class="badge badge-sage">Unlocked Level ${rep.nextUnlocked}</span>`);
  }
  if (rep.newAchievements?.length) {
    for (const a of rep.newAchievements) {
      unlockedMsgs.push(`<span class="badge badge-gold">Achievement: ${a.name}</span>`);
    }
  }
  unlocksEl.innerHTML = unlockedMsgs.length
    ? `<div style="display:flex;gap:8px;flex-wrap:wrap;">${unlockedMsgs.join('')}</div>`
    : '<span class="muted">No new unlocks on this flight.</span>';

  const nextBtn = rootEl.querySelector('#btn-report-next');
  const nextId = Math.min(10, rep.missionId + 1);
  if (rep.success && nextId <= (gameState.progress.unlockedMission || 1)) {
    nextBtn.disabled = false;
    nextBtn.addEventListener('click', () => {
      gameState.setMission(nextId);
      router.navigate('workshop');
    });
  } else {
    nextBtn.disabled = true;
  }

  rootEl.querySelector('#btn-report-retry')?.addEventListener('click', () => {
    router.navigate('workshop');
  });
}

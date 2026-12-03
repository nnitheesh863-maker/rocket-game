import { getMissionById } from './mission-config.js';
import { createLevel01Handler } from './level-01.js';
import { createLevel02Handler } from './level-02.js';
import { createLevel03Handler } from './level-03.js';
import { createLevel04Handler } from './level-04.js';
import { createLevel05Handler } from './level-05.js';
import { createBonusMissionHandler } from './bonus-missions.js';

export class MissionManager {
  constructor({ physics, notify, comms, onEvent, onComplete, onFail }) {
    this.physics = physics;
    this.notify = notify;
    this.comms = comms || (() => {});
    this.onEvent = onEvent || (() => {});
    this.onComplete = onComplete;
    this.onFail = onFail;
    this.activeMission = null;
    this.handler = null;
    this.finished = false;
  }

  startMission(missionId) {
    this.activeMission = getMissionById(missionId);
    this.finished = false;

    if (missionId === 1) this.handler = createLevel01Handler();
    else if (missionId === 2) this.handler = createLevel02Handler();
    else if (missionId === 3) this.handler = createLevel03Handler();
    else if (missionId === 4) this.handler = createLevel04Handler();
    else if (missionId === 5) this.handler = createLevel05Handler();
    else this.handler = createBonusMissionHandler(missionId, this.physics);

    return {
      mission: this.activeMission,
      progress: 0,
      phaseText: this.activeMission.objectives[0]
    };
  }

  update(telemetry, dt) {
    if (!this.handler || this.finished) return null;
    const result = this.handler.evaluate(telemetry, {
      physics: this.physics,
      notify: this.notify,
      comms: this.comms,
      onEvent: this.onEvent
    }, dt);

    if (result.status === 'completed') {
      this.finished = true;
      this.onComplete?.(this.activeMission, telemetry, result);
    } else if (result.status === 'failed') {
      this.finished = true;
      this.onFail?.(this.activeMission, telemetry, result);
    }
    return result;
  }
}

import gsap from 'gsap';
import { gameState } from '../game-state.js';
import { CORE_MISSIONS, BONUS_MISSIONS, getMissionById } from '../missions/mission-config.js';
import {
  COMPONENT_CATALOG,
  SLOT_LABELS,
  createDefaultRocketConfig,
  validateRocketForMission
} from '../systems/rocket-builder.js';
import { UPGRADE_CATALOG } from '../systems/upgrade-manager.js';
import { saveManager } from '../systems/save-manager.js';
import { audioManager } from '../systems/audio-manager.js';
import { api } from '../network/api.js';
import { loginEngineer, registerEngineer, logoutEngineer } from '../network/auth.js';
import { notifications } from './notifications.js';
import { CREW_ROSTER, getCrewMember } from '../systems/crew-roster.js';

function getRankName(completedCount) {
  if (completedCount >= 5) return 'Expert Engineer';
  if (completedCount >= 4) return 'Flight Director';
  if (completedCount >= 3) return 'Orbital Lead';
  if (completedCount >= 1) return 'Propulsion Tech';
  return 'Cadet';
}

export function showModal(title, bodyHtml, onMount = null) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;
  modalRoot.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="${title}">
      <div class="panel modal-card scrollable anim-panel-enter">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <h2>${title}</h2>
          <button id="modal-close-btn" class="btn" style="min-height:36px;padding:4px 12px;">Close</button>
        </div>
        <div id="modal-body">${bodyHtml}</div>
      </div>
    </div>
  `;
  const close = () => { modalRoot.innerHTML = ''; };
  modalRoot.querySelector('#modal-close-btn')?.addEventListener('click', close);
  modalRoot.querySelector('.modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-backdrop')) close();
  });
  onMount?.(modalRoot.querySelector('#modal-body'), close);
}

export function mountMainMenu(rootEl, router) {
  const p = gameState.progress;
  const completedCore = (p.completedMissions || []).filter((id) => id <= 5).length;
  const totalMissions = p.totalMissions || 0;
  const rate = totalMissions > 0 ? Math.round(((p.successfulMissions || 0) / totalMissions) * 100) : 0;
  const currentMission = getMissionById(gameState.currentMissionId);

  rootEl.querySelector('#menu-player-name').textContent = gameState.user?.username || p.username || 'Guest Engineer';
  const authBadge = rootEl.querySelector('#menu-auth-badge');
  authBadge.textContent = gameState.user ? 'Cloud Synced' : 'Guest Mode';
  authBadge.className = `badge ${gameState.user ? 'badge-sage' : 'badge-lavender'}`;

  rootEl.querySelector('#btn-open-auth').classList.toggle('hidden', Boolean(gameState.user));
  rootEl.querySelector('#btn-logout').classList.toggle('hidden', !gameState.user);

  rootEl.querySelector('#menu-high-alt').textContent = `${((p.highestAltitude || 0) / 1000).toFixed(1)} km`;
  rootEl.querySelector('#menu-high-dist').textContent = `${((p.longestDistance || 0) / 1000).toFixed(1)} km`;
  rootEl.querySelector('#menu-rank').textContent = getRankName(completedCore);
  rootEl.querySelector('#menu-success-rate').textContent = `${rate}%`;

  rootEl.querySelector('#btn-play-mission-code').textContent = currentMission.code;
  rootEl.querySelector('#stat-current-mission').textContent = `${currentMission.code}: ${currentMission.name}`;
  rootEl.querySelector('#stat-player-level').textContent = `LVL ${p.level || 1}`;
  rootEl.querySelector('#stat-credits').textContent = `${(p.credits || 0).toLocaleString()} CR`;
  rootEl.querySelector('#stat-success-launches').textContent = `${p.successfulMissions || 0}`;
  rootEl.querySelector('#stat-completed-missions').textContent = `${completedCore} / 5`;

  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.fromTo(
      rootEl.querySelectorAll('.panel'),
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.45, stagger: 0.06, ease: 'power3.out' }
    );
  }

  rootEl.querySelector('#btn-play-current')?.addEventListener('click', () => {
    router.navigate('workshop');
  });

  rootEl.querySelector('#btn-open-auth')?.addEventListener('click', () => openAuthModal(rootEl, router));
  rootEl.querySelector('#btn-logout')?.addEventListener('click', () => {
    logoutEngineer();
    notifications.show('Signed out to Guest Mode', 'info');
    mountMainMenu(rootEl, router);
  });

  rootEl.querySelector('#btn-open-history')?.addEventListener('click', () => openHistoryModal());
  rootEl.querySelector('#btn-open-leaderboard')?.addEventListener('click', () => openLeaderboardModal());
  rootEl.querySelector('#btn-how-to-play')?.addEventListener('click', () => openHowToPlayModal());

  const renderCrewCard = () => {
    const active = getCrewMember(gameState.progress.selectedCrewId);
    const box = rootEl.querySelector('#crew-portrait-box');
    const pills = rootEl.querySelector('#crew-selector-pills');
    if (!box || !pills) return;

    box.innerHTML = active.portraitSvg;
    rootEl.querySelector('#crew-name').textContent = active.name;
    rootEl.querySelector('#crew-role').textContent = active.role;
    rootEl.querySelector('#crew-perk-badge').textContent = active.perkLabel;

    pills.innerHTML = CREW_ROSTER.map((c) => `
      <button class="btn crew-pick-btn ${c.id === active.id ? 'btn-secondary' : ''}" data-crew="${c.id}" style="min-height:32px;padding:3px 6px;font-size:0.72rem;">
        ${c.name.split(' ').slice(-1)[0]}
      </button>
    `).join('');

    pills.querySelectorAll('.crew-pick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        gameState.updateProgress({ selectedCrewId: btn.dataset.crew });
        renderCrewCard();
        notifications.show(`${getCrewMember(btn.dataset.crew).name} assigned as Flight Lead`, 'info', 2000);
      });
    });
  };
  renderCrewCard();
}

function openAuthModal(menuRoot, router) {
  showModal('Engineer Account & Cloud Sync', `
    <p class="muted" style="margin-bottom:12px;">Sign in or register to persist progress to MongoDB Atlas and compete on the live leaderboard. Current guest credits and mission unlocks can be migrated automatically.</p>
    <div style="display:flex;gap:8px;margin-bottom:12px;">
      <button id="tab-login" class="btn btn-secondary" style="flex:1;">Sign In</button>
      <button id="tab-reg" class="btn" style="flex:1;">Register</button>
    </div>
    <form id="auth-form" style="display:flex;flex-direction:column;gap:10px;">
      <div id="reg-username-wrap" class="hidden">
        <label class="tech-label">Engineer Callsign</label>
        <input id="auth-username" class="input-field" placeholder="e.g. KestrelLead" />
      </div>
      <div>
        <label class="tech-label">Email</label>
        <input id="auth-email" type="email" required class="input-field" placeholder="engineer@g0184.space" />
      </div>
      <div>
        <label class="tech-label">Password</label>
        <input id="auth-password" type="password" required minlength="6" class="input-field" placeholder="Minimum 6 characters" />
      </div>
      <label id="migrate-wrap" class="hidden" style="display:flex;align-items:center;gap:8px;font-size:0.86rem;">
        <input id="auth-migrate" type="checkbox" checked />
        <span>Migrate current Guest progress &amp; credits to new account</span>
      </label>
      <button type="submit" class="btn btn-primary" id="auth-submit-btn">Sign In</button>
    </form>
  `, (body, close) => {
    let mode = 'login';
    const tabLogin = body.querySelector('#tab-login');
    const tabReg = body.querySelector('#tab-reg');
    const userWrap = body.querySelector('#reg-username-wrap');
    const migWrap = body.querySelector('#migrate-wrap');
    const submitBtn = body.querySelector('#auth-submit-btn');

    const setMode = (m) => {
      mode = m;
      userWrap.classList.toggle('hidden', m === 'login');
      migWrap.classList.toggle('hidden', m === 'login');
      tabLogin.className = `btn ${m === 'login' ? 'btn-secondary' : ''}`;
      tabReg.className = `btn ${m === 'register' ? 'btn-secondary' : ''}`;
      submitBtn.textContent = m === 'login' ? 'Sign In' : 'Create Account & Sync';
    };
    tabLogin.addEventListener('click', () => setMode('login'));
    tabReg.addEventListener('click', () => setMode('register'));

    body.querySelector('#auth-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = body.querySelector('#auth-email').value.trim();
      const password = body.querySelector('#auth-password').value;
      const username = body.querySelector('#auth-username').value.trim() || email.split('@')[0];
      const migrateGuest = body.querySelector('#auth-migrate').checked;
      submitBtn.disabled = true;
      try {
        if (mode === 'login') {
          await loginEngineer({ email, password });
          notifications.show('Signed in — cloud profile loaded', 'ok');
        } else {
          await registerEngineer({ username, email, password, migrateGuest });
          notifications.show('Account created and guest progress synced', 'ok');
        }
        close();
        mountMainMenu(menuRoot, router);
      } catch (err) {
        notifications.show(err.message || 'Authentication failed (backend may be offline)', 'error');
        submitBtn.disabled = false;
      }
    });
  });
}

async function openHistoryModal() {
  let rows = gameState.history;
  if (gameState.token) {
    try {
      const res = await api.getHistory(gameState.token);
      if (Array.isArray(res?.data)) rows = res.data;
    } catch { /* fallback to local history */ }
  }

  const html = rows.length
    ? rows.map((h) => `
      <div class="panel-solid" style="padding:10px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <strong>${h.missionName || `Mission ${h.missionId}`}</strong>
          <div class="muted">${new Date(h.completedAt || h.createdAt || Date.now()).toLocaleString()} · Max Alt ${((h.maxAltitude || 0) / 1000).toFixed(1)} km</div>
        </div>
        <span class="badge ${h.status === 'completed' || h.success ? 'badge-sage' : 'badge-red'}">${h.score || 0} pts</span>
      </div>
    `).join('')
    : '<p class="muted">No flights recorded yet. Launch Level 1 to begin your flight log.</p>';

  showModal('Flight Telemetry History', html);
}

async function openLeaderboardModal() {
  showModal('Global Aerospace Leaderboard', '<p class="muted">Loading rankings...</p>', async (body) => {
    try {
      const res = await api.getLeaderboard();
      const rows = res?.data || [];
      if (!rows.length) {
        body.innerHTML = '<p class="muted">No leaderboard entries yet. Complete a mission while signed in to claim Rank #1.</p>';
        return;
      }
      body.innerHTML = rows.map((r, i) => `
        <div class="panel-solid" style="padding:10px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;">
          <div>
            <span class="mono" style="font-weight:700;margin-right:8px;">#${i + 1}</span>
            <strong>${r.username || 'Engineer'}</strong>
            <span class="muted" style="margin-left:8px;">${r.completedMissions || 0} missions</span>
          </div>
          <span class="badge badge-gold">${(r.totalScore || 0).toLocaleString()} pts</span>
        </div>
      `).join('');
    } catch {
      body.innerHTML = `<p class="muted">Live backend leaderboard is currently unreachable. Local score: <strong>${(gameState.progress.totalScore || 0).toLocaleString()} pts</strong>.</p>`;
    }
  });
}

function openHowToPlayModal() {
  showModal('Flight Operations Manual — G0184', `
    <div style="display:flex;flex-direction:column;gap:12px;font-size:0.9rem;">
      <div><strong>1. Vehicle Engineering (Workshop)</strong><br/>Select engines, fuel tanks, boosters, heat shields, and avionics. Keep Launch TWR above 1.25 and match Δv to the mission target.</div>
      <div><strong>2. Launch &amp; Throttle</strong><br/>Press <code>Space</code> (or Ignite) to start the 3-second launch sequence. Adjust throttle with <code>Shift</code>/<code>Ctrl</code> or the slider to manage dynamic pressure (Max-Q) and engine temperature.</div>
      <div><strong>3. Attitude &amp; Gravity Turn</strong><br/>Steer pitch/yaw/roll with <code>W/S/A/D/Q/E</code> (or the mobile touch joystick). For orbital missions (Levels 3–5), pitch downrange after 2.5 km to build horizontal orbital speed.</div>
      <div><strong>4. Staging &amp; Recovery</strong><br/>Press <code>G</code> to separate spent stages, <code>C</code> to deploy parachutes below 18 km, <code>L</code> for landing legs, and <code>X</code> for emergency engine cutoff.</div>
    </div>
  `);
}

export function mountMissionSelection(rootEl, router) {
  const p = gameState.progress;
  const completed = new Set(p.completedMissions || []);
  const unlockedMax = p.unlockedMission || 1;
  const coreDoneCount = CORE_MISSIONS.filter((m) => completed.has(m.id)).length;
  const bonusUnlocked = completed.has(5);

  rootEl.querySelector('#campaign-progress-badge').textContent = `${coreDoneCount} / 5 Completed`;
  const bonusBadge = rootEl.querySelector('#bonus-unlock-badge');
  bonusBadge.textContent = bonusUnlocked ? 'Bonus Ops Unlocked' : 'Unlocks after Level 5';
  bonusBadge.className = `badge ${bonusUnlocked ? 'badge-sage' : 'badge-lavender'}`;

  const renderCard = (m, isUnlocked) => {
    const isDone = completed.has(m.id);
    return `
      <article class="panel-solid mission-card ${isUnlocked ? '' : 'locked'}">
        <div style="display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span class="badge ${isDone ? 'badge-sage' : 'badge-lavender'}">${m.code} · ${m.difficulty}</span>
            <span class="tech-label">${m.environment}</span>
          </div>
          <h3>${m.name}</h3>
          <p class="muted">${m.summary}</p>
          <ul style="padding-left:18px;font-size:0.84rem;display:flex;flex-direction:column;gap:3px;">
            ${m.objectives.map((o) => `<li>${o}</li>`).join('')}
          </ul>
          <div class="tech-label" style="margin-top:4px;">Req Δv ~${m.requiredDeltaV} m/s · ${m.baseCredits} CR</div>
        </div>
        <div style="display:flex;gap:8px;margin-top:8px;">
          ${isUnlocked
            ? `<button class="btn btn-primary select-mission-btn" data-id="${m.id}" style="flex:1;">${isDone ? 'Replay in Workshop' : 'Configure Rocket'}</button>`
            : `<button class="btn" disabled style="flex:1;">Locked — Complete Prior Mission</button>`}
        </div>
      </article>
    `;
  };

  rootEl.querySelector('#core-mission-grid').innerHTML = CORE_MISSIONS.map((m) => renderCard(m, m.id <= unlockedMax)).join('');
  rootEl.querySelector('#bonus-mission-grid').innerHTML = BONUS_MISSIONS.map((m) => renderCard(m, bonusUnlocked)).join('');

  rootEl.querySelectorAll('.select-mission-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.id);
      gameState.setMission(id);
      gameState.setRocketConfig(createDefaultRocketConfig(id));
      router.navigate('workshop');
    });
  });
}

export function mountWorkshop(rootEl, router, engine) {
  let activeCategory = 'mainEngine';
  const mission = getMissionById(gameState.currentMissionId);
  rootEl.querySelector('#workshop-mission-label').textContent = `Target: ${mission.code} — ${mission.name}`;
  rootEl.querySelector('#workshop-credits').textContent = `${(gameState.progress.credits || 0).toLocaleString()} CR`;

  const nameInput = rootEl.querySelector('#rocket-name-input');
  nameInput.value = gameState.rocketConfig.name || 'Ares-I Prototype';
  nameInput.addEventListener('input', () => {
    gameState.rocketConfig.name = nameInput.value;
  });

  const tabsEl = rootEl.querySelector('#component-category-tabs');
  const listEl = rootEl.querySelector('#component-list');

  const renderTabs = () => {
    tabsEl.innerHTML = Object.entries(SLOT_LABELS).map(([slot, label]) => `
      <button class="btn category-tab ${slot === activeCategory ? 'active' : ''}" data-slot="${slot}">${label}</button>
    `).join('');
    tabsEl.querySelectorAll('.category-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.slot;
        renderTabs();
        renderComponentList();
        engine.rocketModel.highlightSlot(activeCategory);
      });
    });
  };

  const renderComponentList = () => {
    const items = COMPONENT_CATALOG[activeCategory] || [];
    const current = gameState.rocketConfig[activeCategory];
    const unlockedLvl = gameState.progress.unlockedMission || 1;

    listEl.innerHTML = items.map((item) => {
      const selected = current?.id === item.id;
      const locked = (item.unlockLevel || 1) > unlockedLvl;
      const keyStat = item.maxThrust
        ? `${(item.maxThrust / 1000).toFixed(0)} kN · Isp ${item.ispSL}s`
        : item.fuelCapacity
          ? `${item.fuelCapacity} kg Fuel`
          : item.upperFuelCap
            ? `Stg2 ${item.upperFuelCap} kg`
            : `${item.dryMass} kg dry`;
      return `
        <button class="component-card ${selected ? 'selected' : ''}" data-id="${item.id}" ${locked ? 'disabled' : ''}>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;width:100%;">
            <strong>${item.name}</strong>
            <span class="badge ${selected ? 'badge-sage' : 'badge-gold'}">${locked ? `LVL ${item.unlockLevel}` : `${item.cost} CR`}</span>
          </div>
          <div class="mono" style="font-size:0.78rem;color:var(--text-muted);">${keyStat} · Mass ${item.dryMass} kg</div>
          <div style="font-size:0.8rem;color:var(--text-muted);">${item.desc}</div>
        </button>
      `;
    }).join('');

    listEl.querySelectorAll('.component-card:not(:disabled)').forEach((card) => {
      card.addEventListener('click', () => {
        const comp = items.find((c) => c.id === card.dataset.id);
        if (!comp) return;
        gameState.updateComponent(activeCategory, comp);
        engine.rocketModel.rebuild(gameState.rocketConfig, true);
        engine.rocketModel.highlightSlot(activeCategory);
        renderComponentList();
        updateInspector();
      });
    });
  };

  const updateInspector = () => {
    const specs = gameState.getRocketSpecs();
    const check = validateRocketForMission(gameState.rocketConfig, specs, mission);

    rootEl.querySelector('#workshop-stage-count').textContent = `${specs.stageCount} Stages`;
    rootEl.querySelector('#spec-total-mass').textContent = `${specs.wetMass.toLocaleString()} kg`;
    rootEl.querySelector('#spec-fuel-mass').textContent = `${specs.totalFuelMass.toLocaleString()} kg`;
    rootEl.querySelector('#spec-thrust').textContent = `${(specs.launchThrust / 1000).toFixed(1)} kN`;
    rootEl.querySelector('#spec-twr').textContent = specs.twr.toFixed(2);
    rootEl.querySelector('#spec-max-accel').textContent = `${specs.maxAccel.toFixed(1)} m/s²`;
    rootEl.querySelector('#spec-deltav').textContent = `${specs.totalDeltaV.toLocaleString()} m/s`;
    rootEl.querySelector('#spec-stability').textContent = `${specs.stabilityScore}%`;
    rootEl.querySelector('#spec-cost').textContent = `${specs.totalCost.toLocaleString()} CR`;
    rootEl.querySelector('#spec-capability').textContent = check.capability;

    const currentComp = gameState.rocketConfig[activeCategory];
    const isOptional = ['solidBoosters', 'liquidBoosters', 'stabilizers', 'landingLegs', 'parachutes', 'heatShield'].includes(activeCategory);
    rootEl.querySelector('#selected-component-detail').innerHTML = `
      <div><strong>${currentComp?.name || 'None'}</strong></div>
      <div class="muted" style="margin:4px 0;">${currentComp?.desc || ''}</div>
      ${isOptional && currentComp?.id !== COMPONENT_CATALOG[activeCategory][0].id
        ? `<button id="btn-remove-slot" class="btn" style="min-height:32px;padding:4px 10px;font-size:0.78rem;margin-top:4px;">Remove Component</button>`
        : ''}
    `;
    rootEl.querySelector('#btn-remove-slot')?.addEventListener('click', () => {
      gameState.updateComponent(activeCategory, COMPONENT_CATALOG[activeCategory][0]);
      engine.rocketModel.rebuild(gameState.rocketConfig);
      renderComponentList();
      updateInspector();
    });

    const badge = rootEl.querySelector('#engineering-status-badge');
    badge.textContent = check.canLaunch ? 'Flight Ready' : 'Check Failed';
    badge.className = `badge ${check.canLaunch ? 'badge-sage' : 'badge-red'}`;

    rootEl.querySelector('#engineering-warnings').innerHTML = check.warnings.map((w) => `
      <div class="warning-item ${w.level}">${w.text}</div>
    `).join('');

    const launchBtn = rootEl.querySelector('#btn-proceed-launch');
    launchBtn.disabled = !check.canLaunch;
  };

  engine.onWorkshopPick = (slot) => {
    if (SLOT_LABELS[slot]) {
      activeCategory = slot;
      renderTabs();
      renderComponentList();
      updateInspector();
      engine.rocketModel.highlightSlot(slot);
    }
  };

  rootEl.querySelector('#btn-workshop-reset-cam')?.addEventListener('click', () => {
    engine.cameraManager.resetWorkshopView();
  });

  let exploded = false;
  rootEl.querySelector('#btn-workshop-explode')?.addEventListener('click', (e) => {
    exploded = !exploded;
    engine.rocketModel.applyExplodedView(exploded);
    e.currentTarget.textContent = exploded ? 'Assemble View' : 'Explode View';
  });

  rootEl.querySelector('#btn-auto-fit')?.addEventListener('click', () => {
    const preset = createDefaultRocketConfig(mission.id);
    gameState.setRocketConfig(preset);
    nameInput.value = preset.name;
    engine.rocketModel.rebuild(preset);
    renderComponentList();
    updateInspector();
    notifications.show(`Loaded recommended configuration for ${mission.code}`, 'info');
  });

  rootEl.querySelector('#btn-save-rocket')?.addEventListener('click', async () => {
    const rec = gameState.saveCurrentRocket();
    if (gameState.token) {
      try {
        await api.saveRocket(gameState.token, {
          name: rec.name,
          components: rec.config,
          fuelCapacity: rec.specs.totalFuelMass,
          engineConfig: rec.config.mainEngine,
          calculatedSpecs: rec.specs
        });
      } catch { /* local copy already saved */ }
    }
    notifications.show(`Saved "${rec.name}" to hanger`, 'ok');
  });

  rootEl.querySelector('#btn-load-preset')?.addEventListener('click', () => {
    const saved = gameState.savedRockets;
    const bodyHtml = saved.length
      ? saved.map((r, idx) => `
          <div class="panel-solid" style="padding:10px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;">
            <div>
              <strong>${r.name}</strong>
              <div class="muted">Δv ${r.specs?.totalDeltaV || 0} m/s · TWR ${(r.specs?.twr || 0).toFixed(2)}</div>
            </div>
            <button class="btn btn-primary load-saved-btn" data-idx="${idx}" style="min-height:34px;">Load</button>
          </div>
        `).join('')
      : '<p class="muted">No saved custom designs yet. Save a configuration first.</p>';

    showModal('Saved Rocket Configurations', bodyHtml, (body, close) => {
      body.querySelectorAll('.load-saved-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = saved[Number(btn.dataset.idx)];
          if (item?.config) {
            gameState.setRocketConfig(structuredClone(item.config));
            nameInput.value = item.name;
            engine.rocketModel.rebuild(gameState.rocketConfig);
            renderComponentList();
            updateInspector();
            close();
          }
        });
      });
    });
  });

  rootEl.querySelector('#btn-proceed-launch')?.addEventListener('click', () => {
    router.navigate('gameplay');
  });

  engine.rocketModel.rebuild(gameState.rocketConfig);
  renderTabs();
  renderComponentList();
  updateInspector();
}

export function mountUpgrades(rootEl) {
  const render = () => {
    const p = gameState.progress;
    rootEl.querySelector('#upgrades-credits-badge').textContent = `${(p.credits || 0).toLocaleString()} CR`;
    const grid = rootEl.querySelector('#upgrades-grid');

    grid.innerHTML = UPGRADE_CATALOG.map((u) => {
      const lvl = p.upgrades?.[u.id] || 0;
      const maxed = lvl >= u.maxLevel;
      const cost = u.getCost(lvl);
      const canAfford = (p.credits || 0) >= cost;
      return `
        <article class="panel-solid mission-card">
          <div style="display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="badge badge-lavender">${u.category}</span>
              <span class="mono">Tier ${lvl} / ${u.maxLevel}</span>
            </div>
            <h3>${u.name}</h3>
            <p class="muted">${u.effectPerLevel}</p>
            <div class="progress-track"><div class="progress-fill" style="width:${(lvl / u.maxLevel) * 100}%"></div></div>
          </div>
          <button class="btn ${maxed ? '' : 'btn-primary'} buy-upgrade-btn" data-id="${u.id}" ${maxed || !canAfford ? 'disabled' : ''}>
            ${maxed ? 'Max Level Reached' : `Upgrade (${cost} CR)`}
          </button>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('.buy-upgrade-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const u = UPGRADE_CATALOG.find((item) => item.id === id);
        const curLvl = gameState.progress.upgrades?.[id] || 0;
        const cost = u.getCost(curLvl);
        if ((gameState.progress.credits || 0) < cost || curLvl >= u.maxLevel) return;

        if (gameState.token) {
          try {
            const res = await api.purchaseUpgrade(gameState.token, { upgradeId: id });
            if (res?.data?.progress) {
              gameState.updateProgress(res.data.progress);
              notifications.show(`Upgraded ${u.name} to Tier ${curLvl + 1}`, 'ok');
              render();
              return;
            }
          } catch (err) {
            notifications.show(err.message, 'warn');
            return;
          }
        }

        const nextUpgrades = { ...gameState.progress.upgrades, [id]: curLvl + 1 };
        gameState.updateProgress({
          credits: gameState.progress.credits - cost,
          upgrades: nextUpgrades
        });
        notifications.show(`Upgraded ${u.name} to Tier ${curLvl + 1}`, 'ok');
        render();
      });
    });
  };
  render();
}

export function mountSettings(rootEl, engine) {
  const s = gameState.settings;
  const bindRange = (id, key, labelId = null) => {
    const el = rootEl.querySelector(`#${id}`);
    if (!el) return;
    el.value = s[key];
    if (labelId) rootEl.querySelector(`#${labelId}`).textContent = `${Number(el.value).toFixed(1)}x`;
    el.addEventListener('input', () => {
      const val = Number(el.value);
      if (labelId) rootEl.querySelector(`#${labelId}`).textContent = `${val.toFixed(1)}x`;
      gameState.updateSettings({ [key]: val });
      engine.applySettings(gameState.settings);
    });
  };
  const bindCheck = (id, key) => {
    const el = rootEl.querySelector(`#${id}`);
    if (!el) return;
    el.checked = Boolean(s[key]);
    el.addEventListener('change', () => {
      gameState.updateSettings({ [key]: el.checked });
      engine.applySettings(gameState.settings);
    });
  };

  const qSel = rootEl.querySelector('#set-quality');
  qSel.value = s.quality;
  qSel.addEventListener('change', () => {
    gameState.updateSettings({ quality: qSel.value });
    engine.applySettings(gameState.settings);
  });

  bindRange('set-res-scale', 'resolutionScale', 'set-res-scale-val');
  bindCheck('set-perf-mode', 'performanceMode');
  bindRange('set-vol-master', 'masterVolume');
  bindRange('set-vol-music', 'musicVolume');
  bindRange('set-vol-sfx', 'sfxVolume');
  bindCheck('set-mute', 'muted');
  bindRange('set-cam-sens', 'cameraSensitivity');
  bindRange('set-ctrl-sens', 'controlSensitivity');
  bindCheck('set-invert-cam', 'invertCamera');
  bindCheck('set-kb-enabled', 'keyboardEnabled');
  bindCheck('set-mobile-controls', 'forceMobileControls');

  rootEl.querySelector('#btn-fullscreen')?.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  rootEl.querySelector('#btn-reset-save')?.addEventListener('click', () => {
    const fresh = saveManager.resetAll();
    gameState.updateProgress(fresh);
    audioManager.stopAllLoops();
    notifications.show('Local guest progress reset', 'warn');
  });
}

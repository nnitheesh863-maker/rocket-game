# Rocket Engineer G0184 — Aerospace Physics Specification

All internal calculations strictly use **SI units**:
- Mass: $\text{kg}$
- Distance / Altitude: $\text{m}$
- Velocity: $\text{m/s}$
- Acceleration: $\text{m/s}^2$
- Force / Thrust / Drag: $\text{N}$
- Temperature: $\text{K}$ (converted to $^\circ\text{C}$ for HUD display: $T_C = T_K - 273.15$)
- Time: $\text{s}$

## 1. Fixed-Timestep Accumulator
Physics updates run inside `game-loop.js` at $\Delta t = 1/60\text{ s}$ (clamped frame delta $\le 0.1\text{ s}$) completely decoupled from Three.js rendering.

## 2. Gravitational Model
For a celestial body of gravitational parameter $\mu = GM$ and radius $R$:
$$g(h) = \frac{GM}{(R + h)^2}$$
- **Earth**: $R_E = 6.371 \times 10^6\text{ m}$, $\mu_E = 3.986004418 \times 10^{14}\text{ m}^3/\text{s}^2$ ($g_0 \approx 9.819\text{ m/s}^2$).
- **Moon**: $R_M = 1.7374 \times 10^6\text{ m}$, $\mu_M = 4.9048695 \times 10^{12}\text{ m}^3/\text{s}^2$ ($g_0 \approx 1.625\text{ m/s}^2$).
- **Mars**: $R_{Ma} = 3.3895 \times 10^6\text{ m}$, $\mu_{Ma} = 4.282837 \times 10^{13}\text{ m}^3/\text{s}^2$ ($g_0 \approx 3.728\text{ m/s}^2$).

## 3. Atmospheric Density & Aerodynamic Drag
Earth layered exponential atmosphere with scale height $H(h)$ (troposphere/stratosphere/mesosphere/thermosphere approximation):
$$\rho(h) = \rho_0 \exp(-h / H(h))$$
- Earth sea-level $\rho_0 = 1.225\text{ kg/m}^3$, $H \approx 8500\text{ m}$ (with upper atmosphere extending to $140\text{ km}$).
- Mars surface $\rho_0 = 0.020\text{ kg/m}^3$, $H \approx 11100\text{ m}$.
- Moon: vacuum ($\rho = 0$).

Dynamic pressure $Q$ and drag force $D$:
$$Q = \frac{1}{2} \rho v_{\text{rel}}^2, \qquad D = Q \cdot C_d \cdot A$$
where $v_{\text{rel}} = |\mathbf{v} - \mathbf{v}_{\text{wind}}|$ and parachute deployment adds deployed drag area $C_{d,\text{chute}} A_{\text{chute}}$ when conditions are safe.

## 4. Propulsion, Fuel Burn & Equations of Motion
- Mass flow rate: $\dot{m} = \frac{T_{\text{actual}}}{I_{sp} \cdot g_0}$
- Effective thrust interpolates between sea-level $I_{sp,\text{SL}}$ and vacuum $I_{sp,\text{vac}}$ with ambient pressure ratio $P(h)/P_0$.
- Rocket mass decreases continuously: $m(t+\Delta t) = m(t) - \dot{m}\,\Delta t$.
- Vector acceleration (gravity applied once):
  $$\mathbf{a} = \frac{\mathbf{T} + \mathbf{D} + \mathbf{L}}{m} + \mathbf{g}(\mathbf{r})$$
  (In 1D vertical projection: $a = \frac{T - D}{m} - g$).
- Thrust-to-Weight Ratio: $\text{TWR} = \frac{T}{m \cdot g_{\text{local}}}$.
- Tsiolkovsky Delta-V per stage:
  $$\Delta v = I_{sp} \cdot g_0 \cdot \ln\left(\frac{m_0}{m_f}\right)$$

## 5. Thermal & Structural Model
- Engine heating scales with throttle$^2$, firing duration, and convective/radiative cooling.
- Reentry aerothermal heating scales with $\rho v^3$ mitigated by the equipped heat shield's thermal rating.
- Excessive dynamic pressure ($Q > Q_{\max}$) or engine over-temperature triggers warnings and structural/engine failure if sustained.

## 6. Orbital Mechanics & Landing
- Vis-viva specific orbital energy $\varepsilon = \frac{v^2}{2} - \frac{\mu}{r}$, semi-major axis $a = -\frac{\mu}{2\varepsilon}$, eccentricity $e$ from angular momentum $\mathbf{h} = \mathbf{r} \times \mathbf{v}$ and eccentricity vector, apoapsis $r_a = a(1+e) - R$, periapsis $r_p = a(1-e) - R$.
- Rapier3D collision world validates launchpad resting contact, terrain surface contact, and safe landing velocity thresholds.

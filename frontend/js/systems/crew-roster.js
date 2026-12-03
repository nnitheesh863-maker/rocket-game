export const CREW_ROSTER = [
  {
    id: 'vance',
    name: 'Cmdr. Elena Vance',
    role: 'Chief Flight Director',
    accent: '#E77B67',
    perkLabel: '+6% Engine Thrust & Isp',
    modifiers: { thrustBonus: 0.06, thermalBonus: 0, guidanceBonus: 0, landingBonus: 0 },
    quote: 'Every gram of propellant counts. Keep the ascent corridor clean.',
    portraitSvg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="16" fill="#292B2A"/>
      <circle cx="40" cy="40" r="32" fill="#3A3D3B"/>
      <path d="M16 74 C18 56, 62 56, 64 74 Z" fill="#E77B67"/>
      <path d="M27 59 L40 68 L53 59 L49 54 L31 54 Z" fill="#F6F2E9"/>
      <circle cx="40" cy="34" r="15" fill="#F0C7B1"/>
      <path d="M24 33 C24 19, 56 19, 56 33 C53 25, 28 25, 24 33 Z" fill="#292B2A"/>
      <circle cx="34.5" cy="34" r="2" fill="#292B2A"/>
      <circle cx="45.5" cy="34" r="2" fill="#292B2A"/>
      <path d="M35 41 Q40 44.5 45 41" stroke="#292B2A" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M23 32 L21 40 L26 42" stroke="#D6B56D" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <circle cx="26" cy="42" r="2.2" fill="#D6B56D"/>
    </svg>`
  },
  {
    id: 'chen',
    name: 'Dr. Marcus Chen',
    role: 'Propulsion & Thermal Lead',
    accent: '#718D79',
    perkLabel: '+12% Thermal Margin',
    modifiers: { thrustBonus: 0.02, thermalBonus: 0.12, guidanceBonus: 0, landingBonus: 0 },
    quote: 'Watch your nozzle thermals through Max-Q and throttle smartly.',
    portraitSvg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="16" fill="#292B2A"/>
      <circle cx="40" cy="40" r="32" fill="#354039"/>
      <path d="M16 74 C18 56, 62 56, 64 74 Z" fill="#718D79"/>
      <rect x="33" y="55" width="14" height="14" rx="4" fill="#F6F2E9"/>
      <circle cx="40" cy="34" r="15" fill="#EAC1A6"/>
      <path d="M25 30 C25 18, 55 18, 55 30 L52 25 L28 25 Z" fill="#1F2120"/>
      <rect x="29" y="30" width="10" height="7" rx="2.5" stroke="#292B2A" stroke-width="1.8" fill="rgba(168,199,181,0.28)"/>
      <rect x="41" y="30" width="10" height="7" rx="2.5" stroke="#292B2A" stroke-width="1.8" fill="rgba(168,199,181,0.28)"/>
      <line x1="39" y1="33" x2="41" y2="33" stroke="#292B2A" stroke-width="1.8"/>
      <path d="M35 41 Q40 43.5 45 41" stroke="#292B2A" stroke-width="2" fill="none" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: 'patel',
    name: 'Lt. Aria Patel',
    role: 'Orbital Guidance Specialist',
    accent: '#C5B6D8',
    perkLabel: '+15% SAS & Gimbal Authority',
    modifiers: { thrustBonus: 0, thermalBonus: 0, guidanceBonus: 0.15, landingBonus: 0 },
    quote: 'Pitch gently into the gravity turn and let orbital velocity carry us.',
    portraitSvg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="16" fill="#292B2A"/>
      <circle cx="40" cy="40" r="32" fill="#3D3846"/>
      <path d="M16 74 C18 56, 62 56, 64 74 Z" fill="#C5B6D8"/>
      <path d="M26 59 L40 67 L54 59 Z" fill="#414440"/>
      <circle cx="40" cy="34" r="15" fill="#DDA988"/>
      <path d="M23 36 C22 17, 58 17, 57 36 L54 27 L26 27 Z" fill="#221E24"/>
      <circle cx="34.5" cy="34" r="2" fill="#292B2A"/>
      <circle cx="45.5" cy="34" r="2" fill="#292B2A"/>
      <path d="M35 41 Q40 44.5 45 41" stroke="#292B2A" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M55 29 C58 34, 58 40, 52 42" stroke="#D6B56D" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: 'kestrel',
    name: 'Cmdr. Sam & Rover-7',
    role: 'Surface & EVA Ops Lead',
    accent: '#D6B56D',
    perkLabel: '+18% Touchdown Tolerance',
    modifiers: { thrustBonus: 0, thermalBonus: 0.05, guidanceBonus: 0, landingBonus: 0.18 },
    quote: 'Chutes out, legs locked, and keep vertical speed under 8 m/s on final.',
    portraitSvg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="16" fill="#292B2A"/>
      <circle cx="40" cy="40" r="32" fill="#443F34"/>
      <path d="M16 74 C18 56, 62 56, 64 74 Z" fill="#F6F2E9"/>
      <rect x="28" y="61" width="24" height="8" rx="3" fill="#D6B56D"/>
      <circle cx="40" cy="35" r="18" fill="#FFFEFA" stroke="#D6B56D" stroke-width="2.5"/>
      <ellipse cx="40" cy="35" rx="13" ry="11" fill="#414440"/>
      <path d="M31 31 Q37 27 45 30" stroke="#D6B56D" stroke-width="2" fill="none" opacity="0.75"/>
      <circle cx="58" cy="59" r="7" fill="#D6B56D"/>
      <circle cx="58" cy="59" r="3" fill="#292B2A"/>
    </svg>`
  }
];

export function getCrewMember(crewId = 'vance') {
  return CREW_ROSTER.find((c) => c.id === crewId) || CREW_ROSTER[0];
}

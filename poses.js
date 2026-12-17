// Einfache Zeichnungen der Gebetshaltungen, alle von der Seite, Blick nach rechts (Richtung Qibla).
// Körper dunkel, Arme in Gold, damit die Handhaltung gut zu sehen ist.
const W = (body, arms, head, extra = '') => `<svg class="pose" viewBox="0 0 120 120" aria-hidden="true">
  <rect x="4" y="111" width="112" height="5" rx="2.5" fill="var(--accent-soft)"/>
  <path d="${body}" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${arms}" fill="none" stroke="var(--accent)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="${head[0]}" cy="${head[1]}" r="9.5" fill="currentColor"/>${extra}
</svg>`;

// Stehend: Rumpf und Beine mit Fuß nach vorn
const STAND = 'M58 30v36M58 66l1 21-1 21h10';
const SIT = 'M28 108h36M33 100l31 7M33 100l2-38';

export const POSES = {
  stand: W(STAND, 'M60 37l2 15 0 14', [59, 18]),
  takbir: W(STAND, 'M60 37l10 9-3-22', [57, 18]),
  qiyam: W(STAND, 'M60 37l3 15 10-5', [59, 18]),
  ruku: W('M42 108l1-20-1-20h10M42 68h36', 'M73 70l-13 8-15 9', [88, 67]),
  sujud: W('M24 108h26M50 108l-4-27M46 81l30 15', 'M72 98l-3 9h13', [86, 100]),
  sit: W(SIT, 'M36 68l10 15 15 15', [37, 50]),
  salam: W(SIT, 'M36 68l10 15 15 15', [37, 50],
    '<path d="M52 36c7 0 11 4 13 10M61 42l4 4 3-6" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
};

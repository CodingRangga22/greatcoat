// Keeps the game between visits, in this browser only. The whole state is one plain object, so it is written
// down as it stands.
const PLACE = 'greatcoat';
const VERSION = 1;

export function writeItDown(state) {
  try {
    localStorage.setItem(PLACE, JSON.stringify(state));
    return true;
  } catch {
    return false; // No room, or storage is switched off. The game plays on without it.
  }
}

export function whereWeLeftOff() {
  try {
    const kept = JSON.parse(localStorage.getItem(PLACE));
    return kept?.version === VERSION && !kept.ending ? kept : null;
  } catch {
    return null;
  }
}

export function forgetIt() {
  try { localStorage.removeItem(PLACE); } catch { /* nothing was kept */ }
}

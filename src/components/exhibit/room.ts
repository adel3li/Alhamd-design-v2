// The «المعرض» room drawn around every piece: wall, floor, spotlight, plinth.
// Values come from the design canvas boards X-Home, X-Home-Day, X-Step-Loss and X-Step-Return.

export type ExhibitTheme = 'dark' | 'light';
/** present: the piece as it is. gone: «تخيّل الغياب», the room dims and the piece fades out. return: «العودة بالحمد», warm light. */
export type ExhibitState = 'present' | 'gone' | 'return';

const ROOM = {
  dark: {
    wallTop: '#0E0E22', wallBottom: '#17173A', floor: '#0A0A18', floorShadow: '0.5',
    spot: 'rgba(255,240,210,0.10)', spotWarm: 'rgba(255,214,150,0.16)',
    plinthTop: '#34345E', plinthTopOpacity: '0.9', frontTop: '#26264A', frontBottom: '#1A1A38', frontStroke: 'none',
    x0: 138, x1: 252, dim: '#05050F', dimOpacity: '0.62', shadow: '0.4', line: 'rgba(237,237,245,0.7)',
  },
  light: {
    wallTop: '#E3D9CB', wallBottom: '#ECE4D8', floor: '#F4EDE3', floorShadow: '0.14',
    spot: 'rgba(255,251,244,0.75)', spotWarm: 'rgba(255,236,196,0.9)',
    plinthTop: '#FFFFFF', plinthTopOpacity: '1', frontTop: '#FBF8F3', frontBottom: '#E6DCCD', frontStroke: 'rgba(74,52,36,0.10)',
    x0: 124, x1: 266, dim: '#2A1F19', dimOpacity: '0.34', shadow: '0.16', line: 'rgba(74,52,36,0.45)',
  },
} as const;

/**
 * Wraps a piece fragment in the room. The piece is drawn in the room's 390×520 coordinates, standing on y≈312.
 * The wall, floor and dimming run far past 0–390 on both sides (and the wall above 0, the floor below 520),
 * so a frame wider or taller than the drawing shows more room instead of an empty edge (see `frameRoom`).
 */
/** How far, in room units, the wall and floor reach past the drawing on every side. */
const EXTENT = 4000;

export const buildRoom = (theme: ExhibitTheme, state: ExhibitState, piece: string, viewBox: string, aspect: string) => {
  const r = ROOM[theme];
  const spot = state === 'return' ? r.spotWarm : r.spot;
  const gone = state === 'gone';
  // In «تخيّل الغياب» the beam narrows, as on the X-Step-Loss board.
  const beam = gone ? 'M 172 0 L 218 0 L 242 452 L 148 452 Z' : 'M 172 0 L 218 0 L 330 452 L 60 452 Z';
  const spotRx = gone ? 126 : 170;
  const filled = piece.split('__SH__').join(r.shadow).split('__LINE__').join(r.line);
  const glow = state === 'return'
    ? '<radialGradient id="xglow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="rgba(255,206,120,0.42)"></stop><stop offset="1" stop-color="rgba(255,206,120,0)"></stop></radialGradient>'
    : '';
  const ghost = gone
    ? '<filter id="xghost"><feColorMatrix type="saturate" values="0.15"></feColorMatrix></filter>'
    : '';
  return `<svg aria-hidden="true" viewBox="${viewBox}" width="100%" height="100%" preserveAspectRatio="${aspect}" xmlns="http://www.w3.org/2000/svg">`
    + `<defs><linearGradient id="xwall" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="520"><stop offset="0" stop-color="${r.wallTop}"></stop><stop offset="1" stop-color="${r.wallBottom}"></stop></linearGradient>`
    + `<radialGradient id="xspot" cx="0.5" cy="0.55" r="0.5"><stop offset="0" stop-color="${spot}"></stop><stop offset="1" stop-color="${spot}" stop-opacity="0"></stop></radialGradient>`
    + `<linearGradient id="xfront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${r.frontTop}"></stop><stop offset="1" stop-color="${r.frontBottom}"></stop></linearGradient>`
    + `<filter id="xblur"><feGaussianBlur stdDeviation="10"></feGaussianBlur></filter>${glow}${ghost}</defs>`
    + `<rect x="${-EXTENT}" y="${-EXTENT}" width="${390 + 2 * EXTENT}" height="${452 + EXTENT}" fill="url(#xwall)"></rect>`
    + `<rect x="${-EXTENT}" y="452" width="${390 + 2 * EXTENT}" height="${68 + EXTENT}" fill="${r.floor}"></rect>`
    + (gone ? `<rect x="${-EXTENT}" y="${-EXTENT}" width="${390 + 2 * EXTENT}" height="${452 + EXTENT}" fill="${r.dim}" opacity="${r.dimOpacity}"></rect>` : '')
    + `<path d="${beam}" fill="${spot}" opacity="0.5" filter="url(#xblur)"></path>`
    + `<ellipse cx="195" cy="250" rx="${spotRx}" ry="210" fill="url(#xspot)"></ellipse>`
    + `<ellipse cx="195" cy="454" rx="120" ry="10" fill="#000" opacity="${r.floorShadow}" filter="url(#xblur)"></ellipse>`
    + `<path d="M ${r.x0} 320 L ${r.x1} 320 L ${r.x1 - 10} 310 L ${r.x0 + 10} 310 Z" fill="${r.plinthTop}" opacity="${r.plinthTopOpacity}"></path>`
    + `<rect x="${r.x0}" y="320" width="${r.x1 - r.x0}" height="134" fill="url(#xfront)" stroke="${r.frontStroke}"></rect>`
    + (state === 'return' ? '<circle cx="195" cy="262" r="96" fill="url(#xglow)"></circle>' : '')
    + filled
    + '</svg>';
};

/** Which room each reflection step happens in: the piece goes in «تخيّل الغياب» and comes back in «العودة بالحمد». */
export const STEP_ROOM: Record<string, ExhibitState> = {
  ground: 'present', visualize: 'gone', deepen: 'gone', return: 'return', hamd: 'return',
};
/** Screen colours around the room, per theme (inline on purpose: see the theming note in CLAUDE.md). */
export const ROOM_UI = {
  dark: { page: '#0A0A18', ctaBg: '#EDEDF5', ctaFg: '#111126', label: '#E4C368', text: '#EDEDF5' },
  light: { page: '#F4EDE3', ctaBg: '#B9573B', ctaFg: '#FFFFFF', label: '#9E4A30', text: '#2A1F19' },
} as const;

/** The two ways a full-width room is framed: the whole room (Home, reflection steps) or a short band around the piece. */
export type RoomFrame = 'room' | 'band';

/**
 * The viewBox that frames the room in a box of w×h CSS pixels.
 *
 * On a phone this gives the same picture as the original phone design (the drawing fills the width).
 * The scale never grows past what a ~430px-wide phone would get, so on a tablet or desktop the room keeps
 * its size and the wall and floor simply continue to the sides. It also shrinks when needed so that the
 * whole piece and plinth stay in view (no piece reaches above y≈147 or outside x 109–272), however short
 * or narrow the box is.
 */
export const frameRoom = (frame: RoomFrame, w: number, h: number): string | null => {
  if (!(w > 0 && h > 0)) return null;
  const PHONE_MAX = 430;
  const band = frame === 'band';
  const baseH = band ? 190 : 440;
  // Units that must stay visible: the band keeps the piece; the room keeps the piece, the plinth and the floor line.
  const keepW = 220;
  const keepH = band ? 150 : 345;
  let s = Math.max(h / baseH, Math.min(w, PHONE_MAX) / 390);
  s = Math.min(s, w / keepW, band ? Infinity : h / keepH);
  const vw = w / s;
  const vh = h / s;
  const x = 195 - vw / 2;
  // The room sits on its floor (bottom edge at y=480); the band is centred on the piece.
  const y = band ? 265 - vh / 2 : 480 - vh;
  const r = (n: number) => Math.round(n * 100) / 100;
  return `${r(x)} ${r(y)} ${r(vw)} ${r(vh)}`;
};

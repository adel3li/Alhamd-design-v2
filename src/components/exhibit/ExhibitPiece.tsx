import React, { useId } from 'react';
import { BLESSING_PIECE, PIECES, GONE_PIECES, FALLBACK_PIECE } from './pieces.generated';
import { buildRoom, ExhibitState, ExhibitTheme } from './room';

interface ExhibitPieceProps {
  blessingId: string;
  theme: ExhibitTheme;
  /** «تخيّل الغياب» dims the room and takes the piece away; «العودة بالحمد» brings it back in warm light. */
  state?: ExhibitState;
  /** Crop to the piece and plinth only (small reprise, journey cards). */
  compact?: boolean;
  /** A wide, short band around the piece (the journal screen). */
  band?: boolean;
  className?: string;
}

const pieceKey = (blessingId: string) => BLESSING_PIECE[blessingId];

/** True when the blessing has its own drawn piece (not the placeholder light). */
export const hasExhibitPiece = (blessingId: string) => Boolean(pieceKey(blessingId));

const fragmentFor = (blessingId: string, theme: ExhibitTheme, state: ExhibitState) => {
  const key = pieceKey(blessingId);
  const pick = (v: string | { dark: string; light: string } | undefined) =>
    v === undefined ? undefined : typeof v === 'string' ? v : v[theme];
  const present = pick(key ? PIECES[key] : undefined) ?? FALLBACK_PIECE;
  if (state !== 'gone') return present;
  // Pieces drawn with their own absence (the empty glass, the crumbs) use it; the rest fade to a faint trace.
  return pick(key ? GONE_PIECES[key] : undefined) ?? `<g opacity="0.1" filter="url(#xghost)">${present}</g>`;
};

/**
 * The exhibit room: wall, spotlight, plinth and the blessing's piece, drawn as one static SVG.
 * All markup is generated from the design canvas and contains no user data.
 * Ids are suffixed per instance so two rooms on one page don't share gradients.
 */
export const ExhibitPiece: React.FC<ExhibitPieceProps> = ({ blessingId, theme, state = 'present', compact, band, className }) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const svg = buildRoom(
    theme,
    state,
    fragmentFor(blessingId, theme, state),
    compact ? '110 160 170 240' : band ? '0 170 390 190' : '0 40 390 440',
    compact || band ? 'xMidYMid slice' : 'xMidYMax slice',
  )
    .replace(/id="([^"]+)"/g, (_m, id) => `id="${id}-${uid}"`)
    .replace(/url\(#([^)]+)\)/g, (_m, id) => `url(#${id}-${uid})`);
  return <div className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
};

import React, { useId } from 'react';
import { EXHIBIT_SCENES } from './scenes.generated';

interface ExhibitPieceProps {
  blessingId: string;
  theme: 'dark' | 'light';
  /** Crop to the piece and plinth only (used for the small reprise at the end of the page). */
  compact?: boolean;
  className?: string;
}

/** True when the blessing has its own drawn piece (not the placeholder). */
export const hasExhibitPiece = (blessingId: string) => blessingId in EXHIBIT_SCENES;

/**
 * The exhibit room: wall, spotlight, plinth and the blessing's piece, drawn as one static SVG.
 * The SVG markup is generated from the design canvas and contains no user data.
 * Gradient ids are suffixed per instance so two scenes on one page don't share defs.
 */
export const ExhibitPiece: React.FC<ExhibitPieceProps> = ({ blessingId, theme, compact, className }) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const scenes = EXHIBIT_SCENES[blessingId] ?? EXHIBIT_SCENES.fallback;
  let svg = scenes[theme];
  svg = svg
    .replace(/id="([^"]+)"/g, (_m, id) => `id="${id}-${uid}"`)
    .replace(/url\(#([^)]+)\)/g, (_m, id) => `url(#${id}-${uid})`)
    .replace('<svg aria-hidden="true" width="390" height="520" viewBox="0 0 390 520" style="position: absolute; top: 0px; left: 0;">',
      compact
        ? '<svg aria-hidden="true" viewBox="110 160 170 240" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">'
        : '<svg aria-hidden="true" viewBox="0 40 390 440" width="100%" height="100%" preserveAspectRatio="xMidYMax slice">');
  return <div className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
};

import React, { useCallback, useState } from 'react';
import { Blessing } from '../../types';
import { getBlessingById, getAllBlessings } from '../../data/loader';
import { hasExhibitPiece } from './ExhibitPiece';

// PREVIEW ONLY. Lets the owner try «المعرض» on the blessings that already have a drawn piece,
// by opening the app with ?piece=<blessing order> (e.g. ?piece=174). It changes what Home shows
// and nothing else is stored differently. Remove before this ships.

// Every blessing that already has its drawn piece, in order.
const PIECES: { order: number; id: string; label: string }[] = getAllBlessings()
  .filter(b => hasExhibitPiece(b.id))
  .sort((x, y) => x.order - y.order)
  .map(b => ({ order: b.order, id: b.id, label: b.shortTitle || b.title }));

const readParam = (): string | null => {
  try {
    return new URLSearchParams(window.location.search).get('piece');
  } catch {
    return null;
  }
};

const blessingForOrder = (order: string | null): Blessing | undefined => {
  if (!order) return undefined;
  const piece = PIECES.find(p => String(p.order) === order);
  return piece ? getBlessingById(piece.id) : undefined;
};

export const useExhibitPreviewBlessing = () => {
  const initial = readParam();
  const [enabled] = useState(initial !== null);
  const [blessing, setBlessing] = useState<Blessing | undefined>(() => blessingForOrder(initial));

  const pick = useCallback((order: number) => {
    setBlessing(blessingForOrder(String(order)));
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('piece', String(order));
      window.history.replaceState(null, '', url.toString());
    } catch {}
  }, []);

  return { enabled, blessing, pick };
};

export const ExhibitPreviewSwitcher: React.FC<{ current: string; onPick: (order: number) => void }> = ({ current, onPick }) => (
  <nav aria-label="معاينة القطع" className="w-full overflow-x-auto" style={{ background: '#2A1F19' }}>
    <div className="flex items-center gap-2 px-4 py-2.5 w-max">
      <span className="text-[11px] text-[#E9DDC2] shrink-0">معاينة:</span>
      {PIECES.map(p => {
        const active = p.id === current;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onPick(p.order)}
            aria-pressed={active}
            className="h-8 px-3 rounded-full text-xs font-medium cursor-pointer border shrink-0"
            style={active
              ? { background: '#E4C368', color: '#2A1F19', borderColor: '#E4C368' }
              : { background: 'transparent', color: '#E9DDC2', borderColor: 'rgba(233,221,194,0.35)' }}
          >
            {p.label}
          </button>
        );
      })}
    </div>
  </nav>
);

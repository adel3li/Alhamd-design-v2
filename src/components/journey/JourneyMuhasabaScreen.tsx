import React, { useEffect, useState } from 'react';
import { X, BookOpen, Check, ShieldCheck } from 'lucide-react';
import { getBlessingById } from '../../data/loader';
import { makeStationId } from '../../lib/journeyStore';
import { Trans } from 'react-i18next';
import { useLang, AR_TEXT } from '../../i18n';
import { formatNumber } from '../../i18n/format';
import { useStore } from '../../lib/store';
import { useDialog } from '../../lib/useDialog';
import { getMuhasabaDraft, setMuhasabaDraft } from '../../lib/journeyDrafts';

interface JourneyMuhasabaScreenProps {
  stage: {
    id: string;
    theme: string;
    title: string;
    stationBlessingIds: string[];
  };
  journalMap: Record<string, string>;
  initialAnswers?: { q1: string; q2: string };
  onClose: () => void;
  onSave: (q1: string, q2: string) => void;
}

export const JourneyMuhasabaScreen: React.FC<JourneyMuhasabaScreenProps> = ({
  stage,
  journalMap,
  initialAnswers,
  onClose,
  onSave
}) => {
  const { t, dir } = useLang();
  const { triggerHaptic } = useStore();
  // Start from what the user last typed here, saved or not.
  const [q1, setQ1] = useState(() => getMuhasabaDraft(stage.id)?.q1 ?? initialAnswers?.q1 ?? '');
  const [q2, setQ2] = useState(() => getMuhasabaDraft(stage.id)?.q2 ?? initialAnswers?.q2 ?? '');

  // Keep unsaved answers as a draft, so closing this screen does not lose them.
  // The draft is removed by the parent once the review is saved.
  useEffect(() => {
    const unchanged = q1 === (initialAnswers?.q1 ?? '') && q2 === (initialAnswers?.q2 ?? '');
    if (!unchanged || getMuhasabaDraft(stage.id)) {
      setMuhasabaDraft(stage.id, q1, q2);
    }
  }, [q1, q2, stage.id, initialAnswers?.q1, initialAnswers?.q2]);

  // Focus stays inside the review, Escape closes it, and the page behind does not scroll.
  const dialogRef = useDialog<HTMLDivElement>({ onClose });

  // Collect the user's own local journal entries from the 7 stations of this stage
  const stageStationsSummary = stage.stationBlessingIds.map((blessingId, idx) => {
    const stationId = makeStationId(stage.id, idx);
    const blessing = getBlessingById(blessingId);
    const journalText = journalMap[stationId] || '';
    return {
      stationNumber: idx + 1,
      blessingTitle: blessing?.title || '',
      journalText
    };
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerHaptic('success');
    onSave(q1, q2);
  };

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={t('muhasaba.aria', { title: stage.title })}
      className="fixed inset-0 z-50 bg-[#15152A] overflow-y-auto p-4 sm:p-6 animate-fade-in outline-none"
      dir={dir}
    >
      <div className="w-full max-w-lg md:max-w-2xl mx-auto py-4 space-y-6">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#C7C4D8] px-3 py-1 rounded-xl bg-[#1E1E38] border border-[#2E2E4A]">
            <Trans i18nKey="muhasaba.closing" values={{ title: stage.title }} components={{ ar: <span {...AR_TEXT} /> }} />
          </span>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#1E1E38] border border-[#2E2E4A] flex items-center justify-center text-[#AEAECB] hover:text-[#EDEDF5] transition-colors cursor-pointer"
            aria-label={t('common.close')}
          >
            <X size={18} />
          </button>
        </div>

        {/* Title */}
        <div className="space-y-2 text-start">
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#EDEDF5]">
            {t('muhasaba.title')}
          </h2>
          <p className="text-xs sm:text-sm text-[#AEAECB] leading-relaxed">
            <Trans i18nKey="muhasaba.intro" values={{ title: stage.title }} components={{ ar: <span {...AR_TEXT} /> }} />
          </p>
        </div>

        {/* Collected local journal entries from this stage */}
        <div className="p-5 rounded-2xl bg-[#1E1E38]/85 border border-[#2E2E4A] space-y-3.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#C7C4D8]">
            <BookOpen size={15} className="text-[#6C63FF]" />
            <span>{t('muhasaba.notesHeader', { count: stageStationsSummary.length })}</span>
          </div>

          <div className="space-y-2.5 max-h-60 overflow-y-auto pl-1">
            {stageStationsSummary.map((item) => (
              <div
                key={item.stationNumber}
                className="p-3.5 rounded-xl bg-[#15152A] border border-[#2E2E4A] space-y-1.5 text-start"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#EDEDF5]">
                    {t('journey.stationN', { n: formatNumber(item.stationNumber) })} · {item.blessingTitle ? <span {...AR_TEXT}>{item.blessingTitle}</span> : t('muhasaba.blessingFallback')}
                  </div>
                  <Check size={14} className="text-[#6C63FF] shrink-0" />
                </div>
                {item.journalText ? (
                  <p dir="auto" className="text-xs text-[#C7C4D8] leading-relaxed">
                    «{item.journalText}»
                  </p>
                ) : (
                  <p className="text-[11px] text-[#AEAECB]/60">
                    {t('muhasaba.silent')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Two Reflection Questions (Saved strictly in localStorage) */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2 text-start">
            <label
              htmlFor="muhasaba-q1"
              className="block text-sm sm:text-base font-bold text-[#EDEDF5]"
            >
              {t('muhasaba.q1')}
            </label>
            <textarea
              id="muhasaba-q1"
              rows={3}
              value={q1}
              onChange={(e) => setQ1(e.target.value)}
              dir="auto"
              placeholder={t('muhasaba.q1Placeholder')}
              className="w-full p-4 rounded-2xl bg-[#1E1E38] border border-[#2E2E4A] focus:border-[#6C63FF] text-[#EDEDF5] placeholder-[#AEAECB]/50 text-sm sm:text-base leading-relaxed outline-none resize-none"
            />
          </div>

          <div className="space-y-2 text-start">
            <label
              htmlFor="muhasaba-q2"
              className="block text-sm sm:text-base font-bold text-[#EDEDF5]"
            >
              {t('muhasaba.q2')}
            </label>
            <textarea
              id="muhasaba-q2"
              rows={3}
              value={q2}
              onChange={(e) => setQ2(e.target.value)}
              dir="auto"
              placeholder={t('muhasaba.q2Placeholder')}
              className="w-full p-4 rounded-2xl bg-[#1E1E38] border border-[#2E2E4A] focus:border-[#6C63FF] text-[#EDEDF5] placeholder-[#AEAECB]/50 text-sm sm:text-base leading-relaxed outline-none resize-none"
            />
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[#AEAECB] bg-[#1E1E38]/60 px-3.5 py-2.5 rounded-xl border border-[#2E2E4A]">
            <ShieldCheck size={15} className="text-[#6C63FF] shrink-0" />
            <span>
              {t('muhasaba.privacyNote')}
            </span>
          </div>

          <div className="pt-1">
            <button
              type="submit"
              className="w-full py-4 px-6 rounded-2xl bg-[#6C63FF] hover:bg-[#594DFF] text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-[#6C63FF]/25 transition-colors cursor-pointer"
            >
              <Check size={18} />
              <span>{t('muhasaba.save')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

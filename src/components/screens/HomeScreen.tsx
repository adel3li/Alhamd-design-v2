import React, { useState } from 'react';
import { Share2, Copy, Check, CheckCircle2, RotateCcw } from 'lucide-react';
import { Blessing, InspirationItem } from '../../types';
import { toArabicNumerals } from '../../lib/arabic';
import { ShareCardModal } from '../common/ShareCardModal';
import { HisnCategoryId } from '../../data/hisnAlMuslim';
import { useStore } from '../../lib/store';
import { ExhibitPiece } from '../exhibit/ExhibitPiece';

interface HomeScreenProps {
  blessing: Blessing;
  inspiration: InspirationItem;
  isCompletedToday: boolean;
  tasbihCount: number;
  onStartReflection: () => void;
  onOpenTasbih: () => void;
  onOpenHisn?: (category?: HisnCategoryId) => void;
  /** Preview builds only: switch the blessing shown, to try «المعرض» on several pieces. */
  previewSwitcher?: React.ReactNode;
}

// «المعرض» palette. Inline colours on purpose: these are the design's own values for each
// theme, so they don't depend on the light-theme class overrides in index.css.
const PALETTE = {
  dark: {
    page: '#0B0B1C', wall: '#17173A', floor: '#0A0A18', fg: '#EDEDF5', soft: '#C7C4D8', muted: '#AEAECB',
    accent: '#E4C368', rule: 'rgba(237,237,245,0.12)', ctaBg: '#EDEDF5', ctaFg: '#111126', ctaMeta: '#4A4A66',
    ghostBorder: 'rgba(237,237,245,0.18)', ayah: '#E4C368',
  },
  light: {
    page: '#F4EDE3', wall: '#ECE4D8', floor: '#F4EDE3', fg: '#2A1F19', soft: '#4A3B32', muted: '#6B5A4E',
    accent: '#9E4A30', rule: '#DCCFBE', ctaBg: '#B9573B', ctaFg: '#FFFFFF', ctaMeta: '#FFFFFF',
    ghostBorder: '#DCCFBE', ayah: '#2A1F19',
  },
} as const;

export const HomeScreen: React.FC<HomeScreenProps> = ({
  blessing,
  inspiration,
  isCompletedToday,
  onStartReflection,
  previewSwitcher,
}) => {
  const { theme: storeTheme } = useStore();
  const theme: 'dark' | 'light' = storeTheme === 'light' ? 'light' : 'dark';
  const c = PALETTE[theme];

  const [copied, setCopied] = useState(false);
  const [shareModalData, setShareModalData] = useState<{ open: boolean; type: 'ayah' | 'tadabbur' }>({
    open: false,
    type: 'ayah',
  });

  const totalSeconds = blessing.istisharSteps.reduce((sum, s) => sum + (s.durationSec || 0), 0);
  const durationLabel = `${toArabicNumerals(totalSeconds)} ثانية`;

  // Scholar name display rule from A4: only show if not generic starting with مستفاد / مأثور / إشارة
  const showScholarName = blessing.scholarQuote.scholar &&
    !['مستفاد', 'مأثور', 'إشارة'].some(prefix => blessing.scholarQuote.scholar.startsWith(prefix));

  const handleCopy = async () => {
    const formatted = `«${blessing.title}»\n${blessing.openingLine}\n\n﴿${blessing.quran.textUthmani}﴾ [سورة ${blessing.quran.surahName} : ${toArabicNumerals(blessing.quran.ayahNumber)}]\n\n— تطبيق «الحمد»`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {}
  };

  const SectionHead: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="flex items-center gap-2.5">
      <h2 className="text-[13px] font-medium shrink-0 m-0" style={{ color: c.accent }}>{children}</h2>
      <span className="flex-1 h-px" style={{ background: c.rule }} />
    </div>
  );

  const PrimaryCta = ({ id }: { id?: string }) => (
    <button
      id={id}
      type="button"
      onClick={onStartReflection}
      className="w-full h-14 px-5 rounded-2xl flex items-center justify-between cursor-pointer active:scale-[0.99] transition-transform"
      style={{ background: c.ctaBg, color: c.ctaFg }}
    >
      <span className="text-lg font-semibold">استشعر النعمة</span>
      <span className="text-[13px]" style={{ color: c.ctaMeta }}>{durationLabel}</span>
    </button>
  );

  return (
    <div className="w-full pb-32 animate-fade-in" dir="rtl" style={{ background: c.page, color: c.fg }}>
      {previewSwitcher}

      {/* 1. The room: the piece on its plinth under the spotlight */}
      <div className="w-full" style={{ background: c.wall }}>
        <ExhibitPiece
          blessingId={blessing.id}
          theme={theme}
          className="mx-auto w-full max-w-[520px] h-[min(44vh,400px)] [&>svg]:block"
        />
      </div>

      <div className="max-w-lg md:max-w-2xl mx-auto px-6 sm:px-8 flex flex-col">
        {/* 2. The wall label */}
        <section id="card-today-blessing" aria-label="نعمة اليوم" className="pt-4 flex flex-col">
          <div className="flex items-center justify-between text-xs">
            {isCompletedToday ? (
              <span className="flex items-center gap-1.5 font-medium" style={{ color: c.accent }}>
                <CheckCircle2 size={14} aria-hidden="true" /> استشعرتها اليوم
              </span>
            ) : (
              <span className="font-medium" style={{ color: c.accent }}>نعمة اليوم</span>
            )}
            <span style={{ color: c.muted }}>القطعة {toArabicNumerals(blessing.order)}</span>
          </div>
          <div className="flex items-baseline justify-between gap-3 mt-0.5">
            <h1 className="m-0 font-serif font-bold text-[27px] leading-[1.35]" style={{ color: c.fg }}>
              {blessing.title}
            </h1>
            <span className="text-xs shrink-0" style={{ color: c.muted }}>{blessing.categoryLabel}</span>
          </div>
          <div className="h-px mt-1.5 mb-2" style={{ background: c.rule }} />
          <p className="m-0 font-serif text-[17px] leading-[1.7]" style={{ color: c.soft }}>
            {blessing.openingLine}
          </p>
        </section>

        {/* 3. One action */}
        <div className="mt-6">
          {isCompletedToday ? (
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShareModalData({ open: true, type: 'ayah' })}
                className="w-14 h-14 rounded-2xl flex items-center justify-center cursor-pointer border"
                style={{ borderColor: c.ghostBorder, color: c.fg }}
                aria-label="مشاركة النعمة"
              >
                <Share2 size={19} />
              </button>
              <button
                type="button"
                onClick={onStartReflection}
                className="flex-1 h-14 rounded-2xl flex items-center justify-center gap-2 cursor-pointer border text-base font-medium"
                style={{ borderColor: c.ghostBorder, color: c.fg }}
              >
                <RotateCcw size={16} aria-hidden="true" /> أعد الاستشعار
              </button>
            </div>
          ) : (
            <PrimaryCta id="btn-start-reflection" />
          )}
        </div>

        {/* 4. Reading, below the fold */}
        <section className="mt-12 flex flex-col gap-3">
          <SectionHead>الآية</SectionHead>
          <p className="m-0 font-quran ayah-text text-2xl leading-[2.15] text-center" style={{ color: c.ayah }}>
            ﴿{blessing.quran.textUthmani}﴾
          </p>
          <span className="text-xs text-center" style={{ color: c.muted }}>
            سورة {blessing.quran.surahName} : {toArabicNumerals(blessing.quran.ayahNumber)}
          </span>
          <div className="flex justify-center gap-1">
            <button
              type="button"
              onClick={() => setShareModalData({ open: true, type: 'ayah' })}
              className="w-11 h-11 flex items-center justify-center cursor-pointer"
              style={{ color: c.muted }}
              aria-label="مشاركة الآية كبطاقة"
            >
              <Share2 size={18} />
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="w-11 h-11 flex items-center justify-center cursor-pointer"
              style={{ color: c.muted }}
              aria-label="نسخ النص"
            >
              {copied ? <Check size={18} style={{ color: c.accent }} /> : <Copy size={18} />}
            </button>
          </div>
        </section>

        {blessing.tadabbur && (
          <section className="mt-10 flex flex-col gap-3">
            <SectionHead>تدبّر</SectionHead>
            <p className="m-0 font-serif text-[19px] leading-[1.95]" style={{ color: c.fg }}>{blessing.tadabbur}</p>
          </section>
        )}

        {blessing.hadith?.text && (
          <section className="mt-10 flex flex-col gap-2">
            <SectionHead>من السنّة</SectionHead>
            <p className="m-0 font-serif text-[19px] leading-[1.9]" style={{ color: c.fg }}>«{blessing.hadith.text}»</p>
            <span className="text-xs" style={{ color: c.muted }}>
              {blessing.hadith.source}{blessing.hadith.grade ? ` (${blessing.hadith.grade})` : ''}
            </span>
          </section>
        )}

        {blessing.scholarQuote?.text && (
          <section className="mt-10 flex flex-col gap-2">
            <SectionHead>فائدة</SectionHead>
            <p className="m-0 font-serif text-[18px] leading-[1.9]" style={{ color: c.soft }}>{blessing.scholarQuote.text}</p>
            <span className="text-xs" style={{ color: c.muted }}>
              {showScholarName ? `${blessing.scholarQuote.scholar}${blessing.scholarQuote.work ? ` (${blessing.scholarQuote.work})` : ''}` : ''}
              {showScholarName && blessing.scholarQuote.attributionType === 'paraphrase' ? ' · ' : ''}
              {blessing.scholarQuote.attributionType === 'paraphrase' ? 'بالمعنى' : ''}
            </span>
          </section>
        )}

        <div className="mt-8 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setShareModalData({ open: true, type: 'tadabbur' })}
            className="h-12 rounded-2xl border text-sm font-medium cursor-pointer"
            style={{ borderColor: c.ghostBorder, color: c.soft }}
          >
            مشاركة كبطاقة
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="h-12 rounded-2xl border text-sm font-medium cursor-pointer"
            style={{ borderColor: c.ghostBorder, color: c.soft }}
          >
            {copied ? 'تم النسخ' : 'نسخ'}
          </button>
        </div>

        <section id="card-daily-inspiration" className="mt-12 flex flex-col gap-2">
          <SectionHead>{inspiration.type === 'hadith' ? 'حديث اليوم' : 'آية اليوم'}</SectionHead>
          <p
            className={`m-0 text-[19px] leading-[1.9] ${inspiration.type === 'quran' ? 'font-quran ayah-text' : 'font-serif'}`}
            style={{ color: inspiration.type === 'quran' ? c.ayah : c.fg }}
          >
            {inspiration.type === 'quran' ? `﴿${inspiration.text}﴾` : `«${inspiration.text}»`}
          </p>
          <span className="text-xs" style={{ color: c.muted }}>{inspiration.source}</span>
        </section>

        {/* 5. The piece again, and a second invitation */}
        {!isCompletedToday && (
          <section className="mt-14 flex flex-col items-center gap-4">
            <ExhibitPiece blessingId={blessing.id} theme={theme} compact className="w-32 h-44 [&>svg]:block rounded-xl overflow-hidden" />
            <p className="m-0 font-serif text-2xl" style={{ color: c.fg }}>والآن، استشعرها.</p>
            <PrimaryCta />
          </section>
        )}
      </div>

      {shareModalData.open && (
        <ShareCardModal
          blessing={blessing}
          type={shareModalData.type}
          onClose={() => setShareModalData({ open: false, type: 'ayah' })}
        />
      )}
    </div>
  );
};

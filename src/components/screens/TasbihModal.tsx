import React, { useState, useEffect } from 'react';
import { X, RotateCcw, Sparkles, Shield } from 'lucide-react';
import { GlassCard } from '../common/GlassCard';
import { useLang, AR_TEXT } from '../../i18n';
import { formatNumber } from '../../i18n/format';
import { dailyDhikrs } from '../../data/dhikr';
import { HisnScreen } from './HisnScreen';
import { HisnCategoryId } from '../../data/hisnAlMuslim';
import { TasbihIcon } from '../layout/BottomTabBar';
import { TasbihAudioPlayer } from './TasbihAudioPlayer';
import { useAdhkarEn, citedNumbers } from '../../i18n/content';
import { EnText, SourcesList } from '../common/ContentTranslation';

export type TasbihSubView = 'counter' | 'hisn';

interface TasbihModalProps {
  onClose?: () => void;
  tasbihCount: number;
  onIncrementTasbih: () => void;
  onResetTasbih: () => void;
  triggerHaptic: (type?: 'light' | 'medium' | 'heavy' | 'success') => void;
  inline?: boolean;
  initialSubView?: TasbihSubView;
  initialHisnCategory?: HisnCategoryId;
}

const DHIKR_PRESETS = [
  'الْحَمْدُ لِلَّهِ',
  'سُبْحَانَ اللَّهِ',
  'اللَّهُ أَكْبَرُ',
  'لا إِلَهَ إِلا اللَّهُ',
  'أَسْتَغْفِرُ اللَّهَ',
  'لا حَوْلَ وَلا قُوَّةَ إِلا بِاللَّهِ',
  'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ'
];

export const TasbihModal: React.FC<TasbihModalProps> = ({
  onClose,
  tasbihCount,
  onIncrementTasbih,
  onResetTasbih,
  triggerHaptic,
  inline = false,
  initialSubView = 'counter',
  initialHisnCategory
}) => {
  const { t, dir } = useLang();
  const [sessionCount, setSessionCount] = useState(0);
  const [selectedDhikr, setSelectedDhikr] = useState(DHIKR_PRESETS[0]);
  const [subView, setSubView] = useState<TasbihSubView>(initialSubView);

  useEffect(() => {
    setSubView(initialSubView);
  }, [initialSubView, initialHisnCategory]);

  // Today's dhikr card with virtue
  const todayDhikr = dailyDhikrs[0];
  const adhkarEn = useAdhkarEn();
  const enDhikr = adhkarEn.dhikr(0);
  const enHeader = adhkarEn.extra('tasbih-header')?.text;

  const handleTap = () => {
    setSessionCount(c => {
      const next = c + 1;
      if (next % 100 === 0) {
        triggerHaptic('heavy');
      } else {
        triggerHaptic('light');
      }
      return next;
    });
    onIncrementTasbih();
  };

  const handleResetSession = () => {
    setSessionCount(0);
    triggerHaptic('medium');
  };

  const tasbihCounterSection = (
    <div className="w-full flex flex-col items-center">
      {/* Dhikr selection chips */}
      <div className="w-full py-4 overflow-x-auto no-scrollbar flex items-center gap-2">
        {DHIKR_PRESETS.map((d) => (
          <button
            key={d}
            {...AR_TEXT}
            onClick={() => setSelectedDhikr(d)}
            className={`px-3.5 py-1.5 rounded-full text-xs whitespace-nowrap transition-all cursor-pointer ${
              selectedDhikr === d
                ? 'bg-[#E4C368] text-[#15152A] font-bold shadow-md'
                : 'bg-[#1E1E38] text-[#AEAECB] hover:text-white border border-[#2E2E4A]'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      {/* Calm Dhikr Audio Player with Reciter Selector & Volume Control */}
      <div className="w-full mb-3">
        <TasbihAudioPlayer
          selectedDhikr={selectedDhikr}
          onSelectDhikr={setSelectedDhikr}
          triggerHaptic={triggerHaptic}
        />
      </div>

      {/* Selected Dhikr Display */}
      <div className="text-center my-2 min-h-[44px] flex items-center justify-center">
        <h3 {...AR_TEXT} className="text-xl sm:text-2xl font-serif font-bold text-[#EDEDF5] tracking-wide">
          {selectedDhikr}
        </h3>
      </div>

      {/* Big Tap Circle */}
      <div className="my-5 flex justify-center">
        <button
          type="button"
          onClick={handleTap}
          id="btn-tasbih-tap"
          style={{
            backgroundColor: 'var(--bg-raised)',
            boxShadow: 'var(--raised-shadow)',
          }}
          className="relative w-48 h-48 sm:w-56 sm:h-56 max-w-[80vw] max-h-[80vw] rounded-full active:scale-95 flex flex-col items-center justify-center transition-all cursor-pointer select-none group"
          aria-label={t('tasbih.tapAria')}
        >
          {/* SVG Progress Ring (0 = empty, 100 = complete, 101 = starts again) */}
          <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 200 200">
            <circle
              cx="100"
              cy="100"
              r="92"
              fill="none"
              stroke="var(--border-hairline)"
              strokeWidth="5"
            />
            {sessionCount > 0 && (
              <circle
                cx="100"
                cy="100"
                r="92"
                fill="none"
                stroke="var(--accent-stroke)"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 92}
                strokeDashoffset={
                  2 * Math.PI * 92 * (1 - ((sessionCount % 100) === 0 ? 100 : (sessionCount % 100)) / 100)
                }
                className="transition-all duration-300 ease-out"
              />
            )}
          </svg>

          <span
            className="relative z-10 text-5xl sm:text-6xl font-bold tracking-wider group-active:scale-105 transition-transform"
            style={{ color: 'var(--text-primary)' }}
          >
            {formatNumber(sessionCount)}
          </span>
          <span
            className="relative z-10 text-xs mt-2 font-semibold"
            style={{ color: 'var(--accent-text)' }}
          >
            {t('tasbih.tapHint')}
          </span>
        </button>
      </div>

      {/* Counters & Virtue card */}
      <div className="w-full space-y-4 pt-2">
        <div className="flex items-center justify-around text-center py-3 px-4 rounded-2xl bg-[#1E1E38]/80 border border-[#2E2E4A]">
          <div>
            <span className="text-xs text-[#AEAECB] block">{t('tasbih.session')}</span>
            <span className="text-base font-bold text-[#EDEDF5]">{formatNumber(sessionCount)}</span>
          </div>
          <div className="w-[1px] h-8 bg-[#2E2E4A]" />
          <div>
            <span className="text-xs text-[#AEAECB] block">{t('tasbih.total')}</span>
            <span className="text-base font-bold text-[#E4C368]">{formatNumber(tasbihCount)}</span>
          </div>
        </div>

        {/* Daily Dhikr with Virtue */}
        {todayDhikr && (
          <GlassCard padding="p-4" className="text-start space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-[#C8A951] font-semibold mb-1">
              <Sparkles size={14} />
              <span>{t('tasbih.virtue')}</span>
            </div>
            <p {...AR_TEXT} className="font-serif text-xs sm:text-sm text-[#EDEDF5]">
              {todayDhikr.text}
            </p>
            {todayDhikr.virtue && (
              <p {...AR_TEXT} className="text-[11px] text-[#AEAECB] leading-relaxed">
                {todayDhikr.virtue}
              </p>
            )}
            {enDhikr && adhkarEn.section && (
              <div className="pt-1 space-y-1">
                <EnText field={enDhikr.text} section={adhkarEn.section} quoted className="text-xs sm:text-sm text-[#EDEDF5]" />
                <EnText field={enDhikr.virtue} section={adhkarEn.section} className="text-[11px] text-[#AEAECB] leading-relaxed" />
                <SourcesList section={adhkarEn.section} nums={citedNumbers([enDhikr.text, enDhikr.virtue])} />
              </div>
            )}
          </GlassCard>
        )}
      </div>
    </div>
  );

  const innerContent = (
    <>
      {/* Top Header */}
      <div className="w-full flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#2E2E4A]/80">
        {inline ? (
          <div className="text-start space-y-0.5">
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#EDEDF5]">
              {t('tasbih.pageTitle')}
            </h1>
            <p {...AR_TEXT} className="text-xs sm:text-sm text-[#AEAECB]">
              أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ
            </p>
            {enHeader?.text && (
              <p lang="en" dir="ltr" className="text-[11px] text-[#AEAECB] italic text-start">
                “{enHeader.text}” ({enHeader.ref})
              </p>
            )}
          </div>
        ) : (
          <>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-[#1E1E38] text-[#AEAECB] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label={t('common.close')}
            >
              <X size={18} />
            </button>

            <h2 className="text-base sm:text-lg font-serif font-bold text-[#EDEDF5]">
              {t('tasbih.modalTitle')}
            </h2>
          </>
        )}

        {subView === 'counter' && (
          <button
            onClick={handleResetSession}
            className="h-9 px-3 rounded-full bg-[#1E1E38] border border-[#2E2E4A] text-[#AEAECB] hover:text-[#EDEDF5] flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer"
            title={t('tasbih.resetSession')}
            aria-label={t('tasbih.resetSession')}
          >
            <RotateCcw size={15} />
            {inline && <span>{t('tasbih.resetSession')}</span>}
          </button>
        )}
      </div>

      {/* Sub-Navigation Switcher inside المسبحة (المسبحة / حصن المسلم) */}
      {inline && (
        <div
          className="w-full grid grid-cols-2 gap-2 p-1.5 mt-4 mb-2 rounded-2xl border"
          style={{
            backgroundColor: 'var(--bg-sunken)',
            borderColor: 'var(--border-hairline)'
          }}
        >
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setSubView('counter');
            }}
            className={`py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              subView === 'counter'
                ? 'bg-[#E4C368] text-[#15152A] shadow-sm'
                : 'text-[#AEAECB] hover:text-[#EDEDF5]'
            }`}
          >
            <TasbihIcon size={17} strokeWidth={subView === 'counter' ? 2.2 : 1.7} />
            <span>{t('tasbih.counterTab')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setSubView('hisn');
            }}
            className={`py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              subView === 'hisn'
                ? 'bg-[#E4C368] text-[#15152A] shadow-sm'
                : 'text-[#AEAECB] hover:text-[#EDEDF5]'
            }`}
          >
            <Shield size={16} strokeWidth={subView === 'hisn' ? 2.2 : 1.8} />
            <span>{t('tasbih.hisnTab')}</span>
          </button>
        </div>
      )}

      {/* Render Selected Sub-View */}
      {!inline || subView === 'counter' ? (
        tasbihCounterSection
      ) : (
        <div className="w-full pt-3">
          <HisnScreen
            embedded={true}
            triggerHaptic={triggerHaptic}
            initialCategory={initialHisnCategory}
          />
        </div>
      )}
    </>
  );

  if (inline) {
    return (
      <div className="w-full pb-28 pt-4 px-4 sm:px-6 max-w-lg md:max-w-2xl lg:max-w-3xl mx-auto flex flex-col items-center animate-fade-in" dir={dir}>
        {innerContent}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in" dir={dir}>
      <div className="relative w-full max-w-md bg-[#15152A] border border-[#2E2E4A] rounded-3xl p-6 shadow-2xl flex flex-col items-center max-h-[92vh] overflow-y-auto">
        {innerContent}
      </div>
    </div>
  );
};


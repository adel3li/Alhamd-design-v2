import React, { useState, useEffect } from 'react';
import { X, Timer, Play, Pause, RotateCcw, Sparkles, Share2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Blessing, IstisharStep } from '../../types';
import { ThreadProgress } from '../common/ThreadProgress';
import { StarLattice } from '../common/StarLattice';
import { CompletionParticles } from '../common/CompletionParticles';
import { ShareCardModal } from '../common/ShareCardModal';
import { SourcedDuaa } from '../common/SourcedDuaa';
import { useLang, AR_TEXT } from '../../i18n';
import { formatCountdown, formatNumber } from '../../i18n/format';
import { trackEvent } from '../../lib/analytics';
import { useStore } from '../../lib/store';
import { ExhibitPiece } from '../exhibit/ExhibitPiece';
import { STEP_ROOM, ROOM_UI } from '../exhibit/room';
import { useContentEn, citedNumbers } from '../../i18n/content';
import { EnText, EnCites, OurText, DraftBadge, SourcesList } from '../common/ContentTranslation';

interface ReflectionModalProps {
  blessing: Blessing;
  onClose: () => void;
  onComplete: (journalText?: string) => void;
  triggerHaptic: (type?: 'light' | 'medium' | 'heavy' | 'success') => void;
}

const TIMER_PRESETS = [
  { labelKey: 'reflection.timerPresets.oneMinute', seconds: 60 },
  { labelKey: 'reflection.timerPresets.threeMinutes', seconds: 180 },
  { labelKey: 'reflection.timerPresets.fiveMinutes', seconds: 300 },
] as const;

export const ReflectionModal: React.FC<ReflectionModalProps> = ({
  blessing,
  onClose,
  onComplete,
  triggerHaptic
}) => {
  const { t, dir } = useLang();
  // Steps: 0 to 4 are istishar steps, 5 is the journal step, 6 is completion overlay
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [sentenceIdx, setSentenceIdx] = useState(0);
  const [canAdvance, setCanAdvance] = useState(false);
  const [journalText, setJournalText] = useState('');
  const [dhikrCount, setDhikrCount] = useState(0);
  const [showAcceptedOverlay, setShowAcceptedOverlay] = useState(false);

  // Optional Relaxation & Tadabbur Timer State
  const [showTimerPanel, setShowTimerPanel] = useState(false);
  const [timerDuration, setTimerDuration] = useState<number>(60);
  const [timerRemaining, setTimerRemaining] = useState<number>(60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerCompleted, setTimerCompleted] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const { theme: storeTheme } = useStore();
  const roomTheme: 'dark' | 'light' = storeTheme === 'light' ? 'light' : 'dark';

  const steps = blessing.istisharSteps || [];
  const currentStep: IstisharStep | undefined = steps[currentStepIdx];
  const isJournalStep = currentStepIdx === steps.length;

  // English replaces the Arabic of our own step text when it exists; otherwise the Arabic shows.
  const enLoc = useContentEn().blessing(blessing.id);
  const en = enLoc?.value;
  const enSection = enLoc?.section;
  const enStep = en?.istisharSteps?.[currentStepIdx];
  const stepIsEn = Boolean(enStep?.text);

  // Split text into sentences for peaceful pacing
  const sentences = currentStep
    ? (stepIsEn ? enStep!.text : currentStep.text)
        .replace(/([.،؟!…])\s+/g, '$1\n')
        .split('\n')
        .map(s => s.trim())
        .filter(Boolean)
    : [];

  // M:SS in the UI language's digits
  const formatArabicTime = (totalSec: number) => formatCountdown(totalSec);

  // Optional Tadabbur Countdown Interval
  useEffect(() => {
    if (!isTimerRunning) return;

    const countdown = setInterval(() => {
      setTimerRemaining(prev => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          setTimerCompleted(true);
          triggerHaptic('success');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(countdown);
  }, [isTimerRunning, triggerHaptic]);

  const handleSelectPreset = (seconds: number) => {
    triggerHaptic('light');
    setTimerDuration(seconds);
    setTimerRemaining(seconds);
    setTimerCompleted(false);
    setIsTimerRunning(true);
  };

  const toggleTimerRunning = () => {
    triggerHaptic('light');
    if (timerRemaining === 0) {
      setTimerRemaining(timerDuration);
      setTimerCompleted(false);
      setIsTimerRunning(true);
    } else {
      setIsTimerRunning(r => !r);
    }
  };

  const resetRelaxTimer = () => {
    triggerHaptic('light');
    setIsTimerRunning(false);
    setTimerCompleted(false);
    setTimerRemaining(timerDuration);
  };

  // Consent-gated, metadata-only: which blessing, and which of the five steps was reached.
  useEffect(() => {
    trackEvent('reflection_started', { blessing_id: blessing.id });
  }, [blessing.id]);

  useEffect(() => {
    if (!currentStep) return;
    trackEvent('reflection_step_viewed', {
      blessing_id: blessing.id,
      step_index: currentStepIdx,
      step_type: currentStep.type
    });
  }, [blessing.id, currentStepIdx, currentStep?.type]);

  // Reset sentence index on step change and pace through sentences
  useEffect(() => {
    if (isJournalStep || showAcceptedOverlay) return;

    setSentenceIdx(0);
    setCanAdvance(false);

    let sIndex = 0;
    const interval = setInterval(() => {
      sIndex++;
      if (sIndex < sentences.length) {
        // Only ever reveal more: the step's duration timer may have shown the whole text already.
        setSentenceIdx((shown) => Math.max(shown, sIndex));
      } else {
        setCanAdvance(true);
        clearInterval(interval);
      }
    }, 2800);

    // Fallback timer based on durationSec
    const durationMs = ((currentStep?.durationSec || 12) * 1000);
    const advanceTimer = setTimeout(() => {
      setCanAdvance(true);
      setSentenceIdx(sentences.length - 1);
    }, durationMs);

    return () => {
      clearInterval(interval);
      clearTimeout(advanceTimer);
    };
  }, [currentStepIdx, isJournalStep, showAcceptedOverlay, sentences.length, currentStep?.durationSec]);

  // Step ambient background colors according to token design
  const getStepBgClass = () => {
    if (isJournalStep) return 'bg-[#15152A]';
    if (!currentStep) return 'bg-[#15152A]';
    switch (currentStep.type) {
      case 'ground': return 'bg-[#15152A]';
      case 'visualize': return 'bg-[#111126]';
      case 'deepen': return 'bg-[#0C0C1C]';
      case 'return': return 'bg-[#15152A]';
      case 'hamd': return 'bg-[#15152A]';
      default: return 'bg-[#15152A]';
    }
  };

  const handleNext = () => {
    triggerHaptic('light');
    if (currentStepIdx < steps.length - 1) {
      setCurrentStepIdx(i => i + 1);
    } else if (currentStepIdx === steps.length - 1) {
      // Step 5 (hamd) completed -> go to journal step
      setCurrentStepIdx(steps.length);
    }
  };

  const handleFinishJournal = (saveText: boolean) => {
    setShowAcceptedOverlay(true);
    triggerHaptic('success');
    trackEvent('reflection_completed', { blessing_id: blessing.id });

    setTimeout(() => {
      onComplete(saveText && journalText.trim() ? journalText.trim() : undefined);
    }, 2200);
  };

  const handleDhikrTap = () => {
    setDhikrCount(c => {
      const next = c + 1;
      if (next % 100 === 0) {
        triggerHaptic('heavy');
      } else {
        triggerHaptic('light');
      }
      return next;
    });
  };

  const inRoom = isJournalStep || Boolean(currentStep);

  const timerProgress = timerDuration > 0 ? (timerDuration - timerRemaining) / timerDuration : 0;
  const circleRadius = 42;
  const circleCircumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset = circleCircumference * (1 - timerProgress);

  // Serene Completion Overlay with Gentle Floating Particles
  if (showAcceptedOverlay) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center text-center p-6 animate-fade-in overflow-hidden" dir={dir} style={{ background: ROOM_UI[roomTheme].page }}>
        <CompletionParticles count={36} />

        {/* The piece, back on its plinth in warm light */}
        <ExhibitPiece
          blessingId={blessing.id}
          theme={roomTheme}
          state="return"
          compact
          className="relative z-10 w-40 h-56 mb-7 rounded-2xl overflow-hidden [&>svg]:block animate-scale-up"
        />

        <motion.h2
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="relative z-10 text-3xl font-serif font-bold text-[#EDEDF5] mb-2"
        >
          {t('reflection.acceptedTitle')}
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="relative z-10 text-sm text-[#AEAECB]"
        >
          {t('reflection.acceptedBody')}
        </motion.p>
      </div>
    );
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col justify-between p-6 sm:p-8 transition-colors duration-700 ease-in-out overflow-y-auto ${inRoom ? '' : getStepBgClass()}`}
      style={inRoom ? { background: ROOM_UI[roomTheme].page } : undefined}
      dir={dir}
    >
      {inRoom ? (
        /* The room fills the top of the screen; the header floats over it. In the journal the piece stays, smaller. */
        <div className={`absolute inset-x-0 top-0 pointer-events-none ${isJournalStep ? 'h-[min(30vh,260px)]' : 'h-[min(52vh,450px)]'}`} aria-hidden="true">
          <ExhibitPiece
            key={isJournalStep ? 'journal' : STEP_ROOM[currentStep?.type ?? 'ground'] ?? 'present'}
            blessingId={blessing.id}
            theme={roomTheme}
            state={isJournalStep ? 'return' : STEP_ROOM[currentStep?.type ?? 'ground'] ?? 'present'}
            band={isJournalStep}
            className="w-full h-full [&>svg]:block animate-fade-in"
          />
        </div>
      ) : (
        <StarLattice opacity={currentStep?.type === 'deepen' ? 0.015 : 0.045} />
      )}

      {/* Top Header: Close, Progress, and Optional Relaxation Timer Button */}
      <div className="relative z-20 w-full max-w-lg mx-auto flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 text-[#AEAECB] hover:text-white flex items-center justify-center transition-colors"
            aria-label={t('reflection.close')}
          >
            <X size={20} />
          </button>

          {/* Thread Progress (growing leftward from right dot) */}
          {!isJournalStep ? (
            <ThreadProgress
              currentStep={currentStepIdx + 1}
              totalSteps={steps.length}
              width={130}
            />
          ) : (
            <span className="text-xs font-semibold text-[#C8A951] bg-[#C8A951]/10 px-3 py-1 rounded-full border border-[#C8A951]/30">
              {t('reflection.closingChip')}
            </span>
          )}

          {/* Share & Optional Relaxation Timer Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setShowShareModal(true);
              }}
              className="h-10 px-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#C8A951]/50 text-[#E4C368] flex items-center gap-1.5 text-xs font-semibold transition-all cursor-pointer"
              aria-label={t('home.shareBlessing')}
              title={t('reflection.shareTitle')}
            >
              <Share2 size={15} />
              <span>{t('common.share')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setShowTimerPanel(prev => !prev);
              }}
              className={`h-10 px-3 rounded-full flex items-center gap-1.5 text-xs font-medium transition-all border cursor-pointer ${
                showTimerPanel || isTimerRunning
                  ? 'bg-[#C8A951]/15 border-[#C8A951]/50 text-[#E4C368] shadow-[0_0_15px_rgba(200,169,81,0.2)]'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-[#AEAECB] hover:text-white'
              }`}
              aria-label={t('reflection.timerAria')}
              title={t('reflection.timerTitle')}
            >
              <Timer size={16} className={isTimerRunning ? 'animate-pulse text-[#E4C368]' : ''} />
              <span className="hidden sm:inline">
                {isTimerRunning || timerRemaining < timerDuration
                  ? formatArabicTime(timerRemaining)
                  : t('reflection.timerButton')}
              </span>
              {(isTimerRunning || timerRemaining < timerDuration) && (
                <span className="sm:hidden font-mono font-bold">
                  {formatArabicTime(timerRemaining)}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Relaxation & Tadabbur Timer Panel */}
        <AnimatePresence>
          {showTimerPanel && (
            <motion.div
              initial={{ opacity: 0, y: -10, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -10, height: 0 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="overflow-hidden"
            >
              <div className="p-4 rounded-2xl bg-[#1E1E38]/90 backdrop-blur-md border border-[#C8A951]/30 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles size={14} className="text-[#E4C368]" />
                    <span className="text-xs font-semibold text-[#EDEDF5]">
                      {t('reflection.timerPanelTitle')}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#AEAECB]">
                    {timerCompleted
                      ? t('reflection.timerDone')
                      : isTimerRunning
                      ? t('reflection.timerRunning')
                      : t('reflection.timerIdle')}
                  </span>
                </div>

                {/* Preset Pills + Circular Countdown & Controls */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  {/* Duration Presets */}
                  <div className="flex items-center gap-2 w-full sm:w-auto justify-center">
                    {TIMER_PRESETS.map(preset => {
                      const active = timerDuration === preset.seconds;
                      return (
                        <button
                          key={preset.seconds}
                          onClick={() => handleSelectPreset(preset.seconds)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                            active
                              ? 'bg-[#C8A951] text-[#111126] font-bold shadow-sm'
                              : 'bg-[#15152A]/80 text-[#AEAECB] hover:text-white border border-[#2E2E4A]'
                          }`}
                        >
                          {t(preset.labelKey)}
                        </button>
                      );
                    })}
                  </div>

                  {/* Circular Ring & Play/Pause/Reset */}
                  <div className="flex items-center gap-4">
                    <div className="relative w-24 h-24 flex items-center justify-center">
                      {/* Breathing halo when running */}
                      {isTimerRunning && (
                        <motion.div
                          className="absolute inset-1 rounded-full blur-md pointer-events-none"
                          style={{ backgroundColor: 'var(--ayah-border)' }}
                          animate={{ scale: [0.92, 1.12, 0.92], opacity: [0.3, 0.7, 0.3] }}
                          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                        />
                      )}
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                        <circle
                          cx="50"
                          cy="50"
                          r={circleRadius}
                          fill="transparent"
                          stroke="var(--border-hairline)"
                          strokeWidth="5"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r={circleRadius}
                          fill="transparent"
                          stroke="var(--accent-stroke)"
                          strokeWidth="5"
                          strokeLinecap="round"
                          strokeDasharray={circleCircumference}
                          strokeDashoffset={strokeDashoffset}
                          className="transition-all duration-700 ease-linear"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span
                          className="text-base font-bold tracking-wider"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {formatArabicTime(timerRemaining)}
                        </span>
                        {timerCompleted && (
                          <span
                            className="text-[10px] font-medium"
                            style={{ color: 'var(--accent-text)' }}
                          >
                            {t('reflection.timerFinishedBadge')}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={toggleTimerRunning}
                        className="w-10 h-10 rounded-xl bg-[#6C63FF] hover:bg-[#594DFF] text-white flex items-center justify-center transition-transform active:scale-95 shadow-md shadow-[#6C63FF]/25 cursor-pointer"
                        aria-label={isTimerRunning ? t('reflection.pauseTimer') : t('reflection.startTimer')}
                      >
                        {isTimerRunning ? <Pause size={18} /> : <Play size={18} />}
                      </button>
                      <button
                        onClick={resetRelaxTimer}
                        className="w-10 h-10 rounded-xl bg-[#15152A] hover:bg-[#2E2E4A] text-[#AEAECB] hover:text-white border border-[#2E2E4A] flex items-center justify-center transition-colors cursor-pointer"
                        aria-label={t('reflection.resetTimer')}
                      >
                        <RotateCcw size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Main Content Area */}
      <div className={`relative z-10 w-full max-w-md mx-auto flex flex-col items-center text-center px-4 py-4 ${isJournalStep ? 'mt-[min(22vh,190px)] mb-auto' : inRoom ? 'mt-[min(42vh,360px)] mb-auto' : 'my-auto'}`}>
        {!isJournalStep && currentStep ? (
          <div className="space-y-4 w-full animate-fade-in">
            {/* Step label, as on the room's wall */}
            <span className="inline-block text-sm font-semibold" style={{ color: ROOM_UI[roomTheme].label }}>
              {t(`reflection.steps.${currentStep.type}`)}
            </span>

            {enSection && currentStepIdx === 0 && (
              <div>
                <DraftBadge section={enSection} />
              </div>
            )}
            {/* Step Sentence by Sentence Display */}
            <div className="min-h-[150px] flex flex-col items-center justify-start">
              {stepIsEn ? (
                <p lang="en" dir="ltr" className="text-xl sm:text-2xl font-serif leading-[1.7] font-medium transition-all duration-500" style={{ color: ROOM_UI[roomTheme].text }}>
                  {sentences.slice(0, sentenceIdx + 1).join(' ')}
                  {sentenceIdx >= sentences.length - 1 && enSection && <EnCites field={enStep} section={enSection} />}
                </p>
              ) : (
                <p {...AR_TEXT} className="text-[25px] sm:text-3xl font-serif leading-[1.8] font-medium transition-all duration-500" style={{ color: ROOM_UI[roomTheme].text }}>
                  {sentences.slice(0, sentenceIdx + 1).join(' ')}
                </p>
              )}
              {!stepIsEn && enStep && enSection && <EnText field={enStep} section={enSection} />}
            </div>

            {/* Special Hamd Step: Sacred Duaa Display */}
            {currentStep.type === 'hamd' && blessing.duaa && (
              <div className="mt-4 p-5 sm:p-6 rounded-2xl bg-[#1E1E38]/90 border border-[#C8A951]/30 animate-fade-in shadow-lg">
                <span className="text-sm font-bold text-[#E4C368] block mb-2">{t('reflection.duaaOfDay')}</span>
                <p {...AR_TEXT} className="font-serif text-[#EDEDF5] text-xl sm:text-2xl leading-[2.0]">
                  «{blessing.duaa}»
                </p>
                {en?.duaa && enSection && (
                  <div className="mt-2">
                    <EnText field={en.duaa} section={enSection} quoted className="text-sm sm:text-base text-[#C7C4D8] leading-relaxed" />
                  </div>
                )}
              </div>
            )}
            {currentStep.type === 'hamd' && <SourcedDuaa duaa={blessing.duaaSourced} en={en?.duaaSourced} section={enSection} />}
            {currentStep.type === 'hamd' && en && enSection && (
              <SourcesList section={enSection} nums={citedNumbers([...(en.istisharSteps ?? []), en.duaa, en.duaaSourced])} />
            )}
          </div>
        ) : (
          /* Step 6: Journal Step */
          <div className="w-full space-y-6 animate-fade-in text-start">
            <div className="text-center space-y-2">
              <h3 className="text-2xl sm:text-3xl font-serif font-bold text-[#EDEDF5]">
                {t('reflection.journalTitle')}
              </h3>
              <OurText field={blessing.journalPrompt ? en?.journalPrompt : undefined} section={enSection} className="text-sm sm:text-base text-[#AEAECB]">
                <p {...(blessing.journalPrompt ? AR_TEXT : {})} className="text-sm sm:text-base text-[#AEAECB]">
                  {blessing.journalPrompt || t('reflection.journalPromptDefault')}
                </p>
              </OurText>
            </div>

            {/* Textarea */}
            <div className="relative">
              <textarea
                value={journalText}
                onChange={e => setJournalText(e.target.value)}
                placeholder={t('reflection.journalPlaceholder')}
                dir="auto"
                rows={3}
                className="w-full p-4 rounded-2xl bg-[#1E1E38]/90 border border-[#2E2E4A] focus:border-[#C8A951] text-[#EDEDF5] placeholder-[#AEAECB]/50 text-base leading-[1.9] outline-none transition-colors resize-none"
              />
            </div>

            {/* Tap-to-count "الحمد لله" Dhikr Circle */}
            <div className="flex flex-col items-center justify-center pt-2">
              <span className="text-xs font-medium text-[#AEAECB] mb-2.5">
                {t('reflection.closingDhikr')}
                {t('reflection.dhikrTransliteration') && ` · ${t('reflection.dhikrTransliteration')}`}
              </span>
              <button
                type="button"
                onClick={handleDhikrTap}
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  boxShadow: 'var(--raised-shadow)',
                }}
                className="relative w-28 h-28 rounded-full active:scale-95 flex flex-col items-center justify-center transition-all cursor-pointer select-none group"
              >
                {/* SVG Ring Track & Progress (0 = empty, 100 = full, 101 = 1/100) */}
                <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 112 112">
                  <circle
                    cx="56"
                    cy="56"
                    r="51"
                    fill="none"
                    stroke="var(--border-hairline)"
                    strokeWidth="3"
                  />
                  {dhikrCount > 0 && (
                    <circle
                      cx="56"
                      cy="56"
                      r="51"
                      fill="none"
                      stroke="var(--accent-stroke)"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 51}
                      strokeDashoffset={
                        2 * Math.PI * 51 * (1 - ((dhikrCount % 100) === 0 ? 100 : (dhikrCount % 100)) / 100)
                      }
                      className="transition-all duration-300 ease-out"
                    />
                  )}
                </svg>

                <span
                  {...AR_TEXT}
                  className="relative z-10 font-serif text-base font-bold group-hover:scale-105 transition-transform"
                  style={{ color: 'var(--accent-text)' }}
                >
                  الحمد لله
                </span>
                <span
                  className="relative z-10 text-lg font-bold mt-1 leading-none"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {formatNumber(dhikrCount)}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom CTA Area */}
      <div className="relative z-10 w-full max-w-md mx-auto pt-4">
        {!isJournalStep ? (
          <button
            onClick={handleNext}
            disabled={!canAdvance}
            className={`w-full h-14 px-6 rounded-2xl font-semibold text-lg transition-all duration-300 ${
              canAdvance ? 'active:scale-[0.98] cursor-pointer' : 'cursor-not-allowed opacity-45'
            }`}
            style={{ background: ROOM_UI[roomTheme].ctaBg, color: ROOM_UI[roomTheme].ctaFg }}
          >
            {currentStep?.type === 'hamd' ? t('reflection.hamdButton') : t('common.next')}
          </button>
        ) : (
          <div className="space-y-3">
            <button
              onClick={() => handleFinishJournal(true)}
              className="w-full h-14 px-6 rounded-2xl font-semibold text-lg transition-all active:scale-[0.98] cursor-pointer"
              style={{ background: ROOM_UI[roomTheme].ctaBg, color: ROOM_UI[roomTheme].ctaFg }}
            >
              {journalText.trim() ? t('reflection.saveToJournal') : t('reflection.finish')}
            </button>
            <button
              onClick={() => handleFinishJournal(false)}
              className="w-full py-2.5 text-xs text-[#AEAECB] hover:text-white transition-colors text-center block"
            >
              {t('reflection.later')}
            </button>
          </div>
        )}
      </div>

      {/* Share Blessing Modal */}
      {showShareModal && (
        <ShareCardModal
          blessing={blessing}
          type="tadabbur"
          onClose={() => setShowShareModal(false)}
        />
      )}
    </div>
  );
};


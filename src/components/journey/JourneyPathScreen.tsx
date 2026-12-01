import React, { useState, useEffect, useRef } from 'react';
import {
  Check,
  SlidersHorizontal,
  BookOpen,
  X,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Copy,
  Share2,
  Sparkles,
  CheckCircle2,
  RotateCcw,
  Trash2
} from 'lucide-react';
import { getBlessingById } from '../../data/loader';
import { useStore, JourneyStage } from '../../lib/store';
import {
  isPremium,
  getDeveloperPremiumSync,
  ENTITLEMENT_CHANGED_EVENT,
  FREE_STATION_LIMIT,
  isBeyondFreeLimit
} from '../../lib/entitlements';
import {
  hasCompletedJourneyOnboarding,
  getStageContent,
  getStationContent,
  makeStationId
} from '../../lib/journeyStore';
import {
  getStationDraft,
  setStationDraft,
  clearStationDraft,
  clearMuhasabaDraft
} from '../../lib/journeyDrafts';
import { useDialog } from '../../lib/useDialog';
import { useLocalDay } from '../../lib/dates';
import { trackJourneyEvent } from '../../lib/analytics';
import { toArabicNumerals } from '../../lib/arabic';
import { useLang, AR_TEXT } from '../../i18n';
import { formatNumber } from '../../i18n/format';
import { categoryName } from '../../i18n/categories';
import { GlassCard } from '../common/GlassCard';
import { ShareCardModal } from '../common/ShareCardModal';
import { JourneyOnboarding } from './JourneyOnboarding';
import { JourneyStationFlow } from './JourneyStationFlow';
import { JourneyMuhasabaScreen } from './JourneyMuhasabaScreen';
import { PremiumPaywallScreen } from './PremiumPaywallScreen';
import { JourneyWeeklyProgressChart } from './JourneyWeeklyProgressChart';
import { ReflectionCategoryCharts } from '../common/ReflectionCategoryCharts';
import { EnText, OurText, DraftBadge, SourcesList } from '../common/ContentTranslation';
import { useContentEn, citedNumbers } from '../../i18n/content';

interface CurvedPathConnectorProps {
  /** Horizontal offset (px) of the upper node */
  fromOffsetPx: number;
  /** Horizontal offset (px) of the lower node */
  toOffsetPx: number;
  /** Visual state of this path segment (remembering that ascent is from bottom to top) */
  status: 'completed' | 'ascending' | 'upcoming';
  /** Unique id for SVG gradient definitions */
  gradientId: string;
  /** Optional height of the connector in pixels */
  height?: number;
}

/**
 * Delicate cubic-bezier SVG connector between two vertically adjacent stations.
 * Uses dir="ltr" on the SVG container so horizontal coordinates align 1:1 with CSS translateX(px).
 */
const CurvedPathConnector: React.FC<CurvedPathConnectorProps> = ({
  fromOffsetPx,
  toOffsetPx,
  status,
  gradientId,
  height = 64
}) => {
  const width = 240;
  const centerX = width / 2;
  const x1 = centerX + fromOffsetPx;
  const x2 = centerX + toOffsetPx;
  const y1 = 3;
  const y2 = height - 3;
  const midY = height / 2;
  const midX = (x1 + x2) / 2;

  // Smooth vertical S-curve from upper station (x1, y1) to lower station (x2, y2)
  const pathD = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;

  return (
    <svg
      style={{ direction: 'ltr' }}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden="true"
      className="overflow-visible pointer-events-none select-none my-0.5 shrink-0"
    >
      {status === 'ascending' && (
        <defs>
          <linearGradient id={gradientId} x1={x2} y1={y2} x2={x1} y2={y1} gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6C63FF" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#9D97FF" stopOpacity="0.9" />
          </linearGradient>
        </defs>
      )}

      {/* Soft ambient under-glow for completed or active ascending segments */}
      {(status === 'completed' || status === 'ascending') && (
        <path
          d={pathD}
          stroke="#6C63FF"
          strokeOpacity={status === 'ascending' ? 0.2 : 0.12}
          strokeWidth={5}
          strokeLinecap="round"
        />
      )}

      {/* Primary delicate curved line */}
      {status === 'completed' && (
        <>
          <path
            d={pathD}
            stroke="#6C63FF"
            strokeOpacity={0.55}
            strokeWidth={1.75}
            strokeLinecap="round"
          />
          {/* Quiet mid-curve breath dot */}
          <circle
            cx={midX}
            cy={midY}
            r={2}
            fill="#6C63FF"
            fillOpacity={0.5}
          />
        </>
      )}

      {status === 'ascending' && (
        <>
          <path
            d={pathD}
            stroke={`url(#${gradientId})`}
            strokeWidth={1.85}
            strokeLinecap="round"
          />
          <circle
            cx={x1}
            cy={y1}
            r={2.2}
            fill="#9D97FF"
            fillOpacity={0.85}
          />
          <circle
            cx={x2}
            cy={y2}
            r={2}
            fill="#6C63FF"
            fillOpacity={0.65}
          />
        </>
      )}

      {status === 'upcoming' && (
        <>
          <path
            d={pathD}
            stroke="#2E2E4A"
            strokeWidth={1.5}
            strokeDasharray="3 6"
            strokeLinecap="round"
          />
          {/* Tiny hollow midpoint dot to reinforce quiet continuity */}
          <circle
            cx={midX}
            cy={midY}
            r={1.75}
            fill="#15152A"
            stroke="#2E2E4A"
            strokeWidth={1.2}
          />
        </>
      )}
    </svg>
  );
};

export const JourneyPathScreen: React.FC = () => {
  const { t, dir } = useLang();
  const contentEn = useContentEn();
  const {
    journeyState: state,
    completeJourneyOnboardingState,
    completeJourneyStationState,
    saveJourneyStageMuhasaba,
    saveJourneyStationJournal,
    notificationTime,
    setNotificationTime,
    setNotificationsEnabled,
    addJournalEntry,
    triggerHaptic
  } = useStore();

  const [premiumStatus, setPremiumStatus] = useState<boolean>(() => getDeveloperPremiumSync());
  // First visit: start with the set-up (themes, pace, reminder). It used to open
  // only from the paywall's unlock, so a user who entered any other way never saw it.
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => !hasCompletedJourneyOnboarding());
  const [showPaywall, setShowPaywall] = useState<boolean>(false);
  const [paywallContext, setPaywallContext] = useState<{
    reason: 'free_limit_reached' | 'preview';
    targetStationTitle?: string;
  }>({ reason: 'free_limit_reached' });

  const openPaywall = (
    reason: 'free_limit_reached' | 'preview' = 'free_limit_reached',
    targetStationTitle?: string
  ) => {
    setPaywallContext({ reason, targetStationTitle });
    setShowPaywall(true);
  };

  // Active station session
  const [activeSession, setActiveSession] = useState<{
    stageId: string;
    stageTitle: string;
    stationIndex: number;
    stationId: string;
    blessingId: string;
  } | null>(null);

  // Active Muhasaba screen
  const [activeMuhasabaStageId, setActiveMuhasabaStageId] = useState<string | null>(null);

  // Station & blessing detail popup modal
  const [inspectedStation, setInspectedStation] = useState<{
    stageId: string;
    stageTitle: string;
    stationIndex: number;
    stationId: string;
    blessingId: string;
  } | null>(null);
  const [showPopupTadabbur, setShowPopupTadabbur] = useState<boolean>(false);
  const [copiedPopupBlessing, setCopiedPopupBlessing] = useState<boolean>(false);
  const [popupShareModalData, setPopupShareModalData] = useState<{
    open: boolean;
    type: 'ayah' | 'tadabbur';
  }>({ open: false, type: 'ayah' });
  const [confirmDeleteNote, setConfirmDeleteNote] = useState<boolean>(false);
  const [journeyTab, setJourneyTab] = useState<'path' | 'stats'>('path');
  const [activeStageIdView, setActiveStageIdView] = useState<string | null>(null);

  // Reset collapsible Tadabbur section when switching inspected station
  useEffect(() => {
    setShowPopupTadabbur(false);
    setCopiedPopupBlessing(false);
    setConfirmDeleteNote(false);
  }, [inspectedStation?.stationId]);

  // Timeouts started by this screen, cleared when it unmounts.
  const pendingTimersRef = useRef<number[]>([]);
  useEffect(() => {
    return () => {
      pendingTimersRef.current.forEach((id) => window.clearTimeout(id));
      pendingTimersRef.current = [];
    };
  }, []);

  // The station preview is a modal dialog: focus stays inside it and Escape closes it.
  // While the share card is open on top of it, the share card owns the keyboard.
  const previewDialogRef = useDialog<HTMLDivElement>({
    onClose: () => setInspectedStation(null),
    active: Boolean(inspectedStation) && !popupShareModalData.open,
    focusKey: inspectedStation?.stationId
  });

  const currentStationRef = useRef<HTMLDivElement | null>(null);

  // Check entitlement and listen for changes
  useEffect(() => {
    let mounted = true;
    const check = async () => {
      const prem = await isPremium();
      if (!mounted) return;
      setPremiumStatus(prem);
    };
    check();

    const handleEntitlementChange = () => {
      check();
    };

    window.addEventListener(ENTITLEMENT_CHANGED_EVENT, handleEntitlementChange);
    return () => {
      mounted = false;
      window.removeEventListener(ENTITLEMENT_CHANGED_EVENT, handleEntitlementChange);
    };
  }, []);

  // Determine revealed stages:
  // Free users: first stage only.
  // Premium users: Stage 0 is always revealed; Stage k is revealed once Stage k-1 has all 7 stations completed AND muhasaba[stage_{k-1}.id] is completed.
  const revealedStages = React.useMemo(() => {
    if (!premiumStatus) {
      return state.stages.slice(0, 1);
    }
    const list: JourneyStage[] = [];
    for (let i = 0; i < state.stages.length; i++) {
      const stg = state.stages[i];
      list.push(stg);
      const all7Done = stg.stationBlessingIds.every((_, idx) =>
        Boolean(state.completed[makeStationId(stg.id, idx)])
      );
      const muhasabaDone = Boolean(state.muhasaba[stg.id]);
      if (!all7Done || !muhasabaDone) {
        break;
      }
    }
    return list;
  }, [state.stages, state.completed, state.muhasaba, premiumStatus]);

  // Find current location pointer (first uncompleted station across stages)
  const currentPointer = React.useMemo(() => {
    for (let sIdx = 0; sIdx < state.stages.length; sIdx++) {
      const stg = state.stages[sIdx];
      for (let stIdx = 0; stIdx < stg.stationBlessingIds.length; stIdx++) {
        const stId = makeStationId(stg.id, stIdx);
        if (!state.completed[stId]) {
          return {
            stageIndex: sIdx,
            stage: stg,
            stationIndex: stIdx,
            stationNumber: stIdx + 1,
            stationId: stId,
            blessingId: stg.stationBlessingIds[stIdx],
            allCompleted: false
          };
        }
      }
    }
    // All stages completed
    const lastStage = state.stages[state.stages.length - 1];
    return {
      stageIndex: state.stages.length - 1,
      stage: lastStage,
      stationIndex: lastStage.stationBlessingIds.length - 1,
      stationNumber: lastStage.stationBlessingIds.length,
      stationId: makeStationId(lastStage.id, lastStage.stationBlessingIds.length - 1),
      blessingId: lastStage.stationBlessingIds[lastStage.stationBlessingIds.length - 1],
      allCompleted: true
    };
  }, [state.stages, state.completed]);

  // Completed stations on the current path. A completion kept from a theme the
  // user later deselected is not counted.
  const totalCompletedCount = state.stages.reduce(
    (count, stg) =>
      count +
      stg.stationBlessingIds.filter((_, idx) => Boolean(state.completed[makeStationId(stg.id, idx)]))
        .length,
    0
  );
  const freeTasteLimitReached = !premiumStatus && totalCompletedCount >= FREE_STATION_LIMIT;
  // The day's count belongs to the day it was recorded on: after midnight it no
  // longer applies, even if the app stayed open and nothing has reset it yet.
  const today = useLocalDay();
  const dailyPaceReached = state.lastUnlockDate === today && state.unlockedTodayCount >= state.pace;

  // Scroll to current station softly on initial render
  useEffect(() => {
    if (!showOnboarding && currentStationRef.current) {
      const timer = setTimeout(() => {
        currentStationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [showOnboarding]);

  const handleOnboardingComplete = (params: {
    focusThemes: string[];
    pace: 1 | 2;
    reminderTime: string | null;
  }) => {
    const isFirstSetUp = !hasCompletedJourneyOnboarding();
    completeJourneyOnboardingState(params);
    if (params.reminderTime) {
      setNotificationTime(params.reminderTime);
      setNotificationsEnabled(true);
    }
    // Later edits to the preferences are not a new onboarding.
    if (isFirstSetUp) {
      trackJourneyEvent('journey_onboarded', {
        themes_count: params.focusThemes.length,
        pace: params.pace
      });
    }
    setShowOnboarding(false);
    triggerHaptic('success');
  };

  const handleSelectStation = (
    stage: JourneyStage,
    stationIndex: number
  ) => {
    triggerHaptic('light');
    const stationId = makeStationId(stage.id, stationIndex);
    setInspectedStation({
      stageId: stage.id,
      stageTitle: stage.title,
      stationIndex,
      stationId,
      blessingId: stage.stationBlessingIds[stationIndex]
    });
  };

  const persistStationCompletion = (
    session: {
      stageId: string;
      stageTitle: string;
      stationIndex: number;
      stationId: string;
      blessingId: string;
    },
    journalText?: string
  ) => {
    const { stageId, stationIndex, stationId, blessingId } = session;
    const alreadyCompleted = Boolean(state.completed[stationId]);

    const updatedState = completeJourneyStationState({
      stationId,
      journalText
    });

    // Copy the note into the main journal once. This function runs when the
    // station is completed and again when the user returns to the path, with
    // the same text; a replay with the note unchanged must not add a copy either.
    const trimmedText = journalText?.trim() ?? '';
    const alreadyInJournal = (state.journal[stationId] ?? '').trim() === trimmedText;
    if (trimmedText.length > 0 && !alreadyInJournal) {
      const blessing = getBlessingById(blessingId);
      addJournalEntry({
        blessingId,
        shortTitle: blessing?.shortTitle || blessing?.title || 'محطة تأمل',
        categoryLabel: blessing?.categoryLabel || 'رحلتي',
        text: trimmedText
      });
    }

    clearStationDraft(stationId);

    if (!alreadyCompleted) {
      trackJourneyEvent('journey_station_completed', {
        stage_id: stageId,
        station_index: stationIndex + 1
      });
    }

    triggerHaptic('success');
    return updatedState;
  };

  /**
   * Computes previous/next navigation availability within the same stage (منزل),
   * strictly adhering to the original path order, daily pacing, and free-tier rules.
   */
  const getIntraStageNavigation = (stageId: string, stationIndex: number) => {
    const stageObj = state.stages.find((s) => s.id === stageId);
    if (!stageObj) {
      return {
        totalStations: 7,
        isCurrentStationCompleted: false,
        canNavigatePrev: false,
        canNavigateNext: false,
        isNextBlockedByFree: false,
        prevStationTitle: undefined as string | undefined,
        nextStationTitle: undefined as string | undefined,
        nextBlockedReason: ''
      };
    }

    const totalStations = stageObj.stationBlessingIds.length;
    const currentStationId = makeStationId(stageObj.id, stationIndex);
    const isCurrentStationCompleted = Boolean(state.completed[currentStationId]);

    // Previous station in the same stage: allowed whenever stationIndex > 0
    // (since the user could only reach stationIndex if all previous stations in the stage were completed in order)
    const canNavigatePrev = stationIndex > 0;
    const prevBlessing = canNavigatePrev
      ? getBlessingById(stageObj.stationBlessingIds[stationIndex - 1])
      : undefined;

    // Next station in the same stage: strictly requires the current station to be completed first,
    // and the next station to be either already completed or the unlocked active station for today.
    const hasNextInStage = stationIndex < totalStations - 1;
    const nextIdx = stationIndex + 1;
    const nextStationId = hasNextInStage ? makeStationId(stageObj.id, nextIdx) : '';
    const isNextCompleted = hasNextInStage ? Boolean(state.completed[nextStationId]) : false;
    const isNextBlockedByFree = !premiumStatus && isBeyondFreeLimit(nextIdx, totalCompletedCount);
    const isNextCurrentUnlocked =
      hasNextInStage &&
      currentPointer.stationId === nextStationId &&
      !dailyPaceReached &&
      !isNextBlockedByFree;

    const canNavigateNext =
      hasNextInStage &&
      isCurrentStationCompleted &&
      (isNextCompleted || isNextCurrentUnlocked);

    const nextBlessing = hasNextInStage
      ? getBlessingById(stageObj.stationBlessingIds[nextIdx])
      : undefined;

    let nextBlockedReason = '';
    if (hasNextInStage && !canNavigateNext) {
      if (!isCurrentStationCompleted) {
        nextBlockedReason = t('journey.blockedNotCompleted');
      } else if (isNextBlockedByFree) {
        nextBlockedReason = t('journey.blockedPremium');
      } else if (dailyPaceReached && !isNextCompleted) {
        nextBlockedReason = t('journey.blockedDailyPace');
      } else {
        nextBlockedReason = t('journey.blockedOrder');
      }
    }

    return {
      stageObj,
      totalStations,
      isCurrentStationCompleted,
      canNavigatePrev,
      canNavigateNext,
      isNextBlockedByFree,
      prevStationTitle: prevBlessing?.shortTitle || prevBlessing?.title,
      nextStationTitle: nextBlessing?.shortTitle || nextBlessing?.title,
      nextBlockedReason
    };
  };

  const handleNavigateActiveSession = (targetStationIndex: number) => {
    if (!activeSession) return;
    const stageObj = state.stages.find((s) => s.id === activeSession.stageId);
    if (!stageObj) return;
    if (targetStationIndex < 0 || targetStationIndex >= stageObj.stationBlessingIds.length) {
      return;
    }

    const targetStationId = makeStationId(stageObj.id, targetStationIndex);
    setActiveSession({
      stageId: stageObj.id,
      stageTitle: stageObj.title,
      stationIndex: targetStationIndex,
      stationId: targetStationId,
      blessingId: stageObj.stationBlessingIds[targetStationIndex]
    });
  };

  const handleSessionReachClosing = (journalText?: string) => {
    if (!activeSession) return;
    persistStationCompletion(activeSession, journalText);
  };

  const handleSessionComplete = (journalText?: string) => {
    if (!activeSession) return;
    const { stageId, stationIndex } = activeSession;

    const updatedState = persistStationCompletion(activeSession, journalText);

    setActiveSession(null);

    // If station 7 (index 6) of the stage was just completed, open «وقفة محاسبة»
    const stageObj = updatedState.stages.find((s) => s.id === stageId);
    if (stageObj && stationIndex === stageObj.stationBlessingIds.length - 1) {
      setActiveMuhasabaStageId(stageId);
    } else if (!premiumStatus && Object.keys(updatedState.completed).length >= FREE_STATION_LIMIT) {
      // Free user just finished their 2nd free station -> gently show paywall when they return
      pendingTimersRef.current.push(
        window.setTimeout(() => {
          openPaywall('free_limit_reached');
        }, 450)
      );
    }
  };

  const handleSaveMuhasaba = (q1: string, q2: string) => {
    if (!activeMuhasabaStageId) return;
    const isFirstSave = !state.muhasaba[activeMuhasabaStageId];
    saveJourneyStageMuhasaba(activeMuhasabaStageId, q1, q2);
    clearMuhasabaDraft(activeMuhasabaStageId);
    // Editing a saved review later does not complete the stage a second time.
    if (isFirstSave) {
      trackJourneyEvent('journey_stage_completed', {
        stage_id: activeMuhasabaStageId
      });
    }
    setActiveMuhasabaStageId(null);
    triggerHaptic('success');
  };

  if (showOnboarding) {
    return (
      <JourneyOnboarding
        initialThemes={state.focusThemes}
        initialPace={state.pace}
        initialReminderTime={state.reminderTime}
        defaultReminderTime={notificationTime}
        isEditing={hasCompletedJourneyOnboarding()}
        onComplete={handleOnboardingComplete}
        onCancel={() => setShowOnboarding(false)}
      />
    );
  }

  // Gentle RTL horizontal winding offsets (in px) for compact stations 1..7 (indices 0..6).
  const getWindingOffsetPx = (index: number): number => {
    const pattern = [0, 22, 34, 10, -20, -32, -10];
    return pattern[index % pattern.length];
  };

  const themeLabelsMap: Record<string, string> = {
    din: t('journey.themes.din'),
    afiyah: t('journey.themes.afiyah'),
    nasl: t('journey.themes.nasl'),
    rizq: t('journey.themes.rizq')
  };
  const activeThemesSummary = state.focusThemes
    .map((theme) => themeLabelsMap[theme] || theme)
    .join(t('journey.listSeparator'));

  // The last revealed stage is the one the user is on: either still in progress,
  // or finished and waiting for its end-of-stage review. Falling back to the
  // pointer's stage instead skipped ahead as soon as the seventh station was
  // done, and a review closed without saving could never be reached again.
  const displayedStage =
    revealedStages.find((s) => s.id === activeStageIdView) ||
    revealedStages[revealedStages.length - 1] ||
    currentPointer.stage;

  return (
    <div
      className="w-full pb-20 pt-2 px-4 sm:px-6 max-w-lg md:max-w-2xl lg:max-w-3xl mx-auto space-y-3.5 animate-fade-in"
      dir={dir}
    >
      {/* Compact Top Bar: Location + View Switcher (المسار / الإحصائيات) + Customize Button */}
      <div className="flex items-center justify-between gap-2 flex-wrap bg-[#1E1E38]/90 border border-[#2E2E4A] rounded-2xl px-3.5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-bold text-[#EDEDF5] truncate">
            {t('journey.stationOf', { n: formatNumber(currentPointer.stationNumber), total: formatNumber(currentPointer.stage.stationBlessingIds.length) })} · {contentEn.stage(currentPointer.stage.id)?.value.title?.text ? <span lang="en">{contentEn.stage(currentPointer.stage.id)?.value.title?.text}</span> : <span {...AR_TEXT}>{currentPointer.stage.title}</span>}
          </span>
          <span className="hidden sm:inline text-[11px] text-[#AEAECB]">
            ({activeThemesSummary})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Segmented View Toggle: المسار vs الإحصائيات (eliminates vertical chart scrolling) */}
          <div className="flex items-center bg-[#15152A] p-0.5 rounded-xl border border-[#2E2E4A]">
            <button
              type="button"
              onClick={() => setJourneyTab('path')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                journeyTab === 'path'
                  ? 'bg-[#6C63FF] text-white'
                  : 'text-[#AEAECB] hover:text-[#EDEDF5]'
              }`}
            >
              {t('journey.tabPath')}
            </button>
            <button
              type="button"
              onClick={() => setJourneyTab('stats')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                journeyTab === 'stats'
                  ? 'bg-[#6C63FF] text-white'
                  : 'text-[#AEAECB] hover:text-[#EDEDF5]'
              }`}
            >
              {t('journey.tabStats')}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowOnboarding(true)}
            className="h-7 px-2.5 rounded-xl bg-[#15152A] hover:bg-[#25232E] border border-[#2E2E4A] text-[#C7C4D8] hover:text-[#EDEDF5] flex items-center gap-1 text-[11px] font-medium transition-colors cursor-pointer shrink-0"
            title={t('journey.customizeTitle')}
            aria-label={t('journey.customizeAria')}
          >
            <SlidersHorizontal size={12} className="text-[#6C63FF]" />
            <span>{t('journey.customize')}</span>
          </button>
        </div>
      </div>

      {/* Stage Selector Pills (only shown if user has unlocked more than 1 stage) */}
      {journeyTab === 'path' && revealedStages.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {revealedStages.map((stg, idx) => {
            const isSelected = stg.id === displayedStage.id;
            return (
              <button
                key={stg.id}
                type="button"
                onClick={() => setActiveStageIdView(stg.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer border ${
                  isSelected
                    ? 'bg-[#6C63FF]/20 border-[#6C63FF] text-[#EDEDF5]'
                    : 'bg-[#1E1E38]/70 border-[#2E2E4A] text-[#AEAECB] hover:text-[#EDEDF5]'
                }`}
              >
                {formatNumber(idx + 1)}.{' '}
                {contentEn.stage(stg.id)?.value.title?.text ? (
                  <span lang="en">{contentEn.stage(stg.id)?.value.title?.text}</span>
                ) : (
                  <span {...AR_TEXT}>{stg.title}</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 1: Compact Single-Screen Journey Path */}
      {journeyTab === 'path' && displayedStage && (() => {
        const stage = displayedStage;
        const stageContent = getStageContent(stage.id, stage.theme);
        const stageEn = contentEn.stage(stage.id)?.value;
        const intentionEn = stageEn?.intention?.text;
        const intentionFromContent = intentionEn ? undefined : stageContent?.intention.text;
        const intentionText = intentionEn || intentionFromContent || t('journey.intentionFallback');

        const completedInStage = stage.stationBlessingIds.filter((_, idx) =>
          Boolean(state.completed[makeStationId(stage.id, idx)])
        ).length;
        const all7Completed = completedInStage === stage.stationBlessingIds.length;
        const muhasabaSaved = Boolean(state.muhasaba[stage.id]);

        const stationsInStage = stage.stationBlessingIds.length;
        const stationIndicesUpward = Array.from({ length: stationsInStage }, (_, i) => stationsInStage - 1 - i);
        const topStationOffsetPx = getWindingOffsetPx(stationsInStage - 1);

        return (
          <GlassCard padding="p-4 sm:p-5" className="space-y-3">
            {/* Compact Stage Header + Quick Open Current Station CTA */}
            <header className="pb-3 border-b border-[#2E2E4A]/80 flex items-center justify-between gap-3 flex-wrap">
              <div className="text-start min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[11px] text-[#AEAECB]">
                  {stageEn?.title?.text ? (
                    <span lang="en" className="font-semibold text-[#E4C368]">{stageEn.title.text}</span>
                  ) : (
                    <span {...AR_TEXT} className="font-semibold text-[#E4C368]">{stage.title}</span>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>
                    {t('journey.completedCount', { done: formatNumber(completedInStage), total: formatNumber(stage.stationBlessingIds.length) })}
                  </span>
                  {dailyPaceReached && !freeTasteLimitReached && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#C7C4D8]">{t('journey.dailyDone')}</span>
                    </>
                  )}
                </div>
                <p {...(intentionFromContent ? AR_TEXT : {})} className="text-xs text-[#C7C4D8] truncate mt-0.5">
                  {intentionText}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  handleSelectStation(currentPointer.stage, currentPointer.stationIndex)
                }
                className="px-3.5 py-2 rounded-xl bg-[#6C63FF] hover:bg-[#594DFF] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer shrink-0"
              >
                {t('journey.openCurrent')}
              </button>
            </header>

            {/* Compact End-of-stage «وقفة محاسبة» Summit Node */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                disabled={!all7Completed}
                onClick={() => {
                  if (all7Completed) {
                    triggerHaptic('light');
                    setActiveMuhasabaStageId(stage.id);
                  }
                }}
                className={`w-full max-w-xs py-2 px-3.5 rounded-xl border text-center transition-all ${
                  muhasabaSaved
                    ? 'bg-[#232342] border-[#6C63FF]/50 text-[#EDEDF5] cursor-pointer'
                    : all7Completed
                    ? 'bg-[#6C63FF]/15 border-[#6C63FF] text-[#EDEDF5] shadow-[0_0_16px_rgba(108,99,255,0.25)] cursor-pointer'
                    : 'bg-[#15152A]/50 border border-dashed border-[#2E2E4A] text-[#AEAECB]/65 cursor-default'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5 text-xs font-bold">
                  {muhasabaSaved && <Check size={13} className="text-[#EDEDF5]" />}
                  <span>{t('journey.muhasaba')} · {stageEn?.title?.text ? <span lang="en">{stageEn.title.text}</span> : <span {...AR_TEXT}>{stage.title}</span>}</span>
                  <span className="text-[10px] font-normal text-[#AEAECB]">
                    ({muhasabaSaved ? t('journey.statusCompleted') : all7Completed ? t('journey.muhasabaStartNow') : t('journey.muhasabaAfterSeven')})
                  </span>
                </div>
              </button>

              <CurvedPathConnector
                fromOffsetPx={0}
                toOffsetPx={topStationOffsetPx}
                status={
                  muhasabaSaved
                    ? 'completed'
                    : all7Completed
                    ? 'ascending'
                    : 'upcoming'
                }
                gradientId={`grad-muhasaba-${stage.id}`}
                height={20}
              />
            </div>

            {/* Compact Winding Path of 7 Stations (Fits in Viewport Without Scrolling) */}
            <div className="relative flex flex-col items-center overflow-hidden">
              {stationIndicesUpward.map((stationIdx, renderPosition) => {
                const stationNumber = stationIdx + 1;
                const stationId = makeStationId(stage.id, stationIdx);
                const blessingId = stage.stationBlessingIds[stationIdx];
                const blessing = getBlessingById(blessingId);
                const isCompleted = Boolean(state.completed[stationId]);

                const isNextUncompleted =
                  !isCompleted &&
                  currentPointer.stationId === stationId &&
                  !currentPointer.allCompleted;
                const isCurrentActive = isNextUncompleted;

                const offsetPx = getWindingOffsetPx(stationIdx);

                const hasLowerStation = renderPosition < stationIndicesUpward.length - 1;
                const lowerStationIdx = stationIdx - 1;
                const lowerStationId = hasLowerStation
                  ? makeStationId(stage.id, lowerStationIdx)
                  : '';
                const isLowerCompleted = hasLowerStation
                  ? Boolean(state.completed[lowerStationId])
                  : false;
                const lowerOffsetPx = hasLowerStation
                  ? getWindingOffsetPx(lowerStationIdx)
                  : 0;

                const connectorStatus: 'completed' | 'ascending' | 'upcoming' =
                  isLowerCompleted && isCompleted
                    ? 'completed'
                    : isLowerCompleted && isNextUncompleted
                    ? 'ascending'
                    : 'upcoming';

                return (
                  <React.Fragment key={stationId}>
                    <div
                      ref={isNextUncompleted ? currentStationRef : undefined}
                      style={{ transform: `translateX(${offsetPx}px)` }}
                      className="relative z-10 flex items-center justify-center transition-transform duration-300"
                    >
                      {/* Horizontal Station Pill Node: Circle + Inline Title & Status (saves 60% vertical height!) */}
                      <button
                        type="button"
                        onClick={() => handleSelectStation(stage, stationIdx)}
                        aria-label={t('journey.stationTitled', { n: formatNumber(stationNumber), title: blessing?.shortTitle || '' })}
                        className={`group relative flex items-center gap-3 px-3.5 py-2 rounded-2xl border transition-all select-none cursor-pointer active:scale-95 ${
                          isCompleted
                            ? 'bg-[#232342]/90 border-[#6C63FF]/55 text-[#EDEDF5] hover:border-[#6C63FF]'
                            : isCurrentActive
                            ? 'bg-[#6C63FF]/20 border-2 border-[#6C63FF] text-[#EDEDF5] shadow-[0_0_20px_rgba(108,99,255,0.35)]'
                            : 'bg-[#15152A]/85 border border-dashed border-[#2E2E4A] text-[#AEAECB]/80 hover:border-[#6C63FF]/40 hover:text-[#EDEDF5]'
                        }`}
                      >
                        {/* Station Number / Check Badge */}
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                            isCompleted
                              ? 'bg-[#6C63FF]/25 text-[#E4C368] border border-[#6C63FF]/50'
                              : isCurrentActive
                              ? 'bg-[#6C63FF] text-white shadow-sm'
                              : 'bg-[#1E1E38] text-[#AEAECB] border border-[#2E2E4A]'
                          }`}
                        >
                          {isCompleted ? (
                            <Check size={16} className="text-[#E4C368]" strokeWidth={2.4} />
                          ) : (
                            formatNumber(stationNumber)
                          )}
                        </div>

                        {/* Inline Title & Status */}
                        <div className="text-start min-w-[130px] sm:min-w-[155px]">
                          <div className="text-xs sm:text-sm font-bold text-[#EDEDF5] leading-tight">
                            {contentEn.blessing(blessingId)?.value.shortTitle?.text ? (
                              <span lang="en">{contentEn.blessing(blessingId)?.value.shortTitle?.text}</span>
                            ) : blessing?.shortTitle || blessing?.title ? (
                              <span {...AR_TEXT}>{blessing?.shortTitle || blessing?.title}</span>
                            ) : (
                              t('journey.stationN', { n: formatNumber(stationNumber) })
                            )}
                          </div>
                          <div className="text-[10px] text-[#AEAECB] mt-0.5">
                            {isCompleted
                              ? t('journey.rowCompleted')
                              : isCurrentActive
                              ? t('journey.rowCurrent')
                              : t('journey.rowUpcoming')}
                          </div>
                        </div>
                      </button>
                    </div>

                    {hasLowerStation && (
                      <CurvedPathConnector
                        fromOffsetPx={offsetPx}
                        toOffsetPx={lowerOffsetPx}
                        status={connectorStatus}
                        gradientId={`grad-${stage.id}-${stationIdx}`}
                        height={22}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </GlassCard>
        );
      })()}

      {/* TAB 2: Charts & Self-Awareness Analytics (Only rendered when user switches to الإحصائيات tab) */}
      {journeyTab === 'stats' && (
        <div className="space-y-5 animate-fade-in">
          <JourneyWeeklyProgressChart
            journeyState={state}
          />
          <ReflectionCategoryCharts variant="journey" />
        </div>
      )}

      {/* Active Station Session Modal */}
      {activeSession && (() => {
        const blessing = getBlessingById(activeSession.blessingId);
        if (!blessing) return null;
        const stContent = getStationContent(
          activeSession.stageId,
          activeSession.stationIndex,
          activeSession.blessingId
        );
        const navInfo = getIntraStageNavigation(
          activeSession.stageId,
          activeSession.stationIndex
        );

        return (
          <JourneyStationFlow
            key={activeSession.stationId}
            blessing={blessing}
            stationNumber={activeSession.stationIndex + 1}
            totalStationsInStage={navInfo.totalStations}
            stageTitle={activeSession.stageTitle}
            stageId={activeSession.stageId}
            stationContent={stContent}
            initialJournalText={getStationDraft(activeSession.stationId) ?? state.journal[activeSession.stationId] ?? ''}
            onDraftChange={(text) => setStationDraft(activeSession.stationId, text)}
            isStationCompleted={navInfo.isCurrentStationCompleted}
            canNavigatePrev={navInfo.canNavigatePrev}
            canNavigateNext={navInfo.canNavigateNext}
            isNextBlockedByFree={navInfo.isNextBlockedByFree}
            prevStationTitle={navInfo.prevStationTitle}
            nextStationTitle={navInfo.nextStationTitle}
            nextBlockedReason={navInfo.nextBlockedReason}
            onNavigatePrev={() =>
              handleNavigateActiveSession(activeSession.stationIndex - 1)
            }
            onNavigateNext={() =>
              handleNavigateActiveSession(activeSession.stationIndex + 1)
            }
            onTriggerPaywall={() => {
              setActiveSession(null);
              openPaywall('free_limit_reached', navInfo.nextStationTitle);
            }}
            onClose={() => setActiveSession(null)}
            onReachClosing={handleSessionReachClosing}
            onComplete={handleSessionComplete}
            triggerHaptic={triggerHaptic}
          />
        );
      })()}

      {/* Active Stage Muhasaba Screen */}
      {activeMuhasabaStageId && (() => {
        const stageObj = state.stages.find((s) => s.id === activeMuhasabaStageId);
        if (!stageObj) return null;
        return (
          <JourneyMuhasabaScreen
            stage={stageObj}
            journalMap={state.journal}
            initialAnswers={state.muhasaba[stageObj.id]}
            onClose={() => setActiveMuhasabaStageId(null)}
            onSave={handleSaveMuhasaba}
          />
        );
      })()}

      {/* Station & Blessing Details Popup Modal — Compact & Fits Viewport Like HomeScreen Card */}
      {inspectedStation && (() => {
        const blessing = getBlessingById(inspectedStation.blessingId);
        const enLoc = contentEn.blessing(inspectedStation.blessingId);
        const en = enLoc?.value;
        const enSection = enLoc?.section;
        const savedJournal = state.journal[inspectedStation.stationId];
        const stageObj = state.stages.find((s) => s.id === inspectedStation.stageId);
        const totalStationsInInspectedStage = stageObj?.stationBlessingIds.length || 7;

        const isInspectCompleted = Boolean(state.completed[inspectedStation.stationId]);
        const isInspectNextUncompleted =
          currentPointer.stationId === inspectedStation.stationId && !currentPointer.allCompleted;
        const isInspectBlockedByFree =
          !premiumStatus && isBeyondFreeLimit(inspectedStation.stationIndex, totalCompletedCount);

        const stationState: 'completed' | 'current' | 'upcoming' = isInspectCompleted
          ? 'completed'
          : isInspectNextUncompleted
          ? 'current'
          : 'upcoming';

        const canBrowsePrevInModal = inspectedStation.stationIndex > 0;
        const canBrowseNextInModal =
          inspectedStation.stationIndex < totalStationsInInspectedStage - 1;

        const handleNavigateInspected = (targetIdx: number) => {
          if (!stageObj) return;
          if (targetIdx < 0 || targetIdx >= stageObj.stationBlessingIds.length) return;
          const targetStationId = makeStationId(stageObj.id, targetIdx);
          triggerHaptic('light');
          setInspectedStation({
            stageId: stageObj.id,
            stageTitle: stageObj.title,
            stationIndex: targetIdx,
            stationId: targetStationId,
            blessingId: stageObj.stationBlessingIds[targetIdx]
          });
        };

        const showScholarName =
          blessing?.scholarQuote?.scholar &&
          !['مستفاد', 'مأثور', 'إشارة'].some((prefix) =>
            blessing.scholarQuote.scholar.startsWith(prefix)
          );

        const handleCopyPopupBlessingText = async () => {
          if (!blessing) return;
          const formatted = `«${blessing.title}»\n${blessing.openingLine}\n\n﴿${blessing.quran.textUthmani}﴾ [سورة ${blessing.quran.surahName} : ${toArabicNumerals(blessing.quran.ayahNumber)}]\n\n${t('app.shareSignature')}`;
          try {
            await navigator.clipboard.writeText(formatted);
            setCopiedPopupBlessing(true);
            pendingTimersRef.current.push(window.setTimeout(() => setCopiedPopupBlessing(false), 2200));
          } catch {
            // Ignore clipboard errors
          }
        };

        return (
          <div
            ref={previewDialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={t('journey.detailsAria', { n: formatNumber(inspectedStation.stationIndex + 1), title: blessing?.title || '' })}
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto outline-none"
            dir={dir}
            onClick={() => setInspectedStation(null)}
          >
            <div
              className="w-full max-w-lg md:max-w-2xl my-auto max-h-[92vh] overflow-y-auto no-scrollbar"
              onClick={(e) => e.stopPropagation()}
            >
              {blessing && (
                <GlassCard
                  padding="p-5 sm:p-6"
                  className="relative overflow-hidden flex flex-col items-center text-center shadow-2xl"
                  borderAccent={true}
                >
                  {/* Integrated Station Context & Prev/Next Bar at Top of Card */}
                  <div className="w-full flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#2E2E4A]/80">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-semibold text-[#AEAECB] truncate">
                        {contentEn.stage(inspectedStation.stageId)?.value.title?.text ? <span lang="en">{contentEn.stage(inspectedStation.stageId)?.value.title?.text}</span> : <span {...AR_TEXT}>{inspectedStation.stageTitle}</span>} · {t('journey.stationOf', { n: formatNumber(inspectedStation.stationIndex + 1), total: formatNumber(totalStationsInInspectedStage) })}
                      </span>
                      <span aria-hidden="true" className="text-[#AEAECB]/40">·</span>
                      <span
                        className={`text-xs font-bold shrink-0 ${
                          stationState === 'completed'
                            ? 'text-[#E4C368]'
                            : stationState === 'current'
                            ? 'text-[#6C63FF]'
                            : 'text-[#AEAECB]'
                        }`}
                      >
                        {stationState === 'completed'
                          ? t('journey.statusCompleted')
                          : stationState === 'current'
                          ? t('journey.statusCurrent')
                          : t('journey.statusUpcoming')}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={!canBrowsePrevInModal}
                        onClick={() =>
                          canBrowsePrevInModal &&
                          handleNavigateInspected(inspectedStation.stationIndex - 1)
                        }
                        title={t('journey.prevStation')}
                        aria-label={t('journey.prevStation')}
                        className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors ${
                          canBrowsePrevInModal
                            ? 'bg-[#15152A]/80 hover:bg-[#25232E] border-[#2E2E4A] text-[#AEAECB] hover:text-[#EDEDF5] cursor-pointer'
                            : 'bg-[#15152A]/30 border-[#2E2E4A]/40 text-[#AEAECB]/30 cursor-not-allowed'
                        }`}
                      >
                        <ChevronRight size={15} className="dir-flip" />
                      </button>

                      <button
                        type="button"
                        disabled={!canBrowseNextInModal}
                        onClick={() =>
                          canBrowseNextInModal &&
                          handleNavigateInspected(inspectedStation.stationIndex + 1)
                        }
                        title={t('journey.nextStation')}
                        aria-label={t('journey.nextStation')}
                        className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors ${
                          canBrowseNextInModal
                            ? 'bg-[#15152A]/80 hover:bg-[#25232E] border-[#2E2E4A] text-[#AEAECB] hover:text-[#EDEDF5] cursor-pointer'
                            : 'bg-[#15152A]/30 border-[#2E2E4A]/40 text-[#AEAECB]/30 cursor-not-allowed'
                        }`}
                      >
                        <ChevronLeft size={15} className="dir-flip" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setInspectedStation(null)}
                        aria-label={t('journey.closeDetails')}
                        className="w-8 h-8 rounded-full bg-[#15152A]/80 hover:bg-[#25232E] border border-[#2E2E4A] flex items-center justify-center text-[#AEAECB] hover:text-[#EDEDF5] transition-colors cursor-pointer"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  </div>

                  {/* Top Bar of Blessing Card: Category Pill on Right + Copy & Share Actions on Left (Matches HomeScreen) */}
                  <div className="w-full flex items-center justify-between mb-3">
                    <span
                      className="px-3.5 py-1 rounded-full text-xs font-semibold border shadow-sm"
                      style={{
                        borderColor: 'var(--accent-stroke)',
                        color: 'var(--accent-text)',
                        backgroundColor: 'var(--bg-raised)'
                      }}
                    >
                      {categoryName(blessing.categoryLabel)}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleCopyPopupBlessingText}
                        className="w-8 h-8 rounded-full bg-[#15152A]/80 hover:bg-[#25232E] border border-[#2E2E4A] text-[#AEAECB] hover:text-[#EDEDF5] flex items-center justify-center transition-all cursor-pointer active:scale-95"
                        title={t('home.copyBlessing')}
                        aria-label={t('home.copyBlessing')}
                      >
                        {copiedPopupBlessing ? (
                          <Check size={14} className="text-[#E4C368]" />
                        ) : (
                          <Copy size={14} />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setPopupShareModalData({ open: true, type: 'ayah' })}
                        className="w-8 h-8 rounded-full bg-[#15152A]/80 hover:bg-[#25232E] border border-[#2E2E4A] text-[#AEAECB] hover:text-[#EDEDF5] flex items-center justify-center transition-all cursor-pointer active:scale-95"
                        title={t('home.shareBlessing')}
                        aria-label={t('home.shareBlessing')}
                      >
                        <Share2 size={14} />
                      </button>
                    </div>
                  </div>

                  {enSection && (
                    <div className="mb-2">
                      <DraftBadge section={enSection} />
                    </div>
                  )}

                  {/* Blessing Title */}
                  <OurText field={en?.title} section={enSection} className="text-2xl sm:text-3xl font-serif font-bold text-[#EDEDF5] tracking-tight mb-2 leading-[1.4]">
                    <h2 {...AR_TEXT} className="text-2xl sm:text-3xl font-serif font-bold text-[#EDEDF5] tracking-tight mb-2 leading-[1.4]">
                      {blessing.title}
                    </h2>
                  </OurText>

                  {/* Opening Line */}
                  <OurText field={en?.openingLine} section={enSection} className="text-xs sm:text-sm text-[#C7C4D8] leading-[1.8] max-w-md mx-auto mb-4">
                    <p {...AR_TEXT} className="text-xs sm:text-sm text-[#C7C4D8] leading-[1.8] max-w-md mx-auto mb-4">
                      {blessing.openingLine}
                    </p>
                  </OurText>

                  {/* Sacred Quran Ayah Block */}
                  <div
                    {...AR_TEXT}
                    className="w-full rounded-2xl p-4 sm:p-5 mb-4 border"
                    style={{
                      backgroundColor: 'var(--bg-sunken)',
                      borderColor: 'var(--ayah-border)'
                    }}
                  >
                    <p
                      className="font-quran ayah-text text-lg sm:text-xl leading-[2.0] text-center"
                      style={{ color: 'var(--ayah-color)' }}
                    >
                      ﴿{blessing.quran.textUthmani}﴾
                    </p>
                    <div className="mt-2 text-center">
                      <span className="text-xs text-[#AEAECB]">
                        سورة {blessing.quran.surahName} : {toArabicNumerals(blessing.quran.ayahNumber)}
                      </span>
                    </div>
                  </div>
                  {en?.quran && enSection && (
                    <div className="w-full -mt-2 mb-4 px-1">
                      <EnText field={en.quran} section={enSection} quoted className="text-sm sm:text-base text-[#EDEDF5] leading-relaxed" />
                    </div>
                  )}

                  {/* Collapsible «تدبّر النعمة» (Tadabbur section with small arrow, matching HomeScreen) */}
                  <div className="w-full border-t border-[#2E2E4A]/80 pt-2.5 mb-4">
                    <button
                      type="button"
                      onClick={() => setShowPopupTadabbur(!showPopupTadabbur)}
                      className="w-full flex items-center justify-between py-2 text-sm sm:text-base font-bold text-[#EDEDF5] hover:text-[#E4C368] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Sparkles size={16} className="text-[#C8A951]" />
                        <span>{t('home.tadabburToggle')}</span>
                      </div>
                      {showPopupTadabbur ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>

                    {showPopupTadabbur && (
                      <div className="mt-3 space-y-4 text-start animate-fade-in bg-black/20 p-4 sm:p-5 rounded-2xl border border-[#2E2E4A]/60">
                        {/* Hadith */}
                        {blessing.hadith && blessing.hadith.text && (
                          <div className="space-y-1.5">
                            <span className="text-xs sm:text-sm font-bold text-[#C8A951] block">{t('home.hadithLabel')}</span>
                            <p {...AR_TEXT} className="font-serif text-base sm:text-lg text-[#EDEDF5] leading-[1.85]">
                              «{blessing.hadith.text}»
                            </p>
                            <span {...AR_TEXT} className="text-xs text-[#AEAECB] block">
                              {blessing.hadith.source} {blessing.hadith.grade ? `(${blessing.hadith.grade})` : ''}
                            </span>
                            {en?.hadith && enSection && <EnText field={en.hadith} section={enSection} />}
                          </div>
                        )}

                        {/* Tadabbur Text */}
                        {blessing.tadabbur && (
                          <div className={`space-y-1.5 ${blessing.hadith?.text ? 'border-t border-[#2E2E4A]/50 pt-3' : ''}`}>
                            <span className="text-xs sm:text-sm font-bold text-[#C8A951] block">{t('home.tadabburLabel')}</span>
                            <OurText field={en?.tadabbur} section={enSection} className="text-sm sm:text-base text-[#C7C4D8] leading-[1.85]">
                              <p {...AR_TEXT} className="text-sm sm:text-base text-[#C7C4D8] leading-[1.85]">
                                {blessing.tadabbur}
                              </p>
                            </OurText>
                          </div>
                        )}

                        {/* Scholar Quote */}
                        {blessing.scholarQuote && blessing.scholarQuote.text && (
                          <div {...AR_TEXT} className="space-y-1.5 border-t border-[#2E2E4A]/50 pt-3">
                            <p className="font-serif text-sm sm:text-base text-[#C7C4D8] italic leading-[1.85]">
                              "{blessing.scholarQuote.text}"
                            </p>
                            {showScholarName && (
                              <span className="text-xs font-medium text-[#C8A951] block">
                                — {blessing.scholarQuote.scholar}{' '}
                                {blessing.scholarQuote.work ? `(${blessing.scholarQuote.work})` : ''}
                              </span>
                            )}
                          </div>
                        )}
                        {en?.scholarQuote && enSection && blessing.scholarQuote?.text && (
                          <EnText field={en.scholarQuote} section={enSection} quoted className="text-sm text-[#C7C4D8] italic leading-relaxed" />
                        )}

                        {/* Share Tadabbur Button */}
                        <div className="pt-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => setPopupShareModalData({ open: true, type: 'tadabbur' })}
                            className="h-8 px-3 rounded-xl bg-[#15152A]/90 hover:bg-[#25232E] border border-[#2E2E4A] hover:border-[#E4C368]/50 text-[#E4C368] flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer"
                            title={t('home.shareTadabbur')}
                            aria-label={t('common.share')}
                          >
                            <Share2 size={13} />
                            <span>{t('common.share')}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {en && enSection && (
                    <div className="w-full mb-4">
                      <SourcesList
                        section={enSection}
                        nums={citedNumbers([en.title, en.openingLine, en.quran, en.hadith, en.tadabbur, en.scholarQuote])}
                      />
                    </div>
                  )}

                  {/* Saved Local Journal (for completed stations) */}
                  {savedJournal && (
                    <div className="w-full p-3.5 mb-4 rounded-2xl bg-[#15152A] border border-[#6C63FF]/35 space-y-1 text-start">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#C7C4D8]">
                        <BookOpen size={13} className="text-[#6C63FF]" />
                        <span>{t('journey.savedNote')}</span>
                      </div>
                      <p dir="auto" className="text-xs text-[#EDEDF5] leading-relaxed">
                        «{savedJournal}»
                      </p>
                      {/* Removes the note kept with this station. The copy made in «سجل الحمد»
                          when the station was completed is a separate entry, deleted from there. */}
                      <div className="flex items-center justify-end gap-3 pt-1">
                        {confirmDeleteNote && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteNote(false)}
                            className="text-[11px] text-[#AEAECB] hover:text-[#EDEDF5] transition-colors cursor-pointer"
                          >
                            {t('journey.undo')}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (!confirmDeleteNote) {
                              setConfirmDeleteNote(true);
                              return;
                            }
                            saveJourneyStationJournal(inspectedStation.stationId, '');
                            clearStationDraft(inspectedStation.stationId);
                            setConfirmDeleteNote(false);
                          }}
                          className="flex items-center gap-1 text-[11px] text-[#AEAECB] hover:text-[#EDEDF5] transition-colors cursor-pointer"
                        >
                          <Trash2 size={12} />
                          <span>{confirmDeleteNote ? t('journey.confirmDeleteNote') : t('journey.deleteNote')}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Primary CTA Button: «ابدأ التدبر» */}
                  {stationState === 'completed' ? (
                    <div className="w-full flex flex-col items-center gap-1.5">
                      <div className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-2xl bg-[#1E1E38] border border-[#2E2E4A] text-[#E4C368] font-semibold text-sm sm:text-base">
                        <CheckCircle2 size={18} className="text-[#E4C368]" />
                        <span>{t('journey.praisedHere')}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const target = inspectedStation;
                          setInspectedStation(null);
                          setActiveSession(target);
                        }}
                        className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#AEAECB] hover:text-[#EDEDF5] py-1.5 transition-colors cursor-pointer"
                      >
                        <RotateCcw size={14} />
                        <span>{t('journey.reflectAgain')}</span>
                      </button>
                    </div>
                  ) : stationState === 'current' ? (
                    <div className="w-full space-y-2.5">
                      {dailyPaceReached && !isInspectBlockedByFree && (
                        <div className="p-2.5 rounded-xl bg-[#15152A]/90 border border-[#2E2E4A] text-xs text-[#C7C4D8] leading-relaxed text-center">
                          {t('journey.dailyPaceNote')}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const target = inspectedStation;
                          setInspectedStation(null);
                          if (isInspectBlockedByFree) {
                            openPaywall('free_limit_reached', blessing?.shortTitle || blessing?.title);
                            return;
                          }
                          setActiveSession(target);
                        }}
                        className="w-full py-3.5 px-8 rounded-2xl bg-[#6C63FF] hover:bg-[#594DFF] active:scale-[0.98] text-white font-bold text-base sm:text-lg shadow-lg shadow-[#6C63FF]/25 transition-all duration-200 cursor-pointer"
                      >
                        {t('journey.startReflection')}
                      </button>
                    </div>
                  ) : (
                    <div className="w-full space-y-2.5">
                      <div className="p-3 rounded-2xl bg-[#15152A]/90 border border-dashed border-[#2E2E4A] text-xs text-[#AEAECB] leading-relaxed text-center">
                        {t('journey.upcomingNote')}
                      </div>
                      {!premiumStatus && inspectedStation.stationIndex >= FREE_STATION_LIMIT ? (
                        <button
                          type="button"
                          onClick={() => {
                            const targetTitle = blessing?.shortTitle || blessing?.title;
                            setInspectedStation(null);
                            openPaywall('free_limit_reached', targetTitle);
                          }}
                          className="w-full py-3.5 px-6 rounded-2xl bg-[#6C63FF] hover:bg-[#594DFF] text-white text-sm sm:text-base font-bold transition-colors cursor-pointer"
                        >
                          {t('journey.premiumOnly')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            setInspectedStation({
                              stageId: currentPointer.stage.id,
                              stageTitle: currentPointer.stage.title,
                              stationIndex: currentPointer.stationIndex,
                              stationId: currentPointer.stationId,
                              blessingId: currentPointer.blessingId
                            });
                          }}
                          className="w-full py-3.5 px-6 rounded-2xl bg-[#232342] hover:bg-[#2C2C52] border border-[#6C63FF]/40 text-[#EDEDF5] text-sm sm:text-base font-bold transition-colors cursor-pointer"
                        >
                          {t('journey.goToCurrent')}
                        </button>
                      )}
                    </div>
                  )}
                </GlassCard>
              )}

              {/* Share Modal for the inspected station blessing */}
              {blessing && popupShareModalData.open && (
                <ShareCardModal
                  blessing={blessing}
                  type={popupShareModalData.type}
                  onClose={() => setPopupShareModalData({ open: false, type: 'ayah' })}
                />
              )}
            </div>
          </div>
        );
      })()}

      {/* Respectful Paywall Screen */}
      {showPaywall && (
        <PremiumPaywallScreen
          triggerReason={paywallContext.reason}
          completedFreeCount={Math.min(FREE_STATION_LIMIT, totalCompletedCount)}
          freeStationLimit={FREE_STATION_LIMIT}
          targetStationTitle={paywallContext.targetStationTitle}
          onClose={() => setShowPaywall(false)}
          onUnlocked={() => {
            setPremiumStatus(true);
            if (!hasCompletedJourneyOnboarding()) {
              setShowOnboarding(true);
            }
          }}
        />
      )}
    </div>
  );
};

export default JourneyPathScreen;

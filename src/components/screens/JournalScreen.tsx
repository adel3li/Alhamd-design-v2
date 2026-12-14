import React, { useState, useMemo } from 'react';
import { 
  ChevronRight, 
  ChevronLeft, 
  Search, 
  Trash2, 
  Clock, 
  Plus, 
  Star, 
  BookOpen, 
  Sparkles,
  Check
} from 'lucide-react';
import { JournalEntry, UserBlessing } from '../../types';
import { GlassCard } from '../common/GlassCard';
import { CATEGORIES } from '../../constants/categories';
import { getHijriMonthAndYear, getFormattedHijriDayHeader } from '../../lib/hijri';
import { Trans } from 'react-i18next';
import { useLang } from '../../i18n';
import { formatTimestampTime } from '../../i18n/format';
import { categoryName } from '../../i18n/categories';
import { ComposeBlessingModal } from './ComposeBlessingModal';
import { useStore } from '../../lib/store';

/** Filter value for "all categories"; categories themselves are matched by their stored Arabic label. */
const ALL = '__all__';

interface JournalScreenProps {
  entries: JournalEntry[];
  userBlessings: UserBlessing[];
  onDeleteEntry: (id: string) => void;
  onAddUserBlessing: (data: {
    title: string;
    prompt1: string;
    prompt2: string;
    prompt3: string;
    category: string;
  }) => void;
  onDeleteUserBlessing: (id: string) => void;
  onToggleFavoriteBlessing: (id: string) => void;
}

export const JournalScreen: React.FC<JournalScreenProps> = ({
  entries,
  userBlessings,
  onDeleteEntry,
  onAddUserBlessing,
  onDeleteUserBlessing,
  onToggleFavoriteBlessing
}) => {
  const { addJournalEntry, triggerHaptic, todayBlessing } = useStore();
  const { t, lang, dir } = useLang();
  const [segment, setSegment] = useState<'journal' | 'personal'>('journal');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL);
  const [monthOffset, setMonthOffset] = useState(0);
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [isQuickJournalOpen, setIsQuickJournalOpen] = useState(false);
  const [quickJournalTitle, setQuickJournalTitle] = useState('');
  const [quickJournalText, setQuickJournalText] = useState('');
  const [quickJournalCategory, setQuickJournalCategory] = useState(CATEGORIES[0].label);

  const handleSaveQuickJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickJournalText.trim()) {
      triggerHaptic('medium');
      return;
    }
    triggerHaptic('success');
    addJournalEntry({
      shortTitle: quickJournalTitle.trim() || todayBlessing.shortTitle,
      categoryLabel: quickJournalCategory,
      text: quickJournalText.trim()
    });
    setQuickJournalTitle('');
    setQuickJournalText('');
    setIsQuickJournalOpen(false);
  };

  // Month navigation calculation
  const targetDate = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + monthOffset);
    return d;
  }, [monthOffset]);

  const monthInfo = useMemo(() => getHijriMonthAndYear(targetDate), [targetDate, lang]);

  // Filter journal entries
  const filteredJournalEntries = useMemo(() => {
    return entries.filter(entry => {
      const matchesSearch = !searchQuery || 
        entry.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.shortTitle.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory = selectedCategory === ALL || 
        entry.categoryLabel === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [entries, searchQuery, selectedCategory]);

  // Group entries by display date
  const groupedEntries = useMemo<Record<string, JournalEntry[]>>(() => {
    const groups: Record<string, JournalEntry[]> = {};
    for (const entry of filteredJournalEntries) {
      // displayDate is stored in Arabic when the entry is written; the English UI derives the label from the time.
      const dateKey =
        lang === 'en'
          ? entry.createdAt
            ? getFormattedHijriDayHeader(new Date(entry.createdAt))
            : entry.date || t('dates.todayFallback')
          : entry.displayDate || entry.date || t('dates.todayFallback');
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(entry);
    }
    return groups;
  }, [filteredJournalEntries, lang, t]);

  // Filter personal blessings
  const filteredUserBlessings = useMemo(() => {
    return userBlessings.filter(b => {
      const matchesSearch = !searchQuery || 
        b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (b.prompt3 && b.prompt3.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (b.body && b.body.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory = selectedCategory === ALL || 
        b.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [userBlessings, searchQuery, selectedCategory]);

  return (
    <div className="w-full pb-28 pt-4 px-4 sm:px-6 max-w-lg md:max-w-2xl lg:max-w-3xl mx-auto space-y-6 animate-fade-in" dir={dir}>
      {/* Title & Subtitle (Matches ref-03-journal.png) */}
      <div className="text-start space-y-1">
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#EDEDF5]">
          {segment === 'journal' ? t('journal.title') : t('journal.personalTitle')}
        </h1>
        <p className="text-xs sm:text-sm text-[#AEAECB]">
          {segment === 'journal' ? t('journal.subtitle') : t('journal.personalSubtitle')}
        </p>
      </div>

      {/* Segment Switcher: «سجل الحمد» | «نِعَمي» */}
      <div className="flex bg-[#1E1E38]/90 p-1 rounded-2xl border border-[#2E2E4A] max-w-xs mx-auto shadow-sm">
        <button
          onClick={() => {
            triggerHaptic('light');
            setSegment('journal');
          }}
          className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
            segment === 'journal'
              ? 'bg-[#6C63FF] text-white shadow-sm'
              : 'text-[#AEAECB] hover:text-white'
          }`}
        >
          {t('journal.segmentJournal')}
        </button>
        <button
          onClick={() => {
            triggerHaptic('light');
            setSegment('personal');
          }}
          className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
            segment === 'personal'
              ? 'bg-[#6C63FF] text-white shadow-sm'
              : 'text-[#AEAECB] hover:text-white'
          }`}
        >
          {t('journal.segmentPersonal', { count: userBlessings.length })}
        </button>
      </div>

      {/* Search Bar + Month Navigator (For Journal) */}
      {segment === 'journal' && (
        <div className="space-y-3">
          {/* Hijri Month Navigator: ‹ ذو الحجة ١٤٤٧ › */}
          <div className="flex items-center justify-between px-2 py-1">
            <button
              onClick={() => {
                triggerHaptic('light');
                setMonthOffset(m => m + 1);
              }}
              className="w-8 h-8 rounded-full bg-[#1E1E38] hover:bg-[#25232E] border border-[#2E2E4A] flex items-center justify-center text-[#EDEDF5] transition-colors cursor-pointer"
              aria-label={t('journal.nextMonth')}
            >
              <ChevronRight size={16} className="dir-flip" />
            </button>

            <span className="font-serif font-bold text-base sm:text-lg text-[#C8A951]">
              {monthInfo.full}
            </span>

            <button
              onClick={() => {
                triggerHaptic('light');
                setMonthOffset(m => m - 1);
              }}
              className="w-8 h-8 rounded-full bg-[#1E1E38] hover:bg-[#25232E] border border-[#2E2E4A] flex items-center justify-center text-[#EDEDF5] transition-colors cursor-pointer"
              aria-label={t('journal.previousMonth')}
            >
              <ChevronLeft size={16} className="dir-flip" />
            </button>
          </div>

          {/* Search Box */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={t('journal.searchPlaceholder')}
              className="w-full ps-10 pe-4 py-2.5 rounded-2xl bg-[#1E1E38]/90 border border-[#2E2E4A] focus:border-[#C8A951] text-[#EDEDF5] placeholder-[#AEAECB]/40 text-xs sm:text-sm outline-none transition-colors"
            />
            <Search size={16} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-[#AEAECB]/60" />
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              onClick={() => {
                triggerHaptic('light');
                setSelectedCategory(ALL);
              }}
              className={`px-3 py-1 rounded-full text-xs whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === ALL
                  ? 'bg-[#E4C368] text-[#15152A] font-bold'
                  : 'bg-[#1E1E38] text-[#AEAECB] border border-[#2E2E4A]'
              }`}
            >
              {t('categories.all')}
            </button>
            {CATEGORIES.map(c => (
              <button
                key={c.key}
                onClick={() => {
                  triggerHaptic('light');
                  setSelectedCategory(c.label);
                }}
                className={`px-3 py-1 rounded-full text-xs whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === c.label
                    ? 'bg-[#E4C368] text-[#15152A] font-bold'
                    : 'bg-[#1E1E38] text-[#AEAECB] border border-[#2E2E4A]'
                }`}
              >
                {t(`categories.${c.key}`)}
              </button>
            ))}
          </div>

          {/* Quick Journal Entry Composer Toggle / Form */}
          {!isQuickJournalOpen ? (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setIsQuickJournalOpen(true);
              }}
              className="w-full py-3.5 px-5 rounded-2xl bg-[#1E1E38] hover:bg-[#252547] border border-[#6C63FF]/45 text-[#EDEDF5] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
            >
              <Plus size={18} className="text-[#E4C368]" />
              <span>{t('journal.newEntryButton')}</span>
            </button>
          ) : (
            <GlassCard padding="p-4 sm:p-5" className="space-y-3 border border-[#6C63FF]/45 animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#E4C368]">{t('journal.newEntryTitle')}</span>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setIsQuickJournalOpen(false);
                  }}
                  className="text-xs text-[#AEAECB] hover:text-white cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
              </div>
              <form onSubmit={handleSaveQuickJournal} className="space-y-3">
                <input
                  type="text"
                  value={quickJournalTitle}
                  onChange={e => setQuickJournalTitle(e.target.value)}
                  placeholder={t('journal.titlePlaceholder', { title: todayBlessing.shortTitle })}
                  dir="auto"
                  className="w-full p-2.5 rounded-xl bg-[#15152A]/85 border border-[#2E2E4A] focus:border-[#C8A951] text-[#EDEDF5] placeholder-[#AEAECB]/40 text-xs sm:text-sm outline-none"
                />
                <textarea
                  value={quickJournalText}
                  onChange={e => setQuickJournalText(e.target.value)}
                  placeholder={t('journal.textPlaceholder')}
                  dir="auto"
                  rows={3}
                  className="w-full p-3 rounded-xl bg-[#15152A]/85 border border-[#2E2E4A] focus:border-[#C8A951] text-[#EDEDF5] placeholder-[#AEAECB]/40 text-xs sm:text-sm outline-none resize-none leading-relaxed"
                />
                <div className="flex items-center justify-between gap-2 pt-1">
                  <select
                    value={quickJournalCategory}
                    onChange={e => setQuickJournalCategory(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-[#15152A] border border-[#2E2E4A] text-xs text-[#EDEDF5] outline-none"
                  >
                    {CATEGORIES.map(c => (
                      <option key={c.key} value={c.label}>{t(`categories.${c.key}`)}</option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#6C63FF] hover:bg-[#594DFF] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Check size={15} />
                    <span>{t('journal.saveEntry')}</span>
                  </button>
                </div>
              </form>
            </GlassCard>
          )}
        </div>
      )}

      {/* Segment 1: Journal Entries Content (Matches ref-03-journal.png) */}
      {segment === 'journal' && (
        <div className="space-y-6">
          {Object.keys(groupedEntries).length === 0 ? (
            <GlassCard className="text-center py-12 px-6">
              <BookOpen size={36} className="text-[#C8A951]/60 mx-auto mb-3" strokeWidth={1.5} />
              <h3 className="text-base font-serif font-bold text-[#EDEDF5] mb-1">
                {t('journal.emptyTitle')}
              </h3>
              <p className="text-xs text-[#AEAECB]">
                {t('journal.emptyBody')}
              </p>
            </GlassCard>
          ) : (
            Object.entries(groupedEntries).map(([dateLabel, dateEntries]) => (
              <div key={dateLabel} className="space-y-3">
                {/* Day Header e.g. «الأحد ٢٥ ذو الحجة» */}
                <h3 className="text-xs font-semibold text-[#AEAECB] px-1">
                  {dateLabel}
                </h3>

                {/* Entry Cards */}
                {(dateEntries as JournalEntry[]).map(entry => (
                  <GlassCard
                    key={entry.id}
                    id={`journal-card-${entry.id}`}
                    padding="p-5 sm:p-6"
                    className="relative group transition-all"
                  >
                    {/* Top Row: Gold-outlined blessing chip */}
                    <div className="flex items-center justify-between mb-3.5">
                      <span className="inline-block px-3.5 py-1 rounded-full text-xs font-semibold text-[#EDEDF5] border border-[#C8A951] bg-[#C8A951]/5 shadow-sm">
                        {entry.shortTitle ? <Trans i18nKey="journal.entryChip" values={{ title: entry.shortTitle }} components={{ t: <bdi dir="auto" /> }} /> : categoryName(entry.categoryLabel)}
                      </span>

                      {/* Delete Entry Button */}
                      <button
                        onClick={() => {
                          if (window.confirm(t('journal.confirmDeleteEntry'))) {
                            onDeleteEntry(entry.id);
                          }
                        }}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-[#AEAECB] hover:text-red-400 p-1"
                        title={t('common.delete')}
                        aria-label={t('journal.deleteEntry')}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    {/* Entry Reflection Text */}
                    <p dir="auto" className="text-base sm:text-lg text-[#EDEDF5] leading-[1.9] font-sans mb-3.5">
                      {entry.text}
                    </p>

                    {/* Bottom Row: Time Stamp */}
                    <div className="flex items-center gap-1.5 text-xs text-[#AEAECB]/80 pt-1">
                      <Clock size={14} />
                      <span>{formatTimestampTime(entry.createdAt)}</span>
                    </div>
                  </GlassCard>
                ))}
              </div>
            ))
          )}
        </div>
      )}

      {/* Segment 2: Personal Blessings Content (نِعَمي) */}
      {segment === 'personal' && (
        <div className="space-y-4">
          {/* Add New Personal Blessing Button */}
          <button
            onClick={() => setIsComposeOpen(true)}
            className="w-full py-4 px-5 rounded-2xl bg-[#6C63FF] hover:bg-[#594DFF] text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-[#6C63FF]/20 transition-all active:scale-98"
          >
            <Plus size={20} />
            <span>{t('journal.addPersonal')}</span>
          </button>

          {filteredUserBlessings.length === 0 ? (
            <GlassCard className="text-center py-12 px-6">
              <Sparkles size={36} className="text-[#C8A951]/60 mx-auto mb-3" strokeWidth={1.5} />
              <h3 className="text-lg font-serif font-bold text-[#EDEDF5] mb-1">
                {t('journal.personalEmptyTitle')}
              </h3>
              <p className="text-sm text-[#AEAECB] max-w-xs mx-auto">
                {t('journal.personalEmptyBody')}
              </p>
            </GlassCard>
          ) : (
            filteredUserBlessings.map(blessing => (
              <GlassCard
                key={blessing.id}
                padding="p-5 sm:p-6"
                className="space-y-4 relative group"
              >
                {/* Header: Title + Category + Actions */}
                <div className="flex items-start justify-between">
                  <div className="space-y-1.5">
                    <span className="inline-block px-3 py-0.5 rounded-full text-xs font-medium text-[#C8A951] bg-[#C8A951]/10 border border-[#C8A951]/30">
                      {categoryName(blessing.category)}
                    </span>
                    <h3 dir="auto" className="text-xl sm:text-2xl font-serif font-bold text-[#EDEDF5]">
                      {blessing.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onToggleFavoriteBlessing(blessing.id)}
                      className={`p-1.5 rounded-full transition-colors ${
                        blessing.isFavorite ? 'text-[#E4C368]' : 'text-[#AEAECB]/50 hover:text-white'
                      }`}
                      title={blessing.isFavorite ? t('journal.unfavorite') : t('journal.favorite')}
                    >
                      <Star size={18} fill={blessing.isFavorite ? '#E4C368' : 'none'} />
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(t('journal.confirmDeletePersonal'))) {
                          onDeleteUserBlessing(blessing.id);
                        }
                      }}
                      className="p-1.5 text-[#AEAECB]/50 hover:text-red-400 transition-colors"
                      title={t('common.delete')}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                {/* 3 Prompts Content */}
                <div className="space-y-3 text-sm sm:text-base text-[#C7C4D8] border-t border-[#2E2E4A]/80 pt-4">
                  {blessing.prompt1 && (
                    <div className="space-y-1">
                      <span className="text-xs font-bold text-[#AEAECB] block">{t('journal.promptLastFelt')}</span>
                      <p dir="auto" className="leading-[1.9] bg-black/20 p-3 rounded-xl">{blessing.prompt1}</p>
                    </div>
                  )}

                  {blessing.prompt2 && (
                    <div className="space-y-1">
                      <span className="text-xs font-bold text-[#AEAECB] block">{t('journal.promptIfGone')}</span>
                      <p dir="auto" className="leading-[1.9] bg-black/20 p-3 rounded-xl">{blessing.prompt2}</p>
                    </div>
                  )}

                  {blessing.prompt3 && (
                    <div className="space-y-1">
                      <span className="text-xs font-bold text-[#E4C368] block">{t('journal.promptPraiseNow')}</span>
                      <p dir="auto" className="leading-[1.9] bg-black/20 p-3 rounded-xl text-[#EDEDF5] font-medium">{blessing.prompt3}</p>
                    </div>
                  )}
                </div>

                {/* Timestamp */}
                <div className="flex items-center justify-between text-xs text-[#AEAECB]/70 pt-1">
                  <span>{t('journal.addedAt', { time: formatTimestampTime(blessing.createdAt) })}</span>
                </div>
              </GlassCard>
            ))
          )}
        </div>
      )}

      {/* Compose Blessing Modal (Matches ref-05-compose.png) */}
      {isComposeOpen && (
        <ComposeBlessingModal
          onClose={() => setIsComposeOpen(false)}
          onSave={onAddUserBlessing}
        />
      )}
    </div>
  );
};

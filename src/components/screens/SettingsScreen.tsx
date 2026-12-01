import React, { useState, useRef } from 'react';
import { 
  Sun, 
  Moon, 
  Type, 
  Minus,
  Plus,
  Bell, 
  Download, 
  Upload, 
  ShieldCheck, 
  BookMarked, 
  RotateCcw, 
  Share2, 
  Info,
  Check,
  Code2,
  Contrast,
  BookOpen
} from 'lucide-react';
import { useStore } from '../../lib/store';
import { DisplayFontFamily } from '../../types';
import { GlassCard } from '../common/GlassCard';
import { useLang, setLanguage, AR_TEXT, Lang } from '../../i18n';
import { formatClockTime } from '../../i18n/format';
import {
  isPremium,
  getDeveloperPremiumSync,
  setDeveloperPremium,
  subscribeEntitlementChange,
  PAYWALL_ENABLED
} from '../../lib/entitlements';
import { toLocalDateString } from '../../lib/dates';
import { devResetTodayPacingLock, devResetEntireJourney } from '../../lib/journeyStore';
import { AboutModal } from './AboutModal';
import { ContentReviewModal } from './ContentReviewModal';
import { PrivacyPolicyModal } from './PrivacyPolicyModal';
import { PremiumPaywallScreen } from './PremiumPaywallScreen';

/** Names, badges and descriptions are in the translation files under `settings.fonts.<id>`. */
const DISPLAY_FONT_OPTIONS: Array<{
  id: DisplayFontFamily;
  fontStack: string;
}> = [
  { id: 'ibm', fontStack: "'IBM Plex Sans Arabic', sans-serif" },
  { id: 'noto-naskh', fontStack: "'Noto Naskh Arabic', 'Amiri', serif" },
  { id: 'amiri', fontStack: "'Amiri', serif" },
  { id: 'tajawal', fontStack: "'Tajawal', sans-serif" }
];

export const SettingsScreen: React.FC = () => {
  const {
    theme,
    highContrast,
    nightReadingMode,
    fontFamily,
    fontSize,
    notificationsEnabled,
    notificationTime,
    setTheme,
    setHighContrast,
    setNightReadingMode,
    setFontFamily,
    setFontSize,
    setNotificationsEnabled,
    setNotificationTime,
    exportBackupJSON,
    importBackupJSON,
    replayTour,
    triggerHaptic
  } = useStore();

  const { t, dir, lang } = useLang();
  const [isTimePickerOpen, setIsTimePickerOpen] = useState(false);
  const [modalType, setModalType] = useState<'none' | 'about' | 'review' | 'privacy' | 'paywall'>('none');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [devPremium, setDevPremium] = useState<boolean>(() => getDeveloperPremiumSync());
  const [showDevPanel, setShowDevPanel] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    void isPremium().then(setDevPremium);
    return subscribeEntitlementChange(setDevPremium);
  }, []);

  const handleExportBackup = () => {
    try {
      const jsonStr = exportBackupJSON();
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `alhamd-backup-${toLocalDateString()}.json`;
      link.click();
      URL.revokeObjectURL(url);
      triggerHaptic('success');
    } catch {
      setImportStatus(t('settings.exportFailed'));
      setTimeout(() => setImportStatus(null), 3500);
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      const content = event.target?.result as string;
      if (content) {
        const res = importBackupJSON(content);
        setImportStatus(res.message);
        setTimeout(() => setImportStatus(null), 4000);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleShareApp = async () => {
    const shareData = {
      title: t('settings.shareTitle'),
      text: t('settings.shareText'),
      url: window.location.href
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {}
    } else {
      await navigator.clipboard.writeText(`${shareData.title}\n${shareData.text}\n${shareData.url}`);
      setImportStatus(t('settings.linkCopied'));
      setTimeout(() => setImportStatus(null), 3500);
    }
  };

  return (
    <div className="w-full pb-28 pt-4 px-4 sm:px-6 max-w-lg md:max-w-2xl lg:max-w-3xl mx-auto space-y-6 animate-fade-in" dir={dir}>
      {/* Title */}
      <div className="text-start space-y-1">
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#EDEDF5]">
          {t('settings.title')}
        </h1>
        <p className="text-xs sm:text-sm text-[#AEAECB]">
          {t('settings.subtitle')}
        </p>
      </div>

      {importStatus && (
        <div className="p-3.5 rounded-2xl bg-[#6C63FF]/20 border border-[#6C63FF]/50 text-xs font-semibold text-[#EDEDF5] text-center flex items-center justify-center gap-2">
          <Check size={16} className="text-[#E4C368]" />
          <span>{importStatus}</span>
        </div>
      )}

      {/* 0. Language */}
      <GlassCard padding="p-5" className="space-y-3" id="settings-language">
        <div className="space-y-1">
          <h3 className="text-xs font-bold text-[#AEAECB] uppercase tracking-wider">
            {t('settings.language.title')}
          </h3>
          <p className="text-[11px] text-[#AEAECB] leading-relaxed">{t('settings.language.hint')}</p>
        </div>
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={t('settings.language.title')}>
          {(['ar', 'en'] as Lang[]).map(option => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={lang === option}
              id={`settings-language-${option}`}
              lang={option}
              onClick={() => {
                setLanguage(option);
                triggerHaptic('light');
              }}
              className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                lang === option
                  ? 'bg-[#6C63FF] border-[#6C63FF] text-white shadow-md'
                  : 'bg-[#15152A] border-[#2E2E4A] text-[#AEAECB] hover:text-white'
              }`}
            >
              {lang === option && <Check size={15} />}
              <span>{t(`settings.language.${option}`)}</span>
            </button>
          ))}
        </div>
      </GlassCard>

      {/* 1. Appearance, Theme, Night Reading Mode & High-Light Text Contrast */}
      <GlassCard padding="p-5" className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-xs font-bold text-[#AEAECB] uppercase tracking-wider">
            {t('settings.appearanceTitle')}
          </h3>
          <div className="flex items-center gap-1.5">
            {nightReadingMode && (
              <span className="px-2.5 py-0.5 rounded-lg bg-[#E4C368]/15 border border-[#E4C368]/40 text-[11px] font-bold text-[#E4C368]">
                {t('settings.nightModeOnBadge')}
              </span>
            )}
            {highContrast && (
              <span className="px-2.5 py-0.5 rounded-lg bg-[#E4C368]/15 border border-[#E4C368]/40 text-[11px] font-bold text-[#E4C368]">
                {t('settings.contrastOnBadge')}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              setTheme('dark');
              triggerHaptic('light');
            }}
            className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
              theme === 'dark'
                ? 'bg-[#6C63FF] border-[#6C63FF] text-white shadow-md'
                : 'bg-[#15152A] border-[#2E2E4A] text-[#AEAECB] hover:text-white'
            }`}
          >
            <Moon size={16} />
            <span>{t('settings.dark')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTheme('light');
              triggerHaptic('light');
            }}
            className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
              theme === 'light'
                ? 'bg-[#6C63FF] border-[#6C63FF] text-white shadow-md'
                : 'bg-[#15152A] border-[#2E2E4A] text-[#AEAECB] hover:text-white'
            }`}
          >
            <Sun size={16} />
            <span>{t('settings.light')}</span>
          </button>
        </div>

        {/* Night Reading Mode Toggle (Low Blue Light & Deeper Warm Shades before sleep) */}
        <div className="pt-3 border-t border-[#2E2E4A]/80 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="text-start space-y-1">
              <div className="flex items-center gap-2">
                <Moon size={16} className="text-[#E4C368]" />
                <span className="text-xs sm:text-sm font-bold text-[#EDEDF5]">
                  {t('settings.nightMode')}
                </span>
              </div>
              <p className="text-[11px] text-[#AEAECB] leading-relaxed">
                {t('settings.nightModeHint')}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={nightReadingMode}
              aria-label={t('settings.nightModeAria')}
              onClick={() => {
                setNightReadingMode(!nightReadingMode);
                triggerHaptic('light');
              }}
              className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out p-0.5 ${
                nightReadingMode ? 'bg-[#6C63FF]' : 'bg-[#2E2E4A]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                  nightReadingMode ? 'rtl:-translate-x-6 ltr:translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* High Contrast Text Toggle for High Ambient Lighting */}
        <div className="pt-3 border-t border-[#2E2E4A]/80 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="text-start space-y-1">
              <div className="flex items-center gap-2">
                <Contrast size={16} className="text-[#E4C368]" />
                <span className="text-xs sm:text-sm font-bold text-[#EDEDF5]">
                  {t('settings.contrast')}
                </span>
              </div>
              <p className="text-[11px] text-[#AEAECB] leading-relaxed">
                {t('settings.contrastHint')}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={highContrast}
              aria-label={t('settings.contrast')}
              onClick={() => {
                setHighContrast(!highContrast);
                triggerHaptic('light');
              }}
              className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out p-0.5 ${
                highContrast ? 'bg-[#6C63FF]' : 'bg-[#2E2E4A]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                  highContrast ? 'rtl:-translate-x-6 ltr:translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Quick One-Tap Preset for Bright Daylight Reading */}
          {!(theme === 'light' && highContrast) && (
            <button
              type="button"
              onClick={() => {
                setTheme('light');
                setHighContrast(true);
                triggerHaptic('medium');
              }}
              className="w-full py-2.5 px-3.5 rounded-xl bg-[#15152A] hover:bg-[#25232E] border border-[#2E2E4A] text-xs font-semibold text-[#E4C368] flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Sun size={14} />
              <span>{t('settings.brightPreset')}</span>
            </button>
          )}
        </div>
      </GlassCard>

      {/* 2. Display Font Family & Numeric Font Size Control for Long Reading */}
      <GlassCard padding="p-5" className="space-y-5">
        {/* Font Family Selector */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen size={16} className="text-[#C8A951]" />
              <span className="text-xs font-bold text-[#AEAECB] uppercase tracking-wider">
                {t('settings.fontTitle')}
              </span>
            </div>
            <span className="text-[11px] text-[#AEAECB]">
              {t('settings.fontHint')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {DISPLAY_FONT_OPTIONS.map((option) => {
              const isSelected = fontFamily === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setFontFamily(option.id);
                    triggerHaptic('light');
                  }}
                  style={{ fontFamily: option.fontStack }}
                  className={`p-3.5 rounded-2xl border text-start transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    isSelected
                      ? 'bg-[#6C63FF]/15 border-[#6C63FF] shadow-sm'
                      : 'bg-[#15152A] border-[#2E2E4A] hover:border-[#6C63FF]/45'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-sm font-bold text-[#EDEDF5]">
                      {t(`settings.fonts.${option.id}.name`)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold ${
                        isSelected
                          ? 'bg-[#6C63FF] text-white'
                          : 'bg-[#1E1E38] text-[#E4C368] border border-[#2E2E4A]'
                      }`}
                    >
                      {t(`settings.fonts.${option.id}.badge`)}
                    </span>
                  </div>
                  <p className="text-xs text-[#C7C4D8] leading-relaxed">
                    {t(`settings.fonts.${option.id}.description`)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Numeric Font Size Control (12px – 24px) */}
        <div className="pt-4 border-t border-[#2E2E4A]/80 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Type size={16} className="text-[#C8A951]" />
              <span className="text-xs font-bold text-[#AEAECB] uppercase tracking-wider">
                {t('settings.fontSizeTitle', { min: 12, max: 24 })}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {fontSize !== 16 && (
                <button
                  type="button"
                  onClick={() => {
                    setFontSize(16);
                    triggerHaptic('light');
                  }}
                  className="text-[11px] font-medium text-[#AEAECB] hover:text-[#E4C368] px-2 py-1 rounded-lg border border-[#2E2E4A] transition-colors cursor-pointer"
                  title={t('settings.fontSizeResetTitle')}
                >
                  {t('settings.fontSizeReset', { size: 16 })}
                </button>
              )}
              <span className="px-2.5 py-1 rounded-lg bg-[#15152A] border border-[#C8A951]/40 text-xs font-bold text-[#E4C368]">
                {t('settings.fontSizeValue', { size: fontSize })}
              </span>
            </div>
          </div>

          {/* Stepper + Slider + Direct Number Input */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setFontSize(fontSize - 1);
                triggerHaptic('light');
              }}
              disabled={fontSize <= 12}
              className="w-10 h-10 rounded-xl bg-[#15152A] hover:bg-[#25232E] disabled:opacity-40 border border-[#2E2E4A] flex items-center justify-center text-[#EDEDF5] transition-colors cursor-pointer shrink-0"
              aria-label={t('settings.fontSmaller')}
            >
              <Minus size={16} />
            </button>

            <div className="flex-1 flex flex-col gap-1.5">
              <input
                type="range"
                min={12}
                max={24}
                step={0.5}
                value={fontSize}
                onChange={e => setFontSize(parseFloat(e.target.value))}
                aria-label={t('settings.fontSlider')}
                className="w-full accent-[#C8A951] cursor-pointer h-2 rounded-lg"
                dir="ltr"
              />
              <div className="flex justify-between text-[11px] text-[#AEAECB] px-0.5" dir="ltr">
                <span>12px</span>
                <span>16px</span>
                <span>20px</span>
                <span>24px</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setFontSize(fontSize + 1);
                triggerHaptic('light');
              }}
              disabled={fontSize >= 24}
              className="w-10 h-10 rounded-xl bg-[#15152A] hover:bg-[#25232E] disabled:opacity-40 border border-[#2E2E4A] flex items-center justify-center text-[#EDEDF5] transition-colors cursor-pointer shrink-0"
              aria-label={t('settings.fontLarger')}
            >
              <Plus size={16} />
            </button>

            {/* Direct Number Input */}
            <div className="flex items-center bg-[#15152A] border border-[#2E2E4A] focus-within:border-[#C8A951] rounded-xl px-2.5 h-10 shrink-0" dir="ltr">
              <input
                type="number"
                min={12}
                max={24}
                step={0.5}
                value={fontSize}
                onChange={e => {
                  const val = parseFloat(e.target.value);
                  if (!isNaN(val)) setFontSize(val);
                }}
                aria-label={t('settings.fontInput')}
                className="w-12 bg-transparent text-center text-sm font-bold text-[#EDEDF5] outline-none"
              />
              <span className="text-[11px] text-[#AEAECB] select-none">px</span>
            </div>
          </div>

          {/* Live Reading & Contrast Preview Box */}
          <div
            className="rounded-2xl p-4 border text-start space-y-2"
            style={{
              backgroundColor: 'var(--bg-sunken)',
              borderColor: 'var(--border-hairline)'
            }}
          >
            <p {...AR_TEXT} className="font-quran ayah-text text-lg text-center leading-[2.0]" style={{ color: 'var(--ayah-color)' }}>
              ﴿وَإِن تَعُدُّوا نِعْمَتَ اللَّهِ لَا تُحْصُوهَا﴾
            </p>
            <p className="text-sm text-[#EDEDF5] leading-[1.95]">
              {t('settings.previewSample')}
            </p>
            <div className="flex items-center justify-between flex-wrap gap-2 pt-1 text-[11px] text-[#AEAECB]">
              <span>
                {t('settings.previewFont', { font: t(`settings.fonts.${fontFamily}.name`), size: fontSize })}
              </span>
              <span>
                {nightReadingMode
                  ? t('settings.previewNight')
                  : highContrast
                  ? t('settings.previewContrast')
                  : t('settings.previewStandard')}
              </span>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* 3. Daily Reminder */}
      <GlassCard padding="p-5" className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-start">
            <span className="text-xs font-bold text-[#AEAECB] uppercase tracking-wider block">
              {t('settings.reminderTitle')}
            </span>
            <span className="text-xs text-[#C7C4D8]">
              {t('settings.reminderHint')}
            </span>
          </div>

          {/* Toggle button */}
          <button
            onClick={() => setNotificationsEnabled(!notificationsEnabled)}
            role="switch"
            aria-checked={notificationsEnabled}
            aria-label={t('settings.reminderToggle')}
            className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out p-0.5 ${
              notificationsEnabled ? 'bg-[#6C63FF]' : 'bg-[#2E2E4A]'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                notificationsEnabled ? 'rtl:-translate-x-6 ltr:translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {notificationsEnabled && (
          <div className="flex items-center justify-between border-t border-[#2E2E4A]/80 pt-3">
            <span className="text-xs text-[#AEAECB]">{t('settings.reminderTime')}</span>
            <button
              onClick={() => setIsTimePickerOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-[#15152A] border border-[#2E2E4A] text-xs font-bold text-[#E4C368] hover:border-[#C8A951]"
            >
              {formatClockTime(notificationTime)}
            </button>
          </div>
        )}
      </GlassCard>

      {/* 4. Local Backup & Restore */}
      <GlassCard padding="p-5" className="space-y-4">
        <h3 className="text-xs font-bold text-[#AEAECB] uppercase tracking-wider">
          {t('settings.backupTitle')}
        </h3>
        <p className="text-xs text-[#AEAECB] leading-relaxed">
          {t('settings.backupHint')}
        </p>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            onClick={handleExportBackup}
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#1E1E38] hover:bg-[#25232E] border border-[#2E2E4A] text-xs font-semibold text-[#EDEDF5] transition-colors"
          >
            <Download size={15} />
            <span>{t('settings.exportFile')}</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#1E1E38] hover:bg-[#25232E] border border-[#2E2E4A] text-xs font-semibold text-[#EDEDF5] transition-colors"
          >
            <Upload size={15} />
            <span>{t('settings.importFile')}</span>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImportFile}
            accept=".json"
            className="hidden"
          />
        </div>
      </GlassCard>

      {/* 5. General & Informational Links */}
      <div className="space-y-2">
        <button
          onClick={() => setModalType('review')}
          className="w-full p-4 rounded-2xl bg-[#1E1E38]/80 hover:bg-[#25232E] border border-[#2E2E4A] flex items-center justify-between text-xs font-semibold text-[#EDEDF5] transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <BookMarked size={16} className="text-[#C8A951]" />
            <span>{t('settings.contentReview')}</span>
          </div>
        </button>

        <button
          onClick={() => setModalType('about')}
          className="w-full p-4 rounded-2xl bg-[#1E1E38]/80 hover:bg-[#25232E] border border-[#2E2E4A] flex items-center justify-between text-xs font-semibold text-[#EDEDF5] transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <Info size={16} className="text-[#6C63FF]" />
            <span>{t('settings.about')}</span>
          </div>
          <span className="text-[11px] text-[#AEAECB]">{t('settings.aboutHint')}</span>
        </button>

        <button
          onClick={() => setModalType('privacy')}
          className="w-full p-4 rounded-2xl bg-[#1E1E38]/80 hover:bg-[#25232E] border border-[#2E2E4A] flex items-center justify-between text-xs font-semibold text-[#EDEDF5] transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={16} className="text-emerald-400" />
            <span>{t('settings.privacy')}</span>
          </div>
          <span className="text-[11px] text-[#AEAECB]">{t('settings.privacyHint')}</span>
        </button>

        <button
          onClick={replayTour}
          className="w-full p-4 rounded-2xl bg-[#1E1E38]/80 hover:bg-[#25232E] border border-[#2E2E4A] flex items-center justify-between text-xs font-semibold text-[#EDEDF5] transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <RotateCcw size={16} className="text-[#E4C368]" />
            <span>{t('settings.replayTour')}</span>
          </div>
          <span className="text-[11px] text-[#AEAECB]">{t('settings.tourSteps', { count: 4 })}</span>
        </button>

        <button
          onClick={handleShareApp}
          className="w-full p-4 rounded-2xl bg-[#1E1E38]/80 hover:bg-[#25232E] border border-[#2E2E4A] flex items-center justify-between text-xs font-semibold text-[#EDEDF5] transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <Share2 size={16} className="text-[#6C63FF]" />
            <span>{t('settings.shareApp')}</span>
          </div>
          <span className="text-[11px] text-[#AEAECB]">{t('settings.shareAppHint')}</span>
        </button>

        {/* Developer Mode Toggle ('وضع المطور: تفعيل الرحلة') for testing «رحلتي» locally before subscribing.
            Rendered only when there is a paywall to test (see PAYWALL_ENABLED). */}
        {PAYWALL_ENABLED && (
        <div className="pt-2">
          <div className="p-4 rounded-2xl bg-[#1E1E38]/90 border border-dashed border-[#2E2E4A] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="text-start space-y-1">
                <div className="flex items-center gap-2">
                  <Code2 size={15} className="text-[#6C63FF]" />
                  <span className="text-xs font-bold text-[#EDEDF5]">
                    {t('settings.dev.title')}
                  </span>
                </div>
                <span className="text-[11px] text-[#AEAECB] block leading-relaxed">
                  {t('settings.dev.hint')}
                </span>
                <span className="text-[11px] text-[#E4C368] block">
                  {devPremium
                    ? t('settings.dev.on')
                    : t('settings.dev.off')}
                </span>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={devPremium}
                aria-label={t('settings.dev.title')}
                onClick={() => {
                  const next = !devPremium;
                  setDeveloperPremium(next);
                  setDevPremium(next);
                  triggerHaptic('light');
                }}
                className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out p-0.5 ${
                  devPremium ? 'bg-[#6C63FF]' : 'bg-[#2E2E4A]'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                    devPremium ? 'rtl:-translate-x-6 ltr:translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#2E2E4A]/70">
              <span className="text-[11px] text-[#AEAECB]">
                {t('settings.dev.localCheck')} <code className="text-[#C7C4D8]">isPremium()</code> {t('settings.dev.localCheckSuffix')}
              </span>
              <button
                type="button"
                onClick={() => setShowDevPanel((prev) => !prev)}
                className="text-[11px] font-medium text-[#E4C368] hover:underline cursor-pointer"
              >
                {showDevPanel ? t('settings.dev.hideTools') : t('settings.dev.showTools')}
              </button>
            </div>

            {showDevPanel && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#2E2E4A] animate-fade-in">
                <button
                  type="button"
                  onClick={() => {
                    devResetTodayPacingLock();
                    setImportStatus(t('settings.dev.pacingUnlocked'));
                    setTimeout(() => setImportStatus(null), 3500);
                    triggerHaptic('light');
                  }}
                  className="py-2.5 px-3 rounded-xl bg-[#15152A] hover:bg-[#25232E] border border-[#2E2E4A] text-[11px] font-semibold text-[#C7C4D8] hover:text-[#EDEDF5] transition-colors cursor-pointer"
                >
                  {t('settings.dev.skipPacing')}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    devResetEntireJourney();
                    setImportStatus(t('settings.dev.journeyReset'));
                    setTimeout(() => setImportStatus(null), 3500);
                    triggerHaptic('medium');
                  }}
                  className="py-2.5 px-3 rounded-xl bg-[#15152A] hover:bg-[#25232E] border border-[#2E2E4A] text-[11px] font-semibold text-[#C7C4D8] hover:text-[#EDEDF5] transition-colors cursor-pointer"
                >
                  {t('settings.dev.resetJourney')}
                </button>

                <button
                  type="button"
                  onClick={() => setModalType('paywall')}
                  className="sm:col-span-2 py-2.5 px-3 rounded-xl bg-[#6C63FF]/15 hover:bg-[#6C63FF]/25 border border-[#6C63FF]/40 text-[11px] font-semibold text-[#EDEDF5] transition-colors cursor-pointer"
                >
                  {t('settings.dev.previewPaywall')}
                </button>
              </div>
            )}
          </div>
        </div>
        )}
      </div>

      {/* Time Picker Modal */}
      {isTimePickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in" dir={dir}>
          <div className="w-full max-w-xs bg-[#1E1E38] border border-[#2E2E4A] rounded-2xl p-5 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-[#EDEDF5] text-center">
              {t('settings.timePickerTitle')}
            </h3>
            <input
              type="time"
              defaultValue={notificationTime}
              onChange={e => setNotificationTime(e.target.value)}
              className="w-full p-3 rounded-xl bg-[#15152A] border border-[#2E2E4A] text-[#EDEDF5] text-center text-lg font-bold outline-none"
            />
            <button
              onClick={() => setIsTimePickerOpen(false)}
              className="w-full py-3 rounded-xl bg-[#6C63FF] hover:bg-[#594DFF] text-white font-bold text-sm transition-colors"
            >
              {t('settings.done')}
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      {modalType === 'about' && (
        <AboutModal
          onClose={() => setModalType('none')}
          onOpenContentReview={() => setModalType('review')}
          onOpenPrivacyPolicy={() => setModalType('privacy')}
        />
      )}

      {modalType === 'review' && (
        <ContentReviewModal onClose={() => setModalType('none')} />
      )}

      {modalType === 'privacy' && (
        <PrivacyPolicyModal onClose={() => setModalType('none')} />
      )}

      {PAYWALL_ENABLED && modalType === 'paywall' && (
        <PremiumPaywallScreen
          onClose={() => setModalType('none')}
          onUnlocked={() => {
            setDevPremium(true);
            setModalType('none');
          }}
        />
      )}
    </div>
  );
};

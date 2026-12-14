import i18n from 'i18next';
import { toArabicNumerals } from '../lib/arabic';

type Lang = 'ar' | 'en';

function lng(lang?: Lang): Lang {
  if (lang) return lang;
  return i18n.language === 'en' ? 'en' : 'ar';
}

/** A number in the UI language's digits: ٣ in Arabic, 3 in English. */
export function formatNumber(value: number | string, lang?: Lang): string {
  if (lng(lang) === 'ar') return toArabicNumerals(value);
  if (typeof value === 'number') return new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(value);
  return String(value);
}

/** "42٪" in Arabic, "42%" in English. */
export function formatPercent(value: number, lang?: Lang): string {
  return lng(lang) === 'ar' ? `${toArabicNumerals(value)}٪` : `${value}%`;
}

function clock(hours24: number, minutes: string, lang: Lang): string {
  const isPM = hours24 >= 12;
  let h = hours24;
  if (h > 12) h -= 12;
  if (h === 0) h = 12;
  if (lang === 'ar') return `${toArabicNumerals(h)}:${toArabicNumerals(minutes)} ${isPM ? 'م' : 'ص'}`;
  return `${h}:${minutes} ${isPM ? 'PM' : 'AM'}`;
}

/** "HH:mm" as a 12-hour clock: "٩:٠٠ م" / "9:00 PM". */
export function formatClockTime(timeStr: string, lang?: Lang): string {
  if (!timeStr) return '';
  const parts = timeStr.split(':');
  if (parts.length < 2) return formatNumber(timeStr, lang);
  return clock(parseInt(parts[0], 10), parts[1], lng(lang));
}

/** The time of day of a timestamp: "٩:١٤ م" / "9:14 PM". */
export function formatTimestampTime(timestamp: number | Date, lang?: Lang): string {
  const date = new Date(timestamp);
  return clock(date.getHours(), String(date.getMinutes()).padStart(2, '0'), lng(lang));
}

/** A countdown as M:SS. */
export function formatCountdown(totalSec: number, lang?: Lang): string {
  const mins = Math.floor(totalSec / 60);
  const secs = String(totalSec % 60).padStart(2, '0');
  return `${formatNumber(mins, lang)}:${formatNumber(secs, lang)}`;
}

/** Weekday name in the UI language. */
export function formatWeekday(date: Date, lang?: Lang): string {
  return new Intl.DateTimeFormat(lng(lang) === 'ar' ? 'ar-SA' : 'en-US', { weekday: 'long' }).format(date);
}

/** Gregorian date, e.g. "٢٠ أكتوبر ٢٠٢٦" / "20 October 2026". */
export function formatGregorianDate(date: Date, lang?: Lang): string {
  return new Intl.DateTimeFormat(lng(lang) === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

import React from 'react';
import { useLang } from '../../i18n';
import type { ContentField, SectionFile } from '../../i18n/content';

/**
 * English shown under the Arabic content, with numbered citations and a Sources
 * list. Only rendered in English mode, from src/content-i18n/ (see i18n/content.ts).
 */

export function Cites({ nums, section }: { nums?: number[]; section: SectionFile }) {
  const { t } = useLang();
  if (!nums?.length) return null;
  return (
    <>
      {nums.map((n) => {
        const src = section.sources.find((s) => s.n === n);
        return (
          <sup key={n} className="ms-0.5">
            <a
              href={src?.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('content.citeAria', { n })}
              className="text-[#C8A951] hover:underline font-semibold not-italic"
            >
              [{n}]
            </a>
          </sup>
        );
      })}
    </>
  );
}

/** Just the citation marks of a field, for text rendered by its own component. */
export function EnCites({ field, section }: { field?: ContentField; section: SectionFile }) {
  return <Cites nums={field?.cite} section={section} />;
}

interface EnTextProps {
  field?: ContentField;
  section: SectionFile;
  className?: string;
  /** Wrap the text in quotation marks (sayings, duas). */
  quoted?: boolean;
}

/** One English field. Says so when the English is still pending, instead of leaving a gap. */
export function EnText({ field, section, className = '', quoted }: EnTextProps) {
  const { t } = useLang();
  if (!field) return null;
  if (!field.text) {
    return (
      <p lang="en" dir="ltr" className="text-[11px] text-[#AEAECB] italic leading-relaxed text-start" title={field.note}>
        {field.kind === 'hadith' ? t('content.hadithPending') : t('content.pending')}
        <Cites nums={field.cite} section={section} />
      </p>
    );
  }
  const text = quoted ? `“${field.text}”` : field.text;
  return (
    <div lang="en" dir="ltr" className="text-start space-y-0.5">
      <p className={className}>
        {text}
        <Cites nums={field.cite} section={section} />
      </p>
      {field.kind === 'quran' && (
        <p className="text-[11px] text-[#AEAECB]">
          {field.ref}
          {field.partOfVerse ? ` (${t('content.partOfVerse')})` : ''} · {field.translation === 'Saheeh International' ? t('content.saheeh') : field.translation}
        </p>
      )}
      {field.kind === 'scholar' && (
        <>
          {field.attribution && <p className="text-[11px] font-medium text-[#C8A951]">— {field.attribution}</p>}
          {field.label && <p className="text-[10px] text-[#AEAECB] italic">{field.label}</p>}
        </>
      )}
    </div>
  );
}

export function DraftBadge({ section }: { section: SectionFile }) {
  const { t } = useLang();
  if (section.status !== 'draft') return null;
  return (
    <span
      lang="en"
      className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full border border-[#C8A951]/50 text-[#E4C368] bg-[#15152A]/80"
    >
      {t('content.draftBadge')}
    </span>
  );
}

/** Source notes quote the Arabic in «…»; mark those runs as Arabic so they render right-to-left. */
function withArabicQuotes(text: string): React.ReactNode {
  return text.split(/(«[^»]*»)/).map((part, i) =>
    part.startsWith('«') ? (
      <bdi key={i} lang="ar" dir="rtl">
        {part}
      </bdi>
    ) : (
      part
    )
  );
}

/** Numbered Sources list for the citations used on one screen, each linking to the passage on Qaf. */
export function SourcesList({ nums, section }: { nums: number[]; section: SectionFile }) {
  const { t } = useLang();
  const items = nums.map((n) => section.sources.find((s) => s.n === n)).filter(Boolean) as SectionFile['sources'];
  if (!items.length) return null;
  return (
    <div lang="en" dir="ltr" className="w-full text-start border-t border-[#2E2E4A]/80 pt-3 mt-2 space-y-1.5">
      <h3 className="text-xs font-bold text-[#C8A951]">{t('content.sources')}</h3>
      <ol className="space-y-1.5">
        {items.map((s) => (
          <li key={s.n} className="text-[11px] leading-relaxed text-[#C7C4D8]">
            <span className="font-semibold text-[#E4C368]">[{s.n}]</span> <span className="italic">{s.book}</span>, {s.ref}. {withArabicQuotes(s.verifies)}.
            {s.note ? <> <span className="text-[#AEAECB]">{withArabicQuotes(s.note)}</span></> : null}{' '}
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-[#C8A951] hover:underline whitespace-nowrap">
              {t('content.viewOnQaf')}
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

interface OurTextProps {
  field?: ContentField;
  section?: SectionFile;
  className?: string;
  /** The Arabic element, shown when there is no English for this field. */
  children: React.ReactNode;
}

/**
 * Our own text (titles, reflections, prompts, actions). With an English
 * translation it replaces the Arabic; without one, the Arabic stays and, when
 * a translation file covers the item, a short "pending" note follows it.
 * Sacred text never goes through this: it keeps the Arabic and adds EnText below.
 */
export function OurText({ field, section, className = '', children }: OurTextProps) {
  if (field?.text && section) {
    return (
      <p lang="en" dir="ltr" className={className}>
        {field.text}
        <Cites nums={field.cite} section={section} />
      </p>
    );
  }
  return (
    <>
      {children}
      {field && section && <EnText field={field} section={section} />}
    </>
  );
}

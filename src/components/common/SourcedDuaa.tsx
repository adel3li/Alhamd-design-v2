import React from 'react';
import { SourcedDuaa as SourcedDuaaData } from '../../types';
import { toArabicNumerals } from '../../lib/arabic';
import { useLang, AR_TEXT } from '../../i18n';
import type { ContentField, SectionFile } from '../../i18n/content';
import { EnText } from './ContentTranslation';

/**
 * A supplication taken verbatim from the Qur'an or a hadith collection,
 * shown beside the blessing's own short duaa on the praise step.
 */
export const SourcedDuaa: React.FC<{
  duaa: SourcedDuaaData | null | undefined;
  /** English, in English mode: Saheeh International or the published hadith translation. */
  en?: ContentField;
  section?: SectionFile;
}> = ({ duaa, en, section }) => {
  const { t } = useLang();
  if (!duaa || !duaa.text) return null;
  const isQuran = duaa.source === 'القرآن الكريم';
  return (
    <div className="mt-3 p-5 sm:p-6 rounded-2xl bg-[#1E1E38]/90 border border-[#C8A951]/30 space-y-2 shadow-lg animate-fade-in">
      <span className="text-sm font-bold text-[#E4C368] block">
        {isQuran ? t('duaa.fromQuran') : t('duaa.fromSunnah')}
      </span>
      {isQuran ? (
        <p {...AR_TEXT} className="font-quran ayah-text text-xl sm:text-2xl leading-[2.15] text-[#E4C368]">
          ﴿{duaa.text}﴾
        </p>
      ) : (
        <p {...AR_TEXT} className="font-serif text-[#EDEDF5] text-xl sm:text-2xl leading-[2.0]">«{duaa.text}»</p>
      )}
      <span {...AR_TEXT} className="block text-xs text-[#AEAECB]">
        {isQuran
          ? `سورة ${toArabicNumerals(duaa.reference)}`
          : `${duaa.source}: ${toArabicNumerals(duaa.reference)}`}
      </span>
      {en && section && (
        <>
          <EnText field={en} section={section} quoted className="text-sm sm:text-base text-[#C7C4D8] leading-relaxed" />
          {en.kind === 'hadith' && en.text && (
            <p lang="en" dir="ltr" className="text-[11px] text-[#AEAECB] text-start">
              {en.source}
              {en.translation ? ` · ${en.translation}` : ''}
            </p>
          )}
        </>
      )}
    </div>
  );
};

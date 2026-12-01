/**
 * English translations of the app's content (blessings, journey stages).
 *
 * Each section is its own JSON file under src/content-i18n/en/ (for example
 * journey/stage_ibadah.json). A new batch only adds files; nothing here changes.
 * The Arabic stays in src/data/ and is never copied or edited.
 *
 * A file whose status is "draft" is shown only when __SHOW_DRAFT_TRANSLATIONS__
 * is true (dev and preview builds). Production shows only "approved" files.
 * See docs/reference/13-localization.md, section 8.
 */
import { useLang } from './index';

export type TranslationKind = 'ours' | 'quran' | 'hadith' | 'scholar';

export interface ContentField {
  kind: TranslationKind;
  /** English text. Empty means not translated yet; `note` says why. */
  text: string;
  /** "Saheeh International", a hadith translator's name, "AI", or null when empty. */
  translation: string | null;
  /** Numbers into the file's `sources`. */
  cite?: number[];
  note?: string;
  /** Qur'an: surah name and verse, e.g. "Al-Ma’idah 5:3". */
  ref?: string;
  partOfVerse?: boolean;
  /** Hadith: collection and number. */
  source?: string;
  /** Scholar: who said it and where, in English. */
  attribution?: string;
  paraphrase?: boolean;
  /** Shown under AI translations of scholars' sayings. */
  label?: string;
}

export interface ContentSource {
  n: number;
  verifies: string;
  book: string;
  ref: string;
  url: string;
  note?: string;
}

export interface BlessingTranslation {
  title?: ContentField;
  shortTitle?: ContentField;
  openingLine?: ContentField;
  quran?: ContentField;
  hadith?: ContentField;
  scholarQuote?: ContentField;
  istisharSteps?: ContentField[];
  tadabbur?: ContentField;
  duaa?: ContentField;
  /** The verbatim Qur'an or hadith dua shown beside our own dua. */
  duaaSourced?: ContentField;
  journalPrompt?: ContentField;
}

export interface StageTranslation {
  id: string;
  title?: ContentField;
  focusLabel?: ContentField;
  focusDescription?: ContentField;
  intention?: ContentField;
}

export interface StationTranslation {
  blessingId: string;
  journalPrompt?: ContentField;
  dailyAction?: ContentField;
}

export interface SectionFile {
  schemaVersion: 1;
  section: string;
  lang: 'en';
  status: 'draft' | 'approved';
  reviewedBy: string;
  reviewDate: string | null;
  stage?: StageTranslation;
  stations?: StationTranslation[];
  blessings?: Record<string, BlessingTranslation>;
  sources: ContentSource[];
}

/** A translated item together with the file it came from, so citations resolve against that file's sources. */
export interface Located<T> {
  value: T;
  section: SectionFile;
}

const files = import.meta.glob<SectionFile>('../content-i18n/en/{blessings,journey}/*.json', { eager: true, import: 'default' });

const visible = Object.values(files).filter(
  (f) => f && f.lang === 'en' && (f.status === 'approved' || __SHOW_DRAFT_TRANSLATIONS__)
);

const blessings = new Map<string, Located<BlessingTranslation>>();
const stages = new Map<string, Located<StageTranslation>>();
const stations = new Map<string, Located<StationTranslation>>();

for (const section of visible) {
  for (const [id, value] of Object.entries(section.blessings ?? {})) blessings.set(id, { value, section });
  if (section.stage) {
    stages.set(section.stage.id, { value: section.stage, section });
    for (const st of section.stations ?? []) stations.set(`${section.stage.id}/${st.blessingId}`, { value: st, section });
  }
}

/**
 * English content for the current language. Every getter returns undefined in
 * Arabic, or when no visible translation file covers the item.
 */
export function useContentEn() {
  const { isEn } = useLang();
  return {
    blessing: (id?: string) => (isEn && id ? blessings.get(id) : undefined),
    stage: (id?: string) => (isEn && id ? stages.get(id) : undefined),
    station: (stageId?: string, blessingId?: string) =>
      isEn && stageId && blessingId ? stations.get(`${stageId}/${blessingId}`) : undefined
  };
}

/** Every citation number used by the given fields, sorted, for a per-item Sources list. */
export function citedNumbers(fields: Array<ContentField | undefined>): number[] {
  const set = new Set<number>();
  for (const f of fields) for (const n of f?.cite ?? []) set.add(n);
  return [...set].sort((a, b) => a - b);
}

export function allFields(b: BlessingTranslation): Array<ContentField | undefined> {
  return [b.title, b.openingLine, b.quran, b.hadith, b.tadabbur, b.scholarQuote, ...(b.istisharSteps ?? []), b.duaa, b.duaaSourced, b.journalPrompt];
}

/* ---------- Adhkar: Hisn al-Muslim, the daily dhikr list, Home inspirations ---------- */

export interface AdhkarItemTranslation {
  title?: ContentField;
  /** The dhikr itself: Saheeh International or a published hadith translation. */
  text?: ContentField;
  virtue?: ContentField;
}

export interface AdhkarFile extends SectionFile {
  hisn: {
    categories: Record<string, { title?: ContentField; subtitle?: ContentField; badge?: ContentField }>;
    items: Record<string, AdhkarItemTranslation>;
  };
  /** Same order as dailyDhikrs in src/data/dhikr.ts. */
  dhikr: AdhkarItemTranslation[];
  /** Same order as inspirations in src/data/inspirations.ts. */
  inspirations: AdhkarItemTranslation[];
  /** Hisn daily tips by id: title and content are ours, evidence is Qur'an or hadith. */
  tips: Record<string, { title?: ContentField; content?: ContentField; evidence?: ContentField }>;
  /** Other sacred lines on these screens, by key (e.g. "tasbih-header"). */
  extra: Record<string, AdhkarItemTranslation>;
}

const adhkarFiles = import.meta.glob<AdhkarFile>('../content-i18n/en/adhkar.json', { eager: true, import: 'default' });
const adhkar = Object.values(adhkarFiles).find(
  (f) => f && f.lang === 'en' && (f.status === 'approved' || __SHOW_DRAFT_TRANSLATIONS__)
);

/** English for the adhkar screens; every getter returns undefined in Arabic or when no visible file covers it. */
export function useAdhkarEn() {
  const { isEn } = useLang();
  const on = isEn && adhkar ? adhkar : undefined;
  return {
    section: on as SectionFile | undefined,
    category: (id: string) => on?.hisn.categories[id],
    item: (id: string) => on?.hisn.items[id],
    dhikr: (i: number) => (i >= 0 ? on?.dhikr[i] : undefined),
    inspiration: (i: number) => (i >= 0 ? on?.inspirations[i] : undefined),
    extra: (key: string) => on?.extra?.[key],
    tip: (id: string) => on?.tips?.[id]
  };
}

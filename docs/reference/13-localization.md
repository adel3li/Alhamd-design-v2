# 13. Localization (Arabic and English)

The app ships in Arabic (default, right-to-left) and English (left-to-right). This file covers how the two languages work in code, the rules for sacred text, the test, and the English glossary.

Status: **Phase 1 (interface) done; Phase 2 (content pilot) in review**. The pilot translates one journey stage, «منزل نعمة العبادة»; see section 8.

Phase 1 status: Every button, label, message, date and number is translated. Religious content (verses, hadith, adhkar, blessings, journey stations, scholars' sayings) is still shown in Arabic in both languages. Content translation comes in later phases, as separate files, behind review.

## 1. How it works

- **Library.** [i18next](https://www.i18next.com/) with [react-i18next](https://react.i18next.com/). React has no built-in localization system; this pair is the standard choice. Set up in `src/i18n/index.ts`, imported in `src/main.tsx` before `App`.
- **Messages.** `src/i18n/locales/ar/*.ts` and `src/i18n/locales/en/*.ts`, one file per area (core, onboarding, journal, home, reflection, tasbih, hisn, settings, consistency, share, charts, info, journey). Each `index.ts` spreads them into one object. The English object is typed `Messages<typeof ar>` (`src/i18n/locales/types.ts`), so a key missing from English fails `bun run lint`.
- **Arabic text is unchanged.** Arabic messages hold the exact strings the components had before. Arabic is the fallback language.
- **Reading strings.** `const { t, lang, dir, isAr, isEn } = useLang()` in components; `i18n.t(...)` outside React (the store's backup messages).
- **Embedded content.** When a message wraps an Arabic title or a user's own text, the message marks it with a tag (`<ar>{{title}}</ar>` or `<t>{{list}}</t>`) and the component renders it with `<Trans components={{ ar: <span {...AR_TEXT} /> }} />` or `<bdi dir="auto" />`, so the inserted text keeps its own direction.
- **Plurals.** `key_one` / `key_other` (English) follow `Intl.PluralRules`. Arabic keeps one form under `key_other`, which serves every count.
- **Numbers.** `{{count, num}}` in a message, or `formatNumber()` in code, gives Arabic-Indic digits (٣) in Arabic and Latin digits (3) in English. `src/i18n/format.ts` also has `formatPercent`, `formatClockTime` (12-hour, ص/م or AM/PM), `formatTimestampTime`, `formatCountdown`, `formatWeekday`, `formatGregorianDate` (`en-GB` in English).
- **Dates.** Hijri dates in English use the Umm al-Qura calendar numbers from `Intl` (`en-u-ca-islamic-umalqura-nu-latn`) with month names from `dates.hijriMonths`, so they match the Arabic dates day for day (`src/lib/hijri.ts`). Day keys still come from `src/lib/dates.ts`.
- **Categories.** Stored category labels stay Arabic. `categoryName(label)` (`src/i18n/categories.ts`) shows the English name in English.
- **What stays Arabic in stored data.** Journal `displayDate`, category labels and blessing titles are saved in Arabic as before, so switching language never changes stored data. The English journal derives its day headers from `createdAt`.

## 2. Language setting and direction

- Settings → Language (`#settings-language`), and a toggle on the first onboarding slide (`#onboarding-language-toggle`). Both call `setLanguage(lang)`.
- Stored under `alhamd_language` (`'ar'` / `'en'`; missing means Arabic). See `02-state-and-persistence.md`.
- On every change `applyDocumentLanguage` sets `<html lang dir>`, the class `lang-ar` / `lang-en`, and the document title. `body` no longer forces `direction: rtl`.
- Screens set `dir={dir}`. Layout uses logical classes (`text-start`, `ms-*`, `start-0`), and switches use `rtl:-translate-x-N ltr:translate-x-N`.
- Directional icons (chevrons, arrows) take the class `dir-flip`, which mirrors them in left-to-right pages (`src/index.css`).

## 3. Sacred and source text

- Every element that shows Qur'an, hadith, adhkar, duas, blessing text, journey content or a scholar's words carries `{...AR_TEXT}` (`lang="ar" dir="rtl"`). In English, `html.lang-en [lang="ar"]` keeps those blocks right-to-left and isolated.
- Nothing under `src/data/` was changed. No content was translated in Phase 1.
- The share card follows the language. In English the image and the copied text use the English title, opening line, reflection and duaa where a translation exists; the verse is always drawn in Arabic, right-to-left, with its Saheeh International English below it. The output strings are `share.out.*`.

## 4. Test

`bun run test:e2e` (Playwright, `tests/english-screens.spec.ts`) starts the dev server and, for the light and dark themes, on a 320 × 568 screen with text forced to twice the normal size:

- opens every screen in English: onboarding, home, share card, reflection, journal (both tabs) and compose, consistency, tasbih, Hisn al-Muslim and its index, settings, about, content sources, privacy, journey setup, path, stats, station details, a station, customize, a finished stage and the self-review;
- checks the page is `ltr` and `lang="en"`, and that no Arabic text shows outside an element marked `lang="ar"` (or user text marked `dir="auto"`);
- saves a full-page screenshot of each to `test-results/english/`;
- compares sideways overflow with the Arabic version of the main tabs and fails if English is wider.

Run with `--trace off` (the script already passes it).

## 5. Adding a string

1. Add the key to `src/i18n/locales/ar/<area>.ts` with the Arabic text.
2. Add the same key to `src/i18n/locales/en/<area>.ts`. Lint fails until you do.
3. Use `t('<area>.<key>')`. Never concatenate translated pieces into a sentence; use placeholders.

## 6. English glossary

These are the choices made in Phase 1. They are easy to change: each lives in one place in `src/i18n/locales/en/`.

| Arabic | English | Where |
|---|---|---|
| الحمد (app name) | Alhamd | `core.ts` `app.name` |
| نعمة كل يوم | A blessing every day | `app.tagline` |
| سجل الحمد | Gratitude Journal (tab bar: Journal) | `nav.journal`, `nav.journalTab` |
| رحلتي | My Journey | `nav.journey` |
| المداومة | Consistency | `nav.consistency` |
| المسبحة | Tasbih | `nav.tasbih` |
| حصن المسلم | Hisn al-Muslim | `nav.hisn` |
| أذكار / ذكر | adhkar / dhikr | `hisn.ts` |
| دعاء | dua | `journeyFlow.duaaLabel` |
| السلام عليكم | Assalamu alaikum | `home.greeting` |
| الحمد لله | Alhamdulillah | `reflection.dhikrTransliteration`, `journeyFlow.alhamdulillah` |
| استشعر النعمة | Feel the blessing | `home.startReflection` |
| تدبّر النعمة | Reflect on the blessing | `home.tadabburToggle` |
| نعمة اليوم | Blessing of the day | `home.blessingOfDay` |
| حديث اليوم | Hadith of the day | `home.hadithOfDay` |
| نِعَمي | My Blessings | `journal.segmentPersonal` |
| منزل / محطة | stage / station | `journey.ts` |
| وقفة محاسبة | Self-review | `journey.muhasaba`, `muhasaba.title` |
| عمل اليوم | Today’s action | `journeyFlow.actionTitle` |
| ورد اليوم | today’s portion | `journey.dailyDone` |
| بإذن الله / إن شاء الله | in sha’ Allah | `journeyFlow.commit`, `journey.blockedDailyPace` |
| ما شاء الله | Masha’ Allah | `journeyChart.msgHigh` |
| الله | Allah | everywhere |
| هـ (Hijri era) | AH | `dates.hijriWithEra` |
| Hijri months | Muharram, Safar, Rabi al-Awwal, Rabi al-Thani, Jumada al-Ula, Jumada al-Akhirah, Rajab, Shaban, Ramadan, Shawwal, Dhu al-Qadah, Dhu al-Hijjah | `dates.hijriMonths` |
| Categories | Blessings of faith, of life and self, of family, of provision, of health, of the mind, of safety, of wealth, of creation, of the heart | `journal.ts` `categories` |
| Journey focus areas | Worship, Health, Family and love, Provision and peace | `journey.themes` |
| Reciters | Mishary Rashid Alafasy, Mahmoud Khalil Al-Hussary, Maher Al-Muaiqly, Muhammad Siddiq Al-Minshawi, Abdul Basit Abdul Samad | `tasbih.ts` `audio.reciters` |

## 7. Not translated

- The landing page (`src/landing/`), which is a separate site.
- The paywall (`PremiumPaywallScreen.tsx`) is translated (`paywall.ts`) but still not rendered while `PAYWALL_ENABLED` is false.

## 8. Content translations (Phase 2 onward)

Content English lives in `src/content-i18n/en/`: `blessings/<section>.json` (all blessings, in the sections listed in `scripts/content-i18n/sections.json`), `journey/stage_<id>.json` (stage and station text) and `adhkar.json` (Hisn al-Muslim, the daily dhikr list, the Home inspirations, the daily tips and the Tasbih header verse). A batch only adds files. The Arabic in `src/data/` is never copied, edited or completed.

`src/i18n/content.ts` loads every file with `import.meta.glob`. A file with `"status": "draft"` shows only when `__SHOW_DRAFT_TRANSLATIONS__` is true: in `bun run dev`, in Vercel preview deployments (`VERCEL_ENV=preview`), or with `SHOW_DRAFT_TRANSLATIONS=1`. Production shows only files set to `"approved"`, which a reviewer does by setting `status`, `reviewedBy` and `reviewDate`.

### File format

```jsonc
{
  "schemaVersion": 1,
  "section": "journey/stage_ibadah",
  "lang": "en",
  "status": "draft",            // or "approved"
  "reviewedBy": "", "reviewDate": null,
  "stage":   { "id": "...", "title": F, "focusLabel": F, "focusDescription": F, "intention": F },
  "stations": [ { "blessingId": "...", "journalPrompt": F, "dailyAction": F } ],
  "blessings": { "<blessing id>": { "title": F, "shortTitle": F, "openingLine": F, "quran": F, "hadith": F,
                 "scholarQuote": F, "istisharSteps": [F, F, F, F, F], "tadabbur": F, "duaa": F, "journalPrompt": F } },
  "sources": [ { "n": 1, "verifies": "...", "book": "...", "ref": "vol. 3, p. 25", "url": "https://qaf.ai/passages/...", "note": "..." } ]
}
```

Each field `F` is `{ kind, text, translation, cite?, note? }`:

| kind | English comes from | Extra keys |
|---|---|---|
| `quran` | Saheeh International, verbatim. A partial verse quotes the matching words only. | `ref`, `partOfVerse` |
| `hadith` | A published translation with the translator named in `translation`. Empty `text` plus `note` when none was reachable. Never AI. | `source` |
| `scholar` | A published translation with credit, or AI with `label: "AI translation. Not yet reviewed by a scholar."` | `attribution`, `paraphrase` |
| `ours` | AI translation of the app's own text. If the Arabic contains hadith wording, `text` stays empty with a `note`. | |

`cite` lists numbers into the same file's `sources`; each source was checked on Qaf and links to the passage. Sources record mismatches with the app's Arabic (wording, grade, wrong book) in `note`; the Arabic is not changed.

### How it shows

- Our own text (titles, opening line, reflection steps, tadabbur, prompts, actions, stage names) is replaced by its English.
- Sacred and quoted text (verse, hadith, scholars' sayings, duas) keeps the Arabic, right-to-left, with the English below it.
- Missing English shows a short "English translation pending" line, never a gap or a guess.
- Every cited source is listed under the station details and on the last reflection step, with a "View source" link (Qaf, quran.com or sunnah.com). A "Draft translation" badge shows while the file is a draft.
- Components: `src/components/common/ContentTranslation.tsx` (`EnText`, `OurText`, `Cites`, `SourcesList`, `DraftBadge`). Hooks: `useContentEn()` for blessings and journey, `useAdhkarEn()` for `adhkar.json`.
- Shown on: Home (today's blessing and inspiration), the reflection steps, the journey, Hisn al-Muslim (items, virtues, daily tip), Tasbih (dhikr, virtue, header verse), sourced duas and the share card.

### Building the files

The scripts are in `scripts/content-i18n/` (Python 3, no packages). `build.py blessings/<section>` reads `input/blessings/<section>.json` and writes the section file plus `report/blessings/<section>.json`; `build_adhkar.py` does the same for `input/adhkar.json`. The input holds our English and, for sacred text, only a pointer: a verse range with word offsets (`qx`) or a hadith in the sunnah.com mirror with offsets (`hx`, `hmatch`). The script cuts the published English verbatim, so no sacred English is typed by hand. `qaf.json` holds the Qaf passage found for each scholar saying or hadith that is not in the sunnah.com text; build.py cites it and reports any mismatch. The reports list every open question (adapted duas, mismatches, translators to confirm, hadith with no published English).

The hadith English comes from local copies of the sunnah.com text (AhmedBaset/hadith-json, with fawazahmed0 as a second copy), because sunnah.com itself is not reachable from the build machine. Each hadith note says which copy it came from, and should be checked against sunnah.com before review.

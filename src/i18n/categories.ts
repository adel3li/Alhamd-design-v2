import i18n from 'i18next';
import { CATEGORIES, mapOldCategoryToCanonical } from '../constants/categories';

/**
 * Display name for a blessing category.
 *
 * Categories are stored by their Arabic label (journal entries, personal
 * blessings, the blessings data), so the stored value never changes. In Arabic
 * the label is shown as stored; in English it is looked up by its key.
 */
export function categoryName(label: string | undefined): string {
  if (!label) return '';
  if (i18n.language !== 'en') return label;
  const canonical = CATEGORIES.some(c => c.label === label) ? label : mapOldCategoryToCanonical(label);
  const key = CATEGORIES.find(c => c.label === canonical)?.key;
  return key ? i18n.t(`categories.${key}`) : label;
}

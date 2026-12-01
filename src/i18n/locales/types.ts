/**
 * The shape every UI language must have, derived from the Arabic source.
 * TypeScript (`bun run lint`) fails when an English key is missing or extra.
 *
 * Plural forms: Arabic uses six (zero, one, two, few, many, other), English two
 * (one, other). Keys ending in _zero, _two, _few or _many are optional here.
 */
type ArabicOnlyPlural = `${string}_${'zero' | 'two' | 'few' | 'many'}`;

export type Messages<T> = {
  -readonly [K in keyof T as K extends ArabicOnlyPlural ? never : K]: T[K] extends string
    ? string
    : T[K] extends readonly string[]
      ? string[]
      : Messages<T[K]>;
} & {
  -readonly [K in keyof T as K extends ArabicOnlyPlural ? K : never]?: string;
};

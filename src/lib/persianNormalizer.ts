// Unified Persian Text Normalization Layer
// Standardizes Arabic/Persian glyphs (ي -> ی, ك -> ک), unifies Persian/Arabic-Indic/ASCII digits,
// and cleans redundant whitespace, directional marks, and repeated half-spaces (ZWNJ).
import { toAsciiDigits, toPersianDigits } from './digits';

export type DigitNormalizationMode = 'ascii' | 'persian' | 'preserve';

export interface PersianNormalizeOptions {
  /** Unifies Persian (۰-۹), Arabic-Indic (٠-٩), and ASCII (0-9) digits. Default: 'ascii' */
  digits?: DigitNormalizationMode;
  /** Removes Arabic/Persian diacritics (harakat) and kashida/tatweel. Default: false */
  stripDiacritics?: boolean;
  /** Normalizes 'آ' to 'ا' (recommended for search & header matching, off for display). Default: false */
  normalizeAlifMadda?: boolean;
  /** Normalizes 'ئ' to 'ی' (recommended for search & header matching). Default: false */
  normalizeHamzaYeh?: boolean;
  /** Replaces half-space (ZWNJ) with regular space instead of preserving single ZWNJ. Default: false */
  zwnjAsSpace?: boolean;
}

const DIRECTIONAL_AND_BOM_REGEX = /[\uFEFF\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;
const DIACRITICS_AND_TATWEEL_REGEX = /[\u064B-\u065F\u0670\u0640]/g;
const MATCH_SEPARATORS_REGEX = /[\u200C\u200D\-_–—/\\.,:;()[\]{}،؛«»"']+/g;

const BASE_CHAR_MAP: Record<string, string> = {
  '\u064A': 'ی', // ي Arabic Yeh
  '\u0649': 'ی', // ى Alef Maksura
  '\u06D2': 'ی', // ے Yeh Barree
  '\u06CD': 'ی', // ۍ Yeh with Tail
  '\u06CE': 'ی', // ێ Yeh with Small V
  '\u06D0': 'ی', // ې E
  '\u0643': 'ک', // ك Arabic Kaf
  '\u06AA': 'ک', // ڪ Swash Kaf
  '\u06AB': 'ک', // ګ Kaf with Ring
  '\u06AC': 'ک', // ڬ Kaf with Dot Above
  '\u0629': 'ه', // ة Teh Marbuta
  '\u06C0': 'ه', // ۀ Heh with Yeh Above
  '\u06D5': 'ه', // ە Ae
  '\u0623': 'ا', // أ Alef with Hamza Above
  '\u0625': 'ا', // إ Alef with Hamza Below
  '\u0671': 'ا', // ٱ Alef Wasla
  '\u0624': 'و', // ؤ Waw with Hamza Above
  '\u00A0': ' ', // Non-breaking space
  '\u200B': '', // Zero-width space
};

/**
 * Unifies Persian (۰-۹), Arabic-Indic (٠-٩), and ASCII (0-9) digits to a single representation.
 */
export function normalizePersianDigits(
  input: string | number | null | undefined,
  mode: DigitNormalizationMode = 'ascii'
): string {
  if (input === null || input === undefined) return '';
  const raw = String(input);
  if (mode === 'preserve') return raw;
  const ascii = toAsciiDigits(raw);
  return mode === 'persian' ? toPersianDigits(ascii) : ascii;
}

/**
 * Standard Persian text normalizer for storage, table parsing, and display:
 * - Converts Arabic glyphs (`ي` -> `ی`, `ك` -> `ک`, `ة` -> `ه`, `أ/إ` -> `ا`, `ؤ` -> `و`)
 * - Unifies Arabic-Indic, Persian, and English digits
 * - Strips BOM and directional control marks
 * - Collapses repeated half-spaces (ZWNJ), trims spaces adjacent to ZWNJ, and collapses redundant whitespace
 */
export function normalizePersianText(
  input: string | null | undefined,
  options: PersianNormalizeOptions = {}
): string {
  if (!input) return '';
  const {
    digits = 'ascii',
    stripDiacritics = false,
    normalizeAlifMadda = false,
    normalizeHamzaYeh = false,
    zwnjAsSpace = false,
  } = options;

  let text = String(input).replace(DIRECTIONAL_AND_BOM_REGEX, '');
  if (digits !== 'preserve') {
    text = normalizePersianDigits(text, digits);
  }
  if (stripDiacritics) {
    text = text.replace(DIACRITICS_AND_TATWEEL_REGEX, '');
  }

  let mapped = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (normalizeAlifMadda && ch === 'آ') {
      mapped += 'ا';
    } else if (normalizeHamzaYeh && ch === 'ئ') {
      mapped += 'ی';
    } else {
      mapped += BASE_CHAR_MAP[ch] ?? ch;
    }
  }

  if (zwnjAsSpace) {
    mapped = mapped.replace(/[\u200C\u200D]+/g, ' ');
  } else {
    // Collapse repeated half-spaces and strip accidental spaces touching a half-space
    mapped = mapped
      .replace(/\u200C+/g, '\u200C')
      .replace(/[ \t]+\u200C|\u200C[ \t]+/g, '\u200C')
      .replace(/^\u200C+|\u200C+$/g, '');
  }

  return mapped.replace(/\s+/g, ' ').trim();
}

/**
 * Aggressive Persian/Latin normalizer tailored for fuzzy search & typo-tolerant matching:
 * unifies `ي/ك/آ/ئ/ة`, strips diacritics, converts digits to ASCII, lowercases, and turns
 * half-spaces and punctuation into clean single spaces.
 */
export function normalizePersianForMatching(input: string | null | undefined): string {
  if (!input) return '';
  const base = normalizePersianText(input, {
    digits: 'ascii',
    stripDiacritics: true,
    normalizeAlifMadda: true,
    normalizeHamzaYeh: true,
    zwnjAsSpace: true,
  });
  return base
    .toLowerCase()
    .replace(MATCH_SEPARATORS_REGEX, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Produces a compact, space-free normalized key for dictionary/header column matching
 * so «كد ملي», «کد ملی», «کد‌ملی», and «كدملي» all resolve to «کدملی».
 */
export function toNormalizedPersianKey(input: string | null | undefined): string {
  return normalizePersianForMatching(input).replace(/\s+/g, '');
}

import { Platform, type TextStyle } from 'react-native';

// App typeface: Roboto, system-ui, sans-serif.
// Weights shipped (assets/fonts, linked natively by the expo-font plugin):
//   900 Black  — big headings and prices ("Your cart", "₹584", "To pay ₹78.45")
//   700 Bold   — labels and buttons ("Checkout 1 parcel", "Apply")
//   500 Medium — product names in lists
//   400 Regular — body text and small grey captions
//
// Each weight is its own native font (named after the file / PostScript name),
// so we pick the face by name and drop fontWeight — combining a custom
// fontFamily with fontWeight makes Android fall back to the system font.

export type FontWeight = 400 | 500 | 700 | 900;

const FACES: Record<FontWeight, string> = {
  400: 'Roboto-Regular',
  500: 'Roboto-Medium',
  700: 'Roboto-Bold',
  900: 'Roboto-Black',
};

const WEB_STACK = 'Roboto, system-ui, sans-serif';

// Snap any requested weight onto the four we load (600 → 700, 800 → 900).
function snap(weight: TextStyle['fontWeight']): FontWeight {
  const n = weight === 'bold' ? 700 : weight == null || weight === 'normal' ? 400 : Number(weight);
  if (!Number.isFinite(n) || n <= 400) return 400;
  if (n <= 500) return 500;
  if (n <= 700) return 700;
  return 900;
}

// Font style for a weight: `{ fontFamily }` on native, the CSS stack + weight on web.
export function font(weight?: TextStyle['fontWeight']): TextStyle {
  const w = snap(weight);
  return Platform.OS === 'web'
    ? { fontFamily: WEB_STACK, fontWeight: String(w) as TextStyle['fontWeight'] }
    : { fontFamily: FACES[w], fontWeight: 'normal' };
}

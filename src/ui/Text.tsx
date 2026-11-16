import { Text as RNText, StyleSheet, type TextProps } from 'react-native';

import { font } from './fonts';
import { usePalette } from './theme';

// Weights follow the type spec in ./fonts (400 / 500 / 700 / 900).
const variants = {
  display: { fontSize: 30, fontWeight: '900', letterSpacing: -0.6 },
  title: { fontSize: 22, fontWeight: '900', letterSpacing: -0.3 },
  heading: { fontSize: 17, fontWeight: '700' },
  body: { fontSize: 15, fontWeight: '400' },
  label: { fontSize: 14, fontWeight: '700' },
  caption: { fontSize: 12, fontWeight: '400' },
  tiny: { fontSize: 11, fontWeight: '700' },
} as const;

type Props = TextProps & {
  variant?: keyof typeof variants;
  tone?: 'default' | 'muted' | 'faint' | 'primary' | 'danger' | 'success' | 'onPrimary';
};

export function Text({ variant = 'body', tone = 'default', style, ...rest }: Props) {
  const t = usePalette();
  const color = {
    default: t.text,
    muted: t.textMuted,
    faint: t.textFaint,
    primary: t.primary,
    danger: t.danger,
    success: t.success,
    onPrimary: t.onPrimary,
  }[tone];
  // The final weight (variant or an override in `style`) picks the Roboto face.
  const weight = StyleSheet.flatten(style)?.fontWeight ?? variants[variant].fontWeight;
  return <RNText {...rest} style={[variants[variant], { color }, style, font(weight)]} />;
}

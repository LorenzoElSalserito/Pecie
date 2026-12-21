import { DEFAULT_FONT_DEFINITION, MONO_FONT_DEFINITION, fontFamilyStack } from '@pecie/schemas'

import { elevationTokens, flattenSemanticPalette, iconSizeTokens, motionTokens, semanticTokens, type SemanticPalette } from './semantic-tokens'
import { paletteExtras, tokens } from './tokens'

function toCssVariables(prefix: string, values: Record<string, string | number>): string {
  return Object.entries(values)
    .map(([key, value]) => `${prefix}-${key}: ${value};`)
    .join('\n')
}

/** Length scales are stored as numbers; CSS needs the unit, or every `var()` using them is invalid. */
function toPxVariables(prefix: string, values: Record<string, number>): string {
  return toCssVariables(prefix, Object.fromEntries(Object.entries(values).map(([key, value]) => [key, `${value}px`])))
}

/** Same as `toPxVariables`, in rem (16px root at 100% zoom), so the values grow and shrink with the UI zoom. */
function toRemVariables(prefix: string, values: Record<string, number>): string {
  return toCssVariables(prefix, Object.fromEntries(Object.entries(values).map(([key, value]) => [key, `${value / 16}rem`])))
}

function semanticVariables(palette: SemanticPalette): string {
  return toCssVariables('--pecie', flattenSemanticPalette(palette))
}

export const globalThemeStyles = `
:root {
  color-scheme: light dark;
  ${toPxVariables('--pecie-icon-size', iconSizeTokens)}
  ${toCssVariables('--pecie-elevation', elevationTokens)}
  ${toCssVariables('--pecie-motion', Object.fromEntries(Object.entries(motionTokens.duration).map(([key, value]) => [key, `${value}ms`])))}
  ${toCssVariables('--pecie-ease', motionTokens.easing)}
  ${toCssVariables('--pecie-palette', paletteExtras)}
  ${toRemVariables('--pecie-space', tokens.spacing)}
  ${toPxVariables('--pecie-radius', tokens.radius)}
  ${toCssVariables('--pecie-shadow', tokens.shadow)}
  ${toCssVariables('--pecie-transition', tokens.transition)}
  --pecie-font-heading: ${fontFamilyStack(DEFAULT_FONT_DEFINITION)};
  --pecie-font-body: ${fontFamilyStack(DEFAULT_FONT_DEFINITION)};
  --pecie-font-ui: ${fontFamilyStack(DEFAULT_FONT_DEFINITION)};
  --pecie-font-mono: ${fontFamilyStack(MONO_FONT_DEFINITION)};
  --pecie-font-body-scale: 1;
  --pecie-font-ui-scale: 1;
  --pecie-font-body-letter-spacing: normal;
  --pecie-font-body-word-spacing: normal;
  --pecie-display-size: ${tokens.typography.display.size}px;
  --pecie-display-line-height: ${tokens.typography.display.lineHeight};
  --pecie-compact-size: ${tokens.typography.compact.size}px;
  --pecie-compact-line-height: ${tokens.typography.compact.lineHeight};
  --pecie-h3-size: ${tokens.typography.h3.size}px;
  --pecie-h3-line-height: ${tokens.typography.h3.lineHeight};
  --pecie-mono-size: ${tokens.typography.mono.size}px;
  --pecie-mono-line-height: ${tokens.typography.mono.lineHeight};
  --pecie-tracking-tight: -0.02em;
  --pecie-body-size: ${tokens.typography.body.size}px;
  --pecie-body-line-height: ${tokens.typography.body.lineHeight};
  --pecie-heading-size: ${tokens.typography.heading.size}px;
  --pecie-heading-line-height: ${tokens.typography.heading.lineHeight};
  --pecie-subheading-size: ${tokens.typography.subheading.size}px;
  --pecie-subheading-line-height: ${tokens.typography.subheading.lineHeight};
  --pecie-small-size: ${tokens.typography.small.size}px;
  --pecie-small-line-height: ${tokens.typography.small.lineHeight};
  --pecie-caption-size: ${tokens.typography.caption.size}px;
  --pecie-caption-line-height: ${tokens.typography.caption.lineHeight};
}


[data-theme='light'] {
  ${toCssVariables('--pecie-color', tokens.color.light)}
  ${semanticVariables(semanticTokens.light)}
}

[data-theme='dark'] {
  ${toCssVariables('--pecie-color', tokens.color.dark)}
  ${semanticVariables(semanticTokens.dark)}
}

@media (prefers-contrast: more) {
  [data-theme='light'] {
    ${toCssVariables('--pecie-color', tokens.color.highContrast.light)}
    ${semanticVariables(semanticTokens.highContrast.light)}
  }

  [data-theme='dark'] {
    ${toCssVariables('--pecie-color', tokens.color.highContrast.dark)}
    ${semanticVariables(semanticTokens.highContrast.dark)}
  }
}
`

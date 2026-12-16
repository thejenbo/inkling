import { parseThemisConfig } from 'themis-ds';

import themeFile from './inkling.theme.json';

// Checked at startup, so a bad edit to the theme file fails loudly instead of quietly falling back.
const parsed = parseThemisConfig(themeFile);
if (!parsed.config) throw new Error(`inkling.theme.json:\n${parsed.errors.join('\n')}`);

export const themes = parsed.config.themes;

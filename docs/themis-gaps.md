# Where Inkling breaks Themis

Components, tokens and helpers Inkling needed that Themis didn't have. Each entry says how Inkling handles it today
and whether it belongs in Themis. It feeds the Themis case study.

| Need | What Inkling does today | Belongs in Themis? |
| --- | --- | --- |
| Apps styling their own components with Themis tokens | Added to Themis (`themis-ds/tokens/<group>.stylex`, branch `token-exports`). Inkling uses StyleX with those tokens | Done |
| Identity ("you") color: a color set at runtime from the player's choice, used by a few components | `IdentityScope`: a nested `ThemeProvider` whose `background` is the player's color, so outline Buttons and Avatars inside it take that color, with hover and press shades derived by Themis. Renders no box (`display: contents`) | Probably: a first-class runtime accent token, or a documented "scoped theme" pattern |
| Button labels in the heading font (Figma "Button Mutation") | Same scope sets the body font to the heading font around Inkling's buttons | No: Inkling-specific |
| Disabled button that keeps its identity color (Figma: the fill at 70% with a #333 border) | Not matched: Themis's disabled colors are fixed system greys, so a disabled identity button looks grey | Maybe: a disabled style that keeps the tone's color |
| Dashed avatar for an open seat | Drawn in Inkling (`PlayerChip`) with Themis tokens | Maybe: an Avatar "placeholder" variant |
| Focus ring on non-Themis controls (color swatches, the "how does this work?" link) | Mirrors Themis's ring locally; Themis's `focusRing` helper isn't exported | Yes: export `focusRing` (and `touchTarget`) for apps |
| Toast with an inline button picture and a draining timer bar | Not built yet (from the handoff) | Likely |
| Inline button picture in tooltips | Not built yet (from the handoff) | Likely |

# Where Inkling breaks Themis

Components, tokens and helpers Inkling needed that Themis didn't have. Each entry says how Inkling handles it today
and whether it belongs in Themis. It feeds the Themis case study.

| Need | What Inkling does today | Belongs in Themis? |
| --- | --- | --- |
| Apps styling their own components with Themis tokens | Added to Themis (`themis-ds/tokens/<group>.stylex`, branch `token-exports`). Inkling uses StyleX with those tokens | Done |
| Identity ("you") color: a color set at runtime from the player's choice, used by a few components | `IdentityScope`: a nested `ThemeProvider` whose `background` is the player's color, so outline Buttons and Avatars inside it take that color, with hover and press shades derived by Themis. Renders no box (`display: contents`) | Probably: a first-class runtime accent token, or a documented "scoped theme" pattern |
| Button labels in the heading font (Figma "Button Mutation") | Same scope sets the body font to the heading font around Inkling's buttons | No: Inkling-specific |
| Disabled button that keeps its identity color (Figma: the fill and label at 70% on white, grayscale 700 border) | `PartyButton` passes its own look to Themis's `disabledXstyle` | Done, deliberately minimal: Button and IconButton take `disabledXstyle`, an opt-in override of the disabled Surface. The system disabled colors stay the default, and Themis ships no alternative look (Jenny, 2026-12-16) |
| Dashed avatar for an open seat | Drawn in Inkling (`PlayerChip`) with Themis tokens | Maybe: an Avatar "placeholder" variant |
| Focus ring on non-Themis controls (color swatches, the "how does this work?" link) | Mirrors Themis's ring locally; Themis's `focusRing` helper isn't exported | Yes: export `focusRing` (and `touchTarget`) for apps |
| Toast placed in the page layout, with the app's own action button (Figma: the picker's “You’re up to pick a page!” with an identity “pick for me”) | `PickerBanner` draws the same box with the Toast's tokens; Themis's Toast only renders inside a floating ToastRegion and always uses a Themis outline action | Maybe: a static/inline Toast, or an action slot |
| Toast with an inline button picture and a draining timer bar | Not built yet (from the handoff) | Likely |
| Inline button picture in tooltips | Not built yet (from the handoff) | Likely |
| A 4px border (Figma: the selected page card) | Raw `4px` in `PageGrid`; Themis's widest border token is `width.lg` (3px) | Maybe: a `width.xl` token, or Figma moves to 3px |
| Micro button type (Figma type/button/micro: 2xs on an xs line, 8px side padding) | `DoneToggle` sets the type and trims the padding on its own content; Themis's micro size keeps the standard label type and 16px padding | Likely: micro buttons use type/button/micro |

# Where Inkling breaks Themis

Components, tokens and helpers Inkling needed that Themis didn't have. Each entry says how Inkling handles it today
and whether it belongs in Themis. It feeds the Themis case study.

| Need | What Inkling does today | Belongs in Themis? |
| --- | --- | --- |
| Apps styling their own components with Themis tokens | Added to Themis (`themis-ds/tokens/<group>.stylex`, branch `token-exports`). Inkling uses StyleX with those tokens | Done |
| Identity ("you") color: a color set at runtime from the player's choice, used by a few components | `IdentityScope`: a nested `ThemeProvider` whose `background` is the player's color, so outline Buttons and Avatars inside it take that color, with hover and press shades derived by Themis. Renders no box (`display: contents`) | Probably: a first-class runtime accent token, or a documented "scoped theme" pattern |
| A Chip in a color set at runtime (Figma “ChipMutation”: sticker name tags, the favorite color's name, “try it”) | `ColorChip` copies Chip's pill shape in the heading font at 12px and takes any fill, since Chip only takes its own tones and doesn't allow color overrides | Maybe: a Chip that takes the identity color, once Themis has an identity token |
| Button labels in the heading font (Figma "Button Mutation") | Same scope sets the body font to the heading font around Inkling's buttons | No: Inkling-specific |
| Disabled button that keeps its identity color (Figma: the fill and label at 70% on white, grayscale 700 border) | `PartyButton` passes its own look to Themis's `disabledXstyle` | Done, deliberately minimal: Button and IconButton take `disabledXstyle`, an opt-in override of the disabled Surface. The system disabled colors stay the default, and Themis ships no alternative look (Jenny, 2026-12-16) |
| Dashed avatar for an open seat | Drawn in Inkling (`PlayerChip`) with Themis tokens | Maybe: an Avatar "placeholder" variant |
| Focus ring on non-Themis controls (color swatches, the "how does this work?" link) | Mirrors Themis's ring locally; Themis's `focusRing` helper isn't exported | Yes: export `focusRing` (and `touchTarget`) for apps |
| Toast placed in the page layout, with the app's own action button (Figma: the picker's “You’re up to pick a page!” with an identity “pick for me”) | `PickerBanner` draws the same box with the Toast's tokens; Themis's Toast only renders inside a floating ToastRegion and always uses a Themis outline action. It also redraws the toast's timer strip for the 0:30 nudge | Maybe: a static/inline Toast, or an action slot |
| Toast with an inline button picture and a draining timer bar | Done with Themis Toast's `children` and `showTimer`; the picture itself is Inkling's `ButtonPicture` (see below) | Done |
| Inline button picture (“Tap [I’m done] when…”, in toasts and tour tips) | `ButtonPicture` draws the micro toggle's look with Themis tokens | Likely: a Themis “button picture” for help text |
| A 4px border (Figma: the selected page card) | Raw `4px` in `PageGrid`; Themis's widest border token is `width.lg` (3px) | Maybe: a `width.xl` token, or Figma moves to 3px |
| Micro button type (Figma type/button/micro: 2xs on an xs line, 8px side padding) | `DoneToggle` (now a medium toggle, 2026-12-30) sets the type and trims the side padding on its own content; Themis's sizes keep the standard label type and 16px side padding | Likely: a way to pair a size with type/button/micro, or a compact medium |
| DismissableTooltip without its close button (Figma “TooltipMutation”: tour tips close with their own Skip/Next/Got it) | Added to Themis: `showCloseButton={false}` (branch `tooltip-close-optional`) | Done |
| DismissableTooltip's arrow was on the wrong side for `top` and `left` placements (React Aria always sets `left` and `top` on the arrow, and they overrode the side) | Fixed in Themis on the same branch, with a test | Done |
| A dimming color for highlights (the tour's spotlight) | `darken[50]` primitive; Themis has no scrim or dim token (Modal uses the white `overlayTint`) | Maybe: a `scrim` color token |
| A dismissable tooltip inside a clipped, sideways-scrolling area (the reveal's reaction menu) | `ReactButton` renders Themis's DismissableTooltip through a portal into Themis's own overlay container; in place, it was positioned against the slide and dragged the carousel | Maybe: DismissableTooltip renders in the overlay container itself, like Popover |
| A link styled as a card (the demo's scenario list) | React Aria `Link` with Inkling styles from Themis tokens, like `HowItWorksLink`; Themis has no Link component | Maybe: a Themis `Link` (inline and block) |

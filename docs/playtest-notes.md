# Playtest notes

Things Jenny noticed while using the prototype on her phone, to pick up later. Newest first. When an item is done,
move it to **Done** with the date and what changed.

Device notes: unless an item says otherwise, seen in mobile Chrome on Jenny's iPhone; Safari may differ.

## Open

### Coloring

- **Dropper to reuse a color** (2026-12-18). Jenny keeps wanting to pick up a color already on the page, beyond the
  recent colors strip. Maybe a later phase. Stopgap: more recent color slots, say 12 instead of 8 (one number,
  `SLOTS` in `src/components/RecentColors.tsx`; the strip stays 192px wide and scrolls).
- **Jittery linework when zoomed far in** (2026-12-18). The line art's edges wobble at high zoom (now up to 10×). It
  comes from the tracing, so the fix is in the art: find a Vectorcraft tracing setting that smooths edges without
  losing much detail, then re-export and re-run `scripts/import-page.mjs`. Barnyard Angels, Butterfly Encounter and
  Carnival Chaos were re-exported and re-imported on 2026-12-21: check whether the wobble is gone. Berries, Cherries
  ’n Blossoms is the first stacked export (2026-12-22), with much smoother lines; the app now takes stacked exports.

## Done

- **Chip padding and more capitals** (asked 2027-01-01, Figma). The chip (name tags, “Try it”, the favorite color)
  has 2px more room on each side of its text, as in Figma. “Swipe to view more”, “That’s everyone!” and “Try it” are
  sentence case now, and modal buttons always are (“Leave” and “Stay”).
- **Fredoka looked bolder than in Figma** (asked 2027-01-01). Fredoka One comes in one weight, but Inkling's labels
  ask for semibold or bold, so Safari thickened the letters itself (about 6% more ink on a button label). The app
  now never fakes bold, and on a Mac draws text the lighter way Figma does. Outfit is unaffected.
- **Floral Quilt page** (asked 2027-01-01). Jenny's seventh page, under plants and patterns, marked intricate (176
  areas, a stacked export). The 28 near-black specks in the export are left out, like the seam fills. Also removed
  three repeated Done entries below.
- **New still for Hue coloring** (asked 2027-01-01). The waiting screen's still is now `hue-coloring.svg`, in his
  party hat, placed exactly where the animation draws. It's see-through, so it now shows while the animation loads
  (Hue used to fade in from nothing because the old PNG had a white background). Both hats are layers in the SVG;
  the code keeps the party hat on party screens and the beret elsewhere (`hueColoringStill`).
- **The favorite color's name, and one chip for every tag** (asked 2027-01-01, Figma “ChipMutation”). The setup card
  shows the chosen color's name in a chip beside “Favorite color”, for anyone who can't tell the swatches apart. The
  sticker name tags and the tour's “try it” use the same chip (`ColorChip`): 20px tall, 12px type, white-outlined
  letters. Teal is now aqua and red is #fd7e80.
- **Capitalization rules** (asked 2027-01-01, Figma V2). Single words and very short supporting phrases lowercase;
  phrases and sentences in sentence case; button pairs cased by the longer label; tour buttons in sentence case.
  Applied across the app: e.g. “Start the party”, “Continue the party”, “Pick for me”, “Party link”, “How does this
  work?”, “Waiting for Mo...” (fixed 2027-01-01, after the first pass missed it), lowercase category tabs, and “leave”
  / “stay”.
- **Recent colors named for screen readers** (asked 2027-01-01). Each recent color read out its hex code (“light
  blue, Use #7E9EFD”); now it's “light blue, use this color”, and the strip is a group called “Recent colors”. Visible
  color names (on the favorite-color swatches, maybe the current color) are still a design question.
- **Gallery layouts for two and three pages** (asked 2026-12-30, Figma V2). Three pages: the first on its own on the
  left, centered against the other two stacked on the right. Two pages: bigger frames stepping down from top left to
  bottom right. Both scale with the screen and narrow to fit above the dots. Scenarios: “The gallery, three pages”
  and “The gallery, two pages”.
- **Hue on the left of the reveal, and a bigger “I'm done”** (asked 2026-12-30, Figma V2). Hue peeks up from the
  bottom-left corner of each revealed page, mirrored; the done button is Themis's medium size (54 × 32) and reads
  “I'm done”.
- **React button pulse and open look** (asked 2026-12-30). On a player's first reveal the react button pulses on each
  page, just after Hue's sticker lands, and with its menu open the smiley is Figma's filled-in yellow one.
- **Hue's lobby line clear of Hue** (asked 2026-12-30). Long lines, or the larger type on wide screens, ran onto
  Hue's right paw (and on a 360px phone every line touched his ear). The line now starts just past his ear and grows
  up into the space above instead of down onto his paw.
- **One-minute pick** (asked 2026-12-30). The pick timer is 1:00 instead of 1:30; the nudge still comes at 0:30.
- **Robots pick at different speeds** (asked 2026-12-30), from a few seconds to about 40, and always in time: Hue
  picks for a robot only in the “Time runs out on the pick” scenario.
- **White outline on “try it”** (asked 2026-12-30), like the name tags.
- **“There's still time!”** (asked 2026-12-30): the keep-coloring reminder now reads “There's still time! Keep
  coloring until the round ends.”
- **Hue's lobby line while friends are on the gallery** (asked 2026-12-30). A full party no longer says “The crew’s
  all here!” while someone's still looking at the pages: “Waiting on a friend still admiring the gallery!” (“a few
  friends” for more), and during the countdown “Here we go! A friend in the gallery can still join the round.”
- **Hue hanging off the lobby card on wide screens** (asked 2026-12-30). Hue and his line are now placed from the
  card, not the screen's column, so he stays 8.5px left of it at any width (phones are unchanged).
- **“Waiting on the picker” scenario** (asked 2026-12-30). `?scenario=waiting-for-picker`: back in the lobby, Mo
  picks next but doesn't press start, and the soft limit starts the countdown.
- **Robots play less alike** (asked 2026-12-29). Random names, colors and personalities per party, finish times that
  scale with the page, the extra minute only sometimes (and not when nearly done), and an early robot sticker on
  every page.
- **Stand-in pages removed** (asked 2026-12-29). Only Jenny's six pages are left. Mirrored Folk Botanicals is in both
  Plants and Patterns; a category with no pages would have no tab.
- **Lobby splotches touching** (asked 2026-12-29). On short screens they're drawn at 0.9 size and the lower left one
  sits lower, keeping at least about 15px between any two, whichever shapes land where.
- **Hue reacts first** (asked 2026-12-29). Hue's sticker lands on each page just after he pops up, matching his
  reaction (never the skull), white, with “Hue” on a white tag in the open pile. Every name tag's letters now have
  the thin white outline the avatars' initials have.
- **“Keep coloring” reminder** (asked 2026-12-29). Once a party, a done player who leaves the page alone for 25 s
  gets “Still time! Keep coloring until the round ends.” (`src/hooks/useKeepColoringReminder.ts`).
- **Avatars in pick order** (asked 2026-12-23). The avatars go in the order players pick pages, starting with whoever
  picks next, so the next picker sees they're up from the reveal on (they used to go by seat, which drifts when
  someone leaves and a new player takes the seat).

- **Gallery button says what it does** (asked 2026-12-23). "continue the party in 9s..." felt off, as if it would
  continue on its own. Now it's "continue the party", then "join the next round" while the next round's countdown
  runs (the toast shows the time), then "continue" once that round has started without you.

- **Hue reacts to each page** (asked 2026-12-23). On the reveal, Hue pops up in the corner with a random reaction
  (sunglasses, star eyes, heart eyes or wow eyes, none repeated in a reveal), loops it, and pops down when you swipe
  to the next page. Jenny wants to see how the pause after he pops down feels on screen before trimming it.

- **Illustrations in "how does this work?"** (asked 2026-12-22). The modal's four steps now have Jenny's drawings
  beside them (flowers, clock, framed picture, cards), as in Figma.

- **White flash before Hue colors** (asked 2026-12-22). On the waiting screen, Hue's still image (which has a white
  background) no longer shows while the animation loads; Hue fades in instead.

- **Gallery dots move down** (asked 2026-12-22). On the gallery the dots slide down under it as you swipe on, so
  the gallery can grow to the full width on wide phones (and grows on short screens too).

- **Frame b too big; gallery as masonry** (asked 2026-12-22). Frame b's opening ran about 11% wider than frame a's in
  the gallery, so it's drawn a little smaller everywhere and the four pages now show at nearly the same size. The
  gallery is a staggered two-column masonry, 24px in from each side, growing with the screen up to a wide phone.

- **Some shapes wouldn't fill** (asked 2026-12-22). The 2026-12-21 exports write some areas as polygons and circles,
  which the import script skipped, so they couldn't be filled: 5 on Barnyard Angels, 2 on Butterfly Encounter, 12 on
  Carnival Chaos and 5 on Berries, Cherries ’n Blossoms. `scripts/import-page.mjs` now reads them, and the pages are
  re-imported.

- **Your splotch stays yours** (asked 2026-12-22). The splotch on the join screen used to change as others joined
  (it went by the next free place). Now the party holds a shape for you as soon as you open the invite, people joining
  at the same time get their own, and you keep it in the lobby and the reveal. Two more shapes are coming from Jenny.

- **Confetti on "join the party"** (asked 2026-12-21). Hue throws his confetti when you press "join the party",
  not when you type a name or pick a color, and you go on to the party once it has cleared (about 4 seconds; the
  screen waits for his state machine to leave the confetti state, with a 6-second backstop). Meanwhile the button
  reads "joining the party...", faded and disabled. With reduced motion or the still Hue there's no confetti, so you
  go straight in.

- **Countdown button looks disabled** (asked 2026-12-21). In the lobby, "starting in 9..." is faded as well as
  unpressable: the party starts on its own.

- **White outline on identity text** (asked 2026-12-21). Labels on identity-color buttons and the initials in the
  avatar chips have a thin white outline around the black letters.

- **Hue introduces himself on invites; his lines are capitalized** (asked 2026-12-21). Opening an invite link, Hue's
  speech stays empty until he's waved, then says "Hi! I'm Hue, your coloring party host!", "You've been invited to
  join <name>'s coloring party!", and "Enter your name and choose a color to join the party.", 3 seconds each (the last
  stays; `INTRO_LINE_MS` in `src/components/PartyWelcome.tsx`). His lines on setup and in the lobby are now in
  sentence case.

- **Lobby fits at 660px, with the waving Hue** (asked 2026-12-21). On short screens the lobby's four splotches sit
  closer together (the crew area goes from 305 to 270px; they keep their size), so it fits 660px without scrolling.
  The lobby's Hue is now the animated invite wave, as on the join screen, since inviting friends is its main job.

- **"No problem!" tip can be closed** (asked 2026-12-21). The tip after turning down or skipping the tour now has
  Themis's × at its top right (level with the title) and closes on a tap outside, as well as after 6 seconds.

- **Your done check shows right away** (asked 2026-12-21). Tapping "i'm done" puts the check on your own avatar at
  once, on your phone only. The party, and everyone else's top bar, still hears it only when the toast's 10-second
  timer runs out without you taking it back, which matters once multiplayer is real.

- **Hue's line follows him in** (asked 2026-12-21). On party setup (create and join), the text beside the animated
  Hue fades in 1 second after he starts popping up (`SPEECH_BEAT_MS` in `src/components/PartyWelcome.tsx`), instead of
  showing before him. With reduced motion, or the still Hue, it's there from the start; if the animation never
  starts, it shows after 4 seconds.

- **Create party card too tall** (reported 2026-12-18, fixed 2026-12-21). On screens under 800px tall (a phone
  browser's bars showing), setup tightens: the medium name splotch, 16px gaps instead of 24 in the card, under the top
  bar, between the swatch rows and at the bottom, and 16px card padding. Setup now fits a 660px-tall screen (about
  what mobile Chrome leaves on an iPhone) without scrolling; Figma's spacing stays on taller screens. The lobby
  shares the card and tightens too (it now fits as well; see above).
- **Picker banner counts down** (asked 2026-12-21). The nudge's seconds follow the timer ("10 seconds left, or let
  Hue choose for you." at 0:10); screen readers hear it once, when it starts.

- **Two toasts at once while picking** (reported 2026-12-18, fixed 2026-12-21). The 30-second nudge toast landed on
  top of the picker banner. Jenny chose to fold it in: at 0:30 the banner's text becomes "30 seconds left, or let Hue
  choose for you." (keeping "pick for me"), with a timer strip draining along its bottom like a Themis toast's.

- **Gap between the top bar and a toast is too big** (reported and fixed 2026-12-18). Toasts sat 32px under the bar;
  Figma has 16px. Inkling's offset assumed it was the whole distance, but Themis's ToastRegion adds its own 24px edge
  and the safe area (which was counted twice on phones with one). The picker's banner moves up to 16px under the
  bar as well, so it lines up with the toasts; the waiting screen stays where it was.

- **Undo, redo and help buttons could be bigger** (reported and fixed 2026-12-18). Undo and redo were 36px, smaller
  than Figma's 40px (the size math assumed Themis's border added to the button); now 40px. Help was Figma's 32px
  "?"; Jenny chose the spec's version instead, a 40px "?" labeled "help", matching undo and redo. All three share
  `src/components/DoodleLabel.tsx`.

- **Reveal frames too big for the phone** (reported and fixed 2026-12-18). The slide was laid out at Figma's fixed
  size (388 × 500, for an 852-tall screen), so in a phone browser Hue overlapped the frame and the react button.
  Now the slide (frame, splotch, stickers, sparkles) and Hue shrink together to fit the space under the top bar, so
  Hue stays clear of the dots; the react button stays full size. The gallery shrinks to stay above the dots too (it
  used to run into "continue the party" on short screens). Figma's sizes still apply when there's room. The math is
  in `src/revealLayout.ts`.

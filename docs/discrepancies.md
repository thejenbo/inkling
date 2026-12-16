# Discrepancy log

Where Figma, the round mechanics spec and the code don't match, or where neither source gives an answer. Each entry
says what was built so Jenny can decide whether the spec, the design or the code should change.

| Where | Figma shows | Spec says | What I built | Needs a decision? |
| --- | --- | --- | --- | --- |
| Scope list vs. Reveal | — | Scope lists "gallery with awards"; the Reveal section drops awards | No awards (matches the handoff doc) | No: fix the scope line |
| Party end vs. idle | — | "Party ends the moment no player is active" vs. edge case "everyone goes idle → closes after 60:00" | Idle *between rounds* (10:00) counts as gone, so the party ends. Idle *in a round* (5:00 + 60 s) only drops someone from the count; they keep the party open, and the 60:00 backstop still applies | Decided: keep (Jenny, 2026-12-16) |
| Round with nobody active | — | Not covered | If every participant has left or gone idle mid-round, the round ends and goes to the reveal (`nobody-active`) | Yes, small |
| Reveal pacing | Not seen yet | Not covered | Each player swipes through the reveal at their own pace, back and forth, and can react to any page (not their own) until they move on to the gallery. Swiping is local to the phone; the server only hears "reached the gallery" | Decided (Jenny, 2026-12-16) |
| Protected gallery time and soft limit, with a self-paced reveal | — | "Start button disabled for the first 30 s after the gallery appears"; soft limit 60 s | Per player: the next round can't start (by the picker or the soft limit) while anyone from the last round is still in their reveal, or reached the gallery less than 30 s ago. Someone sitting in the reveal is released by the 10:00 idle rule | Decided (Jenny, 2026-12-16) |
| Coming back during the reveal | — | "They watch the rest of the reveal" | A player from the last round who rejoins before reaching the gallery lands in their reveal, and can react | No |
| Reveal with no pages | — | Not covered | If nobody filled anything, skip the reveal and gallery and go straight back to the lobby | No |
| Reacting to your own page | Not seen yet | Not covered | Allowed | Yes, small |
| Soft limit start | — | "60 s after the first player returns", but "with fewer than 2 the soft limit doesn't run" | The 60 s starts when the lobby first reaches 2 | Yes, small |
| Who's in the round | — | "Players in the lobby when the next round starts" | Frozen when picking starts (end of the 10 s countdown). Anyone reaching the lobby during picking waits for the next round | Yes, small |
| 10:00 idle in the lobby during a round | — | "Idle outside a round: no interaction for 10:00" | Not applied to late joiners waiting in the lobby while a round they're not in runs (waiting is all they can do). Applied in the lobby between rounds, in the reveal and on the gallery | Yes, small |
| Seat taken while idle | — | Seats: "an idle player whose seat is taken can't come back"; waiting line: "a returning player whose seat was handed off joins the back of the line" | Waiting line rule: they join the line | Decided: keep, line is in (Jenny, 2026-12-16) |
| Line vs. mid-round seats | — | Seats can be taken any time; the line admits only between rounds | A never-used seat, or one held from before the round, can be taken mid-round when nobody is in line (the joiner waits in the lobby). The line is served only at round end or in the lobby | No |
| Hue's pick on timeout | — | "Random page from the open category" | The server tracks the picker's open tab, so a timeout picks from it | No |
| "I'm done" from an idle player | — | Activity is fills, undo/redo and color changes | Tapping "I'm done" also brings an idle player back into the count | No |
| 20:00 reminder | — | Open question: once or repeat | Once | Open question in spec |
| Setup: joiner's line | Shows “you’ve been invited to join jenbo’s coloring party!” | Handoff: “<name> invited you to their coloring party!” | Figma's copy | No, copy only |
| Setup: disabled button | Identity color at 70% with a dark grey border | — | Figma's look, through Themis's new opt-in `disabledXstyle` (Inkling's own voice keeps Themis's grey) | Decided (Jenny, 2026-12-16) |
| Setup: exit button | Shown on the setup screen | Exit goes “back to the home screen”, which isn't in the prototype | Exit returns to a fresh start screen (drops an invite link) | Yes, small |
| Setup: default color | Red for the creator, green for the second player | “If nothing is saved, the fields are empty”; two players may share a color | A color is always preselected: the seat's color (red, green, purple, blue, as in the lobby frame), or the next of those nobody has yet, so a joiner doesn't start on the host's color. Only the name starts empty | No |
| “How do parties work?” modal | Title “How do parties work?”, button “Okay, got it!”, step 4 adds “The party doesn’t stop ’til everyone drops.” | Title “How coloring parties work”, button “Got it!”, step 2 mentions the “I'm done” picture | Figma's copy (modal styling comes in its own step) | No, copy only |
| Lobby: joiner's button | Only the creator's lobby is designed | The start button belongs to the picker | Everyone else sees it disabled, in their color, without the arrow: “waiting for Mo...” | Decided (Jenny, 2026-12-16) |
| Lobby: Hue's line with 1–2 open seats or a countdown before the party is full | “use the link below to invite up to 3 friends!” (1 player), “the crew’s all here! get ready to party!” (full) | — | “…invite up to 2 friends!”, “…invite one more friend!”, and “here we go! get ready to party!” when the creator starts early | Decided (Jenny, 2026-12-16) |
| Lobby: party link | https://inkli.ng/ib209 | — | The prototype's own join link (`?invite=<party id>`). “copy” turns into “copied!” for 2 s; Figma has no copied state | No |
| Lobby: countdown label | “starting in 9...” and 0:09 | 10-second countdown | Counts from “starting in 10...” / 0:10 down, so the full ten seconds show | No |
| Lobby: later rounds | Not designed yet | Chips mark players still on the gallery (dimmed, frame icon); “start the next round” | Button copy switches to “start the next round”; the gallery marks come with the reveal and gallery screens | Later |
| Exit confirmation | Not designed | “Leave the party? You can rejoin with the party link while it's still going.” | That copy in a small Themis Modal laid out like the coloring page's “Want a quick tour?” dialog, with “Leave” (filled) and “Stay” (outline). Shown once you're in the party (lobby, picking, waiting); the setup screen exits without asking | Yes, small: button copy |
| Picking: “pick for me” | “pick for me” | “choose for me” | Figma's copy. Each tap previews a random page from the open tab (spec) | No, copy only |
| Picking: page cards | Blank white cards | — | Each card shows the page's title until the real page art exists | No |
| Picking: the picker banner | A Themis Toast in the layout, with an identity “pick for me” | — | Drawn in Inkling with the Toast's tokens (see docs/themis-gaps.md) | No |
| Picking: tab corners | Category tabs at radius md = 20px in this frame | — | Themis ToggleButton at Inkling's radius md (10px), as everywhere else. The frame seems to use a different radius mode | Check the Figma frame |
| Picking: 0:30 nudge | Not designed | “30 seconds left, or let Hue choose for you.” | A Themis toast under the top bar with a “pick for me” action, once per pick | No |
| Waiting: picker's name | “Jenbo is choosing a page…” (capitalized) | “hang tight! jenbo is choosing a page for the group…” | Figma's copy, with the name exactly as the player typed it (no auto-capitals) | No |
| Coloring: page art | Real pages (background images in the frames) | — | Ten simple stand-in drawings built from fillable shapes (`src/pages/standIns.ts`), one per placeholder page. Jenny's SVGs replace them later | No, placeholder |
| Coloring: reaching shapes without touch | Not designed | — | Shapes can only be tapped; a keyboard or screen reader can't fill them yet. Needs a design (for example, a list of shapes) | Later |
| Coloring: zoom | Not designed | “pages can be panned and zoomed” | The page fits the screen width and scrolls if it's taller; no pinch zoom yet | Later |
| Coloring: the help (?) button | A “?” square above undo/redo | The tour, with the help button to restart it | Left out until the tour is built (next step), so there's no button that does nothing | No |
| Coloring: top-bar timer | “2:00” shown from the start | The wrap-up countdown runs only once it starts (half done, or someone leaves) | The timer slot stays empty until the wrap-up countdown starts, then counts down from 2:00 | No, follows the spec |
| Coloring: recent colors | Strip with several swatches; when closed, only the current color | “colors land in recents” | Closed: the current color. Open: up to four colors used before, newest nearest the handle. A color joins recents once it has filled a shape and the player switches away from it; tapping one makes it current. Opens and closes without a slide animation for now | No |
| Coloring: “i’m done” | “i’m done” / “done ✓” | Grace period, then sent | On at once; sent after 10 seconds; tapping within them cancels with nothing sent, later sends “take back”. The ✓ badge on your chip appears once it's sent. The done toast comes in the next step | No |

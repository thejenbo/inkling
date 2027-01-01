import * as stylex from '@stylexjs/stylex';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { spacing } from 'themis-ds/tokens/spacing.stylex';

import { Gallery, type GalleryPage, galleryTileHeight } from '../components/Gallery';
import { PagePicture } from '../components/PagePicture';
import { PartyButton } from '../components/PartyButton';
import { PartyToolbar } from '../components/PartyToolbar';
import { RevealSlide } from '../components/RevealSlide';
import { type Slide, SlideIndicators } from '../components/SlideIndicators';
import type { StickerSender } from '../components/StickerStack';
import { seatedPlayers } from '../crew';
import { HueRevealReaction } from '../hue/HueRevealReaction';
import { PAGES, type PartyConnection, type PartyState, RULES, SPLOTCHES, type Sticker, STICKERS } from '../party';
import { usePartyEvents, usePartyState } from '../party/react';
import { fitGallery } from '../galleryLayout';
import { REVEAL, revealDotsTop, revealGalleryDotsTop, revealGalleryRoom, revealScale } from '../revealLayout';
import { type PageArt, usePageArt } from '../pages';
import { ToastLine } from '../toastLine';
import { inkling } from '../tokens/inkling.stylex';

interface RevealScreenProps {
  connection: PartyConnection;
  onExit: () => void;
  /**
   * Watching a round you didn't color (you joined mid-round and waited in the lobby): no stickers, and the party
   * isn't told you're here. "Continue the party" (or the toast's "join") calls this to go back to the lobby view.
   */
  onWatchDone?: () => void;
  /** Whether this counts as the player's first reveal (the react button pulses); by default, only on this browser's first. */
  firstReveal?: boolean;
}

/**
 * Figma "Reveal Page": the round's pages one at a time, then all together on the gallery. Each player swipes at their
 * own pace; nothing moves on by itself. Players who colored can put stickers on each page until they reach the
 * gallery (they can still swipe back to look). "Continue the party" takes them to the lobby whenever they like; once
 * the next round's 10-second countdown starts, the button counts it down and a toast offers to join.
 *
 * Players who joined mid-round watch it the same way, without the react button.
 */
export function RevealScreen({ connection, onExit, onWatchDone, firstReveal }: RevealScreenProps) {
  const state = usePartyState(connection);
  const me = connection.me;
  const myPlayer = state.players[me];
  const last = state.lastRound;
  const crew = seatedPlayers(state);

  const [line] = useState(() => new ToastLine());
  // Stickers that land after this moment pop in; ones already on the pages don't.
  const [openedAt] = useState(() => connection.serverNow());
  useEffect(() => () => line.clear(), [line]);

  // Shrink the slides and Hue to fit the space under the top bar (a phone browser's bars take some of it).
  const stage = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [stageWidth, setStageWidth] = useState(393);
  // Where the gallery's "Continue the party" button starts, which bounds how tall the gallery can grow.
  const bottom = useRef<HTMLDivElement>(null);
  const [buttonTop, setButtonTop] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      setScale(revealScale({ width: el.clientWidth, height: el.clientHeight }));
      setStageWidth(el.clientWidth);
      if (bottom.current) setButtonTop(bottom.current.offsetTop);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    // The button grows if its countdown text wraps.
    if (bottom.current) observer.observe(bottom.current);
    return () => observer.disconnect();
  }, []);

  const scroller = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const pageCount = last?.pages.length ?? 0;
  const onGallery = current === pageCount;

  // Coming back to a gallery you'd already reached (a reload, a rejoin): start there.
  const startOnGallery = useRef(myPlayer?.location === 'gallery');
  useLayoutEffect(() => {
    if (!startOnGallery.current || !scroller.current) return;
    scroller.current.scrollLeft = pageCount * scroller.current.clientWidth;
    setCurrent(pageCount);
  }, [pageCount]);

  // The slide you've landed on, or null mid-swipe. Hue reacts to a page only once you've landed on it, and pops down as
  // soon as you start swiping away.
  const [settled, setSettled] = useState<number | null>(() => (startOnGallery.current ? pageCount : 0));
  // Hue's reaction to each page comes with the round (random, none repeated, the same on every phone).
  const huePose = settled !== null && settled < pageCount ? (last?.hue[last.pages[settled]!.playerId]?.reaction ?? null) : null;

  // Hue reacts first on each page (playtest 2026-12-29): his sticker lands just after he pops up, before the robots'
  // and friends'. Once he has stuck it on a page it stays there. Coming back to the gallery, he already has.
  const [hueStuck, setHueStuck] = useState<ReadonlySet<string>>(() =>
    startOnGallery.current ? new Set(last?.pages.map((p) => p.playerId)) : new Set(),
  );
  const hueOn = huePose && settled !== null ? last!.pages[settled]!.playerId : null;
  useEffect(() => {
    if (!hueOn || hueStuck.has(hueOn)) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => setHueStuck((s) => new Set(s).add(hueOn)), reduce ? 0 : HUE_STICKER_DELAY_MS);
    return () => clearTimeout(timer);
  }, [hueOn, hueStuck]);

  // A player's first reveal: on each page, once Hue's sticker has landed, the react button pulses (as the help button
  // does), unless they've already reacted there. Once per page; this browser remembers it's seen a reveal.
  const reactable = !!last && !!myPlayer && last.players.includes(me) && myPlayer.location === 'reveal';
  const [teaching] = useState(() => firstReveal ?? !localStorage.getItem(REVEAL_SEEN_KEY));
  useEffect(() => {
    if (reactable) localStorage.setItem(REVEAL_SEEN_KEY, '1');
  }, [reactable]);
  const [pulsed, setPulsed] = useState<ReadonlySet<string>>(() => new Set());
  const [pulsing, setPulsing] = useState<string | null>(null);
  const sentHere = hueOn ? (last?.reactions[hueOn] ?? []).some((r) => r.from === me) : false;
  useEffect(() => {
    if (!hueOn) return setPulsing(null);
    if (!teaching || !reactable || sentHere || !hueStuck.has(hueOn) || pulsed.has(hueOn)) return;
    setPulsed((s) => new Set(s).add(hueOn));
    setPulsing(hueOn);
  }, [hueOn, teaching, reactable, sentHere, hueStuck, pulsed]);

  // Reaching the gallery is the one step the party hears about: it starts your 30 s of protected gallery time.
  const toldGallery = useRef(false);
  useEffect(() => {
    if (!onGallery || toldGallery.current || myPlayer?.location !== 'reveal') return;
    toldGallery.current = true;
    void connection.send({ type: 'seeGallery' });
  }, [onGallery, myPlayer?.location, connection]);

  const goTo = (index: number) => {
    const el = scroller.current;
    if (!el) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: index * el.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
  };
  // The dots move down to their gallery spot as the gallery slides in, following the swipe.
  const dots = useRef<HTMLDivElement>(null);
  const dotsTops = useRef({ reveal: 0, gallery: 0 });
  const placeDots = () => {
    const el = scroller.current;
    if (!el || !dots.current || el.clientWidth === 0) return;
    const { reveal, gallery } = dotsTops.current;
    const toGallery = Math.min(1, Math.max(0, el.scrollLeft / el.clientWidth - (pageCount - 1)));
    dots.current.style.top = `${reveal + (gallery - reveal) * toGallery}px`;
  };
  const onScroll = () => {
    const el = scroller.current;
    if (el && el.clientWidth > 0) {
      const at = el.scrollLeft / el.clientWidth;
      setCurrent(Math.round(at));
      setSettled(Math.abs(at - Math.round(at)) < 0.01 ? Math.round(at) : null);
    }
    placeDots();
  };

  // Watchers are already in the lobby as far as the party knows; they only leave the reveal on this phone.
  const continueParty = () => (onWatchDone ? onWatchDone() : void connection.send({ type: 'playAgain' }));

  // The button says what it does now (Jenny, 2026-12-23): join the next round while its 10-second countdown runs (the
  // toast shows the time left), or just "continue" once that round has started without you (you'll wait for the one
  // after it).
  const countingDown = state.phase.kind === 'lobby' && state.phase.countdownEndsAt !== null;
  const missedRound = state.phase.kind !== 'lobby';
  const buttonLabel = countingDown ? 'Join the next round' : missedRound ? 'continue' : 'Continue the party';
  usePartyEvents(connection, (e) => {
    if (e.type === 'lobbyCountdownStarted') {
      line.push('next-round', 'button', {
        description: 'Next round starting in 0:10',
        action: { label: 'join', onAction: continueParty },
        timeout: RULES.lobbyCountdownMs,
        showTimer: true,
      });
    } else if (e.type === 'lobbyCountdownStopped') {
      line.remove('next-round');
    }
  });

  // The page's drawing loads if it isn't already (it is when you colored it); frames show empty until then.
  const art = usePageArt(last?.pageId);
  const pages = useMemo(
    () => (last ? revealPages(state, me, openedAt, art, hueStuck) : []),
    [state, last, me, openedAt, art, hueStuck],
  );
  const galleryLayout = fitGallery(
    pages.length,
    stageWidth,
    // Until the button is measured (before the first paint), the room above the reveal slides' dots.
    buttonTop === null ? revealDotsTop(scale) - REVEAL.galleryGap - REVEAL.galleryTop : revealGalleryRoom(buttonTop),
    galleryTileHeight(pages),
  );
  dotsTops.current = { reveal: revealDotsTop(scale), gallery: revealGalleryDotsTop(scale, galleryLayout.height) };
  // The dots' top is set by placeDots, not React, so a re-render doesn't put them back mid-swipe.
  useLayoutEffect(placeDots);
  if (!last || !myPlayer) return null;

  const canReact = last.players.includes(me) && myPlayer.location === 'reveal';
  const slides: Slide[] = [
    ...pages.map((p) => ({ label: p.label, color: p.ownerColor })),
    { label: 'Everyone’s pages', color: myPlayer.color },
  ];

  return (
    <div {...stylex.props(styles.screen)} data-testid="reveal">
      <div {...stylex.props(styles.top)}>
        <PartyToolbar players={crew} onExit={onExit} confirmExit />
      </div>

      <div ref={stage} {...stylex.props(styles.stage)}>
        <div
          ref={scroller}
          onScroll={onScroll}
          {...stylex.props(styles.scroller)}
          aria-roledescription="carousel"
          aria-label={`Round ${last.number} pages`}
          tabIndex={0}
          data-testid="reveal-scroller"
        >
          {pages.map((p, i) => (
            <section
              key={p.ownerId}
              {...stylex.props(styles.slide)}
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${slides.length}: ${p.label}`}
              inert={current !== i}
              data-testid={`reveal-slide-${i}`}
            >
              <div {...stylex.props(styles.slideBody)}>
                <RevealSlide
                  shape={p.shape}
                  ownerName={p.ownerName}
                  ownerColor={p.ownerColor}
                  page={p.picture}
                  stickers={p.stickers}
                  scale={scale}
                  react={
                    canReact
                      ? {
                          pageName: p.label,
                          sent: p.sentByMe,
                          onReact: (sticker) => void connection.send({ type: 'react', pageOwnerId: p.ownerId, sticker }),
                          pulse: pulsing === p.ownerId,
                        }
                      : undefined
                  }
                />
              </div>
            </section>
          ))}

          <section
            {...stylex.props(styles.slide)}
            aria-roledescription="slide"
            aria-label={`${slides.length} of ${slides.length}: everyone’s pages`}
            inert={!onGallery}
            data-testid="reveal-slide-gallery"
          >
            <div {...stylex.props(styles.galleryBody)}>
              <Gallery pages={pages} layout={galleryLayout} onOpen={goTo} />
            </div>
            <div ref={bottom} {...stylex.props(styles.bottom)}>
              <PartyButton
                voice="user"
                identityColor={myPlayer.color}
                arrow
                fullWidth
                onPress={continueParty}
                data-testid="continue"
              >
                {buttonLabel}
              </PartyButton>
            </div>
          </section>
        </div>

        {/* One Hue for all the pages, staying in the corner while they slide under him. */}
        <div {...stylex.props(styles.hue)} style={scale === 1 ? undefined : { transform: `scale(${scale})` }}>
          <span {...stylex.props(styles.mirrored)}>
            <HueRevealReaction pose={huePose} />
          </span>
        </div>

        <div ref={dots} {...stylex.props(styles.indicators)}>
          <div {...stylex.props(styles.indicatorsInner)}>
            <SlideIndicators
              slides={slides}
              current={Math.min(current, slides.length - 1)}
              onSelect={goTo}
              caption={onGallery ? 'that’s everyone!' : 'swipe to view more'}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

interface RevealPage extends GalleryPage {
  ownerId: string;
  ownerName: string;
  ownerColor: string;
  picture: React.ReactNode;
  stickers: Record<Sticker, StickerSender[]>;
  sentByMe: ReadonlySet<Sticker>;
}

/** The last round's pages in join order, with their frames, pictures and stickers, as the viewer sees them. */
function revealPages(
  state: PartyState,
  me: string,
  openedAt: number,
  art: PageArt | null,
  hueStuck: ReadonlySet<string>,
): RevealPage[] {
  const last = state.lastRound!;
  const pageInfo = PAGES.find((p) => p.id === last.pageId);
  return last.pages.map(({ playerId, fills }) => {
    const owner = state.players[playerId];
    const ownerName = owner?.name ?? 'a friend';
    const label = playerId === me ? 'your page' : `${ownerName}’s page`;
    const shape = owner?.splotch ?? SPLOTCHES[0];

    const stickers = Object.fromEntries(STICKERS.map((s) => [s, [] as StickerSender[]])) as Record<Sticker, StickerSender[]>;
    const sentByMe = new Set<Sticker>();
    // Hue's comes first: he reacts before anyone. No identity color, so it's white, name tag and all.
    const hue = last.hue[playerId];
    if (hue && hueStuck.has(playerId)) {
      stickers[hue.sticker].push({ id: HUE_SENDER, name: 'Hue', color: '', fresh: !matchMedia('(prefers-reduced-motion: reduce)').matches });
    }
    for (const r of last.reactions[playerId] ?? []) {
      const sticker = r.sticker as Sticker;
      if (!stickers[sticker]) continue;
      const from = state.players[r.from];
      stickers[sticker].push({
        id: r.from,
        name: r.from === me ? 'you' : (from?.name ?? 'a friend'),
        color: from?.color ?? '',
        fresh: r.at > openedAt,
      });
      if (r.from === me) sentByMe.add(sticker);
    }

    const picture = art ? (
      <PagePicture pageId={last.pageId} art={art} fills={fills} label={`${playerId === me ? 'Your' : `${ownerName}’s`} ${pageInfo?.title ?? ''} page`} />
    ) : null;
    return { id: playerId, ownerId: playerId, ownerName, ownerColor: owner?.color ?? '', shape, label, page: picture, picture, stickers, sentByMe };
  });
}

/** How long after Hue starts popping up on a page his sticker lands (the pop up is about a second). */
const HUE_STICKER_DELAY_MS = 1200;
const HUE_SENDER = 'hue';
const REVEAL_SEEN_KEY = 'inkling.revealSeen';

// Figma: the slide starts 16px under the top bar (REVEAL.slideTop in src/revealLayout.ts, which places the dots).
const SLIDE_TOP = 16;

const styles = stylex.create({
  screen: {
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    maxWidth: '430px',
    height: '100dvh',
    marginInline: 'auto',
    backgroundColor: inkling.pageBackground,
    overflow: 'hidden',
  },
  // As on the other party screens: the bar under the status bar, 24px in from the sides.
  top: {
    display: 'flex',
    paddingInline: spacing.md,
    paddingTop: 'calc(env(safe-area-inset-top) + 8px)',
  },
  stage: {
    position: 'relative',
    flexGrow: 1,
    minHeight: 0,
  },
  scroller: {
    display: 'flex',
    height: '100%',
    overflowX: 'auto',
    overflowY: 'hidden',
    scrollSnapType: 'x mandatory',
    overscrollBehaviorX: 'contain',
    scrollbarWidth: 'none',
    outline: 'none',
    '::-webkit-scrollbar': { display: 'none' },
  },
  slide: {
    position: 'relative',
    flexShrink: 0,
    width: '100%',
    height: '100%',
    scrollSnapAlign: 'start',
    scrollSnapStop: 'always',
    overflow: 'hidden',
  },
  slideBody: {
    display: 'flex',
    justifyContent: 'center',
    paddingTop: `${SLIDE_TOP}px`,
  },
  // Figma: Hue peeks up from the bottom edge, 24px in from the left, mirrored to face into the screen (Figma V2,
  // 2026-12-30; he was in the bottom-right corner). Shrinks with the slide, staying in that corner.
  hue: {
    position: 'absolute',
    pointerEvents: 'none',
    left: spacing.md,
    bottom: 0,
    lineHeight: 0,
    transformOrigin: '0% 100%',
  },
  // The animation and the still poses alike, so the Rive file needn't change.
  mirrored: { display: 'block', transform: 'scaleX(-1)' },
  galleryBody: {
    display: 'flex',
    justifyContent: 'center',
    // Figma: the gallery starts 32px under the top bar (REVEAL.galleryTop).
    paddingTop: '32px',
  },
  bottom: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: `max(${spacing.lg}, calc(env(safe-area-inset-bottom) + 10px))`,
  },
  indicators: {
    position: 'absolute',
    left: 0,
    right: 0,
    display: 'flex',
    justifyContent: 'center',
    // The space beside the dots lets swipes through to the slides.
    pointerEvents: 'none',
  },
  indicatorsInner: { pointerEvents: 'auto' },
});

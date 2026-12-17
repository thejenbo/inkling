import * as stylex from '@stylexjs/stylex';
import { type RefObject, useLayoutEffect, useState } from 'react';
import { darken } from 'themis-ds/tokens/primitives.stylex';

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/**
 * The tour's highlight (spec: First-time tour): everything but the target dims to about half, with a cutout that
 * follows the target's corner radius, and only the target takes taps. Follows the target as it moves or resizes
 * (the recent colors strip slides open).
 */
export function TourSpotlight({
  targetRef,
  radius = '0px',
  pad = 0,
}: {
  targetRef: RefObject<Element | null>;
  radius?: string;
  pad?: number;
}) {
  const [rect, setRect] = useState<Rect | null>(null);
  useLayoutEffect(() => {
    const target = targetRef.current;
    if (!target) return;
    const measure = () => {
      const r = target.getBoundingClientRect();
      setRect((prev) =>
        prev && prev.top === r.top - pad && prev.left === r.left - pad && prev.width === r.width + 2 * pad && prev.height === r.height + 2 * pad
          ? prev
          : { top: r.top - pad, left: r.left - pad, width: r.width + 2 * pad, height: r.height + 2 * pad },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(target);
    window.addEventListener('resize', measure);
    // Cheap enough for a few seconds of tour, and catches moves no observer reports (layout shifts around it).
    const id = setInterval(measure, 250);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
      clearInterval(id);
    };
  }, [targetRef, pad]);
  if (!rect) return null;
  const { top, left, width, height } = rect;
  return (
    <div aria-hidden="true" data-testid="tour-spotlight">
      {/* The dim, drawn as the cutout's shadow so the cutout keeps its rounded corners. */}
      <div {...stylex.props(styles.cutout)} style={{ top, left, width, height, borderRadius: radius }} />
      {/* Four panes around the target catch taps meant for anything else. */}
      <div {...stylex.props(styles.blocker)} style={{ top: 0, left: 0, right: 0, height: top }} />
      <div {...stylex.props(styles.blocker)} style={{ top: top + height, left: 0, right: 0, bottom: 0 }} />
      <div {...stylex.props(styles.blocker)} style={{ top, left: 0, width: left, height }} />
      <div {...stylex.props(styles.blocker)} style={{ top, left: left + width, right: 0, height }} />
    </div>
  );
}

const styles = stylex.create({
  cutout: {
    position: 'fixed',
    zIndex: 200,
    pointerEvents: 'none',
    boxShadow: `0 0 0 200vmax ${darken['50']}`,
  },
  blocker: {
    position: 'fixed',
    zIndex: 200,
  },
});

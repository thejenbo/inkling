import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

import { between, coverSize, doubleTapView, type Frame, initialView, panBy, type Size, type View, zoomAt } from '../panZoom';

/** How far one finger has to move before it's a pan rather than a tap. */
const TAP_SLOP = 8;
/** A second tap this soon after the first, and this close to it, makes a double-tap. */
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_DISTANCE = 30;
/** How long a double-tap's zoom takes (it jumps with reduced motion). */
const DOUBLE_TAP_ANIMATION_MS = 250;

interface Point {
  x: number;
  y: number;
}

/**
 * Pan and zoom a page by touch: drag with one finger, pinch with two, double-tap to zoom in on a spot and again to go
 * back (with a trackpad, scroll and pinch). Taps still reach the page, double-taps' included: only a click that ends a
 * pan or pinch is swallowed.
 *
 * `frame` is the element the page is shown in, `content` the element to move, and `clear` an element marking the
 * band the bars leave clear (zoomed all the way out, the whole page fits in it). Sets `--zoom` on `content`, for
 * anything drawn around the page that should keep its size. Returns the page's base size (to draw it at) and a click-capture handler for the frame.
 */
export type PanZoomGesture = 'pan' | 'zoom';

export function usePanZoom(
  art: Size,
  refs: { frame: RefObject<HTMLElement | null>; content: RefObject<HTMLElement | null>; clear: RefObject<HTMLElement | null> },
  /** The player panned or zoomed the page (for the tour's "Get a closer look" tip). */
  onGesture?: (kind: PanZoomGesture) => void,
) {
  const gestureRef = useRef(onGesture);
  gestureRef.current = onGesture;
  const [base, setBase] = useState<Size | null>(null);
  const view = useRef<View | null>(null);
  const measured = useRef<{ frame: Frame; base: Size } | null>(null);
  // Set once a touch turns into a pan or pinch, so the click it ends with doesn't fill a shape.
  const gestured = useRef(false);

  const apply = useCallback(
    (next: View) => {
      view.current = next;
      const el = refs.content.current;
      if (!el) return;
      el.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.z})`;
      el.style.setProperty('--zoom', String(next.z));
    },
    [refs.content],
  );

  // Measure the frame, and again when it changes size (the browser's bars come and go).
  useEffect(() => {
    const frameEl = refs.frame.current;
    const clearEl = refs.clear.current;
    if (!frameEl || !clearEl) return;
    const measure = () => {
      const box = frameEl.getBoundingClientRect();
      const clear = clearEl.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const frame: Frame = {
        width: box.width,
        height: box.height,
        clearTop: clear.top - box.top,
        clearBottom: clear.bottom - box.top,
      };
      const nextBase = coverSize(frame, art);
      measured.current = { frame, base: nextBase };
      setBase(nextBase);
      // Keep the zoom and position, back in bounds for the new size.
      const prev = view.current;
      apply(prev ? panBy(prev, 0, 0, frame, nextBase) : initialView(frame, nextBase));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frameEl);
    return () => observer.disconnect();
  }, [art, refs.frame, refs.clear, apply]);

  useEffect(() => {
    const frameEl = refs.frame.current;
    if (!frameEl) return;
    const pointers = new Map<number, Point>();
    let travelled = 0;
    // Whether this touch ever had two fingers, where it started, and the last tap, for spotting double-taps.
    let pinched = false;
    let downAt: Point | null = null;
    let lastTap: { at: number; point: Point } | null = null;
    let animation = 0;

    const stopAnimating = () => cancelAnimationFrame(animation);
    const animateTo = (target: View) => {
      stopAnimating();
      const from = view.current;
      if (!from || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return apply(target);
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / DOUBLE_TAP_ANIMATION_MS);
        apply(between(from, target, 1 - (1 - t) ** 3));
        if (t < 1) animation = requestAnimationFrame(step);
      };
      animation = requestAnimationFrame(step);
    };

    const tapped = (point: Point) => {
      const m = measured.current;
      const now = performance.now();
      const isDouble =
        lastTap &&
        now - lastTap.at < DOUBLE_TAP_MS &&
        Math.hypot(point.x - lastTap.point.x, point.y - lastTap.point.y) < DOUBLE_TAP_DISTANCE;
      if (isDouble && m && view.current) {
        lastTap = null;
        animateTo(doubleTapView(view.current, point.x, point.y, m.frame, m.base));
        gestureRef.current?.('zoom');
      } else {
        lastTap = { at: now, point };
      }
    };

    const local = (e: PointerEvent): Point => {
      const box = frameEl.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };

    const onMove = (e: PointerEvent) => {
      const before = pointers.get(e.pointerId);
      const m = measured.current;
      if (!before || !m || !view.current) return;
      const after = local(e);
      if (pointers.size === 1) {
        travelled += Math.hypot(after.x - before.x, after.y - before.y);
        pointers.set(e.pointerId, after);
        if (travelled < TAP_SLOP && !gestured.current) return;
        gestured.current = true;
        apply(panBy(view.current, after.x - before.x, after.y - before.y, m.frame, m.base));
        gestureRef.current?.('pan');
        return;
      }
      // Two fingers: zoom by how much they spread, about their midpoint, and pan as the midpoint moves.
      const other = [...pointers.entries()].find(([id]) => id !== e.pointerId)?.[1];
      pointers.set(e.pointerId, after);
      if (!other) return;
      gestured.current = true;
      const spreadBefore = Math.hypot(before.x - other.x, before.y - other.y);
      const spreadAfter = Math.hypot(after.x - other.x, after.y - other.y);
      if (!spreadBefore) return;
      const midBefore = { x: (before.x + other.x) / 2, y: (before.y + other.y) / 2 };
      const midAfter = { x: (after.x + other.x) / 2, y: (after.y + other.y) / 2 };
      const zoomed = zoomAt(view.current, spreadAfter / spreadBefore, midBefore.x, midBefore.y, m.frame, m.base);
      apply(panBy(zoomed, midAfter.x - midBefore.x, midAfter.y - midBefore.y, m.frame, m.base));
      gestureRef.current?.('zoom');
    };

    const onUp = (e: PointerEvent) => {
      if (!pointers.delete(e.pointerId) || pointers.size > 0) return;
      stopListening();
      if (e.type === 'pointerup' && !gestured.current && !pinched && downAt) tapped(downAt);
      else lastTap = null;
    };

    const listen = () => {
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    };
    const stopListening = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      stopAnimating();
      if (pointers.size === 0) {
        gestured.current = false;
        travelled = 0;
        pinched = false;
        downAt = local(e);
        listen();
      } else {
        pinched = true;
      }
      // Only two fingers count; a third is ignored.
      if (pointers.size < 2) pointers.set(e.pointerId, local(e));
    };

    // Trackpads: pinching arrives as a wheel with ctrl held; scrolling pans.
    const onWheel = (e: WheelEvent) => {
      const m = measured.current;
      if (!m || !view.current) return;
      e.preventDefault();
      stopAnimating();
      const box = frameEl.getBoundingClientRect();
      if (e.ctrlKey) apply(zoomAt(view.current, Math.exp(-e.deltaY / 100), e.clientX - box.left, e.clientY - box.top, m.frame, m.base));
      else apply(panBy(view.current, -e.deltaX, -e.deltaY, m.frame, m.base));
      gestureRef.current?.(e.ctrlKey ? 'zoom' : 'pan');
    };

    // Safari on iOS zooms the whole page on a pinch unless told not to.
    const onGesture = (e: Event) => e.preventDefault();

    frameEl.addEventListener('pointerdown', onDown);
    frameEl.addEventListener('wheel', onWheel, { passive: false });
    frameEl.addEventListener('gesturestart', onGesture);
    return () => {
      stopListening();
      stopAnimating();
      frameEl.removeEventListener('pointerdown', onDown);
      frameEl.removeEventListener('wheel', onWheel);
      frameEl.removeEventListener('gesturestart', onGesture);
    };
  }, [refs.frame, apply]);

  /** For the frame's `onClickCapture`: swallow the click a pan or pinch ends with. */
  const onClickCapture = useCallback((e: { stopPropagation: () => void; preventDefault: () => void }) => {
    if (!gestured.current) return;
    e.stopPropagation();
    e.preventDefault();
  }, []);

  return { base, onClickCapture };
}

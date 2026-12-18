import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

import { coverSize, type Frame, initialView, panBy, type Size, type View, zoomAt } from '../panZoom';

/** How far one finger has to move before it's a pan rather than a tap. */
const TAP_SLOP = 8;

interface Point {
  x: number;
  y: number;
}

/**
 * Pan and zoom a page by touch: drag with one finger, pinch with two (with a trackpad, scroll and pinch). Taps still
 * reach the page: only a click that ends a pan or pinch is swallowed.
 *
 * `frame` is the element the page is shown in, `content` the element to move, and `clear` an element marking the
 * band the bars leave clear. Returns the page's base size (to draw it at) and a click-capture handler for the frame.
 */
export function usePanZoom(
  art: Size,
  refs: { frame: RefObject<HTMLElement | null>; content: RefObject<HTMLElement | null>; clear: RefObject<HTMLElement | null> },
) {
  const [base, setBase] = useState<Size | null>(null);
  const view = useRef<View | null>(null);
  const measured = useRef<{ frame: Frame; base: Size } | null>(null);
  // Set once a touch turns into a pan or pinch, so the click it ends with doesn't fill a shape.
  const gestured = useRef(false);

  const apply = useCallback(
    (next: View) => {
      view.current = next;
      const el = refs.content.current;
      if (el) el.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.z})`;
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
    };

    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size === 0) stopListening();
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
      if (pointers.size === 0) {
        gestured.current = false;
        travelled = 0;
        listen();
      }
      // Only two fingers count; a third is ignored.
      if (pointers.size < 2) pointers.set(e.pointerId, local(e));
    };

    // Trackpads: pinching arrives as a wheel with ctrl held; scrolling pans.
    const onWheel = (e: WheelEvent) => {
      const m = measured.current;
      if (!m || !view.current) return;
      e.preventDefault();
      const box = frameEl.getBoundingClientRect();
      if (e.ctrlKey) apply(zoomAt(view.current, Math.exp(-e.deltaY / 100), e.clientX - box.left, e.clientY - box.top, m.frame, m.base));
      else apply(panBy(view.current, -e.deltaX, -e.deltaY, m.frame, m.base));
    };

    // Safari on iOS zooms the whole page on a pinch unless told not to.
    const onGesture = (e: Event) => e.preventDefault();

    frameEl.addEventListener('pointerdown', onDown);
    frameEl.addEventListener('wheel', onWheel, { passive: false });
    frameEl.addEventListener('gesturestart', onGesture);
    return () => {
      stopListening();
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

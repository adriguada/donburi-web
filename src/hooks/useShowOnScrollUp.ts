import { useEffect, useState } from "react";

export interface ScrollHeaderState {
  visible: boolean;
  atTop: boolean;
}

const TOP_ZONE = 4;

/**
 * Tracks the scroll direction for a header that hides on scroll down and
 * reappears on scroll up. Movements smaller than `threshold` px are ignored.
 */
export function useShowOnScrollUp(threshold = 8): ScrollHeaderState {
  const [state, setState] = useState<ScrollHeaderState>({ visible: true, atTop: true });

  useEffect(() => {
    let lastY = Math.max(0, window.scrollY);
    let frame = 0;

    const set = (visible: boolean, atTop: boolean) =>
      setState((prev) => (prev.visible === visible && prev.atTop === atTop ? prev : { visible, atTop }));

    const update = () => {
      frame = 0;
      // Clamp: iOS rubber-band scrolling reports negative values at the top.
      const y = Math.max(0, window.scrollY);
      const atTop = y <= TOP_ZONE;
      if (atTop) {
        set(true, true);
      } else if (y - lastY > threshold) {
        set(false, false);
      } else if (lastY - y > threshold) {
        set(true, false);
      } else {
        return; // Keep lastY so that slow scrolling accumulates up to the threshold.
      }
      lastY = y;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [threshold]);

  return state;
}

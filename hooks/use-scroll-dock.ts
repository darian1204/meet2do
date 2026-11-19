"use client";

import { useEffect, useState } from "react";

/** Scroll-driven visibility. Thresholds are CSS pixels, sampled once per frame. */
export function useScrollDock(): boolean {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let previousY = Math.max(0, window.scrollY);
    let frame: number | null = null;

    const update = () => {
      frame = null;
      const height = Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight,
      );
      const maximumY = Math.max(0, height - window.innerHeight);
      // Safari elastic overscroll must not invert the scroll direction.
      const currentY = Math.min(maximumY, Math.max(0, window.scrollY));
      const delta = currentY - previousY;

      if (currentY <= 12 || maximumY - currentY <= 12) {
        setVisible(true);
      } else if (delta > 4) {
        setVisible(false);
      } else if (delta < -2) {
        setVisible(true);
      }
      previousY = currentY;
    };

    const schedule = () => {
      if (frame === null) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    schedule();

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, []);

  return visible;
}

'use client';

/**
 * AnimatedCounter component
 *
 * Renders a number that smoothly animates from previous value to new value
 * using requestAnimationFrame with ease-out cubic easing.
 *
 * - Initial render shows current value immediately (no animation on mount)
 * - Rapid value changes restart animation from current displayed value
 * - Default duration: 400ms
 */

import { useState, useEffect, useRef, useCallback } from 'react';

interface AnimatedCounterProps {
  /** The target value to display/animate towards */
  value: number;
  /** Animation duration in milliseconds (default: 400) */
  duration?: number;
  /** Optional CSS class */
  className?: string;
}

/** Ease-out cubic: 1 - (1 - t)^3 */
function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function AnimatedCounter({
  value,
  duration = 400,
  className,
}: AnimatedCounterProps) {
  const [displayed, setDisplayed] = useState(value);
  const prevValueRef = useRef(value);
  const displayedRef = useRef(value);
  const animationFrameRef = useRef<number | null>(null);
  const isFirstRender = useRef(true);

  const animate = useCallback(
    (from: number, to: number, startTime: number) => {
      const tick = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = easeOutCubic(progress);
        const current = Math.round(from + (to - from) * eased);

        displayedRef.current = current;
        setDisplayed(current);

        if (progress < 1) {
          animationFrameRef.current = requestAnimationFrame(tick);
        } else {
          animationFrameRef.current = null;
        }
      };
      animationFrameRef.current = requestAnimationFrame(tick);
    },
    [duration]
  );

  useEffect(() => {
    // On initial mount, show value immediately without animation
    if (isFirstRender.current) {
      isFirstRender.current = false;
      prevValueRef.current = value;
      return;
    }

    // Value changed -- start animation from current displayed value
    if (value !== prevValueRef.current) {
      // Cancel any in-progress animation
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }

      const from = displayedRef.current;
      prevValueRef.current = value;
      animate(from, value, performance.now());
    }

    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [value, animate]);

  return (
    <span data-testid="animated-counter" className={className}>
      {displayed}
    </span>
  );
}

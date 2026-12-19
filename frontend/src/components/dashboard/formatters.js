import { useState, useEffect } from 'react';

/**
 * Formats an amount in full Indian Rupee notation (e.g. ₹3,30,63,662).
 */
export function formatINR(amount) {
  const num = Math.round(Number(amount) || 0);
  return `₹${num.toLocaleString('en-IN')}`;
}

/**
 * Formats an amount into compact Indian notation returning { numberPart, unit }.
 * Example: 33063662 -> { numberPart: '₹3.31', unit: 'Cr' }
 */
export function formatIndianCompact(amount) {
  const num = Number(amount) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '−' : '';

  if (abs >= 1e7) {
    return { numberPart: `${sign}₹${(abs / 1e7).toFixed(2)}`, unit: 'Cr' };
  }
  if (abs >= 1e5) {
    return { numberPart: `${sign}₹${(abs / 1e5).toFixed(2)}`, unit: 'L' };
  }
  if (abs >= 1e3) {
    return { numberPart: `${sign}₹${(abs / 1e3).toFixed(1)}`, unit: 'K' };
  }
  return { numberPart: `${sign}₹${Math.round(abs).toLocaleString('en-IN')}`, unit: '' };
}

/**
 * Smoothly counts up a numeric value once on load, respecting prefers-reduced-motion.
 */
export function useCountUp(target, durationMs = 900) {
  const numericTarget = Number(target) || 0;
  const [value, setValue] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || numericTarget === 0) {
      setValue(numericTarget);
      return;
    }

    let frameId;
    const start = performance.now();

    const tick = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / durationMs, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(numericTarget * eased);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setValue(numericTarget);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [numericTarget, durationMs]);

  return value;
}

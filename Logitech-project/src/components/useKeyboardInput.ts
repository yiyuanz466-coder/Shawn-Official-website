"use client";
import { useEffect, useRef, useState } from 'react';

// Keyboard-driven simulation so every device page works on a plain keyboard,
// without the analog hardware. Keys are KeyboardEvent.code values ("KeyW", "ArrowUp", "Space").

const isTextTarget = (t: EventTarget | null) => {
  if (!(t instanceof HTMLElement)) return false;
  if (t.isContentEditable || t.tagName === 'TEXTAREA') return true;
  if (t.tagName !== 'INPUT') return false;
  const type = (t as HTMLInputElement).type;
  return type !== 'range' && type !== 'checkbox' && type !== 'radio' && type !== 'button';
};

const EMPTY_SET: ReadonlySet<string> = new Set();

/** Returns the subset of `codes` currently held down. Bound keys are swallowed so they don't scroll / move focused selects. */
export function useHeldKeys(codes: string[], enabled = true): ReadonlySet<string> {
  const [held, setHeld] = useState<Set<string>>(() => new Set());
  const codesKey = codes.join(',');

  useEffect(() => {
    if (!enabled) return;
    const watched = new Set(codesKey.split(','));
    const update = (code: string, down: boolean) => setHeld(prev => {
      if (prev.has(code) === down) return prev;
      const next = new Set(prev);
      if (down) next.add(code); else next.delete(code);
      return next;
    });
    const onDown = (e: KeyboardEvent) => {
      if (!watched.has(e.code) || isTextTarget(e.target)) return;
      e.preventDefault();
      update(e.code, true);
    };
    const onUp = (e: KeyboardEvent) => {
      if (!watched.has(e.code)) return;
      update(e.code, false);
    };
    const onBlur = () => setHeld(new Set());
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
      setHeld(new Set());
    };
  }, [codesKey, enabled]);

  return enabled ? held : EMPTY_SET;
}

/** Fires `handler` once per key press (no auto-repeat). */
export function useKeyPress(codes: string[], handler: (code: string) => void, enabled = true) {
  const handlerRef = useRef(handler);
  useEffect(() => { handlerRef.current = handler; });
  const codesKey = codes.join(',');

  useEffect(() => {
    if (!enabled) return;
    const watched = new Set(codesKey.split(','));
    const onDown = (e: KeyboardEvent) => {
      if (!watched.has(e.code) || isTextTarget(e.target)) return;
      e.preventDefault();
      if (!e.repeat) handlerRef.current(e.code);
    };
    window.addEventListener('keydown', onDown);
    return () => window.removeEventListener('keydown', onDown);
  }, [codesKey, enabled]);
}

/** Calls `onFrame(dtSeconds)` every animation frame while `active` is true. */
function useFrameLoop(active: boolean, onFrame: (dt: number) => void) {
  const onFrameRef = useRef(onFrame);
  useEffect(() => { onFrameRef.current = onFrame; });

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      onFrameRef.current(Math.min(0.05, (now - last) / 1000));
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);
}

interface AxisOptions {
  pos: string[];
  neg: string[];
  min: number;
  max: number;
  /** Units per second while a key is held. */
  speed: number;
  /** Value to spring back to after keys are released. Omit for rotary inputs that stay where they are. */
  center?: number;
  enabled?: boolean;
}

/**
 * Drives an analog value from the keyboard: holding a `pos`/`neg` key ramps it toward max/min,
 * releasing springs it back to `center`. Mouse edits to the same value keep working because the
 * spring-back only runs after a keyboard interaction.
 */
export function useKeyboardAxis(value: number, setValue: (v: number) => void, opts: AxisOptions) {
  const { pos, neg, min, max, speed, center, enabled = true } = opts;
  const held = useHeldKeys([...pos, ...neg], enabled);
  const dir = (pos.some(k => held.has(k)) ? 1 : 0) - (neg.some(k => held.has(k)) ? 1 : 0);

  const valueRef = useRef(value);
  const floatRef = useRef(value);
  const drivenRef = useRef(false);
  useEffect(() => {
    valueRef.current = value;
    if (Math.round(floatRef.current) !== value) floatRef.current = value;
  }, [value]);

  useFrameLoop(enabled && (dir !== 0 || center !== undefined), dt => {
    let next = floatRef.current;
    if (dir !== 0) {
      drivenRef.current = true;
      next += dir * speed * dt;
    } else if (center !== undefined && drivenRef.current) {
      const step = speed * 1.5 * dt;
      next = Math.abs(next - center) <= step ? center : next + Math.sign(center - next) * step;
      if (next === center) drivenRef.current = false;
    } else {
      return;
    }
    next = Math.max(min, Math.min(max, next));
    floatRef.current = next;
    const rounded = Math.round(next);
    if (rounded !== valueRef.current) {
      valueRef.current = rounded;
      setValue(rounded);
    }
  });

  return held;
}

/** Fills a 0-100 progress value while any of `codes` is held, e.g. for "push and hold" calibration steps. */
export function useHoldProgress(codes: string[], setProgress: (update: (p: number) => number) => void, enabled = true, durationMs = 1200) {
  const held = useHeldKeys(codes, enabled);
  const isHeld = codes.some(k => held.has(k));
  const accRef = useRef(0);
  useFrameLoop(enabled && isHeld, dt => {
    accRef.current += (dt * 1000 * 100) / durationMs;
    const whole = Math.floor(accRef.current);
    if (whole > 0) {
      accRef.current -= whole;
      setProgress(p => Math.min(100, p + whole));
    }
  });
  return isHeld;
}

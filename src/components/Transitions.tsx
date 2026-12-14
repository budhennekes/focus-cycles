import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';

function readMsVar(name: string, fallback: number): number {
  if (typeof window === 'undefined') return fallback;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const parsed = parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * 36 · Number subtle change
 * Animates ONLY the characters that changed, with soft blur and subtle directional drift.
 */
export function SubtleNumber({
  value,
  direction = -1,
  className = '',
  style,
  testId,
}: {
  value: string;
  direction?: 1 | -1;
  className?: string;
  style?: CSSProperties;
  testId?: string;
}) {
  const prevRef = useRef<string>(value);
  const [renderPair, setRenderPair] = useState<{ prev: string; curr: string; tick: number }>({
    prev: value,
    curr: value,
    tick: 0,
  });
  const wrapRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (value === prevRef.current) return;
    const prev = prevRef.current;
    prevRef.current = value;
    setRenderPair((state) => ({ prev, curr: value, tick: state.tick + 1 }));
  }, [value]);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el || renderPair.tick === 0) return;
    el.classList.remove('is-animating');
    void el.offsetHeight;
    el.classList.add('is-animating');
  }, [renderPair.tick]);

  const { prev, curr } = renderPair;
  const sameLength = prev.length === curr.length;

  return (
    <span
      ref={wrapRef}
      data-testid={testId}
      aria-label={curr}
      className={`t-subtle-number ${className}`}
      style={{ ...style, ['--subtle-dir' as string]: String(direction) }}
    >
      {[...curr].map((ch, idx) => {
        const unchanged = renderPair.tick === 0 || (sameLength && prev[idx] === ch);
        if (unchanged) {
          return (
            <span key={idx} aria-hidden="true">
              {ch}
            </span>
          );
        }
        return (
          <span key={`${idx}-${renderPair.tick}`} className="t-subtle-slot" aria-hidden="true">
            {sameLength && <span className="t-subtle-old">{prev[idx]}</span>}
            <span className="t-subtle-new">{ch}</span>
          </span>
        );
      })}
    </span>
  );
}

/**
 * 04 · Text states swap
 * Three-phase swap: old text rises with 2px blur, new text enters from below.
 */
export function TextSwap({
  text,
  className = '',
  style,
}: {
  text: string;
  className?: string;
  style?: CSSProperties;
}) {
  const [displayed, setDisplayed] = useState(text);
  const [phase, setPhase] = useState<'idle' | 'exit' | 'enter'>('idle');
  const prevTextRef = useRef(text);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (text === prevTextRef.current) return;
    prevTextRef.current = text;

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const dur = readMsVar('--text-swap-dur', 150);
    setPhase('exit');
    timerRef.current = window.setTimeout(() => {
      setDisplayed(text);
      setPhase('enter');
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = window.requestAnimationFrame(() => {
          setPhase('idle');
          rafRef.current = null;
        });
      });
      timerRef.current = null;
    }, dur);
  }, [text]);

  const phaseClass = phase === 'exit' ? 'is-exit' : phase === 'enter' ? 'is-enter-start' : '';

  return (
    <span className={`t-text-swap ${phaseClass} ${className}`} style={style}>
      {displayed}
    </span>
  );
}

/**
 * 09 · Icon swap
 * Cross-fades two stacked icons with 2px blur and micro scale.
 */
export function IconSwap({
  showB,
  iconA,
  iconB,
  className = '',
}: {
  showB: boolean;
  iconA: ReactNode;
  iconB: ReactNode;
  className?: string;
}) {
  return (
    <span className={`t-icon-swap ${className}`} data-state={showB ? 'b' : 'a'} aria-hidden="true">
      <span className="t-icon" data-icon="a">
        {iconA}
      </span>
      <span className="t-icon" data-icon="b">
        {iconB}
      </span>
    </span>
  );
}

/**
 * 16 · Tabs sliding
 * Measures the active `[data-tab-active="true"]` child and smoothly glides `.t-tabs-pill`.
 * First paint and resizes suspend transition so the pill never animates in from 0.
 */
export function SlidingTabsTrack({
  activeKey,
  pillStyle,
  pillClassName = '',
  className = '',
  style,
  role,
  ariaLabel,
  children,
}: {
  activeKey: string | number;
  pillStyle?: CSSProperties;
  pillClassName?: string;
  className?: string;
  style?: CSSProperties;
  role?: string;
  ariaLabel?: string;
  children: ReactNode;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const hasPaintedRef = useRef(false);

  useLayoutEffect(() => {
    const track = trackRef.current;
    const pill = pillRef.current;
    if (!track || !pill) return;

    const moveToActive = (animate: boolean) => {
      const activeEl = track.querySelector<HTMLElement>('[data-tab-active="true"]');
      if (!activeEl) {
        pill.style.opacity = '0';
        return;
      }
      pill.style.opacity = '1';
      if (!animate) {
        const prev = pill.style.transition;
        pill.style.transition = 'none';
        pill.style.transform = `translateX(${activeEl.offsetLeft}px)`;
        pill.style.width = `${activeEl.offsetWidth}px`;
        void pill.offsetWidth;
        pill.style.transition = prev;
      } else {
        pill.style.transform = `translateX(${activeEl.offsetLeft}px)`;
        pill.style.width = `${activeEl.offsetWidth}px`;
      }
    };

    moveToActive(hasPaintedRef.current);
    hasPaintedRef.current = true;

    const ro = new ResizeObserver(() => moveToActive(false));
    ro.observe(track);
    return () => ro.disconnect();
  }, [activeKey]);

  return (
    <div
      ref={trackRef}
      role={role}
      aria-label={ariaLabel}
      className={`t-tabs-track ${className}`}
      style={style}
    >
      <span
        ref={pillRef}
        aria-hidden="true"
        className={`t-tabs-pill ${pillClassName}`}
        style={pillStyle}
      />
      {children}
    </div>
  );
}

/**
 * 01 · Card resize
 * Smoothly tweens container height whenever child layout grows or shrinks.
 */
export function ResizeContainer({
  children,
  className = '',
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [height, setHeight] = useState<number | undefined>(undefined);

  useLayoutEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;
    const update = () => {
      const next = Math.ceil(inner.getBoundingClientRect().height);
      if (next > 0) setHeight(next);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(inner);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      className={`t-resize ${className}`}
      style={{ ...style, height: height !== undefined ? `${height}px` : undefined }}
    >
      <div ref={innerRef}>{children}</div>
    </div>
  );
}

/**
 * 21 · Accordion expand
 * Grid-template-rows 0fr <-> 1fr + symmetric vertical-flip chevron (works in all browsers).
 */
export function AccordionDisclosure({
  open,
  onToggle,
  summary,
  summaryColor,
  className = '',
  children,
}: {
  open: boolean;
  onToggle: () => void;
  summary: ReactNode;
  summaryColor?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`t-acc ${className}`} data-open={open ? 'true' : 'false'}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="t-acc-head inline-flex items-center gap-1.5 text-xs font-medium opacity-80 hover:opacity-100 transition-opacity"
        style={{ color: summaryColor }}
      >
        <span className="t-acc-chevron w-3.5 h-3.5" aria-hidden="true">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
            <path d="M4 6L8 10L12 6" />
          </svg>
        </span>
        <span>{summary}</span>
      </button>
      <div className="t-acc-panel">
        <div className="t-acc-panel-inner">{children}</div>
      </div>
    </div>
  );
}

/**
 * 27 · Toggle
 * Double-bounce overshoot thumb switch; adds `.is-init` only on interaction.
 */
export function BounceToggle({
  checked,
  onToggle,
  ariaLabel,
  activeColor,
  inactiveColor,
  thumbActiveColor = '#102029',
  thumbInactiveColor = '#ffffff',
}: {
  checked: boolean;
  onToggle: () => void;
  ariaLabel: string;
  activeColor: string;
  inactiveColor: string;
  thumbActiveColor?: string;
  thumbInactiveColor?: string;
}) {
  const [interacted, setInteracted] = useState(false);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      data-on={checked ? 'true' : 'false'}
      onClick={() => {
        setInteracted(true);
        onToggle();
      }}
      className={`t-toggle relative w-9 h-5 rounded-full p-0.5 flex items-center shrink-0 cursor-pointer ${
        interacted ? 'is-init' : ''
      }`}
      style={{
        backgroundColor: checked ? activeColor : inactiveColor,
        ['--toggle-travel' as string]: '16px',
      }}
    >
      <span
        className="t-toggle-thumb block w-4 h-4 rounded-full shadow-sm"
        style={{
          backgroundColor: checked ? thumbActiveColor : thumbInactiveColor,
        }}
      />
    </button>
  );
}

/**
 * 25 · Checkbox check
 * Box fills smoothly, then SVG checkmark stroke draws itself.
 */
export function DrawCheckbox({
  checked,
  accentColor,
  accentInk,
  borderColor,
  size = 16,
}: {
  checked: boolean;
  accentColor: string;
  accentInk: string;
  borderColor: string;
  size?: number;
}) {
  return (
    <span
      role="checkbox"
      aria-checked={checked}
      className="t-check inline-flex items-center justify-center rounded-[5px] shrink-0"
      style={{
        width: size,
        height: size,
        backgroundColor: checked ? accentColor : 'transparent',
        border: `1.5px solid ${checked ? accentColor : borderColor}`,
        color: accentInk,
        ['--check-len' as string]: '16',
      }}
    >
      <svg
        viewBox="0 0 10.2 10.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ width: size * 0.65, height: size * 0.65 }}
      >
        <path d="M1 5.52L3.92 9.17L9.17 1" />
      </svg>
    </span>
  );
}

/**
 * 10 · Success check
 * Fade + rotate + blur + Y-bob + calibrated SVG path stroke-draw.
 */
export function SuccessCheckIcon({
  active,
  size = 44,
  color,
  triggerKey = 0,
}: {
  active: boolean;
  size?: number;
  color: string;
  triggerKey?: number;
}) {
  const wrapRef = useRef<HTMLSpanElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const path = pathRef.current;
    if (!wrap || !path) return;
    try {
      const len = Math.ceil(path.getTotalLength()) + 1;
      wrap.style.setProperty('--success-path-len', String(len));
    } catch {
      wrap.style.setProperty('--success-path-len', '36');
    }
    if (active) {
      wrap.setAttribute('data-state', 'out');
      void wrap.offsetWidth;
      wrap.setAttribute('data-state', 'in');
    } else {
      wrap.setAttribute('data-state', 'out');
    }
  }, [active, triggerKey]);

  return (
    <span
      ref={wrapRef}
      className="t-success-check"
      data-state="out"
      aria-hidden="true"
      style={{ width: size, height: size, color }}
    >
      <svg
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ width: size, height: size }}
      >
        <circle cx="24" cy="24" r="20" strokeOpacity="0.24" strokeWidth="2" />
        <path ref={pathRef} d="M15 24.5L21.5 31L33.5 17.5" />
      </svg>
    </span>
  );
}

/**
 * Hook for asymmetric open (250ms) / close (150ms) lifecycle on modals & dropdowns
 * so `.is-closing` plays cleanly before unmounting.
 */
export function useAnimatedPresence(open: boolean, closeVarName: string, fallbackCloseMs = 150) {
  const [mounted, setMounted] = useState(open);
  const [phase, setPhase] = useState<'closed' | 'open' | 'closing'>(open ? 'open' : 'closed');

  useEffect(() => {
    if (open) {
      setMounted(true);
      const raf = requestAnimationFrame(() => {
        setPhase('open');
      });
      return () => cancelAnimationFrame(raf);
    }
    if (!mounted) return;
    setPhase('closing');
    const ms = readMsVar(closeVarName, fallbackCloseMs);
    const id = window.setTimeout(() => {
      setMounted(false);
      setPhase('closed');
    }, ms + 20);
    return () => window.clearTimeout(id);
  }, [open, mounted, closeVarName, fallbackCloseMs]);

  return {
    mounted,
    stateClass: phase === 'open' ? 'is-open' : phase === 'closing' ? 'is-closing' : '',
  };
}

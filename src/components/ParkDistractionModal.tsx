import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { BackdropDefinition } from '../constants/backdrops';
import { useAnimatedPresence } from './Transitions';

interface ParkDistractionModalProps {
  open: boolean;
  backdrop: BackdropDefinition;
  onPark: (text: string) => void;
  onClose: () => void;
}

const PARK_PLACEHOLDERS = [
  'Answer that Slack thread after the bell…',
  'Look up that one thing that can wait 20 minutes…',
  'Reply to Alex, check if that flight changed…',
  'Reorganize your desktop (definitely later)…',
  'Check if that package shipped…',
];

let parkPlaceholderCursor = 0;

export function ParkDistractionModal({
  open,
  backdrop,
  onPark,
  onClose,
}: ParkDistractionModalProps) {
  const [text, setText] = useState('');
  const [placeholder, setPlaceholder] = useState(PARK_PLACEHOLDERS[0]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setText('');
      setPlaceholder(PARK_PLACEHOLDERS[parkPlaceholderCursor % PARK_PLACEHOLDERS.length]);
      parkPlaceholderCursor += 1;
      window.setTimeout(() => inputRef.current?.focus(), 16);
    }
  }, [open]);

  const { mounted, stateClass } = useAnimatedPresence(open, '--modal-close-dur', 150);
  if (!mounted) return null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned) {
      onClose();
      return;
    }
    onPark(cleaned);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Park a stray thought"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`t-modal-backdrop ${stateClass} fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-start justify-center pt-[18vh] px-4`}
    >
      <form
        onSubmit={handleSubmit}
        className={`t-modal ${stateClass} w-full max-w-[460px] rounded-[14px] backdrop-blur-2xl shadow-[0_24px_68px_rgba(0,0,0,0.42)] overflow-hidden`}
        style={{
          backgroundColor: backdrop.panelBgElevated,
          border: `1px solid ${backdrop.lineColor}`,
          color: backdrop.textColor,
        }}
      >
        <div className="px-5 pt-4 pb-1 flex items-center justify-between text-[11.5px]" style={{ color: backdrop.mutedColor }}>
          <span>Park a stray thought</span>
          <span>Waiting at the break</span>
        </div>
        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              onClose();
            }
          }}
          placeholder={placeholder}
          className="w-full px-5 py-3.5 text-[15px] bg-transparent focus:outline-none placeholder:opacity-45"
        />
        <div
          className="px-5 py-2.5 flex items-center justify-between text-[11.5px]"
          style={{
            borderTop: `1px solid ${backdrop.lineColor}`,
            color: backdrop.mutedColor,
          }}
        >
          <span>Esc to cancel</span>
          <button
            type="submit"
            className="px-3 py-1 rounded-[6px] text-xs font-semibold"
            style={{
              backgroundColor: backdrop.accentColor,
              color: backdrop.accentInk,
            }}
          >
            Park ↵
          </button>
        </div>
      </form>
    </div>
  );
}

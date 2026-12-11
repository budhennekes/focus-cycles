import { useEffect, useMemo, useRef, useState } from 'react';
import type { BackdropDefinition } from '../constants/backdrops';
import { useAnimatedPresence } from './Transitions';

export interface CommandItem {
  id: string;
  label: string;
  shortcut?: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  commands: CommandItem[];
  backdrop: BackdropDefinition;
  onClose: () => void;
}

export function CommandPalette({ open, commands, backdrop, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) => c.label.toLowerCase().includes(q));
  }, [commands, query]);

  const { mounted, stateClass } = useAnimatedPresence(open, '--modal-close-dur', 150);
  if (!mounted) return null;

  const safeIdx = Math.min(activeIdx, Math.max(0, filtered.length - 1));
  const isLight = backdrop.isLight;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`t-modal-backdrop ${stateClass} fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-start justify-center pt-[14vh] px-4`}
    >
      <div
        className={`t-modal ${stateClass} w-full max-w-[490px] rounded-[14px] backdrop-blur-2xl shadow-[0_28px_80px_rgba(0,0,0,0.45)] overflow-hidden`}
        style={{
          backgroundColor: backdrop.panelBgElevated,
          border: `1px solid ${backdrop.lineColor}`,
          color: backdrop.textColor,
        }}
      >
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIdx(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActiveIdx((prev) => (prev + 1) % Math.max(1, filtered.length));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActiveIdx(
                (prev) => (prev - 1 + Math.max(1, filtered.length)) % Math.max(1, filtered.length)
              );
            } else if (e.key === 'Enter' && filtered[safeIdx]) {
              e.preventDefault();
              onClose();
              filtered[safeIdx].run();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              onClose();
            }
          }}
          placeholder="Type a command…"
          aria-label="Search commands"
          className="w-full px-4 py-3.5 text-sm bg-transparent placeholder:opacity-45 focus:outline-none"
          style={{ borderBottom: `1px solid ${backdrop.lineColor}` }}
        />

        <div className="max-h-[340px] overflow-y-auto py-1.5" role="listbox">
          {filtered.length > 0 ? (
            filtered.map((cmd, idx) => {
              const active = idx === safeIdx;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    onClose();
                    cmd.run();
                  }}
                  className="relative w-full px-4 py-2.5 flex items-center justify-between text-[13px] text-left transition-colors"
                  style={
                    active
                      ? {
                          backgroundColor: isLight
                            ? 'rgba(22, 40, 33, 0.08)'
                            : 'rgba(244, 243, 238, 0.09)',
                          color: backdrop.textColor,
                          fontWeight: 500,
                        }
                      : {
                          color: backdrop.mutedColor,
                        }
                  }
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-0 bottom-0 w-[2.5px]"
                      style={{ backgroundColor: backdrop.accentColor }}
                    />
                  )}
                  <span>{cmd.label}</span>
                  {cmd.shortcut && (
                    <kbd
                      className="font-mono-num text-[10.5px] px-1.5 py-0.5 rounded"
                      style={{
                        border: `1px solid ${backdrop.lineColor}`,
                        color: backdrop.mutedColor,
                      }}
                    >
                      {cmd.shortcut}
                    </kbd>
                  )}
                </button>
              );
            })
          ) : (
            <div className="px-4 py-6 text-center text-xs" style={{ color: backdrop.mutedColor }}>
              No matching commands
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

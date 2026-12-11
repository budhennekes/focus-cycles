import { useRef, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import {
  CURATED_BACKDROPS,
  customToBackdrop,
  type BackdropDefinition,
} from '../constants/backdrops';
import type { CustomBackdrop, ScrimStrength } from '../types/cycles';
import { useAnimatedPresence } from './Transitions';

interface BackgroundModalProps {
  open: boolean;
  currentBackdropId: string;
  scrim: ScrimStrength;
  customBackdrops: CustomBackdrop[];
  activeBackdrop: BackdropDefinition;
  onSelectBackdrop: (id: string) => void;
  onPreviewBackdrop: (id: string | null) => void;
  onChangeScrim: (scrim: ScrimStrength) => void;
  onAddCustomPhoto: (name: string, imageUrl: string) => void;
  onRemoveCustomPhoto: (id: string) => void;
  onClose: () => void;
}

type CategoryTab = 'photo' | 'painting' | 'solid' | 'custom';

export function BackgroundModal({
  open,
  currentBackdropId,
  scrim,
  customBackdrops,
  activeBackdrop,
  onSelectBackdrop,
  onPreviewBackdrop,
  onChangeScrim,
  onAddCustomPhoto,
  onRemoveCustomPhoto,
  onClose,
}: BackgroundModalProps) {
  const [tab, setTab] = useState<CategoryTab>('photo');
  const fileRef = useRef<HTMLInputElement | null>(null);
  const { mounted, stateClass } = useAnimatedPresence(open, '--modal-close-dur', 150);

  if (!mounted) return null;

  const isLight = activeBackdrop.isLight;
  const photos = CURATED_BACKDROPS.filter((b) => b.category === 'photo');
  const paintings = CURATED_BACKDROPS.filter((b) => b.category === 'painting');
  const solids = CURATED_BACKDROPS.filter((b) => b.category === 'solid');
  const customs = customBackdrops.map(customToBackdrop);

  const items =
    tab === 'photo'
      ? photos
      : tab === 'painting'
      ? paintings
      : tab === 'solid'
      ? solids
      : customs;

  function handleUpload(file: File | null) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      // Downscale gracefully on a canvas so local JSON stays fast & lightweight
      const img = new Image();
      img.onload = () => {
        const maxDim = 1920;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
          const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 28) || 'Custom Photo';
          onAddCustomPhoto(cleanName, dataUrl);
          setTab('custom');
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose scene"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onPreviewBackdrop(null);
          onClose();
        }
      }}
      className={`t-modal-backdrop ${stateClass} fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4`}
    >
      <div
        className={`t-modal ${stateClass} w-full max-w-[540px] max-h-[82vh] flex flex-col rounded-[16px] backdrop-blur-2xl shadow-[0_28px_80px_rgba(0,0,0,0.45)] overflow-hidden`}
        style={{
          backgroundColor: activeBackdrop.panelBgElevated,
          border: `1px solid ${activeBackdrop.lineColor}`,
          color: activeBackdrop.textColor,
        }}
      >
        {/* Header */}
        <div
          className="px-5 py-4 flex items-center justify-between"
          style={{ borderBottom: `1px solid ${activeBackdrop.lineColor}` }}
        >
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight">Background &amp; Atmosphere</h2>
            <p className="text-[11.5px] mt-0.5" style={{ color: activeBackdrop.mutedColor }}>
              Hover to preview · Press B anytime to cycle scenes
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onPreviewBackdrop(null);
              onClose();
            }}
            aria-label="Close"
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center opacity-75 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Tabs */}
        <div
          className="px-5 py-3 flex items-center justify-between gap-2 flex-wrap"
          style={{ borderBottom: `1px solid ${activeBackdrop.lineColor}` }}
        >
          <div className="inline-flex items-center gap-1" role="tablist" aria-label="Scene categories">
            {(
              [
                { id: 'photo', label: 'Photos' },
                { id: 'painting', label: 'Daylight' },
                { id: 'solid', label: 'Solids' },
                { id: 'custom', label: 'Your Photos' },
              ] as const
            ).map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className="px-3 py-1.5 rounded-[7px] text-xs font-medium transition-colors whitespace-nowrap"
                  style={
                    active
                      ? {
                          backgroundColor: activeBackdrop.accentColor,
                          color: activeBackdrop.accentInk,
                        }
                      : {
                          color: activeBackdrop.mutedColor,
                        }
                  }
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Contrast scrim toggle */}
          <div className="inline-flex items-center gap-1 text-[11px]" role="group" aria-label="Contrast depth">
            <span className="mr-1" style={{ color: activeBackdrop.mutedColor }}>
              Tint
            </span>
            {(['balanced', 'deep'] as ScrimStrength[]).map((s) => {
              const active = scrim === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => onChangeScrim(s)}
                  className="px-2 py-1 rounded text-[11px] font-medium capitalize"
                  style={
                    active
                      ? {
                          backgroundColor: isLight
                            ? 'rgba(22,40,33,0.12)'
                            : 'rgba(244,243,238,0.15)',
                          color: activeBackdrop.textColor,
                        }
                      : { color: activeBackdrop.mutedColor }
                  }
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual Grid */}
        <div
          className="flex-1 overflow-y-auto p-5"
          onMouseLeave={() => onPreviewBackdrop(null)}
        >
          {tab === 'custom' && (
            <div className="mb-4">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  handleUpload(e.target.files?.[0] ?? null);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full py-3 rounded-[10px] text-xs font-medium inline-flex items-center justify-center gap-2 transition-opacity opacity-85 hover:opacity-100"
                style={{
                  border: `1px dashed ${activeBackdrop.lineColor}`,
                  backgroundColor: isLight ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.04)',
                }}
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add a photo from your Mac</span>
              </button>
            </div>
          )}

          {items.length > 0 ? (
            <div className="grid grid-cols-3 gap-3">
              {items.map((item) => {
                const selected = item.id === currentBackdropId;
                return (
                  <div key={item.id} className="group relative">
                    <button
                      type="button"
                      onMouseEnter={() => onPreviewBackdrop(item.id)}
                      onClick={() => {
                        onPreviewBackdrop(null);
                        onSelectBackdrop(item.id);
                      }}
                      className="w-full text-left rounded-[10px] overflow-hidden transition-transform active:scale-[0.98]"
                      style={{
                        border: selected
                          ? `2px solid ${activeBackdrop.accentColor}`
                          : `1px solid ${activeBackdrop.lineColor}`,
                      }}
                    >
                      <div
                        className="relative aspect-[16/10] w-full overflow-hidden"
                        style={{ backgroundColor: item.baseColor }}
                      >
                        {item.imageUrl && (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            decoding="async"
                            className="w-full h-full object-cover"
                            style={{ objectPosition: item.position }}
                          />
                        )}
                        {item.textureUrl && (
                          <div
                            className="absolute inset-0 opacity-60"
                            style={{
                              backgroundImage: `url(${item.textureUrl})`,
                              backgroundSize: '180px 180px',
                            }}
                          />
                        )}
                        {selected && (
                          <span
                            className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center shadow"
                            style={{
                              backgroundColor: activeBackdrop.accentColor,
                              color: activeBackdrop.accentInk,
                            }}
                          >
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <div className="px-2 py-1.5 text-[11.5px] font-medium truncate">
                        {item.name}
                      </div>
                    </button>

                    {item.category === 'custom' && (
                      <button
                        type="button"
                        onClick={() => onRemoveCustomPhoto(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="absolute top-1.5 left-1.5 w-6 h-6 rounded-full bg-black/65 text-white inline-flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-center text-xs py-8" style={{ color: activeBackdrop.mutedColor }}>
              No custom photos yet. Add any local landscape to make this studio yours.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

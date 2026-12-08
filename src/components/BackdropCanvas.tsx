import type { BackdropDefinition } from '../constants/backdrops';
import type { ScrimStrength } from '../types/cycles';

interface BackdropCanvasProps {
  backdrop: BackdropDefinition;
  scrim: ScrimStrength;
  drift?: boolean;
}

export function BackdropCanvas({ backdrop, scrim, drift = false }: BackdropCanvasProps) {
  const activeScrim = scrim === 'deep' ? backdrop.scrimDeep : backdrop.scrimBalanced;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
      style={{ backgroundColor: backdrop.baseColor }}
    >
      {backdrop.imageUrl && (
        <img
          key={backdrop.id}
          src={backdrop.imageUrl}
          alt=""
          className={`absolute inset-0 w-full h-full object-cover animate-photo-in ${
            drift ? 'animate-ambient-drift' : ''
          }`}
          style={{ objectPosition: backdrop.position }}
        />
      )}

      {backdrop.textureUrl && (
        <div
          className="absolute inset-0 opacity-55"
          style={{
            backgroundImage: `url(${backdrop.textureUrl})`,
            backgroundRepeat: 'repeat',
            backgroundSize: '260px 260px',
          }}
        />
      )}

      {activeScrim && activeScrim !== 'none' && (
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{ background: activeScrim }}
        />
      )}
    </div>
  );
}

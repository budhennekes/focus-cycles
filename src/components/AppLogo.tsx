interface AppLogoProps {
  isLight?: boolean;
  size?: number;
  accentColor?: string;
}

/**
 * Canonical Focus Cycles mark inspired by the Hermes ring-with-dot emblem:
 * an open focus cycle arc with a warm anchor dot and subtle center point.
 */
export function AppLogo({
  isLight = false,
  size = 24,
  accentColor = '#f3ad65',
}: AppLogoProps) {
  const stroke = isLight ? '#182b24' : '#f4f3ee';
  const tileBg = isLight ? 'rgba(22, 40, 33, 0.08)' : 'rgba(13, 27, 36, 0.72)';
  const tileBorder = isLight ? 'rgba(22, 40, 33, 0.14)' : 'rgba(244, 243, 238, 0.18)';

  return (
    <span
      aria-hidden="true"
      className="inline-flex items-center justify-center rounded-[7px] shrink-0"
      style={{
        width: size,
        height: size,
        backgroundColor: tileBg,
        border: `1px solid ${tileBorder}`,
      }}
    >
      <svg
        width={Math.round(size * 0.72)}
        height={Math.round(size * 0.72)}
        viewBox="0 0 24 24"
        fill="none"
      >
        <path
          d="M 16.4 4.4 A 8.6 8.6 0 1 0 20.5 11.4"
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="19.3" cy="6.8" r="2.1" fill={accentColor} />
        <circle cx="12" cy="12" r="2.1" fill={stroke} opacity="0.9" />
      </svg>
    </span>
  );
}

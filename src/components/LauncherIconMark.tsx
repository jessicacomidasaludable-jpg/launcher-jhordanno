import type { IconShape } from '../types/launcher';

interface LauncherIconMarkProps {
  shape?: IconShape;
  size?: number;
  showSafeZone?: boolean;
  className?: string;
}

const SHAPE_CLASSES: Record<IconShape, string> = {
  squircle: 'rounded-[30%]',
  circle: 'rounded-full',
  rounded: 'rounded-[22%]',
  teardrop: 'rounded-tl-[45%] rounded-tr-[45%] rounded-bl-[45%] rounded-br-[12%]',
};

export function LauncherIconMark({
  shape = 'squircle',
  size = 56,
  showSafeZone = false,
  className = '',
}: LauncherIconMarkProps) {
  return (
    <div
      style={{ width: size, height: size }}
      className={`relative overflow-hidden bg-[#0B1017] ring-1 ring-white/10 shadow-sm shrink-0 ${SHAPE_CLASSES[shape]} ${className}`}
      title="Launcher Jhordanno adaptive icon (108×108 viewport)"
    >
      <svg
        viewBox="0 0 108 108"
        width="100%"
        height="100%"
        aria-label="Launcher Jhordanno icon"
        className="block"
      >
        {showSafeZone && (
          <circle
            cx="54"
            cy="54"
            r="36"
            fill="none"
            stroke="#00E5FF"
            strokeOpacity="0.28"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
        )}
        {/* Safe inner frame bars */}
        <path
          fill="#00E5FF"
          d="M24,24h60v4h-60zM24,80h60v4h-60z"
        />
        {/* Stylized monospaced LJ */}
        <path
          fill="#FFFFFF"
          d="M30,38h7v24h14v6H30zM64,38h7v24c0,5.5 -3.5,9 -9,9h-5v-6h4.5c2.2,0 3.5,-1.2 3.5,-3.2z"
        />
        {/* Encryption indicator */}
        <path fill="#00E5FF" d="M74,30h4v4h-4z" />
      </svg>
    </div>
  );
}

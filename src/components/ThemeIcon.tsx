import type { ThemeId } from '../types/radio';
import { renderLibrarySvgIcon } from '../utils/svgIconLibrary';

interface ThemeIconProps {
  themeId: ThemeId;
  iconId?: string;
  className?: string;
  color?: string;
}

/**
 * Renders either a selected icon from the 1,000+ Soniclet SVG library (`iconId`)
 * or the station theme's classic 24x24 vector SVG icon.
 */
export function ThemeIcon({
  themeId,
  iconId,
  className = 'w-4 h-4',
  color = 'currentColor',
}: ThemeIconProps) {
  // Check 1,000+ procedural SVG library first
  if (iconId && iconId.startsWith('svg-')) {
    const librarySvg = renderLibrarySvgIcon(iconId, className, color);
    if (librarySvg) {
      return <>{librarySvg}</>;
    }
  }

  // Support explicit classic selection like `builtin:bus-driver`
  const resolvedKey = iconId?.startsWith('builtin:')
    ? iconId.slice('builtin:'.length)
    : themeId;

  switch (resolvedKey) {
    case 'deluxe-salon':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="6.5" cy="6.5" r="2.5" stroke={color} strokeWidth="1.75" />
          <circle cx="6.5" cy="17.5" r="2.5" stroke={color} strokeWidth="1.75" />
          <path
            d="M8.5 8.2L19.5 17.5M8.5 15.8L19.5 6.5"
            stroke={color}
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <circle cx="13.5" cy="12" r="1" fill={color} />
        </svg>
      );

    case 'bus-driver':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="4" width="16" height="14" rx="3" stroke={color} strokeWidth="1.75" />
          <path d="M4 11.5H20" stroke={color} strokeWidth="1.6" />
          <path d="M8.5 4V2.5M15.5 4V2.5" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="7.5" cy="14.75" r="1.1" fill={color} />
          <circle cx="16.5" cy="14.75" r="1.1" fill={color} />
          <path d="M7 18V20.5M17 18V20.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'bhojpuri-bangers':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <ellipse cx="12" cy="12" rx="7.5" ry="5.5" stroke={color} strokeWidth="1.75" />
          <ellipse cx="5.2" cy="12" rx="1.6" ry="4.8" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.5" />
          <ellipse cx="18.8" cy="12" rx="1.6" ry="4.8" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.5" />
          <path
            d="M8 7.5L10.5 16.5L13.5 7.5L16 16.5"
            stroke={color}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'bartan-time':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M5.5 11H16.5V16.5C16.5 18.16 15.16 19.5 13.5 19.5H8.5C6.84 19.5 5.5 18.16 5.5 16.5V11Z"
            stroke={color}
            strokeWidth="1.75"
          />
          <path d="M4.5 11H17.5" stroke={color} strokeWidth="1.75" strokeLinecap="round" />
          <path d="M16.5 12.5H20.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M11 8.5V11" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M9 5.5C9 4.5 10 4 10 3M13 5.5C13 4.5 14 4 14 3"
            stroke={color}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'raju-mistri':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M5 14.5C5 10.63 8.13 7.5 12 7.5C15.87 7.5 19 10.63 19 14.5"
            stroke={color}
            strokeWidth="1.75"
          />
          <path d="M12 5V8.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M3.5 14.5H20.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M7 18.5H17M9.5 18.5V16.5M14.5 18.5V16.5"
            stroke={color}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'papa-ke-gaane':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3.5" y="8" width="17" height="11.5" rx="2.5" stroke={color} strokeWidth="1.75" />
          <path d="M7.5 8L15.5 3.5" stroke={color} strokeWidth="1.75" strokeLinecap="round" />
          <circle cx="8.5" cy="14" r="2.4" stroke={color} strokeWidth="1.5" />
          <path d="M13.5 12H17.5M13.5 15H17.5" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case 'corporate-majdoor':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="5.5" width="16" height="10.5" rx="2" stroke={color} strokeWidth="1.75" />
          <path d="M2.5 18.5H21.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M8 9.5H13.5M8 12.5H16" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="2.2" fill={color} />
          <path
            d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.5 5.5a9.2 9.2 0 0 0 0 13M18.5 5.5a9.2 9.2 0 0 1 0 13"
            stroke={color}
            strokeWidth="1.65"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

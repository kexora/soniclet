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

  // Support explicit classic selection like `builtin:salon-and-chill`
  const resolvedKey = iconId?.startsWith('builtin:')
    ? iconId.slice('builtin:'.length)
    : themeId;

  switch (resolvedKey) {
    case 'salon-and-chill':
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

    case 'bus-and-safar':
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

    case 'truck-and-highway':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="2.5" y="6.5" width="12.5" height="9.5" rx="2" stroke={color} strokeWidth="1.7" />
          <path
            d="M15 9.5H19L21.5 12.5V16H15V9.5Z"
            stroke={color}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="7" cy="17.5" r="2" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.6" />
          <circle cx="18" cy="17.5" r="2" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.6" />
          <path d="M4.5 20.5H19.5" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeDasharray="3 2" />
        </svg>
      );

    case 'shaadi-and-baraat':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4 17.5H20L18.5 8L15 12L12 5.5L9 12L5.5 8L4 17.5Z"
            stroke={color}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M5.5 20H18.5" stroke={color} strokeWidth="1.75" strokeLinecap="round" />
          <circle cx="12" cy="4" r="1" fill={color} />
          <circle cx="5" cy="6.5" r="0.9" fill={color} />
          <circle cx="19" cy="6.5" r="0.9" fill={color} />
        </svg>
      );

    case 'party-and-dance':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="13" r="6.5" stroke={color} strokeWidth="1.75" />
          <path d="M12 6.5V3.5" stroke={color} strokeWidth="1.75" strokeLinecap="round" />
          <ellipse cx="12" cy="13" rx="2.8" ry="6.4" stroke={color} strokeWidth="1.35" />
          <path d="M5.8 13H18.2M6.8 9.8H17.2M6.8 16.2H17.2" stroke={color} strokeWidth="1.25" />
          <circle cx="4" cy="6" r="1" fill={color} />
          <circle cx="20" cy="6" r="1" fill={color} />
        </svg>
      );

    case 'heartbreak-and-dard':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 20.2C12 20.2 4 14.8 4 8.9C4 6.2 6.1 4.2 8.7 4.2C10.3 4.2 11.5 5 12 6C12.5 5 13.7 4.2 15.3 4.2C17.9 4.2 20 6.2 20 8.9C20 14.8 12 20.2 12 20.2Z"
            stroke={color}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M12.2 6.5L10.3 10.2L13.5 12.6L11.4 16.8"
            stroke={color}
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'pyaar-and-romance':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 20C12 20 4.2 14.7 4.2 9C4.2 6.4 6.2 4.4 8.7 4.4C10.2 4.4 11.4 5.2 12 6.3C12.6 5.2 13.8 4.4 15.3 4.4C17.8 4.4 19.8 6.4 19.8 9C19.8 14.7 12 20 12 20Z"
            fill={color}
            fillOpacity="0.22"
            stroke={color}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M8.2 8.6C8.6 7.6 9.4 7.1 10.3 7.1" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case '90s-and-purane-hits':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3" y="6.5" width="18" height="11.5" rx="2.5" stroke={color} strokeWidth="1.75" />
          <circle cx="8" cy="12" r="2" stroke={color} strokeWidth="1.5" />
          <circle cx="16" cy="12" r="2" stroke={color} strokeWidth="1.5" />
          <path d="M10 12H14M6.5 18L8 15.5H16L17.5 18" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'gym-and-josh':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M6.5 12H17.5" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
          <rect x="4" y="8" width="2.8" height="8" rx="1" stroke={color} strokeWidth="1.65" />
          <rect x="17.2" y="8" width="2.8" height="8" rx="1" stroke={color} strokeWidth="1.65" />
          <path d="M2 10V14M22 10V14" stroke={color} strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );

    case 'desi-and-bhojpuri-tadka':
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

import React from 'react';
import {
  Landmark,
  Castle,
  Mountain,
  Palmtree,
  Compass,
  MapPin,
} from 'lucide-react';

/**
 * Minimalist desert dromedary emblem (replaces raw camel emoji for Am Sa3eed).
 */
export const CamelEmblem = ({ className = 'w-5 h-5', style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path d="M3 15.5c.8-1 1.5-2.5 2.5-3.2 1-.7 1.7-.3 2.4-1.5.7-1.2 1.6-2.8 3.2-2.8 1.5 0 2.3 1.4 3.2 2.4.7.8 1.8.8 2.6-.1l1.1-1.6c.4-.6 1-.9 1.7-.9h1.3l-.4 1.6c-.2.7-.8 1.2-1.5 1.3l-.9.1-.8 2.7c-.2.8-.6 1.5-1.1 2l.7 4.5" />
    <path d="M15.8 15.5l-.4 4.5" />
    <path d="M8.5 15.2l-.7 4.8" />
    <path d="M6.2 14.8l.4 5.2" />
    <path d="M5.5 14.5c2.8.8 6.5.9 10.3.2" />
    <path d="M3 15.5l-.8 2.2" />
  </svg>
);

/**
 * Minimalist royal Egyptian winged scarab emblem (Heritage / Museum / Auth).
 */
export const ScarabEmblem = ({ className = 'w-5 h-5', style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <circle cx="12" cy="4.2" r="1.7" />
    <ellipse cx="12" cy="13.5" rx="3.4" ry="5.2" />
    <path d="M12 8.3v10.4" />
    <path d="M8.8 11.2h6.4" />
    <path d="M8.5 11.5L3 8.5l1.2 4.3 4.3 1.2" />
    <path d="M15.5 11.5L21 8.5l-1.2 4.3-4.3 1.2" />
    <path d="M9.6 17.2L7 20" />
    <path d="M14.4 17.2L17 20" />
  </svg>
);

/**
 * Minimalist desert pottery amphora emblem (Handicrafts / Balat / Marketplace).
 */
export const AmphoraEmblem = ({ className = 'w-5 h-5', style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path d="M9 3h6" />
    <path d="M10 3v2.5c0 .9-.7 1.7-1.6 2.2C6.5 8.8 5.5 11 5.8 13.6c.4 3.1 2.7 5.6 4.4 6.7.5.3 1.1.7 1.8.7s1.3-.4 1.8-.7c1.7-1.1 4-3.6 4.4-6.7.3-2.6-.7-4.8-2.6-5.9-.9-.5-1.6-1.3-1.6-2.2V3" />
    <path d="M8.6 7.5C6.5 6.8 5 7.9 5 9.6c0 1.2.8 2 1.8 2.4" />
    <path d="M15.4 7.5c2.1-.7 3.6.4 3.6 2.1 0 1.2-.8 2-1.8 2.4" />
    <path d="M6.4 13.5h11.2" />
  </svg>
);

/**
 * Minimalist Pharaonic lotus emblem (Eco-heritage / Luxury sand accent).
 */
export const LotusEmblem = ({ className = 'w-5 h-5', style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path d="M12 4c-2.5 3.4-3.2 7.2-1.8 11h3.6C15.2 11.2 14.5 7.4 12 4z" />
    <path d="M10.2 15C6.5 14.5 4.2 11.8 3.5 8.5c2.7.4 5 2 6.2 4.3" />
    <path d="M13.8 15c3.7-.5 6-3.2 6.7-6.5-2.7.4-5 2-6.2 4.3" />
    <path d="M5 19h14" />
    <path d="M8 15c1.2 2.2 2.6 3.5 4 4 1.4-.5 2.8-1.8 4-4" />
  </svg>
);

/**
 * Minimalist Royal Pharaonic Cartouche frame icon (Souvenir Studio).
 */
export const CartoucheEmblem = ({ className = 'w-5 h-5', style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <rect x="6.5" y="2.5" width="11" height="16.5" rx="5.5" />
    <path d="M4.5 21h15" />
    <path d="M9.5 8.5h5" />
    <path d="M12 6.5v6.5" />
    <circle cx="12" cy="15" r="1.1" />
  </svg>
);

/**
 * Uniform vector icon for any of the 6 New Valley oasis centers.
 */
export const OasisIcon = ({ oasisKey, className = 'w-4 h-4', style }) => {
  switch ((oasisKey || '').toLowerCase()) {
    case 'kharga':
      return <Landmark className={className} style={style} aria-hidden="true" />;
    case 'dakhla':
      return <Castle className={className} style={style} aria-hidden="true" />;
    case 'farafra':
      return <Mountain className={className} style={style} aria-hidden="true" />;
    case 'balat':
      return <AmphoraEmblem className={className} style={style} />;
    case 'baris':
      return <Palmtree className={className} style={style} aria-hidden="true" />;
    case 'gilf_kebir':
      return <Compass className={className} style={style} aria-hidden="true" />;
    default:
      return <MapPin className={className} style={style} aria-hidden="true" />;
  }
};

import React from 'react';
import type { TransitMode } from '../types/sotra';

interface SotraVehicleIconProps {
  mode: TransitMode;
  className?: string;
}

/**
 * Icône vectorielle professionnelle pour les bus SOTRA et bateaux-bus lagunaires.
 */
export const SotraVehicleIcon: React.FC<SotraVehicleIconProps> = ({
  mode,
  className = 'h-4 w-4',
}) => {
  if (mode === 'lagunaire') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M7 5.5C7 4.67 7.67 4 8.5 4H15.5C16.33 4 17 4.67 17 5.5V10H7V5.5Z"
          fill="currentColor"
        />
        <rect x="8.6" y="5.8" width="2.8" height="2.4" rx="0.6" fill="#ffffff" />
        <rect x="12.6" y="5.8" width="2.8" height="2.4" rx="0.6" fill="#ffffff" />
        <path
          d="M4 11.2C4 10.54 4.54 10 5.2 10H18.8C19.46 10 20 10.54 20 11.2L18.2 16.2C17.9 17.0 17.15 17.5 16.3 17.5H7.7C6.85 17.5 6.1 17.0 5.8 16.2L4 11.2Z"
          fill="currentColor"
        />
        <path
          d="M3.5 19.8C5.2 18.8 6.8 18.8 8.5 19.8C10.2 20.8 11.8 20.8 13.5 19.8C15.2 18.8 16.8 18.8 18.5 19.8L20.5 19.8"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="4" y="3" width="16" height="15" rx="3.5" fill="currentColor" />
      <path
        d="M2.5 7.5V10.5M21.5 7.5V10.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <rect x="8.5" y="4.6" width="7" height="1.4" rx="0.7" fill="#ffffff" opacity="0.9" />
      <rect x="6" y="7.2" width="12" height="5.3" rx="1.2" fill="#ffffff" />
      <circle cx="7.6" cy="15.2" r="1.15" fill="#ffffff" />
      <circle cx="16.4" cy="15.2" r="1.15" fill="#ffffff" />
      <rect x="10.2" y="14.7" width="3.6" height="1" rx="0.5" fill="#ffffff" opacity="0.75" />
      <rect x="6.2" y="18" width="2.8" height="2.8" rx="0.9" fill="currentColor" />
      <rect x="15" y="18" width="2.8" height="2.8" rx="0.9" fill="currentColor" />
    </svg>
  );
};

/**
 * Chaîne SVG brute pour les marqueurs Leaflet (mise à jour 60fps sans React overhead).
 */
export function getVehicleSvgMarkup(mode: TransitMode, size = 15): string {
  if (mode === 'lagunaire') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M7 5.5C7 4.67 7.67 4 8.5 4H15.5C16.33 4 17 4.67 17 5.5V10H7V5.5Z" fill="currentColor"/>
      <rect x="8.6" y="5.8" width="2.8" height="2.4" rx="0.6" fill="#ffffff"/>
      <rect x="12.6" y="5.8" width="2.8" height="2.4" rx="0.6" fill="#ffffff"/>
      <path d="M4 11.2C4 10.54 4.54 10 5.2 10H18.8C19.46 10 20 10.54 20 11.2L18.2 16.2C17.9 17.0 17.15 17.5 16.3 17.5H7.7C6.85 17.5 6.1 17.0 5.8 16.2L4 11.2Z" fill="currentColor"/>
      <path d="M3.5 19.8C5.2 18.8 6.8 18.8 8.5 19.8C10.2 20.8 11.8 20.8 13.5 19.8C15.2 18.8 16.8 18.8 18.5 19.8L20.5 19.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`;
  }

  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="4" y="3" width="16" height="15" rx="3.5" fill="currentColor"/>
    <path d="M2.5 7.5V10.5M21.5 7.5V10.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <rect x="8.5" y="4.6" width="7" height="1.4" rx="0.7" fill="#ffffff" opacity="0.9"/>
    <rect x="6" y="7.2" width="12" height="5.3" rx="1.2" fill="#ffffff"/>
    <circle cx="7.6" cy="15.2" r="1.15" fill="#ffffff"/>
    <circle cx="16.4" cy="15.2" r="1.15" fill="#ffffff"/>
    <rect x="10.2" y="14.7" width="3.6" height="1" rx="0.5" fill="#ffffff" opacity="0.75"/>
    <rect x="6.2" y="18" width="2.8" height="2.8" rx="0.9" fill="currentColor"/>
    <rect x="15" y="18" width="2.8" height="2.8" rx="0.9" fill="currentColor"/>
  </svg>`;
}

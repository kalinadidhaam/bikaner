import React from 'react';

interface BrandMarkProps {
  logoUrl?: string;
  size?: number;
  variant?: 'dark' | 'light' | 'royal';
  className?: string;
}

/**
 * Regal temple-inspired crest for Kali Nadi Dhaam Bikaner.
 * Renders custom uploaded admin logo when configured.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  logoUrl,
  size = 44,
  variant = 'dark',
  className = '',
}) => {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt="श्री काली नदी धाम बीकानेर"
        referrerPolicy="no-referrer"
        style={{ width: size, height: size }}
        className={`rounded-full object-cover border border-[#D6B36A] shrink-0 ${className}`}
      />
    );
  }

  const isLight = variant === 'light';
  const isRoyal = variant === 'royal';
  const fillBg = isLight ? '#FFFDF7' : isRoyal ? '#3A0A13' : '#351017';
  const strokeGold = isLight ? '#4B101B' : '#D6B36A';
  const innerGold = '#D6B36A';
  const centerPetal = isLight ? '#4B101B' : isRoyal ? '#F0D594' : '#FFFDF7';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="30" fill={fillBg} stroke={strokeGold} strokeWidth="1.8" />
      <circle cx="32" cy="32" r="24.5" stroke={innerGold} strokeWidth="0.8" strokeOpacity="0.7" />
      {/* Temple Shikhara crown line */}
      <path
        d="M22 46H42M25 42.5C27.5 39 29.5 32 32 25.5C34.5 32 36.5 39 39 42.5"
        stroke={innerGold}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Stylized royal lotus */}
      <path d="M32 45C27.2 44.3 21.8 40.8 19 35.5C23.5 36.2 27.3 38.6 32 45Z" fill={innerGold} fillOpacity="0.92" />
      <path d="M32 45C36.8 44.3 42.2 40.8 45 35.5C40.5 36.2 36.7 38.6 32 45Z" fill={innerGold} fillOpacity="0.92" />
      <path d="M32 45C28.8 40.2 28.4 33.4 32 28.2C35.6 33.4 35.2 40.2 32 45Z" fill={centerPetal} />
      {/* Sacred Kalash flame */}
      <path
        d="M32 12C35.2 16.5 37.2 20 37.2 23.2C37.2 26.2 34.9 28.4 32 28.4C29.1 28.4 26.8 26.2 26.8 23.2C26.8 20 28.8 16.5 32 12Z"
        fill={innerGold}
      />
      <path
        d="M32 17.5C33.5 19.7 34.4 21.4 34.4 23C34.4 24.4 33.3 25.5 32 25.5C30.7 25.5 29.6 24.4 29.6 23C29.6 21.4 30.5 19.7 32 17.5Z"
        fill={fillBg}
      />
      {/* Sacred dot */}
      <circle cx="32" cy="10" r="1.2" fill={innerGold} />
      {/* Pedestal hairline */}
      <line x1="20" y1="49" x2="44" y2="49" stroke={innerGold} strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  );
};

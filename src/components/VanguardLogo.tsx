import React, { useId, useState } from 'react';

interface VanguardLogoProps {
  size?: number;
  className?: string;
  showBackground?: boolean;
}

export const VanguardLogo: React.FC<VanguardLogoProps> = ({
  size = 48,
  className = '',
  showBackground = true,
}) => {
  const [imgError, setImgError] = useState(false);
  const uid = useId().replace(/:/g, '');
  const bgId = `vanguard-bg-${uid}`;
  const goldId = `vanguard-gold-${uid}`;
  const crimsonId = `vanguard-crimson-${uid}`;

  if (!imgError) {
    return (
      <img
        src={`${import.meta.env.BASE_URL}assets/aistudio/1797278009374_2c02334d.jpg`}
        alt="Vanguard Ops Logo"
        width={size}
        height={size}
        onError={() => setImgError(true)}
        className={`object-cover select-none ${
          showBackground ? 'rounded-xl bg-[#0a0d14]' : 'rounded-lg'
        } ${className}`}
        draggable={false}
      />
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      className={className}
      aria-label="Vanguard Ops Logo"
      role="img"
    >
      <defs>
        <radialGradient id={bgId} cx="50%" cy="42%" r="60%">
          <stop offset="0%" stopColor="#171d29" />
          <stop offset="65%" stopColor="#0a0d14" />
          <stop offset="100%" stopColor="#06070a" />
        </radialGradient>
        <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id={crimsonId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#b91c1c" />
        </linearGradient>
      </defs>

      {showBackground && (
        <rect width="512" height="512" rx="96" fill={`url(#${bgId})`} />
      )}

      {/* Outer gold hexagon */}
      <polygon
        points="256,42 438,147 438,365 256,470 74,365 74,147"
        fill="#0d121c"
        stroke={`url(#${goldId})`}
        strokeWidth="18"
        strokeLinejoin="round"
      />

      {/* Crimson segmented targeting ring */}
      <circle
        cx="256"
        cy="256"
        r="116"
        fill="none"
        stroke={`url(#${crimsonId})`}
        strokeWidth="8"
        strokeDasharray="66 25"
        strokeDashoffset="18"
      />

      {/* Four notched crimson-outlined gold crosshair arms */}
      <line x1="256" y1="92" x2="256" y2="162" stroke="#dc2626" strokeWidth="14" strokeLinecap="square" />
      <line x1="256" y1="94" x2="256" y2="160" stroke="#fbbf24" strokeWidth="6" />
      <line x1="242" y1="112" x2="270" y2="112" stroke="#dc2626" strokeWidth="5" />
      <line x1="242" y1="126" x2="270" y2="126" stroke="#dc2626" strokeWidth="5" />

      <line x1="256" y1="350" x2="256" y2="420" stroke="#dc2626" strokeWidth="14" strokeLinecap="square" />
      <line x1="256" y1="352" x2="256" y2="418" stroke="#fbbf24" strokeWidth="6" />
      <line x1="242" y1="386" x2="270" y2="386" stroke="#dc2626" strokeWidth="5" />
      <line x1="242" y1="400" x2="270" y2="400" stroke="#dc2626" strokeWidth="5" />

      <line x1="92" y1="256" x2="162" y2="256" stroke="#dc2626" strokeWidth="14" strokeLinecap="square" />
      <line x1="94" y1="256" x2="160" y2="256" stroke="#fbbf24" strokeWidth="6" />
      <line x1="112" y1="242" x2="112" y2="270" stroke="#dc2626" strokeWidth="5" />
      <line x1="126" y1="242" x2="126" y2="270" stroke="#dc2626" strokeWidth="5" />

      <line x1="350" y1="256" x2="420" y2="256" stroke="#dc2626" strokeWidth="14" strokeLinecap="square" />
      <line x1="352" y1="256" x2="418" y2="256" stroke="#fbbf24" strokeWidth="6" />
      <line x1="386" y1="242" x2="386" y2="270" stroke="#dc2626" strokeWidth="5" />
      <line x1="400" y1="242" x2="400" y2="270" stroke="#dc2626" strokeWidth="5" />

      {/* Center gold V emblem */}
      <polygon
        points="142,168 206,168 256,306 306,168 370,168 282,360 230,360"
        fill={`url(#${goldId})`}
      />

      {/* Center crimson-gold bullseye reticle */}
      <circle cx="256" cy="236" r="19" fill="none" stroke="#dc2626" strokeWidth="5" />
      <circle cx="256" cy="236" r="13" fill="none" stroke="#fbbf24" strokeWidth="4" />
      <circle cx="256" cy="236" r="5" fill="#dc2626" />
    </svg>
  );
};

import React from 'react';

interface VeyoraLogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'dark' | 'light';
}

export const VeyoraLogo: React.FC<VeyoraLogoProps> = ({
  size = 'md',
  variant = 'dark',
}) => {
  const iconSize =
    size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-9 w-9' : 'h-8 w-8';
  const textSize =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';
  const textColor = variant === 'light' ? 'text-white' : 'text-zinc-950';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        className={`${iconSize} shrink-0`}
        aria-hidden="true"
      >
        <rect
          width="40"
          height="40"
          rx="10"
          fill={variant === 'light' ? '#FFFFFF' : '#09090B'}
        />
        <path
          d="M10 11L18 30H22L30 11H25.2L20 24.2L14.8 11H10Z"
          fill={variant === 'light' ? '#09090B' : '#FFFFFF'}
        />
        <path d="M20 24.2L22 30H18L20 24.2Z" fill="#7C3AED" />
        <circle cx="29.5" cy="11" r="2.2" fill="#8B5CF6" />
      </svg>
      <span
        className={`font-display ${textSize} font-bold tracking-[0.06em] ${textColor}`}
      >
        VEY<span className="text-violet-700">O</span>RA
      </span>
    </span>
  );
};

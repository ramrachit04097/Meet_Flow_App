import React from 'react';

interface MeetFlowLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  darkText?: boolean;
}

export const MeetFlowLogo: React.FC<MeetFlowLogoProps> = ({
  size = 'md',
  showText = true,
  darkText = false,
}) => {
  const iconSize = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className="flex items-center gap-2.5 select-none shrink-0">
      <div
        className={`${iconSize} rounded-full bg-white flex items-center justify-center shadow-md shrink-0`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 40 40" className="w-7 h-7" fill="none">
          <circle cx="20" cy="20" r="16" fill="#F3EEFF" />
          <path
            d="M11 24.5V15.5C11 14.4 11.9 13.5 13 13.5H14.4C15.1 13.5 15.7 13.9 16.1 14.5L20 21L23.9 14.5C24.3 13.9 24.9 13.5 25.6 13.5H27C28.1 13.5 29 14.4 29 15.5V24.5"
            stroke="#4B19B8"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M25.5 25.5L29 22L25.5 18.5"
            stroke="#20C55E"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {showText && (
        <span
          className={`font-display font-bold tracking-tight whitespace-nowrap ${textSize} ${
            darkText ? 'text-[#21113F]' : 'text-white'
          }`}
        >
          MeetFlow
        </span>
      )}
    </div>
  );
};

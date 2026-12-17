import React from 'react';

interface CropLogoProps {
  className?: string;
}

export const CropLogo: React.FC<CropLogoProps> = ({ className = 'w-8 h-8' }) => {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] shrink-0 ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-5 h-5"
      >
        <path d="M12 21V9" />
        <path d="M12 13c-3.5 0-6-2.2-6-5.5 3.3 0 5.5 2.2 6 5.5Z" fill="currentColor" fillOpacity="0.18" />
        <path d="M12 10c3.5 0 6-2.2 6-5.5-3.3 0-5.5 2.2-6 5.5Z" fill="currentColor" fillOpacity="0.18" />
        <path d="M12 9c0-2.8-1.4-4.8-3.5-5.5" />
        <path d="M12 9c0-2.8 1.4-4.8 3.5-5.5" />
        <path d="M8 21h8" />
      </svg>
    </span>
  );
};

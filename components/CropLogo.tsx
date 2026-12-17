import React, { useState } from 'react';

interface CropLogoProps {
  className?: string;
}

export const CropLogo: React.FC<CropLogoProps> = ({ className = 'w-9 h-9' }) => {
  const [imgError, setImgError] = useState(false);

  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg overflow-hidden border border-slate-200 bg-[#F6F3EC] shrink-0 shadow-2xs ${className}`}
    >
      {!imgError ? (
        <img
          src="/brand-icon.jpg"
          alt="Local Farmer Market Information System"
          width={36}
          height={36}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover scale-[1.08]"
        />
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-5 h-5 text-[#15803D]"
          aria-hidden="true"
        >
          <path d="M12 21V9" />
          <path d="M12 13c-3.5 0-6-2.2-6-5.5 3.3 0 5.5 2.2 6 5.5Z" fill="currentColor" fillOpacity="0.18" />
          <path d="M12 10c3.5 0 6-2.2 6-5.5-3.3 0-5.5 2.2-6 5.5Z" fill="currentColor" fillOpacity="0.18" />
          <path d="M8 21h8" />
        </svg>
      )}
    </span>
  );
};

import { useState } from 'react';
import { Coffee } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#ECECE7] to-[#DFDFD8] text-[#5C5C57] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Coffee className="w-7 h-7 stroke-[1.5] text-[#1E4D3B]/70" />
        {fallbackLabel && (
          <span className="text-xs font-medium tracking-wide text-[#5C5C57] px-3 text-center">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

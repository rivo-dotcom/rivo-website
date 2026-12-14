import { useState } from 'react';
import { RIVO_LOGO_IMAGE } from '../data/defaultCatalog';

interface ProductVisualProps {
  imageUrl: string;
  visualKey?: string;
  title: string;
  category?: string;
  className?: string;
}

export function ProductVisual({
  imageUrl,
  title,
  category = 'RIVO',
  className = '',
}: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      <div className={`relative h-full w-full overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={imageUrl}
          alt={title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center bg-slate-100 p-5 text-center ${className}`}
    >
      <img
        src={RIVO_LOGO_IMAGE}
        alt="RIVO"
        referrerPolicy="no-referrer"
        className="h-10 w-10 rounded-lg border border-slate-200 object-cover opacity-90"
      />
      <span className="mt-2 font-mono text-[10px] tracking-widest text-sky-700 uppercase">
        {category}
      </span>
      <span className="mt-1 line-clamp-2 max-w-[200px] font-display text-xs font-bold text-slate-900">
        {title}
      </span>
    </div>
  );
}

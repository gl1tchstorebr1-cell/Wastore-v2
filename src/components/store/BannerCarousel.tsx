import React, { useEffect, useState } from 'react';
import { useAppContext } from '@/store';

export const BannerCarousel: React.FC = () => {
  const { getActiveBanners } = useAppContext();
  const banners = getActiveBanners();
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const t = setInterval(() => setIdx(i => (i + 1) % banners.length), 5000);
    return () => clearInterval(t);
  }, [banners.length]);

  if (banners.length === 0) return null;
  const current = banners[idx % banners.length];

  const content = (
    <div className="relative h-32 md:h-44 rounded-2xl overflow-hidden shadow-lg">
      <img src={current.imageUrl} alt={current.title} className="w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
      <div className="absolute bottom-3 left-4 text-white">
        <p className="font-black text-lg drop-shadow">{current.title}</p>
      </div>
      {banners.length > 1 && (
        <div className="absolute bottom-3 right-4 flex gap-1">
          {banners.map((_, i) => (
            <span
              key={i}
              className={`w-2 h-2 rounded-full ${i === idx ? 'bg-white' : 'bg-white/40'}`}
            />
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="container mx-auto px-4 pt-4">
      {current.link ? (
        <a href={current.link} target="_blank" rel="noopener noreferrer">{content}</a>
      ) : content}
    </div>
  );
};

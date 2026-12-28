import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GALLERY_CATEGORIES } from '../data/defaults';
import type { GalleryCategory } from '../types';

export const GalleryPage: React.FC = () => {
  const { lang, gallery } = useApp();
  const isHi = lang === 'hi';

  const [selectedCategory, setSelectedCategory] = useState<GalleryCategory | 'all'>('all');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const filtered =
    selectedCategory === 'all'
      ? gallery
      : gallery.filter((item) => item.category === selectedCategory);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % filtered.length));
      }
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + filtered.length) % filtered.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, filtered.length]);

  const activeItem = activeIndex !== null ? filtered[activeIndex] : null;

  return (
    <div className="bg-[#FFFDF7] min-h-[75vh]">
      {/* Luxury Deep Burgundy Header */}
      <section className="relative bg-[#351017] text-[#FFFDF7] py-16 sm:py-22 border-b border-[#D6B36A]/45 overflow-hidden">
        <div className="pointer-events-none hidden sm:block absolute inset-4 border border-[#D6B36A]/20" aria-hidden="true" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D6B36A]">
            {isHi ? 'श्री काली नदी धाम बीकानेर' : 'Kali Nadi Dhaam Bikaner'}
          </p>
          <h1 className="mt-3 font-display text-3xl sm:text-5xl font-bold">
            {isHi ? 'पावन फोटो गैलरी' : 'Photo Gallery'}
          </h1>
          <div className="mt-4 gold-ornament max-w-xs mx-auto">
            <span className="w-2 h-2 rotate-45 bg-[#D6B36A] shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-4 text-sm sm:text-base text-[#F4EBDD]/85 max-w-2xl mx-auto leading-relaxed">
            {isHi
              ? 'सामूहिक विवाह समारोह, धार्मिक आयोजन, माता रानी के दर्शन, सेवा कार्य एवं सामाजिक कार्यक्रमों की पावन स्मृतियां।'
              : 'Photographs from our Samuhik Vivah ceremonies, daily darshan, religious gatherings, Annadaan seva, and community programs.'}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {/* Refined Category Filter Bar */}
        <div className="flex flex-wrap justify-center gap-2.5 pb-8 border-b border-[#E3D6C3]" role="tablist">
          {GALLERY_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setActiveIndex(null);
                }}
                className={`px-5 py-2.5 text-xs sm:text-sm font-medium rounded-md transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-[#581C24] text-[#FFFDF7] border-[#581C24] shadow-sm'
                    : 'bg-[#FFFDF7] text-[#351017] border-[#E3D6C3] hover:border-[#D6B36A] hover:bg-[#F4EBDD]/60'
                }`}
              >
                {isHi ? cat.labelHi : cat.labelEn}
              </button>
            );
          })}
        </div>

        {/* Asymmetrical Editorial Grid */}
        {filtered.length === 0 ? (
          <div className="py-24 text-center text-[#6A5255]">
            {isHi
              ? 'इस श्रेणी में अभी कोई फोटो उपलब्ध नहीं है।'
              : 'No photographs available in this category yet.'}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-fr">
            {filtered.map((item, idx) => {
              const catMeta = GALLERY_CATEGORIES.find((c) => c.id === item.category);
              const isHeroTile = idx === 0 && filtered.length >= 4;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`group relative text-left bg-[#351017] border border-[#E3D6C3] hover:border-[#D6B36A] rounded-xl overflow-hidden transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D6B36A] ${
                    isHeroTile ? 'md:col-span-2 md:row-span-2 min-h-[340px]' : 'aspect-[4/3]'
                  }`}
                >
                  <img
                    src={item.imageUrl}
                    alt={isHi ? item.titleHi : item.titleEn}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#351017]/90 via-[#351017]/15 to-transparent opacity-90 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-[#351017]/70 border border-[#D6B36A]/50 text-[#D6B36A] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Maximize2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="absolute bottom-0 inset-x-0 p-5">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#D6B36A] font-medium">
                      {catMeta ? (isHi ? catMeta.labelHi : catMeta.labelEn) : item.category}
                    </p>
                    <h2 className="mt-1 font-display text-lg sm:text-xl font-semibold text-[#FFFDF7] line-clamp-1">
                      {isHi ? item.titleHi : item.titleEn}
                    </h2>
                    {(item.captionHi || item.captionEn) && (
                      <p className="mt-1 text-xs text-[#F4EBDD]/80 line-clamp-2 leading-relaxed">
                        {isHi ? item.captionHi : item.captionEn}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Full-Screen Luxury Lightbox Viewer */}
      {activeItem && activeIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#1C070B]/95 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveIndex(null)}
        >
          <button
            type="button"
            onClick={() => setActiveIndex(null)}
            className="absolute top-5 right-5 w-11 h-11 rounded-full bg-[#351017]/80 border border-[#D6B36A]/50 hover:bg-[#D6B36A] hover:text-[#351017] text-[#FFFDF7] flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          {filtered.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIndex((activeIndex - 1 + filtered.length) % filtered.length);
                }}
                className="absolute left-3 sm:left-6 w-11 h-11 rounded-full bg-[#351017]/80 border border-[#D6B36A]/50 hover:bg-[#D6B36A] hover:text-[#351017] text-[#FFFDF7] flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Previous"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIndex((activeIndex + 1) % filtered.length);
                }}
                className="absolute right-3 sm:right-6 w-11 h-11 rounded-full bg-[#351017]/80 border border-[#D6B36A]/50 hover:bg-[#D6B36A] hover:text-[#351017] text-[#FFFDF7] flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Next"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            className="max-w-5xl w-full flex flex-col items-center animate-gentle-fade"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activeItem.imageUrl}
              alt={isHi ? activeItem.titleHi : activeItem.titleEn}
              referrerPolicy="no-referrer"
              className="max-h-[75vh] w-auto max-w-full object-contain rounded-lg border border-[#D6B36A]/35 shadow-2xl"
            />
            <div className="mt-5 text-center max-w-2xl px-4">
              <h3 className="font-display text-xl sm:text-2xl text-[#FFFDF7]">
                {isHi ? activeItem.titleHi : activeItem.titleEn}
              </h3>
              {(activeItem.captionHi || activeItem.captionEn) && (
                <p className="mt-1.5 text-sm text-[#F4EBDD]/85 leading-relaxed">
                  {isHi ? activeItem.captionHi : activeItem.captionEn}
                </p>
              )}
              <p className="mt-2.5 text-xs text-[#D6B36A] tabular-nums tracking-widest">
                {activeIndex + 1} / {filtered.length}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

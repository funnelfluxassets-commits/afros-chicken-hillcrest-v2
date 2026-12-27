import React, { useRef, useEffect } from 'react';
import { CATEGORIES, MENU_ITEMS } from '../data/menuData';
import { CategoryId } from '../types';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getCdnThumbnailUrl } from '../utils/cdn';

interface CategoryNavProps {
  activeCategory: CategoryId | 'all';
  onSelectCategory: (id: CategoryId | 'all') => void;
}

const getCategoryThumb = (catId: CategoryId): string | undefined => {
  const match = MENU_ITEMS.find((m) => m.categoryId === catId && m.image);
  return match?.image;
};

export const CategoryNav: React.FC<CategoryNavProps> = ({ activeCategory, onSelectCategory }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const offset = direction === 'left' ? -260 : 260;
      scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  const handleSelect = (id: CategoryId | 'all', el?: HTMLElement) => {
    onSelectCategory(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  };

  useEffect(() => {
    if (scrollRef.current && activeCategory) {
      const activeBtn = scrollRef.current.querySelector<HTMLElement>('[data-active="true"]');
      if (activeBtn) {
        activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }
  }, [activeCategory]);

  return (
    <div className="sticky top-[94px] sm:top-[106px] z-30 bg-white border-b-2 border-black py-3">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 flex items-center gap-2 sm:gap-3">
        {/* Left Scroll Button */}
        <button
          type="button"
          onClick={() => scroll('left')}
          className="flex shrink-0 w-9 h-9 rounded-[6px] bg-white border-2 border-black hover:bg-[#FFFF00] text-black items-center justify-center active:scale-95 transition-colors cursor-pointer"
          aria-label="Scroll categories left"
        >
          <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
        </button>

        {/* Scrollable Circular Food-Photo Category Carousel (matching afroschicken.co.za /menu) */}
        <div
          ref={scrollRef}
          className="flex-1 min-w-0 flex items-center gap-3 sm:gap-4 overflow-x-auto no-scrollbar scroll-smooth py-0.5"
        >
          {/* ALL ITEMS */}
          <button
            type="button"
            data-active={activeCategory === 'all' ? 'true' : 'false'}
            onClick={(e) => handleSelect('all', e.currentTarget)}
            className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
          >
            <div
              className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center font-black-grotesque text-xs uppercase transition-all ${
                activeCategory === 'all'
                  ? 'bg-[#FFFF00] text-black ring-2 ring-black ring-offset-2'
                  : 'bg-[#F3F4F4] text-black border border-black/20 group-hover:border-black'
              }`}
            >
              ALL
            </div>
            <span
              className={`font-black-grotesque text-[10px] sm:text-[11px] uppercase tracking-wider whitespace-nowrap ${
                activeCategory === 'all' ? 'text-black underline decoration-2 underline-offset-4' : 'text-zinc-600'
              }`}
            >
              All Menu
            </span>
          </button>

          {CATEGORIES.map((cat) => {
            const isSelected = activeCategory === cat.id || (activeCategory === 'quick_bites' && cat.id === 'pops');
            const thumb = getCategoryThumb(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                data-active={isSelected ? 'true' : 'false'}
                onClick={(e) => handleSelect(cat.id, e.currentTarget)}
                className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
              >
                <div
                  className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden bg-[#E3E3E3] flex items-center justify-center transition-all ${
                    isSelected
                      ? 'ring-3 ring-[#FFFF00] outline outline-2 outline-black'
                      : 'border border-black/20 group-hover:border-black'
                  }`}
                >
                  {thumb ? (
                    <img
                      src={getCdnThumbnailUrl(thumb)}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = thumb;
                      }}
                      alt={cat.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <span className="text-lg">{cat.icon}</span>
                  )}
                </div>
                <span
                  className={`font-black-grotesque text-[10px] sm:text-[11px] uppercase tracking-wider whitespace-nowrap ${
                    isSelected ? 'text-black underline decoration-2 underline-offset-4' : 'text-zinc-600 group-hover:text-black'
                  }`}
                >
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Scroll Button */}
        <button
          type="button"
          onClick={() => scroll('right')}
          className="flex shrink-0 w-9 h-9 rounded-[6px] bg-white border-2 border-black hover:bg-[#FFFF00] text-black items-center justify-center active:scale-95 transition-colors cursor-pointer"
          aria-label="Scroll categories right"
        >
          <ChevronRight className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
};

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { CATEGORIES, MENU_ITEMS } from '../data/menuData';
import { CategoryId } from '../types';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CategoryNavProps {
  activeCategory: CategoryId | 'all';
  onSelectCategory: (id: CategoryId | 'all') => void;
}

const OFFICIAL_CATEGORY_THUMBS: Partial<Record<CategoryId, string>> = {
  breakfast: '/assets/afros/official/images/products/bacon-and-egg-roll.jpg',
  flamed: '/assets/afros/official/images/products/half-chicken-and-chips.jpg',
  strips: '/assets/afros/official/images/products/strips-and-side-regular.jpg',
  burgers: '/assets/afros/official/images/products/burger-and-chips.jpg',
  wraps: '/assets/afros/official/images/products/wrap-and-chips.jpg',
  salads: '/assets/afros/official/images/products/chicken-salad.jpg',
  pops: '/assets/afros/official/images/products/pops-large.jpg',
  schnitzel: '/assets/afros/official/images/products/single-schnitzel-and-side.jpg',
  quick_bites: '/assets/afros/official/images/products/loaded-chips.jpg',
  tjips_drinks: '/assets/afros/official/images/products/loaded-chips.jpg',
};

const getCategoryThumb = (catId: CategoryId): string | undefined => {
  if (OFFICIAL_CATEGORY_THUMBS[catId]) {
    return OFFICIAL_CATEGORY_THUMBS[catId];
  }
  const match = MENU_ITEMS.find((m) => m.categoryId === catId && m.image);
  return match?.image;
};

export const CategoryNav: React.FC<CategoryNavProps> = ({ activeCategory, onSelectCategory }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [fitsAll, setFitsAll] = useState(true);

  const checkOverflow = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const overflow = el.scrollWidth - el.clientWidth > 4;
    setFitsAll(!overflow);
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    checkOverflow();
    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [checkOverflow]);

  // Lightweight scroll-spy to highlight whichever category section is currently in view
  useEffect(() => {
    const handleScroll = () => {
      const offset = 280; // sticky navbar + overhanging logo clearance + sticky category bar
      let currentId: CategoryId = CATEGORIES[0]?.id || 'breakfast';
      for (const cat of CATEGORIES) {
        const section = document.getElementById(`cat-${cat.id}`);
        if (!section) continue;
        const rect = section.getBoundingClientRect();
        if (rect.top <= offset) {
          currentId = cat.id;
        }
      }
      onSelectCategory(currentId);
    };

    // Only attach passive scroll spy; clicking a tab will also immediately set activeCategory
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        handleScroll();
        ticking = false;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [onSelectCategory]);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const offset = direction === 'left' ? -280 : 280;
      scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  const handleSelect = (id: CategoryId, el?: HTMLElement) => {
    onSelectCategory(id);
    if (el && !fitsAll) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    const targetSection = document.getElementById(`cat-${id}`);
    if (targetSection) {
      const navOffset = window.innerWidth >= 768 ? 252 : 212;
      const top = targetSection.getBoundingClientRect().top + window.scrollY - navOffset;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (scrollRef.current && activeCategory && !fitsAll) {
      const activeBtn = scrollRef.current.querySelector<HTMLElement>('[data-active="true"]');
      if (activeBtn) {
        activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }
  }, [activeCategory, fitsAll]);

  const effectiveActive: CategoryId =
    activeCategory === 'all'
      ? CATEGORIES[0]?.id || 'breakfast'
      : activeCategory;

  return (
    <div className="sticky top-[64px] md:top-[80px] z-30 bg-white border-b-2 border-black pt-[26px] md:pt-[48px] px-[20px] md:px-[40px] xl:px-[64px]">
      <div className="w-full flex items-center gap-[8px] md:gap-[16px]">
        {/* Left Scroll Arrow — hidden when all icons fit comfortably across desktop */}
        {!fitsAll && (
          <button
            type="button"
            disabled={!canScrollLeft}
            onClick={() => scroll('left')}
            className="flex shrink-0 w-[32px] h-[32px] md:w-[40px] md:h-[40px] rounded-[6px] bg-black text-[#FFFF00] items-center justify-center transition-opacity cursor-pointer disabled:opacity-20 disabled:cursor-default"
            aria-label="Scroll categories left"
          >
            <ChevronLeft className="w-[18px] h-[18px] stroke-[2.5]" />
          </button>
        )}

        {/* Evenly-spaced Circular Food-Photo Category Track (Exact .cats__track & .cat) */}
        <div
          ref={scrollRef}
          onScroll={checkOverflow}
          className="flex-1 min-w-0 flex items-center justify-between gap-[20px] xl:gap-[32px] overflow-x-auto no-scrollbar scroll-smooth"
        >
          {CATEGORIES.map((cat) => {
            const isSelected = effectiveActive === cat.id;
            const thumb = getCategoryThumb(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                data-active={isSelected ? 'true' : 'false'}
                onClick={(e) => handleSelect(cat.id, e.currentTarget)}
                className={`group flex-none grid justify-items-center gap-[10px] py-[14px] px-[8px] whitespace-nowrap cursor-pointer transition-colors duration-300 focus:outline-none ${
                  isSelected ? 'text-black' : 'text-[#4D4D4D] hover:text-black'
                }`}
              >
                <div
                  className={`w-[60px] h-[60px] md:w-[76px] md:h-[76px] rounded-full overflow-hidden bg-[#E3E3E3] transition-all duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-[4px] group-hover:-rotate-[4deg] ${
                    isSelected
                      ? 'border-[5px] border-[#FFFF00] outline outline-2 outline-black'
                      : 'border-0 border-[#FFFF00]'
                  }`}
                >
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={cat.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <span className="w-full h-full grid place-items-center text-xl">{cat.icon}</span>
                  )}
                </div>
                <span className="text-[11px] md:text-[13px] font-bold uppercase tracking-[0.1em] leading-none">
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Scroll Arrow — hidden when all icons fit comfortably across desktop */}
        {!fitsAll && (
          <button
            type="button"
            disabled={!canScrollRight}
            onClick={() => scroll('right')}
            className="flex shrink-0 w-[32px] h-[32px] md:w-[40px] md:h-[40px] rounded-[6px] bg-black text-[#FFFF00] items-center justify-center transition-opacity cursor-pointer disabled:opacity-20 disabled:cursor-default"
            aria-label="Scroll categories right"
          >
            <ChevronRight className="w-[18px] h-[18px] stroke-[2.5]" />
          </button>
        )}
      </div>
    </div>
  );
};

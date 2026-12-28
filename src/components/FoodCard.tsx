import React from 'react';
import { MenuItem } from '../types';
import { ArrowRight } from 'lucide-react';
import { getCdnThumbnailUrl } from '../utils/cdn';

interface FoodCardProps {
  item: MenuItem;
  onSelect: (item: MenuItem) => void;
  isOutOfStock?: boolean;
}

export const FoodCard: React.FC<FoodCardProps> = ({ item, onSelect, isOutOfStock }) => {
  return (
    <article
      onClick={() => onSelect(item)}
      className="group flex flex-col items-center text-center gap-[8px] cursor-pointer"
    >
      {/* Square #E3E3E3 Studio Product Photo Backdrop (Exact .prod__media) */}
      <div className="relative aspect-square w-full overflow-hidden rounded-[6px] bg-[#E3E3E3] mb-[8px] transition-all duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-[6px] group-hover:shadow-[0_18px_36px_rgba(0,0,0,0.16)]">
        {item.image ? (
          <img
            src={getCdnThumbnailUrl(item.image)}
            alt={item.name}
            className="w-full h-full object-cover object-center transition-transform duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06] group-hover:-rotate-[1.5deg]"
            loading="lazy"
            decoding="async"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              if (item.image && target.src !== item.image) {
                target.src = item.image;
              } else {
                target.src = '/assets/afros/official/images/products/burger-and-chips.jpg';
              }
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#E3E3E3] text-zinc-500 p-4 text-center">
            <span className="text-4xl mb-1">🍗</span>
            <span className="text-xs font-black uppercase">Afro&apos;s Hillcrest</span>
          </div>
        )}

        {isOutOfStock && (
          <div className="absolute inset-0 bg-black/55 flex items-center justify-center z-10">
            <span className="px-3 py-1 bg-[#FFFF00] text-black border-2 border-black font-black-grotesque text-xs uppercase tracking-widest">
              SOLD OUT
            </span>
          </div>
        )}
      </div>

      {/* Centered Bold Title with Official Yellow Marker Swipe on Hover (Exact .prod__name) */}
      <h3 className="font-black-grotesque text-[16px] sm:text-[18px] xl:text-[20px] font-black uppercase leading-[1.1] tracking-[0.04em] text-black mt-[4px] transition-transform duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-[6px] [text-wrap:balance]">
        <span className="px-[4px] bg-[linear-gradient(#FFFF00,#FFFF00)] bg-no-repeat [background-position:left_62%] [background-size:0%_55%] group-hover:[background-size:100%_55%] transition-[background-size] duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)]">
          {item.name}
        </span>
      </h3>

      {/* Centered Regular-Weight Short Caption (Exact .prod__desc — full Hillcrest details live inside SEE DETAILS drawer) */}
      {item.subtitle && (
        <p className="text-[13px] sm:text-[14px] xl:text-[15px] font-normal text-[#4D4D4D] leading-[1.35] max-w-[30ch] transition-transform duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-[6px]">
          {item.subtitle}
        </p>
      )}

      {/* Centered Bold Price (Exact .prod__meta) */}
      <div className="font-black-grotesque text-[16px] sm:text-[18px] font-black tracking-[0.08em] text-black mb-[8px] transition-transform duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-[6px]">
        R{item.price % 1 === 0 ? item.price.toFixed(0) : item.price.toFixed(2)}
      </div>

      {/* Centered Black -> Yellow CTA Pill (Exact .prod__cta) */}
      <button
        type="button"
        className={`mt-auto inline-flex items-center justify-center gap-[8px] h-[40px] px-[20px] sm:px-[24px] rounded-[6px] text-[11px] sm:text-[12px] font-bold uppercase tracking-[0.2em] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-[6px] cursor-pointer ${
          isOutOfStock
            ? 'bg-zinc-200 text-zinc-500'
            : 'bg-black text-[#FFFF00] group-hover:bg-[#FFFF00] group-hover:text-black'
        }`}
      >
        <span>{isOutOfStock ? 'SOLD OUT' : 'SEE DETAILS'}</span>
        {!isOutOfStock && (
          <ArrowRight className="w-[16px] h-[16px] stroke-[2.2] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[4px]" />
        )}
      </button>
    </article>
  );
};

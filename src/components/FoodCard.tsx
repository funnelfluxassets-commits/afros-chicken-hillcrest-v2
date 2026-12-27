import React from 'react';
import { MenuItem } from '../types';
import { ArrowRight } from 'lucide-react';
import { FLAVOURS } from '../data/menuData';
import { getCdnThumbnailUrl } from '../utils/cdn';

interface FoodCardProps {
  item: MenuItem;
  onSelect: (item: MenuItem) => void;
  isOutOfStock?: boolean;
}

export const FoodCard: React.FC<FoodCardProps> = ({ item, onSelect, isOutOfStock }) => {
  return (
    <div
      onClick={() => onSelect(item)}
      className="group relative rounded-[6px] bg-white border-2 border-black/15 hover:border-black transition-colors duration-200 overflow-hidden flex flex-col justify-between cursor-pointer"
    >
      <div>
        {/* Square #E3E3E3 Studio Product Photo Backdrop (matching afroschicken.co.za /menu) */}
        <div className="relative aspect-square w-full overflow-hidden bg-[#E3E3E3]">
          {item.image ? (
            <img
              src={getCdnThumbnailUrl(item.image)}
              alt={item.name}
              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
              decoding="async"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                if (item.image && target.src !== item.image) {
                  target.src = item.image;
                } else {
                  target.src = '/assets/afros/images/afros-burger.jpg';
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

          {item.badge && !isOutOfStock && (
            <div className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-[#FFFF00] text-black border border-black text-[10px] font-black-grotesque uppercase tracking-wider">
              {item.badge}
            </div>
          )}

          {item.includesSide && (
            <div className="absolute top-2.5 right-2.5 px-2 py-0.5 bg-black text-white text-[9px] sm:text-[10px] font-black-grotesque uppercase tracking-wider">
              + TJIPS
            </div>
          )}
        </div>

        {/* Content Body */}
        <div className="p-3 sm:p-4">
          <h3 className="font-black-grotesque text-sm sm:text-base text-black leading-snug uppercase mb-1 line-clamp-2">
            {item.name}
          </h3>

          <p className="font-medium-grotesque text-[12px] sm:text-[13px] text-[#4D4D4D] line-clamp-2 mb-2.5 leading-snug">
            {item.description}
          </p>

          {item.hasFlavourChoice && (
            <div className="flex items-center gap-1 mb-1">
              <div className="flex -space-x-1">
                {FLAVOURS.map((f) => (
                  <span
                    key={f.id}
                    title={f.name}
                    className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-white border border-black/20 flex items-center justify-center text-[9px] overflow-hidden"
                  >
                    {f.badgeUrl ? (
                      <img src={f.badgeUrl} alt={f.name} className="w-full h-full object-contain" />
                    ) : (
                      f.emoji
                    )}
                  </span>
                ))}
              </div>
              <span className="text-[10px] font-black text-zinc-500 uppercase tracking-wider ml-1">
                5 Flavours
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Price & Black "SEE DETAILS ->" CTA (matching afroschicken.co.za /menu) */}
      <div className="px-3 pb-3 sm:px-4 sm:pb-4 pt-1 space-y-2.5">
        <div className="font-black-grotesque text-xl sm:text-2xl text-black leading-none">
          R{item.price % 1 === 0 ? item.price.toFixed(0) : item.price.toFixed(2)}
        </div>

        <button
          type="button"
          className={`w-full py-2.5 px-3 rounded-[6px] border-2 font-black-grotesque text-[11px] sm:text-xs uppercase tracking-[0.12em] flex items-center justify-between transition-colors cursor-pointer ${
            isOutOfStock
              ? 'bg-zinc-200 text-zinc-500 border-zinc-300'
              : 'bg-black group-hover:bg-[#FFFF00] text-[#FFFF00] group-hover:text-black border-black'
          }`}
        >
          <span>{isOutOfStock ? 'Sold Out' : 'See Details'}</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>
    </div>
  );
};

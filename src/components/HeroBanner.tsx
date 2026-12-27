import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { DeliveryMotorbikeIcon } from './icons/DeliveryMotorbikeIcon';
import { useAfrosOperatingHours } from '../services/storeHours';

export const HeroBanner: React.FC = () => {
  const { orderMode, setOrderMode } = useCart();
  const operatingHours = useAfrosOperatingHours();

  return (
    <section className="w-full bg-[#FFFF00] text-black pt-[64px] pb-[32px] px-[20px] md:pt-[88px] md:pb-[40px] md:px-[40px] xl:pt-[104px] xl:pb-[48px] xl:px-[64px]">
      <div className="w-full flex flex-col lg:flex-row lg:items-end justify-between gap-[32px] xl:gap-[64px]">
        {/* Left: Giant 2-Line OUR MENU (Exact .intro__title: 120px desktop, 88px tablet, 60px mobile) */}
        <h1 className="font-black-grotesque text-[60px] md:text-[88px] xl:text-[120px] uppercase leading-[0.86] tracking-[0.01em] text-black">
          OUR
          <br />
          MENU
        </h1>

        {/* Right: Concise Copy + Direct Hillcrest Order Buttons (Replaces Mr D / Uber Eats on afroschicken.co.za) */}
        <div className="grid gap-[24px] justify-items-start max-w-[440px]">
          <p className="text-[16px] xl:text-[17px] font-normal uppercase tracking-[0.02em] leading-[1.4] text-black">
            SIMPLE MENU, BIG FLAVOUR. FLAME-GRILLED CHICKEN, HAND-CUT CHIPS AND COLESLAW MADE FRESH IN-STORE EVERY DAY.
          </p>

          <div className="flex flex-wrap items-center gap-[10px]">
            <button
              type="button"
              disabled={!operatingHours.delivery.isOpen}
              onClick={() => setOrderMode('delivery')}
              className={`h-[48px] px-[18px] rounded-[6px] border-2 border-black text-[13px] sm:text-[14px] font-black uppercase tracking-[0.06em] inline-flex items-center gap-[8px] transition-colors duration-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                orderMode === 'delivery'
                  ? 'bg-black text-[#FFFF00]'
                  : 'bg-black text-white hover:bg-white hover:text-black'
              }`}
            >
              <DeliveryMotorbikeIcon className="w-[18px] h-[18px] shrink-0" />
              <span>DIRECT DELIVERY (SAVE 10%)</span>
            </button>

            <button
              type="button"
              disabled={!operatingHours.collection.isOpen}
              onClick={() => setOrderMode('collection')}
              className={`h-[48px] px-[18px] rounded-[6px] border-2 border-black text-[13px] sm:text-[14px] font-black uppercase tracking-[0.06em] inline-flex items-center gap-[8px] transition-colors duration-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                orderMode === 'collection'
                  ? 'bg-black text-[#FFFF00]'
                  : 'bg-black text-white hover:bg-white hover:text-black'
              }`}
            >
              <ShoppingBag className="w-[18px] h-[18px] shrink-0" />
              <span>COLLECTION</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

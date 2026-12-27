import React from 'react';
import { ShoppingBag, Download } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { DeliveryMotorbikeIcon } from './icons/DeliveryMotorbikeIcon';
import { useAfrosOperatingHours } from '../services/storeHours';
import { Capacitor } from '@capacitor/core';
import { triggerPWAInstallPrompt, isRunningAsInstalledPWA } from './PWAInstallBanner';

export const HeroBanner: React.FC = () => {
  const { orderMode, setOrderMode } = useCart();
  const operatingHours = useAfrosOperatingHours();
  const isInstalledApp = Capacitor.isNativePlatform() || isRunningAsInstalledPWA();

  return (
    <section className="relative w-full bg-[#FFFF00] text-black border-b-2 border-black pt-10 sm:pt-14 pb-8 sm:pb-10 px-4 sm:px-6 overflow-hidden">
      {/* Subtle Giant Watermark */}
      <div
        className="pointer-events-none select-none absolute -right-6 -bottom-8 font-black-grotesque text-[110px] sm:text-[180px] lg:text-[230px] leading-none uppercase text-black/[0.05] tracking-tighter"
        aria-hidden="true"
      >
        AFRO&apos;S
      </div>

      <div className="relative z-10 max-w-5xl mx-auto text-center space-y-4">
        <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.25em] text-black">
          <span>AFRO&apos;S CHICKEN SHOP &bull; HILLCREST</span>
        </div>

        <h1 className="font-black-grotesque text-5xl sm:text-7xl md:text-8xl uppercase leading-[0.88] tracking-tight text-black">
          OUR MENU
        </h1>

        {/* Signature Black Zigzag Divider */}
        <div className="flex justify-center py-1" aria-hidden="true">
          <svg width="78" height="14" viewBox="0 0 78 14" fill="none">
            <path
              d="M2 11L11 3L20 11L29 3L38 11L47 3L56 11L65 3L76 11"
              stroke="#000000"
              strokeWidth="3.2"
              strokeLinecap="square"
            />
          </svg>
        </div>

        <p className="font-medium-grotesque text-sm sm:text-base text-black/80 max-w-xl mx-auto leading-relaxed">
          Simple menu, big flavour. Fresh never-frozen flame-grilled chicken &amp; real hand-cut tjips.
          <strong className="text-black font-black"> Order direct from Hillcrest &amp; save 10%+ vs 3rd-party apps!</strong>
        </p>

        {/* Direct Delivery / Store Collection Switcher (replaces Mr D / Uber Eats on afroschicken.co.za /menu) */}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <button
            type="button"
            disabled={!operatingHours.delivery.isOpen}
            onClick={() => setOrderMode('delivery')}
            className={`px-4 sm:px-6 h-12 rounded-[6px] border-2 border-black font-black-grotesque text-xs sm:text-sm uppercase tracking-[0.12em] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              orderMode === 'delivery'
                ? 'bg-black text-[#FFFF00]'
                : 'bg-white text-black hover:bg-black hover:text-[#FFFF00]'
            }`}
          >
            <DeliveryMotorbikeIcon className="w-4 h-4 shrink-0" />
            <span>Direct Delivery (Save 10%)</span>
          </button>

          <button
            type="button"
            disabled={!operatingHours.collection.isOpen}
            onClick={() => setOrderMode('collection')}
            className={`px-4 sm:px-6 h-12 rounded-[6px] border-2 border-black font-black-grotesque text-xs sm:text-sm uppercase tracking-[0.12em] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              orderMode === 'collection'
                ? 'bg-black text-[#FFFF00]'
                : 'bg-white text-black hover:bg-black hover:text-[#FFFF00]'
            }`}
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>Store Collection</span>
          </button>

          {!isInstalledApp && (
            <button
              type="button"
              onClick={() => triggerPWAInstallPrompt('menu_hero_v2')}
              className="px-4 h-12 rounded-[6px] border-2 border-black bg-transparent hover:bg-black hover:text-[#FFFF00] text-black font-black-grotesque text-xs uppercase tracking-[0.12em] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Get App</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

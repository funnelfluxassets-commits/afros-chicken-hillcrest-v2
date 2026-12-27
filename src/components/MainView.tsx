import React, { useRef, useState } from 'react';
import { ArrowRight, ShoppingBag, Star, Download, Pause, Play } from 'lucide-react';
import { STORES } from '../data/stores';
import { CategoryId, MenuItem, PageView } from '../types';
import { getCdnUrl } from '../utils/cdn';
import { useCart } from '../context/CartContext';
import { DeliveryMotorbikeIcon } from './icons/DeliveryMotorbikeIcon';
import { Capacitor } from '@capacitor/core';
import { triggerPWAInstallPrompt, isRunningAsInstalledPWA } from './PWAInstallBanner';
import { OurFoodHorizontalRail } from './OurFoodHorizontalRail';

interface MainViewProps {
  onNavigate: (view: PageView, categoryId?: CategoryId) => void;
  onSelectItem?: (item: MenuItem) => void;
}

const SHOWCASE_CATEGORIES: {
  num: string;
  label: string;
  categoryId: CategoryId;
  image: string;
  offsetClass?: string;
}[] = [
  {
    num: '01',
    label: 'Breakfast',
    categoryId: 'breakfast',
    image: '/assets/afros/official/images/menu/babalas-wrap.jpg',
  },
  {
    num: '02',
    label: 'Flame Grilled',
    categoryId: 'flamed',
    image: '/assets/afros/official/images/menu/half-chicken-meal.jpg',
    offsetClass: 'md:translate-y-6',
  },
  {
    num: '03',
    label: 'Strips',
    categoryId: 'strips',
    image: '/assets/afros/official/images/menu/strips-and-side-large.jpg',
  },
  {
    num: '04',
    label: 'Burgers',
    categoryId: 'burgers',
    image: '/assets/afros/official/images/menu/burger-and-chips.jpg',
    offsetClass: 'md:translate-y-6',
  },
  {
    num: '05',
    label: 'Wraps',
    categoryId: 'wraps',
    image: '/assets/afros/official/images/menu/hunga-wrap.jpg',
  },
  {
    num: '06',
    label: 'Schnitzel',
    categoryId: 'schnitzel',
    image: '/assets/afros/official/images/menu/double-schnitzel-and-side.jpg',
    offsetClass: 'md:translate-y-6',
  },
  {
    num: '07',
    label: "Afro's Pops",
    categoryId: 'pops',
    image: '/assets/afros/official/images/menu/pops-large.jpg',
  },
  {
    num: '08',
    label: 'Salads',
    categoryId: 'salads',
    image: '/assets/afros/official/images/menu/chicken-salad.jpg',
    offsetClass: 'md:translate-y-6',
  },
  {
    num: '09',
    label: 'Quick Bites',
    categoryId: 'tjips_drinks',
    image: '/assets/afros/official/images/menu/loaded-chips.jpg',
  },
];

export const MainView: React.FC<MainViewProps> = ({ onNavigate }) => {
  const store = STORES[0];
  const { setOrderMode } = useCart();
  const isInstalledApp = Capacitor.isNativePlatform() || isRunningAsInstalledPWA();
  const desktopVideoRef = useRef<HTMLVideoElement | null>(null);
  const mobileVideoRef = useRef<HTMLVideoElement | null>(null);
  const [isVideoPaused, setIsVideoPaused] = useState(false);

  const toggleHeroVideo = () => {
    const nextPaused = !isVideoPaused;
    setIsVideoPaused(nextPaused);
    [desktopVideoRef.current, mobileVideoRef.current].forEach((vid) => {
      if (!vid) return;
      if (nextPaused) {
        vid.pause();
      } else {
        vid.play().catch(() => {});
      }
    });
  };

  const handleOrderDirect = (mode: 'delivery' | 'collection') => {
    setOrderMode(mode);
    onNavigate('menu');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white text-black font-sans selection:bg-[#FFFF00] selection:text-black w-full max-w-full overflow-x-clip">
      {/* ── 1. OFFICIAL AFRO'S ANIMATED HERO VIDEO (Exact 21:9 Desktop / 4:5 Mobile + Pause Button) ── */}
      <section className="relative w-full bg-black overflow-hidden">
        {/* Desktop 21:9 Official Hero Video */}
        <div className="hidden md:block relative w-full aspect-[21/9] bg-black overflow-hidden">
          <video
            ref={desktopVideoRef}
            autoPlay
            loop
            muted
            playsInline
            poster="/assets/afros/official/images/afros-hero-poster-21x9.jpg"
            className="w-full h-full object-cover"
          >
            <source src="/assets/afros/official/video/afros-hero-21x9.mp4" type="video/mp4" />
          </video>
        </div>

        {/* Mobile 4:5 Official Hero Video */}
        <div className="block md:hidden relative w-full aspect-[4/5] bg-black overflow-hidden">
          <video
            ref={mobileVideoRef}
            autoPlay
            loop
            muted
            playsInline
            poster="/assets/afros/official/images/afros-hero-poster-4x5.jpg"
            className="w-full h-full object-cover"
          >
            <source src="/assets/afros/official/video/afros-hero-4x5.mp4" type="video/mp4" />
          </video>
        </div>

        {/* Signature 48x48 Black Square Pause/Play Toggle Bottom-Right (matching afroschicken.co.za) */}
        <button
          type="button"
          onClick={toggleHeroVideo}
          aria-label={isVideoPaused ? 'Play hero video' : 'Pause hero video'}
          className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 z-20 w-11 h-11 sm:w-12 sm:h-12 bg-black/90 hover:bg-[#FFFF00] text-[#FFFF00] hover:text-black border-2 border-black flex items-center justify-center transition-colors cursor-pointer"
        >
          {isVideoPaused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4 fill-current" />}
        </button>
      </section>

      {/* ── DIRECT HILLCREST ORDERING BAR (Cleanly positioned below Hero Video, never overlapping logo) ── */}
      <section className="bg-black text-white border-y-2 border-black py-4 sm:py-5 px-4 sm:px-8">
        <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row items-center justify-between gap-3.5">
          <div className="text-center md:text-left">
            <div className="text-[11px] font-black-grotesque uppercase tracking-[0.22em] text-[#FFFF00]">
              AFRO&apos;S CHICKEN SHOP &bull; THE JUNCTION, HILLCREST
            </div>
            <p className="font-medium-grotesque text-xs sm:text-sm text-zinc-200 mt-0.5">
              Order direct at true in-store menu prices — <strong className="text-[#FFFF00]">save 10%+ vs 3rd-party delivery apps.</strong>
            </p>
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-center">
            <button
              type="button"
              onClick={() => handleOrderDirect('delivery')}
              className="flex-1 sm:flex-initial afros-btn afros-btn-yellow border-[#FFFF00] h-11 px-5 text-xs"
            >
              <DeliveryMotorbikeIcon className="w-4 h-4 shrink-0" />
              <span>Order Delivery (Save 10%)</span>
            </button>
            <button
              type="button"
              onClick={() => handleOrderDirect('collection')}
              className="flex-1 sm:flex-initial afros-btn bg-white text-black border-white hover:bg-[#FFFF00] hover:border-[#FFFF00] h-11 px-5 text-xs"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>Collection</span>
            </button>
          </div>
        </div>
      </section>

      {/* ── 2. OUR FOOD SCROLL-DRIVEN HORIZONTAL RAIL (Exact afroschicken.co.za 01–09 scroll rail) ── */}
      <OurFoodHorizontalRail onNavigate={onNavigate} />

      {/* ── 3. OUR STORY, OUR VIBE + 2 LARGE PHOTO DEAL CARDS (Exact afroschicken.co.za CSS & layout) ── */}
      <section className="bg-white py-[56px] px-[20px] md:py-[72px] md:px-[40px] xl:py-[96px] xl:px-[64px]">
        <div className="w-full">
          {/* 2-Column Intro — exact .story__intro: 1fr 1fr, gap 64px, align-items: end */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-[24px] lg:gap-[64px] mb-[48px] lg:mb-[64px] items-end">
            <div>
              <div className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-black">
                OUR STORY, OUR VIBE
              </div>
              <svg
                width="78"
                height="16"
                viewBox="0 0 78 16"
                fill="none"
                aria-hidden="true"
                className="my-[24px] block"
              >
                <path
                  d="M2 13L11 4L20 13L29 4L38 13L47 4L56 13L65 4L74 13"
                  stroke="#000000"
                  strokeWidth="4.5"
                  strokeLinecap="butt"
                />
              </svg>
              <h2 className="font-black-grotesque text-[38px] md:text-[52px] xl:text-[64px] uppercase leading-[0.92] tracking-[-0.01em] text-black">
                WE ARE YOUR
                <br />
                NEIGHBOUR,
                <br />
                YOUR LOCAL
                <br />
                CHICKEN SHOP.
              </h2>
            </div>

            <p className="text-[16px] xl:text-[17px] font-normal uppercase tracking-[0.02em] leading-[1.4] text-black max-w-[560px]">
              AFRO&apos;S CHICKEN SHOP WAS FOUNDED IN 2012 AS A FOOD TRUCK IN{' '}
              <em className="italic font-bold">DURBAN</em>. WE&apos;RE A PROUDLY LOCAL CHICKEN SHOP THAT BELIEVES IN
              SERVING FRESH, UNCOMPLICATED FOOD MADE WELL WITH THE BEST INGREDIENTS. VISIT US AT{' '}
              <em className="italic font-bold">THE JUNCTION, HILLCREST</em> — OR ORDER DIRECT FOR COLLECTION &amp; LOCAL
              DELIVERY.
            </p>
          </div>

          {/* 2 Full-Photo Deal Cards — exact .cards: 1fr 1fr, gap 24px */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-[24px]">
            {/* Left Card: MONSTER DEAL */}
            <button
              type="button"
              onClick={() => {
                onNavigate('menu', 'burgers');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="group relative rounded-[6px] overflow-hidden bg-black text-left flex flex-col cursor-pointer focus:outline-none"
            >
              <div className="relative w-full overflow-hidden bg-[#E3E3E3]">
                <img
                  src="/assets/afros/official/images/products/monster-burger-meal.jpg"
                  alt="Monster Burger Meal"
                  loading="lazy"
                  className="w-full aspect-[3/2] object-cover scale-[1.06] group-hover:scale-[1.12] transition-transform duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
                <span className="absolute left-0 top-[24px] lg:top-[32px] bg-black text-[#FFFF00] py-[10px] px-[24px] rounded-r-[6px] text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2]">
                  MONSTER DEAL
                </span>
              </div>

              <div className="bg-black text-white p-[24px] lg:p-[32px] grid grid-cols-[1fr_auto] gap-x-[24px] items-end flex-1 w-full">
                <div>
                  <h3 className="font-black-grotesque text-[24px] md:text-[28px] xl:text-[36px] uppercase leading-[0.96] tracking-[-0.01em] text-white">
                    MONSTER HUNGER?
                    <br />
                    WE GOT YOU.
                  </h3>
                  <p className="mt-[8px] text-[14px] xl:text-[15px] font-normal uppercase tracking-[0.02em] leading-[1.4] text-[#B3B3B3]">
                    MONSTER BURGER MEAL WITH 2 TENDER FILLETS, CHEESE, BACON PLUS CHIPS &amp; A 300ML BUDDY!
                  </p>
                </div>

                <span className="w-[44px] h-[44px] lg:w-[52px] lg:h-[52px] rounded-[6px] bg-[#FFFF00] text-black grid place-items-center shrink-0 self-end">
                  <ArrowRight className="w-5 h-5 stroke-[2.2] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[5px]" />
                </span>
              </div>
            </button>

            {/* Right Card: MEAL DEALS */}
            <button
              type="button"
              onClick={() => {
                onNavigate('menu', 'flamed');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="group relative rounded-[6px] overflow-hidden bg-black text-left flex flex-col cursor-pointer focus:outline-none"
            >
              <div className="relative w-full overflow-hidden bg-[#E3E3E3]">
                <img
                  src="/assets/afros/official/images/feature/full-chicken-meal.jpg"
                  alt="Afro's Chicken Meal Deals"
                  loading="lazy"
                  className="w-full aspect-[3/2] object-cover scale-[1.06] group-hover:scale-[1.12] transition-transform duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
                <span className="absolute left-0 top-[24px] lg:top-[32px] bg-black text-[#FFFF00] py-[10px] px-[24px] rounded-r-[6px] text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2]">
                  MEAL DEALS
                </span>
              </div>

              <div className="bg-black text-white p-[24px] lg:p-[32px] grid grid-cols-[1fr_auto] gap-x-[24px] items-end flex-1 w-full">
                <div>
                  <h3 className="font-black-grotesque text-[24px] md:text-[28px] xl:text-[36px] uppercase leading-[0.96] tracking-[-0.01em] text-white">
                    A MEAL FOR ONE
                    <br />
                    OR TEN.
                  </h3>
                  <p className="mt-[8px] text-[14px] xl:text-[15px] font-normal uppercase tracking-[0.02em] leading-[1.4] text-[#B3B3B3]">
                    GREAT FOOD, GREAT VALUE — WHATEVER THE SIZE OF THE CREW.
                  </p>
                </div>

                <span className="w-[44px] h-[44px] lg:w-[52px] lg:h-[52px] rounded-[6px] bg-[#FFFF00] text-black grid place-items-center shrink-0 self-end">
                  <ArrowRight className="w-5 h-5 stroke-[2.2] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[5px]" />
                </span>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* ── 4. KIFF OR KAK? FULL-WIDTH YELLOW FEEDBACK / REVIEW BAND (Matching afroschicken.co.za) ── */}
      <section className="bg-[#FFFF00] text-black border-b-2 border-black py-16 sm:py-24">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div className="inline-block px-3 py-1.5 bg-black text-[#FFFF00] font-black-grotesque text-xs uppercase tracking-[0.2em]">
              KIFF OR KAK? RATE YOUR EXPERIENCE.
            </div>
            <div className="font-black-grotesque text-6xl sm:text-7xl lg:text-8xl uppercase leading-[0.86] tracking-tight">
              <div>HELLO</div>
              <div className="afros-stroke-text">HOWZIT</div>
              <div>HEITA!</div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-[6px] border-2 border-black bg-white p-6 sm:p-8 space-y-5">
              <div className="flex items-center gap-1 text-black">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className="w-6 h-6 fill-[#FFFF00] text-black stroke-[2]" />
                ))}
              </div>
              <h3 className="font-black-grotesque text-2xl sm:text-3xl uppercase leading-tight text-black">
                LOVED YOUR AFRO&apos;S HILLCREST MEAL?
              </h3>
              <p className="font-medium-grotesque text-sm text-[#4D4D4D] leading-relaxed">
                Tell us how we did and enter our Hillcrest customer review draw. Your feedback goes straight to our
                local Hillcrest team!
              </p>
              <button
                type="button"
                onClick={() => onNavigate('review')}
                className="w-full sm:w-auto afros-btn afros-btn-black h-12 px-7 text-xs sm:text-sm"
              >
                <span>Rate Your Experience</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. HUNGRY YET? ORDER DIRECT BAND (Replaces Mr D / Uber Eats Band on afroschicken.co.za) ── */}
      <section className="bg-black text-white py-14 sm:py-20 px-5 sm:px-8 border-b-2 border-[#FFFF00]">
        <div className="max-w-4xl mx-auto text-center space-y-5">
          <div className="text-xs font-black uppercase tracking-[0.25em] text-[#FFFF00]">
            TRUE IN-STORE MENU PRICES &bull; NO 3RD-PARTY MARKUPS
          </div>
          <h2 className="font-black-grotesque text-4xl sm:text-6xl uppercase leading-[0.9] tracking-tight text-white">
            HUNGRY YET? <span className="text-[#FFFF00]">ORDER DIRECT.</span>
          </h2>
          <p className="font-medium-grotesque text-sm sm:text-base text-zinc-300 max-w-xl mx-auto">
            Skip the 3rd-party delivery markups and save 10%+ on every order with Afro&apos;s Hillcrest direct delivery or fast counter collection.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => handleOrderDirect('delivery')}
              className="afros-btn afros-btn-yellow border-[#FFFF00] h-13 px-7 text-xs sm:text-sm"
            >
              <DeliveryMotorbikeIcon className="w-4 h-4 shrink-0" />
              <span>Order Delivery (Save 10%)</span>
            </button>
            <button
              type="button"
              onClick={() => handleOrderDirect('collection')}
              className="afros-btn bg-white text-black border-white hover:bg-[#FFFF00] hover:border-[#FFFF00] h-13 px-7 text-xs sm:text-sm"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>Order Collection</span>
            </button>
            {!isInstalledApp && (
              <button
                type="button"
                onClick={() => triggerPWAInstallPrompt('home_order_band_v2')}
                className="afros-btn bg-transparent text-[#FFFF00] border-[#FFFF00] hover:bg-[#FFFF00] hover:text-black h-13 px-6 text-xs sm:text-sm"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Download Our App</span>
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

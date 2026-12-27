import React, { useRef, useState } from 'react';
import { ArrowRight, ShoppingBag, Star, Download, Pause, Play } from 'lucide-react';
import { STORES } from '../data/stores';
import { CategoryId, MenuItem, PageView } from '../types';
import { getCdnUrl } from '../utils/cdn';
import { useCart } from '../context/CartContext';
import { DeliveryMotorbikeIcon } from './icons/DeliveryMotorbikeIcon';
import { Capacitor } from '@capacitor/core';
import { triggerPWAInstallPrompt, isRunningAsInstalledPWA } from './PWAInstallBanner';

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

      {/* ── 2. OUR FOOD SHOWCASE (#F3F4F4 Panel, Watermark, Zigzag, Tilted Tags, Circular CTA) ── */}
      <section className="relative bg-[#F3F4F4] border-b-2 border-black py-16 sm:py-24 overflow-hidden">
        {/* Giant Faint Watermark */}
        <div
          className="pointer-events-none select-none absolute top-6 left-1/2 -translate-x-1/2 font-black-grotesque text-[120px] sm:text-[220px] lg:text-[300px] leading-none uppercase text-black/[0.04] whitespace-nowrap"
          aria-hidden="true"
        >
          OUR FOOD
        </div>

        <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-14">
            <div className="space-y-3">
              <div className="text-xs font-black uppercase tracking-[0.25em] text-black">
                OUR FOOD
              </div>
              <svg width="78" height="14" viewBox="0 0 78 14" fill="none" aria-hidden="true">
                <path
                  d="M2 11L11 3L20 11L29 3L38 11L47 3L56 11L65 3L76 11"
                  stroke="#000000"
                  strokeWidth="3.2"
                  strokeLinecap="square"
                />
              </svg>
              <h2 className="font-black-grotesque text-4xl sm:text-6xl lg:text-7xl uppercase leading-[0.9] tracking-tight text-black max-w-2xl">
                KEEP IT SIMPLE.
                <br />
                <span className="afros-stroke-text">LOOK AT OUR MENU.</span>
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="self-start md:self-end w-32 h-32 sm:w-36 sm:h-36 rounded-full bg-[#FFFF00] hover:bg-black hover:text-[#FFFF00] text-black border-2 border-black flex flex-col items-center justify-center text-center p-4 font-black-grotesque text-xs uppercase tracking-[0.14em] leading-tight transition-colors cursor-pointer shrink-0"
            >
              <span>SEE THE</span>
              <span>WHOLE MENU</span>
              <ArrowRight className="w-5 h-5 mt-1.5" />
            </button>
          </div>

          {/* Responsive Category Cards with Tilted Yellow Tags */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 pb-4 md:pb-8">
            {SHOWCASE_CATEGORIES.map((cat) => (
              <button
                key={cat.categoryId}
                type="button"
                onClick={() => {
                  onNavigate('menu', cat.categoryId);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`group relative rounded-[6px] border-2 border-black bg-[#E3E3E3] overflow-hidden text-left cursor-pointer transition-transform hover:-translate-y-1 ${cat.offsetClass || ''}`}
              >
                <div className="aspect-[4/5] w-full overflow-hidden bg-[#E3E3E3]">
                  <img
                    src={getCdnUrl(cat.image)}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = cat.image;
                    }}
                    alt={cat.label}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                {/* Number badge top-left */}
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-black text-[#FFFF00] font-black-grotesque text-[11px] tracking-widest">
                  {cat.num}
                </span>
                {/* Tilted Yellow Food Tag */}
                <div className="absolute bottom-3 left-3 right-3 flex justify-start">
                  <span className="afros-tilted-tag px-3 py-1 font-black-grotesque text-xs sm:text-sm uppercase tracking-wider inline-block">
                    {cat.label}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── 3. OUR STORY, OUR VIBE + FEATURED HILLCREST DEALS (Pure White Section) ── */}
      <section className="bg-white border-b-2 border-black py-16 sm:py-24">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-14">
          {/* 2-Column Intro */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-3">
              <div className="text-xs font-black uppercase tracking-[0.25em] text-black">
                OUR STORY, OUR VIBE
              </div>
              <svg width="78" height="14" viewBox="0 0 78 14" fill="none" aria-hidden="true">
                <path
                  d="M2 11L11 3L20 11L29 3L38 11L47 3L56 11L65 3L76 11"
                  stroke="#000000"
                  strokeWidth="3.2"
                  strokeLinecap="square"
                />
              </svg>
              <h2 className="font-black-grotesque text-4xl sm:text-6xl uppercase leading-[0.9] tracking-tight text-black">
                REAL CHICKEN, MADE BY REAL PEOPLE.
                <span className="block text-[#000000] bg-[#FFFF00] inline-block px-2 mt-1">
                  LEKKER IN HILLCREST.
                </span>
              </h2>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <p className="font-medium-grotesque text-sm sm:text-base text-[#4D4D4D] leading-relaxed">
                Born as a yellow food truck on Durban&apos;s beachfront in 2012, Afro&apos;s is all about honest,
                fresh never-frozen chicken and real hand-cut potato tjips — now flame-grilled daily at{' '}
                <strong className="text-black">{store.mall}, Hillcrest</strong> with our own direct local delivery riders.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="afros-btn afros-btn-black h-12 px-6 text-xs sm:text-sm"
              >
                <span>About Us</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 2 Featured Deal Cards (Matching afroschicken.co.za Deal Cards) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-[6px] border-2 border-black bg-[#F3F4F4] overflow-hidden flex flex-col sm:flex-row">
              <div className="sm:w-1/2 aspect-square sm:aspect-auto bg-[#E3E3E3] overflow-hidden">
                <img
                  src="/assets/afros/official/images/products/burger-and-chips.jpg"
                  alt="Classic Chicken Burger"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:w-1/2 p-6 flex flex-col justify-between space-y-4">
                <div>
                  <span className="inline-block px-2.5 py-1 bg-[#FFFF00] border-2 border-black font-black-grotesque text-[11px] uppercase tracking-widest mb-3">
                    #1 BEST SELLER
                  </span>
                  <h3 className="font-black-grotesque text-2xl sm:text-3xl uppercase leading-tight text-black">
                    CLASSIC CHICKEN BURGER
                  </h3>
                  <p className="font-medium-grotesque text-xs sm:text-sm text-[#4D4D4D] mt-2">
                    Whole flame-grilled fillet, basted your way, served with hand-cut tjips or coleslaw.
                  </p>
                </div>
                <div className="space-y-3">
                  <div className="font-black-grotesque text-3xl text-black">R79</div>
                  <button
                    type="button"
                    onClick={() => onNavigate('menu', 'burgers')}
                    className="w-full afros-btn afros-btn-black h-11 text-xs"
                  >
                    <span>Order Direct</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-[6px] border-2 border-black bg-[#F3F4F4] overflow-hidden flex flex-col sm:flex-row">
              <div className="sm:w-1/2 aspect-square sm:aspect-auto bg-[#E3E3E3] overflow-hidden">
                <img
                  src="/assets/afros/official/images/products/full-chicken-meal.jpg"
                  alt="Whole Chicken Meal"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:w-1/2 p-6 flex flex-col justify-between space-y-4">
                <div>
                  <span className="inline-block px-2.5 py-1 bg-[#FFFF00] border-2 border-black font-black-grotesque text-[11px] uppercase tracking-widest mb-3">
                    FAMILY FEAST
                  </span>
                  <h3 className="font-black-grotesque text-2xl sm:text-3xl uppercase leading-tight text-black">
                    WHOLE CHICKEN &amp; TJIPS + 4 ROLLS
                  </h3>
                  <p className="font-medium-grotesque text-xs sm:text-sm text-[#4D4D4D] mt-2">
                    Whole flame-grilled chicken carved &amp; basted, large hand-cut tjips, and 4 warm rolls.
                  </p>
                </div>
                <div className="space-y-3">
                  <div className="font-black-grotesque text-3xl text-black">R189</div>
                  <button
                    type="button"
                    onClick={() => onNavigate('menu', 'flamed')}
                    className="w-full afros-btn afros-btn-black h-11 text-xs"
                  >
                    <span>Order Direct</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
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

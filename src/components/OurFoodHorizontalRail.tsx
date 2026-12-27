import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CategoryId, PageView } from '../types';

interface OurFoodHorizontalRailProps {
  onNavigate: (view: PageView, categoryId?: CategoryId) => void;
}

const RAIL_CARDS: {
  num: string;
  label: string;
  caption: string;
  categoryId: CategoryId;
  image: string;
  tilt: string;
  staggerY: string;
  tagTilt: string;
}[] = [
  {
    num: '01',
    label: 'BREAKFAST',
    caption: 'BABALAS? WE GOT YOU',
    categoryId: 'breakfast',
    image: '/assets/afros/official/images/menu/babalas-wrap.jpg',
    tilt: 'rotate-[0deg]',
    staggerY: 'translate-y-0',
    tagTilt: '-rotate-[3deg]',
  },
  {
    num: '02',
    label: 'FLAME GRILLED',
    caption: 'FIVE FLAVOURS, FLAMED',
    categoryId: 'flamed',
    image: '/assets/afros/official/images/menu/half-chicken-meal.jpg',
    tilt: 'rotate-[1.5deg]',
    staggerY: 'translate-y-10',
    tagTilt: '-rotate-[1.5deg]',
  },
  {
    num: '03',
    label: 'STRIPS',
    caption: 'GRILLED OR CRISPY PANKO',
    categoryId: 'strips',
    image: '/assets/afros/official/images/menu/strips-and-side-large.jpg',
    tilt: '-rotate-[2deg]',
    staggerY: '-translate-y-2',
    tagTilt: '-rotate-[3deg]',
  },
  {
    num: '04',
    label: 'BURGERS',
    caption: 'GRILLED OR CRISPY, STACKED',
    categoryId: 'burgers',
    image: '/assets/afros/official/images/menu/burger-and-chips.jpg',
    tilt: 'rotate-[0deg]',
    staggerY: 'translate-y-8',
    tagTilt: '-rotate-[3deg]',
  },
  {
    num: '05',
    label: 'WRAPS',
    caption: 'HUGE 30CM WRAPS',
    categoryId: 'wraps',
    image: '/assets/afros/official/images/menu/hunga-wrap.jpg',
    tilt: 'rotate-[0.5deg]',
    staggerY: '-translate-y-4',
    tagTilt: '-rotate-[2.5deg]',
  },
  {
    num: '06',
    label: 'SALADS',
    caption: "WITH AFRO'S DRESSING",
    categoryId: 'salads',
    image: '/assets/afros/official/images/menu/chicken-salad.jpg',
    tilt: 'rotate-[2deg]',
    staggerY: 'translate-y-10',
    tagTilt: '-rotate-[1.5deg]',
  },
  {
    num: '07',
    label: 'POPS',
    caption: 'SAUCED OR DUSTED',
    categoryId: 'pops',
    image: '/assets/afros/official/images/menu/pops-large.jpg',
    tilt: '-rotate-[0.5deg]',
    staggerY: '-translate-y-2',
    tagTilt: '-rotate-[3deg]',
  },
  {
    num: '08',
    label: 'SCHNITZEL',
    caption: 'GOLDEN, WITH A SIDE',
    categoryId: 'schnitzel',
    image: '/assets/afros/official/images/menu/double-schnitzel-and-side.jpg',
    tilt: 'rotate-[0.5deg]',
    staggerY: 'translate-y-8',
    tagTilt: '-rotate-[3deg]',
  },
  {
    num: '09',
    label: 'QUICK BITES',
    caption: 'SMALL HUNGER, SORTED',
    categoryId: 'tjips_drinks',
    image: '/assets/afros/official/images/menu/loaded-chips.jpg',
    tilt: 'rotate-[1deg]',
    staggerY: '-translate-y-2',
    tagTilt: '-rotate-[2deg]',
  },
];

export const OurFoodHorizontalRail: React.FC<OurFoodHorizontalRailProps> = ({ onNavigate }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [translateX, setTranslateX] = useState(0);
  const [watermarkX, setWatermarkX] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    let rafId: number | null = null;

    const updateScroll = () => {
      rafId = null;
      if (!sectionRef.current || !trackRef.current || !viewportRef.current) return;
      if (window.innerWidth < 768) {
        setTranslateX(0);
        setWatermarkX(0);
        setScrollProgress(0);
        return;
      }

      const rect = sectionRef.current.getBoundingClientRect();
      const totalScrollable = sectionRef.current.offsetHeight - window.innerHeight;
      if (totalScrollable <= 0) return;

      const rawProgress = -rect.top / totalScrollable;
      const progress = Math.min(Math.max(rawProgress, 0), 1);

      const maxTranslate = Math.max(trackRef.current.scrollWidth - viewportRef.current.clientWidth + 64, 0);
      setTranslateX(progress * maxTranslate);
      setWatermarkX(progress * 380);
      setScrollProgress(progress);
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateScroll);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    updateScroll();

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleCardClick = (catId: CategoryId) => {
    onNavigate('menu', catId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* ── DESKTOP SCROLL-DRIVEN STICKY HORIZONTAL RAIL (>= md, exact afroschicken.co.za behaviour) ── */}
      <section
        ref={sectionRef}
        className="hidden md:block relative bg-[#F3F4F4] border-b-2 border-black"
        style={{ height: '380vh' }}
      >
        <div
          ref={viewportRef}
          className="sticky top-[80px] h-[calc(100vh-80px)] min-h-[660px] w-full overflow-hidden flex flex-col justify-between py-6 lg:py-8"
        >
          {/* Giant Faint Drifting Watermark ("LEKKER CHICKEN") — left-aligned with OUR FOOD above */}
          <div
            className="pointer-events-none select-none absolute top-[178px] lg:top-[190px] left-6 lg:left-10 xl:left-12 font-black-grotesque text-[470px] lg:text-[610px] leading-[0.78] uppercase text-black/[0.065] whitespace-nowrap will-change-transform tracking-tight"
            style={{ transform: `translate3d(-${watermarkX}px, 0, 0)` }}
            aria-hidden="true"
          >
            LEKKER CHICKEN
          </div>

          {/* Top Header Row: Full-bleed Left Headline + Right Copy (exact afroschicken.co.za alignment) */}
          <div className="relative z-10 w-full px-6 lg:px-10 xl:px-12 flex items-start justify-between gap-8">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-black/75">
                OUR FOOD
              </div>
              <svg width="70" height="13" viewBox="0 0 78 14" fill="none" aria-hidden="true">
                <path
                  d="M2 11L11 3L20 11L29 3L38 11L47 3L56 11L65 3L76 11"
                  stroke="#000000"
                  strokeWidth="3.4"
                  strokeLinecap="square"
                />
              </svg>
              <h2 className="font-black-grotesque text-3xl lg:text-[40px] xl:text-[44px] uppercase leading-[0.94] tracking-tight text-black">
                KEEP IT SIMPLE.
                <br />
                JUST LOOK AT
                <br />
                OUR MENU.
              </h2>
            </div>

            <p className="font-bold-grotesque text-xs lg:text-[14px] uppercase tracking-[0.05em] text-black/85 max-w-[310px] leading-relaxed pt-5 pr-2 lg:pr-8">
              PROPER CHICKEN, PROPER CHIPS, PROPER PRICES. SIMPLE MENU, BIG FLAVOUR — MADE FRESH EVERY DAY IN OUR HILLCREST SHOP.
            </p>
          </div>

          {/* Horizontal Translating Card Track (Larger cards, exact 2.5-card viewport framing) */}
          <div className="relative z-10 w-full flex-1 flex items-center -mt-6 lg:-mt-8">
            <div
              ref={trackRef}
              className="flex items-center gap-12 lg:gap-14 pl-[33vw] pr-24 will-change-transform"
              style={{ transform: `translate3d(-${translateX}px, 0, 0)` }}
            >
              {RAIL_CARDS.map((card, idx) => {
                const baseAngle = idx % 2 === 0 ? 0.4 : 1.4;
                const dynamicAngle = baseAngle - scrollProgress * 2.4;
                return (
                <button
                  key={card.num}
                  type="button"
                  onClick={() => handleCardClick(card.categoryId)}
                  className={`group relative shrink-0 w-[340px] lg:w-[395px] xl:w-[425px] text-left cursor-pointer focus:outline-none ${card.staggerY}`}
                >
                  {/* Oversized Bold Black Number Overhanging Top-Right */}
                  <span className="pointer-events-none select-none absolute -top-11 -right-3 z-20 font-black-grotesque text-[82px] lg:text-[98px] leading-none text-black tracking-tight">
                    {card.num}
                  </span>

                  {/* 4:5 Food Photo Card (Subtle left-rotation on scroll, NO hover zoom) */}
                  <div
                    className="relative w-full aspect-[4/5] bg-[#E3E3E3] overflow-hidden will-change-transform"
                    style={{ transform: `rotate(${dynamicAngle.toFixed(2)}deg)` }}
                  >
                    <img
                      src={card.image}
                      alt={card.label}
                      loading="lazy"
                      className="w-full h-full object-cover object-[center_62%] scale-[1.22]"
                    />
                  </div>

                  {/* Borderless Tilted Yellow Label Ribbon (Right side lifts/tilts up on hover!) */}
                  <div className="relative z-20 -mt-12 -ml-3 inline-block">
                    <span
                      className={`inline-block bg-[#FFFF00] text-black px-5 py-2.5 font-black-grotesque text-[34px] lg:text-[42px] leading-none uppercase tracking-tight origin-left transition-transform duration-300 ease-out ${card.tagTilt} group-hover:-rotate-[6.5deg] group-hover:-translate-y-1`}
                    >
                      {card.label}
                    </span>
                  </div>

                  {/* Crisp Uppercase Sub-Caption Below */}
                  <div className="mt-3 pl-1 font-black-grotesque text-xs uppercase tracking-[0.12em] text-black/85">
                    {card.caption}
                  </div>
                </button>
              );
              })}

              {/* End Cap: Pure Bright Yellow Circular CTA ("SEE THE WHOLE MENU ->") */}
              <div className="shrink-0 pl-8 pr-14 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('menu');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="w-[300px] h-[300px] lg:w-[350px] lg:h-[350px] rounded-full bg-[#FFFF00] hover:bg-black hover:text-[#FFFF00] text-black flex flex-col items-center justify-center text-center p-8 font-black-grotesque text-[28px] lg:text-[35px] uppercase leading-[1.05] tracking-tight transition-colors duration-200 cursor-pointer"
                >
                  <span>SEE THE</span>
                  <span>WHOLE MENU</span>
                  <ArrowRight className="w-9 h-9 mt-3.5 stroke-[2.6]" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── MOBILE HORIZONTAL SWIPE RAIL (< md) ── */}
      <section className="md:hidden relative bg-[#F3F4F4] border-b-2 border-black py-12 overflow-hidden">
        <div className="px-5 mb-8 space-y-3">
          <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-black/75">
            OUR FOOD
          </div>
          <svg width="64" height="12" viewBox="0 0 78 14" fill="none" aria-hidden="true">
            <path
              d="M2 11L11 3L20 11L29 3L38 11L47 3L56 11L65 3L76 11"
              stroke="#000000"
              strokeWidth="3.2"
              strokeLinecap="square"
            />
          </svg>
          <h2 className="font-black-grotesque text-4xl uppercase leading-[0.92] tracking-tight text-black">
            KEEP IT SIMPLE.
            <br />
            JUST LOOK AT
            <br />
            OUR MENU.
          </h2>
          <p className="font-bold-grotesque text-xs uppercase tracking-wide text-black/75 leading-relaxed">
            PROPER CHICKEN, PROPER CHIPS, PROPER PRICES. MADE FRESH EVERY DAY IN HILLCREST.
          </p>
        </div>

        <div className="flex items-center gap-6 overflow-x-auto no-scrollbar snap-x snap-mandatory px-5 pt-8 pb-6">
          {RAIL_CARDS.map((card) => (
            <button
              key={card.num}
              type="button"
              onClick={() => handleCardClick(card.categoryId)}
              className="relative shrink-0 w-[235px] snap-center text-left cursor-pointer focus:outline-none"
            >
              <span className="pointer-events-none select-none absolute -top-7 -right-2 z-20 font-black-grotesque text-5xl leading-none text-black">
                {card.num}
              </span>
              <div className={`relative w-full aspect-[4/5] bg-[#E3E3E3] overflow-hidden ${card.tilt}`}>
                <img
                  src={card.image}
                  alt={card.label}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="relative z-20 -mt-7 -ml-1.5 inline-block">
                <span
                  className={`inline-block bg-[#FFFF00] text-black px-3.5 py-1.5 font-black-grotesque text-xl leading-none uppercase tracking-tight ${card.tagTilt}`}
                >
                  {card.label}
                </span>
              </div>
              <div className="mt-2 pl-1 font-black-grotesque text-[10px] uppercase tracking-[0.12em] text-black/80">
                {card.caption}
              </div>
            </button>
          ))}

          <div className="shrink-0 snap-center pr-4">
            <button
              type="button"
              onClick={() => {
                onNavigate('menu');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="w-48 h-48 rounded-full bg-[#FFFF00] active:bg-black active:text-[#FFFF00] text-black flex flex-col items-center justify-center text-center p-5 font-black-grotesque text-lg uppercase leading-tight cursor-pointer"
            >
              <span>SEE THE</span>
              <span>WHOLE MENU</span>
              <ArrowRight className="w-6 h-6 mt-2 stroke-[2.5]" />
            </button>
          </div>
        </div>
      </section>
    </>
  );
};

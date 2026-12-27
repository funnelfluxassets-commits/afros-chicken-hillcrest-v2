import React, { useEffect, useRef } from 'react';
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
  isLow: boolean;
  tagTilt: string;
}[] = [
  {
    num: '01',
    label: 'BREAKFAST',
    caption: 'BABALAS? WE GOT YOU',
    categoryId: 'breakfast',
    image: '/assets/afros/official/images/menu/babalas-wrap.jpg',
    isLow: false,
    tagTilt: '-rotate-[3deg]',
  },
  {
    num: '02',
    label: 'FLAME GRILLED',
    caption: 'FIVE FLAVOURS, FLAMED',
    categoryId: 'flamed',
    image: '/assets/afros/official/images/menu/half-chicken-meal.jpg',
    isLow: true,
    tagTilt: '-rotate-[1.5deg]',
  },
  {
    num: '03',
    label: 'STRIPS',
    caption: 'GRILLED OR CRISPY PANKO',
    categoryId: 'strips',
    image: '/assets/afros/official/images/menu/strips-and-side-large.jpg',
    isLow: false,
    tagTilt: '-rotate-[3deg]',
  },
  {
    num: '04',
    label: 'BURGERS',
    caption: 'GRILLED OR CRISPY, STACKED',
    categoryId: 'burgers',
    image: '/assets/afros/official/images/menu/burger-and-chips.jpg',
    isLow: true,
    tagTilt: '-rotate-[3deg]',
  },
  {
    num: '05',
    label: 'WRAPS',
    caption: 'HUGE 30CM WRAPS',
    categoryId: 'wraps',
    image: '/assets/afros/official/images/menu/hunga-wrap.jpg',
    isLow: false,
    tagTilt: '-rotate-[2.5deg]',
  },
  {
    num: '06',
    label: 'SALADS',
    caption: "WITH AFRO'S DRESSING",
    categoryId: 'salads',
    image: '/assets/afros/official/images/menu/chicken-salad.jpg',
    isLow: true,
    tagTilt: '-rotate-[1.5deg]',
  },
  {
    num: '07',
    label: 'POPS',
    caption: 'SAUCED OR DUSTED',
    categoryId: 'pops',
    image: '/assets/afros/official/images/menu/pops-large.jpg',
    isLow: false,
    tagTilt: '-rotate-[3deg]',
  },
  {
    num: '08',
    label: 'SCHNITZEL',
    caption: 'GOLDEN, WITH A SIDE',
    categoryId: 'schnitzel',
    image: '/assets/afros/official/images/menu/double-schnitzel-and-side.jpg',
    isLow: true,
    tagTilt: '-rotate-[3deg]',
  },
  {
    num: '09',
    label: 'QUICK BITES',
    caption: 'SMALL HUNGER, SORTED',
    categoryId: 'tjips_drinks',
    image: '/assets/afros/official/images/menu/loaded-chips.jpg',
    isLow: false,
    tagTilt: '-rotate-[2deg]',
  },
];

const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1);

export const OurFoodHorizontalRail: React.FC<OurFoodHorizontalRailProps> = ({ onNavigate }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const pinRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const giantRef = useRef<HTMLParagraphElement | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const photoRefs = useRef<(HTMLImageElement | null)[]>([]);

  useEffect(() => {
    let rafId: number | null = null;
    let maxScrollX = 0;

    const updateFrame = () => {
      rafId = null;
      const section = sectionRef.current;
      const track = trackRef.current;
      const giant = giantRef.current;
      if (!section || !track || !giant || window.innerWidth < 768) return;

      const progress = clamp01((window.scrollY - section.offsetTop) / (maxScrollX || 1));
      const tx = -progress * maxScrollX;

      track.style.transform = `translate3d(${tx}px, 0, 0)`;
      giant.style.transform = `translate3d(${(-45 * progress).toFixed(3)}%, -50%, 0)`;

      const vw = window.innerWidth;
      cardRefs.current.forEach((cardEl, idx) => {
        if (!cardEl) return;
        const cardLeft = cardEl.offsetLeft + tx;
        const cardW = cardEl.offsetWidth;
        const h = clamp01((vw - cardLeft) / (vw / 2 + cardW / 2));
        const i = clamp01((vw - cardLeft) / (vw + cardW));
        const rot = (6 * (1 - h)).toFixed(2);
        const sc = (0.86 + 0.14 * h).toFixed(3);
        const lowY = RAIL_CARDS[idx]?.isLow ? '6vh' : '0px';
        cardEl.style.transform = `translateY(${lowY}) rotate(${rot}deg) scale(${sc})`;

        const photoEl = photoRefs.current[idx];
        if (photoEl) {
          const pan = (-6 + 12 * i).toFixed(2);
          photoEl.style.transform = `translateX(${pan}%) scale(1.22)`;
        }
      });
    };

    const measureAndUpdate = () => {
      const section = sectionRef.current;
      const pin = pinRef.current;
      const track = trackRef.current;
      if (!section || !pin || !track || window.innerWidth < 768) return;
      maxScrollX = Math.max(0, track.scrollWidth - window.innerWidth);
      section.style.height = `${pin.offsetHeight + maxScrollX}px`;
      updateFrame();
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateFrame);
      }
    };

    measureAndUpdate();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measureAndUpdate, { passive: true });
    window.addEventListener('load', measureAndUpdate);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measureAndUpdate);
      window.removeEventListener('load', measureAndUpdate);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleCardClick = (catId: CategoryId) => {
    onNavigate('menu', catId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* ── DESKTOP SCROLL-DRIVEN STICKY HORIZONTAL RAIL (>= md, exact afroschicken.co.za physics) ── */}
      <section
        ref={sectionRef}
        className="hidden md:block relative bg-[#F3F4F4] border-b-2 border-black"
      >
        <div
          ref={pinRef}
          className="sticky top-[80px] h-[calc(100vh-80px)] min-h-[680px] w-full overflow-hidden relative"
        >
          {/* Exact afroschicken.co.za .menu__giant watermark (31vw, left: 0, top: 48% inside calc(100vh-80px) == 56% inside 100vh) */}
          <p
            ref={giantRef}
            className="pointer-events-none select-none absolute top-[51.5%] left-0 font-black-grotesque uppercase text-black/[0.06] whitespace-nowrap will-change-transform m-0"
            style={{
              fontSize: '31vw',
              lineHeight: 0.8,
              letterSpacing: '-0.01em',
              transform: 'translate3d(0%, -50%, 0)',
            }}
            aria-hidden="true"
          >
            LEKKER CHICKEN
          </p>

          {/* Top-Left Headline Block (dropped to exact 64px below 80px header == 144px from viewport top, flush with L) */}
          <div className="absolute z-20 top-[54px] lg:top-[64px] left-[2.6vw] space-y-2 pointer-events-none">
            <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-black/75">
              OUR FOOD
            </div>
            <svg width="68" height="13" viewBox="0 0 78 14" fill="none" aria-hidden="true">
              <path
                d="M2 11L11 3L20 11L29 3L38 11L47 3L56 11L65 3L76 11"
                stroke="#000000"
                strokeWidth="3.4"
                strokeLinecap="square"
              />
            </svg>
            <h2 className="font-black-grotesque text-3xl lg:text-[42px] xl:text-[46px] uppercase leading-[0.92] tracking-tight text-black">
              KEEP IT SIMPLE.
              <br />
              JUST LOOK AT
              <br />
              OUR MENU.
            </h2>
          </div>

          {/* Top-Right Intro Copy (dropped to exact 98px below 80px header == 178px from viewport top) */}
          <p className="absolute z-20 top-[86px] lg:top-[98px] right-6 lg:right-12 font-bold-grotesque text-xs lg:text-[14px] uppercase tracking-[0.05em] text-[#4D4D4D] max-w-[320px] leading-relaxed pointer-events-none">
            PROPER CHICKEN, PROPER CHIPS, PROPER PRICES. SIMPLE MENU, BIG FLAVOUR — MADE FRESH EVERY DAY IN OUR HILLCREST SHOP.
          </p>

          {/* Horizontal Translating Card Track (dropped down with pt-[215px] so Card 01 top sits just below LEKKER top edge) */}
          <div
            ref={trackRef}
            className="relative z-10 w-max h-full flex items-center gap-12 pl-[35vw] pr-20 pt-[225px] lg:pt-[250px] pb-12 will-change-transform"
          >
            {RAIL_CARDS.map((card, idx) => (
              <button
                key={card.num}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => handleCardClick(card.categoryId)}
                className="group relative flex-none text-left cursor-pointer focus:outline-none will-change-transform"
                style={{
                  width: 'clamp(280px, min(25vw, 72vh - 180px), 420px)',
                }}
              >
                {/* Oversized Bold Black Number Overhanging Top-Right */}
                <span className="pointer-events-none select-none absolute -top-11 -right-3 z-20 font-black-grotesque text-[82px] lg:text-[96px] leading-none text-black tracking-tight">
                  {card.num}
                </span>

                {/* 4:5 Food Photo Frame with subtle horizontal parallax pan (NO hover zoom) */}
                <div className="relative w-full aspect-[4/5] rounded-[6px] bg-black overflow-hidden">
                  <img
                    ref={(el) => {
                      photoRefs.current[idx] = el;
                    }}
                    src={card.image}
                    alt={card.label}
                    loading="lazy"
                    className="w-full h-full object-cover object-[center_62%] will-change-transform"
                    style={{ transform: 'translateX(0%) scale(1.22)' }}
                  />
                </div>

                {/* Borderless Tilted Yellow Label Ribbon (Right side lifts/tilts up on hover!) */}
                <div className="relative z-20 -mt-12 -ml-3 inline-block">
                  <span
                    className={`inline-block bg-[#FFFF00] text-black px-5 py-2.5 font-black-grotesque text-[32px] lg:text-[40px] leading-none uppercase tracking-tight origin-left transition-transform duration-300 ease-out ${card.tagTilt} group-hover:-rotate-[6.5deg] group-hover:-translate-y-1`}
                  >
                    {card.label}
                  </span>
                </div>

                {/* Crisp Uppercase Sub-Caption Below */}
                <div className="mt-3 pl-1 font-black-grotesque text-xs uppercase tracking-[0.12em] text-black/85">
                  {card.caption}
                </div>
              </button>
            ))}

            {/* End Cap: Pure Bright Yellow Circular CTA ("SEE THE WHOLE MENU ->") */}
            <div className="flex-none pl-8 pr-12 flex items-center justify-center">
              <button
                type="button"
                onClick={() => {
                  onNavigate('menu');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-[300px] h-[300px] lg:w-[350px] lg:h-[350px] rounded-full bg-[#FFFF00] hover:bg-black hover:text-[#FFFF00] text-black flex flex-col items-center justify-center text-center p-8 font-black-grotesque text-[30px] lg:text-[36px] uppercase leading-[1.05] tracking-tight transition-colors duration-200 cursor-pointer"
              >
                <span>SEE THE</span>
                <span>WHOLE MENU</span>
                <ArrowRight className="w-9 h-9 mt-3.5 stroke-[2.6]" />
              </button>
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
              className="relative shrink-0 w-[240px] snap-center text-left cursor-pointer focus:outline-none"
            >
              <span className="pointer-events-none select-none absolute -top-7 -right-2 z-20 font-black-grotesque text-5xl leading-none text-black">
                {card.num}
              </span>
              <div className="relative w-full aspect-[4/5] rounded-[6px] bg-[#E3E3E3] overflow-hidden">
                <img
                  src={card.image}
                  alt={card.label}
                  loading="lazy"
                  className="w-full h-full object-cover object-[center_62%] scale-[1.18]"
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
              className="w-52 h-52 rounded-full bg-[#FFFF00] active:bg-black active:text-[#FFFF00] text-black flex flex-col items-center justify-center text-center p-5 font-black-grotesque text-xl uppercase leading-tight cursor-pointer"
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

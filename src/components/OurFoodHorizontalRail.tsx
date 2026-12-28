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
}[] = [
  {
    num: '01',
    label: 'BREAKFAST',
    caption: 'BABALAS? WE GOT YOU',
    categoryId: 'breakfast',
    image: '/assets/afros/official/images/menu/babalas-wrap.jpg',
    isLow: false,
  },
  {
    num: '02',
    label: 'FLAME GRILLED',
    caption: 'FIVE FLAVOURS, FLAMED',
    categoryId: 'flamed',
    image: '/assets/afros/official/images/menu/half-chicken-meal.jpg',
    isLow: true,
  },
  {
    num: '03',
    label: 'STRIPS',
    caption: 'GRILLED OR CRISPY PANKO',
    categoryId: 'strips',
    image: '/assets/afros/official/images/menu/strips-and-side-large.jpg',
    isLow: false,
  },
  {
    num: '04',
    label: 'BURGERS',
    caption: 'GRILLED OR CRISPY, STACKED',
    categoryId: 'burgers',
    image: '/assets/afros/official/images/menu/burger-and-chips.jpg',
    isLow: true,
  },
  {
    num: '05',
    label: 'WRAPS',
    caption: 'HUGE 30CM WRAPS',
    categoryId: 'wraps',
    image: '/assets/afros/official/images/menu/hunga-wrap.jpg',
    isLow: false,
  },
  {
    num: '06',
    label: 'SALADS',
    caption: "WITH AFRO'S DRESSING",
    categoryId: 'salads',
    image: '/assets/afros/official/images/menu/chicken-salad.jpg',
    isLow: true,
  },
  {
    num: '07',
    label: 'POPS',
    caption: 'SAUCED OR DUSTED',
    categoryId: 'pops',
    image: '/assets/afros/official/images/menu/pops-large.jpg',
    isLow: false,
  },
  {
    num: '08',
    label: 'SCHNITZEL',
    caption: 'GOLDEN, WITH A SIDE',
    categoryId: 'schnitzel',
    image: '/assets/afros/official/images/menu/double-schnitzel-and-side.jpg',
    isLow: true,
  },
  {
    num: '09',
    label: 'QUICK BITES',
    caption: 'SMALL HUNGER, SORTED',
    categoryId: 'quick_bites',
    image: '/assets/afros/official/images/menu/loaded-chips.jpg',
    isLow: false,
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
      if (!section || !track || !giant) return;

      const progress = clamp01((window.scrollY - section.offsetTop) / (maxScrollX || 1));
      const tx = -progress * maxScrollX;

      track.style.transform = `translate3d(${tx}px, 0, 0)`;
      giant.style.transform = `translate3d(${(-45 * progress).toFixed(3)}%, -50%, 0)`;

      const vw = window.innerWidth;
      const isMobile = vw < 768;
      cardRefs.current.forEach((cardEl, idx) => {
        if (!cardEl) return;
        const cardLeft = cardEl.offsetLeft + tx;
        const cardW = cardEl.offsetWidth;
        const h = clamp01((vw - cardLeft) / (vw / 2 + cardW / 2));
        const i = clamp01((vw - cardLeft) / (vw + cardW));
        const rot = (6 * (1 - h)).toFixed(2);
        const sc = (0.86 + 0.14 * h).toFixed(3);
        const lowY = RAIL_CARDS[idx]?.isLow ? (isMobile ? '3.5vh' : '6vh') : '0px';
        cardEl.style.transform = `translateY(${lowY}) rotate(${rot}deg) scale(${sc})`;
        cardEl.classList.toggle('is-on', cardLeft < (isMobile ? 0.82 : 0.7) * vw);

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
      if (!section || !pin || !track) return;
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
    // Re-measure shortly after fonts/images settle (especially on mobile)
    const settleTimer = window.setTimeout(measureAndUpdate, 300);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measureAndUpdate, { passive: true });
    window.addEventListener('load', measureAndUpdate);

    return () => {
      window.clearTimeout(settleTimer);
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
    /* ── UNIFIED SCROLL-DRIVEN STICKY HORIZONTAL RAIL (Mobile + Tablet + Desktop, exact afroschicken.co.za physics) ── */
    <section ref={sectionRef} className="relative bg-[#F3F4F4]">
      <div
        ref={pinRef}
        className="sticky top-[64px] md:top-[80px] h-[calc(100svh-64px)] md:h-[calc(100vh-80px)] min-h-[560px] md:min-h-[680px] w-full overflow-hidden relative"
      >
        {/* Exact afroschicken.co.za .menu__giant watermark */}
        <p
          ref={giantRef}
          className="pointer-events-none select-none absolute top-[50.4%] left-0 font-black-grotesque uppercase text-black/[0.06] whitespace-nowrap will-change-transform m-0"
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

        {/* Top-Left Headline Block */}
        <div className="absolute z-20 top-[34px] md:top-[54px] lg:top-[64px] left-[20px] md:left-[2.6vw] space-y-2 pointer-events-none">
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
          <h2 className="font-black-grotesque text-[30px] md:text-3xl lg:text-[42px] xl:text-[46px] uppercase leading-[0.92] tracking-tight text-black">
            KEEP IT SIMPLE.
            <br />
            JUST LOOK AT
            <br />
            OUR MENU.
          </h2>
        </div>

        {/* Top-Right Intro Copy (desktop only, exact .menu__intro) */}
        <p className="hidden md:block absolute z-20 top-[86px] lg:top-[98px] right-6 lg:right-12 font-bold-grotesque text-xs lg:text-[14px] uppercase tracking-[0.05em] text-[#4D4D4D] max-w-[320px] leading-relaxed pointer-events-none">
          PROPER CHICKEN, PROPER CHIPS, PROPER PRICES. SIMPLE MENU, BIG FLAVOUR — MADE FRESH EVERY DAY IN OUR HILLCREST SHOP.
        </p>

        {/* Horizontal Translating Card Track */}
        <div
          ref={trackRef}
          className="relative z-10 w-max h-full flex items-center gap-[32px] md:gap-12 pl-[18vw] md:pl-[35vw] pr-[24px] md:pr-20 pt-[190px] md:pt-[225px] lg:pt-[250px] pb-[76px] md:pb-12 will-change-transform"
        >
          {RAIL_CARDS.map((card, idx) => (
            <button
              key={card.num}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              type="button"
              onClick={() => handleCardClick(card.categoryId)}
              className="afros-rail-card group relative flex-none text-left cursor-pointer focus:outline-none will-change-transform w-[clamp(185px,60vw,255px)] md:w-[clamp(280px,min(25vw,calc(72vh-180px)),420px)]"
            >
              {/* Oversized Bold Black Number Overhanging Top-Right */}
              <span className="pointer-events-none select-none absolute -top-7 md:-top-11 -right-2 md:-right-3 z-20 font-black-grotesque text-[52px] md:text-[82px] lg:text-[96px] leading-none text-black tracking-tight">
                {card.num}
              </span>

              {/* 4:5 Food Photo Frame with subtle horizontal parallax pan */}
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

              {/* Borderless Tilted Yellow Label Ribbon (Animates up when card enters viewport, lifts right side on hover!) */}
              <div className="relative z-20 -mt-9 md:-mt-12 -ml-2 md:-ml-3 inline-block">
                <span className="afros-rail-ribbon inline-block bg-[#FFFF00] text-black px-3.5 py-2 md:px-5 md:py-2.5 font-black-grotesque text-[22px] md:text-[32px] lg:text-[40px] leading-none uppercase tracking-tight origin-left">
                  {card.label}
                </span>
              </div>

              {/* Crisp Uppercase Sub-Caption Below */}
              <div className="mt-2.5 md:mt-3 pl-1 font-black-grotesque text-[10px] md:text-xs uppercase tracking-[0.12em] text-black/85">
                {card.caption}
              </div>
            </button>
          ))}

          {/* End Cap: Pure Bright Yellow Circular CTA ("SEE THE WHOLE MENU ->") */}
          <div className="flex-none pl-4 md:pl-8 pr-8 md:pr-12 flex items-center justify-center">
            <button
              type="button"
              onClick={() => {
                onNavigate('menu');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="w-[220px] h-[220px] md:w-[300px] md:h-[300px] lg:w-[350px] lg:h-[350px] rounded-full bg-[#FFFF00] hover:bg-black hover:text-[#FFFF00] active:bg-black active:text-[#FFFF00] text-black flex flex-col items-center justify-center text-center p-6 md:p-8 font-black-grotesque text-[24px] md:text-[30px] lg:text-[36px] uppercase leading-[1.05] tracking-tight transition-colors duration-200 cursor-pointer"
            >
              <span>SEE THE</span>
              <span>WHOLE MENU</span>
              <ArrowRight className="w-7 h-7 md:w-9 md:h-9 mt-2.5 md:mt-3.5 stroke-[2.6]" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

import React, { useEffect } from 'react';
import { PageView } from '../types';
import { getCdnUrl } from '../utils/cdn';
import { useCart } from '../context/CartContext';

interface AboutViewProps {
  onNavigate: (view: PageView) => void;
}

const DAILY_PILLARS = [
  {
    num: '01',
    title: 'HAND-CUT CHIPS',
    desc: 'Hand-cut from real potatoes, skin on, cooked fresh, & seasoned with nothing but salt.',
  },
  {
    num: '02',
    title: 'FRESH COLESLAW DAILY',
    desc: "We make our coleslaw in small batches, every day, so it's always crisp & fresh.",
  },
  {
    num: '03',
    title: 'FLAME-GRILLED CHICKEN',
    desc: 'Fresh, locally sourced never-frozen chicken, basted & cooked to order in our Hillcrest shop.',
  },
];

const HILLCREST_TEAM_CARDS = [
  {
    image: '/assets/afros/team/S1.webp',
    tag: 'COUNTER & KITCHEN CREW',
    title: 'THE FRONT & KITCHEN FAMILY',
    desc: 'Our frontline and kitchen team operate with high energy and deep pride. From taking your order with genuine smiles to hand-cutting real potato tjips and grilling over open flame, every shift is a shared effort.',
  },
  {
    image: '/assets/afros/team/S2.webp',
    tag: 'THE REAL MAKOYA',
    title: 'PROUDLY LOCAL & HILLCREST ROOTED',
    desc: "Standing tall with our signature Afro's banner at The Junction, 5 Inanda Road. We are deeply committed to training, mentoring, and empowering local talent right here in the Upper Highway community.",
  },
  {
    image: '/assets/afros/team/S3.webp',
    tag: 'HANDS-ON OWNER & LEADER',
    title: 'CARE IN EVERY SINGLE MEAL',
    desc: "As the owner of Afro's Chicken Hillcrest, Nonto Nzama is a passionate, hands-on leader working alongside her team every single day. She ensures every meal is checked, generously basted, and packed hot with genuine personal warmth.",
  },
  {
    image: '/assets/afros/team/S4.webp',
    tag: 'THE HILLCREST SPACE',
    title: 'PULL IN FOR A CHOW',
    desc: 'Our relaxed sit-down dining area with handcrafted woven pendant lights and solid wooden tables is designed for everyone — from quick business lunches to vibrant family dinners and weekend gatherings.',
  },
];

const STORY_ROWS = [
  {
    year: '2012',
    text: "Afro's starts as a yellow food truck in Durban — serving fresh, honest chicken & real hand-cut tjips.",
  },
  {
    year: 'HILLCREST',
    text: "Led hands-on by Nonto Nzama and our local crew at Shop 5, The Junction, 5 Inanda Road, Hillcrest.",
  },
  {
    year: 'TODAY',
    text: '10 Afro’s shops across KwaZulu-Natal & Pretoria — with Hillcrest offering true in-store menu prices, fast counter collection, and our own direct local delivery riders.',
  },
];

export const AboutView: React.FC<AboutViewProps> = ({ onNavigate }) => {
  const { setOrderMode } = useCart();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOrderDirect = (mode: 'delivery' | 'collection') => {
    setOrderMode(mode);
    onNavigate('menu');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white text-black selection:bg-[#FFFF00] selection:text-black w-full max-w-full overflow-x-clip">
      {/* ── 1. YELLOW INTRO BANNER (Exact afroschicken.co.za/about .intro) ── */}
      <section className="w-full bg-[#FFFF00] text-black pt-[64px] pb-[32px] px-[20px] md:pt-[88px] md:pb-[40px] md:px-[40px] xl:pt-[104px] xl:pb-[48px] xl:px-[64px]">
        <div className="w-full flex flex-col lg:flex-row lg:items-end justify-between gap-[32px] xl:gap-[64px]">
          <h1 className="font-black-grotesque text-[60px] md:text-[88px] xl:text-[120px] uppercase leading-[0.86] tracking-[0.01em] text-black">
            ABOUT
            <br />
            US
          </h1>

          <div className="max-w-[460px]">
            <p className="text-[16px] xl:text-[17px] font-normal uppercase tracking-[0.02em] leading-[1.4] text-black">
              AFRO&apos;S CHICKEN SHOP WAS FOUNDED IN 2012 AS A FOOD TRUCK IN DURBAN. WE&apos;RE A PROUDLY LOCAL CHICKEN
              SHOP THAT BELIEVES IN SERVING FRESH, UNCOMPLICATED FOOD MADE WELL WITH THE BEST INGREDIENTS — RIGHT HERE
              AT THE JUNCTION, HILLCREST.
            </p>
          </div>
        </div>
      </section>

      {/* ── 2. OUR MANTRA STATEMENT (Exact .statement: FRESH SIMPLE TASTY) ── */}
      <section className="bg-white py-[56px] px-[20px] md:py-[72px] md:px-[40px] xl:py-[96px] xl:px-[64px] text-center">
        <p className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-black mb-[24px]">
          OUR MANTRA
        </p>
        <h2 className="font-black-grotesque text-[44px] md:text-[64px] xl:text-[96px] font-black uppercase leading-[0.92] tracking-[0.01em] text-black">
          FRESH <em className="not-italic afros-greet-outline">SIMPLE</em> TASTY
        </h2>
      </section>

      {/* ── 3. HOW WE COOK — LIGHT GREY SPLIT PANEL (Exact .block--panel .split) ── */}
      <section className="bg-[#F3F4F4] py-[56px] px-[20px] md:py-[72px] md:px-[40px] xl:py-[96px] xl:px-[64px]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-[48px] xl:gap-[96px] items-center">
          <div className="aspect-[4/5] rounded-[6px] overflow-hidden bg-[#E3E3E3]">
            <img
              src="/assets/afros/official/images/feature/about-burger.jpg"
              alt="A flame-grilled chicken burger held up in an Afro's shop"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>

          <div>
            <div className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-black">
              HOW WE COOK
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
            <h2 className="font-black-grotesque text-[34px] md:text-[44px] xl:text-[56px] font-black uppercase leading-[0.9] tracking-[0.02em] text-black">
              NO SHORTCUTS.
              <br />
              JUST PROPER FOOD.
            </h2>
            <div className="mt-[32px] space-y-[20px] text-[17px] xl:text-[19px] font-normal leading-[1.55] text-[#4D4D4D]">
              <p>At Afro&apos;s, we keep things simple — because simple, done right, is our mantra.</p>
              <p>
                We use fresh, locally sourced ingredients &amp; a small, focused menu to make sure every meal is
                consistent, high-quality, &amp; full of flavour. No shortcuts. No unnecessary additives.{' '}
                <strong className="text-black font-bold">Just proper food.</strong>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. MADE FRESH, EVERY DAY. (3 Official Hover-Yellow Tiles) ── */}
      <section className="bg-white py-[56px] px-[20px] md:py-[72px] md:px-[40px] xl:py-[96px] xl:px-[64px]">
        <header className="grid justify-items-center text-center mb-[40px] md:mb-[48px] xl:mb-[64px]">
          <div className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-black mb-[16px]">
            WHAT GOES ON THE PLATE
          </div>
          <h2 className="font-black-grotesque text-[44px] md:text-[64px] xl:text-[88px] font-black uppercase leading-[0.9] tracking-[0.02em] text-black">
            MADE FRESH,
            <br />
            EVERY DAY.
          </h2>
          <svg
            width="78"
            height="16"
            viewBox="0 0 78 16"
            fill="none"
            aria-hidden="true"
            className="mt-[24px] block"
          >
            <path
              d="M2 13L11 4L20 13L29 4L38 13L47 4L56 13L65 4L74 13"
              stroke="#000000"
              strokeWidth="4.5"
              strokeLinecap="butt"
            />
          </svg>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-[24px]">
          {DAILY_PILLARS.map((tile) => (
            <article
              key={tile.num}
              className="border-2 border-black rounded-[6px] p-[24px] xl:p-[32px] bg-white hover:bg-[#FFFF00] hover:-translate-y-[6px] transition-all duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] grid content-start gap-[16px]"
            >
              <span className="font-black-grotesque text-[48px] xl:text-[56px] font-black leading-none text-black">
                {tile.num}
              </span>
              <h3 className="font-black-grotesque text-[22px] xl:text-[24px] font-black uppercase leading-[1.05] tracking-[0.04em] text-black">
                {tile.title}
              </h3>
              <p className="text-[16px] font-normal leading-[1.5] text-[#4D4D4D]">{tile.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── 5. BRIGHT YELLOW SPLIT BAND (Exact .block--yellow + Hillcrest Hero Team Photo) ── */}
      <section className="bg-[#FFFF00] text-black py-[56px] px-[20px] md:py-[72px] md:px-[40px] xl:py-[96px] xl:px-[64px]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-[48px] xl:gap-[96px] items-center">
          <div>
            <div className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-black">
              EVERYTHING WE DO IS BUILT AROUND ONE IDEA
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
            <h2 className="font-black-grotesque text-[34px] md:text-[44px] xl:text-[56px] font-black uppercase leading-[0.9] tracking-[0.02em] text-black">
              RESTAURANT-QUALITY
              <br />
              FOOD — WITHOUT
              <br />
              THE WAIT.
            </h2>
            <p className="mt-[32px] text-[17px] xl:text-[19px] font-normal leading-[1.55] text-black max-w-lg">
              Because when you&apos;re short on time, you shouldn&apos;t have to compromise on taste. At Afro&apos;s
              Hillcrest, our team is the heartbeat of every fresh meal we serve.
            </p>
          </div>

          <div className="relative aspect-[4/3] rounded-[6px] overflow-hidden bg-[#E3E3E3]">
            <img
              src={getCdnUrl('/assets/afros/team/our-team-hero.webp')}
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/assets/afros/official/images/feature/about-staff.jpg';
              }}
              alt="Afro's Chicken Shop Hillcrest Team"
              loading="lazy"
              className="w-full h-full object-cover"
            />
            <span className="absolute left-0 top-[24px] bg-black text-[#FFFF00] py-[10px] px-[24px] rounded-r-[6px] text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2]">
              AFRO&apos;S HILLCREST
            </span>
          </div>
        </div>
      </section>

      {/* ── 6. MEET OUR HILLCREST TEAM (Hillcrest S1–S4 Photos in Official Afro's Card System) ── */}
      <section className="bg-[#F3F4F4] py-[56px] px-[20px] md:py-[72px] md:px-[40px] xl:py-[96px] xl:px-[64px]">
        <header className="grid justify-items-center text-center mb-[40px] md:mb-[48px] xl:mb-[64px]">
          <div className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-black mb-[16px]">
            THE FAMILY BEHIND THE GRILL
          </div>
          <h2 className="font-black-grotesque text-[44px] md:text-[64px] xl:text-[88px] font-black uppercase leading-[0.9] tracking-[0.02em] text-black">
            OUR HILLCREST
            <br />
            TEAM.
          </h2>
          <svg
            width="78"
            height="16"
            viewBox="0 0 78 16"
            fill="none"
            aria-hidden="true"
            className="mt-[24px] block"
          >
            <path
              d="M2 13L11 4L20 13L29 4L38 13L47 4L56 13L65 4L74 13"
              stroke="#000000"
              strokeWidth="4.5"
              strokeLinecap="butt"
            />
          </svg>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-[24px] xl:gap-[32px]">
          {HILLCREST_TEAM_CARDS.map((card) => (
            <article
              key={card.title}
              className="group rounded-[6px] overflow-hidden border-2 border-black bg-white flex flex-col"
            >
              <div className="relative aspect-[16/10] bg-[#E3E3E3] overflow-hidden">
                <img
                  src={getCdnUrl(card.image)}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = card.image;
                  }}
                  alt={card.title}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                />
                <span className="absolute left-0 top-[20px] bg-black text-[#FFFF00] py-[8px] px-[20px] rounded-r-[6px] text-[11px] font-normal uppercase tracking-[0.25em] leading-[1.2]">
                  {card.tag}
                </span>
              </div>
              <div className="p-[24px] xl:p-[32px] space-y-[10px]">
                <h3 className="font-black-grotesque text-[24px] xl:text-[28px] font-black uppercase leading-[1.05] tracking-[0.02em] text-black">
                  {card.title}
                </h3>
                <p className="text-[15px] xl:text-[16px] font-normal leading-[1.55] text-[#4D4D4D]">{card.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── 7. OUR STORY TIMELINE ROWS (Exact .rows format) ── */}
      <section className="bg-white py-[56px] px-[20px] md:py-[72px] md:px-[40px] xl:py-[96px] xl:px-[64px]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-[48px] xl:gap-[96px] items-start">
          <div>
            <div className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-black">
              OUR STORY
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
            <h2 className="font-black-grotesque text-[34px] md:text-[44px] xl:text-[56px] font-black uppercase leading-[0.9] tracking-[0.02em] text-black">
              FROM A FOOD TRUCK
              <br />
              TO YOUR LOCAL
              <br />
              CHICKEN SHOP.
            </h2>
          </div>

          <ol className="list-none p-0 m-0 border-b-2 border-black">
            {STORY_ROWS.map((row) => (
              <li
                key={row.year}
                className="grid grid-cols-[96px_1fr] sm:grid-cols-[120px_1fr] gap-[16px] sm:gap-[24px] items-baseline py-[20px] border-t-2 border-black text-[16px] sm:text-[19px] font-bold leading-[1.4] text-black"
              >
                <span className="font-black-grotesque text-[14px] sm:text-[16px] font-black uppercase tracking-[0.08em] text-[#4D4D4D]">
                  {row.year}
                </span>
                <span>{row.text}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── 8. BLACK "HUNGRY YET? ORDER NOW." STRIP (Direct Delivery & Collection) ── */}
      <section className="bg-black text-white px-[20px] md:px-[40px] xl:px-[64px] pt-[48px] md:pt-[64px] pb-[8px]">
        <div className="w-full flex flex-col md:flex-row md:items-center justify-between gap-[24px]">
          <h2 className="font-black-grotesque text-[32px] sm:text-[40px] xl:text-[48px] font-black uppercase leading-[0.95] tracking-[0.02em] text-white">
            HUNGRY YET? <span className="text-[#FFFF00]">ORDER NOW.</span>
          </h2>
          <div className="flex flex-wrap items-center gap-[10px]">
            <button
              type="button"
              onClick={() => handleOrderDirect('delivery')}
              className="h-[48px] px-[20px] rounded-[6px] bg-[#FFFF00] hover:bg-white text-black font-black text-[13px] sm:text-[14px] uppercase tracking-[0.06em] inline-flex items-center gap-[8px] transition-colors cursor-pointer"
            >
              <span>DIRECT DELIVERY</span>
            </button>
            <button
              type="button"
              onClick={() => handleOrderDirect('collection')}
              className="h-[48px] px-[20px] rounded-[6px] bg-[#FFFF00] hover:bg-white text-black font-black text-[13px] sm:text-[14px] uppercase tracking-[0.06em] inline-flex items-center gap-[8px] transition-colors cursor-pointer"
            >
              <span>COLLECTION</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

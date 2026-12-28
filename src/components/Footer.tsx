import React from 'react';
import { SOCIAL_LINKS } from '../data/stores';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { LegalTab } from './LegalModal';
import { PageView } from '../types';
import { useCart } from '../context/CartContext';

interface FooterProps {
  onOpenLegal: (tab: LegalTab) => void;
  onNavigate?: (view: PageView) => void;
  onOpenStaffLogin?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenLegal, onNavigate, onOpenStaffLogin }) => {
  const { setOrderMode } = useCart();

  const handleNav = (view: PageView) => {
    if (onNavigate) {
      onNavigate(view);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <footer className="bg-black text-white pt-[56px] px-[20px] pb-[96px] md:pt-[72px] md:px-[40px] md:pb-[48px] xl:pt-[96px] xl:px-[64px] xl:pb-[48px]">
      <div className="w-full">
        {/* Top 4-Column Grid — exact .footer__top: 1.3fr 1fr 1fr 1.2fr */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr] gap-[32px] lg:gap-[48px] pb-[48px] lg:pb-[64px]">
          {/* Col 1: LET'S GET SOCIAL */}
          <div>
            <div className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-[#FFFF00] mb-[24px]">
              LET&apos;S GET SOCIAL
            </div>
            <div className="flex items-center gap-[8px]">
              <a
                href={SOCIAL_LINKS.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Afro's Chicken Hillcrest on Facebook"
                className="w-[44px] h-[44px] rounded-[6px] border-2 border-white text-white hover:bg-[#FFFF00] hover:border-[#FFFF00] hover:text-black grid place-items-center transition-colors duration-300"
              >
                <svg viewBox="0 0 24 24" className="w-[22px] h-[22px]" fill="currentColor" aria-hidden="true">
                  <path d="M12 2a10 10 0 0 0-1.6 19.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 12 2z" />
                </svg>
              </a>
              <a
                href="https://www.instagram.com/AfrosChicken/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Afro's Chicken on Instagram"
                className="w-[44px] h-[44px] rounded-[6px] border-2 border-white text-white hover:bg-[#FFFF00] hover:border-[#FFFF00] hover:text-black grid place-items-center transition-colors duration-300"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-[22px] h-[22px]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
                </svg>
              </a>
            </div>
          </div>

          {/* Col 2: EAT */}
          <div>
            <div className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-[#FFFF00] mb-[24px]">
              EAT
            </div>
            <ul className="list-none p-0 m-0">
              <li className="text-[14px] font-bold uppercase tracking-[0.14em] leading-[2.3]">
                <button
                  type="button"
                  onClick={() => handleNav('menu')}
                  className="text-white hover:text-[#FFFF00] transition-colors cursor-pointer uppercase"
                >
                  MENU
                </button>
              </li>
              <li className="text-[14px] font-bold uppercase tracking-[0.14em] leading-[2.3]">
                <button
                  type="button"
                  onClick={() => {
                    setOrderMode('delivery');
                    handleNav('menu');
                  }}
                  className="text-white hover:text-[#FFFF00] transition-colors cursor-pointer uppercase"
                >
                  DIRECT DELIVERY
                </button>
              </li>
              <li className="text-[14px] font-bold uppercase tracking-[0.14em] leading-[2.3]">
                <button
                  type="button"
                  onClick={() => {
                    setOrderMode('collection');
                    handleNav('menu');
                  }}
                  className="text-white hover:text-[#FFFF00] transition-colors cursor-pointer uppercase"
                >
                  COLLECTION
                </button>
              </li>
              <li className="text-[14px] font-bold uppercase tracking-[0.14em] leading-[2.3]">
                <button
                  type="button"
                  onClick={() => handleNav('functions')}
                  className="text-white hover:text-[#FFFF00] transition-colors cursor-pointer uppercase"
                >
                  FUNCTIONS
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: AFRO'S */}
          <div>
            <div className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-[#FFFF00] mb-[24px]">
              AFRO&apos;S
            </div>
            <ul className="list-none p-0 m-0">
              <li className="text-[14px] font-bold uppercase tracking-[0.14em] leading-[2.3]">
                <button
                  type="button"
                  onClick={() => handleNav('about')}
                  className="text-white hover:text-[#FFFF00] transition-colors cursor-pointer uppercase"
                >
                  ABOUT US
                </button>
              </li>
              <li className="text-[14px] font-bold uppercase tracking-[0.14em] leading-[2.3]">
                <button
                  type="button"
                  onClick={() => handleNav('review')}
                  className="text-white hover:text-[#FFFF00] transition-colors cursor-pointer uppercase"
                >
                  REVIEWS &amp; WIN
                </button>
              </li>
              <li className="text-[14px] font-bold uppercase tracking-[0.14em] leading-[2.3]">
                <button
                  type="button"
                  onClick={() => handleNav('track')}
                  className="text-white hover:text-[#FFFF00] transition-colors cursor-pointer uppercase"
                >
                  TRACK ORDER
                </button>
              </li>
              <li className="text-[14px] font-bold uppercase tracking-[0.14em] leading-[2.3]">
                <button
                  type="button"
                  onClick={() => handleNav('contact')}
                  className="text-white hover:text-[#FFFF00] transition-colors cursor-pointer uppercase"
                >
                  CONTACT
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: FIND OUR SHOP IN HILLCREST */}
          <div>
            <div className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-[#FFFF00] mb-[24px]">
              FIND US IN HILLCREST
            </div>
            <ul className="list-none p-0 m-0">
              <li className="text-[14px] font-bold uppercase tracking-[0.14em] leading-[2.3]">
                <em className="italic">SHOP 5, THE JUNCTION</em>
              </li>
              <li className="text-[14px] font-bold uppercase tracking-[0.14em] leading-[2.3]">
                <em className="italic">5 INANDA RD, HILLCREST</em>
              </li>
              <li className="text-[14px] font-bold uppercase tracking-[0.14em] leading-[2.3]">
                <a href={SOCIAL_LINKS.phoneDirect} className="hover:text-[#FFFF00] transition-colors">
                  <em className="italic">078 905 7975</em>
                </a>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => {
                setOrderMode('delivery');
                handleNav('menu');
              }}
              className="mt-[16px] inline-flex items-center gap-[8px] h-[52px] px-[32px] border-2 border-white rounded-[6px] text-[14px] font-bold uppercase tracking-[0.14em] text-white hover:bg-[#FFFF00] hover:border-[#FFFF00] hover:text-black transition-colors duration-300 cursor-pointer"
            >
              <span>ORDER DIRECT</span>
              <ArrowRight className="w-[18px] h-[18px] stroke-[2.2]" />
            </button>
          </div>
        </div>

        {/* Massive Edge-to-Edge Official White AFRO'S™ Wordmark (Exact .footer__mark) */}
        <div className="border-t border-white pt-[48px] select-none">
          <img
            src="/assets/afros/official/logos/afros-secondary-white.svg"
            alt="Afro's Chicken Shop"
            className="w-full h-auto block"
          />
        </div>

        {/* Bottom Copyright, Legal Links & Yellow Chip (Exact .footer__legal) */}
        <div className="mt-[32px] flex flex-col sm:flex-row sm:items-center justify-between gap-y-[16px] gap-x-[32px] flex-wrap text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-[#FFFF00]">
          <span>&copy; AFRO&apos;S CHICKEN SHOP HILLCREST {new Date().getFullYear()}. ALL RIGHTS RESERVED.</span>

          <span className="whitespace-nowrap">
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="text-inherit hover:underline underline-offset-[3px] cursor-pointer uppercase"
            >
              TERMS
            </button>
            {' \u00A0·\u00A0 '}
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="text-inherit hover:underline underline-offset-[3px] cursor-pointer uppercase"
            >
              PRIVACY
            </button>
            {' \u00A0·\u00A0 '}
            <button
              type="button"
              onClick={() => onOpenLegal('paia')}
              className="text-inherit hover:underline underline-offset-[3px] cursor-pointer uppercase"
            >
              PAIA
            </button>
            {' \u00A0·\u00A0 '}
            <button
              type="button"
              onClick={() => onOpenLegal('refunds')}
              className="text-inherit hover:underline underline-offset-[3px] cursor-pointer uppercase"
            >
              REFUNDS
            </button>
          </span>

          <div className="flex items-center gap-[10px]">
            <span className="bg-[#FFFF00] text-black py-[6px] px-[12px] whitespace-nowrap font-normal">
              LEKKER IN HILLCREST
            </span>
            {onOpenStaffLogin && (
              <button
                type="button"
                onClick={onOpenStaffLogin}
                className="inline-flex items-center gap-1 py-[5px] px-[10px] border border-white/25 hover:border-[#FFFF00] text-zinc-400 hover:text-[#FFFF00] text-[10px] tracking-[0.18em] cursor-pointer transition-colors"
                title="Admin / Kitchen / Driver Portal"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>STAFF</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};

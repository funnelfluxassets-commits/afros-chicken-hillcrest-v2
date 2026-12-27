import React from 'react';
import { SOCIAL_LINKS, STORES } from '../data/stores';
import { FacebookIcon } from './icons/FacebookIcon';
import { MapPin, Phone, Clock, ShieldCheck, Download, MessageCircle } from 'lucide-react';
import { triggerPWAInstallPrompt, isRunningAsInstalledPWA } from './PWAInstallBanner';
import { LegalTab } from './LegalModal';
import { PageView } from '../types';
import { Capacitor } from '@capacitor/core';
import { useCart } from '../context/CartContext';

interface FooterProps {
  onOpenLegal: (tab: LegalTab) => void;
  onNavigate?: (view: PageView) => void;
  onOpenStaffLogin?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenLegal, onNavigate, onOpenStaffLogin }) => {
  const store = STORES[0];
  const { setOrderMode } = useCart();
  const isInstalledApp = Capacitor.isNativePlatform() || isRunningAsInstalledPWA();

  const handleNav = (view: PageView) => {
    if (onNavigate) {
      onNavigate(view);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <footer className="bg-black text-zinc-300 pt-14 pb-24 md:pb-12 relative overflow-hidden">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        {/* 4-Column Grid matching afroschicken.co.za footer */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/15">
          {/* Col 1: LET'S GET SOCIAL */}
          <div className="space-y-4">
            <h4 className="font-black-grotesque text-xs uppercase tracking-[0.22em] text-[#FFFF00]">
              LET&apos;S GET SOCIAL
            </h4>
            <p className="font-medium-grotesque text-xs text-zinc-400 leading-relaxed">
              Fresh never-frozen flame-grilled chicken &amp; hand-cut tjips at The Junction, Hillcrest.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href={SOCIAL_LINKS.facebook}
                target="_blank"
                rel="noreferrer"
                aria-label="Afro's Chicken Hillcrest Facebook"
                className="w-11 h-11 rounded-[6px] border-2 border-white/30 hover:border-[#FFFF00] hover:bg-[#FFFF00] hover:text-black text-white flex items-center justify-center transition-colors"
              >
                <FacebookIcon className="w-4 h-4" />
              </a>
              <a
                href={SOCIAL_LINKS.whatsappDirect}
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp Afro's Chicken Hillcrest"
                className="w-11 h-11 rounded-[6px] border-2 border-white/30 hover:border-[#FFFF00] hover:bg-[#FFFF00] hover:text-black text-white flex items-center justify-center transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
              <a
                href={SOCIAL_LINKS.phoneDirect}
                aria-label="Call Afro's Chicken Hillcrest"
                className="w-11 h-11 rounded-[6px] border-2 border-white/30 hover:border-[#FFFF00] hover:bg-[#FFFF00] hover:text-black text-white flex items-center justify-center transition-colors"
              >
                <Phone className="w-4 h-4" />
              </a>
            </div>
            {!isInstalledApp && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => triggerPWAInstallPrompt('footer_v2')}
                  className="px-4 py-2.5 rounded-[6px] border-2 border-[#FFFF00] bg-[#FFFF00] hover:bg-white hover:border-white text-black font-black-grotesque text-xs uppercase tracking-[0.12em] inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Our App</span>
                </button>
              </div>
            )}
          </div>

          {/* Col 2: EAT */}
          <div className="space-y-3">
            <h4 className="font-black-grotesque text-xs uppercase tracking-[0.22em] text-[#FFFF00]">
              EAT
            </h4>
            <ul className="space-y-2.5 text-sm font-bold">
              <li>
                <button
                  type="button"
                  onClick={() => handleNav('menu')}
                  className="text-zinc-200 hover:text-[#FFFF00] transition-colors cursor-pointer uppercase tracking-wider text-xs"
                >
                  Full Menu
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setOrderMode('delivery');
                    handleNav('menu');
                  }}
                  className="text-zinc-200 hover:text-[#FFFF00] transition-colors cursor-pointer uppercase tracking-wider text-xs"
                >
                  Direct Delivery (Save 10%)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setOrderMode('collection');
                    handleNav('menu');
                  }}
                  className="text-zinc-200 hover:text-[#FFFF00] transition-colors cursor-pointer uppercase tracking-wider text-xs"
                >
                  Store Collection
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleNav('functions')}
                  className="text-zinc-200 hover:text-[#FFFF00] transition-colors cursor-pointer uppercase tracking-wider text-xs"
                >
                  Functions &amp; Catering
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: AFRO'S HILLCREST */}
          <div className="space-y-3">
            <h4 className="font-black-grotesque text-xs uppercase tracking-[0.22em] text-[#FFFF00]">
              AFRO&apos;S HILLCREST
            </h4>
            <ul className="space-y-2.5 text-sm font-bold">
              <li>
                <button
                  type="button"
                  onClick={() => handleNav('about')}
                  className="text-zinc-200 hover:text-[#FFFF00] transition-colors cursor-pointer uppercase tracking-wider text-xs"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleNav('review')}
                  className="text-zinc-200 hover:text-[#FFFF00] transition-colors cursor-pointer uppercase tracking-wider text-xs"
                >
                  Reviews &amp; Win
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleNav('contact')}
                  className="text-zinc-200 hover:text-[#FFFF00] transition-colors cursor-pointer uppercase tracking-wider text-xs"
                >
                  Contact
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleNav('track')}
                  className="text-zinc-200 hover:text-[#FFFF00] transition-colors cursor-pointer uppercase tracking-wider text-xs"
                >
                  Track Your Order
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: FIND OUR SHOP */}
          <div className="space-y-3">
            <h4 className="font-black-grotesque text-xs uppercase tracking-[0.22em] text-[#FFFF00]">
              FIND OUR SHOP
            </h4>
            <div className="space-y-2.5 text-xs text-zinc-300 font-medium-grotesque">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#FFFF00] shrink-0 mt-0.5" />
                <span>
                  {store.address}, {store.city}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#FFFF00] shrink-0" />
                <a href={SOCIAL_LINKS.phoneDirect} className="hover:text-[#FFFF00] font-bold">
                  {store.phone}
                </a>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#FFFF00] shrink-0 mt-0.5" />
                <span>{store.hours}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Yellow Brand Wordmark (Signature afroschicken.co.za footer element) */}
        <div className="py-8 sm:py-10 border-b border-white/15 text-center select-none overflow-hidden">
          <div className="font-black-grotesque text-4xl sm:text-6xl md:text-7xl lg:text-[92px] leading-none uppercase tracking-tight text-[#FFFF00]">
            AFRO&apos;S CHICKEN SHOP
          </div>
        </div>

        {/* Bottom Copyright, Legal, Chip & Staff Portal Login */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-2">
            <span>&copy; Afro&apos;s Chicken Shop Hillcrest {new Date().getFullYear()}</span>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="hover:text-[#FFFF00] cursor-pointer"
            >
              Terms
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-[#FFFF00] cursor-pointer"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('popia')}
              className="hover:text-[#FFFF00] cursor-pointer"
            >
              PAIA / POPIA
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full bg-[#FFFF00] text-black font-black-grotesque text-[11px] uppercase tracking-[0.14em]">
              LEKKER IN HILLCREST
            </span>
            {onOpenStaffLogin && (
              <button
                type="button"
                onClick={onOpenStaffLogin}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] border border-white/15 hover:border-[#FFFF00] text-zinc-400 hover:text-[#FFFF00] text-[11px] font-bold cursor-pointer transition-colors"
                title="Admin / Kitchen / Driver Portal"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Staff</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};

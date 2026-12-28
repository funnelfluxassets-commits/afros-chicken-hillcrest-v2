import React, { useState, useEffect } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { LegalTab } from './LegalModal';

interface CookieBannerProps {
  onOpenPrivacyPolicy: (tab: LegalTab) => void;
}

export const COOKIE_RESOLVED_EVENT = 'afros:cookie-resolved';

export const CookieBanner: React.FC<CookieBannerProps> = ({ onOpenPrivacyPolicy }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    try {
      const consent = localStorage.getItem('afros_cookie_consent');
      if (!consent) {
        const timer = setTimeout(() => setIsVisible(true), 1200);
        return () => clearTimeout(timer);
      }
    } catch {}
  }, []);

  const handleAccept = () => {
    try {
      localStorage.setItem('afros_cookie_consent', 'accepted');
    } catch {}
    setIsVisible(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(COOKIE_RESOLVED_EVENT));
    }
  };

  if (!isVisible) return null;

  return (
    <div className="fixed left-3 right-3 bottom-[74px] lg:bottom-6 sm:left-6 sm:right-auto sm:max-w-md z-40 animate-slideUp">
      {/* Matched sleek black + yellow-border horizontal card design (same as Download App card) */}
      <div className="bg-black/95 backdrop-blur-xl border-2 border-[#FFD100]/60 rounded-2xl p-3.5 sm:p-4 shadow-2xl shadow-black/90 flex items-center justify-between gap-3 text-white">
        {/* Icon & Text */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#FFD100] text-black shrink-0 shadow-md shadow-amber-950/60 flex items-center justify-center border border-black/20">
            <ShieldCheck className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-black text-xs sm:text-sm text-white truncate">
                Cookie &amp; Privacy
              </span>
              <span className="text-[9px] bg-[#FFD100] text-black font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider shrink-0">
                POPIA
              </span>
            </div>
            <p className="text-[11px] text-zinc-300 truncate mt-0.5">
              Essential cookies for orders &bull;{' '}
              <button
                type="button"
                onClick={() => onOpenPrivacyPolicy('privacy')}
                className="text-[#FFD100] hover:underline font-bold cursor-pointer"
              >
                Privacy Policy
              </button>
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleAccept}
            className="px-3.5 py-2 rounded-xl bg-[#FFD100] hover:bg-[#ffe14d] text-black font-black text-xs uppercase tracking-wider transition-all cursor-pointer active:scale-95 whitespace-nowrap"
          >
            GOT IT
          </button>
          <button
            type="button"
            onClick={handleAccept}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white transition-colors cursor-pointer"
            aria-label="Dismiss cookie notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

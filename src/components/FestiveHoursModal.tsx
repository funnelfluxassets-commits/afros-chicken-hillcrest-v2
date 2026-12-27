import React, { useState, useEffect } from 'react';
import { Calendar, Clock, X, Sparkles } from 'lucide-react';
import { isFestiveSeasonPopupActive } from '../services/storeHours';

const SESSION_DISMISS_KEY = 'afros_festive_hours_dismissed_2026';

export const FestiveHoursModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (!isFestiveSeasonPopupActive()) return false;
    try {
      return sessionStorage.getItem(SESSION_DISMISS_KEY) !== 'true';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    try {
      sessionStorage.setItem(SESSION_DISMISS_KEY, 'true');
    } catch {}
    setIsOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="festive-hours-title"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-[#111115] border-2 border-[#FFD100] shadow-2xl overflow-hidden text-white">
        {/* Top Accent Strip */}
        <div className="h-2 w-full bg-[#FFD100]" />

        {/* Close X Button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close festive hours notice"
          className="absolute top-4 right-4 p-2 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="px-6 pt-6 pb-4 text-center border-b border-white/10 bg-[#16161c]">
          <img
            src="/assets/afros/logos/afros-logo-round-yellow-bg-300x300.png"
            alt="Afro's Chicken Shop Hillcrest"
            className="w-16 h-16 rounded-full mx-auto mb-3 shadow-lg border-2 border-[#FFD100]"
          />
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFD100]/15 border border-[#FFD100]/40 text-[#FFD100] text-[11px] font-black uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Festive Season Notice</span>
          </div>
          <h2 id="festive-hours-title" className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Holiday Trading Hours
          </h2>
          <p className="text-xs text-zinc-400 font-semibold mt-1">
            Afro&apos;s Chicken Shop &bull; The Junction, Hillcrest
          </p>
        </div>

        {/* Schedule List */}
        <div className="p-5 sm:p-6 space-y-2.5">
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/10">
            <span className="text-sm font-bold text-zinc-200 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#FFD100]" />
              24 December
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#FFD100]/15 border border-[#FFD100]/40 text-[#FFD100] text-xs font-black">
              8:00am – 5:00pm
            </span>
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-rose-950/30 border border-rose-500/30">
            <span className="text-sm font-bold text-zinc-200 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-rose-400" />
              25 December
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-rose-600/25 border border-rose-500/40 text-rose-300 text-xs font-black uppercase tracking-wide">
              Closed
            </span>
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-rose-950/30 border border-rose-500/30">
            <span className="text-sm font-bold text-zinc-200 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-rose-400" />
              26 December
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-rose-600/25 border border-rose-500/40 text-rose-300 text-xs font-black uppercase tracking-wide">
              Closed
            </span>
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/10">
            <span className="text-sm font-bold text-zinc-200 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#FFD100]" />
              31 December
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#FFD100]/15 border border-[#FFD100]/40 text-[#FFD100] text-xs font-black">
              8:00am – 5:00pm
            </span>
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-rose-950/30 border border-rose-500/30">
            <span className="text-sm font-bold text-zinc-200 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-rose-400" />
              1 January
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-rose-600/25 border border-rose-500/40 text-rose-300 text-xs font-black uppercase tracking-wide">
              Closed
            </span>
          </div>

          {/* Flexible Hours Note */}
          <div className="mt-3 p-3.5 rounded-xl bg-amber-500/10 border border-[#FFD100]/30 text-left space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-black text-[#FFD100] uppercase tracking-wide">
              <Clock className="w-3.5 h-3.5" />
              <span>27 – 30 December Note</span>
            </div>
            <p className="text-xs text-zinc-200 leading-relaxed font-medium">
              Trading hours between <strong>27 and 30 December</strong> will be adjusted depending on how busy the store is.
            </p>
            <p className="text-[11px] text-zinc-400 pt-0.5">
              On 5:00pm early-close days, last online Delivery is <strong>4:15pm</strong> &amp; last Collection is <strong>4:45pm</strong>.
            </p>
          </div>

          {/* Mandatory Continue Button */}
          <button
            type="button"
            onClick={handleClose}
            className="w-full mt-2 py-3.5 px-5 rounded-2xl bg-[#FFD100] hover:bg-[#ffe14d] text-black font-black text-sm uppercase tracking-wider shadow-lg transition-transform active:scale-[0.98] cursor-pointer"
          >
            Got It — Continue to Menu
          </button>
        </div>
      </div>
    </div>
  );
};

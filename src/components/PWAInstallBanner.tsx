import React, { useState, useEffect } from 'react';
import { Download, X, Share, PlusSquare, Sparkles, Smartphone, MoreVertical } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { logDirectAction } from '../services/analyticsService';
import { COOKIE_RESOLVED_EVENT } from './CookieBanner';

const MANUAL_INSTALL_EVENT = 'afros:open-pwa-install';

/**
 * Returns true if the user is already running inside the installed Home Screen App (standalone PWA).
 */
export function isRunningAsInstalledPWA(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true
  );
}

/**
 * Manually trigger the Afro's Web App install prompt (native 1-tap on Android when available,
 * or clean 2-step visual "Add to Home Screen" guide on iPhone / any browser).
 */
export function triggerPWAInstallPrompt(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(MANUAL_INSTALL_EVENT));
}

export const PWAInstallBanner: React.FC = () => {
  const { totalItemCount } = useCart();
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [isInstalled, setIsInstalled] = useState(() => isRunningAsInstalledPWA());

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (isRunningAsInstalledPWA()) {
      setIsInstalled(true);
      return;
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const isAppleDevice = /iphone|ipad|ipod/.test(ua) && !(window as any).MSStream;
    const isSafari = ua.includes('safari') && !ua.includes('crios') && !ua.includes('fxios');
    if (isAppleDevice) {
      setIsIOS(true);
    }

    let wasDismissedRecently = false;
    try {
      const dismissed = localStorage.getItem('afros_pwa_dismissed_until');
      if (dismissed && Number(dismissed) > Date.now()) {
        wasDismissedRecently = true;
      }
    } catch {}

    const hasCookieConsent = () => {
      try {
        return Boolean(localStorage.getItem('afros_cookie_consent'));
      } catch {
        return true;
      }
    };

    let wantsToShow = false;
    let showTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleShowIfReady = (delayMs: number) => {
      wantsToShow = true;
      if (wasDismissedRecently || !hasCookieConsent()) return;
      if (showTimer) clearTimeout(showTimer);
      showTimer = setTimeout(() => setIsVisible(true), delayMs);
    };

    if (isAppleDevice && isSafari && !wasDismissedRecently) {
      scheduleShowIfReady(2500);
    }

    // ALWAYS capture native Android / Chrome beforeinstallprompt so manual Header/Footer buttons work even after auto-banner dismissal!
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!wasDismissedRecently) {
        scheduleShowIfReady(2000);
      }
    };

    const handleCookieResolved = () => {
      if (wantsToShow && !wasDismissedRecently) {
        if (showTimer) clearTimeout(showTimer);
        showTimer = setTimeout(() => setIsVisible(true), 800);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener(COOKIE_RESOLVED_EVENT, handleCookieResolved);

    const handleAppInstalled = () => {
      logDirectAction('appInstalls');
      setIsInstalled(true);
      setIsVisible(false);
      setShowGuideModal(false);
      setDeferredPrompt(null);
    };
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      if (showTimer) clearTimeout(showTimer);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener(COOKIE_RESOLVED_EVENT, handleCookieResolved);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    logDirectAction('appDownloadClicks');

    if (isIOS) {
      setShowGuideModal(true);
      return;
    }

    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const choiceResult = await deferredPrompt.userChoice;
        if (choiceResult.outcome === 'accepted') {
          setIsVisible(false);
          setShowGuideModal(false);
        }
        setDeferredPrompt(null);
        return;
      } catch (err) {
        console.warn('Install prompt error:', err);
      }
    }

    // Fallback when native browser prompt isn't available (e.g. Samsung Internet, Firefox, or previously dismissed):
    // Show clean 2-step "Add to Home Screen" guide modal!
    setShowGuideModal(true);
  };

  // Listen for manual Header / Footer "Get App" button clicks
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onManualTrigger = () => {
      if (isRunningAsInstalledPWA()) return;
      handleInstallClick();
    };
    window.addEventListener(MANUAL_INSTALL_EVENT, onManualTrigger);
    return () => window.removeEventListener(MANUAL_INSTALL_EVENT, onManualTrigger);
  }, [deferredPrompt, isIOS]);

  const handleDismiss = () => {
    setIsVisible(false);
    setShowGuideModal(false);
    try {
      const sevenDays = Date.now() + 7 * 24 * 60 * 60 * 1000;
      localStorage.setItem('afros_pwa_dismissed_until', String(sevenDays));
    } catch {}
  };

  if (isInstalled) return null;

  return (
    <>
      {/* Floating Bottom App Install Bar (First-time auto prompt) */}
      {isVisible && (
        <div
          className={`fixed left-3 right-3 sm:left-auto sm:right-6 lg:bottom-6 z-40 sm:max-w-md animate-slideUp transition-all duration-300 ${
            totalItemCount > 0 ? 'bottom-[136px]' : 'bottom-[74px]'
          }`}
        >
          <div className="bg-black/95 backdrop-blur-xl border-2 border-[#FFFF00]/60 rounded-2xl p-3.5 sm:p-4 shadow-2xl shadow-black/90 flex items-center justify-between gap-3 text-white">
            {/* Logo & Text */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#FFFF00] p-0.5 shrink-0 shadow-md shadow-amber-950/60 flex items-center justify-center border border-black/20">
                <img
                  src="/android-chrome-192x192.png"
                  alt="Afro's Chicken"
                  className="w-full h-full object-cover rounded-[10px]"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-xs sm:text-sm text-white truncate">
                    Install Afro&apos;s Chicken App
                  </span>
                  <span className="text-[9px] bg-[#FFFF00] text-black font-black px-1.5 py-0.2 rounded-full uppercase tracking-wider shrink-0">
                    Save 10%
                  </span>
                </div>
                <p className="text-[11px] text-zinc-300 truncate mt-0.5">
                  Order direct • No 3rd-party delivery fees
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleInstallClick}
                className="px-3.5 py-2 rounded-xl bg-[#FFFF00] hover:bg-[#ffe14d] text-black font-black text-xs uppercase tracking-wider shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-1.5 cursor-pointer border border-black/20"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Install</span>
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title="Dismiss for 7 days"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Universal 2-Step "Add Afro's App to Home Screen" Guide Modal (iOS & Android/Browser fallback) */}
      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="relative w-full max-w-sm bg-[#18181b] border-2 border-[#FFFF00]/60 rounded-3xl p-6 shadow-2xl shadow-black/90 space-y-4 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              aria-label="Close install guide"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-1 pt-1">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FFFF00]/20 text-[#FFFF00] flex items-center justify-center border border-[#FFFF00]/40">
                {isIOS ? (
                  <Sparkles className="w-6 h-6 text-[#FFFF00]" />
                ) : (
                  <Smartphone className="w-6 h-6 text-[#FFFF00]" />
                )}
              </div>
              <h3 className="text-base font-black uppercase tracking-tight text-white">
                {isIOS ? "Add Afro's App to iPhone" : "Add Afro's App to Home Screen"}
              </h3>
              <p className="text-xs text-zinc-400">
                Save 10% ordering direct — install in 2 quick steps:
              </p>
            </div>

            {isIOS ? (
              <div className="space-y-3 bg-black/60 p-3.5 rounded-2xl border border-white/5 text-xs text-zinc-300">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-blue-600/20 text-blue-400 flex items-center justify-center shrink-0 border border-blue-500/30">
                    <Share className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-white">Step 1:</span> Tap the{' '}
                    <span className="font-bold text-blue-400">Share</span> icon at the bottom of Safari.
                  </div>
                </div>

                <div className="flex items-center gap-3 border-t border-white/10 pt-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-600/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
                    <PlusSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-white">Step 2:</span> Scroll down and tap{' '}
                    <span className="font-bold text-emerald-400">&quot;Add to Home Screen&quot;</span>.
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 bg-black/60 p-3.5 rounded-2xl border border-white/5 text-xs text-zinc-300">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-[#FFFF00]/20 text-[#FFFF00] flex items-center justify-center shrink-0 border border-[#FFFF00]/30">
                    <MoreVertical className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-white">Step 1:</span> Tap your browser menu{' '}
                    <span className="font-bold text-[#FFFF00]">(⋮ or ≡)</span> in the corner of your screen.
                  </div>
                </div>

                <div className="flex items-center gap-3 border-t border-white/10 pt-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-600/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
                    <Download className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-white">Step 2:</span> Tap{' '}
                    <span className="font-bold text-emerald-400">&quot;Install App&quot;</span> or{' '}
                    <span className="font-bold text-emerald-400">&quot;Add to Home screen&quot;</span>.
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-3 rounded-xl bg-[#FFFF00] hover:bg-[#ffe14d] text-black font-black text-xs uppercase tracking-wider shadow-lg hover:brightness-105 transition-all cursor-pointer border border-black/20"
            >
              Got It, Thanks!
            </button>
          </div>
        </div>
      )}
    </>
  );
};

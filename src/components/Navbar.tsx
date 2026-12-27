import React, { useState, useEffect } from 'react';
import { ShoppingBag, Menu, X, Package, Download, Utensils, ArrowRight, Sparkles } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { DeliveryMotorbikeIcon } from './icons/DeliveryMotorbikeIcon';
import { PageView } from '../types';
import { subscribeToOrders, getCurrentOrderId } from '../services/orderService';
import { useAfrosOperatingHours } from '../services/storeHours';
import { getCdnUrl } from '../utils/cdn';
import { Capacitor } from '@capacitor/core';
import { triggerPWAInstallPrompt, isRunningAsInstalledPWA } from './PWAInstallBanner';

export interface NavbarProps {
  onOpenStoreModal?: () => void;
  currentView: PageView;
  onNavigate: (view: PageView) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentView, onNavigate }) => {
  const { totalItemCount, grandTotal, setIsCartOpen, orderMode, setOrderMode } = useCart();
  const operatingHours = useAfrosOperatingHours();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileOrderDrawerOpen, setMobileOrderDrawerOpen] = useState(false);
  const [isStuck, setIsStuck] = useState(false);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(getCurrentOrderId());

  const isStaffPortal = ['admin', 'kitchen', 'delivery', 'driver-agreement'].includes(currentView);
  const isInstalledApp = Capacitor.isNativePlatform() || isRunningAsInstalledPWA();

  // Track scroll for yellow -> black header transition (matching afroschicken.co.za .is-stuck)
  useEffect(() => {
    const onScroll = () => {
      setIsStuck(window.scrollY > 36);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Auto-switch from Delivery to Collection when Delivery closes before Collection
  useEffect(() => {
    if (!operatingHours.delivery.isOpen && operatingHours.collection.isOpen && orderMode === 'delivery') {
      setOrderMode('collection');
    }
  }, [operatingHours.delivery.isOpen, operatingHours.collection.isOpen, orderMode, setOrderMode]);

  useEffect(() => {
    const unsub = subscribeToOrders((orders) => {
      const myOrderId = getCurrentOrderId();
      if (!myOrderId) {
        setActiveOrderId(null);
        return;
      }
      const cleanMyId = myOrderId.replace('#', '').trim();
      const myOrder = orders.find(
        (o) => o.orderId === myOrderId || o.orderId?.replace('#', '').trim() === cleanMyId
      );
      if (myOrder && myOrder.status !== 'completed' && myOrder.status !== 'cancelled') {
        setActiveOrderId(myOrder.orderId);
      } else {
        setActiveOrderId(null);
      }
    });
    return unsub;
  }, []);

  const handleNav = (view: PageView) => {
    setMobileMenuOpen(false);
    setMobileOrderDrawerOpen(false);
    onNavigate(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDirectOrder = (mode: 'delivery' | 'collection') => {
    if (mode === 'delivery' && operatingHours.delivery.isOpen) {
      setOrderMode('delivery');
    } else if (mode === 'collection' && operatingHours.collection.isOpen) {
      setOrderMode('collection');
    }
    setMobileMenuOpen(false);
    setMobileOrderDrawerOpen(false);
    if (currentView !== 'menu') {
      onNavigate('menu');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (isStaffPortal) return null;

  return (
    <>
      {/* ── MAIN STICKY HEADER (Yellow at top -> Black when scrolled, matching afroschicken.co.za) ── */}
      <header
        className={`sticky top-0 z-40 transition-colors duration-300 border-b-2 border-black ${
          isStuck ? 'bg-black text-white' : 'bg-[#FFFF00] text-black'
        }`}
      >
        <div
          className={`max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 relative flex items-center justify-between transition-all duration-300 ${
            isStuck ? 'h-16 sm:h-[74px]' : 'h-[72px] sm:h-[92px]'
          }`}
        >
          {/* LEFT NAV (Desktop >= lg) */}
          <nav className="hidden lg:flex items-center gap-6 xl:gap-8">
            <button
              type="button"
              onClick={() => handleNav('menu')}
              className={`font-black-grotesque text-sm uppercase tracking-[0.14em] cursor-pointer transition-opacity hover:opacity-70 ${
                currentView === 'menu' ? (isStuck ? 'text-[#FFFF00] underline underline-offset-8 decoration-2' : 'underline underline-offset-8 decoration-2') : ''
              }`}
            >
              Menu
            </button>
            <button
              type="button"
              onClick={() => handleNav('functions')}
              className={`font-black-grotesque text-sm uppercase tracking-[0.14em] cursor-pointer transition-opacity hover:opacity-70 ${
                currentView === 'functions' ? (isStuck ? 'text-[#FFFF00] underline underline-offset-8 decoration-2' : 'underline underline-offset-8 decoration-2') : ''
              }`}
            >
              Functions
            </button>
            <button
              type="button"
              onClick={() => handleNav('about')}
              className={`font-black-grotesque text-sm uppercase tracking-[0.14em] cursor-pointer transition-opacity hover:opacity-70 ${
                currentView === 'about' ? (isStuck ? 'text-[#FFFF00] underline underline-offset-8 decoration-2' : 'underline underline-offset-8 decoration-2') : ''
              }`}
            >
              About
            </button>
            <button
              type="button"
              onClick={() => handleNav('review')}
              className={`font-black-grotesque text-sm uppercase tracking-[0.14em] cursor-pointer transition-opacity hover:opacity-70 ${
                currentView === 'review' ? (isStuck ? 'text-[#FFFF00] underline underline-offset-8 decoration-2' : 'underline underline-offset-8 decoration-2') : ''
              }`}
            >
              Reviews
            </button>
          </nav>

          {/* LEFT SLOT (Mobile/Tablet < lg): Quick Cart or Save 10% indicator */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className={`relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border-2 text-xs font-black uppercase tracking-wider cursor-pointer ${
                isStuck
                  ? 'bg-[#FFFF00] text-black border-[#FFFF00]'
                  : 'bg-black text-[#FFFF00] border-black'
              }`}
              aria-label="Open Cart"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{totalItemCount}</span>
            </button>
          </div>

          {/* CENTERED OVERHANGING CIRCULAR AFRO'S LOGO BADGE */}
          <button
            type="button"
            onClick={() => handleNav('main')}
            aria-label="Afro's Chicken Shop Hillcrest Home"
            className={`absolute left-1/2 -translate-x-1/2 z-50 rounded-full transition-all duration-300 cursor-pointer focus:outline-none ${
              isStuck
                ? 'top-2 w-[66px] h-[66px] sm:w-[88px] sm:h-[88px] ring-3 ring-black'
                : 'top-2 sm:top-2.5 w-[82px] h-[82px] sm:w-[116px] sm:h-[116px] ring-2 ring-black'
            }`}
          >
            <img
              src={getCdnUrl('/assets/afros/logos/afros-logo-round-yellow-bg-300x300.png')}
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/assets/afros/logos/afros-logo-round-yellow-bg-300x300.png';
              }}
              alt="Afro's Chicken Shop Hillcrest"
              className="w-full h-full object-contain rounded-full bg-[#FFFF00]"
            />
          </button>

          {/* RIGHT NAV & ACTIONS (Desktop >= lg) */}
          <div className="hidden lg:flex items-center gap-4 xl:gap-5">
            <button
              type="button"
              onClick={() => handleNav('contact')}
              className={`font-black-grotesque text-sm uppercase tracking-[0.14em] cursor-pointer transition-opacity hover:opacity-70 ${
                currentView === 'contact' ? (isStuck ? 'text-[#FFFF00] underline underline-offset-8 decoration-2' : 'underline underline-offset-8 decoration-2') : ''
              }`}
            >
              Contact
            </button>

            {activeOrderId && (
              <button
                type="button"
                onClick={() => handleNav('track')}
                className="px-3 py-2 rounded-[6px] border-2 border-black bg-emerald-400 text-black font-black text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer hover:bg-emerald-300"
              >
                <Package className="w-3.5 h-3.5" />
                <span>Track #{activeOrderId}</span>
              </button>
            )}

            {!isInstalledApp && (
              <button
                type="button"
                onClick={() => triggerPWAInstallPrompt('header_v2')}
                className={`px-3.5 py-2 rounded-[6px] border-2 text-xs font-black uppercase tracking-[0.12em] flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isStuck
                    ? 'border-[#FFFF00] text-[#FFFF00] hover:bg-[#FFFF00] hover:text-black'
                    : 'border-black text-black hover:bg-black hover:text-[#FFFF00]'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Get App</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className={`px-4 py-2 rounded-[6px] border-2 text-xs font-black uppercase tracking-[0.12em] flex items-center gap-2 transition-colors cursor-pointer ${
                isStuck
                  ? 'bg-[#FFFF00] text-black border-[#FFFF00] hover:bg-white hover:border-white'
                  : 'bg-black text-[#FFFF00] border-black hover:bg-white hover:text-black'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{totalItemCount > 0 ? `Cart (${totalItemCount}) • R${grandTotal.toFixed(0)}` : 'Order Direct'}</span>
            </button>
          </div>

          {/* RIGHT HAMBURGER BUTTON (Mobile/Tablet < lg) */}
          <button
            type="button"
            onClick={() => {
              setMobileOrderDrawerOpen(false);
              setMobileMenuOpen((prev) => !prev);
            }}
            aria-label="Toggle Menu"
            className={`lg:hidden p-2 rounded-[6px] border-2 cursor-pointer transition-colors ${
              isStuck
                ? 'border-white text-white hover:bg-[#FFFF00] hover:text-black hover:border-[#FFFF00]'
                : 'border-black text-black hover:bg-black hover:text-[#FFFF00]'
            }`}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* DIRECT ORDERING & 10% SAVINGS STRIP (Visible on /menu & home below main bar) */}
        <div className="bg-black text-white border-t border-white/15">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-1.5 flex items-center justify-center gap-2 sm:gap-4 text-[11px] sm:text-xs font-black uppercase tracking-wider overflow-x-auto no-scrollbar">
            {operatingHours.deliveryManuallyEnabled ? (
              <button
                type="button"
                onClick={() => handleDirectOrder('delivery')}
                className="inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer hover:text-[#FFFF00] transition-colors"
              >
                <DeliveryMotorbikeIcon className="w-4 h-4 text-[#FFFF00] shrink-0" />
                <span className="text-[#FFFF00]">SAVE 10% ORDERING DIRECT</span>
                <span className="text-white/30">•</span>
                <span className="text-white">Hillcrest &amp; Upper Highway Delivery</span>
                <span className="hidden md:inline text-white/30">•</span>
                <span className="hidden md:inline text-zinc-300">True In-Store Menu Prices</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleDirectOrder('collection')}
                className="inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                <span className="text-rose-400">Delivery Paused (No Drivers)</span>
                <span className="text-white/30">•</span>
                <span className="text-[#FFFF00]">Store Collection Open</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ── FULL-SCREEN YELLOW HAMBURGER OVERLAY (.mnav style from afroschicken.co.za) ── */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-[#FFFF00] text-black flex flex-col overflow-y-auto animate-fadeIn">
          <div className="flex items-center justify-between px-5 py-4 border-b-2 border-black">
            <span className="font-black-grotesque text-sm uppercase tracking-[0.18em]">
              AFRO&apos;S HILLCREST
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 rounded-[6px] border-2 border-black bg-black text-[#FFFF00] cursor-pointer"
              aria-label="Close Menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 flex flex-col justify-center px-6 py-6 space-y-3">
            {(
              [
                { label: 'Home', view: 'main' },
                { label: 'Our Menu', view: 'menu' },
                { label: 'Functions & Catering', view: 'functions' },
                { label: 'About Hillcrest', view: 'about' },
                { label: 'Reviews & Win', view: 'review' },
                { label: 'Contact & Shop', view: 'contact' },
              ] as { label: string; view: PageView }[]
            ).map((item) => (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNav(item.view)}
                className={`text-left font-black-grotesque text-3xl sm:text-4xl uppercase tracking-tight py-1 border-b border-black/15 flex items-center justify-between cursor-pointer ${
                  currentView === item.view ? 'underline decoration-4 underline-offset-4' : ''
                }`}
              >
                <span>{item.label}</span>
                <ArrowRight className="w-6 h-6" />
              </button>
            ))}

            {activeOrderId && (
              <button
                type="button"
                onClick={() => handleNav('track')}
                className="text-left font-black-grotesque text-2xl uppercase tracking-tight py-2 text-emerald-950 flex items-center justify-between cursor-pointer"
              >
                <span>Track Order #{activeOrderId}</span>
                <Package className="w-6 h-6" />
              </button>
            )}
          </nav>

          {/* Bottom Direct Ordering Block (replaces Mr D / Uber Eats from franchisor drawer) */}
          <div className="p-5 bg-black text-white border-t-2 border-black space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-[0.18em] text-[#FFFF00]">
                ORDER DIRECT — SAVE 10%
              </span>
              <span className="text-[11px] font-bold text-zinc-400">No 3rd-Party Markups</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleDirectOrder('delivery')}
                className="py-3 px-3 rounded-[6px] bg-[#FFFF00] text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <DeliveryMotorbikeIcon className="w-4 h-4 text-black" />
                <span>Direct Delivery</span>
              </button>
              <button
                type="button"
                onClick={() => handleDirectOrder('collection')}
                className="py-3 px-3 rounded-[6px] bg-white text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-black" />
                <span>Collection</span>
              </button>
            </div>
            {!isInstalledApp && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  triggerPWAInstallPrompt('mobile_drawer_v2');
                }}
                className="w-full py-2.5 px-3 rounded-[6px] border-2 border-[#FFFF00] text-[#FFFF00] font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Our Web App</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── MOBILE SLIDE-UP DIRECT ORDER DRAWER (.morder replacement — NO Mr D / Uber Eats) ── */}
      {mobileOrderDrawerOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-xs flex items-end"
          onClick={() => setMobileOrderDrawerOpen(false)}
        >
          <div
            className="w-full bg-[#FFFF00] text-black border-t-2 border-black p-5 pb-24 space-y-3 animate-slideUp"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-[0.18em]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Direct From Afro&apos;s Hillcrest</span>
                </div>
                <h3 className="font-black-grotesque text-2xl uppercase leading-tight">
                  Order Direct &amp; Save 10%
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMobileOrderDrawerOpen(false)}
                className="p-2 rounded-[6px] border-2 border-black bg-black text-[#FFFF00] cursor-pointer"
                aria-label="Close Order Drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleDirectOrder('delivery')}
                className="py-3.5 px-3 rounded-[6px] border-2 border-black bg-black text-[#FFFF00] font-black text-xs uppercase tracking-wider flex flex-col items-center gap-1 cursor-pointer"
              >
                <DeliveryMotorbikeIcon className="w-5 h-5 text-[#FFFF00]" />
                <span>Direct Delivery</span>
                <span className="text-[10px] text-white/80 font-bold">True In-Store Prices</span>
              </button>
              <button
                type="button"
                onClick={() => handleDirectOrder('collection')}
                className="py-3.5 px-3 rounded-[6px] border-2 border-black bg-white text-black font-black text-xs uppercase tracking-wider flex flex-col items-center gap-1 cursor-pointer"
              >
                <ShoppingBag className="w-5 h-5 text-black" />
                <span>Store Collection</span>
                <span className="text-[10px] text-zinc-600 font-bold">Ready in 15–20 mins</span>
              </button>
            </div>

            {totalItemCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMobileOrderDrawerOpen(false);
                  setIsCartOpen(true);
                }}
                className="w-full py-3 px-4 rounded-[6px] border-2 border-black bg-emerald-400 text-black font-black text-xs uppercase tracking-wider flex items-center justify-between cursor-pointer"
              >
                <span>Open Cart ({totalItemCount} items)</span>
                <span>R{grandTotal.toFixed(2)} →</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── MOBILE FIXED 3-COLUMN BOTTOM TAB BAR (.mbar from afroschicken.co.za) ── */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 grid grid-cols-3 border-t-2 border-black bg-black"
        aria-label="Mobile Quick Navigation"
      >
        <button
          type="button"
          onClick={() => handleNav('menu')}
          className={`flex flex-col items-center justify-center gap-0.5 border-r border-white/15 cursor-pointer ${
            currentView === 'menu' ? 'bg-zinc-900 text-[#FFFF00]' : 'bg-black text-white'
          }`}
        >
          <Utensils className="w-4 h-4 text-[#FFFF00]" />
          <span className="font-black-grotesque text-[11px] uppercase tracking-[0.14em]">Menu</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (activeOrderId) {
              handleNav('track');
            } else if (!isInstalledApp) {
              triggerPWAInstallPrompt('mobile_bottom_bar_v2');
            } else {
              handleNav('contact');
            }
          }}
          className="flex flex-col items-center justify-center gap-0.5 border-r border-white/15 bg-black text-white cursor-pointer"
        >
          {activeOrderId ? (
            <>
              <Package className="w-4 h-4 text-emerald-400" />
              <span className="font-black-grotesque text-[11px] uppercase tracking-[0.14em] text-emerald-400">Track</span>
            </>
          ) : !isInstalledApp ? (
            <>
              <Download className="w-4 h-4 text-[#FFFF00]" />
              <span className="font-black-grotesque text-[11px] uppercase tracking-[0.14em]">Get App</span>
            </>
          ) : (
            <>
              <Package className="w-4 h-4 text-[#FFFF00]" />
              <span className="font-black-grotesque text-[11px] uppercase tracking-[0.14em]">Shop</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setMobileOrderDrawerOpen((prev) => !prev)}
          className="flex flex-col items-center justify-center gap-0.5 bg-[#FFFF00] text-black cursor-pointer relative"
        >
          <div className="flex items-center gap-1">
            <ShoppingBag className="w-4 h-4 text-black" />
            {totalItemCount > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-black text-[#FFFF00] text-[10px] font-black">
                {totalItemCount}
              </span>
            )}
          </div>
          <span className="font-black-grotesque text-[11px] uppercase tracking-[0.14em]">
            {totalItemCount > 0 ? `R${grandTotal.toFixed(0)}` : 'Order'}
          </span>
        </button>
      </nav>
    </>
  );
};

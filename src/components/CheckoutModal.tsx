import React, { useState, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { DeliveryDetails, PaymentGatewayType } from '../types';
import {
  openWhatsAppOrder,
  CheckoutPayload,
  initiatePayFastCheckout,
  initiatePaystackCheckout,
  initiateOzowCheckout,
  PAYSTACK_PUBLIC_KEY,
  OZOW_SITE_CODE,
} from '../services/payment';
import {
  createLiveOrder,
  playCustomerUpdateChime,
  generateNextOrderIdAsync,
  markOrderAsPaid,
  updateOrderStatus,
} from '../services/orderService';
import { logCheckoutStart, logOrderCompleted } from '../services/analyticsService';
import { isItemOutOfStock } from '../services/stockService';
import { getDeliveryFeeForSuburb } from '../services/driverService';
import {
  getAfrosOperatingHours,
  isPreOrderSlotAvailable,
  useAfrosOperatingHours,
} from '../services/storeHours';

export interface DeliverySuburbOption {
  name: string;
  zone: string;
  fee: number;
}

export const DELIVERY_SUBURBS: DeliverySuburbOption[] = [
  // Zone 1: Hillcrest CBD & Immediate Surrounds (0–3 km) — R39.00
  { name: 'Hillcrest CBD', zone: 'Zone 1 (0–3 km)', fee: 39 },
  { name: 'Hilldene', zone: 'Zone 1 (0–3 km)', fee: 39 },
  { name: 'Plantations Estate', zone: 'Zone 1 (0–3 km)', fee: 39 },
  { name: 'St Helier', zone: 'Zone 1 (0–3 km)', fee: 39 },
  { name: 'Emberton', zone: 'Zone 1 (0–3 km)', fee: 39 },
  { name: 'Assagay (Lower)', zone: 'Zone 1 (0–3 km)', fee: 39 },

  // Zone 2: Mid Upper Highway Suburbs (3–6 km) — R45.00
  { name: 'Kearsney', zone: 'Zone 2 (3–6 km)', fee: 45 },
  { name: 'Gillitts', zone: 'Zone 2 (3–6 km)', fee: 45 },
  { name: 'Winston Park', zone: 'Zone 2 (3–6 km)', fee: 45 },
  { name: 'Everton', zone: 'Zone 2 (3–6 km)', fee: 45 },
  { name: 'Assagay (Upper)', zone: 'Zone 2 (3–6 km)', fee: 45 },
  { name: "Botha's Hill (Lower)", zone: 'Zone 2 (3–6 km)', fee: 45 },

  // Zone 3: Outer Upper Highway, Waterfall, Shongweni & Kloof (6–9 km) — R65.00
  { name: 'Waterfall', zone: 'Zone 3 (6–9 km)', fee: 65 },
  { name: 'Shongweni', zone: 'Zone 3 (6–9 km)', fee: 65 },
  { name: 'Kloof', zone: 'Zone 3 (6–9 km)', fee: 65 },
  { name: 'Forest Hills', zone: 'Zone 3 (6–9 km)', fee: 65 },
  { name: 'Crestholme', zone: 'Zone 3 (6–9 km)', fee: 65 },
  { name: 'Crestview', zone: 'Zone 3 (6–9 km)', fee: 65 },
  { name: "Botha's Hill (Village)", zone: 'Zone 3 (6–9 km)', fee: 65 },
  { name: 'Summerveld', zone: 'Zone 3 (6–9 km)', fee: 65 },
];
import {
  X,
  CheckCircle,
  ShieldCheck,
  MapPin,
  Phone,
  CreditCard,
  Send,
  Navigation,
  ArrowRight,
  Clock,
  MessageSquare,
  ShoppingBag,
  AlertCircle,
  Landmark,
  Banknote,
  Mail,
} from 'lucide-react';
import { DeliveryMotorbikeIcon } from './icons/DeliveryMotorbikeIcon';

interface SavedCustomerProfile {
  customerName?: string;
  phone?: string;
  email?: string;
  address?: string;
  suburb?: string;
  complexOrUnit?: string;
  gateCode?: string;
  notes?: string;
}

const SAVED_PROFILE_KEY = 'afros_saved_customer_profile';
const LEGACY_PROFILE_KEY = 'wrap_wing_saved_customer_profile';

function loadSavedProfile(): SavedCustomerProfile {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(SAVED_PROFILE_KEY) || localStorage.getItem(LEGACY_PROFILE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {};
}

function saveCustomerProfile(profile: SavedCustomerProfile) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SAVED_PROFILE_KEY, JSON.stringify(profile));
  } catch {}
}

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOrderSuccess: (payload: CheckoutPayload) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({ isOpen, onClose, onOrderSuccess }) => {
  const { items, orderMode, setOrderMode, subtotal, deliveryFee, tip, setTip, grandTotal, selectedStore, setSelectedSuburb, clearCart } = useCart();
  const operatingHours = useAfrosOperatingHours();
  const activeModeStatus = orderMode === 'delivery' ? operatingHours.delivery : operatingHours.collection;

  const savedProfile = loadSavedProfile();
  const [hasAutofilled, setHasAutofilled] = useState(() => Boolean(savedProfile.customerName || savedProfile.phone));
  const [customerName, setCustomerName] = useState(() => savedProfile.customerName || '');
  const [phone, setPhone] = useState(() => savedProfile.phone || '');
  const [email, setEmail] = useState(() => savedProfile.email || '');
  const [address, setAddress] = useState(() => savedProfile.address || '');
  const [suburb, setSuburb] = useState(() => {
    const saved = savedProfile.suburb;
    if (saved && DELIVERY_SUBURBS.some((s) => s.name === saved)) {
      return saved;
    }
    return 'Hillcrest CBD';
  });

  useEffect(() => {
    setSelectedSuburb(suburb);
  }, [suburb, setSelectedSuburb]);
  const [complexOrUnit, setComplexOrUnit] = useState(() => savedProfile.complexOrUnit || '');
  const [gateCode, setGateCode] = useState(() => savedProfile.gateCode || '');
  const [notes, setNotes] = useState(() => savedProfile.notes || '');
  const [preferredTime, setPreferredTime] = useState('ASAP');
  const [paymentMethod, setPaymentMethod] = useState<PaymentGatewayType>('ozow');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      try {
        logCheckoutStart();
      } catch {}
    }
  }, [isOpen]);

  const handleClearSavedDetails = () => {
    try {
      localStorage.removeItem(SAVED_PROFILE_KEY);
      localStorage.removeItem(LEGACY_PROFILE_KEY);
    } catch {}
    setCustomerName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setSuburb('Hillcrest');
    setComplexOrUnit('');
    setGateCode('');
    setNotes('');
    setHasAutofilled(false);
  };

  const firstName = (savedProfile.customerName || customerName || '').trim().split(' ')[0];

  if (!isOpen) return null;

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    // Enforce live Afro's online ordering hours (Collection 09:00–19:45, Delivery 09:00–19:15 SAST)
    const liveHours = getAfrosOperatingHours();
    const liveModeStatus = orderMode === 'delivery' ? liveHours.delivery : liveHours.collection;
    if (!liveModeStatus.isOpen) {
      alert(liveModeStatus.message);
      return;
    }

    if (!customerName || !phone) {
      alert('Please provide your name and contact phone number.');
      return;
    }
    if (orderMode === 'delivery' && !address) {
      alert('Please enter your delivery street address.');
      return;
    }

    setIsProcessing(true);

    // Save customer details to localStorage for instant autofill on future orders
    saveCustomerProfile({
      customerName,
      phone,
      email: email.trim() || undefined,
      address,
      suburb,
      complexOrUnit: complexOrUnit.trim() || undefined,
      gateCode: gateCode.trim() || undefined,
      notes: notes.trim() || undefined,
    });

    const orderId = await generateNextOrderIdAsync(orderMode);

    const deliveryDetails: DeliveryDetails = {
      customerName,
      phone,
      email: email.trim() || undefined,
      address,
      suburb,
      complexOrUnit: complexOrUnit.trim() || undefined,
      gateCode: gateCode.trim() || undefined,
      notes: notes.trim() || undefined,
      preferredTime: preferredTime === 'ASAP'
        ? (orderMode === 'collection' ? 'ASAP (15–20 mins)' : 'ASAP (30–45 mins)')
        : preferredTime,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const payload: CheckoutPayload = {
      orderId,
      orderMode,
      items: [...items],
      subtotal,
      deliveryFee,
      tip: orderMode === 'delivery' ? tip : 0,
      grandTotal,
      customer: deliveryDetails,
      store: selectedStore,
      paymentMethod,
      preferredTime: deliveryDetails.preferredTime,
      createdAt: deliveryDetails.createdAt || 'Just now',
    };

    // ── Paystack Checkout Flow (Credit/Debit Card & Apple Pay) ───────────────
    if (paymentMethod === 'paystack') {
      try {
        // Save pending checkout attempt to Firestore immediately so Admin can see
        // abandoned/failed card attempts (hidden from Kitchen & Drivers until PAID!)
        await createLiveOrder(payload, { paymentStatus: 'pending', skipExternalAlerts: true });

        await initiatePaystackCheckout(payload, {
          onSuccess: async (reference) => {
            const confirmedPayload: CheckoutPayload = {
              ...payload,
              paymentMethod: 'paystack',
              paymentReference: reference,
            };

            try {
              const marked = await markOrderAsPaid(orderId, reference);
              if (!marked) {
                await createLiveOrder(confirmedPayload, { paymentStatus: 'paid' });
              } else {
                playCustomerUpdateChime();
              }
              logOrderCompleted(
                items.map((i) => ({
                  name: i.menuItem.name,
                  quantity: i.quantity,
                  flavour: i.customization?.flavour,
                  extras: i.customization?.extras,
                }))
              );
            } catch (err) {
              console.warn('Error saving live order after Paystack approval:', err);
            }

            setIsProcessing(false);
            clearCart();
            onOrderSuccess(confirmedPayload);
            onClose();
          },
          onCancel: () => {
            // Mark as cancelled/abandoned so Admin sees it clearly as UNPAID / ABANDONED
            updateOrderStatus(orderId, 'cancelled');
            setIsProcessing(false);
          },
          onError: (err) => {
            updateOrderStatus(orderId, 'cancelled');
            setIsProcessing(false);
            alert(`Unable to open card payment window: ${err?.message || 'Please check your internet connection.'}`);
          },
        });
      } catch (err: any) {
        updateOrderStatus(orderId, 'cancelled');
        setIsProcessing(false);
        alert(`Payment error: ${err?.message || 'Could not start card payment.'}`);
      }
      return;
    }

    // ── Ozow Instant EFT Flow ────────────────────────────────────────────────
    if (paymentMethod === 'ozow') {
      try {
        setIsProcessing(true);
        // Save pending checkout attempt so Admin has visibility if customer abandons EFT
        await createLiveOrder(payload, { paymentStatus: 'pending', skipExternalAlerts: true });
        await initiateOzowCheckout(payload, { isTest: false });
        return;
      } catch (err: any) {
        updateOrderStatus(orderId, 'cancelled');
        setIsProcessing(false);
        alert(`Ozow payment error: ${err?.message || 'Could not start Instant EFT.'}`);
        return;
      }
    }

    // ── PayFast Gateway Legacy Flow (if selected in staff test) ──────────────
    if (paymentMethod === 'payfast') {
      try {
        localStorage.setItem('afros_pending_payfast_order', JSON.stringify(payload));
        sessionStorage.setItem('afros_pending_payfast_order', JSON.stringify(payload));
      } catch {}
      setIsProcessing(false);
      clearCart();
      onClose();
      initiatePayFastCheckout(payload, { isSandbox: true });
      return;
    }

    // ── Pay On Handover (Cash / Speedpoint) ──────────────────────────────────
    await createLiveOrder(payload);
    try {
      logOrderCompleted(
        items.map((i) => ({
          name: i.menuItem.name,
          quantity: i.quantity,
          flavour: i.customization?.flavour,
          extras: i.customization?.extras,
        }))
      );
    } catch {}

    // If customer chose WhatsApp confirmation, open WhatsApp
    if (paymentMethod === 'whatsapp') {
      openWhatsAppOrder(payload);
    }

    setTimeout(() => {
      setIsProcessing(false);
      clearCart();
      onOrderSuccess(payload);
      onClose();
    }, 250);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div
        className="relative w-full max-w-xl max-h-[92vh] rounded-3xl bg-white border border-zinc-300 shadow-2xl flex flex-col overflow-hidden text-black"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-200 flex items-center justify-between bg-zinc-50">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-black flex items-center gap-2">
              {orderMode === 'delivery' ? (
                <>
                  <span className="p-1 rounded-lg bg-[#FFD100] text-black shrink-0">
                    <DeliveryMotorbikeIcon className="w-5 h-5 text-black shrink-0" />
                  </span>
                  <span>Delivery Checkout</span>
                </>
              ) : (
                <>
                  <span className="p-1 rounded-lg bg-[#FFD100] text-black shrink-0">
                    <ShoppingBag className="w-5 h-5 text-black shrink-0" />
                  </span>
                  <span>Collection Checkout</span>
                </>
              )}
            </h2>
            <p className="text-xs text-zinc-600 font-semibold mt-0.5">
              Afro’s Chicken (Hillcrest) • Fresh flame-grilled order
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-600 hover:text-black transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmitOrder} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-white">
          
          {/* Saved Profile Autofill Notice */}
          {hasAutofilled && (
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
              <span className="truncate flex items-center gap-1.5 font-medium">
                <span>👋</span>
                <span>Welcome back{firstName ? `, ${firstName}` : ''}! Your details have been auto-filled.</span>
              </span>
              <button
                type="button"
                onClick={handleClearSavedDetails}
                className="text-[11px] font-bold text-zinc-600 hover:text-black underline cursor-pointer ml-3 shrink-0"
              >
                Clear
              </button>
            </div>
          )}

          {/* Customer Details */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#FFD100] text-black text-xs font-black flex items-center justify-center shrink-0 border border-black/10">
                1
              </span>
              <h3 className="text-xs sm:text-sm font-black uppercase tracking-wide text-black">
                Contact Details
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-zinc-700 block mb-1">Your Full Name *</label>
                <input
                  type="text"
                  name="name"
                  autoComplete="name"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-100/80 focus:bg-white border border-zinc-300 focus:border-black focus:ring-1 focus:ring-black text-xs text-black placeholder-zinc-400 focus:outline-none transition-all"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-700 block mb-1">Mobile / WhatsApp Number *</label>
                <input
                  type="tel"
                  name="tel"
                  autoComplete="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 082 123 4567"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-100/80 focus:bg-white border border-zinc-300 focus:border-black focus:ring-1 focus:ring-black text-xs text-black placeholder-zinc-400 focus:outline-none transition-all"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-zinc-700 block mb-1 flex items-center justify-between">
                  <span>Email Address</span>
                  <span className="text-[11px] font-normal text-zinc-500">For digital payment receipt & order updates</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. name@example.com (recommended for card receipt)"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-100/80 focus:bg-white border border-zinc-300 focus:border-black focus:ring-1 focus:ring-black text-xs text-black placeholder-zinc-400 focus:outline-none transition-all"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Delivery Address (If delivery mode) */}
          {orderMode === 'delivery' && (
            <div className="space-y-3 pt-4 border-t border-zinc-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#FFD100] text-black text-xs font-black flex items-center justify-center shrink-0 border border-black/10">
                    2
                  </span>
                  <h3 className="text-xs sm:text-sm font-black uppercase tracking-wide text-black flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-black" />
                    <span>Delivery Address</span>
                  </h3>
                </div>
                <span className="text-[11px] font-semibold text-zinc-500">Connected to Driver GPS</span>
              </div>

              <div>
                <label className="text-xs font-bold text-zinc-700 block mb-1">Street Address *</label>
                <input
                  type="text"
                  name="address"
                  autoComplete="street-address"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. 14 Josiah Gumede Road"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-100/80 focus:bg-white border border-zinc-300 focus:border-black focus:ring-1 focus:ring-black text-xs text-black placeholder-zinc-400 focus:outline-none transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-zinc-700 block mb-1">Suburb / Area</label>
                  <select
                    value={suburb}
                    onChange={(e) => {
                      setSuburb(e.target.value);
                      setSelectedSuburb(e.target.value);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-100/80 focus:bg-white border border-zinc-300 focus:border-black focus:ring-1 focus:ring-black text-xs text-black font-semibold focus:outline-none transition-all"
                  >
                    {['Zone 1 (0–3 km)', 'Zone 2 (3–6 km)', 'Zone 3 (6–9 km)'].map((zoneLabel) => {
                      const zoneItems = DELIVERY_SUBURBS.filter((s) => s.zone === zoneLabel);
                      const zoneFee = zoneItems[0]?.fee || 35;
                      return (
                        <optgroup key={zoneLabel} label={`${zoneLabel} — R${zoneFee.toFixed(2)}`}>
                          {zoneItems.map((s) => (
                            <option key={s.name} value={s.name}>
                              {s.name} (R{s.fee})
                            </option>
                          ))}
                        </optgroup>
                      );
                    })}
                  </select>
                  <span className="text-[10px] font-bold text-zinc-500 mt-1 block">
                    Zone Fee: R{getDeliveryFeeForSuburb(suburb).toFixed(2)}
                  </span>
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-700 block mb-1">Complex / Unit (Optional)</label>
                  <input
                    type="text"
                    value={complexOrUnit}
                    onChange={(e) => setComplexOrUnit(e.target.value)}
                    placeholder="e.g. Unit 4, Sunset Oaks"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-100/80 focus:bg-white border border-zinc-300 focus:border-black focus:ring-1 focus:ring-black text-xs text-black placeholder-zinc-400 focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-zinc-700 block mb-1">Gate Code / Access</label>
                  <input
                    type="text"
                    value={gateCode}
                    onChange={(e) => setGateCode(e.target.value)}
                    placeholder="e.g. #1234 or Ring 4"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-100/80 focus:bg-white border border-zinc-300 focus:border-black focus:ring-1 focus:ring-black text-xs text-black placeholder-zinc-400 focus:outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-700 block mb-1">Driver Instructions</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Please leave at reception"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-100/80 focus:bg-white border border-zinc-300 focus:border-black focus:ring-1 focus:ring-black text-xs text-black placeholder-zinc-400 focus:outline-none transition-all"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Order Timing / Pickup Schedule */}
          <div className="space-y-3 pt-4 border-t border-zinc-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#FFD100] text-black text-xs font-black flex items-center justify-center shrink-0 border border-black/10">
                  <Clock className="w-3.5 h-3.5" />
                </span>
                <label className="text-xs sm:text-sm font-black uppercase tracking-wide text-black">
                  Preparation Timing
                </label>
              </div>
              <span className="text-xs font-black text-black bg-[#FFD100]/40 px-2.5 py-1 rounded-full border border-black/10">
                {orderMode === 'collection' ? '⚡ Ready in ~15–20 mins' : '⚡ Delivery in ~30–45 mins'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { value: 'ASAP', label: 'ASAP', desc: orderMode === 'collection' ? '15–20 mins' : '30–45 mins', delayMins: 0 },
                { value: 'PRE-ORDER (45–60 mins)', label: 'PRE-ORDER', desc: '45–60 mins', delayMins: 60 },
                { value: 'PRE-ORDER (1.5 Hours)', label: 'PRE-ORDER', desc: '1.5 Hours', delayMins: 90 },
              ].map((opt) => {
                const slotAvailable =
                  opt.delayMins === 0
                    ? activeModeStatus.isOpen
                    : isPreOrderSlotAvailable(orderMode, opt.delayMins);
                const isSelected = preferredTime === opt.value && slotAvailable;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={!slotAvailable}
                    onClick={() => slotAvailable && setPreferredTime(opt.value)}
                    className={`p-3 rounded-xl border text-center transition-all ${
                      !slotAvailable
                        ? 'bg-zinc-100 border-zinc-200 text-zinc-400 cursor-not-allowed opacity-60'
                        : isSelected
                        ? 'bg-[#FFD100] border-2 border-black text-black font-black shadow-xs cursor-pointer'
                        : 'bg-zinc-100 hover:bg-zinc-200/70 border-zinc-300 text-zinc-900 font-bold cursor-pointer'
                    }`}
                  >
                    <div className="text-xs font-black uppercase">{opt.label}</div>
                    <div className={`text-[10px] ${isSelected ? 'text-black/80 font-bold' : 'text-zinc-500 font-medium'}`}>
                      {slotAvailable ? opt.desc : 'Past cutoff'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Kitchen WhatsApp Live Dispatch Banner */}
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-xs text-emerald-950">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center shrink-0 text-emerald-700">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0 font-medium">
              Orders are dispatched straight to our Hillcrest kitchen WhatsApp (
              <strong className="text-emerald-800 font-black">+27 78 905 7975</strong>
              ) for instant confirmation.
            </div>
          </div>

          {/* Payment Method Selector */}
          <div className="space-y-3 pt-4 border-t border-zinc-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#FFD100] text-black text-xs font-black flex items-center justify-center shrink-0 border border-black/10">
                  <CreditCard className="w-3.5 h-3.5" />
                </span>
                <h3 className="text-xs sm:text-sm font-black uppercase tracking-wide text-black">
                  Select Payment Method
                </h3>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {/* 1. Pay On Handover (Cash / Speedpoint) - Always Active */}
              <button
                type="button"
                onClick={() => setPaymentMethod('cod')}
                className={`w-full p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between shadow-xs ${
                  paymentMethod === 'cod'
                    ? 'bg-[#FFD100]/25 border-2 border-black text-black font-black'
                    : 'border-zinc-300 bg-zinc-100 hover:bg-zinc-200/70 text-zinc-900 font-bold'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`p-2 rounded-lg shrink-0 ${
                      paymentMethod === 'cod'
                        ? 'bg-black text-[#FFD100]'
                        : 'bg-white text-zinc-700 border border-zinc-200'
                    }`}
                  >
                    <Banknote className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black flex items-center gap-2 flex-wrap">
                      <span>Pay On Handover</span>
                      <span className="text-[9px] bg-emerald-600 text-white px-2 py-0.5 rounded-full font-black uppercase tracking-wider">
                        ACTIVE
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-600 font-medium mt-0.5">
                      Cash or Speedpoint card machine on {orderMode === 'collection' ? 'collection' : 'delivery'}
                    </div>
                  </div>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all shrink-0 ml-2 ${
                    paymentMethod === 'cod'
                      ? 'border-black bg-black'
                      : 'border-zinc-400 bg-white'
                  }`}
                >
                  {paymentMethod === 'cod' && <div className="w-1.5 h-1.5 rounded-full bg-[#FFD100]" />}
                </div>
              </button>

              {/* 2. Cards (Visa, Mastercard, Debit & Apple Pay via Paystack) - Active */}
              <button
                type="button"
                onClick={() => setPaymentMethod('paystack')}
                className={`w-full p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between shadow-xs ${
                  paymentMethod === 'paystack'
                    ? 'bg-[#FFD100]/25 border-2 border-black text-black font-black'
                    : 'border-zinc-300 bg-zinc-100 hover:bg-zinc-200/70 text-zinc-900 font-bold'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`p-2 rounded-lg shrink-0 ${
                      paymentMethod === 'paystack'
                        ? 'bg-black text-[#FFD100]'
                        : 'bg-white text-zinc-700 border border-zinc-200'
                    }`}
                  >
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black flex items-center gap-2 flex-wrap">
                      <span>Cards</span>
                      <span className="text-[9px] bg-emerald-600 text-white px-2 py-0.5 rounded-full font-black uppercase tracking-wider">
                        ACTIVE
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-600 font-medium mt-0.5">
                      Visa, Mastercard, Debit & Apple Pay
                    </div>
                  </div>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all shrink-0 ml-2 ${
                    paymentMethod === 'paystack'
                      ? 'border-black bg-black'
                      : 'border-zinc-400 bg-white'
                  }`}
                >
                  {paymentMethod === 'paystack' && <div className="w-1.5 h-1.5 rounded-full bg-[#FFD100]" />}
                </div>
              </button>

              {/* 3. Instant EFT (Live for all customers) */}
              <button
                type="button"
                onClick={() => setPaymentMethod('ozow')}
                className={`w-full p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between shadow-xs ${
                  paymentMethod === 'ozow'
                    ? 'bg-[#FFD100]/25 border-2 border-black text-black font-black'
                    : 'border-zinc-300 bg-zinc-100 hover:bg-zinc-200/70 text-zinc-900 font-bold'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`p-2 rounded-lg shrink-0 ${
                      paymentMethod === 'ozow'
                        ? 'bg-black text-[#FFD100]'
                        : 'bg-white text-zinc-700 border border-zinc-200'
                    }`}
                  >
                    <Landmark className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black flex items-center gap-2 flex-wrap">
                      <span>Instant EFT</span>
                      <span className="text-[9px] bg-emerald-600 text-white px-2 py-0.5 rounded-full font-black uppercase tracking-wider">
                        ACTIVE
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-600 font-medium mt-0.5">
                      Capitec Pay, ABSA, FNB, Standard Bank & Nedbank
                    </div>
                  </div>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all shrink-0 ml-2 ${
                    paymentMethod === 'ozow'
                      ? 'border-black bg-black'
                      : 'border-zinc-400 bg-white'
                  }`}
                >
                  {paymentMethod === 'ozow' && <div className="w-1.5 h-1.5 rounded-full bg-[#FFD100]" />}
                </div>
              </button>
            </div>
          </div>

          {/* Order Summary & Tip Breakdown */}
          <div className="p-4 rounded-2xl bg-zinc-100 border border-zinc-300 space-y-2.5 text-xs text-zinc-700">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-zinc-600">Items Subtotal</span>
              <span className="text-black font-black text-sm">R{subtotal.toFixed(2)}</span>
            </div>
            {orderMode === 'delivery' && (
              <>
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-zinc-600">Delivery Fee</span>
                  <span className="text-black font-black text-sm">R{deliveryFee.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-t border-zinc-200 my-0.5">
                  <span className="text-zinc-800 font-bold">Add Driver Tip:</span>
                  <div className="flex items-center gap-1.5">
                    {[5, 10, 15].map((pct) => {
                      const tipAmount = Math.round((subtotal + deliveryFee) * (pct / 100) * 100) / 100;
                      const isSelected = tip > 0 && Math.abs(tip - tipAmount) < 0.02;
                      return (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setTip(isSelected ? 0 : tipAmount)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#FFD100] text-black border-2 border-black shadow-xs'
                              : 'bg-white text-zinc-700 hover:text-black hover:bg-zinc-200 border border-zinc-300'
                          }`}
                          title={isSelected ? 'Click to remove tip' : `Add ${pct}% tip (R${tipAmount.toFixed(2)})`}
                        >
                          {pct}%
                        </button>
                      );
                    })}
                  </div>
                </div>
                {tip > 0 && (
                  <div className="flex justify-between text-xs text-black font-bold">
                    <span>Driver Tip</span>
                    <span>+R{tip.toFixed(2)}</span>
                  </div>
                )}
              </>
            )}
            <div className="flex justify-between items-center text-sm font-black text-black pt-2.5 border-t border-zinc-300">
              <span className="uppercase tracking-wider">Total Bill</span>
              <span className="text-lg font-black text-black bg-[#FFD100] px-3 py-1 rounded-xl border border-black/10">
                R{grandTotal.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Trust Banner */}
          <div className="p-3 rounded-xl bg-zinc-100 border border-zinc-300 flex items-center gap-2.5 text-xs text-zinc-600">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Encrypted 256-bit checkout • Food freshly flame-grilled upon confirmation</span>
          </div>

          {/* Total & Submit Button */}
          <div className="pt-2">
            {(() => {
              const hasOutOfStockItem = items.some((i) => isItemOutOfStock(i.menuItem.id));

              if (!activeModeStatus.isOpen) {
                const canSwitchToCollection =
                  orderMode === 'delivery' && operatingHours.collection.isOpen;
                return (
                  <div className="space-y-2.5">
                    <div
                      className={`p-3 rounded-xl border text-xs font-bold flex items-start gap-2 ${
                        canSwitchToCollection
                          ? 'bg-amber-50 border-amber-300 text-amber-900'
                          : 'bg-red-50 border-red-200 text-red-800'
                      }`}
                    >
                      <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{activeModeStatus.message}</span>
                    </div>
                    {canSwitchToCollection ? (
                      <button
                        type="button"
                        onClick={() => {
                          setOrderMode('collection');
                          setPreferredTime('ASAP');
                        }}
                        className="w-full py-4 px-5 rounded-2xl bg-[#FFD100] hover:bg-[#e6bd00] text-black font-black text-sm uppercase tracking-wide border-2 border-black cursor-pointer shadow-md"
                      >
                        SWITCH TO STORE COLLECTION (OPEN UNTIL 19:45)
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="w-full py-4 px-5 rounded-2xl bg-zinc-200 text-zinc-500 font-black text-sm uppercase tracking-wide border-2 border-zinc-300 cursor-not-allowed select-none"
                      >
                        {activeModeStatus.reason === 'before_opening'
                          ? 'ONLINE ORDERS OPEN AT 09:00'
                          : 'ONLINE ORDERS CLOSED • OPENS 09:00'}
                      </button>
                    )}
                  </div>
                );
              }

              if (hasOutOfStockItem) {
                return (
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>One or more items in your order are now sold out. Please return to your basket to remove them.</span>
                    </div>
                    <button
                      type="button"
                      disabled
                      className="w-full py-4 px-5 rounded-2xl bg-zinc-200 text-zinc-500 font-black text-sm uppercase tracking-wide border-2 border-zinc-300 cursor-not-allowed select-none"
                    >
                      REMOVE SOLD OUT ITEMS TO PROCEED
                    </button>
                  </div>
                );
              }

              return (
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="w-full py-4 px-5 rounded-2xl bg-[#FFD100] hover:bg-[#e6bd00] text-black font-black text-sm sm:text-base tracking-wide shadow-md hover:shadow-lg transition-all flex items-center justify-between cursor-pointer border-2 border-black disabled:opacity-50"
                >
                  <span>
                    {isProcessing
                      ? paymentMethod === 'paystack'
                        ? 'OPENING SECURE CARD PAYMENT...'
                        : 'CONFIRMING ORDER...'
                      : paymentMethod === 'paystack'
                      ? 'PAY WITH CARD / APPLE PAY'
                      : paymentMethod === 'ozow'
                      ? 'PAY VIA INSTANT EFT'
                      : 'CONFIRM & PLACE ORDER'}
                  </span>
                  <span className="text-base sm:text-lg">R{grandTotal.toFixed(2)}</span>
                </button>
              );
            })()}
          </div>
        </form>
      </div>
    </div>
  );
};

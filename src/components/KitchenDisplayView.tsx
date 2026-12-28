import React, { useState, useEffect, useRef } from 'react';
import { DriverAvailabilityBar } from './DriverAvailabilityBar';
import { LiveOrder, OrderStatus } from '../types';
import {
  getAllOrders,
  subscribeToOrders,
  updateOrderStatus,
  deleteOrder,
  playKitchenChime,
  playCookingAlarm,
  playCustomerUpdateChime,
  unlockAudio,
  syncOrdersFromCloud,
  resetToDefaultOrders,
  clearAllOrders,
  getLocalTodayDateString,
  formatToLocalDateString,
  getOrderDateString,
  isTestOrder,
  acceptPreOrderHold,
  assignOrderDriver,
  getPreOrderSchedule,
  formatShortClock,
  formatCountdownHMS,
  pingDriversForOrder,
} from '../services/orderService';
import {
  getActiveDrivers,
  getDriverDisplayName,
  getDriverCommissionForDelivery,
  syncDriversFromCloud,
} from '../services/driverService';
import { generateGoogleMapsUrl, generateWazeUrl } from '../services/payment';
import {
  Flame,
  Clock,
  CheckCircle,
  Truck,
  ShoppingBag,
  Volume2,
  VolumeX,
  Phone,
  MapPin,
  Navigation,
  ArrowLeft,
  Printer,
  Sparkles,
  AlertCircle,
  RefreshCw,
  RotateCcw,
  Trash2,
  LogOut,
  Bell,
  PackageX,
  Banknote,
  ShieldCheck,
  CalendarClock,
  PauseCircle,
  MessageCircle,
  Send,
  X,
  User,
} from 'lucide-react';
import { ChickenWingIcon } from './icons/ChickenWingIcon';
import { DriverTicketModal } from './DriverTicketModal';
import { StockManagementModal } from './StockManagementModal';
import { getOutOfStockItemIds, subscribeToStockStatus } from '../services/stockService';

interface KitchenDisplayViewProps {
  onBackToMenu: () => void;
  onViewOrderTracker?: (orderId: string) => void;
  onLogout?: () => void;
}

function isUnpaidOnlineOrder(o: { paymentMethod?: string; paymentStatus?: string }): boolean {
  if (!o) return false;
  const method = o.paymentMethod;
  const isOnline = method === 'paystack' || method === 'ozow' || method === 'payfast' || method === 'yoco';
  return isOnline && o.paymentStatus !== 'paid';
}

interface KitchenPaymentDisplay {
  kind: 'paid_online' | 'collect_now' | 'cod_collected' | 'online_pending';
  methodLabel: string;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerPill: string;
  footerBadge: string;
  printHeadline: string;
  printSubline: string;
}

function getKitchenPaymentDisplay(order: LiveOrder): KitchenPaymentDisplay {
  const method = (order.paymentMethod || 'cod').toLowerCase();
  const isDelivery = order.orderMode === 'delivery';
  const isCod = method === 'cod' || method === 'whatsapp';
  const totalStr = `R${(typeof order.grandTotal === 'number' ? order.grandTotal : 0).toFixed(2)}`;

  const methodLabelMap: Record<string, string> = {
    paystack: 'CARD (PAYSTACK)',
    ozow: 'INSTANT EFT (OZOW)',
    payfast: 'PAYFAST',
    yoco: 'YOCO ONLINE',
    cod: 'COD (CASH / SPEEDPOINT)',
    whatsapp: 'COD (WHATSAPP)',
  };
  const methodLabel = methodLabelMap[method] || method.toUpperCase();

  if (isCod) {
    if (order.status === 'completed') {
      return {
        kind: 'cod_collected',
        methodLabel,
        bannerTitle: isDelivery ? 'COD • PAID ON DELIVERY' : 'COD • PAID AT COUNTER',
        bannerSubtitle: `CASH / SPEEDPOINT COLLECTED ON HANDOVER (${totalStr})`,
        bannerPill: 'COD SETTLED',
        footerBadge: isDelivery ? 'COD • PAID ON DELIVERY' : 'COD • PAID AT COUNTER',
        printHeadline: `COD - PAID ON HANDOVER (${totalStr})`,
        printSubline: 'CASH / SPEEDPOINT COLLECTED',
      };
    }

    return {
      kind: 'collect_now',
      methodLabel,
      bannerTitle: `COLLECT PAYMENT: ${totalStr}`,
      bannerSubtitle: isDelivery
        ? 'NOT PAID YET — DRIVER TO COLLECT ON DELIVERY (CASH / SPEEDPOINT)'
        : 'NOT PAID YET — CHARGE AT COUNTER (CASH OR CARD MACHINE)',
      bannerPill: 'UNPAID COD',
      footerBadge: `UNPAID • COLLECT ${totalStr}`,
      printHeadline: `*** COLLECT PAYMENT: ${totalStr} ***`,
      printSubline: isDelivery
        ? 'NOT PAID — DRIVER TO COLLECT (CASH / SPEEDPOINT)'
        : 'NOT PAID — CHARGE AT COUNTER (CASH / CARD MACHINE)',
    };
  }

  if (order.paymentStatus === 'paid') {
    return {
      kind: 'paid_online',
      methodLabel,
      bannerTitle: 'ALREADY PAID ONLINE',
      bannerSubtitle: `DO NOT CHARGE CUSTOMER • PAID VIA ${methodLabel}`,
      bannerPill: `${totalStr} PAID`,
      footerBadge: `PAID ONLINE (${method.toUpperCase()})`,
      printHeadline: '*** ALREADY PAID ONLINE ***',
      printSubline: `DO NOT COLLECT PAYMENT • PAID VIA ${methodLabel}`,
    };
  }

  return {
    kind: 'online_pending',
    methodLabel,
    bannerTitle: 'ONLINE PAYMENT NOT CONFIRMED',
    bannerSubtitle: `DO NOT RELEASE ORDER UNTIL ${methodLabel} CLEARS`,
    bannerPill: 'UNCONFIRMED',
    footerBadge: `PAYMENT PENDING (${method.toUpperCase()})`,
    printHeadline: '*** ONLINE PAYMENT NOT CONFIRMED ***',
    printSubline: 'DO NOT RELEASE ORDER UNTIL CONFIRMED',
  };
}

// Compute accurate cooking start timestamp from order metadata or timeline
function getOrderCookingStartTime(order: LiveOrder): number {
  if (typeof order.cookingStartedAt === 'number' && order.cookingStartedAt > 0) {
    return order.cookingStartedAt;
  }
  const timeline = Array.isArray(order.timeline) ? order.timeline : [];
  const cookingEvent = timeline.find((t) => t.status === 'cooking');
  if (typeof cookingEvent?.epochTime === 'number' && cookingEvent.epochTime > 0) {
    return cookingEvent.epochTime;
  }
  if (cookingEvent?.timestamp) {
    const match = cookingEvent.timestamp.match(/(\d{1,2}):(\d{2})/);
    if (match) {
      const d = new Date();
      let hours = parseInt(match[1], 10);
      const minutes = parseInt(match[2], 10);
      if (/pm/i.test(cookingEvent.timestamp) && hours < 12) hours += 12;
      if (/am/i.test(cookingEvent.timestamp) && hours === 12) hours = 0;
      d.setHours(hours, minutes, 0, 0);
      if (d.getTime() <= Date.now()) {
        return d.getTime();
      }
    }
  }
  return Date.now();
}

// Determine if an order was completed today
function isOrderCompletedToday(order: LiveOrder, todayStr: string): boolean {
  if (order.status !== 'completed') return false;

  const orderDateStr = getOrderDateString(order);

  // 1. If completedAt timestamp is available and NOT older than the order's own created date
  if (typeof order.completedAt === 'number' && order.completedAt > 1600000000000) {
    const completedDateStr = formatToLocalDateString(new Date(order.completedAt));
    if (!orderDateStr || completedDateStr >= orderDateStr) {
      return completedDateStr === todayStr;
    }
  }

  // 2. Check completed timeline event
  const timeline = Array.isArray(order.timeline) ? order.timeline : [];
  const completedEvent = timeline.slice().reverse().find((t) => t.status === 'completed');
  if (typeof completedEvent?.epochTime === 'number' && completedEvent.epochTime > 1600000000000) {
    return formatToLocalDateString(new Date(completedEvent.epochTime)) === todayStr;
  }

  // 3. Fallback to order date string
  return orderDateStr === todayStr;
}

// Helper to format date as DD/MM/YY (e.g. 14/10/26)
function formatDisplayDate(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear()).slice(-2);
  return `${day}/${month}/${year}`;
}

function formatSaWhatsAppNumber(phone?: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 9) return null;
  if (digits.startsWith('0') && digits.length === 10) {
    return `27${digits.slice(1)}`;
  }
  if (digits.startsWith('27') && digits.length === 11) {
    return digits;
  }
  return digits;
}

function buildDriverWhatsAppAlertMessage(order: LiveOrder): string {
  const cleanId = String(order.orderId || '').replace('#', '').trim();
  const customer = order.customer || { customerName: 'Customer', address: '', suburb: '', complexOrUnit: '' };
  const deliveryFee = typeof order.deliveryFee === 'number' ? order.deliveryFee : 39;
  const tip = typeof order.tip === 'number' ? order.tip : 0;
  const payout = getDriverCommissionForDelivery(deliveryFee);
  const grandTotal = typeof order.grandTotal === 'number' ? order.grandTotal : 0;
  const method = String(order.paymentMethod || '').toLowerCase();
  const isCod = method === 'cod' || method === 'whatsapp';
  const isPaidOnline = !isCod && order.paymentStatus === 'paid';

  const addressLine = [customer.address, customer.complexOrUnit, customer.suburb]
    .filter(Boolean)
    .join(', ');
  const payoutText = tip > 0 ? `R${payout.toFixed(2)} (+R${tip.toFixed(2)} tip)` : `R${payout.toFixed(2)}`;
  const paymentLine = isPaidOnline
    ? `PAID ONLINE — Do NOT collect cash`
    : `COLLECT R${grandTotal.toFixed(2)} ON DELIVERY (Cash / Speedpoint)`;

  return [
    `🛵 *NEW AFRO'S DELIVERY — #${cleanId}*`,
    `📍 *Suburb:* ${customer.suburb || 'Hillcrest'}`,
    addressLine ? `🏠 *Address:* ${addressLine}` : null,
    `💰 *Driver Payout:* ${payoutText}`,
    `💳 *Payment:* ${paymentLine}`,
    '',
    `👇 *Tap to accept in Driver App:*`,
    `https://www.afroschicken-hillcrest.co.za/#delivery`,
  ]
    .filter((line) => line !== null)
    .join('\n');
}

export const KitchenDisplayView: React.FC<KitchenDisplayViewProps> = ({
  onBackToMenu,
  onViewOrderTracker,
  onLogout,
}) => {
  const [orders, setOrders] = useState<LiveOrder[]>(() => getAllOrders().filter((o) => !isTestOrder(o)));
  const [filter, setFilter] = useState<'active' | 'scheduled' | 'cooking' | 'ready' | 'completed_today' | 'history'>('active');
  const [currentDate, setCurrentDate] = useState(() => formatDisplayDate(new Date()));
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('afros_kitchen_chime_enabled');
      if (saved !== null) return saved === 'true';
    }
    return true;
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [silencedAlarms, setSilencedAlarms] = useState<Set<string>>(new Set());
  const [viewingDriverOrder, setViewingDriverOrder] = useState<LiveOrder | null>(null);
  const [driverModalOrder, setDriverModalOrder] = useState<LiveOrder | null>(null);
  const [whatsAppAlertOrder, setWhatsAppAlertOrder] = useState<LiveOrder | null>(null);
  const [pingedOrderId, setPingedOrderId] = useState<string | null>(null);
  const [activeDriversList, setActiveDriversList] = useState(() => getActiveDrivers());

  useEffect(() => {
    syncDriversFromCloud()
      .then(() => setActiveDriversList(getActiveDrivers()))
      .catch(() => {});
  }, []);

  const handleReRingDrivers = async (order: LiveOrder) => {
    try {
      await pingDriversForOrder(order);
      setPingedOrderId(order.orderId);
      window.setTimeout(() => {
        setPingedOrderId((prev) => (prev === order.orderId ? null : prev));
      }, 3000);
    } catch {}
  };
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [outOfStockIds, setOutOfStockIds] = useState<string[]>(() => getOutOfStockItemIds());

  // Track known order IDs to immediately chime on brand new incoming orders
  const knownOrderIdsRef = useRef<Set<string>>(
    new Set(
      getAllOrders()
        .filter((o) => !isTestOrder(o))
        .map((o) => String(o.orderId).replace('#', '').trim())
    )
  );
  const isInitializedRef = useRef<boolean>(false);

  // Subscribe to real-time stock updates
  useEffect(() => {
    const unsubStock = subscribeToStockStatus((ids) => {
      setOutOfStockIds(ids);
    });
    return unsubStock;
  }, []);

  // Unlock browser audio context on first user tap/click on tablet
  useEffect(() => {
    const handleGesture = () => unlockAudio();
    window.addEventListener('click', handleGesture, { passive: true });
    window.addEventListener('touchstart', handleGesture, { passive: true });
    const initTimer = setTimeout(() => {
      isInitializedRef.current = true;
    }, 1000);
    return () => {
      window.removeEventListener('click', handleGesture);
      window.removeEventListener('touchstart', handleGesture);
      clearTimeout(initTimer);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToOrders((newOrders) => {
      const cleanOrders = newOrders.filter((o) => !isTestOrder(o));
      const currentKnown = knownOrderIdsRef.current;
      const newIncoming = cleanOrders.filter((o) => {
        const cleanId = String(o.orderId).replace('#', '').trim();
        if (currentKnown.has(cleanId) || currentKnown.has(o.orderId)) return false;
        if (isUnpaidOnlineOrder(o)) return false;
        return true;
      });
      if (isInitializedRef.current && newIncoming.length > 0 && soundEnabled) {
        playKitchenChime();
      }
      cleanOrders.forEach((o) => {
        const cleanId = String(o.orderId).replace('#', '').trim();
        if (!isUnpaidOnlineOrder(o)) {
          currentKnown.add(cleanId);
          currentKnown.add(o.orderId);
        }
      });
      setOrders(cleanOrders);
    });

    const clockTimer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString());
      setCurrentDate(formatDisplayDate(now));

      if (soundEnabled) {
        const currentOrders = getAllOrders().filter((o) => !isTestOrder(o));

        // 1. Unaccepted Incoming Orders OR Scheduled Pre-Orders whose Fire-to-Grill time (20 mins before target) has arrived!
        const nowEpoch = now.getTime();
        const hasUnacceptedOrder = currentOrders.some((order) => {
          if (order.status !== 'received') return false;
          if (isUnpaidOnlineOrder(order)) return false;
          if (silencedAlarms.has(order.orderId)) return false;
          const preOrder = getPreOrderSchedule(order, nowEpoch);
          // If staff already accepted the pre-order into Hold mode and it's NOT time to cook yet, keep silent!
          if (preOrder && preOrder.isAcceptedHold && !preOrder.isTimeToCook) {
            return false;
          }
          return true;
        });

        // 2. Pre-Order Fire-to-Grill Wakeup Alarm (20 mins before customer's requested time)
        const hasDuePreOrderToCook = currentOrders.some((order) => {
          if (order.status !== 'received') return false;
          if (isUnpaidOnlineOrder(order)) return false;
          if (silencedAlarms.has(order.orderId)) return false;
          const preOrder = getPreOrderSchedule(order, nowEpoch);
          return Boolean(preOrder && preOrder.isAcceptedHold && preOrder.isTimeToCook);
        });

        // 3. Overdue Cooking Alarm: pulse alert chime every 4 seconds when cooking order exceeds 10 minutes
        const hasOverdueCookingOrder = currentOrders.some((order) => {
          if (order.status !== 'cooking') return false;
          if (silencedAlarms.has(order.orderId)) return false;
          const startedAt = getOrderCookingStartTime(order);
          const elapsedSeconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
          return elapsedSeconds >= 600; // 10 minutes reached
        });

        // Ringtone cadence:
        // Due pre-order fire alerts & incoming orders repeat every 3s; overdue cooking alerts pulse every 4s
        if (hasDuePreOrderToCook) {
          if (now.getSeconds() % 3 === 0) {
            playKitchenChime();
          }
        } else if (hasUnacceptedOrder) {
          if (now.getSeconds() % 3 === 0) {
            playKitchenChime();
          }
        } else if (hasOverdueCookingOrder) {
          if (now.getSeconds() % 4 === 0) {
            playCookingAlarm();
          }
        }
      }
    }, 1000);

    // Active 2-second live kitchen radar to guarantee instant detection across devices
    const radarTimer = setInterval(async () => {
      const freshOrders = await syncOrdersFromCloud();
      const cleanOrders = freshOrders.filter((o) => !isTestOrder(o));
      const currentKnown = knownOrderIdsRef.current;
      const newIncoming = cleanOrders.filter((o) => {
        const cleanId = String(o.orderId).replace('#', '').trim();
        if (currentKnown.has(cleanId) || currentKnown.has(o.orderId)) return false;
        if (isUnpaidOnlineOrder(o)) return false;
        return true;
      });
      if (isInitializedRef.current && newIncoming.length > 0 && soundEnabled) {
        playKitchenChime();
      }
      cleanOrders.forEach((o) => {
        const cleanId = String(o.orderId).replace('#', '').trim();
        if (!isUnpaidOnlineOrder(o)) {
          currentKnown.add(cleanId);
          currentKnown.add(o.orderId);
        }
      });
      setOrders(cleanOrders);
    }, 2000);

    return () => {
      unsubscribe();
      clearInterval(clockTimer);
      clearInterval(radarTimer);
    };
  }, [soundEnabled, silencedAlarms]);

  const toggleSilenceAlarm = (orderId: string) => {
    setSilencedAlarms((prev) => {
      const next = new Set(prev);
      if (next.has(orderId)) {
        next.delete(orderId);
      } else {
        next.add(orderId);
      }
      return next;
    });
  };

  const handleAcceptPreOrderHold = (orderId: string) => {
    setSilencedAlarms((prev) => {
      const next = new Set(prev);
      next.delete(orderId);
      return next;
    });

    const updated = acceptPreOrderHold(orderId);
    if (updated) {
      setOrders((prev) =>
        prev.map((o) => {
          const cleanO = o.orderId?.replace('#', '').trim();
          const cleanTarget = orderId.replace('#', '').trim();
          if (o.orderId === orderId || cleanO === cleanTarget) {
            return updated;
          }
          return o;
        })
      );
    } else {
      setOrders(getAllOrders().filter((o) => !isTestOrder(o)));
    }
    if (soundEnabled) {
      playCustomerUpdateChime();
    }
  };

  const handleStatusChange = (orderId: string, nextStatus: OrderStatus) => {
    // Reset silence state for this order whenever transitioning status
    setSilencedAlarms((prev) => {
      const next = new Set(prev);
      next.delete(orderId);
      return next;
    });

    const updated = updateOrderStatus(orderId, nextStatus);
    if (updated) {
      setOrders((prev) =>
        prev.map((o) => {
          const cleanO = o.orderId?.replace('#', '').trim();
          const cleanTarget = orderId.replace('#', '').trim();
          if (o.orderId === orderId || cleanO === cleanTarget) {
            return updated;
          }
          return o;
        })
      );
    } else {
      setOrders(getAllOrders().filter((o) => !isTestOrder(o)));
    }
    if (soundEnabled) {
      playCustomerUpdateChime();
    }
  };

  const handleAssignAndDispatch = (
    driverId: string,
    driverName: string,
    shouldDispatch: boolean = false
  ) => {
    if (!driverModalOrder) return;
    const targetId = driverModalOrder.orderId;
    const updated = assignOrderDriver(targetId, driverId, driverName);
    if (updated) {
      setOrders((prev) =>
        prev.map((o) =>
          o.orderId === targetId || o.orderId?.replace('#', '').trim() === targetId.replace('#', '').trim()
            ? updated
            : o
        )
      );
    }
    if (shouldDispatch && driverModalOrder.status === 'ready') {
      handleStatusChange(targetId, 'dispatched');
    } else if (soundEnabled) {
      playCustomerUpdateChime();
    }
    setDriverModalOrder(null);
  };

  const handlePrintSlip = (order: LiveOrder) => {
    const isDelivery = order.orderMode === 'delivery';
    const paymentInfo = getKitchenPaymentDisplay(order);
    const preOrderInfo = getPreOrderSchedule(order);
    const printWindow = window.open('', '_blank', 'width=380,height=600');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Order #${order.orderId} - Kitchen Slip</title>
          <style>
            body { font-family: monospace; font-size: 13px; padding: 12px; margin: 0; line-height: 1.4; }
            .center { text-align: center; }
            .bold { font-weight: bold; }
            .line { border-top: 1px dashed #000; margin: 8px 0; }
            .item { margin-bottom: 6px; }
            .badge { display: inline-block; padding: 2px 6px; background: #eee; font-weight: bold; }
            .pay-box { border: 2px solid #000; padding: 6px 8px; margin: 8px 0; text-align: center; }
            .pay-box-collect { background: #000; color: #fff; }
          </style>
        </head>
        <body>
          <div class="center bold" style="font-size: 16px;">AFRO’S CHICKEN (HILLCREST)</div>
          <div class="center">Shop 5, The Junction, Hillcrest</div>
          <div class="line"></div>
          <div class="bold" style="font-size: 18px;">ORDER #${order.orderId}</div>
          <div class="badge">${isDelivery ? '🏍️ HOME DELIVERY' : '🛍️ STORE COLLECTION'}</div>
          <div>Time: ${order.createdAt} (${order.preferredTime})</div>
          ${
            preOrderInfo
              ? `<div class="pay-box pay-box-collect">
                   <div class="bold" style="font-size: 14px;">*** PRE-ORDER: DO NOT COOK EARLY ***</div>
                   <div style="font-size: 12px;">REQUIRED AT: ${formatShortClock(preOrderInfo.scheduledTargetAt)} • START GRILL: ${formatShortClock(preOrderInfo.fireToGrillAt)}</div>
                 </div>`
              : ''
          }
          <div class="pay-box ${paymentInfo.kind === 'collect_now' || paymentInfo.kind === 'online_pending' ? 'pay-box-collect' : ''}">
            <div class="bold" style="font-size: 14px;">${paymentInfo.printHeadline}</div>
            <div style="font-size: 11px;">${paymentInfo.printSubline}</div>
          </div>
          <div class="line"></div>
          <div><span class="bold">Customer:</span> ${order.customer?.customerName || 'Customer'}</div>
          <div><span class="bold">Phone:</span> ${order.customer?.phone || 'N/A'}</div>
          ${
            isDelivery
              ? `<div><span class="bold">Address:</span> ${order.customer?.address || ''}, ${order.customer?.suburb || 'Hillcrest'}</div>
                 ${order.customer?.complexOrUnit ? `<div>Unit: ${order.customer.complexOrUnit}</div>` : ''}
                 ${order.customer?.gateCode ? `<div>Gate Code: ${order.customer.gateCode}</div>` : ''}
                 ${order.customer?.notes ? `<div>Notes: ${order.customer.notes}</div>` : ''}`
              : ''
          }
          <div class="line"></div>
          <div class="bold">ITEMS:</div>
          ${(Array.isArray(order.items) ? order.items : [])
            .map(
              (i) => `
            <div class="item">
              <div class="bold">${i.quantity}x ${i.menuItem?.name || 'Meal'}</div>
              ${i.customization?.preparationStyle ? `<div>- Prep: ${i.customization.preparationStyle}</div>` : ''}
              ${i.customization?.flavour ? `<div>- Baste: ${i.customization.flavour.toUpperCase()}</div>` : ''}
              ${i.customization?.side ? `<div>- Side: ${i.customization.side}</div>` : ''}
              ${i.customization?.notes ? `<div>- Notes: ${i.customization.notes}</div>` : ''}
            </div>
          `
            )
            .join('')}
          <div class="line"></div>
          ${order.deliveryFee ? `<div>Delivery Fee: R${order.deliveryFee.toFixed(2)}</div>` : ''}
          ${order.tip ? `<div>Driver Tip: R${order.tip.toFixed(2)}</div>` : ''}
          <div class="bold" style="font-size: 15px;">TOTAL: R${(typeof order.grandTotal === 'number' ? order.grandTotal : 0).toFixed(2)}</div>
          <div class="bold">Payment: ${paymentInfo.footerBadge}</div>
          <div class="line"></div>
          <div class="center">*** THANK YOU ***</div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  // Filter orders safely: Only display real non-test orders, and only paid PayFast orders or COD orders to the kitchen!
  const validOrders = orders.filter((o): o is LiveOrder => Boolean(o && typeof o === 'object' && o.orderId && !isTestOrder(o)));
  const kitchenEligibleOrders = validOrders.filter((o) => {
    // If order was placed via Paystack / Ozow / PayFast, ONLY show to kitchen once payment is approved (paid)
    if (isUnpaidOnlineOrder(o)) {
      return false;
    }
    return true;
  });
  const activeOrders = kitchenEligibleOrders.filter((o) => o.status !== 'completed' && o.status !== 'cancelled');
  const scheduledOrders = activeOrders.filter((o) => o.status === 'received' && Boolean(getPreOrderSchedule(o)));
  const cookingOrders = kitchenEligibleOrders.filter((o) => o.status === 'cooking');
  const readyOrders = kitchenEligibleOrders.filter((o) => o.status === 'ready' || o.status === 'dispatched');

  // Extract completion timestamp safely to sort history newest-first
  const getOrderCompletionEpoch = (order: LiveOrder): number => {
    if (typeof order.completedAt === 'number' && order.completedAt > 0) {
      return order.completedAt;
    }
    const timeline = Array.isArray(order.timeline) ? order.timeline : [];
    const completedEvent = timeline.slice().reverse().find((t) => t.status === 'completed');
    if (typeof completedEvent?.epochTime === 'number' && completedEvent.epochTime > 0) {
      return completedEvent.epochTime;
    }
    const lastEvent = timeline[timeline.length - 1];
    if (typeof lastEvent?.epochTime === 'number' && lastEvent.epochTime > 0) {
      return lastEvent.epochTime;
    }
    const firstEvent = timeline[0];
    if (typeof firstEvent?.epochTime === 'number' && firstEvent.epochTime > 0) {
      return firstEvent.epochTime;
    }
    if (completedEvent?.timestamp) {
      const match = completedEvent.timestamp.match(/(\d{1,2}):(\d{2})/);
      if (match) {
        const d = new Date();
        let hours = parseInt(match[1], 10);
        const minutes = parseInt(match[2], 10);
        if (/pm/i.test(completedEvent.timestamp) && hours < 12) hours += 12;
        if (/am/i.test(completedEvent.timestamp) && hours === 12) hours = 0;
        d.setHours(hours, minutes, 0, 0);
        // If parsed time is ahead of current time, it belonged to a previous day
        if (d.getTime() > Date.now()) {
          d.setDate(d.getDate() - 1);
        }
        return d.getTime();
      }
    }
    return 0;
  };

  // Helper to extract numeric order sequence (supports new D-MMDD-XX and legacy D-DDXX)
  const extractOrderSequence = (orderId: string): number => {
    const cleanId = String(orderId || '').replace('#', '').trim();
    const mmddMatch = cleanId.match(/^[A-Za-z]+-(\d{2})(\d{2})-(\d+)$/);
    if (mmddMatch) {
      const month = parseInt(mmddMatch[1], 10);
      const day = parseInt(mmddMatch[2], 10);
      const counter = parseInt(mmddMatch[3], 10);
      return 10_000_000 + month * 100_000 + day * 1_000 + counter;
    }
    const match = cleanId.match(/^[A-Za-z]*-?(\d{2})(\d{2,})$/);
    if (match) {
      const day = parseInt(match[1], 10);
      const counter = parseInt(match[2], 10);
      const currentDay = new Date().getDate();
      const effectiveDay = day > currentDay ? day - 31 : day;
      return effectiveDay * 10000 + counter;
    }
    const num = parseInt(cleanId.replace(/[^0-9]/g, ''), 10);
    return isNaN(num) ? 0 : num;
  };

  // Latest completed orders at the top-left, descending to oldest
  const completedOrders = [...validOrders.filter((o) => o.status === 'completed')].sort((a, b) => {
    const timeA = getOrderCompletionEpoch(a);
    const timeB = getOrderCompletionEpoch(b);
    if (timeA && timeB && Math.abs(timeA - timeB) > 2000) {
      return timeB - timeA; // newest completed first (top-left)
    }

    // Numerical order sequence comparison: D-0903 (90003) > D-0902 (90002) > D-0810 (80010)
    const seqA = extractOrderSequence(a.orderId);
    const seqB = extractOrderSequence(b.orderId);
    if (seqA && seqB && seqA !== seqB) {
      return seqB - seqA; // higher order number is newer -> top-left!
    }

    if (timeA && !timeB) return -1;
    if (!timeA && timeB) return 1;

    return validOrders.indexOf(a) - validOrders.indexOf(b);
  });

  const todayStr = getLocalTodayDateString();

  // Completed Orders FOR TODAY ONLY
  const completedTodayOrders = completedOrders.filter((o) => isOrderCompletedToday(o, todayStr));

  // History: Completed on prior days or cancelled
  const historyOrders = [
    ...completedOrders.filter((o) => !isOrderCompletedToday(o, todayStr)),
    ...validOrders.filter((o) => o.status === 'cancelled')
  ];

  const displayedOrders =
    filter === 'active'
      ? activeOrders
      : filter === 'scheduled'
      ? scheduledOrders
      : filter === 'cooking'
      ? cookingOrders
      : filter === 'ready'
      ? readyOrders
      : filter === 'completed_today'
      ? completedTodayOrders
      : historyOrders;

  return (
    <div className="min-h-screen bg-[#0d0d12] text-zinc-100 flex flex-col font-sans">
      
      {/* Top Tablet Navigation Header */}
      <header className="sticky top-0 z-40 bg-[#14141a] border-b border-white/10 px-4 sm:px-6 py-3 flex items-center justify-between shadow-xl">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToMenu}
            className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Customer Menu</span>
          </button>

          <div className="h-6 w-px bg-white/10 hidden sm:block" />

          <div>
            <div className="flex items-center gap-2">
              <span className="text-base sm:text-lg font-black tracking-tight text-white uppercase">
                🍳 KITCHEN DISPLAY SYSTEM
              </span>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#FFD100]/20 text-[#FFD100] border border-[#FFD100]/40">
                HILLCREST SHOP
              </span>
            </div>
            <div className="text-[11px] text-zinc-400">
              Live orders updating in real-time
            </div>
          </div>
        </div>

        {/* Clock, Stock & Sound Control */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Stock / 86 Items Control Button */}
          <button
            type="button"
            onClick={() => setIsStockModalOpen(true)}
            className={`p-2 px-2.5 sm:px-3 rounded-xl border text-xs font-black flex items-center gap-1.5 sm:gap-2 transition-all cursor-pointer shadow-sm select-none ${
              outOfStockIds.length > 0
                ? 'bg-amber-500/20 border-amber-500/60 text-amber-300 hover:bg-amber-500/30 ring-1 ring-amber-500/40'
                : 'bg-zinc-900 hover:bg-zinc-800 border-white/10 text-zinc-300 hover:text-white'
            }`}
            title="Manage Menu Item Stock Availability (86 List)"
          >
            <PackageX className={`w-4 h-4 shrink-0 ${outOfStockIds.length > 0 ? 'text-amber-400' : 'text-zinc-400'}`} />
            <span className="hidden xs:inline sm:inline">Stock</span>
            {outOfStockIds.length > 0 ? (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-black text-[10px] font-black uppercase tracking-wider">
                {outOfStockIds.length} Out
              </span>
            ) : (
              <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                All In
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (typeof window !== 'undefined') {
                localStorage.setItem('afros_kitchen_chime_enabled', String(next));
              }
              if (next) {
                playKitchenChime();
              }
            }}
            className={`p-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              soundEnabled
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                : 'bg-zinc-800 border-white/10 text-zinc-500'
            }`}
            title="Toggle or test audio chime"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden md:inline">{soundEnabled ? 'Chime ON (Tap to test)' : 'Chime Muted'}</span>
          </button>

          <div className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-white/10 font-mono text-sm sm:text-base font-black text-amber-400 shrink-0">
            {currentDate}
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-white/10 font-mono text-sm sm:text-base font-black text-amber-400 shrink-0">
            {currentTime}
          </div>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="p-2 px-3 rounded-xl bg-red-950/50 hover:bg-red-900/70 border border-red-500/30 text-red-300 hover:text-white transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer shadow-sm"
              title="Exit Staff Portal"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Filter Status Bar */}
      <div className="bg-[#121217] border-b border-white/10 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setFilter('active')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
              filter === 'active'
                ? 'bg-rose-600 text-white shadow-md'
                : 'bg-zinc-900 text-zinc-400 hover:text-white border border-white/5'
            }`}
          >
            <span>All Active</span>
            <span className="px-1.5 py-0.2 rounded-full bg-black/40 text-[10px]">
              {activeOrders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilter('scheduled')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              filter === 'scheduled'
                ? 'bg-purple-600 text-white shadow-md ring-1 ring-purple-300'
                : scheduledOrders.length > 0
                ? 'bg-purple-950/60 text-purple-200 hover:text-white border border-purple-500/50'
                : 'bg-zinc-900 text-zinc-400 hover:text-white border border-white/5'
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5 text-purple-300 shrink-0" />
            <span>Pre-Orders</span>
            <span className="px-1.5 py-0.2 rounded-full bg-black/40 text-[10px]">
              {scheduledOrders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilter('cooking')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
              filter === 'cooking'
                ? 'bg-amber-500 text-zinc-950 shadow-md font-black'
                : 'bg-zinc-900 text-zinc-400 hover:text-white border border-white/5'
            }`}
          >
            <span>🔥 On Grill</span>
            <span className="px-1.5 py-0.2 rounded-full bg-black/40 text-[10px]">
              {cookingOrders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilter('ready')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
              filter === 'ready'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'bg-zinc-900 text-zinc-400 hover:text-white border border-white/5'
            }`}
          >
            <span>🛍️ Ready / Dispatched</span>
            <span className="px-1.5 py-0.2 rounded-full bg-black/40 text-[10px]">
              {readyOrders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilter('completed_today')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              filter === 'completed_today'
                ? 'bg-teal-600 text-white shadow-md'
                : 'bg-zinc-900 text-zinc-400 hover:text-white border border-white/5'
            }`}
          >
            <CheckCircle className="w-3.5 h-3.5 text-teal-300" />
            <span>Completed Orders</span>
            <span className="px-1.5 py-0.2 rounded-full bg-black/40 text-[10px]">
              {completedTodayOrders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilter('history')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              filter === 'history'
                ? 'bg-zinc-700 text-white shadow-md'
                : 'bg-zinc-900 text-zinc-400 hover:text-white border border-white/5'
            }`}
          >
            <span>History</span>
            <span className="px-1.5 py-0.2 rounded-full bg-black/40 text-[10px]">
              {historyOrders.length}
            </span>
          </button>

          {filter === 'history' && historyOrders.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Delete all past history orders? Today\'s completed orders will remain safe.')) {
                  for (const o of historyOrders) {
                    deleteOrder(o.orderId);
                  }
                  setOrders(getAllOrders());
                }
              }}
              className="p-1 px-2.5 rounded-xl bg-zinc-900 hover:bg-red-600/20 text-[11px] font-bold text-zinc-400 hover:text-red-400 border border-white/10 flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm ml-1 shrink-0 whitespace-nowrap"
              title="Delete all past completed tickets"
            >
              <Trash2 className="w-3 h-3 text-red-400" />
              <span>Clear History</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={async () => {
              setIsSyncing(true);
              const fresh = await syncOrdersFromCloud();
              setOrders(fresh);
              setTimeout(() => setIsSyncing(false), 600);
            }}
            disabled={isSyncing}
            className="p-1.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-bold text-zinc-300 hover:text-white flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
            title="Fetch latest orders from cloud"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-rose-400 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing...' : 'Sync Cloud'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (window.confirm('Clear all orders from the kitchen display and cloud?')) {
                clearAllOrders();
                setOrders([]);
              }
            }}
            className="p-1.5 px-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-bold text-zinc-400 hover:text-rose-400 flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
            title="Clear all kitchen orders"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Clear Tickets</span>
          </button>

          <div className="text-xs text-zinc-400 flex items-center gap-1.5">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="hidden sm:inline">Live Radar</span>
          </div>
        </div>
      </div>

      {/* Orders Grid */}
      <main className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4">
        {/* Real-time Drivers On Duty strip for Kitchen Staff */}
        <DriverAvailabilityBar variant="kitchen" />

        {displayedOrders.length === 0 ? (
          <div className="h-96 flex flex-col items-center justify-center text-center p-8 bg-zinc-900/40 rounded-3xl border border-white/5 text-zinc-500">
            <div className="w-16 h-16 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center text-3xl mb-3">
              🍽️
            </div>
            <h3 className="text-lg font-black text-zinc-300">
              {filter === 'completed_today'
                ? "No completed orders for today yet"
                : filter === 'history'
                ? 'No past history orders'
                : filter !== 'active'
                ? `No orders in "${filter}" column`
                : 'No orders on screen'}
            </h3>
            <p className="text-xs text-zinc-500 mt-1 max-w-sm">
              Live orders from customer phones and counter checkouts appear here automatically with audio chimes.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5">
              {filter !== 'active' && (
                <button
                  type="button"
                  onClick={() => setFilter('active')}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs flex items-center gap-2 cursor-pointer transition-colors shadow-lg"
                >
                  <span>🔥 View All Active Orders ({activeOrders.length})</span>
                </button>
              )}

              <button
                type="button"
                onClick={async () => {
                  setIsSyncing(true);
                  const fresh = await syncOrdersFromCloud();
                  setOrders(fresh.length > 0 ? fresh : getAllOrders());
                  setTimeout(() => setIsSyncing(false), 600);
                }}
                disabled={isSyncing}
                className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs flex items-center gap-2 cursor-pointer transition-colors border border-white/10"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-rose-400 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>Fetch Past Orders From Cloud</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {displayedOrders.map((order) => {
              if (!order || !order.orderId) return null;
              const isDelivery = order.orderMode === 'delivery';
              const customer = order.customer || {
                customerName: 'Customer',
                phone: '',
                address: '',
                suburb: 'Hillcrest',
                complexOrUnit: '',
                gateCode: '',
                notes: '',
              };
              const customerName = customer.customerName || 'Customer';
              const rawPhone = customer.phone || '';
              const cleanPhone = rawPhone.replace(/[^0-9]/g, '');
              const address = customer.address || '';
              const suburb = customer.suburb || 'Hillcrest';
              const googleMapsUrl = generateGoogleMapsUrl(address, suburb);
              const items = Array.isArray(order.items) ? order.items : [];
              const grandTotal = typeof order.grandTotal === 'number' ? order.grandTotal : 0;
              const subtotal = typeof order.subtotal === 'number' ? order.subtotal : (items.reduce((sum: number, it: any) => sum + (it.itemTotal || 0), 0) || grandTotal);
              const deliveryFee = typeof order.deliveryFee === 'number' ? order.deliveryFee : (isDelivery ? 25 : 0);
              const tip = typeof order.tip === 'number' ? order.tip : 0;
              const createdAt = order.createdAt || 'Just now';
              const preferredTime = order.preferredTime || 'ASAP';
              const paymentInfo = getKitchenPaymentDisplay(order);
              const preOrder = order.status === 'received' ? getPreOrderSchedule(order) : null;

              return (
                <div
                  key={order.orderId}
                  className={`rounded-3xl border bg-[#171720] flex flex-col overflow-hidden shadow-2xl transition-all ${
                    preOrder && !preOrder.isTimeToCook
                      ? 'border-purple-500/80 ring-1 ring-purple-500/40 hover:border-purple-400'
                      : preOrder && preOrder.isTimeToCook
                      ? 'border-orange-400 ring-2 ring-orange-500/60 shadow-orange-500/20'
                      : paymentInfo.kind === 'collect_now'
                      ? 'border-red-500/70 ring-1 ring-red-500/30 hover:border-red-400'
                      : paymentInfo.kind === 'paid_online'
                      ? 'border-emerald-500/35 hover:border-emerald-400/60'
                      : 'border-orange-500/25 hover:border-orange-500/40'
                  }`}
                >
                  {/* Card Header - Professional 2-Tier Commercial KDS Layout */}
                  <div className="p-3.5 sm:p-4 border-b border-orange-500/20 bg-zinc-950 text-zinc-100 space-y-2.5">
                    {/* Tier 1: Order Identity & Action Toolbar */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <h3 className="text-lg sm:text-xl font-mono font-black text-white tracking-tight whitespace-nowrap shrink-0">
                          #{order.orderId}
                        </h3>
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider whitespace-nowrap shrink-0 flex items-center gap-1.5 shadow-sm ${
                            isDelivery ? 'bg-orange-500 text-zinc-950' : 'bg-[#FFD100] text-zinc-950'
                          }`}
                        >
                          {isDelivery ? (
                            <Truck className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <ShoppingBag className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                          )}
                          <span>{isDelivery ? 'DELIVERY' : 'COLLECTION'}</span>
                          {isDelivery && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDriverModalOrder(order);
                              }}
                              className="ml-0.5 px-1.5 py-0.5 bg-black/35 hover:bg-black/70 text-white rounded text-[10px] font-black cursor-pointer transition-colors"
                              title={order.driverName ? 'Click to switch or reassign driver' : 'Click to assign a driver'}
                            >
                              {order.driverName ? `${order.driverName.replace(/^Driver\s*-\s*/i, '')} ✎` : 'Assign Driver ✎'}
                            </button>
                          )}
                        </span>
                      </div>

                      {/* Grouped Print & Delete Toolbar */}
                      <div className="flex items-center gap-1 bg-zinc-900/90 p-1 rounded-xl border border-white/10 shrink-0 shadow-sm">
                        <button
                          type="button"
                          onClick={() => handlePrintSlip(order)}
                          className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                          title="Print kitchen docket"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete order #${order.orderId}?`)) {
                              deleteOrder(order.orderId);
                              setOrders((prev) => prev.filter((o) => o.orderId !== order.orderId));
                            }
                          }}
                          className="p-1.5 rounded-lg hover:bg-red-500/20 text-zinc-400 hover:text-red-400 transition-colors cursor-pointer"
                          title="Delete order"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Tier 2: Timing, Ringing Alerts & Kitchen Timers */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10 flex-wrap">
                      {/* Clean Timestamp & Target Delivery/Collection Window */}
                      <div className="flex items-center gap-2 text-xs text-zinc-300 whitespace-nowrap">
                        <div className="flex items-center gap-1 text-zinc-400">
                          <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>Placed: {createdAt.includes(' ') ? createdAt.split(' ').slice(1).join(' ') : createdAt}</span>
                        </div>
                        <span className="text-zinc-600">•</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-md font-black text-[11px] uppercase inline-flex items-center gap-1 ${
                            !preferredTime.toUpperCase().includes('ASAP')
                              ? 'bg-[#FFD100] text-black border-2 border-white shadow-[0_0_12px_rgba(255,209,0,0.65)] animate-pulse'
                              : 'bg-amber-400/20 border border-amber-400/40 text-amber-300 animate-pulse'
                          }`}
                        >
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>{preferredTime}</span>
                        </span>
                      </div>

                      {/* Dynamic Alert / Silence / Cook Timer */}
                      <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
                        {/* Incoming Order / Pre-Order Hold / Pre-Order Fire Wakeup Badge */}
                        {order.status === 'received' && (() => {
                          const isSilenced = silencedAlarms.has(order.orderId);
                          if (preOrder && preOrder.isAcceptedHold && !preOrder.isTimeToCook) {
                            return (
                              <div
                                className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl border bg-purple-600/25 border-purple-400/60 text-purple-200 font-black text-xs shadow-sm whitespace-nowrap"
                                title={`Pre-order accepted and holding. Auto-alerts at ${formatShortClock(preOrder.fireToGrillAt)}`}
                              >
                                <PauseCircle className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                                <span className="uppercase tracking-wide text-[11px]">
                                  Holding • {formatCountdownHMS(preOrder.msUntilFire)}
                                </span>
                              </div>
                            );
                          }

                          const isFireWakeup = Boolean(preOrder && preOrder.isAcceptedHold && preOrder.isTimeToCook);
                          return (
                            <div className="flex items-center gap-1.5 whitespace-nowrap shrink-0">
                              <div
                                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border font-black text-xs shadow-md whitespace-nowrap transition-all ${
                                  isSilenced
                                    ? 'bg-zinc-800/90 border-zinc-700 text-zinc-400'
                                    : isFireWakeup
                                    ? 'bg-orange-600 border-yellow-300 text-white shadow-orange-500/40 animate-pulse'
                                    : 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-amber-500/20 animate-pulse'
                                }`}
                                title={isFireWakeup ? 'Time to start grilling this pre-order!' : 'Incoming order awaiting kitchen acceptance'}
                              >
                                <Bell className={`w-3.5 h-3.5 shrink-0 ${isSilenced ? 'text-zinc-500' : isFireWakeup ? 'text-yellow-300 animate-bounce' : 'text-amber-400 animate-bounce'}`} />
                                <span className="whitespace-nowrap font-black uppercase tracking-wide text-[11px]">
                                  {isSilenced
                                    ? isFireWakeup ? 'Fire Pre-Order (Muted)' : 'New Order (Muted)'
                                    : isFireWakeup ? '🔥 FIRE TO GRILL NOW' : preOrder ? 'New Pre-Order Ringing' : 'New Order Ringing'}
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() => toggleSilenceAlarm(order.orderId)}
                                className={`px-2.5 py-1 rounded-xl text-xs font-black uppercase tracking-wider border cursor-pointer transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap ${
                                  isSilenced
                                    ? 'bg-zinc-800 text-zinc-300 border-zinc-700 hover:bg-zinc-700'
                                    : 'bg-[#FFD100] hover:bg-[#ffe14d] text-zinc-950 border-amber-300 animate-bounce'
                                }`}
                                title={isSilenced ? 'Unmute ringtone for this ticket' : 'Silence ringtone for this ticket'}
                              >
                                {isSilenced ? (
                                  <VolumeX className="w-3.5 h-3.5 shrink-0" />
                                ) : (
                                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                                )}
                                <span>{isSilenced ? 'Muted' : 'Silence'}</span>
                              </button>
                            </div>
                          );
                        })()}

                        {/* 10-Minute Cooking Countdown Timer & Overdue Alarm */}
                        {order.status === 'cooking' && (() => {
                          const cookingStart = getOrderCookingStartTime(order);
                          const elapsedSeconds = Math.max(0, Math.floor((Date.now() - cookingStart) / 1000));
                          const remainingSeconds = 600 - elapsedSeconds;
                          const isOverdue = remainingSeconds <= 0;
                          const isSilenced = silencedAlarms.has(order.orderId);

                          if (!isOverdue) {
                            const mins = Math.floor(remainingSeconds / 60);
                            const secs = remainingSeconds % 60;
                            const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
                            const isWarning = remainingSeconds <= 180; // under 3 minutes

                            return (
                              <div
                                className={`flex items-center gap-2 px-3 py-1 rounded-xl border font-mono font-black text-xs shadow-md whitespace-nowrap shrink-0 transition-all ${
                                  isWarning
                                    ? 'bg-amber-500/25 border-amber-500/70 text-amber-300 animate-pulse'
                                    : 'bg-orange-500/20 border-orange-500/40 text-orange-400'
                                }`}
                                title="Target grill & pack timer: 10 minutes"
                              >
                                <Flame
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    isWarning ? 'text-amber-400 animate-bounce' : 'text-orange-400'
                                  }`}
                                />
                                <span className="font-bold">Cook:</span>
                                <span className="text-sm font-black">{formattedTime}</span>
                              </div>
                            );
                          } else {
                            const overdueSeconds = Math.abs(remainingSeconds);
                            const oMins = Math.floor(overdueSeconds / 60);
                            const oSecs = overdueSeconds % 60;
                            const formattedOverdue = `${String(oMins).padStart(2, '0')}:${String(oSecs).padStart(2, '0')}`;

                            return (
                              <div className="flex items-center gap-1.5 whitespace-nowrap shrink-0">
                                <div
                                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-red-600 border border-red-400 text-white font-mono font-black text-xs shadow-lg animate-pulse whitespace-nowrap"
                                  title="Cooking time exceeded 10 minutes! Order is overdue."
                                >
                                  <AlertCircle className="w-3.5 h-3.5 text-white animate-spin shrink-0" />
                                  <span>OVERDUE -{formattedOverdue}</span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => toggleSilenceAlarm(order.orderId)}
                                  className={`px-2.5 py-1 rounded-xl text-xs font-black uppercase tracking-wider border cursor-pointer transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap ${
                                    isSilenced
                                      ? 'bg-zinc-800 text-zinc-300 border-zinc-700 hover:bg-zinc-700'
                                      : 'bg-[#FFD100] hover:bg-[#ffe14d] text-zinc-950 border-amber-300 animate-bounce'
                                  }`}
                                  title={isSilenced ? 'Alarm muted for this ticket' : 'Silence alarm for this ticket'}
                                >
                                  {isSilenced ? (
                                    <VolumeX className="w-3.5 h-3.5 shrink-0" />
                                  ) : (
                                    <Volume2 className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                  <span>{isSilenced ? 'Muted' : 'Silence'}</span>
                                </button>
                              </div>
                            );
                          }
                        })()}
                      </div>
                    </div>
                  </div>

                  {/* Pre-Order Hold & Fire-to-Grill Alert Banner (Prevents cooking delayed orders early!) */}
                  {preOrder && (
                    <div
                      className={`px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2.5 border-b ${
                        preOrder.isTimeToCook
                          ? 'bg-gradient-to-r from-orange-600 via-red-600 to-orange-600 text-white border-yellow-300 animate-pulse'
                          : preOrder.isAcceptedHold
                          ? 'bg-purple-950/90 text-purple-100 border-purple-400/50'
                          : 'bg-purple-700 text-white border-yellow-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`p-1.5 rounded-xl shrink-0 ${
                            preOrder.isTimeToCook
                              ? 'bg-yellow-300 text-zinc-950 animate-bounce'
                              : preOrder.isAcceptedHold
                              ? 'bg-purple-500/30 border border-purple-400/50 text-purple-200'
                              : 'bg-yellow-300 text-zinc-950 animate-pulse'
                          }`}
                        >
                          {preOrder.isTimeToCook ? (
                            <Flame className="w-5 h-5" />
                          ) : preOrder.isAcceptedHold ? (
                            <PauseCircle className="w-5 h-5" />
                          ) : (
                            <CalendarClock className="w-5 h-5" />
                          )}
                        </div>

                        <div className="min-w-0 leading-tight">
                          <div className="text-xs sm:text-sm font-black uppercase tracking-wide text-white">
                            {preOrder.isTimeToCook
                              ? '🔥 TIME TO COOK PRE-ORDER NOW!'
                              : preOrder.isAcceptedHold
                              ? '⏸️ PRE-ORDER ACCEPTED — ON HOLD'
                              : '⏰ DELAYED PRE-ORDER — DO NOT COOK YET!'}
                          </div>
                          <div
                            className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider mt-0.5 ${
                              preOrder.isTimeToCook
                                ? 'text-yellow-200'
                                : preOrder.isAcceptedHold
                                ? 'text-purple-200'
                                : 'text-yellow-200'
                            }`}
                          >
                            {preOrder.isTimeToCook
                              ? `REQUIRED AT ${formatShortClock(preOrder.scheduledTargetAt)} • START 10-MIN GRILL TIMER NOW`
                              : `REQUIRED AT ${formatShortClock(preOrder.scheduledTargetAt)} • START GRILL AT ${formatShortClock(preOrder.fireToGrillAt)} (20M BEFORE)`}
                          </div>
                        </div>
                      </div>

                      <div
                        className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-mono font-black uppercase tracking-wider whitespace-nowrap shrink-0 shadow-sm ${
                          preOrder.isTimeToCook
                            ? 'bg-yellow-300 text-zinc-950'
                            : preOrder.isAcceptedHold
                            ? 'bg-purple-500/30 text-yellow-300 border border-purple-300/40'
                            : 'bg-yellow-300 text-zinc-950'
                        }`}
                      >
                        {preOrder.isTimeToCook
                          ? 'FIRE NOW'
                          : `GRILL IN ${formatCountdownHMS(preOrder.msUntilFire)}`}
                      </div>
                    </div>
                  )}

                  {/* Prominent Payment Action Banner (Impossible for staff to miss!) */}
                  <div
                    className={`px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2.5 border-b ${
                      paymentInfo.kind === 'paid_online'
                        ? 'bg-emerald-600 text-white border-emerald-400/60'
                        : paymentInfo.kind === 'collect_now'
                        ? 'bg-red-600 text-white border-yellow-300/80'
                        : paymentInfo.kind === 'cod_collected'
                        ? 'bg-amber-500/15 text-amber-200 border-amber-500/35'
                        : 'bg-rose-700 text-white border-rose-400'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {paymentInfo.kind === 'paid_online' ? (
                        <div className="p-1.5 rounded-xl bg-white/15 shrink-0">
                          <ShieldCheck className="w-5 h-5 text-white" />
                        </div>
                      ) : paymentInfo.kind === 'collect_now' ? (
                        <div className="p-1.5 rounded-xl bg-yellow-300 text-zinc-950 shrink-0 animate-pulse shadow">
                          <Banknote className="w-5 h-5" />
                        </div>
                      ) : paymentInfo.kind === 'cod_collected' ? (
                        <div className="p-1.5 rounded-xl bg-amber-500/20 border border-amber-400/30 shrink-0">
                          <Banknote className="w-5 h-5 text-amber-300" />
                        </div>
                      ) : (
                        <div className="p-1.5 rounded-xl bg-white/15 shrink-0 animate-pulse">
                          <AlertCircle className="w-5 h-5 text-white" />
                        </div>
                      )}

                      <div className="min-w-0 leading-tight">
                        <div
                          className={`text-xs sm:text-sm font-black uppercase tracking-wide ${
                            paymentInfo.kind === 'cod_collected' ? 'text-amber-300' : 'text-white'
                          }`}
                        >
                          {paymentInfo.bannerTitle}
                        </div>
                        <div
                          className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider mt-0.5 ${
                            paymentInfo.kind === 'paid_online'
                              ? 'text-emerald-100'
                              : paymentInfo.kind === 'collect_now'
                              ? 'text-yellow-200'
                              : paymentInfo.kind === 'cod_collected'
                              ? 'text-amber-100/80'
                              : 'text-rose-100'
                          }`}
                        >
                          {paymentInfo.bannerSubtitle}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-black uppercase tracking-wider whitespace-nowrap shrink-0 shadow-sm ${
                        paymentInfo.kind === 'paid_online'
                          ? 'bg-white/20 text-white border border-white/30'
                          : paymentInfo.kind === 'collect_now'
                          ? 'bg-yellow-300 text-zinc-950 border border-yellow-100'
                          : paymentInfo.kind === 'cod_collected'
                          ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                          : 'bg-white/20 text-white border border-white/30'
                      }`}
                    >
                      {paymentInfo.bannerPill}
                    </span>
                  </div>

                  {/* Customer & Location Info */}
                  <div className="p-4 bg-zinc-950/60 border-b border-white/5 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-white text-sm">
                        {customerName}
                      </span>
                      {rawPhone ? (
                        <a
                          href={`tel:${cleanPhone}`}
                          className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3" />
                          <span>{rawPhone}</span>
                        </a>
                      ) : (
                        <span className="text-zinc-500 text-[11px]">No Phone</span>
                      )}
                    </div>

                    {isDelivery && (
                      <div className="pt-1 text-[11px] text-zinc-300 space-y-0.5">
                        <div className="font-semibold text-white">
                          📍 {address && address.toLowerCase().trim() !== suburb.toLowerCase().trim() ? `${address}, ${suburb}` : (address || suburb)}
                        </div>
                        {customer.complexOrUnit && (
                          <div className="text-amber-300">Unit: {customer.complexOrUnit}</div>
                        )}
                        {customer.gateCode && (
                          <div className="text-amber-300 font-bold">🔑 Gate Code: {customer.gateCode}</div>
                        )}
                        {customer.notes && (
                          <div className="italic text-zinc-400">"{customer.notes}"</div>
                        )}

                        <div className="pt-2 flex gap-2">
                          <a
                            href={googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 py-2 px-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                            title="Open Google Maps turn-by-turn navigation"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>Driver GPS</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => setViewingDriverOrder(order)}
                            className="flex-1 py-2 px-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-sm"
                            title="View Driver Dispatch Details & WhatsApp link"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            <span>Driver Dispatch</span>
                          </button>
                        </div>

                        {/* Backup Driver Alert Bar (WhatsApp + Re-Ring Phones) for active deliveries */}
                        {['received', 'cooking', 'ready'].includes(order.status) && (() => {
                          const nowTs = Date.now();
                          const orderEpoch =
                            order.timeline?.[0]?.epochTime ||
                            (order.createdAt ? Date.parse(order.createdAt.replace(' ', 'T')) : nowTs);
                          const unassignedMins = Math.max(0, Math.floor((nowTs - orderEpoch) / 60_000));
                          const isUnassigned = !order.driverName;
                          const isOverdueUnassigned = isUnassigned && unassignedMins >= 2;
                          const isPinged = pingedOrderId === order.orderId;

                          return (
                            <div
                              className={`mt-2.5 p-2.5 rounded-xl border space-y-2 ${
                                isOverdueUnassigned
                                  ? 'bg-red-950/70 border-red-500/60'
                                  : isUnassigned
                                  ? 'bg-amber-950/40 border-amber-500/40'
                                  : 'bg-zinc-900/80 border-white/10'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px] font-black uppercase tracking-wide">
                                {isOverdueUnassigned ? (
                                  <span className="text-red-300 flex items-center gap-1.5 animate-pulse">
                                    <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                                    <span>NO DRIVER YET ({unassignedMins}m) — ALERT DRIVERS</span>
                                  </span>
                                ) : isUnassigned ? (
                                  <span className="text-amber-300 flex items-center gap-1.5">
                                    <Bell className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                    <span>Awaiting Driver Acceptance</span>
                                  </span>
                                ) : (
                                  <span className="text-emerald-300 flex items-center gap-1.5">
                                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                    <span>Accepted: {order.driverName?.replace(/^Driver\s*-\s*/i, '')}</span>
                                  </span>
                                )}
                              </div>

                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveDriversList(getActiveDrivers());
                                    setWhatsAppAlertOrder(order);
                                  }}
                                  className="flex-1 py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-sm"
                                  title="Send a WhatsApp delivery reminder to Drivers Group or an individual driver"
                                >
                                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                                  <span>WhatsApp Drivers</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleReRingDrivers(order)}
                                  className={`flex-1 py-2 px-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-sm ${
                                    isPinged
                                      ? 'bg-emerald-500 text-zinc-950'
                                      : 'bg-[#FFD100] hover:bg-[#e6bd00] text-zinc-950'
                                  }`}
                                  title="Send a fresh loud pocket chime to all drivers' Android phones"
                                >
                                  <Bell className="w-3.5 h-3.5 shrink-0" />
                                  <span>{isPinged ? '✓ Phones Rung!' : 'Re-Ring Phones'}</span>
                                </button>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>

                  {/* Meal Checklist (The Kitchen's Core View - Always 100% Expanded so NO item is ever hidden!) */}
                  <div className="flex-1 p-4 space-y-3">
                    <div className="text-xs sm:text-sm font-black uppercase tracking-wider text-orange-400 flex items-center justify-between pb-1.5 border-b border-white/10">
                      <span>📋 FOOD CHECKLIST</span>
                      <span className="text-zinc-400 text-xs font-bold">
                        ({items.length} {items.length === 1 ? 'item' : 'items'})
                      </span>
                    </div>

                    {items.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-2xl bg-zinc-900/95 border border-white/15 space-y-2 text-xs"
                      >
                        <div className="flex items-baseline gap-2">
                          <span className="px-2.5 py-1 rounded-xl bg-orange-500 text-zinc-950 font-black text-sm sm:text-base shrink-0 shadow-sm">
                            {item.quantity || 1}x
                          </span>
                          <span className="font-black text-white text-base sm:text-lg leading-snug">
                            {item.menuItem?.name || 'Meal'}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-2 pt-0.5">
                          {item.customization?.preparationStyle && (
                            <span className="px-2.5 py-1 rounded-xl bg-yellow-500/25 text-yellow-300 font-black text-xs sm:text-sm uppercase border border-yellow-500/35">
                              🍗 {item.customization.preparationStyle}
                            </span>
                          )}
                          {item.customization?.flavour && (
                            <span className="px-2.5 py-1 rounded-xl bg-rose-500/25 text-rose-300 font-black text-xs sm:text-sm uppercase border border-rose-500/35">
                              🔥 BASTE: {item.customization.flavour}
                            </span>
                          )}
                          {item.customization?.side && (
                            <span className="px-2.5 py-1 rounded-xl bg-amber-500/25 text-amber-200 font-extrabold text-xs sm:text-sm border border-amber-500/35">
                              🍟 SIDE: {item.customization.side}
                            </span>
                          )}
                        </div>

                        {Array.isArray(item.customization?.extras) &&
                          item.customization.extras.length > 0 && (
                            <div className="space-y-0.5 pt-0.5">
                              {item.customization.extras.map((e) => (
                                <div key={e.name} className="text-xs sm:text-sm text-amber-300 font-bold flex items-center gap-1.5">
                                  <span className="text-amber-400 font-black">+</span>
                                  <span>{e.name}</span>
                                </div>
                              ))}
                            </div>
                          )}

                        {item.customization?.notes && (
                          <div className="text-xs sm:text-sm text-yellow-200 font-bold italic bg-yellow-500/15 p-2 rounded-xl mt-1.5 border border-yellow-500/25 flex items-start gap-1.5">
                            <span className="text-sm shrink-0">⚠️</span>
                            <span>Note: "{item.customization.notes}"</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Card Financials & Current Status */}
                  <div className="p-3.5 bg-zinc-950 border-t border-white/10 space-y-2 text-xs">
                    {/* Cost Breakup */}
                    <div className="space-y-1 text-[11px] text-zinc-400 pb-2 border-b border-white/5 font-medium">
                      <div className="flex justify-between">
                        <span>Items Subtotal</span>
                        <span className="text-zinc-200 font-bold">R{subtotal.toFixed(2)}</span>
                      </div>
                      {isDelivery && (
                        <div className="flex justify-between">
                          <span>Delivery Fee</span>
                          <span className="text-zinc-200 font-bold">R{deliveryFee.toFixed(2)}</span>
                        </div>
                      )}
                      {tip > 0 && (
                        <div className="flex justify-between text-yellow-400 font-bold">
                          <span>Driver Tip</span>
                          <span>+R{tip.toFixed(2)}</span>
                        </div>
                      )}
                    </div>

                    {/* Total & Payment Badge */}
                    <div className="flex items-center justify-between gap-2 pt-0.5 flex-wrap">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-zinc-400 text-xs font-bold">Total:</span>
                        <span className="text-amber-400 font-black text-base sm:text-lg">
                          R{grandTotal.toFixed(2)}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-black uppercase px-2.5 py-1 rounded-lg border ${
                          paymentInfo.kind === 'paid_online'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45'
                            : paymentInfo.kind === 'collect_now'
                            ? 'bg-red-600 text-white border-yellow-300 shadow-sm'
                            : paymentInfo.kind === 'cod_collected'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            : 'bg-rose-600/30 text-rose-200 border-rose-400/50'
                        }`}
                      >
                        {paymentInfo.footerBadge}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons (Standardized Color: Yellow for Collection, Orange for Delivery, Purple for Pre-Order Hold) */}
                  <div className="p-3 bg-zinc-950/80 border-t border-white/10 grid grid-cols-1 gap-2">
                    {order.status === 'received' && !preOrder && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(order.orderId, 'cooking')}
                        className={`w-full py-3 rounded-2xl font-black text-xs sm:text-sm tracking-wide shadow-lg transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer ${
                          isDelivery
                            ? 'bg-gradient-to-r from-orange-600 via-orange-500 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white shadow-orange-950/60'
                            : 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-zinc-950 shadow-amber-950/60'
                        }`}
                      >
                        <Flame className={`w-4 h-4 ${isDelivery ? 'fill-white text-white' : 'fill-zinc-950 text-zinc-950'}`} />
                        <span>1. ACCEPT & START GRILLING</span>
                      </button>
                    )}

                    {/* Pre-Order Stage 1: Incoming Delayed Pre-Order -> Accept into HOLD (stops alarm, does NOT start cook countdown!) */}
                    {order.status === 'received' && preOrder && !preOrder.isAcceptedHold && !preOrder.isTimeToCook && (
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => handleAcceptPreOrderHold(order.orderId)}
                          className="w-full py-3 rounded-2xl font-black text-xs sm:text-sm tracking-wide shadow-lg transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 hover:from-purple-500 hover:to-indigo-500 text-white border border-purple-300/40"
                        >
                          <CalendarClock className="w-4 h-4 text-yellow-300 shrink-0" />
                          <span>1. ACCEPT PRE-ORDER & HOLD (GRILL AT {formatShortClock(preOrder.fireToGrillAt)})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `HOLD ON! Order #${order.orderId} is a PRE-ORDER required at ${formatShortClock(preOrder.scheduledTargetAt)} (scheduled to start grilling at ${formatShortClock(preOrder.fireToGrillAt)}).\n\nAre you sure you want to override and start grilling EARLY?`
                              )
                            ) {
                              handleStatusChange(order.orderId, 'cooking');
                            }
                          }}
                          className="w-full py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-amber-300 text-[11px] font-bold border border-white/10 transition-colors cursor-pointer"
                        >
                          Manager Override: Start Grilling Early
                        </button>
                      </div>
                    )}

                    {/* Pre-Order Stage 2: Accepted & Holding until 20 mins before customer target time */}
                    {order.status === 'received' && preOrder && preOrder.isAcceptedHold && !preOrder.isTimeToCook && (
                      <div className="space-y-1.5">
                        <div className="w-full py-2.5 px-3 rounded-2xl bg-purple-950/70 border border-purple-400/40 text-purple-100 font-black text-xs flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5">
                            <PauseCircle className="w-4 h-4 text-purple-300 shrink-0" />
                            <span>ON HOLD — AUTO-ALERTS AT {formatShortClock(preOrder.fireToGrillAt)}</span>
                          </span>
                          <span className="font-mono text-yellow-300 shrink-0">
                            {formatCountdownHMS(preOrder.msUntilFire)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Order #${order.orderId} is scheduled for ${formatShortClock(preOrder.scheduledTargetAt)} (auto-alert at ${formatShortClock(preOrder.fireToGrillAt)}).\n\nStart grilling early now?`
                              )
                            ) {
                              handleStatusChange(order.orderId, 'cooking');
                            }
                          }}
                          className="w-full py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-amber-300 text-[11px] font-bold border border-white/10 transition-colors cursor-pointer"
                        >
                          Start Grilling Early (Override Hold)
                        </button>
                      </div>
                    )}

                    {/* Pre-Order Stage 3: 20 Minutes Before Target Time -> Auto-Unlocked Fire-to-Grill Button! */}
                    {order.status === 'received' && preOrder && preOrder.isTimeToCook && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(order.orderId, 'cooking')}
                        className="w-full py-3.5 rounded-2xl font-black text-xs sm:text-sm tracking-wide shadow-lg transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer bg-gradient-to-r from-red-600 via-orange-500 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white border-2 border-yellow-300 animate-pulse"
                      >
                        <Flame className="w-4 h-4 fill-yellow-300 text-yellow-300 shrink-0" />
                        <span>🔥 START GRILLING PRE-ORDER NOW (10-MIN TIMER)</span>
                      </button>
                    )}

                    {order.status === 'cooking' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(order.orderId, 'ready')}
                        className={`w-full py-3 rounded-2xl font-black text-xs sm:text-sm tracking-wide shadow-lg transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer ${
                          isDelivery
                            ? 'bg-gradient-to-r from-orange-600 via-orange-500 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white shadow-orange-950/60'
                            : 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-zinc-950 shadow-amber-950/60'
                        }`}
                      >
                        <ShoppingBag className={`w-4 h-4 ${isDelivery ? 'text-white' : 'text-zinc-950'}`} />
                        <span>2. FOOD READY & PACKED</span>
                      </button>
                    )}

                    {order.status === 'ready' && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (isDelivery && !order.driverId) {
                              setDriverModalOrder(order);
                            } else {
                              handleStatusChange(order.orderId, isDelivery ? 'dispatched' : 'completed');
                            }
                          }}
                          className={`flex-1 py-3 rounded-2xl font-black text-xs sm:text-sm tracking-wide shadow-lg transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer ${
                            isDelivery
                              ? 'bg-gradient-to-r from-orange-600 via-orange-500 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white shadow-orange-950/60'
                              : 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-zinc-950 shadow-amber-950/60'
                          }`}
                        >
                          {isDelivery ? (
                            <>
                              <Truck className="w-4 h-4 text-white shrink-0" />
                              <span>
                                {order.driverName
                                  ? paymentInfo.kind === 'collect_now'
                                    ? `3. HAND TO ${order.driverName.replace(/^Driver\s*-\s*/i, '').toUpperCase()} — COD R${grandTotal.toFixed(2)}`
                                    : `3. HAND TO ${order.driverName.replace(/^Driver\s*-\s*/i, '').toUpperCase()} — PAID`
                                  : paymentInfo.kind === 'collect_now'
                                  ? `3. HAND TO DRIVER — COD R${grandTotal.toFixed(2)}`
                                  : '3. HAND TO DRIVER — PAID ONLINE'}
                              </span>
                            </>
                          ) : (
                            <>
                              <CheckCircle className="w-4 h-4 text-zinc-950 shrink-0" />
                              <span>
                                {paymentInfo.kind === 'collect_now'
                                  ? `3. COLLECT R${grandTotal.toFixed(2)} & HAND OVER`
                                  : '3. HAND OVER TO CUSTOMER — ALREADY PAID'}
                              </span>
                            </>
                          )}
                        </button>
                        {isDelivery && (
                          <button
                            type="button"
                            onClick={() => setDriverModalOrder(order)}
                            className="px-3 py-3 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white font-black text-xs border border-white/15 transition-colors cursor-pointer shrink-0"
                            title="Assign or switch delivery driver"
                          >
                            Switch Driver
                          </button>
                        )}
                      </div>
                    )}

                    {order.status === 'dispatched' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(order.orderId, 'completed')}
                        className={`w-full py-3 rounded-2xl font-black text-xs sm:text-sm tracking-wide shadow-lg transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer ${
                          isDelivery
                            ? 'bg-gradient-to-r from-orange-600 via-orange-500 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white shadow-orange-950/60'
                            : 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-zinc-950 shadow-amber-950/60'
                        }`}
                      >
                        <CheckCircle className={`w-4 h-4 ${isDelivery ? 'text-white' : 'text-zinc-950'}`} />
                        <span>4. CONFIRM DELIVERED & COMPLETE</span>
                      </button>
                    )}

                    {order.status === 'completed' && (
                      <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs">
                        <div className="flex items-center gap-2 text-emerald-400 font-extrabold">
                          <CheckCircle className="w-4 h-4 shrink-0" />
                          <span>{isDelivery ? 'Delivered & Completed' : 'Collected & Completed'}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete order #${order.orderId} from history?`)) {
                              deleteOrder(order.orderId);
                              setOrders(getAllOrders());
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-red-600/20 text-zinc-400 hover:text-red-400 border border-white/10 text-[10px] font-bold transition-colors cursor-pointer flex items-center gap-1"
                          title="Delete from history"
                        >
                          <Trash2 className="w-3 h-3 text-red-400" />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Driver Dispatch Ticket & Routing Modal */}
      {viewingDriverOrder && (
        <DriverTicketModal
          order={viewingDriverOrder}
          onClose={() => setViewingDriverOrder(null)}
        />
      )}

      {/* 1-Tap WhatsApp Driver Alert Backup Modal */}
      {whatsAppAlertOrder && (() => {
        const alertMsg = buildDriverWhatsAppAlertMessage(whatsAppAlertOrder);
        const encodedMsg = encodeURIComponent(alertMsg);
        const groupShareUrl = `https://wa.me/?text=${encodedMsg}`;
        const adminAlertMsg = `🚨 ADMIN ESCALATION — AFRO'S HILLCREST\n\nOrder #${whatsAppAlertOrder.orderId} (${whatsAppAlertOrder.customer?.suburb || 'Hillcrest'} • R${(whatsAppAlertOrder.grandTotal || 0).toFixed(2)}) is still UNCLAIMED by a driver.\n\n${alertMsg}`;
        const adminDirectUrl = `https://wa.me/27798585720?text=${encodeURIComponent(adminAlertMsg)}`;

        return (
          <div
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setWhatsAppAlertOrder(null)}
          >
            <div
              className="w-full max-w-md rounded-3xl bg-zinc-950 border border-white/15 shadow-2xl overflow-hidden text-white"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 sm:p-5 bg-zinc-900 border-b border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black tracking-tight">
                      WhatsApp Driver Backup Alert
                    </h3>
                    <p className="text-[11px] text-zinc-400 font-semibold">
                      Order #{whatsAppAlertOrder.orderId} • {whatsAppAlertOrder.customer?.suburb || 'Hillcrest'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setWhatsAppAlertOrder(null)}
                  className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                {/* Primary 1-Tap Drivers Group Broadcast */}
                <a
                  href={groupShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>SEND TO DRIVERS WHATSAPP GROUP</span>
                </a>

                {/* Individual Driver Direct WhatsApp Links (from Signed Driver Agreements) */}
                <div className="space-y-2">
                  <div className="text-[11px] font-black uppercase tracking-wider text-zinc-400">
                    Or Message an Individual Driver Directly
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {activeDriversList.map((drv) => {
                      const waNum = formatSaWhatsAppNumber(drv.phone);
                      const displayName = getDriverDisplayName(drv).replace(/^Driver\s*-\s*/i, '');
                      const directUrl = waNum ? `https://wa.me/${waNum}?text=${encodedMsg}` : null;

                      return (
                        <div
                          key={drv.id}
                          className="p-3 rounded-2xl bg-zinc-900 border border-white/10 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-black text-white truncate">
                              #{drv.driverNumber} {displayName}
                            </div>
                            <div className="text-[11px] text-zinc-400 font-medium truncate">
                              {waNum ? drv.phone : 'No mobile number on file yet'}
                            </div>
                          </div>

                          {directUrl ? (
                            <a
                              href={directUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-1.5 shrink-0 transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          ) : (
                            <span className="px-2.5 py-1.5 rounded-xl bg-zinc-800 text-zinc-500 font-bold text-[10px] shrink-0">
                              Update in Admin
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Escalate / Notify Shop Admin (Brett) */}
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-400/35 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black text-amber-300 truncate">
                      Notify Admin (Brett)
                    </div>
                    <div className="text-[11px] text-amber-200/80 font-medium truncate">
                      +27 79 858 5720 • Escalate Unclaimed Delivery
                    </div>
                  </div>
                  <a
                    href={adminDirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-xs flex items-center gap-1.5 shrink-0 transition-colors shadow-sm"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp Admin</span>
                  </a>
                </div>

                {/* Preview of the pre-filled message */}
                <div className="p-3 rounded-2xl bg-zinc-900/70 border border-white/10 text-[11px] text-zinc-300 whitespace-pre-line font-mono leading-relaxed">
                  {alertMsg}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Kitchen Stock Availability / 86 Items Modal */}
      {isStockModalOpen && (
        <StockManagementModal
          isOpen={isStockModalOpen}
          onClose={() => setIsStockModalOpen(false)}
          outOfStockIds={outOfStockIds}
        />
      )}

      {/* Assign / Switch Delivery Driver Modal */}
      {driverModalOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-[#FFD100]/40 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-[#FFD100]/20 text-[#FFD100] rounded-2xl border border-[#FFD100]/30">
                  <Truck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-white tracking-wide">
                    Assign / Switch Driver
                  </h3>
                  <p className="text-xs text-zinc-400 font-medium">
                    Order #{driverModalOrder.orderId} • {driverModalOrder.customer?.suburb || 'Hillcrest'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDriverModalOrder(null)}
                className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 bg-zinc-950/80 border border-white/10 rounded-2xl text-xs text-zinc-300 space-y-1">
              <div className="flex justify-between">
                <span className="text-zinc-500">Customer:</span>
                <span className="font-bold text-white">
                  {driverModalOrder.customer?.customerName || 'Customer'} ({driverModalOrder.customer?.phone || 'No cell'})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Currently Assigned:</span>
                <span className="font-bold text-[#FFD100]">
                  {driverModalOrder.driverName || 'Unassigned'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Driver Commission:</span>
                <span className="font-bold text-emerald-400">
                  R{getDriverCommissionForDelivery(driverModalOrder.deliveryFee || 39).toFixed(2)}
                  {driverModalOrder.tip ? ` + R${driverModalOrder.tip.toFixed(2)} Tip` : ''}
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-black uppercase tracking-wider text-[#FFD100]">
                Select Driver:
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                {getActiveDrivers().map((drv) => {
                  const displayName = getDriverDisplayName(drv);
                  const isCurrent = driverModalOrder.driverId === drv.id;
                  return (
                    <div
                      key={drv.id}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                        isCurrent
                          ? 'bg-[#FFD100]/15 border-[#FFD100]/60'
                          : 'bg-zinc-950/70 border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-zinc-800 border border-white/10 flex items-center justify-center text-[#FFD100] shrink-0">
                          <User className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-black text-sm text-white truncate">
                            {displayName}
                          </div>
                          <div className="text-[11px] text-zinc-400 truncate">
                            {drv.id} {isCurrent ? '• Currently Assigned' : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAssignAndDispatch(drv.id, displayName, false)}
                          className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-black text-xs border border-white/15 cursor-pointer transition-colors"
                          title="Assign to this driver without changing order status"
                        >
                          Assign
                        </button>
                        {driverModalOrder.status === 'ready' && (
                          <button
                            type="button"
                            onClick={() => handleAssignAndDispatch(drv.id, displayName, true)}
                            className="px-3 py-2 rounded-xl bg-[#FFD100] hover:bg-amber-400 text-zinc-950 font-black text-xs cursor-pointer transition-colors shadow"
                            title="Assign and mark Out for Delivery now"
                          >
                            Assign &amp; Dispatch
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {driverModalOrder.driverId && (
                <button
                  type="button"
                  onClick={() => handleAssignAndDispatch('', '', false)}
                  className="w-full py-2.5 rounded-xl bg-red-950/40 hover:bg-red-900/50 text-red-300 border border-red-500/30 font-bold text-xs cursor-pointer transition-colors"
                >
                  Clear / Unassign Driver (Open to All Drivers)
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

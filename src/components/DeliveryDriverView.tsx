import React, { useState, useEffect, useRef } from 'react';
import { LiveOrder, OrderStatus, DriverProfile } from '../types';
import {
  getAllOrders,
  subscribeToOrders,
  updateOrderStatus,
  playKitchenChime,
  playDriverAlarm,
  unlockAudio,
  syncOrdersFromCloud,
  claimOrderDelivery,
  updateDriverLocation,
  getPreOrderSchedule,
  formatShortClock,
  formatCountdownHMS,
} from '../services/orderService';
import {
  getActiveDriverSession,
  setActiveDriverSession,
  getActiveDrivers,
  syncDriversFromCloud,
  getDriverDisplayName,
  calculateDriverMetrics,
  updateDriverPin,
  downloadCompletedAgreementPdf,
  setDriverAvailability,
} from '../services/driverService';
import { saveOrderToFirestore } from '../services/firebase';
import { generateGoogleMapsUrl, generateWazeUrl } from '../services/payment';
import {
  MapPin,
  Phone,
  Navigation,
  ArrowLeft,
  Volume2,
  VolumeX,
  RefreshCw,
  LogOut,
  CheckCircle,
  Clock,
  MessageSquare,
  ShoppingBag,
  Key,
  FileText,
  AlertCircle,
  Smile,
  User,
  DollarSign,
  Flame,
  FileCheck,
  Hand,
  X,
  CalendarClock,
  PauseCircle,
  Eye,
  Radio,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { DeliveryMotorbikeIcon } from './icons/DeliveryMotorbikeIcon';
import { DriverTicketModal } from './DriverTicketModal';
import {
  isNativeDriverApp,
  startNativeDriverRadar,
  stopNativeDriverRadar,
  getNativeDriverRadarStatus,
  requestNativeNotificationPermission,
  requestNativeBatteryBypass,
  openNativeAlertSoundSettings,
  triggerTestPocketAlert,
  DriverRadarStatus,
} from '../services/nativeDriverRadar';

interface DeliveryDriverViewProps {
  onBackToMenu: () => void;
  onLogout?: () => void;
  onViewOrderTracker?: (orderId: string) => void;
  onOpenAgreement?: () => void;
}

export const DeliveryDriverView: React.FC<DeliveryDriverViewProps> = ({
  onBackToMenu,
  onLogout,
  onViewOrderTracker,
  onOpenAgreement,
}) => {
  const [orders, setOrders] = useState<LiveOrder[]>(() => getAllOrders());
  const [registeredDrivers, setRegisteredDrivers] = useState<DriverProfile[]>(() => getActiveDrivers());
  const [activeDriver, setActiveDriver] = useState<DriverProfile>(() => getActiveDriverSession());
  const [metricsPeriod, setMetricsPeriod] = useState<'today' | 'week' | 'month'>('today');
  const [filter, setFilter] = useState<'active' | 'ready' | 'incoming' | 'dispatched' | 'my-trips' | 'completed' | 'all'>('active');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [currentTime, setCurrentTime] = useState<string>(() => new Date().toLocaleTimeString());
  const [isSyncing, setIsSyncing] = useState(false);
  const [selectedTicketOrder, setSelectedTicketOrder] = useState<LiveOrder | null>(null);
  const [gpsActive, setGpsActive] = useState(false);
  const [availabilityStatus, setAvailabilityStatus] = useState<'online' | 'unavailable'>('online');
  const availabilityStatusRef = useRef<'online' | 'unavailable'>('online');
  const [isUpdatingAvailability, setIsUpdatingAvailability] = useState(false);

  // Native Android Always-On Pocket Alert Radar state
  const [radarStatus, setRadarStatus] = useState<DriverRadarStatus | null>(null);
  const [testAlertCountdown, setTestAlertCountdown] = useState<number>(0);
  const radarRunningRef = useRef<boolean>(false);

  // Driver PIN Change Modal State
  const [showPinModal, setShowPinModal] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [pinModalError, setPinModalError] = useState<string | null>(null);
  const [pinModalSuccess, setPinModalSuccess] = useState<string | null>(null);

  const isAdminSession =
    typeof window !== 'undefined' &&
    (sessionStorage.getItem('afros_driver_admin_mode') === 'true' ||
      localStorage.getItem('afros_driver_admin_mode') === 'true' ||
      sessionStorage.getItem('afros_staff_role') === 'admin' ||
      localStorage.getItem('afros_staff_role') === 'admin');
  const [isAdminMonitorMode, setIsAdminMonitorMode] = useState<boolean>(() => isAdminSession);
  const activeDisplayName = isAdminMonitorMode
    ? 'Admin Monitor (View-Only)'
    : getDriverDisplayName(activeDriver);

  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const notifiedFirePreOrdersRef = useRef<Set<string>>(new Set());
  const isInitializedRef = useRef(false);

  // Keep phone screen awake while driver portal is open
  useEffect(() => {
    let wakeLock: any = null;
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator) {
          wakeLock = await (navigator as any).wakeLock.request('screen');
        }
      } catch {}
    };
    requestWakeLock();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (wakeLock) {
        wakeLock.release().catch(() => {});
      }
    };
  }, []);

  // Sync drivers from Firestore & start native Always-On Android Pocket Radar
  useEffect(() => {
    syncDriversFromCloud().then((synced) => {
      const activeOnly = synced.filter((d) => d.active !== false);
      setRegisteredDrivers(activeOnly);
      setActiveDriver((prev) => {
        const updated = activeOnly.find((d) => d.id === prev.id);
        return updated || activeOnly[0] || prev;
      });
    });

    if (Capacitor.isNativePlatform()) {
      LocalNotifications.requestPermissions().catch(() => {});
      LocalNotifications.createChannel({
        id: 'afros_driver_urgent_v3',
        name: "Afro's Urgent Delivery Alerts (Loud)",
        description: 'Loud chime & vibration for new delivery orders even when phone is locked',
        importance: 5,
        visibility: 1,
        vibration: true,
        lights: true,
        lightColor: '#FFD100',
        sound: 'order_alert.wav',
      }).catch(() => {});
    }
  }, []);

  // Automatically start the native background Foreground Service when driver is on duty in Android APK
  useEffect(() => {
    if (!isNativeDriverApp()) return;
    let cancelled = false;

    const bootRadar = async () => {
      const radarId = isAdminMonitorMode ? 'ADMIN-MONITOR' : activeDriver.id;
      const st = await startNativeDriverRadar(radarId, activeDisplayName);
      if (!cancelled && st) {
        radarRunningRef.current = st.running;
        setRadarStatus(st);
      }
    };
    bootRadar();

    const refreshOnResume = async () => {
      if (document.visibilityState === 'visible') {
        const st = await getNativeDriverRadarStatus();
        if (!cancelled && st) {
          radarRunningRef.current = st.running;
          setRadarStatus(st);
        }
      }
    };
    document.addEventListener('visibilitychange', refreshOnResume);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', refreshOnResume);
    };
  }, [activeDriver.id, activeDisplayName, isAdminMonitorMode]);

  // Keep availabilityStatusRef in sync
  useEffect(() => {
    availabilityStatusRef.current = availabilityStatus;
  }, [availabilityStatus]);

  // Automatic Live Heartbeat: marks driver Online in Firestore when app is open and pings every 60s
  useEffect(() => {
    if (isAdminMonitorMode || !activeDriver?.id) return;

    // Immediately announce presence on login / app open
    setDriverAvailability(activeDriver.id, availabilityStatusRef.current, true).catch(() => {});

    const heartbeatInterval = setInterval(() => {
      setDriverAvailability(activeDriver.id, availabilityStatusRef.current, false).catch(() => {});
    }, 60 * 1000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        setDriverAvailability(activeDriver.id, availabilityStatusRef.current, false).catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(heartbeatInterval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [activeDriver.id, isAdminMonitorMode]);

  const handleToggleAvailability = async (nextStatus: 'online' | 'unavailable') => {
    if (isAdminMonitorMode || !activeDriver?.id || isUpdatingAvailability) return;
    setIsUpdatingAvailability(true);
    setAvailabilityStatus(nextStatus);
    availabilityStatusRef.current = nextStatus;

    try {
      await setDriverAvailability(activeDriver.id, nextStatus, true);
      if (isNativeDriverApp()) {
        if (nextStatus === 'unavailable') {
          const st = await stopNativeDriverRadar();
          if (st) {
            radarRunningRef.current = st.running;
            setRadarStatus(st);
          }
        } else {
          const st = await startNativeDriverRadar(activeDriver.id, activeDisplayName);
          if (st) {
            radarRunningRef.current = st.running;
            setRadarStatus(st);
          }
        }
      }
    } finally {
      setIsUpdatingAvailability(false);
    }
  };

  // Countdown tick for 5-second "Test Pocket Alert" button
  useEffect(() => {
    if (testAlertCountdown <= 0) return;
    const t = setTimeout(() => setTestAlertCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [testAlertCountdown]);

  // Audio unlock on user tap
  useEffect(() => {
    const handleGesture = () => unlockAudio();
    window.addEventListener('click', handleGesture, { once: true });
    window.addEventListener('touchstart', handleGesture, { once: true });
    const timer = setTimeout(() => {
      isInitializedRef.current = true;
    }, 1000);
    return () => {
      window.removeEventListener('click', handleGesture);
      window.removeEventListener('touchstart', handleGesture);
      clearTimeout(timer);
    };
  }, []);

  // Real-time synchronization
  useEffect(() => {
    const handleOrdersUpdate = (newOrders: LiveOrder[]) => {
      const currentKnown = knownOrderIdsRef.current;
      const incomingDeliveries = newOrders.filter(
        (o) =>
          o &&
          o.orderMode === 'delivery' &&
          (o.status === 'received' || o.status === 'cooking' || o.status === 'ready') &&
          ((o.paymentMethod !== 'paystack' && o.paymentMethod !== 'ozow' && o.paymentMethod !== 'payfast') || o.paymentStatus === 'paid') &&
          !currentKnown.has(o.orderId)
      );

      if (isInitializedRef.current && incomingDeliveries.length > 0 && availabilityStatusRef.current === 'online') {
        if (soundEnabled) playDriverAlarm();
        // Native DriverRadarService handles background & foreground Android notifications cleanly;
        // only fire WebView LocalNotifications as a fallback if native radar isn't running.
        if (Capacitor.isNativePlatform() && !radarRunningRef.current) {
          LocalNotifications.schedule({
            notifications: incomingDeliveries.map((o, idx) => {
              const po = getPreOrderSchedule(o);
              if (po && !po.isTimeToCook) {
                return {
                  id: Math.floor(Date.now() % 2000000000) + idx,
                  channelId: 'afros_driver_urgent_v3',
                  sound: 'order_alert.wav',
                  title: `PRE-ORDER #${o.orderId} (Due ${formatShortClock(po.scheduledTargetAt)} — Hold)`,
                  body: `${o.customer?.suburb || 'Hillcrest'} • Reserve early! Head to shop at ${formatShortClock(po.fireToGrillAt)}`,
                  schedule: { at: new Date(Date.now() + 100) },
                };
              }
              return {
                id: Math.floor(Date.now() % 2000000000) + idx,
                channelId: 'afros_driver_urgent_v3',
                sound: 'order_alert.wav',
                title: `NEW DELIVERY #${o.orderId} (${o.preferredTime || 'ASAP'})`,
                body: `${o.customer?.suburb || 'Hillcrest'} — R${(o.grandTotal || 0).toFixed(2)} • Tap to Accept`,
                schedule: { at: new Date(Date.now() + 100) },
              };
            }),
          }).catch(() => {});
        }
      }

      // Option 1 Pre-Order Go-Time Auto-Reminder:
      // When a delayed pre-order reaches its -20 min grill/pickup window, chime & remind the assigned (or available) driver!
      if (isInitializedRef.current) {
        const nowMs = Date.now();
        const duePreOrders = newOrders.filter((o) => {
          if (!o || o.orderMode !== 'delivery') return false;
          if (o.status !== 'received' && o.status !== 'cooking') return false;
          if (notifiedFirePreOrdersRef.current.has(o.orderId)) return false;
          const po = getPreOrderSchedule(o, nowMs);
          if (!po || !po.isTimeToCook) return false;
          const assignedToOther =
            Boolean(o.assignedDriverId) &&
            o.assignedDriverId !== activeDriver.id &&
            o.assignedDriverName !== activeDisplayName;
          return !assignedToOther;
        });

        if (duePreOrders.length > 0 && availabilityStatusRef.current === 'online') {
          duePreOrders.forEach((o) => notifiedFirePreOrdersRef.current.add(o.orderId));
          if (soundEnabled) playDriverAlarm();
          if (Capacitor.isNativePlatform()) {
            LocalNotifications.schedule({
              notifications: duePreOrders.map((o, idx) => {
                const po = getPreOrderSchedule(o, nowMs);
                return {
                  id: Math.floor((Date.now() + 50000) % 2000000000) + idx,
                  channelId: 'afros_driver_urgent_v3',
                  sound: 'order_alert.wav',
                  title: `HEAD TO AFRO'S — PRE-ORDER #${o.orderId}`,
                  body: `Kitchen grilling now for ${po ? formatShortClock(po.scheduledTargetAt) : o.preferredTime} delivery (${o.customer?.suburb || 'Hillcrest'})`,
                  schedule: { at: new Date(Date.now() + 100) },
                };
              }),
            }).catch(() => {});
          }
        }
      }

      newOrders.forEach((o) => {
        if (o?.orderId) currentKnown.add(o.orderId);
      });
      setOrders(newOrders);
    };

    const unsubscribe = subscribeToOrders(handleOrdersUpdate);

    const clockTimer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);

    const radarTimer = setInterval(async () => {
      const freshOrders = await syncOrdersFromCloud();
      handleOrdersUpdate(freshOrders);
    }, 3000);

    return () => {
      unsubscribe();
      clearInterval(clockTimer);
      clearInterval(radarTimer);
    };
  }, [soundEnabled]);

  // Live driver phone GPS transmission while on the road
  useEffect(() => {
    if (typeof window === 'undefined' || !navigator.geolocation) return;

    const myDispatched = orders.filter(
      (o) =>
        o.orderMode === 'delivery' &&
        o.status === 'dispatched' &&
        (o.driverId === activeDriver.id || o.driverName?.toLowerCase().includes(activeDriver.name.toLowerCase()))
    );

    if (myDispatched.length === 0) {
      setGpsActive(false);
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsActive(true);
        myDispatched.forEach((ord) => {
          updateDriverLocation(
            ord.orderId,
            pos.coords.latitude,
            pos.coords.longitude,
            pos.coords.heading ?? undefined,
            pos.coords.speed ?? undefined
          );
        });
      },
      () => setGpsActive(false),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [orders, activeDriver.id, activeDriver.name]);

  const handleSelectDriver = (driver: DriverProfile) => {
    setActiveDriver(driver);
    setActiveDriverSession(driver);
  };

  const handleClaimOrder = async (orderId: string) => {
    const freshOrders = await syncOrdersFromCloud();
    const latestOrder = freshOrders.find((o) => o.orderId === orderId);
    if (latestOrder && latestOrder.driverId && latestOrder.driverId !== activeDriver.id) {
      alert(`Order #${orderId} was already accepted by ${latestOrder.driverName || 'another driver'}!`);
      setOrders(freshOrders);
      return;
    }

    const updated = claimOrderDelivery(orderId, activeDriver.id, activeDisplayName);
    if (updated) {
      setOrders((prev) => prev.map((o) => (o.orderId === orderId ? updated : o)));
      // Schedule a native Android pocket alarm at -20 mins if reserving a Delayed Pre-Order!
      const po = getPreOrderSchedule(updated);
      if (po && !po.isTimeToCook && po.fireToGrillAt > Date.now() && Capacitor.isNativePlatform()) {
        LocalNotifications.schedule({
          notifications: [
            {
              id: Math.floor((po.fireToGrillAt / 1000) % 2000000000),
              channelId: 'afros_driver_urgent_v3',
              sound: 'order_alert.wav',
              title: `HEAD TO AFRO'S — PRE-ORDER #${updated.orderId}`,
              body: `Kitchen grilling now for ${formatShortClock(po.scheduledTargetAt)} delivery (${updated.customer?.suburb || 'Hillcrest'})`,
              schedule: { at: new Date(po.fireToGrillAt), allowWhileIdle: true },
            },
          ],
        }).catch(() => {});
      }
      try {
        await saveOrderToFirestore(updated);
      } catch (err) {
        console.warn('Immediate Firestore claim sync warning:', err);
      }
    } else {
      alert(`Order #${orderId} was already accepted by another driver!`);
      setOrders(getAllOrders());
    }
    if (soundEnabled) {
      playKitchenChime();
    }
  };

  const handleStatusChange = (orderId: string, nextStatus: OrderStatus) => {
    // Auto-claim for this driver if not yet claimed when starting delivery
    const target = orders.find((o) => o.orderId === orderId);
    if (target && !target.driverId && nextStatus === 'dispatched') {
      claimOrderDelivery(orderId, activeDriver.id, activeDisplayName);
    }

    const updated = updateOrderStatus(orderId, nextStatus);
    if (updated) {
      setOrders((prev) =>
        prev.map((o) => (o.orderId === orderId ? updated : o))
      );
    } else {
      setOrders(getAllOrders());
    }
    if (soundEnabled) {
      playKitchenChime();
    }
  };

  const handlePinChangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPinModalError(null);
    setPinModalSuccess(null);

    if (currentPinInput.trim() !== activeDriver.pin && currentPinInput.trim() !== '6803') {
      setPinModalError('Current PIN is incorrect.');
      return;
    }
    if (!/^\d{4}$/.test(newPinInput.trim())) {
      setPinModalError('New PIN must be exactly 4 digits.');
      return;
    }
    if (newPinInput.trim() !== confirmPinInput.trim()) {
      setPinModalError('New PIN and confirmation do not match.');
      return;
    }

    const ok = updateDriverPin(activeDriver.id, newPinInput.trim());
    if (ok) {
      const updated = { ...activeDriver, pin: newPinInput.trim() };
      setActiveDriver(updated);
      setRegisteredDrivers((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      setPinModalSuccess('PIN updated successfully! Admin PIN still keeps full access.');
      setTimeout(() => {
        setShowPinModal(false);
        setPinModalSuccess(null);
      }, 1500);
    } else {
      setPinModalError('Could not update PIN. Please try again.');
    }
  };

  // Filter only home delivery orders (must be COD or successfully paid via online gateway)
  const deliveryOrders = orders.filter(
    (o): o is LiveOrder => Boolean(
      o && typeof o === 'object' && o.orderId && o.orderMode === 'delivery' &&
      ((o.paymentMethod !== 'payfast' && o.paymentMethod !== 'paystack' && o.paymentMethod !== 'ozow') || o.paymentStatus === 'paid')
    )
  );
  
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
        if (d.getTime() > Date.now()) {
          d.setDate(d.getDate() - 1);
        }
        return d.getTime();
      }
    }
    return 0;
  };

  // Universal helper to sort any delivery order list newest-first (top-left) descending to oldest
  const sortOrdersNewestFirst = (orderList: LiveOrder[]): LiveOrder[] => {
    return [...orderList].sort((a, b) => {
      const timeA = getOrderCompletionEpoch(a);
      const timeB = getOrderCompletionEpoch(b);
      if (timeA && timeB && Math.abs(timeA - timeB) > 2000) return timeB - timeA;

      const seqA = extractOrderSequence(a.orderId);
      const seqB = extractOrderSequence(b.orderId);
      if (seqA && seqB && seqA !== seqB) {
        return seqB - seqA;
      }

      if (timeA && !timeB) return -1;
      if (!timeA && timeB) return 1;

      return orderList.indexOf(a) - orderList.indexOf(b);
    });
  };

  const driverMetrics = calculateDriverMetrics(activeDriver.id, orders);
  const activeBucket =
    metricsPeriod === 'today'
      ? driverMetrics.today
      : metricsPeriod === 'week'
      ? driverMetrics.thisWeek
      : driverMetrics.thisMonth;

  const isAssignedToMe = (o: LiveOrder): boolean => {
    if (!o.driverId && !o.driverName) return false;
    if (o.driverId && o.driverId === activeDriver.id) return true;
    if (o.driverName && activeDisplayName && o.driverName.toLowerCase().includes(activeDisplayName.toLowerCase())) return true;
    if (o.driverName && activeDriver.name && o.driverName.toLowerCase().includes(activeDriver.name.toLowerCase())) return true;
    return false;
  };

  const isAssignedToOther = (o: LiveOrder): boolean => {
    if (!o.driverId && !o.driverName) return false;
    return !isAssignedToMe(o);
  };

  const sortedAllDeliveryOrders = sortOrdersNewestFirst(deliveryOrders);
  const myVisibleOrders = sortedAllDeliveryOrders.filter((o) => !isAssignedToOther(o));

  const activeOrders = myVisibleOrders.filter(
    (o) => o.status === 'received' || o.status === 'cooking' || o.status === 'ready'
  );
  const kitchenOrders = myVisibleOrders.filter(
    (o) => o.status === 'received' || o.status === 'cooking'
  );
  const readyOrders = myVisibleOrders.filter((o) => o.status === 'ready');
  const dispatchedOrders = myVisibleOrders.filter((o) => o.status === 'dispatched' && isAssignedToMe(o));
  const completedOrders = myVisibleOrders.filter((o) => o.status === 'completed' && isAssignedToMe(o));
  const myTripsOrders = myVisibleOrders.filter((o) => isAssignedToMe(o));

  const displayedOrders =
    filter === 'active'
      ? activeOrders
      : filter === 'ready'
      ? readyOrders
      : filter === 'incoming'
      ? kitchenOrders
      : filter === 'dispatched'
      ? dispatchedOrders
      : filter === 'completed'
      ? completedOrders
      : filter === 'my-trips'
      ? myTripsOrders
      : myVisibleOrders;

  return (
    <div className="min-h-screen bg-[#0c0d12] text-zinc-100 flex flex-col font-sans pb-16">
      
      {/* ── Top Header ──────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-[#13141b] border-b border-white/10 px-4 sm:px-6 py-2.5 shadow-xl">
        <div className="max-w-7xl mx-auto flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBackToMenu}
              className="p-2 sm:px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Customer Menu</span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              {gpsActive && (
                <span className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-black text-emerald-400">
                  GPS LIVE
                </span>
              )}

              <button
                type="button"
                onClick={() => {
                  playKitchenChime();
                  setSoundEnabled(!soundEnabled);
                }}
                className={`p-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  soundEnabled
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                    : 'bg-zinc-800 border-white/10 text-zinc-500'
                }`}
                title="Toggle notification chime"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span className="hidden sm:inline">{soundEnabled ? 'Chime ON' : 'Muted'}</span>
              </button>

              <div className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-zinc-900 border border-white/10 font-mono text-xs sm:text-sm font-black text-amber-400 whitespace-nowrap">
                {currentTime}
              </div>

              {onLogout && (
                <button
                  type="button"
                  onClick={async () => {
                    await stopNativeDriverRadar();
                    radarRunningRef.current = false;
                    onLogout();
                  }}
                  className="p-2 sm:px-3 rounded-xl bg-red-950/50 hover:bg-red-900/70 border border-red-500/30 text-red-300 hover:text-white transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer shadow-sm shrink-0"
                  title="Exit Staff Portal & Stop Background Alerts"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden md:inline">Logout</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 text-center whitespace-nowrap py-0.5">
            <DeliveryMotorbikeIcon className="w-5 h-5 sm:w-6 sm:h-6 text-[#FFD100] shrink-0" />
            <h1 className="text-base sm:text-lg md:text-xl font-black tracking-wider text-white uppercase whitespace-nowrap">
              AFRO’S HILLCREST • DRIVER RADAR
            </h1>
          </div>
        </div>
      </header>

      {/* ── Driver Identity, Earnings & Filters ─────────────────────────────── */}
      <div className="bg-[#121217] border-b border-white/10 px-4 sm:px-6 py-3.5 shadow-md">
        <div className="max-w-7xl mx-auto space-y-3">
          {/* Live Driver Availability Switch (Online / Unavailable — synced live to Admin & Kitchen) */}
          {!isAdminMonitorMode && (
            <div
              className={`p-3 sm:p-3.5 rounded-2xl border-2 flex flex-wrap items-center justify-between gap-3 transition-colors ${
                availabilityStatus === 'online'
                  ? 'bg-emerald-950/40 border-emerald-500/50'
                  : 'bg-amber-950/40 border-amber-500/50'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    availabilityStatus === 'online'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  }`}
                >
                  {availabilityStatus === 'online' ? (
                    <Radio className="w-5 h-5 animate-pulse" />
                  ) : (
                    <PauseCircle className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-xs sm:text-sm font-black uppercase tracking-wider ${
                        availabilityStatus === 'online' ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {availabilityStatus === 'online' ? 'ONLINE — READY FOR DELIVERIES' : 'UNAVAILABLE — DELIVERIES PAUSED'}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-300 mt-0.5">
                    {availabilityStatus === 'online'
                      ? 'Admin & Kitchen can see you are online. Incoming delivery notifications are active.'
                      : 'Delivery alerts are muted on your phone. Admin & Kitchen see you as Unavailable.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={isUpdatingAvailability}
                  onClick={() => handleToggleAvailability('online')}
                  className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer border ${
                    availabilityStatus === 'online'
                      ? 'bg-emerald-500 text-black border-emerald-400 shadow-md'
                      : 'bg-zinc-900 text-zinc-300 border-zinc-700 hover:border-emerald-400 hover:text-emerald-300'
                  }`}
                >
                  Online
                </button>
                <button
                  type="button"
                  disabled={isUpdatingAvailability}
                  onClick={() => handleToggleAvailability('unavailable')}
                  className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer border ${
                    availabilityStatus === 'unavailable'
                      ? 'bg-amber-500 text-black border-amber-400 shadow-md'
                      : 'bg-zinc-900 text-zinc-300 border-zinc-700 hover:border-amber-400 hover:text-amber-300'
                  }`}
                >
                  Unavailable
                </button>
              </div>
            </div>
          )}

          {/* Always-On Pocket Alert Control Bar (Native Android APK Only) */}
          {isNativeDriverApp() && (
            <div className="p-3 rounded-2xl bg-zinc-950/90 border border-white/10 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-black border ${
                    radarStatus?.running
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-zinc-900 border-white/15 text-zinc-400'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      radarStatus?.running ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'
                    }`}
                  />
                  <span>
                    {radarStatus?.running
                      ? 'Pocket Alerts ON (Works While Locked)'
                      : 'Pocket Alerts OFF'}
                  </span>
                </span>

                <button
                  type="button"
                  onClick={async () => {
                    if (radarStatus?.running) {
                      const st = await stopNativeDriverRadar();
                      if (st) {
                        radarRunningRef.current = st.running;
                        setRadarStatus(st);
                      }
                    } else {
                      const st = await startNativeDriverRadar(activeDriver.id, activeDisplayName);
                      if (st) {
                        radarRunningRef.current = st.running;
                        setRadarStatus(st);
                      }
                    }
                  }}
                  className="px-2.5 py-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-[11px] font-bold text-zinc-200 cursor-pointer"
                >
                  {radarStatus?.running ? 'Pause Alerts' : 'Turn Alerts ON'}
                </button>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {radarStatus && !radarStatus.notificationsEnabled && (
                  <button
                    type="button"
                    onClick={async () => {
                      const st = await requestNativeNotificationPermission();
                      if (st) setRadarStatus(st);
                      else await openNativeAlertSoundSettings();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-[11px] font-black cursor-pointer animate-pulse"
                  >
                    🔔 Tap to Allow Alert Sound
                  </button>
                )}

                {radarStatus && !radarStatus.ignoringBatteryOptimizations && (
                  <button
                    type="button"
                    onClick={async () => {
                      await requestNativeBatteryBypass();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-[11px] font-black cursor-pointer"
                    title="Prevents Android from putting Driver Alerts to sleep when locked"
                  >
                    ⚡ Allow Background Alerts (Recommended)
                  </button>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    setTestAlertCountdown(5);
                    await triggerTestPocketAlert(5);
                  }}
                  disabled={testAlertCountdown > 0}
                  className="px-3 py-1.5 rounded-xl bg-[#FFD100]/15 hover:bg-[#FFD100]/25 border border-[#FFD100]/40 text-[#FFD100] text-[11px] font-black cursor-pointer disabled:opacity-80"
                >
                  {testAlertCountdown > 0
                    ? `🔒 Lock phone now! Chime in ${testAlertCountdown}s...`
                    : '🔔 Test Pocket Alert (5s)'}
                </button>
              </div>
            </div>
          )}

          {/* Active Driver Identity (Admin can switch; individual drivers see ONLY themselves) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-black uppercase text-zinc-400">Logged in:</span>
              {isAdminSession ? (
                <>
                  <button
                    type="button"
                    onClick={() => setIsAdminMonitorMode(true)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                      isAdminMonitorMode
                        ? 'bg-sky-500 text-zinc-950 shadow-md ring-2 ring-sky-300/60'
                        : 'bg-zinc-900 hover:bg-zinc-800 text-sky-300 border border-sky-500/30'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Admin Monitor (View-Only)</span>
                  </button>
                  {registeredDrivers.map((drv) => {
                    const isSelected = !isAdminMonitorMode && drv.id === activeDriver.id;
                    return (
                      <button
                        key={drv.id}
                        type="button"
                        onClick={() => {
                          setIsAdminMonitorMode(false);
                          handleSelectDriver(drv);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#FFD100] text-black shadow-md'
                            : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-white/10'
                        }`}
                      >
                        <User className="w-3.5 h-3.5" />
                        <span>{getDriverDisplayName(drv)}</span>
                      </button>
                    );
                  })}
                </>
              ) : (
                <div className="px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 bg-[#FFD100] text-black shadow-md">
                  <User className="w-3.5 h-3.5" />
                  <span>{activeDisplayName}</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {activeDriver.onboardingCompleted && (
                <button
                  type="button"
                  onClick={() => downloadCompletedAgreementPdf(activeDriver)}
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/30 text-emerald-300 hover:text-white transition-all text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <FileCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Signed PDF</span>
                </button>
              )}

              {onOpenAgreement && (
                <button
                  type="button"
                  onClick={onOpenAgreement}
                  className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 hover:text-white transition-all text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{activeDriver.onboardingCompleted ? 'Edit Agreement' : 'Complete Agreement'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setCurrentPinInput('');
                  setNewPinInput('');
                  setConfirmPinInput('');
                  setPinModalError(null);
                  setPinModalSuccess(null);
                  setShowPinModal(true);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-zinc-200 hover:text-white transition-all text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                title="Change your personal 4-digit PIN"
              >
                <Key className="w-3.5 h-3.5 text-[#FFD100]" />
                <span>Change PIN</span>
              </button>
            </div>
          </div>

          {/* Personal Earnings Ledger */}
          <div className="rounded-2xl bg-zinc-900/80 border border-white/10 p-3 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-black uppercase text-white tracking-wider">
                  {activeDisplayName}’s Delivery Ledger
                </span>
              </div>

              <div className="flex items-center gap-1 bg-black/50 p-0.5 rounded-lg border border-white/10 text-[10px] font-black uppercase">
                <button
                  type="button"
                  onClick={() => setMetricsPeriod('today')}
                  className={`px-2 py-0.5 rounded-md cursor-pointer ${
                    metricsPeriod === 'today' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setMetricsPeriod('week')}
                  className={`px-2 py-0.5 rounded-md cursor-pointer ${
                    metricsPeriod === 'week' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  This Week (Mon–Sat)
                </button>
                <button
                  type="button"
                  onClick={() => setMetricsPeriod('month')}
                  className={`px-2 py-0.5 rounded-md cursor-pointer ${
                    metricsPeriod === 'month' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  This Month
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2 rounded-xl bg-black/40 border border-white/5">
                <div className="text-[10px] text-zinc-400 font-bold uppercase">Runs</div>
                <div className="text-sm sm:text-base font-black text-white">{activeBucket.deliveriesCount}</div>
              </div>
              <div className="p-2 rounded-xl bg-black/40 border border-white/5">
                <div className="text-[10px] text-zinc-400 font-bold uppercase">Base (80%)</div>
                <div className="text-sm sm:text-base font-black text-amber-400">R{activeBucket.baseFees.toFixed(2)}</div>
              </div>
              <div className="p-2 rounded-xl bg-black/40 border border-white/5">
                <div className="text-[10px] text-zinc-400 font-bold uppercase">Tips (100%)</div>
                <div className="text-sm sm:text-base font-black text-emerald-400">R{activeBucket.tips.toFixed(2)}</div>
              </div>
              <div className="p-2 rounded-xl bg-emerald-950/40 border border-emerald-500/30">
                <div className="text-[10px] text-emerald-300 font-bold uppercase">Total</div>
                <div className="text-sm sm:text-base font-black text-emerald-400">R{activeBucket.totalEarnings.toFixed(2)}</div>
              </div>
            </div>
          </div>

          {/* 7 Status Filter Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-xs font-bold pt-1">
            <button
              type="button"
              onClick={() => setFilter('active')}
              className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer font-black text-center ${
                filter === 'active'
                  ? 'bg-gradient-to-r from-[#FFD100] to-amber-500 text-black shadow-lg ring-2 ring-[#FFD100]'
                  : 'bg-zinc-900/90 hover:bg-zinc-800 text-[#FFD100] border border-[#FFD100]/30'
              }`}
            >
              <span>⚡ Active ({activeOrders.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setFilter('ready')}
              className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer font-black text-center ${
                filter === 'ready'
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-zinc-950 shadow-md'
                  : 'bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 border border-white/10'
              }`}
            >
              <span>🛍️ Ready ({readyOrders.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setFilter('incoming')}
              className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer font-black text-center ${
                filter === 'incoming'
                  ? 'bg-gradient-to-r from-rose-600 to-amber-600 text-white shadow-md'
                  : 'bg-zinc-900/90 hover:bg-zinc-800 text-rose-300 border border-rose-500/30'
              }`}
            >
              <span>🔥 In Prep ({kitchenOrders.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setFilter('dispatched')}
              className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer font-black text-center ${
                filter === 'dispatched'
                  ? 'bg-gradient-to-r from-orange-600 to-amber-600 text-white shadow-md'
                  : 'bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 border border-white/10'
              }`}
            >
              <span>🏍️ On Road ({dispatchedOrders.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setFilter('my-trips')}
              className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer font-black text-center ${
                filter === 'my-trips'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md ring-1 ring-emerald-400'
                  : 'bg-zinc-900/90 hover:bg-zinc-800 text-emerald-400 border border-emerald-500/30'
              }`}
            >
              <span>⭐ My Trips ({myTripsOrders.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setFilter('completed')}
              className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer font-black text-center ${
                filter === 'completed'
                  ? 'bg-zinc-700 text-white shadow-md border border-white/20'
                  : 'bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 border border-white/10'
              }`}
            >
              <span>✅ Done ({completedOrders.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer font-black text-center ${
                filter === 'all'
                  ? 'bg-zinc-800 text-white shadow-md border border-white/20'
                  : 'bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 border border-white/10'
              }`}
            >
              <span>📋 All ({deliveryOrders.length})</span>
            </button>
          </div>

          <div className="flex items-center justify-between pt-0.5 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              <span className="text-[11px] font-bold text-zinc-300">Live Radar Active • Logged in as {activeDisplayName}</span>
            </div>

            <button
              type="button"
              onClick={async () => {
                setIsSyncing(true);
                const fresh = await syncOrdersFromCloud();
                setOrders(fresh);
                setTimeout(() => setIsSyncing(false), 500);
              }}
              disabled={isSyncing}
              className="py-1.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-bold text-zinc-300 hover:text-white flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Sync Cloud'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Delivery Cards Grid ─────────────────────────────────────────────── */}
      <main className="flex-1 p-4 sm:p-6 max-w-7xl mx-auto w-full">
        {displayedOrders.length === 0 ? (
          <div className="h-96 flex flex-col items-center justify-center text-center p-8 bg-zinc-900/40 rounded-3xl border border-white/5 text-zinc-500">
            <div className="w-16 h-16 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center mb-3">
              <DeliveryMotorbikeIcon className="w-8 h-8 text-amber-400" />
            </div>
            <h3 className="text-lg font-black text-zinc-300">
              No delivery runs in this section
            </h3>
            <p className="text-xs text-zinc-500 mt-1 max-w-sm">
              When kitchen staff click "Food Ready &amp; Packed" on a delivery order, it appears here instantly for pickup and routing.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {displayedOrders.map((order) => {
              const customer = order.customer || ({} as any);
              const address = customer.address || 'Address on file';
              const suburb = customer.suburb || 'Hillcrest';
              const cleanPhone = (customer.phone || '').replace(/[^0-9+]/g, '');
              const waNumber = cleanPhone.startsWith('0')
                ? `27${cleanPhone.slice(1)}`
                : cleanPhone.replace('+', '');
              const googleMapsUrl = generateGoogleMapsUrl(address, suburb);
              const wazeUrl = generateWazeUrl(address, suburb);
              const items = Array.isArray(order.items) ? order.items : [];
              const grandTotal = typeof order.grandTotal === 'number' ? order.grandTotal : 0;
              const isPaid = order.paymentStatus === 'paid';
              const preOrder =
                order.status === 'received' || order.status === 'cooking'
                  ? getPreOrderSchedule(order)
                  : null;
              const isPreOrderHolding = Boolean(
                preOrder && !preOrder.isTimeToCook && order.status === 'received'
              );
              const isPreOrderGoTime = Boolean(
                preOrder && (preOrder.isTimeToCook || order.status === 'cooking')
              );

              return (
                <div
                  key={order.orderId}
                  className={`rounded-3xl border flex flex-col justify-between overflow-hidden shadow-2xl transition-all ${
                    order.status === 'ready'
                      ? 'bg-gradient-to-b from-amber-950/40 via-zinc-900 to-zinc-950 border-amber-500/50 ring-2 ring-amber-500/30'
                      : order.status === 'dispatched'
                      ? 'bg-gradient-to-b from-orange-950/40 via-zinc-900 to-zinc-950 border-orange-500/50'
                      : isPreOrderHolding
                      ? 'bg-gradient-to-b from-purple-950/40 via-zinc-900 to-zinc-950 border-purple-500/60 ring-1 ring-purple-400/30'
                      : 'bg-zinc-900/90 border-white/10 opacity-80'
                  }`}
                >
                  
                  {/* Card Header */}
                  <div className="p-4 sm:p-5 border-b border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-black text-white">
                          #{order.orderId}
                        </span>
                        <span
                          className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                            order.status === 'ready'
                              ? 'bg-amber-400 text-zinc-950 animate-pulse'
                              : order.status === 'dispatched'
                              ? 'bg-orange-500 text-white'
                              : 'bg-emerald-500/20 text-emerald-400'
                          }`}
                        >
                          {order.status === 'ready' && (
                            <span className="inline-flex items-center gap-1">
                              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                              <span>READY FOR PICKUP</span>
                            </span>
                          )}
                          {order.status === 'dispatched' && (
                            <span className="inline-flex items-center gap-1">
                              <DeliveryMotorbikeIcon className="w-3.5 h-3.5 shrink-0 text-white" />
                              <span>ON ROAD</span>
                            </span>
                          )}
                          {order.status === 'completed' && (
                            <span className="inline-flex items-center gap-1">
                              <Smile className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                              <span>DELIVERED</span>
                            </span>
                          )}
                        </span>
                      </div>

                      <div className="text-right">
                        <div className="text-[11px] font-black text-amber-300">
                          {order.preferredTime || 'ASAP'}
                        </div>
                        <div className="text-[10px] text-zinc-500">
                          Placed: {order.createdAt}
                        </div>
                      </div>
                    </div>

                    {/* Scheduled Pre-Order Hold / Go-Time Banner (Matches Kitchen -20m Delay Process) */}
                    {isPreOrderHolding && preOrder && (
                      <div className="p-2.5 rounded-2xl bg-purple-950/80 border border-purple-400/50 text-purple-100 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-black uppercase tracking-wide text-purple-200">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarClock className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
                            <span>SCHEDULED PRE-ORDER — DO NOT HEAD TO SHOP YET</span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-purple-200/90">
                          <span>
                            Due {formatShortClock(preOrder.scheduledTargetAt)} • Head to shop at{' '}
                            <strong className="text-yellow-300">{formatShortClock(preOrder.fireToGrillAt)}</strong>
                          </span>
                          <span className="font-mono text-yellow-300 shrink-0">
                            {formatCountdownHMS(preOrder.msUntilFire)}
                          </span>
                        </div>
                      </div>
                    )}

                    {isPreOrderGoTime && preOrder && (
                      <div className="p-2.5 rounded-2xl bg-amber-500/20 border border-amber-400/60 text-amber-200 flex items-center justify-between gap-2 text-[11px] font-black uppercase tracking-wide animate-pulse">
                        <span className="inline-flex items-center gap-1.5">
                          <Flame className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          <span>PRE-ORDER GO TIME — HEAD TO AFRO'S NOW</span>
                        </span>
                        <span className="font-mono text-white shrink-0">
                          Due {formatShortClock(preOrder.scheduledTargetAt)}
                        </span>
                      </div>
                    )}

                    {/* Customer & Address Details */}
                    <div className="pt-1 space-y-1">
                      <div className="text-sm font-black text-white flex items-center justify-between">
                        <span>{customer.customerName || 'Customer'}</span>
                        <span className="text-xs text-zinc-400 font-mono">{customer.phone}</span>
                      </div>

                      <div className="flex items-start gap-1.5 text-xs text-zinc-200">
                        <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-extrabold text-white leading-snug">
                            {address}
                          </div>
                          <div className="text-[11px] text-zinc-400 font-medium">
                            {suburb}
                            {customer.complexOrUnit && ` • Unit: ${customer.complexOrUnit}`}
                          </div>
                        </div>
                      </div>

                      {customer.gateCode && (
                        <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center gap-1.5 mt-1">
                          <Key className="w-3.5 h-3.5 shrink-0" />
                          <span>Gate / Intercom Code: <strong className="font-mono text-white">{customer.gateCode}</strong></span>
                        </div>
                      )}

                      {customer.notes && (
                        <div className="p-2 rounded-xl bg-zinc-800/80 border border-white/10 text-zinc-300 text-xs flex items-start gap-1.5 mt-1">
                          <span className="shrink-0 text-amber-400">📝</span>
                          <span>Note: "{customer.notes}"</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 1-Tap Navigation & Contact Buttons */}
                  <div className="p-3 bg-zinc-950/60 border-b border-white/10 grid grid-cols-2 gap-2 text-xs font-bold">
                    <a
                      href={googleMapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="py-2.5 px-3 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 hover:text-white border border-blue-500/30 flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-center"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Google Maps</span>
                    </a>

                    <a
                      href={wazeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="py-2.5 px-3 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 hover:text-white border border-cyan-500/30 flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-center"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Waze GPS</span>
                    </a>

                    <a
                      href={`tel:${cleanPhone}`}
                      className="py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white border border-white/10 flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-center"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Call Client</span>
                    </a>

                    <a
                      href={`https://wa.me/${waNumber}?text=Hi%20${encodeURIComponent(customer.customerName || 'there')}!%20This%20is%20your%20Afro%E2%80%99s%20Chicken%20driver%20with%20order%20%23${order.orderId}.%20I%20am%20on%20my%20way!`}
                      target="_blank"
                      rel="noreferrer"
                      className="py-2.5 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 hover:text-white border border-emerald-500/30 flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-center"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>

                  {/* Meal Checklist (Always 100% Expanded so drivers verify EVERY single item in the bag!) */}
                  <div className="p-4 space-y-2 flex-1 bg-zinc-950/30">
                    <div className="text-[11px] font-black uppercase tracking-wider text-zinc-400 flex items-center justify-between pb-1 border-b border-white/5">
                      <span>Bag Checklist</span>
                      <span>({items.length} {items.length === 1 ? 'item' : 'items'})</span>
                    </div>

                    {items.map((item, idx) => (
                      <div key={idx} className="text-xs flex items-start gap-2 py-1.5 border-b border-white/5 last:border-0">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500 text-zinc-950 font-black text-[11px] shrink-0">
                          {item.quantity || 1}x
                        </span>
                        <div className="text-zinc-200 leading-tight space-y-0.5 flex-1">
                          <span className="font-bold text-white">{item.menuItem?.name || 'Meal'}</span>
                          {item.customization?.preparationStyle && (
                            <span className="text-yellow-400 ml-1 font-semibold">[{item.customization.preparationStyle}]</span>
                          )}
                          {item.customization?.flavour && (
                            <span className="text-rose-400 ml-1 font-semibold">({item.customization.flavour})</span>
                          )}
                          {item.customization?.side && (
                            <span className="text-zinc-400 block text-[11px]">🍟 Side: {item.customization.side}</span>
                          )}
                          {Array.isArray(item.customization?.extras) && item.customization.extras.length > 0 && (
                            <div className="space-y-0.5 pt-0.5">
                              {item.customization.extras.map((extra, eIdx) => (
                                <div key={eIdx} className="text-[11px] text-amber-300 font-extrabold flex items-center gap-1 bg-amber-500/15 px-1.5 py-0.5 rounded border border-amber-500/25">
                                  <span className="text-amber-400 font-black">+</span>
                                  <span>{extra.name}</span>
                                </div>
                              ))}
                            </div>
                          )}
                          {item.customization?.notes && (
                            <div className="text-[10px] text-yellow-200/90 italic bg-yellow-500/10 px-1.5 py-0.5 rounded mt-0.5 border border-yellow-500/20">
                              Note: "{item.customization.notes}"
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Payment Details */}
                  <div className="p-3 bg-zinc-950 border-t border-white/10 flex items-center justify-between text-xs font-bold">
                    <div>
                      <span className="text-zinc-400">Total: </span>
                      <span className="text-amber-400 font-black text-sm">
                        R{grandTotal.toFixed(2)}
                      </span>
                      {order.tip && order.tip > 0 ? (
                        <span className="ml-2 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-black">
                          +R{order.tip} TIP INCL.
                        </span>
                      ) : null}
                    </div>

                    <span
                      className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-md border ${
                        order.paymentMethod === 'cod' || order.paymentMethod === 'whatsapp'
                          ? order.status === 'completed'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            : 'bg-red-600 text-white border-yellow-300'
                          : isPaid
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-rose-600/30 text-rose-200 border-rose-400/50'
                      }`}
                    >
                      {order.paymentMethod === 'cod' || order.paymentMethod === 'whatsapp'
                        ? order.status === 'completed'
                          ? 'COD • PAID ON HANDOVER'
                          : `COLLECT R${grandTotal.toFixed(2)} (CASH / SPEEDPOINT)`
                        : isPaid
                        ? 'PAID ONLINE — DO NOT CHARGE'
                        : 'ONLINE PAYMENT PENDING'}
                    </span>
                  </div>

                  {/* Action Buttons — Strict 2-Step Accept vs Start Delivery Flow (Locked in Admin Monitor Mode) */}
                  <div className="p-3 bg-zinc-950/90 border-t border-white/10 space-y-2">
                    {isAdminMonitorMode ? (
                      <div className="p-3 rounded-2xl bg-sky-950/60 border border-sky-500/40 text-sky-100 text-xs font-bold text-center space-y-1">
                        <div className="flex items-center justify-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-sky-300">
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                          <span>ADMIN MONITOR (VIEW-ONLY • BUTTONS LOCKED)</span>
                        </div>
                        <div className="text-xs font-extrabold text-white">
                          {order.status === 'completed'
                            ? `Delivered by ${order.driverName || 'Driver'}`
                            : order.status === 'dispatched'
                            ? `On Road with ${order.driverName || 'Driver'}`
                            : order.driverName
                            ? `Claimed by ${order.driverName} • ${order.status === 'ready' ? 'Ready for Pickup' : 'Kitchen Preparing'}`
                            : 'Awaiting Driver Acceptance in App'}
                        </div>
                      </div>
                    ) : (
                      <>
                    {(order.status === 'received' || order.status === 'cooking') && !isAssignedToMe(order) && (
                      <button
                        type="button"
                        onClick={() => handleClaimOrder(order.orderId)}
                        className={`w-full py-3 rounded-2xl text-white font-black text-xs sm:text-sm tracking-wide shadow-lg transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer ${
                          isPreOrderHolding
                            ? 'bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 hover:from-purple-500 hover:to-indigo-500 border border-purple-300/40'
                            : 'bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500'
                        }`}
                      >
                        {isPreOrderHolding ? (
                          <>
                            <CalendarClock className="w-4 h-4 text-yellow-300 shrink-0" />
                            <span>
                              1. RESERVE PRE-ORDER RUN (DUE {preOrder ? formatShortClock(preOrder.scheduledTargetAt) : order.preferredTime})
                            </span>
                          </>
                        ) : (
                          <>
                            <Hand className="w-4 h-4 shrink-0" />
                            <span>1. ACCEPT &amp; CLAIM DELIVERY RUN</span>
                          </>
                        )}
                      </button>
                    )}

                    {(order.status === 'received' || order.status === 'cooking') && isAssignedToMe(order) && (
                      isPreOrderHolding && preOrder ? (
                        <div className="p-2.5 rounded-xl bg-purple-950/70 border border-purple-400/40 text-purple-100 text-xs font-bold text-center flex items-center justify-center gap-1.5">
                          <PauseCircle className="w-4 h-4 text-purple-300 shrink-0" />
                          <span>
                            Reserved by You • Hold Until {formatShortClock(preOrder.fireToGrillAt)} (Auto-Alerts at -20m)
                          </span>
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold text-center flex items-center justify-center gap-1.5">
                          <Flame className="w-4 h-4 shrink-0" />
                          <span>Accepted by You • Kitchen Preparing</span>
                        </div>
                      )
                    )}

                    {/* READY Step A: Driver has NOT claimed yet -> Claim first (keeps status READY, does NOT mark ON ROAD!) */}
                    {order.status === 'ready' && !isAssignedToMe(order) && (
                      <button
                        type="button"
                        onClick={() => handleClaimOrder(order.orderId)}
                        className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-black text-xs sm:text-sm tracking-wide shadow-lg transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Hand className="w-4 h-4 shrink-0" />
                        <span>1. ACCEPT &amp; CLAIM RUN (HEADING TO SHOP)</span>
                      </button>
                    )}

                    {/* READY Step B: Driver HAS claimed -> Only tap once food bag is collected at Afro's counter! */}
                    {order.status === 'ready' && isAssignedToMe(order) && (
                      <div className="space-y-2">
                        <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-black text-center flex items-center justify-center gap-1.5">
                          <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>Run Accepted • Collect Bag at Afro’s Counter</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(order.orderId, 'dispatched')}
                          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-zinc-950 font-black text-xs sm:text-sm tracking-wide shadow-lg shadow-amber-950/60 transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <DeliveryMotorbikeIcon className="w-4 h-4 text-zinc-950 shrink-0" />
                          <span>2. FOOD COLLECTED — START DELIVERY (ON ROAD)</span>
                        </button>
                      </div>
                    )}

                    {order.status === 'dispatched' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(order.orderId, 'completed')}
                        className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs sm:text-sm tracking-wide shadow-lg shadow-emerald-950/60 transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <CheckCircle className="w-4 h-4 shrink-0" />
                        <span>3. CONFIRM DELIVERED &amp; COMPLETE RUN</span>
                      </button>
                    )}

                    {order.status === 'completed' && (
                      <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold text-center flex items-center justify-center gap-1.5">
                        <CheckCircle className="w-4 h-4" />
                        <span>Delivery Run Finished</span>
                      </div>
                    )}
                      </>
                    )}

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedTicketOrder(order)}
                        className="text-[11px] text-zinc-400 hover:text-white flex items-center gap-1 font-bold cursor-pointer"
                      >
                        <FileText className="w-3 h-3 text-amber-400" />
                        <span>Share Ticket</span>
                      </button>

                      {onViewOrderTracker && (
                        <button
                          type="button"
                          onClick={() => onViewOrderTracker(order.orderId)}
                          className="text-[11px] text-zinc-400 hover:text-white font-bold cursor-pointer"
                        >
                          View Tracker ➔
                        </button>
                      )}
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Driver Ticket Modal for sharing or printing */}
      {selectedTicketOrder && (
        <DriverTicketModal
          order={selectedTicketOrder}
          onClose={() => setSelectedTicketOrder(null)}
        />
      )}

      {/* Change Personal Driver PIN Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-zinc-900 border border-[#FFD100]/40 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Key className="w-5 h-5 text-[#FFD100]" />
                <h3 className="text-base font-black text-white">Change Your Driver PIN</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPinModal(false)}
                className="p-1.5 rounded-lg bg-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-400">
              Updating PIN for <strong className="text-white">{activeDisplayName}</strong>. Choose any 4-digit PIN (Store Admin always keeps full access).
            </p>

            <form onSubmit={handlePinChangeSubmit} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">Current PIN</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={currentPinInput}
                  onChange={(e) => setCurrentPinInput(e.target.value)}
                  placeholder="e.g. 1001"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/15 text-sm text-white font-mono focus:outline-none focus:border-[#FFD100]"
                  required
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">New 4-Digit PIN</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value)}
                  placeholder="Enter new 4 digits"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/15 text-sm text-white font-mono focus:outline-none focus:border-[#FFD100]"
                  required
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">Confirm New PIN</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={confirmPinInput}
                  onChange={(e) => setConfirmPinInput(e.target.value)}
                  placeholder="Re-enter new 4 digits"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/15 text-sm text-white font-mono focus:outline-none focus:border-[#FFD100]"
                  required
                />
              </div>

              {pinModalError && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{pinModalError}</span>
                </div>
              )}

              {pinModalSuccess && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span>{pinModalSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#FFD100] hover:bg-[#e6bc00] text-black font-black text-xs uppercase tracking-wider cursor-pointer transition-colors"
              >
                Save New PIN
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

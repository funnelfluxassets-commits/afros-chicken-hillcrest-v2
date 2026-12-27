import { useEffect, useState } from 'react';
import {
  getAfrosStoreSettingsFromFirestore,
  saveAfrosStoreSettingsToFirestore,
  subscribeToAfrosStoreSettings,
} from './firebase';

const DELIVERY_TOGGLE_STORAGE_KEY = 'afros_delivery_manually_enabled';

let cachedDeliveryManuallyEnabled: boolean = (() => {
  if (typeof window === 'undefined') return true;
  try {
    const saved = localStorage.getItem(DELIVERY_TOGGLE_STORAGE_KEY);
    return saved === 'false' ? false : true;
  } catch {
    return true;
  }
})();

const deliverySettingListeners = new Set<() => void>();
let storeSettingsSubscriptionStarted = false;

function notifyDeliverySettingListeners() {
  deliverySettingListeners.forEach((cb) => {
    try {
      cb();
    } catch {}
  });
}

function applyRemoteDeliveryEnabled(enabled: boolean) {
  if (cachedDeliveryManuallyEnabled === enabled) return;
  cachedDeliveryManuallyEnabled = enabled;
  try {
    localStorage.setItem(DELIVERY_TOGGLE_STORAGE_KEY, String(enabled));
  } catch {}
  notifyDeliverySettingListeners();
}

function ensureStoreSettingsSync() {
  if (storeSettingsSubscriptionStarted || typeof window === 'undefined') return;
  storeSettingsSubscriptionStarted = true;
  getAfrosStoreSettingsFromFirestore().then((settings) => {
    if (settings && typeof settings.deliveryEnabled === 'boolean') {
      applyRemoteDeliveryEnabled(settings.deliveryEnabled);
    }
  });
  subscribeToAfrosStoreSettings((settings) => {
    if (settings && typeof settings.deliveryEnabled === 'boolean') {
      applyRemoteDeliveryEnabled(settings.deliveryEnabled);
    }
  });
}

export function getDeliveryManuallyEnabled(): boolean {
  ensureStoreSettingsSync();
  return cachedDeliveryManuallyEnabled;
}

export async function setDeliveryManuallyEnabled(enabled: boolean, reason?: string): Promise<void> {
  cachedDeliveryManuallyEnabled = enabled;
  try {
    localStorage.setItem(DELIVERY_TOGGLE_STORAGE_KEY, String(enabled));
  } catch {}
  notifyDeliverySettingListeners();
  await saveAfrosStoreSettingsToFirestore({
    deliveryEnabled: enabled,
    reason: reason ?? (enabled ? '' : 'No drivers available'),
  });
}

export const AFROS_ONLINE_OPEN_HOUR = 9;
export const AFROS_ONLINE_OPEN_MINUTE = 0; // 09:00 SAST

export const AFROS_DELIVERY_CUTOFF_HOUR = 19;
export const AFROS_DELIVERY_CUTOFF_MINUTE = 15; // 19:15 SAST (45 mins before 20:00 close)

export const AFROS_COLLECTION_CUTOFF_HOUR = 19;
export const AFROS_COLLECTION_CUTOFF_MINUTE = 45; // 19:45 SAST (15 mins before 20:00 close)

const OPEN_MINUTES = AFROS_ONLINE_OPEN_HOUR * 60 + AFROS_ONLINE_OPEN_MINUTE; // 540
const DELIVERY_CUTOFF_MINUTES = AFROS_DELIVERY_CUTOFF_HOUR * 60 + AFROS_DELIVERY_CUTOFF_MINUTE; // 1155
const COLLECTION_CUTOFF_MINUTES = AFROS_COLLECTION_CUTOFF_HOUR * 60 + AFROS_COLLECTION_CUTOFF_MINUTE; // 1185

export interface ModeOperatingStatus {
  isOpen: boolean;
  reason: 'open' | 'before_opening' | 'after_cutoff' | 'manually_paused' | 'holiday_closed';
  shortLabel: string;
  message: string;
  cutoffMinutes: number;
}

export interface AfrosOperatingHours {
  collection: ModeOperatingStatus;
  delivery: ModeOperatingStatus;
  deliveryManuallyEnabled: boolean;
  isAnyOnlineOrderOpen: boolean;
  minutesSinceMidnight: number;
  summaryBanner: string;
}

function getSastDateParts(customDate?: Date): { dateKey: string; mins: number } {
  const dateObj = customDate || new Date();
  try {
    const sastString = dateObj.toLocaleString('en-US', { timeZone: 'Africa/Johannesburg' });
    const sast = new Date(sastString);
    const y = sast.getFullYear();
    const m = String(sast.getMonth() + 1).padStart(2, '0');
    const d = String(sast.getDate()).padStart(2, '0');
    return {
      dateKey: `${y}-${m}-${d}`,
      mins: sast.getHours() * 60 + sast.getMinutes(),
    };
  } catch {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return {
      dateKey: `${y}-${m}-${d}`,
      mins: dateObj.getHours() * 60 + dateObj.getMinutes(),
    };
  }
}

/**
 * Festive Season Window (24 Dec 2026 – 1 Jan 2027 SAST).
 * Auto-expires on 2 January 2027 so normal hours resume automatically.
 */
export const FESTIVE_CLOSED_DATES: Record<string, { title: string; nextOpen: string }> = {
  '2026-12-25': { title: 'Christmas Day (25 Dec)', nextOpen: '27 December' },
  '2026-12-26': { title: 'Day of Goodwill (26 Dec)', nextOpen: '27 December' },
  '2027-01-01': { title: "New Year's Day (1 Jan)", nextOpen: '2 January at 09:00' },
};

export const FESTIVE_EARLY_CLOSE_DATES: Record<string, { label: string; nextOpen: string }> = {
  '2026-12-24': { label: 'Christmas Eve (24 Dec)', nextOpen: '27 December' },
  '2026-12-31': { label: "New Year's Eve (31 Dec)", nextOpen: '2 January at 09:00' },
};

export function isFestiveSeasonPopupActive(customDate?: Date): boolean {
  const { dateKey } = getSastDateParts(customDate);
  return dateKey >= '2026-12-24' && dateKey <= '2027-01-01';
}

/**
 * Calculates live online ordering availability for Afro's Chicken Hillcrest
 * in South Africa Standard Time (Africa/Johannesburg, UTC+2):
 * - Normal: Online Collection 09:00 – 19:45, Online Delivery 09:00 – 19:15
 * - Festive Closed (25 Dec, 26 Dec, 1 Jan): Closed all day
 * - Festive Early Close (24 Dec & 31 Dec, 08:00 – 17:00): Collection 08:00 – 16:45, Delivery 08:00 – 16:15
 */
export function getAfrosOperatingHours(customDate?: Date): AfrosOperatingHours {
  const { dateKey, mins } = getSastDateParts(customDate);
  const deliveryManuallyEnabled = getDeliveryManuallyEnabled();

  // 1. Festive Public Holiday Closures (25 Dec, 26 Dec, 1 Jan)
  const holidayClosure = FESTIVE_CLOSED_DATES[dateKey];
  if (holidayClosure) {
    const closedMsg = `Afro's Chicken Hillcrest is closed today for ${holidayClosure.title}. We reopen on ${holidayClosure.nextOpen}.`;
    return {
      collection: {
        isOpen: false,
        reason: 'holiday_closed',
        shortLabel: 'Closed Today',
        message: closedMsg,
        cutoffMinutes: 0,
      },
      delivery: {
        isOpen: false,
        reason: 'holiday_closed',
        shortLabel: 'Closed Today',
        message: closedMsg,
        cutoffMinutes: 0,
      },
      deliveryManuallyEnabled,
      isAnyOnlineOrderOpen: false,
      minutesSinceMidnight: mins,
      summaryBanner: `Closed Today (${holidayClosure.title})`,
    };
  }

  // 2. Festive Early Close Days (24 Dec & 31 Dec: 08:00 – 17:00)
  const earlyClose = FESTIVE_EARLY_CLOSE_DATES[dateKey];
  const activeOpenMinutes = earlyClose ? 8 * 60 : OPEN_MINUTES; // 08:00 vs 09:00
  const activeDeliveryCutoff = earlyClose ? 16 * 60 + 15 : DELIVERY_CUTOFF_MINUTES; // 16:15 vs 19:15
  const activeCollectionCutoff = earlyClose ? 16 * 60 + 45 : COLLECTION_CUTOFF_MINUTES; // 16:45 vs 19:45
  const openLabel = earlyClose ? '08:00' : '09:00';
  const delCutoffLabel = earlyClose ? '16:15' : '19:15';
  const colCutoffLabel = earlyClose ? '16:45' : '19:45';
  const closeLabel = earlyClose ? '17:00' : '20:00';
  const reopenPhrase = earlyClose ? earlyClose.nextOpen : 'tomorrow at 09:00';

  let collection: ModeOperatingStatus;
  if (mins < activeOpenMinutes) {
    collection = {
      isOpen: false,
      reason: 'before_opening',
      shortLabel: `Opens ${openLabel}`,
      message: `Online Collection opens at ${openLabel} today (${openLabel} – ${colCutoffLabel}).`,
      cutoffMinutes: activeCollectionCutoff,
    };
  } else if (mins >= activeCollectionCutoff) {
    collection = {
      isOpen: false,
      reason: 'after_cutoff',
      shortLabel: `Closed ${colCutoffLabel}`,
      message: `Online Collection closed at ${colCutoffLabel} (15 mins before our ${closeLabel} store close). Online ordering reopens on ${reopenPhrase}.`,
      cutoffMinutes: activeCollectionCutoff,
    };
  } else {
    collection = {
      isOpen: true,
      reason: 'open',
      shortLabel: `Open until ${colCutoffLabel}`,
      message: `Online Collection is open today from ${openLabel} to ${colCutoffLabel}.`,
      cutoffMinutes: activeCollectionCutoff,
    };
  }

  let delivery: ModeOperatingStatus;
  if (!deliveryManuallyEnabled) {
    delivery = {
      isOpen: false,
      reason: 'manually_paused',
      shortLabel: 'No Drivers Available',
      message:
        'Doorstep delivery is temporarily paused (no drivers available right now). Store Collection is still open!',
      cutoffMinutes: activeDeliveryCutoff,
    };
  } else if (mins < activeOpenMinutes) {
    delivery = {
      isOpen: false,
      reason: 'before_opening',
      shortLabel: `Opens ${openLabel}`,
      message: `Online Delivery opens at ${openLabel} today (${openLabel} – ${delCutoffLabel}).`,
      cutoffMinutes: activeDeliveryCutoff,
    };
  } else if (mins >= activeDeliveryCutoff) {
    const collectionStillOpen = mins < activeCollectionCutoff;
    delivery = {
      isOpen: false,
      reason: 'after_cutoff',
      shortLabel: `Closed ${delCutoffLabel}`,
      message: collectionStillOpen
        ? `Online Delivery closed at ${delCutoffLabel} so our drivers can deliver before our ${closeLabel} close. Store Collection is still open until ${colCutoffLabel}!`
        : `Online Delivery closed at ${delCutoffLabel}. Online ordering reopens on ${reopenPhrase}.`,
      cutoffMinutes: activeDeliveryCutoff,
    };
  } else {
    delivery = {
      isOpen: true,
      reason: 'open',
      shortLabel: `Open until ${delCutoffLabel}`,
      message: `Online Delivery is open today from ${openLabel} to ${delCutoffLabel}.`,
      cutoffMinutes: activeDeliveryCutoff,
    };
  }

  const isAnyOnlineOrderOpen = collection.isOpen || delivery.isOpen;

  let summaryBanner: string;
  if (isAnyOnlineOrderOpen) {
    summaryBanner = '';
  } else if (earlyClose && mins >= activeCollectionCutoff) {
    summaryBanner = `Closed early (${closeLabel}) • Reopens ${earlyClose.nextOpen}`;
  } else {
    summaryBanner = `Online Orders open at ${openLabel}`;
  }

  return {
    collection,
    delivery,
    deliveryManuallyEnabled,
    isAnyOnlineOrderOpen,
    minutesSinceMidnight: mins,
    summaryBanner,
  };
}

/**
 * Checks whether a pre-order delay (in minutes) fits before the mode's cutoff time.
 */
export function isPreOrderSlotAvailable(
  orderMode: 'collection' | 'delivery',
  delayMinutes: number,
  customDate?: Date
): boolean {
  const hours = getAfrosOperatingHours(customDate);
  const modeStatus = orderMode === 'delivery' ? hours.delivery : hours.collection;
  if (!modeStatus.isOpen) return false;
  return hours.minutesSinceMidnight + delayMinutes <= modeStatus.cutoffMinutes;
}

/**
 * React hook that stays automatically synced with Afro's SAST operating hours
 * (checks every 30s so availability flips cleanly at 09:00, 19:15, and 19:45).
 */
export function useAfrosOperatingHours(): AfrosOperatingHours {
  const [hours, setHours] = useState<AfrosOperatingHours>(() => getAfrosOperatingHours());

  useEffect(() => {
    ensureStoreSettingsSync();
    const update = () => setHours(getAfrosOperatingHours());
    deliverySettingListeners.add(update);
    const interval = window.setInterval(update, 30_000);
    const onVis = () => {
      if (document.visibilityState === 'visible') update();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      deliverySettingListeners.delete(update);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return hours;
}

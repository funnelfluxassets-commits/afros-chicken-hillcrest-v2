import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  arrayUnion,
  getDoc,
  getDocs,
  runTransaction,
  Firestore
} from 'firebase/firestore';
import { LiveOrder, OrderStatus, OrderTimelineEvent, DriverProfile } from '../types';

// Firebase configuration with environment fallback
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyD7mtioVx_BXYHog2LxKXV7bpdDunioO3w',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'wrap-and-wings.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'wrap-and-wings',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'wrap-and-wings.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '255778256491',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:255778256491:web:11358b76d7fb60a449a32e',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId
);

export let db: Firestore | null = null;

if (isFirebaseConfigured) {
  try {
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    db = getFirestore(app);
  } catch (err) {
    console.warn('Firebase initialization warning:', err);
  }
}

const ORDERS_COLLECTION = 'afros_orders';
const COUNTERS_COLLECTION = 'afros_counters';

/**
 * Atomically allocate the next unique daily ticket number in Firestore
 * using format: D-MMDD-01 / C-MMDD-01 (e.g. D-1130-01, C-1130-02).
 * Guarantees:
 * 1. Two customers ordering on different phones NEVER get the same ticket number.
 * 2. Resets cleanly to 01 every single morning.
 * 3. Includes Month + Day so previous months' orders can NEVER collide.
 */
export async function allocateNextOrderIdFromFirestore(
  orderMode: 'delivery' | 'collection',
  localDateStr: string // YYYY-MM-DD
): Promise<string | null> {
  if (!db) return null;
  const prefix = orderMode === 'delivery' ? 'D' : 'C';
  const parts = localDateStr.split('-');
  const mm = (parts[1] || String(new Date().getMonth() + 1).padStart(2, '0')).padStart(2, '0');
  const dd = (parts[2] || String(new Date().getDate()).padStart(2, '0')).padStart(2, '0');
  const counterDocId = `${localDateStr}_${prefix}`;

  try {
    const nextSeq = await runTransaction(db, async (tx) => {
      const counterRef = doc(db!, COUNTERS_COLLECTION, counterDocId);
      const snap = await tx.get(counterRef);
      const currentSeq = snap.exists() && typeof snap.data()?.seq === 'number'
        ? (snap.data()!.seq as number)
        : 0;
      const updatedSeq = currentSeq + 1;
      tx.set(counterRef, {
        seq: updatedSeq,
        date: localDateStr,
        prefix,
        updatedAt: Date.now(),
      }, { merge: true });
      return updatedSeq;
    });

    return `${prefix}-${mm}${dd}-${String(nextSeq).padStart(2, '0')}`;
  } catch (err) {
    console.warn('Firestore atomic order counter fallback:', err);
    return null;
  }
}

/**
 * Compute a year-proof unique Firestore document ID combining the full YYYY-MM-DD date
 * with the clean ticket ID (e.g. "2026-12-01_D-1201-01", "2027-01-01_D-0101-01").
 * Automatically flips to 2027 on Jan 1, 2027 so no year ever overwrites a prior year's records!
 * Preserves existing `firestoreDocId` for any legacy historical documents.
 */
export function getFirestoreOrderDocId(
  order: Pick<LiveOrder, 'orderId' | 'createdAt' | 'firestoreDocId'>
): string {
  if (order.firestoreDocId && order.firestoreDocId.trim()) {
    return order.firestoreDocId.trim();
  }
  const cleanId = String(order.orderId || '').replace('#', '').trim();
  let dateStr = '';
  if (order.createdAt) {
    const isoMatch = String(order.createdAt).match(/(\d{4}-\d{2}-\d{2})/);
    if (isoMatch) {
      dateStr = isoMatch[1];
    }
  }
  if (!dateStr) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    dateStr = `${y}-${m}-${d}`;
  }
  return `${dateStr}_${cleanId}`;
}

/**
 * Direct one-shot pull of all orders from Firestore (used by syncOrdersFromCloud
 * and Kitchen "Sync Cloud" button so tablets recover instantly from any Wi-Fi blip).
 */
export async function fetchOrdersFromFirestore(): Promise<LiveOrder[]> {
  if (!db) return [];
  try {
    const snapshot = await getDocs(collection(db, ORDERS_COLLECTION));
    const orders: LiveOrder[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as LiveOrder;
      if (data && data.orderId) {
        orders.push(normalizeFirestoreOrder(data, docSnap.id));
      }
    });
    return orders;
  } catch (err) {
    console.warn('Firestore fetchOrdersFromFirestore warning:', err);
    return [];
  }
}

/**
 * Helper to strip undefined values so Firestore setDoc never throws
 */
function sanitizeForFirestore<T>(data: T): T {
  return JSON.parse(JSON.stringify(data));
}

/**
 * Defensive normalizer to guarantee order.timeline is ALWAYS a real Array
 * (protects against any legacy serialized FieldValue objects).
 */
function normalizeOrderTimeline(rawTimeline: unknown): OrderTimelineEvent[] {
  if (Array.isArray(rawTimeline)) return rawTimeline as OrderTimelineEvent[];
  if (rawTimeline && typeof rawTimeline === 'object') {
    for (const val of Object.values(rawTimeline as Record<string, unknown>)) {
      if (Array.isArray(val)) return val as OrderTimelineEvent[];
    }
  }
  return [];
}

function normalizeFirestoreOrder(data: LiveOrder, docId?: string): LiveOrder {
  return {
    ...data,
    firestoreDocId: data.firestoreDocId || docId,
    timeline: normalizeOrderTimeline((data as any).timeline),
    items: Array.isArray(data.items) ? data.items : [],
  };
}

/**
 * Save or create an order in Firestore under its full-year unique document ID
 * (e.g. "2026-12-01_D-1201-01" -> "2027-01-01_D-0101-01").
 */
export async function saveOrderToFirestore(order: LiveOrder, replaceExisting = false): Promise<void> {
  if (!db || !order || !order.orderId) return;
  try {
    const docId = getFirestoreOrderDocId(order);
    const cleanDoc = sanitizeForFirestore({ ...order, firestoreDocId: docId });
    const docRef = doc(db, ORDERS_COLLECTION, docId);
    if (replaceExisting) {
      await setDoc(docRef, cleanDoc);
    } else {
      await setDoc(docRef, cleanDoc, { merge: true });
    }
  } catch (err) {
    console.error('Error saving order to Firestore:', err);
  }
}

/**
 * Update an order's status and timeline atomically in Firestore
 */
export async function updateOrderStatusInFirestore(
  orderId: string,
  newStatus: OrderStatus,
  timelineEvent?: OrderTimelineEvent,
  cookingStartedAt?: number,
  completedAt?: number,
  paymentStatus?: 'paid' | 'pending',
  firestoreDocId?: string
): Promise<void> {
  if (!db || !orderId) return;
  try {
    const docId = (firestoreDocId || String(orderId).replace('#', '')).trim();
    const plainFields: Record<string, any> = { status: newStatus };
    if (cookingStartedAt) {
      plainFields.cookingStartedAt = cookingStartedAt;
    }
    if (completedAt) {
      plainFields.completedAt = completedAt;
    }
    if (paymentStatus) {
      plainFields.paymentStatus = paymentStatus;
    }
    // IMPORTANT: Sanitize plain JSON fields FIRST, then attach arrayUnion() sentinel
    // Passing arrayUnion() through JSON.stringify corrupts it into a plain object!
    const cleanUpdate: Record<string, any> = sanitizeForFirestore(plainFields);
    if (timelineEvent) {
      cleanUpdate.timeline = arrayUnion(sanitizeForFirestore(timelineEvent));
    }
    await setDoc(doc(db, ORDERS_COLLECTION, docId), cleanUpdate, { merge: true });
  } catch (err) {
    console.error('Error updating order status in Firestore:', err);
  }
}

/**
 * Acknowledge a delayed pre-order in Firestore so it holds off the grill
 * until 20 minutes before the customer's requested time.
 */
export async function acceptPreOrderInFirestore(
  orderId: string,
  preOrderAcceptedAt: number,
  scheduledTargetAt: number,
  fireToGrillAt: number,
  timelineEvent?: OrderTimelineEvent,
  firestoreDocId?: string
): Promise<void> {
  if (!db || !orderId) return;
  try {
    const docId = (firestoreDocId || String(orderId).replace('#', '')).trim();
    const cleanUpdate: Record<string, any> = sanitizeForFirestore({
      preOrderAcceptedAt,
      scheduledTargetAt,
      fireToGrillAt,
    });
    if (timelineEvent) {
      cleanUpdate.timeline = arrayUnion(sanitizeForFirestore(timelineEvent));
    }
    await setDoc(doc(db, ORDERS_COLLECTION, docId), cleanUpdate, { merge: true });
  } catch (err) {
    console.error('Error acknowledging pre-order in Firestore:', err);
  }
}

/**
 * Assign, switch, or clear the delivery driver on an order in Firestore.
 * Writes explicit null when clearing so merge: true removes prior driver assignment.
 */
export async function assignOrderDriverInFirestore(
  orderId: string,
  driverId: string | null,
  driverName: string | null,
  driverAcceptedAt: number | null,
  timelineEvent?: OrderTimelineEvent,
  firestoreDocId?: string
): Promise<void> {
  if (!db || !orderId) return;
  try {
    const docId = (firestoreDocId || String(orderId).replace('#', '')).trim();
    const cleanUpdate: Record<string, any> = {
      driverId: driverId || null,
      driverName: driverName || null,
      driverAcceptedAt: driverAcceptedAt || null,
    };
    if (timelineEvent) {
      cleanUpdate.timeline = arrayUnion(sanitizeForFirestore(timelineEvent));
    }
    await setDoc(doc(db, ORDERS_COLLECTION, docId), cleanUpdate, { merge: true });
  } catch (err) {
    console.error('Error assigning driver in Firestore:', err);
  }
}

/**
 * Real-time listener for ALL orders (used by Kitchen Display System & Navbar)
 * Uses Firestore onSnapshot for sub-second, battery-efficient updates without polling
 */
export function subscribeToFirestoreOrders(
  callback: (orders: LiveOrder[]) => void
): () => void {
  if (!db) return () => {};

  try {
    const ordersRef = collection(db, ORDERS_COLLECTION);
    const q = query(ordersRef);

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const orderMap = new Map<string, LiveOrder>();
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as LiveOrder;
          if (data && data.orderId) {
            orderMap.set(docSnap.id, normalizeFirestoreOrder(data, docSnap.id));
          }
        });
        callback(Array.from(orderMap.values()));
      },
      (error) => {
        console.warn('Firestore orders subscription error:', error);
      }
    );

    return unsubscribe;
  } catch (err) {
    console.warn('Could not establish Firestore subscription:', err);
    return () => {};
  }
}

/**
 * Real-time listener for a SINGLE order (used by Customer OrderTrackerView).
 * Supports both full-year document IDs ("2026-12-01_D-1201-01") and short ticket IDs ("D-1201-01"),
 * always returning the newest matching year's order!
 */
export function subscribeToSingleFirestoreOrder(
  orderId: string,
  callback: (order: LiveOrder | null) => void,
  firestoreDocId?: string
): () => void {
  if (!db || !orderId) return () => {};
  const cleanId = String(orderId).replace('#', '').trim();

  try {
    // Direct document listen if we already know the exact YYYY-MM-DD_orderId doc ID
    if (firestoreDocId || /^\d{4}-\d{2}-\d{2}_/.test(cleanId)) {
      const targetDocId = (firestoreDocId || cleanId).trim();
      return onSnapshot(
        doc(db, ORDERS_COLLECTION, targetDocId),
        (docSnap) => {
          if (docSnap.exists()) {
            callback(normalizeFirestoreOrder(docSnap.data() as LiveOrder, docSnap.id));
          } else {
            callback(null);
          }
        },
        (error) => {
          console.warn(`Firestore order ${targetDocId} subscription error:`, error);
        }
      );
    }

    // Query by orderId field so short ticket IDs ("D-1201-01") seamlessly find "2026-12-01_D-1201-01"
    // or "2027-12-01_D-1201-01" (always selecting the newest year/date!).
    const q = query(collection(db, ORDERS_COLLECTION), where('orderId', '==', cleanId));
    return onSnapshot(
      q,
      (snapshot) => {
        if (!snapshot.empty) {
          const matches: LiveOrder[] = [];
          snapshot.forEach((docSnap) => {
            matches.push(normalizeFirestoreOrder(docSnap.data() as LiveOrder, docSnap.id));
          });
          matches.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
          callback(matches[0]);
        } else {
          // Fallback for legacy doc where docId matched cleanId directly
          getDoc(doc(db!, ORDERS_COLLECTION, cleanId))
            .then((legacySnap) => {
              if (legacySnap.exists()) {
                callback(normalizeFirestoreOrder(legacySnap.data() as LiveOrder, legacySnap.id));
              } else {
                callback(null);
              }
            })
            .catch(() => callback(null));
        }
      },
      (error) => {
        console.warn(`Firestore order ${cleanId} query error:`, error);
      }
    );
  } catch (err) {
    console.warn('Could not establish single order Firestore subscription:', err);
    return () => {};
  }
}

/**
 * Delete an order from Firestore
 */
export async function deleteOrderFromFirestore(orderId: string, firestoreDocId?: string): Promise<void> {
  if (!db || !orderId) return;
  try {
    const docId = (firestoreDocId || String(orderId).replace('#', '')).trim();
    await deleteDoc(doc(db, ORDERS_COLLECTION, docId));
    const bareId = String(orderId).replace('#', '').trim();
    if (bareId && bareId !== docId) {
      await deleteDoc(doc(db, ORDERS_COLLECTION, bareId)).catch(() => {});
    }
  } catch (err) {
    console.error('Error deleting order from Firestore:', err);
  }
}

/**
 * Update live driver GPS coordinates on an active order in Firestore
 */
export async function updateDriverLocationInFirestore(
  orderId: string,
  driverLocation: {
    latitude: number;
    longitude: number;
    heading?: number;
    speed?: number;
    updatedAt: number;
  },
  firestoreDocId?: string
): Promise<void> {
  if (!db || !orderId) return;
  try {
    const docId = (firestoreDocId || String(orderId).replace('#', '')).trim();
    const docRef = doc(db, ORDERS_COLLECTION, docId);
    await setDoc(
      docRef,
      {
        driverLocation: sanitizeForFirestore(driverLocation),
        updatedAt: Date.now(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Error updating driver location in Firestore:', err);
  }
}

const DRIVERS_COLLECTION = 'afros_drivers';

/**
 * Save or update a registered driver profile in Firestore
 */
export async function saveDriverToFirestore(driver: DriverProfile): Promise<void> {
  if (!db || !driver || !driver.id) return;
  try {
    const docRef = doc(db, DRIVERS_COLLECTION, driver.id);
    await setDoc(
      docRef,
      sanitizeForFirestore({
        ...driver,
        updatedAt: Date.now(),
      }),
      { merge: true }
    );
  } catch (err) {
    console.warn('Error saving driver profile to Firestore:', err);
  }
}

/**
 * Fetch all registered drivers from Firestore
 */
export async function getDriversFromFirestore(): Promise<DriverProfile[]> {
  if (!db) return [];
  try {
    const snapshot = await getDocs(collection(db, DRIVERS_COLLECTION));
    const drivers: DriverProfile[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as DriverProfile;
      if (data && data.id) {
        drivers.push(data);
      }
    });
    return drivers;
  } catch (err) {
    console.warn('Error fetching drivers from Firestore:', err);
    return [];
  }
}

/**
 * Lightweight live presence update for a driver (Online / Unavailable + Heartbeat)
 */
export async function updateDriverPresenceInFirestore(
  driverId: string,
  availabilityStatus: 'online' | 'unavailable',
  touchStatusTimestamp = false
): Promise<void> {
  if (!db || !driverId) return;
  try {
    const now = Date.now();
    const payload: Record<string, any> = {
      id: driverId,
      availabilityStatus,
      lastHeartbeatAt: now,
      updatedAt: now,
    };
    if (touchStatusTimestamp) {
      payload.availabilityUpdatedAt = now;
    }
    const docRef = doc(db, DRIVERS_COLLECTION, driverId);
    await setDoc(docRef, sanitizeForFirestore(payload), { merge: true });
  } catch (err) {
    console.warn('Error updating driver presence in Firestore:', err);
  }
}

/**
 * Real-time subscription to all registered drivers & their live availability status
 */
export function subscribeToDriversFromFirestore(
  callback: (drivers: DriverProfile[]) => void
): () => void {
  if (!db) return () => {};
  try {
    return onSnapshot(
      collection(db, DRIVERS_COLLECTION),
      (snapshot) => {
        const drivers: DriverProfile[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as DriverProfile;
          if (data && data.id) {
            drivers.push(data);
          }
        });
        callback(drivers);
      },
      (err) => {
        console.warn('Drivers live subscription warning:', err);
      }
    );
  } catch {
    return () => {};
  }
}

const AFROS_SETTINGS_COLLECTION = 'afros_store_settings';

/**
 * Retrieve Afro's Hillcrest store/delivery settings from Firestore
 */
export async function getAfrosStoreSettingsFromFirestore(): Promise<{ deliveryEnabled?: boolean; reason?: string } | null> {
  if (!db) return null;
  try {
    const docRef = doc(db, AFROS_SETTINGS_COLLECTION, 'store');
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as { deliveryEnabled?: boolean; reason?: string };
    }
  } catch (err) {
    console.warn('Error fetching Afro\'s store settings from Firestore:', err);
  }
  return null;
}

/**
 * Save Afro's Hillcrest store/delivery settings to Firestore
 */
export async function saveAfrosStoreSettingsToFirestore(settings: {
  deliveryEnabled: boolean;
  reason?: string;
}): Promise<void> {
  if (!db) return;
  try {
    const docRef = doc(db, AFROS_SETTINGS_COLLECTION, 'store');
    await setDoc(
      docRef,
      sanitizeForFirestore({
        ...settings,
        updatedAt: Date.now(),
      }),
      { merge: true }
    );
  } catch (err) {
    console.warn('Error saving Afro\'s store settings to Firestore:', err);
  }
}

/**
 * Subscribe to real-time Afro's Hillcrest store/delivery settings updates
 */
export function subscribeToAfrosStoreSettings(
  callback: (settings: { deliveryEnabled?: boolean; reason?: string }) => void
): () => void {
  if (!db) return () => {};
  try {
    const docRef = doc(db, AFROS_SETTINGS_COLLECTION, 'store');
    return onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          callback(docSnap.data() as { deliveryEnabled?: boolean; reason?: string });
        }
      },
      (err) => {
        console.warn('Afro\'s store settings subscription error:', err);
      }
    );
  } catch {
    return () => {};
  }
}

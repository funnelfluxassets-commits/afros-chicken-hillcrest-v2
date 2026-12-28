import { jsPDF } from 'jspdf';
import { DriverProfile, LiveOrder } from '../types';
import { getSafeOrderDate, getOrderDateString, getLocalTodayDateString, isTestOrder } from './orderService';
import {
  saveDriverToFirestore,
  getDriversFromFirestore,
  updateDriverPresenceInFirestore,
  subscribeToDriversFromFirestore,
} from './firebase';

export type DriverVehicleType = 'motorcycle' | 'light_vehicle' | 'car';

export { getSafeOrderDate };

const DRIVERS_STORAGE_KEY = 'afros_registered_drivers';
const ACTIVE_DRIVER_KEY = 'afros_active_driver_profile';
const ONBOARDING_PIN_KEY = 'afros_onboarding_pin';

// Default onboarding access PIN: 2026
export const DEFAULT_ONBOARDING_PIN = '2026';

// Default Registered Drivers for Afro's Chicken Hillcrest
export const DEFAULT_DRIVERS: DriverProfile[] = [
  {
    id: 'DRV-01',
    driverNumber: 1,
    name: 'Magwaza',
    phone: 'Pending Tomorrow',
    pin: '1001',
    vehicleType: 'motorcycle',
    vehicleDetails: 'Pending Tomorrow',
    vehicleReg: 'Pending',
    licenceCode: 'Code A / A1 (Motorcycle)',
    bankName: 'Pending Tomorrow',
    accountNumber: 'Pending Tomorrow',
    accountHolder: 'Magwaza',
    branchCode: '470010',
    idOrPassportNumber: 'Pending Tomorrow',
    residentialAddress: 'Hillcrest / Greater Durban',
    active: true,
    onboardingCompleted: false,
  },
  {
    id: 'DRV-02',
    driverNumber: 2,
    name: 'Sizwe',
    phone: 'Pending Tomorrow',
    pin: '1002',
    vehicleType: 'motorcycle',
    vehicleDetails: 'Pending Tomorrow',
    vehicleReg: 'Pending',
    licenceCode: 'Code A / A1 (Motorcycle)',
    bankName: 'Pending Tomorrow',
    accountNumber: 'Pending Tomorrow',
    accountHolder: 'Sizwe',
    branchCode: '470010',
    idOrPassportNumber: 'Pending Tomorrow',
    residentialAddress: 'Hillcrest / Greater Durban',
    active: true,
    onboardingCompleted: false,
  },
  {
    id: 'DRV-03',
    driverNumber: 3,
    name: 'Londi',
    phone: 'Pending Tomorrow',
    pin: '1003',
    vehicleType: 'motorcycle',
    vehicleDetails: 'Pending Tomorrow',
    vehicleReg: 'Pending',
    licenceCode: 'Code A / A1 (Motorcycle)',
    bankName: 'Pending Tomorrow',
    accountNumber: 'Pending Tomorrow',
    accountHolder: 'Londi',
    branchCode: '470010',
    idOrPassportNumber: 'Pending Tomorrow',
    residentialAddress: 'Hillcrest / Greater Durban',
    active: true,
    onboardingCompleted: false,
  },
  {
    id: 'DRV-04',
    driverNumber: 4,
    name: 'Nonto (Stand-By Driver)',
    phone: '062 623 8449',
    pin: '1004',
    vehicleType: 'light_vehicle',
    vehicleDetails: 'Red Haval',
    vehicleReg: 'Pending Reg',
    licenceCode: 'Code 8 / Code B (Light Vehicle)',
    bankName: 'Not Required (Stand-By Driver)',
    accountNumber: 'Not Required',
    accountHolder: 'Nonto',
    branchCode: 'Not Required',
    idOrPassportNumber: 'Verified Onboarding',
    residentialAddress: 'Hillcrest / Greater Durban',
    active: true,
    onboardingCompleted: true,
    signedAgreementDate: '2026-11-06',
  },
];

/**
 * Get formatted driver display name (e.g. 'Driver - Magwaza (David)')
 */
export function getDriverDisplayName(driver: DriverProfile): string {
  if (driver.id === 'DRV-01' || driver.driverNumber === 1 || driver.name?.toLowerCase().includes('magwaza')) {
    return 'Driver - Magwaza (David)';
  }
  if (driver.id === 'DRV-04' || driver.driverNumber === 4 || driver.name?.toLowerCase().includes('nonto')) {
    return 'Driver - Nonto (Stand-By)';
  }
  if (driver.name) {
    const rawName = driver.name.trim();
    const parts = rawName.split(/\s+/);
    const firstName = parts[0].toLowerCase() === 'driver' && parts[1] ? parts.slice(1).join(' ') : parts[0];
    return `Driver - ${firstName}`;
  }
  return `Driver #${driver.driverNumber}`;
}

export interface DriverVehicleDisplayInfo {
  driverId: string;
  driverName: string;
  vehicleType: DriverVehicleType;
  vehicleDetails: string;
  vehicleReg: string;
  phone: string;
}

/**
 * Look up a driver's vehicle type & registration from an order's driverId/driverName
 */
export function getDriverVehicleInfo(
  driverId?: string,
  driverName?: string
): DriverVehicleDisplayInfo {
  const all = getRegisteredDrivers();

  let matched: DriverProfile | undefined;
  if (driverId) {
    matched = all.find((d) => d.id === driverId);
  }
  if (!matched && driverName) {
    const clean = driverName.toLowerCase();
    matched = all.find(
      (d) =>
        d.name.toLowerCase().includes(clean) ||
        clean.includes(d.name.split(' ')[0].toLowerCase()) ||
        (d.driverNumber && clean.includes(`#${d.driverNumber}`))
    );
  }

  if (matched) {
    const isCar =
      matched.vehicleType === 'light_vehicle' ||
      matched.vehicleType === 'car' ||
      matched.vehicleDetails.toLowerCase().includes('i10') ||
      matched.vehicleDetails.toLowerCase().includes('suzuki') ||
      matched.vehicleDetails.toLowerCase().includes('dzire');

    return {
      driverId: matched.id,
      driverName: getDriverDisplayName(matched),
      vehicleType: isCar ? 'light_vehicle' : 'motorcycle',
      vehicleDetails: matched.vehicleDetails,
      vehicleReg: matched.vehicleReg,
      phone: matched.phone,
    };
  }

  return {
    driverId: driverId || 'DRV-01',
    driverName: driverName || 'Driver - Magwaza',
    vehicleType: 'motorcycle',
    vehicleDetails: 'Delivery Motorbike',
    vehicleReg: 'On File',
    phone: '078 905 7975',
  };
}

/**
 * Get the delivery fee based on the customer's selected Hillcrest / Upper Highway suburb
 * Zone 1 (0-3 km): R39.00
 * Zone 2 (3-6 km): R45.00
 * Zone 3 (6-9 km): R65.00
 */
export function getDeliveryFeeForSuburb(suburb?: string): number {
  if (!suburb) return 39;
  const s = suburb.toLowerCase().trim();

  // Zone 3 (6–9 km): R65.00 (Waterfall, Shongweni, Kloof, Forest Hills, Crestholme, Crestview, Botha's Hill Village, Summerveld)
  if (
    s.includes('waterfall') ||
    s.includes('shongweni') ||
    s.includes('kloof') ||
    s.includes('forest hills') ||
    s.includes('crestholme') ||
    s.includes('crestview') ||
    s.includes('summerveld') ||
    s.includes('village')
  ) {
    return 65;
  }

  // Zone 2 (3–6 km): R45.00 (Kearsney, Gillitts, Winston Park, Everton, Assagay Upper, Botha's Hill Lower)
  if (
    s.includes('kearsney') ||
    s.includes('gillitts') ||
    s.includes('winston') ||
    s.includes('everton') ||
    s.includes('botha') ||
    (s.includes('assagay') && s.includes('upper'))
  ) {
    return 45;
  }

  // Zone 1 (0–3 km): R39.00 (Hillcrest CBD, Hilldene, Plantations, St Helier, Emberton, Assagay Lower)
  return 39;
}

/**
 * Calculate driver's net commission from a delivery fee
 * (Zone 1 R39 -> R30 flat [and legacy R35 -> R30]; Zone 2 R45 -> R36 [80%], Zone 3 R65 -> R52 [80%])
 */
export function getDriverCommissionForDelivery(deliveryFee: number = 39): number {
  if (deliveryFee <= 0) return 0;
  if (deliveryFee === 39 || deliveryFee === 35) return 30;
  return Math.round(deliveryFee * 0.8 * 100) / 100;
}

/**
 * Retrieve all registered drivers from localStorage or seed defaults
 */
export function getRegisteredDrivers(): DriverProfile[] {
  if (typeof window === 'undefined') return DEFAULT_DRIVERS;
  try {
    const raw = localStorage.getItem(DRIVERS_STORAGE_KEY);
    if (raw) {
      const parsed: DriverProfile[] = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const merged = [...parsed];
        for (const def of DEFAULT_DRIVERS) {
          const existingIdx = merged.findIndex((d) => d.id === def.id);
          if (existingIdx === -1) {
            merged.push(def);
          }
        }
        return merged;
      }
    }
  } catch (err) {
    console.warn('Could not load registered drivers:', err);
  }
  try {
    localStorage.setItem(DRIVERS_STORAGE_KEY, JSON.stringify(DEFAULT_DRIVERS));
  } catch {}
  return DEFAULT_DRIVERS;
}

export function getActiveDrivers(): DriverProfile[] {
  return getRegisteredDrivers().filter((d) => d.active !== false);
}

/**
 * Save updated drivers list to localStorage and sync to cloud
 */
export function saveRegisteredDrivers(drivers: DriverProfile[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(DRIVERS_STORAGE_KEY, JSON.stringify(drivers));
    drivers.forEach((d) => saveDriverToFirestore(d));
  } catch (err) {
    console.error('Failed to save drivers:', err);
  }
}

/**
 * Sync drivers from Firestore so new onboarding or PIN updates propagate across devices
 */
export async function syncDriversFromCloud(): Promise<DriverProfile[]> {
  const localDrivers = getRegisteredDrivers();
  try {
    const cloudDrivers = await getDriversFromFirestore();
    if (cloudDrivers.length > 0) {
      const mergedMap = new Map<string, DriverProfile>();
      localDrivers.forEach((d) => mergedMap.set(d.id, d));

      cloudDrivers.forEach((cd) => {
        const existing = mergedMap.get(cd.id);
        if (!existing) {
          mergedMap.set(cd.id, cd);
        } else {
          const cloudUpdatedAt = (cd as any).updatedAt || 0;
          const localUpdatedAt = (existing as any).updatedAt || 0;
          if (cloudUpdatedAt >= localUpdatedAt) {
            mergedMap.set(cd.id, { ...existing, ...cd });
          }
        }
      });

      const cloudIds = new Set(cloudDrivers.map((cd) => cd.id));
      for (const def of DEFAULT_DRIVERS) {
        if (!cloudIds.has(def.id)) {
          saveDriverToFirestore(def).catch(() => {});
        }
      }

      const merged = Array.from(mergedMap.values()).sort((a, b) => a.driverNumber - b.driverNumber);
      if (typeof window !== 'undefined') {
        localStorage.setItem(DRIVERS_STORAGE_KEY, JSON.stringify(merged));
      }
      return merged;
    } else {
      localDrivers.forEach((d) => saveDriverToFirestore(d));
    }
  } catch (err) {
    console.warn('Driver cloud sync warning:', err);
  }
  return localDrivers;
}

export const DRIVER_HEARTBEAT_TIMEOUT_MS = 3 * 60 * 1000; // 3 minutes

export interface DriverLiveStatusInfo {
  state: 'online' | 'unavailable' | 'offline';
  label: string;
  sublabel: string;
}

function formatClockHHMM(epochMs: number): string {
  try {
    return new Date(epochMs).toLocaleTimeString('en-ZA', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return '';
  }
}

function isSameLocalDay(epochMs: number, nowMs: number): boolean {
  const a = new Date(epochMs);
  const b = new Date(nowMs);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Compute live driver status from Firestore presence + heartbeat:
 * - 'unavailable': Driver manually switched themselves to Unavailable
 * - 'online': App open & heartbeat received within last 3 minutes
 * - 'offline': App closed or not opened yet today
 */
export function getDriverLiveStatus(
  driver: DriverProfile,
  nowMs: number = Date.now()
): DriverLiveStatusInfo {
  const lastBeat = driver.lastHeartbeatAt || 0;
  const statusChangedAt = driver.availabilityUpdatedAt || lastBeat;

  if (driver.availabilityStatus === 'unavailable') {
    const sublabel =
      statusChangedAt && isSameLocalDay(statusChangedAt, nowMs)
        ? `Paused ${formatClockHHMM(statusChangedAt)}`
        : 'Paused';
    return { state: 'unavailable', label: 'Unavailable', sublabel };
  }

  if (lastBeat > 0 && nowMs - lastBeat <= DRIVER_HEARTBEAT_TIMEOUT_MS) {
    return { state: 'online', label: 'Online', sublabel: 'Live now' };
  }

  if (lastBeat > 0 && isSameLocalDay(lastBeat, nowMs)) {
    return { state: 'offline', label: 'Offline', sublabel: `Last seen ${formatClockHHMM(lastBeat)}` };
  }

  return { state: 'offline', label: 'Offline', sublabel: 'Not opened today' };
}

/**
 * Update a driver's Online / Unavailable availability and persist to localStorage + Firestore
 */
export async function setDriverAvailability(
  driverId: string,
  status: 'online' | 'unavailable',
  touchStatusTimestamp = true
): Promise<void> {
  if (!driverId) return;
  const now = Date.now();
  try {
    const all = getRegisteredDrivers();
    const updated = all.map((d) =>
      d.id === driverId
        ? {
            ...d,
            availabilityStatus: status,
            lastHeartbeatAt: now,
            ...(touchStatusTimestamp ? { availabilityUpdatedAt: now } : {}),
            updatedAt: now,
          }
        : d
    );
    if (typeof window !== 'undefined') {
      localStorage.setItem(DRIVERS_STORAGE_KEY, JSON.stringify(updated));
    }
  } catch {}
  await updateDriverPresenceInFirestore(driverId, status, touchStatusTimestamp);
}

/**
 * Real-time subscription to live driver roster & availability (used by Admin & Kitchen)
 */
export function subscribeToLiveDrivers(
  callback: (drivers: DriverProfile[]) => void
): () => void {
  // Emit current local roster immediately
  try {
    callback(getRegisteredDrivers());
  } catch {}

  return subscribeToDriversFromFirestore((cloudDrivers) => {
    const localDrivers = getRegisteredDrivers();
    const mergedMap = new Map<string, DriverProfile>();
    localDrivers.forEach((d) => mergedMap.set(d.id, d));

    cloudDrivers.forEach((cd) => {
      const existing = mergedMap.get(cd.id);
      if (!existing) {
        mergedMap.set(cd.id, cd);
      } else {
        mergedMap.set(cd.id, { ...existing, ...cd });
      }
    });

    const merged = Array.from(mergedMap.values()).sort((a, b) => a.driverNumber - b.driverNumber);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(DRIVERS_STORAGE_KEY, JSON.stringify(merged));
      } catch {}
    }
    callback(merged);
  });
}

export function getDriverById(driverId: string): DriverProfile | null {
  const drivers = getRegisteredDrivers();
  return drivers.find((d) => d.id === driverId) || null;
}

/**
 * Authenticate driver by PIN or driver number (only allows active on-duty drivers)
 */
export function authenticateDriver(pinOrNum: string): DriverProfile | null {
  const clean = pinOrNum.trim();
  const drivers = getActiveDrivers();
  return drivers.find((d) => d.pin === clean || String(d.driverNumber) === clean) || null;
}

/**
 * Active driver logged in on this device
 */
export function getActiveDriverSession(): DriverProfile {
  const all = getRegisteredDrivers();
  const activeOnly = all.filter((d) => d.active !== false);
  const fallback = activeOnly[0] || DEFAULT_DRIVERS[0];

  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(ACTIVE_DRIVER_KEY);
    if (raw) {
      const parsed: DriverProfile = JSON.parse(raw);
      const existing = getDriverById(parsed.id);
      if (existing && existing.active !== false) {
        return existing;
      }
    }
  } catch {}

  try {
    localStorage.setItem(ACTIVE_DRIVER_KEY, JSON.stringify(fallback));
  } catch {}
  return fallback;
}

export function setActiveDriverSession(driver: DriverProfile): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ACTIVE_DRIVER_KEY, JSON.stringify(driver));
  } catch (err) {
    console.error('Failed to set active driver session:', err);
  }
}

/**
 * Update a driver's personal 4-digit login PIN (saves locally & syncs to cloud)
 */
export function updateDriverPin(driverId: string, newPin: string): boolean {
  const cleanPin = newPin.trim();
  if (!cleanPin || cleanPin.length < 4) return false;

  const drivers = getRegisteredDrivers();
  const driver = drivers.find((d) => d.id === driverId);
  if (!driver) return false;

  driver.pin = cleanPin;
  (driver as any).updatedAt = Date.now();
  try {
    localStorage.setItem(DRIVERS_STORAGE_KEY, JSON.stringify(drivers));
  } catch {}

  try {
    const active = getActiveDriverSession();
    if (active.id === driverId) {
      active.pin = cleanPin;
      localStorage.setItem(ACTIVE_DRIVER_KEY, JSON.stringify(active));
    }
  } catch {}

  saveDriverToFirestore(driver);
  return true;
}

/**
 * Onboarding PIN verification (2026 or Master Admin 6803)
 */
export function verifyOnboardingPin(inputPin: string): boolean {
  const clean = inputPin.trim();
  const configured = (typeof window !== 'undefined' && localStorage.getItem(ONBOARDING_PIN_KEY)) || DEFAULT_ONBOARDING_PIN;
  return clean === configured || clean === '2026' || clean === '6803';
}

/**
 * Register or update driver from Onboarding form
 */
export function registerDriverOnboarding(
  data: Omit<DriverProfile, 'id' | 'driverNumber' | 'active'> & { preferredDriverNumber?: number }
): DriverProfile {
  const drivers = getRegisteredDrivers();

  const existingIdx = drivers.findIndex(
    (d) =>
      (data.preferredDriverNumber && d.driverNumber === data.preferredDriverNumber) ||
      (data.phone && data.phone !== 'Pending Tomorrow' && d.phone === data.phone) ||
      (data.idOrPassportNumber && data.idOrPassportNumber !== 'Pending Tomorrow' && d.idOrPassportNumber === data.idOrPassportNumber)
  );

  const targetNumber = data.preferredDriverNumber || (existingIdx >= 0 ? drivers[existingIdx].driverNumber : drivers.length + 1);
  const driverId = existingIdx >= 0 ? drivers[existingIdx].id : `DRV-${String(targetNumber).padStart(2, '0')}`;

  const updatedProfile: DriverProfile = {
    id: driverId,
    driverNumber: targetNumber,
    name: data.name,
    phone: data.phone,
    pin: data.pin || (existingIdx >= 0 ? drivers[existingIdx].pin : `100${targetNumber}`),
    idOrPassportNumber: data.idOrPassportNumber,
    residentialAddress: data.residentialAddress,
    vehicleType: data.vehicleType,
    vehicleDetails: data.vehicleDetails,
    vehicleReg: data.vehicleReg,
    licenceCode: data.licenceCode,
    licenceNumber: data.licenceNumber,
    bankName: data.bankName,
    accountNumber: data.accountNumber,
    accountHolder: data.accountHolder,
    branchCode: data.branchCode,
    active: true,
    onboardingCompleted: true,
    signedAgreementDate: new Date().toISOString().split('T')[0],
  };
  (updatedProfile as any).updatedAt = Date.now();

  if (existingIdx >= 0) {
    drivers[existingIdx] = updatedProfile;
  } else {
    drivers.push(updatedProfile);
  }

  saveRegisteredDrivers(drivers);
  setActiveDriverSession(updatedProfile);
  return updatedProfile;
}

// ----------------------------------------------------------------------
// DRIVER STATISTICS: DAY, WEEK (MON–SAT), MONTH
// ----------------------------------------------------------------------

export interface DriverStatsBucket {
  deliveriesCount: number;
  baseFees: number;
  tips: number;
  totalEarnings: number;
}

export interface DriverCompleteMetrics {
  driver: DriverProfile;
  today: DriverStatsBucket;
  thisWeek: DriverStatsBucket;
  thisMonth: DriverStatsBucket;
  allTime: DriverStatsBucket;
  trips: LiveOrder[];
}

function isDateInCurrentMonToSatWeek(targetDate: Date): boolean {
  if (isNaN(targetDate.getTime())) return false;
  const now = new Date();
  const dayOfWeek = now.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);
  monday.setHours(0, 0, 0, 0);

  const saturday = new Date(monday);
  saturday.setDate(monday.getDate() + 5);
  saturday.setHours(23, 59, 59, 999);

  return targetDate >= monday && targetDate <= saturday;
}

export function calculateDriverMetrics(driverId: string, orders: LiveOrder[]): DriverCompleteMetrics {
  const driver = getDriverById(driverId) || DEFAULT_DRIVERS[0];
  const now = new Date();
  const todayStr = getLocalTodayDateString();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const driverOrders = orders.filter((o) => {
    if (!o || isTestOrder(o)) return false;
    if (o.orderMode !== 'delivery') return false;
    if (o.driverId && o.driverId === driverId) return true;
    if (
      o.driverName &&
      (o.driverName === driver.name ||
        o.driverName === `Driver ${driver.driverNumber}` ||
        o.driverName.toLowerCase().includes(driver.name.split(' ')[0].toLowerCase()))
    ) {
      return true;
    }
    return false;
  });

  const initBucket = (): DriverStatsBucket => ({
    deliveriesCount: 0,
    baseFees: 0,
    tips: 0,
    totalEarnings: 0,
  });

  const today = initBucket();
  const thisWeek = initBucket();
  const thisMonth = initBucket();
  const allTime = initBucket();

  driverOrders.forEach((o) => {
    const orderDate = getSafeOrderDate(o);
    const orderDateStr = getOrderDateString(o);

    const baseFee = getDriverCommissionForDelivery(typeof o.deliveryFee === 'number' && o.deliveryFee > 0 ? o.deliveryFee : 39);
    const tip = typeof o.tip === 'number' ? o.tip : 0;
    const earning = baseFee + tip;

    allTime.deliveriesCount += 1;
    allTime.baseFees += baseFee;
    allTime.tips += tip;
    allTime.totalEarnings += earning;

    if (orderDateStr === todayStr) {
      today.deliveriesCount += 1;
      today.baseFees += baseFee;
      today.tips += tip;
      today.totalEarnings += earning;
    }

    if (isDateInCurrentMonToSatWeek(orderDate)) {
      thisWeek.deliveriesCount += 1;
      thisWeek.baseFees += baseFee;
      thisWeek.tips += tip;
      thisWeek.totalEarnings += earning;
    }

    if (!isNaN(orderDate.getTime()) && orderDate.getMonth() === currentMonth && orderDate.getFullYear() === currentYear) {
      thisMonth.deliveriesCount += 1;
      thisMonth.baseFees += baseFee;
      thisMonth.tips += tip;
      thisMonth.totalEarnings += earning;
    }
  });

  return {
    driver,
    today,
    thisWeek,
    thisMonth,
    allTime,
    trips: driverOrders,
  };
}

// ----------------------------------------------------------------------
// AGREEMENT PDF GENERATOR FOR AFRO'S CHICKEN SHOP - HILLCREST
// ----------------------------------------------------------------------

export function downloadCompletedAgreementPdf(driver: DriverProfile): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 14;

  function drawHeaderSmall() {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(140, 140, 140);
    doc.text("AFRO'S CHICKEN SHOP (HILLCREST) — INDEPENDENT CONTRACTOR DELIVERY AGREEMENT", margin, 10);
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.2);
    doc.line(margin, 11.5, pageWidth - margin, 11.5);
  }

  function checkPageBreak(requiredSpace = 20) {
    if (y + requiredSpace > pageHeight - 16) {
      doc.addPage();
      y = 16;
      drawHeaderSmall();
    }
  }

  // Cover / Header Banner (Page 1) — Afro's Black & Yellow
  doc.setFillColor(18, 18, 24);
  doc.rect(margin, y, contentWidth, 24, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text("AFRO'S CHICKEN SHOP — HILLCREST", margin + 6, y + 9);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 209, 0); // Afro's Yellow
  doc.text('INDEPENDENT CONTRACTOR DELIVERY SERVICE AGREEMENT', margin + 6, y + 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(195, 195, 205);
  doc.text('Shop 5, The Junction, 5 Inanda Rd, Hillcrest | Tel: +27 78 905 7975 | afroschicken-hillcrest.co.za', margin + 6, y + 21);

  y += 30;

  // Subtitle
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 30, 30);
  doc.text(`CONTRACT REFERENCE: AFROS-DRV-${String(driver.driverNumber).padStart(2, '0')}-2026`, margin, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 100, 100);
  doc.text('Governed under the laws of the Republic of South Africa', pageWidth - margin, y, { align: 'right' });

  y += 4;
  doc.setDrawColor(210, 210, 210);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // Intro text
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(40, 40, 40);
  const intro = doc.splitTextToSize(
    `This Independent Contractor Agreement ("Agreement") is officially entered into by Afro's Chicken Shop – Hillcrest ("The Restaurant") and ${driver.name} ("Contractor / Driver #${driver.driverNumber}") for on-demand customer food delivery services.`,
    contentWidth
  );
  doc.text(intro, margin, y);
  y += intro.length * 4.2 + 2;

  // 1. PARTIES DETAILS BOX
  doc.setFillColor(248, 249, 250);
  doc.setDrawColor(220, 224, 230);
  doc.roundedRect(margin, y, contentWidth, 54, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(20, 20, 20);
  doc.text(`1. CONTRACTOR & VEHICLE PARTICULARS (DRIVER #${driver.driverNumber})`, margin + 4, y + 6);

  const leftColX = margin + 4;
  const midColX = margin + contentWidth / 2 + 2;
  let fieldY = y + 13;

  const leftFields = [
    { label: 'Full Legal Name:', value: driver.name || 'Not provided' },
    { label: 'SA ID / Passport:', value: driver.idOrPassportNumber || 'Pending Verification' },
    { label: 'Mobile / WhatsApp:', value: driver.phone || 'Not provided' },
    { label: 'Residential Address:', value: driver.residentialAddress || 'Hillcrest / Greater Durban' },
  ];

  const rightFields = [
    { label: 'Vehicle Details:', value: `${driver.vehicleDetails || 'Motorcycle'} (${driver.vehicleReg || 'Pending'})` },
    { label: 'Licence Code:', value: driver.licenceCode || 'Code A / A1 (Motorcycle)' },
    { label: 'Bank Name & Acc:', value: `${driver.bankName || 'Pending'} • ${driver.accountNumber || 'Pending'}` },
    { label: 'Holder & Branch:', value: `${driver.accountHolder || driver.name} (Code: ${driver.branchCode || '470010'})` },
  ];

  for (let i = 0; i < leftFields.length; i++) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(70, 70, 80);
    doc.text(leftFields[i].label, leftColX, fieldY);
    doc.setTextColor(180, 115, 0);
    doc.text(leftFields[i].value, leftColX + 38, fieldY);

    doc.setTextColor(70, 70, 80);
    doc.text(rightFields[i].label, midColX, fieldY);
    doc.setTextColor(180, 115, 0);
    doc.text(rightFields[i].value, midColX + 38, fieldY);

    fieldY += 9.5;
  }

  y += 59;

  function addSectionHeader(title: string) {
    checkPageBreak(18);
    doc.setFillColor(242, 244, 247);
    doc.rect(margin, y, contentWidth, 6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(20, 20, 30);
    doc.text(title, margin + 3, y + 4.3);
    y += 9;
  }

  function addParagraph(text: string, spaceAfter = 3) {
    const lines = doc.splitTextToSize(text, contentWidth);
    checkPageBreak(lines.length * 3.8 + spaceAfter);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(45, 45, 50);
    doc.text(lines, margin, y);
    y += lines.length * 3.8 + spaceAfter;
  }

  // Section 2: Status
  addSectionHeader('2. STATUS AS INDEPENDENT CONTRACTOR');
  addParagraph("2.1. The Driver is engaged strictly as an Independent Contractor and not as an employee, agent, or representative of Afro's Chicken Shop (Hillcrest).");
  addParagraph('2.2. The Driver acknowledges there is no entitlement to basic employment benefits (including sick leave, annual leave, overtime, UIF, or severance). The Driver operates autonomously and is solely responsible for declaring income tax to the South African Revenue Service (SARS).');

  // Section 3: Requirements
  addSectionHeader('3. VEHICLE, FUEL, PHONE & EQUIPMENT REQUIREMENTS');
  addParagraph('3.1. Vehicle & Maintenance: The Driver provides their own motorcycle, scooter, or light vehicle at their own expense. All fuel, tyre repairs, servicing, and roadworthiness compliance are the Driver’s sole responsibility.');
  addParagraph('3.2. Smartphone & GPS: The Driver must possess a working smartphone with active cellular data capable of running WhatsApp and navigation apps (Google Maps or Waze) to reach customer locations without delay.');
  addParagraph('3.3. Thermal Delivery Box/Bag: Food orders must always be transported in a clean, insulated thermal bag/box to preserve food temperature, hygiene, and presentation.');

  // Section 4: Remuneration Table
  checkPageBreak(50);
  addSectionHeader('4. REMUNERATION: ZONE-BASED DELIVERY RATES (80% COMMISSION) & TIPS');
  addParagraph("4.1. Per-Trip Remuneration (80% Driver Commission): For every successfully completed delivery, Afro's Chicken Shop (Hillcrest) will pay the Driver an 80% commission based on the customer zone delivery fee determined by distance from Shop 5, The Junction (5 Inanda Rd, Hillcrest):");

  y += 1;
  const colWidths = [34, 22, 20, 28, contentWidth - 104];
  const tableX = margin;

  doc.setFillColor(20, 20, 26);
  doc.rect(tableX, y, contentWidth, 6.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(255, 209, 0);
  doc.text('ZONE & DISTANCE', tableX + 2, y + 4.5);
  doc.text('RADIUS', tableX + colWidths[0] + 2, y + 4.5);
  doc.text('ZONE FEE', tableX + colWidths[0] + colWidths[1] + 2, y + 4.5);
  doc.text('DRIVER (80%)', tableX + colWidths[0] + colWidths[1] + colWidths[2] + 2, y + 4.5);
  doc.text('KEY SUBURBS / AREAS COVERED', tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 2, y + 4.5);
  y += 6.5;

  const zoneData = [
    ['Zone 1: Local Drop', '0–3 km', 'R39.00', 'R30.00', 'Hillcrest CBD, Hilldene, Plantations, St Helier, Emberton'],
    ['Zone 2: Mid-Range', '3–6 km', 'R45.00', 'R36.00 (80%)', "Kearsney, Gillitts, Winston Park, Everton, Botha's Hill (Lower)"],
    ['Zone 3: Outer Ring', '6–9 km', 'R65.00', 'R52.00 (80%)', 'Waterfall, Shongweni, Kloof, Forest Hills, Crestholme, Summerveld'],
  ];

  zoneData.forEach((row, idx) => {
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.rect(tableX, y, contentWidth, 6.5, 'F');
    doc.setDrawColor(225, 225, 230);
    doc.setLineWidth(0.2);
    doc.rect(tableX, y, contentWidth, 6.5, 'D');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.1);
    doc.setTextColor(20, 20, 20);
    doc.text(row[0], tableX + 2, y + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    doc.text(row[1], tableX + colWidths[0] + 2, y + 4.5);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(70, 70, 70);
    doc.text(row[2], tableX + colWidths[0] + colWidths[1] + 2, y + 4.5);

    doc.setTextColor(180, 115, 0);
    doc.text(row[3], tableX + colWidths[0] + colWidths[1] + colWidths[2] + 2, y + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    doc.text(row[4], tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 2, y + 4.5);

    y += 6.5;
  });

  y += 3;
  addParagraph('4.2. 100% Customer Tips: The Driver retains 100% of all customer tips. Digital tips received via the website payment gateway (Cards / Instant EFT) are recorded in full and remitted to the Driver without any platform deduction.');

  // Section 5: Payment Schedule
  addSectionHeader('5. PAYMENT SCHEDULE & BANK SETTLEMENT CYCLE');
  addParagraph('5.1. Billing Period: Weekly calculation runs from Monday 00:00 to Saturday 23:59.');
  addParagraph("5.2. Admin Reconciliation: Every Monday morning, restaurant management reconciles total trips, zone fees, and tips via the Afro's Chicken Hillcrest Admin Portal order logs.");
  addParagraph('5.3. Payout Day: Payouts are transferred via Electronic Funds Transfer (EFT) directly into the Driver’s linked South African commercial bank account (Capitec, FNB, Standard Bank, Nedbank, etc.) every Monday by 12:00 PM.');
  addParagraph('5.4. Trip Statement: A detailed digital trip statement reflecting completed order numbers, trip rates, and customer tips will be shared with the Driver via WhatsApp alongside payment confirmation.');

  // Section 6: COD
  addSectionHeader('6. CASH-ON-DELIVERY (COD) COLLECTION & REMITTANCE');
  addParagraph('6.1. For COD orders, the Driver is strictly required to collect full payment from the customer before releasing the food package.');
  addParagraph('6.2. 100% of food cash must be remitted to the restaurant manager/cashier immediately upon return to the store.');
  addParagraph('6.3. Under no circumstances may food collections be withheld or carried over to another day. Failure to remit collections constitutes immediate grounds for termination and civil recovery.');

  // Section 7: Hygiene & Conduct
  addSectionHeader('7. STANDARDS OF HYGIENE, CONDUCT & SAFETY');
  addParagraph('7.1. Packaging Integrity: Food bags must remain upright, stapled/sealed, and handled with care to prevent beverage spills or sauce leakage.');
  addParagraph("7.2. Professionalism: The Driver represents Afro's Chicken Shop (Hillcrest) to customers and must maintain clean dress, courteous speech, and respectful behaviour.");
  addParagraph('7.3. Zero Tolerance Policy: Consumption of alcohol, narcotics, reckless driving, food tampering, or customer harassment results in instant termination.');

  // Section 8: Legal
  addSectionHeader('8. LICENCING, INSURANCE & INDEMNIFICATION');
  addParagraph('8.1. Valid Licencing: The Driver warrants holding a valid South African Driver’s Licence with appropriate code (Light Vehicle Code 8 / Code B, or Motorcycle Code A / A1) and current vehicle roadworthy disc.');
  addParagraph("8.2. Risk & Insurance: Afro's Chicken Shop (Hillcrest) does not provide vehicle insurance, third-party liability cover, medical aid, or personal accident insurance. The Driver operates their vehicle at their own sole risk.");
  addParagraph('8.3. Traffic Fines: The Driver is exclusively responsible for all road traffic fines, speeding citations, parking tickets, and tolls incurred during deliveries.');

  // Section 9: Termination
  addSectionHeader('9. DURATION & TERMINATION');
  addParagraph('9.1. This Agreement is ongoing on a month-to-month basis and may be terminated by either party giving seven (7) calendar days’ written notice (including via WhatsApp).');
  addParagraph("9.2. Afro's Chicken Shop (Hillcrest) reserves the right to terminate immediately without notice in cases of theft, fraud, violence, intoxication, or severe customer endangerment.");

  // Section 10: Signatures
  checkPageBreak(42);
  addSectionHeader('10. EXECUTION & ACCEPTANCE');

  y += 2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(40, 40, 40);
  doc.text('By submitting this agreement online, both parties confirm their agreement to the terms, rates, and schedule detailed herein:', margin, y);
  y += 7;

  const signBoxWidth = (contentWidth - 6) / 2;
  const signBoxHeight = 34;

  // Restaurant box
  doc.setDrawColor(210, 215, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y, signBoxWidth, signBoxHeight, 2, 2, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(20, 20, 20);
  doc.text("FOR AFRO'S CHICKEN SHOP (STORE MANAGER)", margin + 3, y + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(80, 80, 80);
  doc.text("Authorized: Afro's Hillcrest Management", margin + 3, y + 13);
  doc.text('Status:     VERIFIED & ACTIVE FLEET', margin + 3, y + 20);
  doc.text(`Date:       ${driver.signedAgreementDate || new Date().toISOString().split('T')[0]}`, margin + 3, y + 27);

  // Driver box
  doc.roundedRect(margin + signBoxWidth + 6, y, signBoxWidth, signBoxHeight, 2, 2, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(20, 20, 20);
  doc.text(`FOR DRIVER #${driver.driverNumber} (CONTRACTOR)`, margin + signBoxWidth + 9, y + 5);

  doc.setTextColor(180, 115, 0);
  doc.setFontSize(7.5);
  doc.text(`Signed:     ${driver.name} (Online Digital Signature)`, margin + signBoxWidth + 9, y + 13);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(80, 80, 80);
  doc.text(`ID/Permit:  ${driver.idOrPassportNumber || 'Verified'}`, margin + signBoxWidth + 9, y + 20);
  doc.text(`Date:       ${driver.signedAgreementDate || new Date().toISOString().split('T')[0]}`, margin + signBoxWidth + 9, y + 27);

  // Footer on all pages
  const totalPages = typeof (doc as any).getNumberOfPages === 'function' ? (doc as any).getNumberOfPages() : doc.internal.pages.length - 1;
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(140, 140, 140);
    doc.text(
      `Afro's Chicken Shop (Hillcrest) • Confidential Independent Contractor Agreement • Driver #${driver.driverNumber}: ${driver.name} • Page ${p} of ${totalPages}`,
      pageWidth / 2,
      pageHeight - 6,
      { align: 'center' }
    );
  }

  doc.save(`AfrosChicken_Driver_Agreement_${driver.name.replace(/\s+/g, '_')}.pdf`);
}

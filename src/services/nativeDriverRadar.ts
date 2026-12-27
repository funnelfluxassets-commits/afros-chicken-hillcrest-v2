import { Capacitor, registerPlugin } from '@capacitor/core';

export interface DriverRadarStatus {
  running: boolean;
  notificationsEnabled: boolean;
  ignoringBatteryOptimizations: boolean;
  driverId: string;
  driverName: string;
  scheduledInSeconds?: number;
}

interface DriverRadarNativePlugin {
  startRadar(options: { driverId: string; driverName: string }): Promise<DriverRadarStatus>;
  stopRadar(): Promise<DriverRadarStatus>;
  getStatus(): Promise<DriverRadarStatus>;
  requestNotificationPermission(): Promise<DriverRadarStatus>;
  requestBatteryOptimizationBypass(): Promise<DriverRadarStatus>;
  openNotificationSettings(): Promise<DriverRadarStatus>;
  testPocketAlert(options?: { delaySeconds?: number }): Promise<DriverRadarStatus>;
}

const DriverRadar = registerPlugin<DriverRadarNativePlugin>('DriverRadar');

export const isNativeDriverApp = (): boolean => {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
};

export async function startNativeDriverRadar(driverId: string, driverName: string): Promise<DriverRadarStatus | null> {
  if (!isNativeDriverApp()) return null;
  try {
    return await DriverRadar.startRadar({ driverId, driverName });
  } catch (err) {
    console.warn('DriverRadar startRadar unavailable:', err);
    return null;
  }
}

export async function stopNativeDriverRadar(): Promise<DriverRadarStatus | null> {
  if (!isNativeDriverApp()) return null;
  try {
    return await DriverRadar.stopRadar();
  } catch (err) {
    console.warn('DriverRadar stopRadar unavailable:', err);
    return null;
  }
}

export async function getNativeDriverRadarStatus(): Promise<DriverRadarStatus | null> {
  if (!isNativeDriverApp()) return null;
  try {
    return await DriverRadar.getStatus();
  } catch {
    return null;
  }
}

export async function requestNativeNotificationPermission(): Promise<DriverRadarStatus | null> {
  if (!isNativeDriverApp()) return null;
  try {
    return await DriverRadar.requestNotificationPermission();
  } catch {
    return null;
  }
}

export async function requestNativeBatteryBypass(): Promise<DriverRadarStatus | null> {
  if (!isNativeDriverApp()) return null;
  try {
    return await DriverRadar.requestBatteryOptimizationBypass();
  } catch {
    return null;
  }
}

export async function openNativeAlertSoundSettings(): Promise<void> {
  if (!isNativeDriverApp()) return;
  try {
    await DriverRadar.openNotificationSettings();
  } catch {}
}

export async function triggerTestPocketAlert(delaySeconds = 5): Promise<DriverRadarStatus | null> {
  if (!isNativeDriverApp()) return null;
  try {
    return await DriverRadar.testPocketAlert({ delaySeconds });
  } catch {
    return null;
  }
}

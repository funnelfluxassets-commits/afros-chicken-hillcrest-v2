import { Capacitor } from '@capacitor/core';

declare const __APP_BUILD_ID__: string;

const RELOAD_GUARD_KEY = 'afros_reloaded_for_build';
const MIN_CHECK_INTERVAL_MS = 30_000; // Throttle wake-up checks to once every 30s
const BACKGROUND_INTERVAL_MS = 15 * 60 * 1000; // Also check every 15 mins for always-open tabs

let initialized = false;
let lastCheckAt = 0;
let pendingRemoteBuildId: string | null = null;

function isUserActivelyTyping(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function triggerCleanReload(remoteBuildId: string) {
  try {
    if (sessionStorage.getItem(RELOAD_GUARD_KEY) === remoteBuildId) {
      return; // Already attempted a reload for this build — prevent any loop
    }
    sessionStorage.setItem(RELOAD_GUARD_KEY, remoteBuildId);
  } catch {}
  window.location.reload();
}

export async function checkAppVersion(force = false): Promise<void> {
  if (typeof window === 'undefined') return;
  if (import.meta.env.DEV) return;
  if (Capacitor.isNativePlatform()) return;
  if (!/^https?:$/i.test(window.location.protocol)) return;

  const currentBuildId = typeof __APP_BUILD_ID__ === 'string' ? __APP_BUILD_ID__ : '';
  if (!currentBuildId) return;

  const now = Date.now();
  if (!force && now - lastCheckAt < MIN_CHECK_INTERVAL_MS) return;
  lastCheckAt = now;

  try {
    const resp = await fetch(`/version.json?t=${now}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!resp.ok) return;
    const contentType = resp.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return;

    const data = (await resp.json()) as { buildId?: string };
    const remoteBuildId = typeof data?.buildId === 'string' ? data.buildId.trim() : '';
    if (!remoteBuildId || remoteBuildId === currentBuildId) return;

    if (isUserActivelyTyping()) {
      pendingRemoteBuildId = remoteBuildId;
      return;
    }

    triggerCleanReload(remoteBuildId);
  } catch {
    // Offline or transient network blip — ignore silently
  }
}

/**
 * Automatically refreshes stale open browser tabs whenever a newer Cloudflare Pages
 * deployment goes live, so repeat customers never check out on an outdated menu or
 * old ticket-numbering code.
 */
export function initAutoVersionCheck(): void {
  if (initialized || typeof window === 'undefined') return;
  if (import.meta.env.DEV || Capacitor.isNativePlatform()) return;
  initialized = true;

  // Initial check shortly after startup (catches pages restored from browser cache)
  window.setTimeout(() => {
    void checkAppVersion(true);
  }, 1500);

  // Wake-up check when a customer switches back to an old open tab
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      if (pendingRemoteBuildId && !isUserActivelyTyping()) {
        triggerCleanReload(pendingRemoteBuildId);
        return;
      }
      void checkAppVersion(false);
    }
  });

  // Safari / mobile Chrome bfcache restore check
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      void checkAppVersion(true);
    }
  });

  window.addEventListener('focus', () => {
    if (pendingRemoteBuildId && !isUserActivelyTyping()) {
      triggerCleanReload(pendingRemoteBuildId);
      return;
    }
    void checkAppVersion(false);
  });

  // If a reload was deferred while typing, apply it as soon as focus leaves the form field
  document.addEventListener('focusout', () => {
    if (pendingRemoteBuildId) {
      window.setTimeout(() => {
        if (pendingRemoteBuildId && !isUserActivelyTyping()) {
          triggerCleanReload(pendingRemoteBuildId);
        }
      }, 250);
    }
  });

  // Gentle periodic check for long-running open tabs (e.g. counter tablets or pinned tabs)
  window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      void checkAppVersion(false);
    }
  }, BACKGROUND_INTERVAL_MS);
}

import React, { useEffect, useState } from 'react';
import { DriverProfile } from '../types';
import { getDriverLiveStatus, subscribeToLiveDrivers } from '../services/driverService';
import { Radio, PauseCircle, WifiOff } from 'lucide-react';

interface DriverAvailabilityBarProps {
  /** Optional external drivers list; if omitted, subscribes directly to Firestore */
  drivers?: DriverProfile[];
  /** Compact variant for Kitchen header, or card variant for Admin panel */
  variant?: 'kitchen' | 'admin';
}

export const DriverAvailabilityBar: React.FC<DriverAvailabilityBarProps> = ({
  drivers: externalDrivers,
  variant = 'admin',
}) => {
  const [liveDrivers, setLiveDrivers] = useState<DriverProfile[]>(() => externalDrivers || []);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (externalDrivers) {
      setLiveDrivers(externalDrivers);
      return;
    }
    const unsub = subscribeToLiveDrivers((list) => setLiveDrivers(list));
    return unsub;
  }, [externalDrivers]);

  // Refresh relative heartbeat status every 30s so closed apps flip to Offline automatically
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const activeDrivers = liveDrivers.filter((d) => d.active !== false);

  const enriched = activeDrivers.map((d) => ({
    driver: d,
    live: getDriverLiveStatus(d, nowMs),
  }));

  const onlineCount = enriched.filter((x) => x.live.state === 'online').length;
  const unavailableCount = enriched.filter((x) => x.live.state === 'unavailable').length;

  return (
    <div
      className={`rounded-2xl border ${
        variant === 'kitchen'
          ? 'bg-zinc-900/95 border-zinc-800 px-3.5 py-2.5'
          : 'bg-zinc-900/90 border-zinc-800 px-4 py-3'
      } text-white`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            {onlineCount > 0 && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                onlineCount > 0 ? 'bg-emerald-400' : 'bg-zinc-500'
              }`}
            />
          </span>
          <span className="text-[11px] font-black uppercase tracking-wider text-[#FFFF00]">
            Drivers On Duty
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-bold">
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            {onlineCount} Online
          </span>
          {unavailableCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              {unavailableCount} Unavailable
            </span>
          )}
          <span className="px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 border border-zinc-700">
            {enriched.length - onlineCount - unavailableCount} Offline
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {enriched.map(({ driver, live }) => {
          const firstName = driver.name.split(' ')[0];
          const badgeClasses =
            live.state === 'online'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
              : live.state === 'unavailable'
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
              : 'bg-zinc-950/70 border-zinc-800 text-zinc-400';

          return (
            <div
              key={driver.id}
              className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs ${badgeClasses}`}
              title={`${driver.name} — ${live.label} (${live.sublabel})`}
            >
              {live.state === 'online' ? (
                <Radio className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : live.state === 'unavailable' ? (
                <PauseCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              )}
              <span className="font-black text-white">{firstName}</span>
              <span className="text-[10px] font-bold uppercase tracking-wide opacity-90">
                {live.label}
              </span>
              <span className="text-[10px] opacity-65 hidden sm:inline">&bull; {live.sublabel}</span>
            </div>
          );
        })}

        {enriched.length === 0 && (
          <span className="text-xs text-zinc-500 font-medium">No active drivers registered.</span>
        )}
      </div>
    </div>
  );
};
